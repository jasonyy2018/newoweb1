'use client';

import { useLayoutEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import { Html, Sparkles } from '@react-three/drei';
import * as THREE from 'three';
import type { SolutionCard } from '../types';

interface CitySceneProps {
    solutions: SolutionCard[];
    activeSolution: number | null;
    onSelectSolution: (index: number) => void;
    hintLabel: string;
}

function mulberry32(seed: number) {
    let a = seed;
    return function random() {
        a |= 0;
        a = (a + 0x6d2b79f5) | 0;
        let t = Math.imul(a ^ (a >>> 15), 1 | a);
        t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
        return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
}

function createWindowTexture(): THREE.CanvasTexture {
    const canvas = document.createElement('canvas');
    canvas.width = 128;
    canvas.height = 256;
    const ctx = canvas.getContext('2d');
    if (!ctx) return new THREE.CanvasTexture(canvas);

    ctx.fillStyle = '#0a0c12';
    ctx.fillRect(0, 0, 128, 256);

    const cols = 6;
    const rows = 18;
    const padX = 8;
    const padY = 6;
    const cellW = (128 - padX * 2) / cols;
    const cellH = (256 - padY * 2) / rows;

    for (let r = 0; r < rows; r++) {
        for (let c = 0; c < cols; c++) {
            const lit = Math.random();
            if (lit < 0.42) {
                ctx.fillStyle = lit < 0.1 ? '#ffd9a8' : lit < 0.28 ? '#ff9a3c' : '#7a4a22';
            } else {
                ctx.fillStyle = '#12151d';
            }
            ctx.fillRect(padX + c * cellW + 1.5, padY + r * cellH + 1.5, cellW - 3, cellH - 3);
        }
    }

    const texture = new THREE.CanvasTexture(canvas);
    texture.colorSpace = THREE.SRGBColorSpace;
    texture.wrapS = THREE.RepeatWrapping;
    texture.wrapT = THREE.RepeatWrapping;
    texture.anisotropy = 4;
    return texture;
}

interface BuildingDef {
    x: number;
    z: number;
    w: number;
    d: number;
    h: number;
    rot: number;
}

function Buildings() {
    const layout = useMemo<BuildingDef[]>(() => {
        const rand = mulberry32(20261220);
        const list: BuildingDef[] = [];
        const rings = [2.4, 3.25, 4.15, 5.1, 6.05, 7.0, 7.9, 8.65];
        rings.forEach((r, ri) => {
            const count = Math.max(6, Math.floor((2 * Math.PI * r) / 1.02));
            for (let i = 0; i < count; i++) {
                const angle = (i / count) * Math.PI * 2 + ri * 0.37;
                if (rand() < 0.24) continue;
                const rr = r + (rand() - 0.5) * 0.32;
                const x = Math.cos(angle) * rr;
                const z = Math.sin(angle) * rr;
                const baseHeight = Math.max(0.7, 4.3 - rr * 0.34);
                const h = baseHeight * (0.55 + rand() * 0.95);
                list.push({
                    x,
                    z,
                    w: 0.44 + rand() * 0.42,
                    d: 0.44 + rand() * 0.42,
                    h,
                    rot: (rand() - 0.5) * 0.14,
                });
            }
        });
        return list;
    }, []);

    const texture = useMemo(() => createWindowTexture(), []);
    const meshRef = useRef<THREE.InstancedMesh>(null);

    useLayoutEffect(() => {
        const mesh = meshRef.current;
        if (!mesh) return;
        const dummy = new THREE.Object3D();
        layout.forEach((b, i) => {
            dummy.position.set(b.x, b.h / 2, b.z);
            dummy.scale.set(b.w, b.h, b.d);
            dummy.rotation.set(0, b.rot, 0);
            dummy.updateMatrix();
            mesh.setMatrixAt(i, dummy.matrix);
        });
        mesh.instanceMatrix.needsUpdate = true;
    }, [layout]);

    return (
        <instancedMesh ref={meshRef} args={[undefined, undefined, layout.length]}>
            <boxGeometry args={[1, 1, 1]} />
            <meshStandardMaterial
                map={texture}
                emissiveMap={texture}
                emissive="#ffffff"
                emissiveIntensity={1.15}
                color="#ffffff"
                roughness={0.32}
                metalness={0.72}
            />
        </instancedMesh>
    );
}

function CentralSpire() {
    const haloRef = useRef<THREE.Mesh>(null);

    useFrame(({ clock }, delta) => {
        if (haloRef.current) {
            haloRef.current.rotation.z += delta * 0.35;
            const pulse = 1 + Math.sin(clock.elapsedTime * 1.6) * 0.06;
            haloRef.current.scale.setScalar(pulse);
        }
    });

    return (
        <group>
            <mesh position={[0, 0.35, 0]}>
                <cylinderGeometry args={[1.0, 1.4, 0.7, 8]} />
                <meshStandardMaterial color="#10131a" metalness={0.9} roughness={0.25} />
            </mesh>
            <mesh position={[0, 3.5, 0]}>
                <cylinderGeometry args={[0.15, 0.46, 6.2, 8]} />
                <meshStandardMaterial
                    color="#171d28"
                    metalness={0.92}
                    roughness={0.2}
                    emissive="#ff7a00"
                    emissiveIntensity={0.12}
                />
            </mesh>
            {[1.5, 2.85, 4.2, 5.55].map((y, i) => (
                <mesh key={y} position={[0, y, 0]} rotation={[Math.PI / 2, 0, 0]}>
                    <torusGeometry args={[0.54 - i * 0.055, 0.022, 8, 44]} />
                    <meshBasicMaterial color="#ff9a3c" toneMapped={false} />
                </mesh>
            ))}
            <mesh position={[0, 7.05, 0]}>
                <coneGeometry args={[0.24, 1.25, 8]} />
                <meshStandardMaterial
                    color="#ff7a00"
                    emissive="#ff7a00"
                    emissiveIntensity={1.6}
                    metalness={0.5}
                    roughness={0.3}
                />
            </mesh>
            <mesh position={[0, 7.9, 0]}>
                <sphereGeometry args={[0.1, 14, 14]} />
                <meshBasicMaterial color="#ffe0c2" toneMapped={false} />
            </mesh>
            {/* Vertical light beam */}
            <mesh position={[0, 11, 0]}>
                <cylinderGeometry args={[0.05, 0.85, 6.2, 24, 1, true]} />
                <meshBasicMaterial
                    color="#ff7a00"
                    transparent
                    opacity={0.06}
                    side={THREE.DoubleSide}
                    depthWrite={false}
                    toneMapped={false}
                />
            </mesh>
            <mesh ref={haloRef} position={[0, 5.2, 0]} rotation={[Math.PI / 2, 0, 0]}>
                <torusGeometry args={[1.45, 0.012, 8, 64]} />
                <meshBasicMaterial color="#ffb166" transparent opacity={0.5} toneMapped={false} />
            </mesh>
            <pointLight position={[0, 7.9, 0]} color="#ff7a00" intensity={18} distance={16} />
        </group>
    );
}

function OrbitPulses() {
    const groupRef = useRef<THREE.Group>(null);
    const count = 9;

    useFrame(({ clock }) => {
        const group = groupRef.current;
        if (!group) return;
        const t = clock.elapsedTime;
        group.children.forEach((child, i) => {
            const angle = t * (0.22 + (i % 3) * 0.08) + i * 1.1;
            const radius = 3.4 + (i % 4) * 1.35;
            child.position.set(
                Math.cos(angle) * radius,
                0.55 + (i % 3) * 0.55 + Math.sin(t * 1.3 + i) * 0.2,
                Math.sin(angle) * radius
            );
        });
    });

    return (
        <group ref={groupRef}>
            {Array.from({ length: count }, (_, i) => (
                <mesh key={i}>
                    <sphereGeometry args={[0.045, 10, 10]} />
                    <meshBasicMaterial
                        color={i % 3 === 0 ? '#ffd2a6' : '#ff9a3c'}
                        toneMapped={false}
                    />
                </mesh>
            ))}
        </group>
    );
}

function Hotspots({
    solutions,
    activeSolution,
    onSelectSolution,
    hintLabel,
}: CitySceneProps) {
    const radius = 8.2;

    return (
        <group>
            {solutions.slice(0, 6).map((solution, index) => {
                const angle = (index / 6) * Math.PI * 2 + Math.PI / 6;
                const x = Math.cos(angle) * radius;
                const z = Math.sin(angle) * radius;
                const active = activeSolution === index;

                return (
                    <group key={solution.id} position={[x, 0.15, z]}>
                        <mesh position={[0, 1.2, 0]}>
                            <cylinderGeometry args={[0.012, 0.012, 2.4, 6]} />
                            <meshBasicMaterial
                                color="#ffb166"
                                transparent
                                opacity={active ? 0.95 : 0.4}
                                toneMapped={false}
                            />
                        </mesh>
                        <mesh position={[0, 2.45, 0]}>
                            <sphereGeometry args={[active ? 0.1 : 0.065, 14, 14]} />
                            <meshBasicMaterial color={active ? '#ffffff' : '#ffb166'} toneMapped={false} />
                        </mesh>
                        <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.02, 0]}>
                            <ringGeometry args={[0.26, 0.31, 32]} />
                            <meshBasicMaterial
                                color="#ff9a3c"
                                transparent
                                opacity={active ? 0.95 : 0.35}
                                side={THREE.DoubleSide}
                                toneMapped={false}
                            />
                        </mesh>
                        <Html position={[0, 2.85, 0]} center zIndexRange={[15, 0]}>
                            <button
                                type="button"
                                onClick={() => onSelectSolution(index)}
                                aria-label={`${solution.title} - ${hintLabel}`}
                                className="group pointer-events-auto relative flex h-7 w-7 items-center justify-center"
                            >
                                <span
                                    className={`flex h-7 w-7 items-center justify-center rounded-full border font-mono text-[10px] backdrop-blur-md transition-all duration-300 ${
                                        active
                                            ? 'border-primary bg-primary text-white scale-110 shadow-[0_0_26px_rgba(255,122,0,0.75)]'
                                            : 'border-white/25 bg-black/50 text-gray-200 group-hover:border-primary/80 group-hover:bg-black/75'
                                    }`}
                                >
                                    {String(index + 1).padStart(2, '0')}
                                </span>
                                <span
                                    className={`pointer-events-none absolute left-full ml-2 whitespace-nowrap rounded-full border border-white/15 bg-black/65 px-2.5 py-1 text-[10px] font-medium text-white backdrop-blur-md transition-opacity duration-200 ${
                                        active ? 'opacity-100' : 'opacity-0 group-hover:opacity-100'
                                    }`}
                                >
                                    {solution.title}
                                </span>
                            </button>
                        </Html>
                    </group>
                );
            })}
        </group>
    );
}

