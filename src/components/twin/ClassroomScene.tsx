"use client";

import { useEffect, useMemo, useRef } from "react";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import * as THREE from "three";
import { OrbitControls } from "three/examples/jsm/controls/OrbitControls.js";
import {
  heatColor,
  layoutDesks,
  layoutLamps,
  layoutWindows,
  particleCount,
  perM2,
  roomDimensions,
  type TwinClassroom,
  type TwinLosses,
} from "@/lib/twinGeometry";

export interface ClassroomSceneProps {
  classroom: TwinClassroom;
  losses: TwinLosses | null;
  heatMode: boolean;
  /** Kendiliğinden dönme (ana sayfa) */
  autoRotate?: boolean;
  /** Fareyle döndürme/yakınlaştırma */
  interactive?: boolean;
  reducedMotion?: boolean;
}

const WALL = "#E2E8F0";
const FLOOR = "#F1F5F9";
const NAVY = "#0F172A";
const WALL_T = 0.22;

/** Kamera kontrolü: three'nin OrbitControls'u (ek bağımlılık ve dış indirme yok). */
function Controls({ autoRotate, interactive }: { autoRotate: boolean; interactive: boolean }) {
  const { camera, gl, invalidate } = useThree();
  const controls = useRef<OrbitControls | null>(null);

  useEffect(() => {
    const c = new OrbitControls(camera, gl.domElement);
    c.enableDamping = true;
    c.enablePan = false;
    c.enableZoom = interactive;
    c.enableRotate = true;
    c.minPolarAngle = 0.35;
    c.maxPolarAngle = 1.35;
    c.minDistance = 6;
    c.maxDistance = 26;
    c.autoRotate = autoRotate;
    c.autoRotateSpeed = 0.6;
    c.target.set(0, 0.6, 0);
    const onChange = () => invalidate();
    c.addEventListener("change", onChange);
    controls.current = c;
    return () => {
      c.removeEventListener("change", onChange);
      c.dispose();
    };
  }, [camera, gl, invalidate, autoRotate, interactive]);

  useFrame(() => controls.current?.update());
  return null;
}

/** Pencere boşluklu dış duvar: ShapeGeometry delikleriyle gerçek açıklıklar. */
function ExteriorWall({
  width,
  height,
  windows,
  color,
}: {
  width: number;
  height: number;
  windows: ReturnType<typeof layoutWindows>;
  color: string;
}) {
  const geometry = useMemo(() => {
    const shape = new THREE.Shape();
    shape.moveTo(-width / 2, 0);
    shape.lineTo(width / 2, 0);
    shape.lineTo(width / 2, height);
    shape.lineTo(-width / 2, height);
    shape.lineTo(-width / 2, 0);
    for (const w of windows) {
      const hole = new THREE.Path();
      hole.moveTo(w.x - w.w / 2, w.y - w.h / 2);
      hole.lineTo(w.x + w.w / 2, w.y - w.h / 2);
      hole.lineTo(w.x + w.w / 2, w.y + w.h / 2);
      hole.lineTo(w.x - w.w / 2, w.y + w.h / 2);
      hole.lineTo(w.x - w.w / 2, w.y - w.h / 2);
      shape.holes.push(hole);
    }
    return new THREE.ExtrudeGeometry(shape, { depth: WALL_T, bevelEnabled: false });
  }, [width, height, windows]);

  useEffect(() => () => geometry.dispose(), [geometry]);

  return (
    <mesh geometry={geometry} position={[0, 0, 0]}>
      <meshStandardMaterial color={color} roughness={0.85} />
    </mesh>
  );
}

