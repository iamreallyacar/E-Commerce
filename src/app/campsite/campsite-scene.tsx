"use client";

import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import * as THREE from "three";
import { OrbitControls } from "three/examples/jsm/controls/OrbitControls.js";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import type { CampsiteGearItem } from "@/catalogue/campsite";
import {
  TABLE_CENTER_X,
  TABLE_CENTER_Z,
  TABLE_DEPTH,
  TABLE_HEIGHT,
  TABLE_WIDTH,
  clampToZone,
  gearLightSpecFor,
  resolveLightingPreset,
  surfaceYForZone,
  type LightingOverride,
  type PlacedGearItem,
} from "@/campsite/layout";
import type { WeatherMood } from "@/weather/types";

interface CampsiteSceneProps {
  gearById: Map<string, CampsiteGearItem>;
  items: PlacedGearItem[];
  selectedInstanceId: string | null;
  mood: WeatherMood;
  lightingOverride: LightingOverride;
  onSelect: (instanceId: string | null) => void;
  onMove: (instanceId: string, x: number, z: number) => void;
}

function detectWebGL(): boolean {
  try {
    const canvas = document.createElement("canvas");
    return Boolean(canvas.getContext("webgl2") ?? canvas.getContext("webgl"));
  } catch {
    return false;
  }
}

function subscribeNoop(): () => void {
  return () => {
    void 0;
  };
}

interface PlacedEntry {
  group: THREE.Group;
  productId: string;
  pointLight: THREE.PointLight | null;
  baseLightIntensity: number;
  emissiveMaterials: { material: THREE.MeshStandardMaterial; baseIntensity: number }[];
  ring: THREE.Mesh;
}

