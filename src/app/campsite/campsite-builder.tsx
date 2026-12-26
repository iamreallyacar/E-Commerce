"use client";

import Link from "next/link";
import { useCallback, useEffect, useMemo, useRef, useState, useSyncExternalStore, useTransition } from "react";
import type { CampsiteGearItem } from "@/catalogue/campsite";
import {
  STARTER_LAYOUTS,
  defaultZoneForProduct,
  moveItemBy,
  normalizeRotationDeg,
  resolveLightingPreset,
  suggestPlacementPosition,
  switchItemZone,
  type LightingOverride,
  type PlacedGearItem,
  type PlacementZone,
} from "@/campsite/layout";
import {
  CAMPSITE_STORAGE_KEY,
  DEFAULT_PACK_PRESET_ID,
  PACK_CAPACITY_PRESETS,
  calculatePackSummary,
  defaultVariantForProduct,
  formatVolumeLiters,
  formatWeight,
  packPresetById,
  parsePersistedCampsite,
  reconcilePersistedItems,
  resolveSelectedVariant,
  type PackPresetId,
} from "@/campsite/pack";
import { yen } from "@/pages-support/showing";
import { moodLabel } from "@/weather/mood";
import type { WeatherMood } from "@/weather/types";
import { addCampsiteToCart, type AddCampsiteToCartResult } from "./actions";
import { CampsiteScene } from "./campsite-scene";

interface CampsiteBuilderProps {
  gear: CampsiteGearItem[];
  initialAddProductId?: string | null;
  isStaff?: boolean;
}

function formatSpec(weightGrams: number | null, packedVolumeMl: number | null): string | null {
  const parts: string[] = [];
  if (weightGrams !== null) {
    parts.push(weightGrams >= 1000 ? `${(weightGrams / 1000).toFixed(2)} kg` : `${String(weightGrams)} g`);
  }
  if (packedVolumeMl !== null) {
    parts.push(packedVolumeMl >= 1000 ? `${(packedVolumeMl / 1000).toFixed(1)} L` : `${String(packedVolumeMl)} mL`);
  }
  return parts.length > 0 ? parts.join(" · ") : null;
}

function subscribeWeatherMood(callback: () => void): () => void {
  const handler = () => {
    callback();
  };
  window.addEventListener("hoshizora:weather-change", handler);
  return () => {
    window.removeEventListener("hoshizora:weather-change", handler);
  };
}

function readWeatherMoodSnapshot(): WeatherMood {
  const current = document.documentElement.dataset.weatherMood;
  if (current === "clear-day" || current === "rain" || current === "dusk" || current === "starlit-night") {
    return current;
  }
  return "clear-day";
}

function readServerWeatherMood(): WeatherMood {
  return "clear-day";
}