/** Pencerelerden içeri sızan soğuk hava parçacıkları. */
function LeakParticles({
  windows,
  depth,
  count,
  animate,
}: {
  windows: ReturnType<typeof layoutWindows>;
  depth: number;
  count: number;
  animate: boolean;
}) {
  const ref = useRef<THREE.Points>(null);
  const { positions, speeds } = useMemo(() => {
    const p = new Float32Array(count * 3);
    const sp = new Float32Array(count);
    for (let i = 0; i < count; i++) {
      const w = windows[i % Math.max(1, windows.length)];
      p[i * 3] = (w?.x ?? 0) + (Math.random() - 0.5) * (w?.w ?? 1);
      p[i * 3 + 1] = (w?.y ?? 1.5) + (Math.random() - 0.5) * (w?.h ?? 1);
      p[i * 3 + 2] = -depth / 2 + WALL_T + Math.random() * 2.2;
      sp[i] = 0.35 + Math.random() * 0.5;
    }
    return { positions: p, speeds: sp };
  }, [windows, depth, count]);

  useFrame((_, dt) => {
    if (!animate || !ref.current) return;
    const attr = ref.current.geometry.getAttribute("position") as THREE.BufferAttribute;
    const arr = attr.array as Float32Array;
    const start = -depth / 2 + WALL_T;
    for (let i = 0; i < count; i++) {
      arr[i * 3 + 2] += speeds[i] * Math.min(dt, 0.05);
      arr[i * 3 + 1] -= speeds[i] * 0.12 * Math.min(dt, 0.05); // soğuk hava çöker
      if (arr[i * 3 + 2] > start + 2.4) {
        const w = windows[i % Math.max(1, windows.length)];
        arr[i * 3 + 2] = start;
        arr[i * 3 + 1] = (w?.y ?? 1.5) + (Math.random() - 0.5) * (w?.h ?? 1);
      }
    }
    attr.needsUpdate = true;
  });

  if (count === 0 || windows.length === 0) return null;
  return (
    <points ref={ref}>
      <bufferGeometry>
        <bufferAttribute attach="attributes-position" args={[positions, 3]} />
      </bufferGeometry>
      <pointsMaterial color="#38BDF8" size={0.07} transparent opacity={0.75} depthWrite={false} />
    </points>
  );
}