export function CampsiteScene({
  gearById,
  items,
  selectedInstanceId,
  mood,
  lightingOverride,
  onSelect,
  onMove,
}: CampsiteSceneProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const webglSupported = useSyncExternalStore(subscribeNoop, detectWebGL, () => false);
  const [webglFailed, setWebglFailed] = useState<boolean>(false);
  const [loadingCount, setLoadingCount] = useState<number>(0);

  const callbacksRef = useRef({ onSelect, onMove });
  const initialLightingRef = useRef({ mood, lightingOverride });
  useEffect(() => {
    callbacksRef.current = { onSelect, onMove };
  }, [onSelect, onMove]);

  const stateRef = useRef<{
    scene: THREE.Scene;
    renderer: THREE.WebGLRenderer;
    camera: THREE.PerspectiveCamera;
    controls: OrbitControls;
    hemi: THREE.HemisphereLight;
    keyLight: THREE.DirectionalLight;
    fog: THREE.FogExp2;
    waterMat: THREE.MeshStandardMaterial;
    stars: THREE.Points;
    rain: THREE.Points;
    placedMap: Map<string, PlacedEntry>;
    modelCache: Map<string, Promise<THREE.Group>>;
    loader: GLTFLoader;
    dragPlane: THREE.Plane;
    draggingId: string | null;
    draggingZone: "ground" | "table";
    preset: ReturnType<typeof resolveLightingPreset>;
    selectedInstanceId: string | null;
  } | null>(null);

  useEffect(() => {
    const container = containerRef.current;
    if (container === null) return;

    if (!webglSupported || webglFailed) {
      return;
    }

    const width = Math.max(container.clientWidth, 300);
    const height = Math.max(container.clientHeight, 320);

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({ antialias: true, alpha: false });
    } catch {
      queueMicrotask(() => {
        setWebglFailed(true);
      });
      return;
    }
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(width, height);
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFShadowMap;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.02;
    renderer.domElement.className = "h-full w-full block touch-none";
    renderer.domElement.setAttribute("aria-label", "Interactive 3D Lake Kawaguchi campsite canvas");
    container.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    const initialPreset = resolveLightingPreset(
      initialLightingRef.current.mood,
      initialLightingRef.current.lightingOverride,
    );
    const fog = new THREE.FogExp2(initialPreset.fogColor, initialPreset.fogDensity);
    scene.fog = fog;
    scene.background = new THREE.Color(initialPreset.skyTopColor);

    const camera = new THREE.PerspectiveCamera(42, width / height, 0.1, 120);
    camera.position.set(0.4, 3.3, 6.2);

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = true;
    controls.dampingFactor = 0.08;
    controls.target.set(0, 0.45, 0.2);
    controls.minDistance = 2.0;
    controls.maxDistance = 13.5;
    controls.maxPolarAngle = Math.PI * 0.48;
    controls.update();

    const hemi = new THREE.HemisphereLight(
      initialPreset.hemiSkyColor,
      initialPreset.hemiGroundColor,
      initialPreset.hemiIntensity,
    );
    scene.add(hemi);

    const keyLight = new THREE.DirectionalLight(initialPreset.keyColor, initialPreset.keyIntensity);
    keyLight.position.set(...initialPreset.keyPosition);
    keyLight.castShadow = true;
    keyLight.shadow.mapSize.set(1024, 1024);
    keyLight.shadow.camera.near = 1;
    keyLight.shadow.camera.far = 28;
    keyLight.shadow.camera.left = -6;
    keyLight.shadow.camera.right = 6;
    keyLight.shadow.camera.top = 6;
    keyLight.shadow.camera.bottom = -6;
    keyLight.shadow.bias = -0.0005;
    scene.add(keyLight);

    const groundGeo = new THREE.CylinderGeometry(5.6, 6.2, 0.24, 48);
    const groundMat = new THREE.MeshStandardMaterial({
      color: 0x5c6648,
      roughness: 0.94,
      metalness: 0.0,
    });
    const ground = new THREE.Mesh(groundGeo, groundMat);
    ground.position.y = -0.12;
    ground.receiveShadow = true;
    ground.name = "campsite-ground";
    scene.add(ground);

    const padGeo = new THREE.CircleGeometry(3.9, 40);
    const padMat = new THREE.MeshStandardMaterial({
      color: 0x7c6a52,
      roughness: 0.96,
      metalness: 0.0,
    });
    const pad = new THREE.Mesh(padGeo, padMat);
    pad.rotation.x = -Math.PI / 2;
    pad.position.y = 0.004;
    pad.receiveShadow = true;
    scene.add(pad);

    const matGeo = new THREE.BoxGeometry(1.75, 0.015, 1.15);
    const matMat = new THREE.MeshStandardMaterial({
      color: 0x8f7d65,
      roughness: 0.92,
      metalness: 0.0,
    });
    const campMat = new THREE.Mesh(matGeo, matMat);
    campMat.position.set(TABLE_CENTER_X + 0.1, 0.01, TABLE_CENTER_Z);
    campMat.receiveShadow = true;
    scene.add(campMat);

    const tableGroup = new THREE.Group();
    tableGroup.position.set(TABLE_CENTER_X, 0, TABLE_CENTER_Z);
    const woodMat = new THREE.MeshStandardMaterial({ color: 0x8c6340, roughness: 0.78, metalness: 0.05 });
    const legMat = new THREE.MeshStandardMaterial({ color: 0x3b3d3e, roughness: 0.45, metalness: 0.65 });
    const topGeo = new THREE.BoxGeometry(TABLE_WIDTH, 0.045, TABLE_DEPTH);
    const topMesh = new THREE.Mesh(topGeo, woodMat);
    topMesh.position.y = TABLE_HEIGHT - 0.0225;
    topMesh.castShadow = true;
    topMesh.receiveShadow = true;
    tableGroup.add(topMesh);

    const legGeo = new THREE.CylinderGeometry(0.022, 0.022, TABLE_HEIGHT - 0.04, 10);
    const legOffsets: [number, number][] = [
      [-TABLE_WIDTH / 2 + 0.1, -TABLE_DEPTH / 2 + 0.1],
      [TABLE_WIDTH / 2 - 0.1, -TABLE_DEPTH / 2 + 0.1],
      [-TABLE_WIDTH / 2 + 0.1, TABLE_DEPTH / 2 - 0.1],
      [TABLE_WIDTH / 2 - 0.1, TABLE_DEPTH / 2 - 0.1],
    ];
    for (const [lx, lz] of legOffsets) {
      const leg = new THREE.Mesh(legGeo, legMat);
      leg.position.set(lx, (TABLE_HEIGHT - 0.04) / 2, lz);
      leg.castShadow = true;
      tableGroup.add(leg);
    }
    scene.add(tableGroup);

    const waterGeo = new THREE.PlaneGeometry(90, 60);
    const waterMat = new THREE.MeshStandardMaterial({
      color: initialPreset.waterColor,
      roughness: 0.22,
      metalness: 0.15,
    });
    const water = new THREE.Mesh(waterGeo, waterMat);
    water.rotation.x = -Math.PI / 2;
    water.position.set(0, -0.09, -32);
    water.receiveShadow = true;
    scene.add(water);

    const fujiGroup = new THREE.Group();
    const fujiBodyGeo = new THREE.ConeGeometry(16, 9.5, 48);
    const fujiBodyMat = new THREE.MeshStandardMaterial({
      color: 0x45546b,
      roughness: 0.95,
      metalness: 0.0,
    });
    const fujiBody = new THREE.Mesh(fujiBodyGeo, fujiBodyMat);
    fujiBody.position.set(0, 4.1, -46);
    fujiGroup.add(fujiBody);

    const snowCapGeo = new THREE.ConeGeometry(5.6, 3.3, 48);
    const snowCapMat = new THREE.MeshStandardMaterial({
      color: 0xedf1f7,
      roughness: 0.85,
      metalness: 0.0,
    });
    const snowCap = new THREE.Mesh(snowCapGeo, snowCapMat);
    snowCap.position.set(0, 7.22, -46);
    fujiGroup.add(snowCap);
    scene.add(fujiGroup);

    const trunkMat = new THREE.MeshStandardMaterial({ color: 0x4d3828, roughness: 0.92 });
    const needleMat = new THREE.MeshStandardMaterial({ color: 0x2f4b36, roughness: 0.88 });
    const treePositions: [number, number, number][] = [
      [-4.6, -1.8, 1.05],
      [-4.9, 0.4, 0.9],
      [-4.1, -3.2, 1.15],
      [4.4, -2.0, 1.1],
      [4.8, 0.2, 0.95],
      [3.8, -3.4, 0.85],
    ];
    for (const [tx, tz, scale] of treePositions) {
      const tree = new THREE.Group();
      const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.16, 1.1, 8), trunkMat);
      trunk.position.y = 0.55;
      trunk.castShadow = true;
      tree.add(trunk);
      const cone1 = new THREE.Mesh(new THREE.ConeGeometry(0.85, 1.8, 10), needleMat);
      cone1.position.y = 1.65;
      cone1.castShadow = true;
      tree.add(cone1);
      const cone2 = new THREE.Mesh(new THREE.ConeGeometry(0.65, 1.4, 10), needleMat);
      cone2.position.y = 2.55;
      cone2.castShadow = true;
      tree.add(cone2);
      tree.position.set(tx, 0, tz);
      tree.scale.setScalar(scale);
      scene.add(tree);
    }

    const starCount = 320;
    const starPos = new Float32Array(starCount * 3);
    for (let i = 0; i < starCount; i++) {
      const theta = ((i * 2.39996) % (Math.PI * 2));
      const r = 18 + (i % 19) * 1.1;
      starPos[i * 3] = Math.cos(theta) * r;
      starPos[i * 3 + 1] = 8 + ((i * 7) % 22);
      starPos[i * 3 + 2] = Math.sin(theta) * r - 12;
    }
    const starGeo = new THREE.BufferGeometry();
    starGeo.setAttribute("position", new THREE.BufferAttribute(starPos, 3));
    const starMat = new THREE.PointsMaterial({ color: 0xf4f7ff, size: 0.16, transparent: true, opacity: 0.85 });
    const stars = new THREE.Points(starGeo, starMat);
    stars.visible = initialPreset.showStars;
    scene.add(stars);

    const rainCount = 420;
    const rainPos = new Float32Array(rainCount * 3);
    for (let i = 0; i < rainCount; i++) {
      rainPos[i * 3] = (((i * 37) % 140) / 10) - 7;
      rainPos[i * 3 + 1] = ((i * 19) % 80) / 10;
      rainPos[i * 3 + 2] = (((i * 53) % 120) / 10) - 6;
    }
    const rainGeo = new THREE.BufferGeometry();
    rainGeo.setAttribute("position", new THREE.BufferAttribute(rainPos, 3));
    const rainMat = new THREE.PointsMaterial({ color: 0xd9e8f5, size: 0.06, transparent: true, opacity: 0.65 });
    const rain = new THREE.Points(rainGeo, rainMat);
    rain.visible = initialPreset.showRain;
    scene.add(rain);

    const ctx = {
      scene,
      renderer,
      camera,
      controls,
      hemi,
      keyLight,
      fog,
      waterMat,
      stars,
      rain,
      placedMap: new Map<string, PlacedEntry>(),
      modelCache: new Map<string, Promise<THREE.Group>>(),
      loader: new GLTFLoader(),
      dragPlane: new THREE.Plane(new THREE.Vector3(0, 1, 0), 0),
      draggingId: null as string | null,
      draggingZone: "ground" as "ground" | "table",
      preset: initialPreset,
      selectedInstanceId: null as string | null,
    };
    stateRef.current = ctx;

    const raycaster = new THREE.Raycaster();
    const pointer = new THREE.Vector2();
    const hitPoint = new THREE.Vector3();

    const toPointerNDC = (event: PointerEvent) => {
      const rect = renderer.domElement.getBoundingClientRect();
      pointer.x = ((event.clientX - rect.left) / rect.width) * 2 - 1;
      pointer.y = -((event.clientY - rect.top) / rect.height) * 2 + 1;
    };

    const findInstanceId = (obj: THREE.Object3D | null): string | null => {
      let cur = obj;
      while (cur !== null) {
        if (typeof cur.userData.instanceId === "string") {
          return cur.userData.instanceId;
        }
        cur = cur.parent;
      }
      return null;
    };

    let pointerDownMoved = false;

    const handlePointerDown = (event: PointerEvent) => {
      if (event.button !== 0) return;
      toPointerNDC(event);
      raycaster.setFromCamera(pointer, camera);
      const groups = [...ctx.placedMap.values()].map((entry) => entry.group);
      const hits = raycaster.intersectObjects(groups, true);
      pointerDownMoved = false;

      if (hits.length > 0 && hits[0] !== undefined) {
        const id = findInstanceId(hits[0].object);
        if (id !== null) {
          const entry = ctx.placedMap.get(id);
          if (entry !== undefined) {
            ctx.draggingId = id;
            ctx.draggingZone = entry.group.userData.zone === "table" ? "table" : "ground";
            ctx.dragPlane.set(new THREE.Vector3(0, 1, 0), -surfaceYForZone(ctx.draggingZone));
            controls.enabled = false;
            callbacksRef.current.onSelect(id);
            renderer.domElement.setPointerCapture(event.pointerId);
            return;
          }
        }
      }
    };

    const handlePointerMove = (event: PointerEvent) => {
      if (ctx.draggingId === null) return;
      pointerDownMoved = true;
      toPointerNDC(event);
      raycaster.setFromCamera(pointer, camera);
      if (raycaster.ray.intersectPlane(ctx.dragPlane, hitPoint)) {
        const clamped = clampToZone(ctx.draggingZone, hitPoint.x, hitPoint.z);
        const entry = ctx.placedMap.get(ctx.draggingId);
        if (entry !== undefined) {
          entry.group.position.x = clamped.x;
          entry.group.position.z = clamped.z;
        }
        callbacksRef.current.onMove(ctx.draggingId, clamped.x, clamped.z);
      }
    };

    const handlePointerUp = (event: PointerEvent) => {
      if (ctx.draggingId !== null) {
        ctx.draggingId = null;
        controls.enabled = true;
        if (renderer.domElement.hasPointerCapture(event.pointerId)) {
          renderer.domElement.releasePointerCapture(event.pointerId);
        }
        return;
      }
      if (!pointerDownMoved) {
        toPointerNDC(event);
        raycaster.setFromCamera(pointer, camera);
        const groups = [...ctx.placedMap.values()].map((entry) => entry.group);
        const hits = raycaster.intersectObjects(groups, true);
        if (hits.length === 0) {
          callbacksRef.current.onSelect(null);
        }
      }
    };

    renderer.domElement.addEventListener("pointerdown", handlePointerDown);
    renderer.domElement.addEventListener("pointermove", handlePointerMove);
    renderer.domElement.addEventListener("pointerup", handlePointerUp);
    renderer.domElement.addEventListener("pointercancel", handlePointerUp);

    const resizeObserver = new ResizeObserver(() => {
      const nextWidth = Math.max(container.clientWidth, 300);
      const nextHeight = Math.max(container.clientHeight, 320);
      camera.aspect = nextWidth / nextHeight;
      camera.updateProjectionMatrix();
      renderer.setSize(nextWidth, nextHeight);
    });
    resizeObserver.observe(container);

    let rafId = 0;
    const animate = () => {
      rafId = window.requestAnimationFrame(animate);
      controls.update();
      if (rain.visible) {
        const pos = rainGeo.getAttribute("position") as THREE.BufferAttribute;
        for (let i = 0; i < pos.count; i++) {
          let y = pos.getY(i) - 0.18;
          if (y < 0) y = 8;
          pos.setY(i, y);
        }
        pos.needsUpdate = true;
      }
      renderer.render(scene, camera);
    };
    animate();

    return () => {
      window.cancelAnimationFrame(rafId);
      resizeObserver.disconnect();
      renderer.domElement.removeEventListener("pointerdown", handlePointerDown);
      renderer.domElement.removeEventListener("pointermove", handlePointerMove);
      renderer.domElement.removeEventListener("pointerup", handlePointerUp);
      renderer.domElement.removeEventListener("pointercancel", handlePointerUp);
      controls.dispose();
      renderer.dispose();
      renderer.forceContextLoss();
      if (renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement);
      }
      stateRef.current = null;
    };
  }, [webglSupported, webglFailed]);
  useEffect(() => {
    const ctx = stateRef.current;
    if (ctx === null) return;
    const preset = resolveLightingPreset(mood, lightingOverride);
    ctx.preset = preset;
    ctx.scene.background = new THREE.Color(preset.skyTopColor);
    ctx.fog.color.set(preset.fogColor);
    ctx.fog.density = preset.fogDensity;
    ctx.waterMat.color.set(preset.waterColor);
    ctx.hemi.color.set(preset.hemiSkyColor);
    ctx.hemi.groundColor.set(preset.hemiGroundColor);
    ctx.hemi.intensity = preset.hemiIntensity;
    ctx.keyLight.color.set(preset.keyColor);
    ctx.keyLight.intensity = preset.keyIntensity;
    ctx.keyLight.position.set(...preset.keyPosition);
    ctx.stars.visible = preset.showStars;
    ctx.rain.visible = preset.showRain;
    ctx.renderer.toneMappingExposure = preset.exposure;

    for (const entry of ctx.placedMap.values()) {
      if (entry.pointLight !== null) {
        entry.pointLight.intensity = entry.baseLightIntensity * preset.gearLightScale;
      }
      for (const em of entry.emissiveMaterials) {
        em.material.emissiveIntensity = em.baseIntensity * preset.emissiveIntensity;
      }
    }
  }, [mood, lightingOverride]);

  useEffect(() => {
    const ctx = stateRef.current;
    if (ctx === null) return;
    ctx.selectedInstanceId = selectedInstanceId;

    const desiredIds = new Set(items.map((item) => item.instanceId));

    for (const [id, entry] of ctx.placedMap.entries()) {
      if (!desiredIds.has(id)) {
        ctx.scene.remove(entry.group);
        ctx.placedMap.delete(id);
      }
    }

    const loadModel = (url: string): Promise<THREE.Group> => {
      const cached = ctx.modelCache.get(url);
      if (cached !== undefined) return cached;
      const promise = new Promise<THREE.Group>((resolve, reject) => {
        ctx.loader.load(
          url,
          (gltf) => {
            resolve(gltf.scene);
          },
          undefined,
          (error) => {
            reject(error instanceof Error ? error : new Error("Failed to load 3D model"));
          },
        );
      });
      ctx.modelCache.set(url, promise);
      return promise;
    };

    for (const item of items) {
      const existing = ctx.placedMap.get(item.instanceId);
      if (existing !== undefined) {
        existing.group.position.set(item.x, surfaceYForZone(item.zone), item.z);
        existing.group.rotation.y = THREE.MathUtils.degToRad(item.rotationYDeg);
        existing.group.userData.zone = item.zone;
        existing.ring.visible = item.instanceId === selectedInstanceId;
        continue;
      }

      const gear = gearById.get(item.productId);
      if (gear === undefined) continue;

      const wrapper = new THREE.Group();
      wrapper.userData.instanceId = item.instanceId;
      wrapper.userData.zone = item.zone;
      wrapper.position.set(item.x, surfaceYForZone(item.zone), item.z);
      wrapper.rotation.y = THREE.MathUtils.degToRad(item.rotationYDeg);

      const ringGeo = new THREE.RingGeometry(0.22, 0.27, 28);
      const ringMat = new THREE.MeshBasicMaterial({
        color: 0xe6a145,
        side: THREE.DoubleSide,
        transparent: true,
        opacity: 0.9,
      });
      const ring = new THREE.Mesh(ringGeo, ringMat);
      ring.rotation.x = -Math.PI / 2;
      ring.position.y = 0.012;
      ring.visible = item.instanceId === selectedInstanceId;
      wrapper.add(ring);

      const entry: PlacedEntry = {
        group: wrapper,
        productId: item.productId,
        pointLight: null,
        baseLightIntensity: 0,
        emissiveMaterials: [],
        ring,
      };
      ctx.placedMap.set(item.instanceId, entry);
      ctx.scene.add(wrapper);

      queueMicrotask(() => {
        if (stateRef.current === ctx) {
          setLoadingCount((c) => c + 1);
        }
      });
      loadModel(gear.modelUrl)
        .then((template) => {
          if (stateRef.current !== ctx || !ctx.placedMap.has(item.instanceId)) return;
          const clone = template.clone(true);
          const emissiveMaterials: { material: THREE.MeshStandardMaterial; baseIntensity: number }[] = [];

          clone.traverse((child) => {
            if (child instanceof THREE.Mesh) {
              child.castShadow = true;
              child.receiveShadow = true;
              child.userData.instanceId = item.instanceId;
              const isMulti = Array.isArray(child.material);
              const rawMats: THREE.Material[] = isMulti
                ? (child.material as THREE.Material[])
                : [child.material as THREE.Material];
              const clonedMats: THREE.Material[] = rawMats.map((m) => {
                if (m instanceof THREE.MeshStandardMaterial) {
                  const cm = m.clone();
                  if (cm.emissive.r > 0 || cm.emissive.g > 0 || cm.emissive.b > 0) {
                    const base = cm.emissiveIntensity > 0 ? cm.emissiveIntensity : 1;
                    emissiveMaterials.push({ material: cm, baseIntensity: base });
                    cm.emissiveIntensity = base * ctx.preset.emissiveIntensity;
                  }
                  return cm;
                }
                return m;
              });
              child.material = isMulti ? clonedMats : (clonedMats[0] ?? (child.material as THREE.Material));
            }
          });

          clone.updateMatrixWorld(true);
          const box = new THREE.Box3().setFromObject(clone);
          if (!box.isEmpty()) {
            const center = new THREE.Vector3();
            box.getCenter(center);
            const size = new THREE.Vector3();
            box.getSize(size);
            clone.position.x -= center.x;
            clone.position.z -= center.z;
            clone.position.y -= box.min.y;

            const ringRadius = Math.max(0.16, Math.min(1.6, Math.max(size.x, size.z) * 0.58));
            ring.geometry.dispose();
            ring.geometry = new THREE.RingGeometry(ringRadius, ringRadius + 0.05, 32);
          }

          wrapper.add(clone);
          entry.emissiveMaterials = emissiveMaterials;

          const lightSpec = gearLightSpecFor(item.productId);
          if (lightSpec !== null) {
            const pt = new THREE.PointLight(
              lightSpec.color,
              lightSpec.intensity * ctx.preset.gearLightScale,
              lightSpec.distance,
              1.6,
            );
            pt.position.set(0, lightSpec.heightOffset, 0);
            wrapper.add(pt);
            entry.pointLight = pt;
            entry.baseLightIntensity = lightSpec.intensity;
          }
        })
        .catch(() => {
          const fallback = new THREE.Mesh(
            new THREE.BoxGeometry(0.24, 0.24, 0.24),
            new THREE.MeshStandardMaterial({ color: 0xb88b58, roughness: 0.7 }),
          );
          fallback.position.y = 0.12;
          fallback.userData.instanceId = item.instanceId;
          wrapper.add(fallback);
        })
        .finally(() => {
          setLoadingCount((c) => Math.max(0, c - 1));
        });
    }
  }, [gearById, items, selectedInstanceId]);

  if (!webglSupported || webglFailed) {
    return (
      <div
        data-testid="campsite-webgl-fallback"
        className="flex h-[360px] flex-col items-center justify-center rounded-lg border border-border bg-surface-subtle p-6 text-center lg:h-[540px]"
      >
        <p className="text-base font-semibold text-foreground">3D view unavailable on this device</p>
        <p className="mt-2 max-w-md text-sm text-ink-muted">
          WebGL is disabled or unsupported in this browser. You can still plan your campsite layout using the
          gear controls beside this panel.
        </p>
        <p className="mt-3 text-xs font-medium text-ink-muted">
          {items.length} item{items.length === 1 ? "" : "s"} currently placed in your campsite.
        </p>
      </div>
    );
  }

  return (
    <div className="relative h-[360px] w-full overflow-hidden rounded-lg border border-border bg-surface-subtle lg:h-[540px]">
      <div ref={containerRef} className="h-full w-full" data-testid="campsite-canvas-container" />
      {loadingCount > 0 && (
        <div className="pointer-events-none absolute top-3 left-3 rounded-md bg-surface/90 px-2.5 py-1 text-xs font-medium text-foreground shadow-sm">
          Loading 3D gear ({loadingCount})…
        </div>
      )}
      <div className="pointer-events-none absolute bottom-3 left-3 rounded-md bg-surface/85 px-2.5 py-1 text-[11px] text-ink-muted backdrop-blur-sm">
        Drag to orbit · Scroll to zoom · Click &amp; drag gear to move
      </div>
    </div>
  );
}