export function CampsiteBuilder({ gear, initialAddProductId, isStaff = false }: CampsiteBuilderProps) {
  const gearById = useMemo(() => new Map(gear.map((item) => [item.id, item])), [gear]);
  const categories = useMemo(() => {
    const names = new Set(gear.map((item) => item.categoryName));
    return ["All", ...[...names].sort()];
  }, [gear]);

  const idCounterRef = useRef(1);
  const nextId = useCallback(() => {
    const id = `placed-${String(idCounterRef.current)}`;
    idCounterRef.current += 1;
    return id;
  }, []);

  const buildStarterItems = useCallback(
    (layoutId: string | undefined): PlacedGearItem[] => {
      const starter = STARTER_LAYOUTS.find((l) => l.id === layoutId) ?? STARTER_LAYOUTS[0];
      const seeded: PlacedGearItem[] = [];
      if (!starter) return seeded;
      for (const s of starter.items) {
        const product = gearById.get(s.productId);
        if (!product) continue;
        seeded.push({
          instanceId: `placed-init-${String(seeded.length + 1)}`,
          productId: s.productId,
          variantId: defaultVariantForProduct(product.variants)?.id ?? null,
          zone: s.zone,
          x: s.x,
          z: s.z,
          rotationYDeg: s.rotationYDeg,
        });
      }
      return seeded;
    },
    [gearById],
  );

  const [items, setItems] = useState<PlacedGearItem[]>(() => {
    const seeded = buildStarterItems(STARTER_LAYOUTS[0]?.id);
    if (initialAddProductId) {
      const product = gearById.get(initialAddProductId);
      if (product) {
        const zone = defaultZoneForProduct(initialAddProductId);
        const pos = suggestPlacementPosition(zone, seeded);
        seeded.push({
          instanceId: "placed-init-add",
          productId: initialAddProductId,
          variantId: defaultVariantForProduct(product.variants)?.id ?? null,
          zone,
          x: pos.x,
          z: pos.z,
          rotationYDeg: 0,
        });
      }
    }
    return seeded;
  });

  const [selectedInstanceId, setSelectedInstanceId] = useState<string | null>(() =>
    initialAddProductId && gearById.has(initialAddProductId) ? "placed-init-add" : null,
  );
  const [packPresetId, setPackPresetId] = useState<PackPresetId>(DEFAULT_PACK_PRESET_ID);
  const [prunedCount, setPrunedCount] = useState<number>(0);
  const [hydrated, setHydrated] = useState(false);
  const [cartSummary, setCartSummary] = useState<AddCampsiteToCartResult | null>(null);
  const [isAddingToCart, startCartTransition] = useTransition();
  const addingToCartRef = useRef(false);
  const [categoryFilter, setCategoryFilter] = useState<string>("All");
  const weatherMood = useSyncExternalStore(
    subscribeWeatherMood,
    readWeatherMoodSnapshot,
    readServerWeatherMood,
  );
  const [lightingOverride, setLightingOverride] = useState<LightingOverride>("weather");

  useEffect(() => {
    let cancelled = false;
    let storedRaw: string | null = null;
    try {
      storedRaw = window.localStorage.getItem(CAMPSITE_STORAGE_KEY);
    } catch {
      storedRaw = null;
    }
    const parsed = parsePersistedCampsite(storedRaw);
    queueMicrotask(() => {
      if (cancelled) return;
      if (parsed) {
        const { validItems, removedCount } = reconcilePersistedItems(parsed.items, gearById);
        let nextItems = validItems;
        let nextSelected: string | null = null;
        if (initialAddProductId) {
          const product = gearById.get(initialAddProductId);
          if (product) {
            const zone = defaultZoneForProduct(initialAddProductId);
            const pos = suggestPlacementPosition(zone, nextItems);
            const addedId = `placed-link-${String(nextItems.length + 1)}`;
            nextItems = [
              ...nextItems,
              {
                instanceId: addedId,
                productId: initialAddProductId,
                variantId: defaultVariantForProduct(product.variants)?.id ?? null,
                zone,
                x: pos.x,
                z: pos.z,
                rotationYDeg: 0,
              },
            ];
            nextSelected = addedId;
          }
        }
        setPackPresetId(parsed.presetId);
        setItems(nextItems);
        setPrunedCount(removedCount);
        if (nextSelected) {
          setSelectedInstanceId(nextSelected);
        }
        let maxSuffix = nextItems.length;
        for (const item of nextItems) {
          const match = /(\d+)$/.exec(item.instanceId);
          if (match?.[1] !== undefined) {
            const parsedNum = Number.parseInt(match[1], 10);
            if (Number.isFinite(parsedNum) && parsedNum > maxSuffix) {
              maxSuffix = parsedNum;
            }
          }
        }
        idCounterRef.current = maxSuffix + 1;
        if (initialAddProductId && typeof window !== "undefined" && window.location.search.includes("add=")) {
          try {
            window.localStorage.setItem(
              CAMPSITE_STORAGE_KEY,
              JSON.stringify({ presetId: parsed.presetId, items: nextItems }),
            );
          } catch {
            void 0;
          }
          window.history.replaceState(null, "", "/campsite");
        }
      } else if (initialAddProductId && typeof window !== "undefined" && window.location.search.includes("add=")) {
        try {
          window.localStorage.setItem(
            CAMPSITE_STORAGE_KEY,
            JSON.stringify({ presetId: DEFAULT_PACK_PRESET_ID, items }),
          );
        } catch {
          void 0;
        }
        window.history.replaceState(null, "", "/campsite");
      }
      setHydrated(true);
    });
    return () => {
      cancelled = true;
    };
  }, [gearById, initialAddProductId]);

  useEffect(() => {
    if (!hydrated) return;
    try {
      window.localStorage.setItem(
        CAMPSITE_STORAGE_KEY,
        JSON.stringify({ presetId: packPresetId, items }),
      );
    } catch {
      void 0;
    }
  }, [hydrated, items, packPresetId]);

  const handleAddProduct = useCallback(
    (productId: string) => {
      const product = gearById.get(productId);
      if (!product) return;
      const zone = defaultZoneForProduct(productId);
      const instanceId = nextId();
      const variantId = defaultVariantForProduct(product.variants)?.id ?? null;
      setItems((prev) => {
        const pos = suggestPlacementPosition(zone, prev);
        return [...prev, { instanceId, productId, variantId, zone, x: pos.x, z: pos.z, rotationYDeg: 0 }];
      });
      setSelectedInstanceId(instanceId);
      setCartSummary(null);
    },
    [gearById, nextId],
  );

  const handleVariantChange = useCallback((instanceId: string, variantId: string) => {
    setItems((prev) =>
      prev.map((item) => (item.instanceId === instanceId ? { ...item, variantId } : item)),
    );
    setCartSummary(null);
  }, []);

  const handleMovePointer = useCallback((instanceId: string, x: number, z: number) => {
    setItems((prev) =>
      prev.map((item) => (item.instanceId === instanceId ? { ...item, x, z } : item)),
    );
  }, []);

  const handleNudge = useCallback((instanceId: string, dx: number, dz: number) => {
    setItems((prev) =>
      prev.map((item) => (item.instanceId === instanceId ? moveItemBy(item, dx, dz) : item)),
    );
  }, []);

  const handleRotate = useCallback((instanceId: string, nextDeg: number) => {
    const normalized = normalizeRotationDeg(nextDeg);
    setItems((prev) =>
      prev.map((item) =>
        item.instanceId === instanceId ? { ...item, rotationYDeg: normalized } : item,
      ),
    );
  }, []);

  const handleZoneChange = useCallback((instanceId: string, nextZone: PlacementZone) => {
    setItems((prev) =>
      prev.map((item) => (item.instanceId === instanceId ? switchItemZone(item, nextZone) : item)),
    );
  }, []);

  const handleRemove = useCallback((instanceId: string) => {
    setItems((prev) => prev.filter((item) => item.instanceId !== instanceId));
    setSelectedInstanceId((cur) => (cur === instanceId ? null : cur));
    setCartSummary(null);
  }, []);

  const handleApplyStarter = useCallback(
    (layoutId: string) => {
      const starter = STARTER_LAYOUTS.find((l) => l.id === layoutId);
      if (!starter) return;
      const next: PlacedGearItem[] = [];
      for (const s of starter.items) {
        const product = gearById.get(s.productId);
        if (!product) continue;
        next.push({
          instanceId: nextId(),
          productId: s.productId,
          variantId: defaultVariantForProduct(product.variants)?.id ?? null,
          zone: s.zone,
          x: s.x,
          z: s.z,
          rotationYDeg: s.rotationYDeg,
        });
      }
      setItems(next);
      setSelectedInstanceId(null);
      setCartSummary(null);
    },
    [gearById, nextId],
  );

  const handleAddCampsiteToCart = useCallback(() => {
    if (isStaff || items.length === 0 || addingToCartRef.current) return;
    addingToCartRef.current = true;
    const requested: { variantId: string; quantity: number }[] = [];
    for (const item of items) {
      const product = gearById.get(item.productId);
      if (!product) continue;
      const variant = resolveSelectedVariant(product, item.variantId);
      if (!variant) continue;
      requested.push({ variantId: variant.id, quantity: 1 });
    }
    startCartTransition(async () => {
      try {
        const result = await addCampsiteToCart(requested);
        setCartSummary(result);
      } finally {
        addingToCartRef.current = false;
      }
    });
  }, [gearById, isStaff, items]);

  const selectedItem = useMemo(
    () => items.find((item) => item.instanceId === selectedInstanceId) ?? null,
    [items, selectedInstanceId],
  );
  const selectedGear = selectedItem ? gearById.get(selectedItem.productId) ?? null : null;
  const selectedVariant =
    selectedItem && selectedGear ? resolveSelectedVariant(selectedGear, selectedItem.variantId) : null;

  const activePreset = useMemo(() => packPresetById(packPresetId), [packPresetId]);
  const packSummary = useMemo(
    () => calculatePackSummary(items, gearById, activePreset),
    [activePreset, gearById, items],
  );

  const filteredGear = useMemo(() => {
    if (categoryFilter === "All") return gear;
    return gear.filter((item) => item.categoryName === categoryFilter);
  }, [gear, categoryFilter]);

  const activeLighting = resolveLightingPreset(weatherMood, lightingOverride);
  const moveStep = selectedItem?.zone === "table" ? 0.12 : 0.35;

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-foreground sm:text-3xl">
            Lakeside Campsite Builder
          </h1>
          <p className="mt-1 text-sm text-ink-muted">
            Preview Hoshizora gear in 3D beside Lake Kawaguchi. Lighting syncs with the weather time machine.
          </p>
        </div>

        <div
          className="flex flex-wrap items-center gap-1.5 rounded-lg border border-border bg-surface p-1"
          role="group"
          aria-label="Campsite lighting mode"
        >
          {(
            [
              ["weather", `Weather (${moodLabel(weatherMood)})`],
              ["day", "Day"],
              ["night", "Night"],
            ] as const
          ).map(([mode, label]) => {
            const active = lightingOverride === mode;
            return (
              <button
                key={mode}
                type="button"
                data-testid={`lighting-mode-${mode}`}
                aria-pressed={active}
                onClick={() => {
                  setLightingOverride(mode);
                }}
                className={`cursor-pointer rounded-md px-2.5 py-1 text-xs font-medium transition-colors ${
                  active
                    ? "bg-forest text-surface"
                    : "text-ink-muted hover:bg-surface-subtle hover:text-foreground"
                }`}
              >
                {label}
              </button>
            );
          })}
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-2">
        <span className="text-xs font-medium text-ink-muted">Starter layouts:</span>
        {STARTER_LAYOUTS.map((starter) => (
          <button
            key={starter.id}
            type="button"
            data-testid={`starter-layout-${starter.id}`}
            onClick={() => {
              handleApplyStarter(starter.id);
            }}
            className="cursor-pointer rounded-md border border-border bg-surface px-2.5 py-1 text-xs font-medium text-foreground transition-colors hover:bg-surface-subtle"
            title={starter.description}
          >
            {starter.label}
          </button>
        ))}
        <button
          type="button"
          data-testid="campsite-clear-all"
          onClick={() => {
            setItems([]);
            setSelectedInstanceId(null);
            setCartSummary(null);
          }}
          className="cursor-pointer rounded-md border border-border bg-surface px-2.5 py-1 text-xs font-medium text-ink-muted transition-colors hover:bg-surface-subtle hover:text-danger"
        >
          Clear all
        </button>
        <span className="ml-auto text-xs text-ink-muted" data-testid="campsite-lighting-status">
          Scene: <strong className="font-medium text-foreground">{moodLabel(activeLighting.effectiveMood)}</strong>
          {activeLighting.isNightLike ? " · Gear lights on" : ""}
        </span>
      </div>

      {prunedCount > 0 ? (
        <div
          className="flex items-center justify-between gap-3 rounded-lg border border-warning/40 bg-warning-soft px-3.5 py-2.5 text-xs text-warning-ink"
          data-testid="campsite-pruned-notice"
        >
          <span>
            {String(prunedCount)} saved {prunedCount === 1 ? "item was" : "items were"} removed because{" "}
            {prunedCount === 1 ? "it is" : "they are"} no longer on sale or available.
          </span>
          <button
            type="button"
            onClick={() => {
              setPrunedCount(0);
            }}
            className="cursor-pointer font-medium underline"
          >
            Dismiss
          </button>
        </div>
      ) : null}

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <div className="space-y-4 lg:col-span-8">
          <CampsiteScene
            gearById={gearById}
            items={items}
            selectedInstanceId={selectedInstanceId}
            mood={weatherMood}
            lightingOverride={lightingOverride}
            onSelect={setSelectedInstanceId}
            onMove={handleMovePointer}
          />

          <div className="brand-card p-4" data-testid="campsite-selected-panel">
            {selectedItem && selectedGear ? (
              <div className="space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <h2 className="text-sm font-semibold text-foreground">{selectedGear.name}</h2>
                    <p className="text-xs text-ink-muted">
                      {yen(selectedVariant?.price ?? selectedGear.minPrice)}
                      {(() => {
                        const spec = formatSpec(selectedGear.weightGrams, selectedGear.packedVolumeMl);
                        return spec ? ` · ${spec}` : "";
                      })()}
                      {" · "}
                      <Link href={`/products/${selectedGear.id}`} className="brand-link">
                        View product
                      </Link>
                    </p>
                  </div>
                  <button
                    type="button"
                    data-testid="selected-remove-btn"
                    onClick={() => {
                      handleRemove(selectedItem.instanceId);
                    }}
                    className="cursor-pointer rounded-md border border-border bg-surface px-2.5 py-1 text-xs font-medium text-danger hover:bg-surface-subtle"
                  >
                    Remove
                  </button>
                </div>

                {selectedGear.variants.length > 0 ? (
                  <div className="flex flex-wrap items-center gap-2 text-xs">
                    <label htmlFor="campsite-variant-select" className="text-ink-muted">
                      Variant:
                    </label>
                    <select
                      id="campsite-variant-select"
                      data-testid="selected-variant-select"
                      value={selectedVariant?.id ?? ""}
                      onChange={(e) => {
                        handleVariantChange(selectedItem.instanceId, e.target.value);
                      }}
                      className="max-w-full rounded-md border border-border bg-surface px-2 py-1 text-xs text-foreground"
                    >
                      {selectedGear.variants.map((variant) => (
                        <option key={variant.id} value={variant.id}>
                          {variant.label} — {yen(variant.price)} (
                          {variant.available > 0 ? `${String(variant.available)} in stock` : "Out of stock"})
                        </option>
                      ))}
                    </select>
                  </div>
                ) : null}

                <div className="flex flex-wrap items-center gap-4 text-xs">
                  <div className="flex items-center gap-1.5">
                    <span className="text-ink-muted">Zone:</span>
                    {(["ground", "table"] as const).map((z) => (
                      <button
                        key={z}
                        type="button"
                        aria-pressed={selectedItem.zone === z}
                        onClick={() => {
                          handleZoneChange(selectedItem.instanceId, z);
                        }}
                        className={`cursor-pointer rounded px-2 py-1 font-medium capitalize ${
                          selectedItem.zone === z
                            ? "bg-forest text-surface"
                            : "border border-border bg-surface text-ink-muted hover:text-foreground"
                        }`}
                      >
                        {z}
                      </button>
                    ))}
                  </div>

                  <div className="flex items-center gap-1.5" role="group" aria-label="Move selected item">
                    <span className="text-ink-muted">Move:</span>
                    <button
                      type="button"
                      onClick={() => {
                        handleNudge(selectedItem.instanceId, -moveStep, 0);
                      }}
                      className="cursor-pointer rounded border border-border bg-surface px-2 py-1 font-medium text-foreground hover:bg-surface-subtle"
                      aria-label="Move left"
                    >
                      ←
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        handleNudge(selectedItem.instanceId, 0, -moveStep);
                      }}
                      className="cursor-pointer rounded border border-border bg-surface px-2 py-1 font-medium text-foreground hover:bg-surface-subtle"
                      aria-label="Move back"
                    >
                      ↑
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        handleNudge(selectedItem.instanceId, 0, moveStep);
                      }}
                      className="cursor-pointer rounded border border-border bg-surface px-2 py-1 font-medium text-foreground hover:bg-surface-subtle"
                      aria-label="Move forward"
                    >
                      ↓
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        handleNudge(selectedItem.instanceId, moveStep, 0);
                      }}
                      className="cursor-pointer rounded border border-border bg-surface px-2 py-1 font-medium text-foreground hover:bg-surface-subtle"
                      aria-label="Move right"
                    >
                      →
                    </button>
                  </div>

                  <div className="flex items-center gap-1.5">
                    <label htmlFor="campsite-rotate-range" className="text-ink-muted">
                      Rotate:
                    </label>
                    <button
                      type="button"
                      onClick={() => {
                        handleRotate(selectedItem.instanceId, selectedItem.rotationYDeg - 45);
                      }}
                      className="cursor-pointer rounded border border-border bg-surface px-1.5 py-1 text-foreground hover:bg-surface-subtle"
                    >
                      −45°
                    </button>
                    <input
                      id="campsite-rotate-range"
                      type="range"
                      min={0}
                      max={359}
                      value={selectedItem.rotationYDeg}
                      onChange={(e) => {
                        handleRotate(selectedItem.instanceId, Number(e.target.value));
                      }}
                      className="w-24 accent-forest"
                    />
                    <span className="w-9 tabular-nums text-ink-muted">{selectedItem.rotationYDeg}°</span>
                    <button
                      type="button"
                      onClick={() => {
                        handleRotate(selectedItem.instanceId, selectedItem.rotationYDeg + 45);
                      }}
                      className="cursor-pointer rounded border border-border bg-surface px-1.5 py-1 text-foreground hover:bg-surface-subtle"
                    >
                      +45°
                    </button>
                  </div>
                </div>
              </div>
            ) : (
              <p className="text-xs text-ink-muted">
                Select a placed item in the 3D scene or the list on the right to move, rotate, change zone, or remove it.
              </p>
            )}
          </div>
        </div>

        <div className="space-y-4 lg:col-span-4">
          <div className="brand-card p-4" data-testid="campsite-pack-meter">
            <div className="flex items-center justify-between gap-2">
              <h2 className="text-sm font-semibold text-foreground">Pack capacity</h2>
              <span className="text-xs font-medium tabular-nums text-foreground" data-testid="campsite-total-price">
                {yen(packSummary.totalPrice)}
              </span>
            </div>

            <div className="mt-2.5">
              <label htmlFor="campsite-pack-preset" className="sr-only">
                Pack capacity preset
              </label>
              <select
                id="campsite-pack-preset"
                data-testid="campsite-pack-preset"
                value={packPresetId}
                onChange={(e) => {
                  const val = e.target.value;
                  if (val === "saiko-22" || val === "ridge-45" || val === "kei-trunk") {
                    setPackPresetId(val);
                  }
                }}
                className="w-full rounded-md border border-border bg-surface px-2.5 py-1.5 text-xs text-foreground"
              >
                {PACK_CAPACITY_PRESETS.map((preset) => (
                  <option key={preset.id} value={preset.id}>
                    {preset.label} ({formatVolumeLiters(preset.maxVolumeMl)} / {formatWeight(preset.maxWeightGrams)})
                  </option>
                ))}
              </select>
            </div>

            <div className="mt-3 space-y-2.5 text-xs">
              <div>
                <div className="flex items-center justify-between tabular-nums">
                  <span className="text-ink-muted">Weight</span>
                  <span
                    className={packSummary.weightOver ? "font-semibold text-danger" : "font-medium text-foreground"}
                    data-testid="campsite-weight-readout"
                  >
                    {formatWeight(packSummary.totalWeightGrams)} / {formatWeight(activePreset.maxWeightGrams)}
                  </span>
                </div>
                <div className="mt-1 h-2 w-full overflow-hidden rounded-full bg-surface-subtle">
                  <div
                    className={`h-full rounded-full transition-all ${
                      packSummary.weightOver ? "bg-danger" : packSummary.weightRatio > 0.85 ? "bg-warning" : "bg-forest"
                    }`}
                    style={{ width: `${String(Math.min(100, Math.round(packSummary.weightRatio * 100)))}%` }}
                  />
                </div>
              </div>

              <div>
                <div className="flex items-center justify-between tabular-nums">
                  <span className="text-ink-muted">Packed volume</span>
                  <span
                    className={packSummary.volumeOver ? "font-semibold text-danger" : "font-medium text-foreground"}
                    data-testid="campsite-volume-readout"
                  >
                    {formatVolumeLiters(packSummary.totalVolumeMl)} / {formatVolumeLiters(activePreset.maxVolumeMl)}
                  </span>
                </div>
                <div className="mt-1 h-2 w-full overflow-hidden rounded-full bg-surface-subtle">
                  <div
                    className={`h-full rounded-full transition-all ${
                      packSummary.volumeOver ? "bg-danger" : packSummary.volumeRatio > 0.85 ? "bg-warning" : "bg-forest"
                    }`}
                    style={{ width: `${String(Math.min(100, Math.round(packSummary.volumeRatio * 100)))}%` }}
                  />
                </div>
              </div>
            </div>

            {packSummary.isOverCapacity ? (
              <p
                className="mt-2.5 rounded-md border border-danger/40 bg-danger-soft px-2.5 py-1.5 text-xs font-medium text-danger"
                data-testid="campsite-over-capacity-warning"
              >
                Over capacity for {activePreset.label}
                {packSummary.weightOver && packSummary.volumeOver
                  ? " (weight and volume)"
                  : packSummary.weightOver
                    ? " (weight)"
                    : " (volume)"}
                .
              </p>
            ) : null}

            {!isStaff ? (
              <div className="mt-3 space-y-2">
                <button
                  type="button"
                  data-testid="add-campsite-to-cart"
                  disabled={items.length === 0 || isAddingToCart}
                  onClick={handleAddCampsiteToCart}
                  className="w-full cursor-pointer rounded-md bg-forest px-3 py-2 text-xs font-semibold text-surface transition-colors hover:bg-forest-hover disabled:cursor-not-allowed disabled:opacity-50"
                >
                  {isAddingToCart ? "Adding campsite…" : `Add campsite to cart (${String(items.length)})`}
                </button>

                {cartSummary ? (
                  <div
                    data-testid="campsite-cart-summary"
                    className={`rounded-md border px-2.5 py-2 text-xs ${
                      cartSummary.ok && cartSummary.skipped.length === 0
                        ? "border-forest/40 bg-forest-soft/60 text-foreground"
                        : cartSummary.ok
                          ? "border-warning/40 bg-warning-soft text-warning-ink"
                          : "border-danger/40 bg-danger-soft text-danger"
                    }`}
                  >
                    {cartSummary.error && !cartSummary.ok ? (
                      <p className="font-medium">{cartSummary.error}</p>
                    ) : null}
                    {cartSummary.totalAddedUnits > 0 ? (
                      <p className="font-medium">
                        Added {String(cartSummary.totalAddedUnits)}{" "}
                        {cartSummary.totalAddedUnits === 1 ? "item" : "items"} to your cart.{" "}
                        <Link href="/cart" className="brand-link">
                          View cart
                        </Link>
                      </p>
                    ) : null}
                    {cartSummary.skipped.length > 0 ? (
                      <ul className="mt-1.5 list-disc space-y-0.5 pl-4">
                        {cartSummary.skipped.map((entry, idx) => (
                          <li key={`${entry.variantId}-${String(idx)}`}>
                            Skipped {entry.quantity}× {entry.label}: {entry.reason}
                          </li>
                        ))}
                      </ul>
                    ) : null}
                  </div>
                ) : null}
              </div>
            ) : (
              <p className="mt-3 text-xs text-ink-muted" data-testid="campsite-staff-cart-note">
                Staff accounts cannot shop or add campsite items to a cart.
              </p>
            )}
          </div>

          <div className="brand-card p-4">
            <h2 className="text-sm font-semibold text-foreground">
              Placed gear ({items.length})
            </h2>
            {items.length === 0 ? (
              <p className="mt-2 text-xs text-ink-muted">
                Your campsite is empty. Add gear below or choose a starter layout.
              </p>
            ) : (
              <ul className="mt-2.5 max-h-52 space-y-1.5 overflow-y-auto pr-1" data-testid="placed-gear-list">
                {items.map((item) => {
                  const product = gearById.get(item.productId);
                  if (!product) return null;
                  const isSelected = item.instanceId === selectedInstanceId;
                  const variant = resolveSelectedVariant(product, item.variantId);
                  const outOfStock = (variant?.available ?? product.available) === 0;
                  return (
                    <li key={item.instanceId}>
                      <div
                        className={`flex items-center justify-between gap-2 rounded-md border px-2.5 py-1.5 text-xs ${
                          isSelected
                            ? "border-forest bg-forest-soft/50 text-foreground"
                            : "border-border-subtle bg-surface text-foreground hover:bg-surface-subtle"
                        }`}
                      >
                        <button
                          type="button"
                          onClick={() => {
                            setSelectedInstanceId(item.instanceId);
                          }}
                          className="min-w-0 flex-1 cursor-pointer truncate text-left font-medium"
                        >
                          {product.name}
                          {variant && product.variants.length > 1 ? (
                            <span className="ml-1 font-normal text-ink-muted">· {variant.label}</span>
                          ) : null}
                          <span className="ml-1.5 font-normal text-ink-muted capitalize">({item.zone})</span>
                          {outOfStock ? (
                            <span className="ml-1.5 rounded bg-danger-soft px-1 py-0.5 text-[10px] font-medium text-danger">
                              Out of stock
                            </span>
                          ) : null}
                        </button>
                        <button
                          type="button"
                          aria-label={`Remove ${product.name}`}
                          onClick={() => {
                            handleRemove(item.instanceId);
                          }}
                          className="shrink-0 cursor-pointer text-ink-muted hover:text-danger"
                        >
                          ×
                        </button>
                      </div>
                    </li>
                  );
                })}
              </ul>
            )}
          </div>

          <div className="brand-card p-4">
            <div className="flex items-center justify-between gap-2">
              <h2 className="text-sm font-semibold text-foreground">Add gear</h2>
              <select
                aria-label="Filter gear by category"
                value={categoryFilter}
                onChange={(e) => {
                  setCategoryFilter(e.target.value);
                }}
                className="rounded-md border border-border bg-surface px-2 py-1 text-xs text-foreground"
              >
                {categories.map((cat) => (
                  <option key={cat} value={cat}>
                    {cat}
                  </option>
                ))}
              </select>
            </div>
            <ul className="mt-3 max-h-80 space-y-2 overflow-y-auto pr-1" data-testid="add-gear-list">
              {filteredGear.map((item) => {
                const spec = formatSpec(item.weightGrams, item.packedVolumeMl);
                return (
                  <li
                    key={item.id}
                    className="flex items-center justify-between gap-2 rounded-md border border-border-subtle bg-surface p-2 text-xs"
                  >
                    <div className="min-w-0 flex-1">
                      <p className="truncate font-medium text-foreground">{item.name}</p>
                      <p className="text-ink-muted tabular-nums">
                        {yen(item.minPrice)}
                        {spec ? ` · ${spec}` : ""}
                      </p>
                    </div>
                    <button
                      type="button"
                      data-testid={`add-gear-${item.id}`}
                      onClick={() => {
                        handleAddProduct(item.id);
                      }}
                      className="shrink-0 cursor-pointer rounded-md bg-forest px-2.5 py-1 font-medium text-surface transition-colors hover:bg-forest-hover"
                    >
                      Place
                    </button>
                  </li>
                );
              })}
            </ul>
          </div>
        </div>
      </div>
    </div>
  );
}