function Room({ classroom, losses, heatMode, animate }: {
  classroom: TwinClassroom;
  losses: TwinLosses | null;
  heatMode: boolean;
  animate: boolean;
}) {
  const { width, depth, height } = roomDimensions(classroom.areaM2, classroom.ceilingHeightM);
  const windows = useMemo(
    () => layoutWindows(classroom.windowCount, classroom.singleWindowAreaM2, width, height),
    [classroom.windowCount, classroom.singleWindowAreaM2, width, height]
  );
  const desks = useMemo(() => layoutDesks(classroom.studentCount, width, depth), [classroom.studentCount, width, depth]);
  const lamps = useMemo(() => layoutLamps(classroom.lampCount, width, depth), [classroom.lampCount, width, depth]);

  const heat = heatMode && losses;
  const wallColor = heat ? heatColor(perM2(losses.wallW, losses.wallAreaM2)) : WALL;
  const windowColor = heat ? heatColor(perM2(losses.windowW, losses.windowAreaM2)) : "#BAE6FD";
  const roofColor = heat && losses.roofW > 0 ? heatColor(perM2(losses.roofW, classroom.areaM2)) : null;
  const floorColor = heat && losses.floorW > 0 ? heatColor(perM2(losses.floorW, classroom.areaM2)) : FLOOR;
  const studentColor = heat ? "#F59E0B" : NAVY;
  const lampColor = classroom.lampType === "LED" ? "#FFFFFF" : "#E0F2FE";

  return (
    <group position={[0, 0, 0]}>
      {/* Zemin */}
      <mesh position={[0, -0.05, 0]} receiveShadow>
        <boxGeometry args={[width, 0.1, depth]} />
        <meshStandardMaterial color={floorColor} roughness={0.95} />
      </mesh>

      {/* Dış cephe (arka duvar) ve pencereler */}
      <group position={[0, 0, -depth / 2]}>
        <ExteriorWall width={width} height={height} windows={windows} color={wallColor} />
        {windows.map((w, i) => (
          <mesh key={i} position={[w.x, w.y, WALL_T / 2]}>
            <boxGeometry args={[w.w, w.h, 0.04]} />
            <meshStandardMaterial
              color={windowColor}
              transparent
              opacity={heat ? 0.92 : 0.45}
              emissive={heat ? windowColor : "#000000"}
              emissiveIntensity={heat ? 0.35 : 0}
              roughness={0.1}
            />
          </mesh>
        ))}
      </group>

      {/* İç bölme duvarı (sol) ve akıllı tahta */}
      <mesh position={[-width / 2 - WALL_T / 2, height / 2, 0]}>
        <boxGeometry args={[WALL_T, height, depth]} />
        <meshStandardMaterial color="#CBD5E1" roughness={0.9} />
      </mesh>
      <mesh position={[-width / 2 + 0.02, 1.6, 0]}>
        <boxGeometry args={[0.04, 1.1, 1.9]} />
        <meshStandardMaterial color={NAVY} roughness={0.4} />
      </mesh>

      {/* Çatı katında tavan (ısı kaybı varsa renkli, yarı saydam) */}
      {roofColor && (
        <mesh position={[0, height + 0.06, 0]}>
          <boxGeometry args={[width, 0.12, depth]} />
          <meshStandardMaterial color={roofColor} transparent opacity={0.4} />
        </mesh>
      )}

      {/* Lambalar */}
      {lamps.map((l, i) => (
        <mesh key={i} position={[l.x, height - 0.06, l.z]}>
          <boxGeometry args={[0.6, 0.05, 0.6]} />
          <meshStandardMaterial color={lampColor} emissive={lampColor} emissiveIntensity={0.9} />
        </mesh>
      ))}

      {/* Sıralar ve öğrenciler */}
      {desks.map((d, i) => (
        <group key={i} position={[d.x, 0, d.z]}>
          <mesh position={[0.25, 0.72, 0]}>
            <boxGeometry args={[0.5, 0.05, 0.7]} />
            <meshStandardMaterial color="#CBD5E1" />
          </mesh>
          <mesh position={[0.25, 0.36, 0]}>
            <boxGeometry args={[0.06, 0.72, 0.06]} />
            <meshStandardMaterial color="#94A3B8" />
          </mesh>
          <mesh position={[0.62, 0.62, 0]}>
            <cylinderGeometry args={[0.15, 0.18, 0.55, 12]} />
            <meshStandardMaterial
              color={studentColor}
              emissive={heat ? studentColor : "#000000"}
              emissiveIntensity={heat ? 0.25 : 0}
            />
          </mesh>
          <mesh position={[0.62, 1.02, 0]}>
            <sphereGeometry args={[0.13, 16, 12]} />
            <meshStandardMaterial color={studentColor} />
          </mesh>
        </group>
      ))}

      {heat && (
        <LeakParticles
          windows={windows}
          depth={depth}
          count={particleCount(losses.infiltrationW)}
          animate={animate}
        />
      )}
    </group>
  );
}

export default function ClassroomScene({
  classroom,
  losses,
  heatMode,
  autoRotate = false,
  interactive = true,
  reducedMotion = false,
}: ClassroomSceneProps) {
  const { width, depth, height } = roomDimensions(classroom.areaM2, classroom.ceilingHeightM);
  const span = Math.max(width, depth);
  const animate = !reducedMotion;
  const sunX = { DOGU: 1, BATI: -1, GUNEY: 0, KUZEY: 0 }[classroom.facadeOrientation];

  return (
    <Canvas
      dpr={[1, 2]}
      frameloop={animate ? "always" : "demand"}
      camera={{ position: [span * 1.0, height * 2.2, span * 1.3], fov: 40 }}
      gl={{ antialias: true, alpha: true }}
      aria-label="Sınıfın 3D dijital ikizi"
      role="img"
    >
      <ambientLight intensity={0.75} />
      <hemisphereLight args={["#ffffff", "#CBD5E1", 0.5]} />
      <directionalLight position={[sunX * 8, 9, -8]} intensity={1.1} />
      <Room classroom={classroom} losses={losses} heatMode={heatMode} animate={animate} />
      <Controls autoRotate={autoRotate && animate} interactive={interactive} />
    </Canvas>
  );
}
