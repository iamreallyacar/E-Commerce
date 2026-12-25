"use client";

import Image from "next/image";
import { useCallback, useEffect, useRef, useState } from "react";

interface ProductGalleryProps {
  productName: string;
  pictures: string[];
  spinFrames: string[];
}

const DRAG_PIXELS_PER_FRAME = 14;
const AUTO_SPIN_INTERVAL_MS = 120;
const PRELOAD_CONCURRENCY = 4;

export function ProductGallery({ productName, pictures, spinFrames }: ProductGalleryProps) {
  const hasPictures = pictures.length > 0;
  const hasSpin = spinFrames.length > 0;

  const [mode, setMode] = useState<"photo" | "spin">(hasPictures ? "photo" : hasSpin ? "spin" : "photo");
  const [selectedIndex, setSelectedIndex] = useState(0);
  const [spinFrameIndex, setSpinFrameIndex] = useState(0);
  const [autoSpin, setAutoSpin] = useState(false);
  const [loadedCount, setLoadedCount] = useState(0);
  const [isDragging, setIsDragging] = useState(false);

  const loadedUrlsRef = useRef<Set<string>>(new Set());
  const dragStartXRef = useRef(0);
  const dragStartFrameRef = useRef(0);

  const stepFrame = useCallback(
    (delta: number) => {
      if (spinFrames.length === 0) return;
      setSpinFrameIndex((prev) => ((prev + delta) % spinFrames.length + spinFrames.length) % spinFrames.length);
    },
    [spinFrames.length],
  );

  useEffect(() => {
    if (mode !== "spin" || !hasSpin) {
      return;
    }
    const pending = spinFrames.filter((src) => !loadedUrlsRef.current.has(src));
    if (pending.length === 0) {
      return;
    }

    let cancelled = false;
    let nextIndex = 0;
    const activeImages = new Set<HTMLImageElement>();

    const loadNext = () => {
      if (cancelled || nextIndex >= pending.length) {
        return;
      }
      const src = pending[nextIndex];
      nextIndex += 1;
      if (src === undefined) {
        return;
      }
      const img = new window.Image();
      activeImages.add(img);
      const finish = () => {
        activeImages.delete(img);
        if (cancelled) {
          return;
        }
        loadedUrlsRef.current.add(src);
        setLoadedCount(loadedUrlsRef.current.size);
        loadNext();
      };
      img.onload = finish;
      img.onerror = finish;
      img.src = src;
    };

    const workers = Math.min(PRELOAD_CONCURRENCY, pending.length);
    for (let i = 0; i < workers; i += 1) {
      loadNext();
    }

    return () => {
      cancelled = true;
      for (const img of activeImages) {
        img.onload = null;
        img.onerror = null;
        img.src = "";
      }
      activeImages.clear();
    };
  }, [mode, hasSpin, spinFrames]);

  useEffect(() => {
    if (mode !== "spin" || !autoSpin || !hasSpin) {
      return;
    }
    const timer = window.setInterval(() => {
      stepFrame(1);
    }, AUTO_SPIN_INTERVAL_MS);
    return () => {
      window.clearInterval(timer);
    };
  }, [mode, autoSpin, hasSpin, stepFrame]);

  if (!hasPictures && !hasSpin) {
    return (
      <div className="brand-card flex aspect-square items-center justify-center bg-surface-subtle p-8 text-center text-ink-subtle">
        No picture available
      </div>
    );
  }

  const activePicture = pictures[selectedIndex] ?? pictures[0];
  const activeSpinFrame = spinFrames[spinFrameIndex] ?? spinFrames[0];
  const allSpinLoaded = loadedCount >= spinFrames.length;

  const handlePointerDown = (event: React.PointerEvent<HTMLDivElement>) => {
    if (mode !== "spin" || !hasSpin) return;
    setAutoSpin(false);
    setIsDragging(true);
    dragStartXRef.current = event.clientX;
    dragStartFrameRef.current = spinFrameIndex;
    event.currentTarget.setPointerCapture(event.pointerId);
  };

  const handlePointerMove = (event: React.PointerEvent<HTMLDivElement>) => {
    if (!isDragging || mode !== "spin" || spinFrames.length === 0) return;
    const dx = event.clientX - dragStartXRef.current;
    const frameDelta = Math.trunc(dx / DRAG_PIXELS_PER_FRAME);
    const next =
      ((dragStartFrameRef.current + frameDelta) % spinFrames.length + spinFrames.length) %
      spinFrames.length;
    setSpinFrameIndex(next);
  };

  const handlePointerUp = (event: React.PointerEvent<HTMLDivElement>) => {
    if (!isDragging) return;
    setIsDragging(false);
    if (event.currentTarget.hasPointerCapture(event.pointerId)) {
      event.currentTarget.releasePointerCapture(event.pointerId);
    }
  };

  const handleKeyDown = (event: React.KeyboardEvent<HTMLDivElement>) => {
    if (mode !== "spin" || !hasSpin) return;
    if (event.key === "ArrowRight") {
      event.preventDefault();
      setAutoSpin(false);
      stepFrame(1);
    } else if (event.key === "ArrowLeft") {
      event.preventDefault();
      setAutoSpin(false);
      stepFrame(-1);
    }
  };

  const enterSpinMode = () => {
    setMode("spin");
  };

  const selectPhoto = (index: number) => {
    setAutoSpin(false);
    setMode("photo");
    setSelectedIndex(index);
  };

  return (
    <div className="space-y-3">
      {mode === "spin" && hasSpin ? (
        <div
          role="region"
          aria-label={`${productName} 360° interactive view`}
          tabIndex={0}
          onPointerDown={handlePointerDown}
          onPointerMove={handlePointerMove}
          onPointerUp={handlePointerUp}
          onPointerCancel={handlePointerUp}
          onKeyDown={handleKeyDown}
          className={`relative aspect-square w-full overflow-hidden rounded-xl border border-border bg-surface-subtle select-none focus:outline-none focus:ring-2 focus:ring-forest/50 ${
            isDragging ? "cursor-grabbing" : "cursor-grab"
          }`}
          style={{ touchAction: "pan-y" }}
        >
          <img
            src={activeSpinFrame}
            alt={`${productName}, 360° view frame ${String(spinFrameIndex + 1)} of ${String(spinFrames.length)}`}
            draggable={false}
            className="h-full w-full object-cover"
          />

          <div className="pointer-events-none absolute top-3 left-3 flex items-center gap-2">
            <span className="brand-badge bg-[#141a24]/85 text-white backdrop-blur-xs">
              360° · {String(spinFrameIndex + 1)}/{String(spinFrames.length)}
            </span>
            {!allSpinLoaded && (
              <span className="brand-badge bg-surface/90 text-ink-muted backdrop-blur-xs">
                Loading {String(Math.min(loadedCount, spinFrames.length))}/{String(spinFrames.length)}
              </span>
            )}
          </div>

          <div className="absolute right-3 bottom-3 left-3 flex flex-wrap items-center justify-between gap-2">
            <span className="pointer-events-none rounded-lg bg-surface/85 px-2.5 py-1 text-xs font-medium text-ink-muted backdrop-blur-xs">
              Drag or use ← / → keys to rotate
            </span>
            <button
              type="button"
              onClick={(event) => {
                event.stopPropagation();
                setAutoSpin((prev) => !prev);
              }}
              onPointerDown={(event) => {
                event.stopPropagation();
              }}
              aria-pressed={autoSpin}
              className="brand-btn-secondary bg-surface/95 px-3 py-1.5 text-xs backdrop-blur-xs"
            >
              {autoSpin ? "Pause spin" : "Auto-spin"}
            </button>
          </div>
        </div>
      ) : (
        <div className="relative aspect-square w-full overflow-hidden rounded-xl border border-border bg-surface-subtle">
          <img
            src={activePicture}
            alt={
              pictures.length === 1
                ? productName
                : `${productName}, picture ${String(selectedIndex + 1)} of ${String(pictures.length)}`
            }
            className="h-full w-full object-cover"
          />
          {hasSpin && (
            <button
              type="button"
              onClick={enterSpinMode}
              className="brand-btn-secondary absolute right-3 bottom-3 bg-surface/95 px-3 py-1.5 text-xs font-semibold backdrop-blur-xs"
            >
              360° view
            </button>
          )}
        </div>
      )}

      {(pictures.length > 1 || hasSpin) && (
        <div className="flex flex-wrap items-center gap-2" role="tablist" aria-label="Product media">
          {pictures.map((picture, index) => {
            const isSelected = mode === "photo" && selectedIndex === index;
            return (
              <button
                key={`${picture}-${String(index)}`}
                type="button"
                role="tab"
                aria-selected={isSelected}
                aria-label={`View picture ${String(index + 1)} of ${String(pictures.length)}`}
                onClick={() => {
                  selectPhoto(index);
                }}
                className={`relative h-16 w-16 overflow-hidden rounded-lg border-2 bg-surface-subtle transition-all ${
                  isSelected
                    ? "border-forest ring-2 ring-forest/25"
                    : "border-border hover:border-forest/50"
                }`}
              >
                {picture.startsWith("/") ? (
                  <Image
                    src={picture}
                    alt=""
                    fill
                    sizes="64px"
                    className="object-cover"
                  />
                ) : (
                  <img
                    src={picture}
                    alt=""
                    loading="lazy"
                    decoding="async"
                    className="h-full w-full object-cover"
                  />
                )}
              </button>
            );
          })}

          {hasSpin && (
            <button
              type="button"
              role="tab"
              aria-selected={mode === "spin"}
              onClick={enterSpinMode}
              className={`flex h-16 min-w-16 flex-col items-center justify-center rounded-lg border-2 px-3 text-xs font-semibold transition-all ${
                mode === "spin"
                  ? "border-forest bg-forest/10 text-forest ring-2 ring-forest/25"
                  : "border-border bg-surface text-ink-muted hover:border-forest/50 hover:text-foreground"
              }`}
            >
              <span className="text-sm leading-none">360°</span>
              <span className="mt-1 text-[10px] uppercase tracking-wide">Spin</span>
            </button>
          )}
        </div>
      )}
    </div>
  );
}