export default function CityScene(props: CitySceneProps) {
    return (
        <>
            <fog attach="fog" args={['#050506', 16, 42]} />

            <ambientLight intensity={0.4} />
            <directionalLight position={[7, 13, 8]} intensity={1.8} color="#ffd7b0" />
            <directionalLight position={[-8, 6, -7]} intensity={1.4} color="#4b8dff" />
            <pointLight position={[0, 4, 0]} intensity={12} color="#ff7a00" distance={18} />

            {/* Data platform */}
            <mesh position={[0, -0.16, 0]}>
                <cylinderGeometry args={[15.5, 16.2, 0.32, 64]} />
                <meshStandardMaterial color="#05060a" metalness={0.88} roughness={0.32} />
            </mesh>
            <mesh position={[0, -0.52, 0]}>
                <cylinderGeometry args={[15.8, 14.8, 0.4, 64]} />
                <meshStandardMaterial color="#120d08" metalness={0.8} roughness={0.5} emissive="#ff7a00" emissiveIntensity={0.16} />
            </mesh>
            {[3.2, 5.6, 8.0, 10.8, 13.8].map((r) => (
                <mesh key={r} position={[0, 0.015, 0]} rotation={[-Math.PI / 2, 0, 0]}>
                    <ringGeometry args={[r, r + 0.035, 96]} />
                    <meshBasicMaterial color="#ff9a3c" transparent opacity={r > 10 ? 0.28 : 0.18} toneMapped={false} />
                </mesh>
            ))}

            <Buildings />
            <CentralSpire />
            <OrbitPulses />
            <Hotspots {...props} />

            <Sparkles count={130} scale={[22, 8, 22]} size={1.8} speed={0.22} color="#ffb166" opacity={0.55} />
        </>
    );
}
