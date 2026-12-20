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

    useFrame((_, delta) => {
        if (haloRef.current) {
            haloRef.current.rotation.z += delta * 0.4;
        }
    });

    return (
        <group>
            <mesh position={[0, 0.35, 0]}>
                <cylinderGeometry args={[1.0, 1.35, 0.7, 8]} />
                <meshStandardMaterial color="#10131a" metalness={0.9} roughness={0.25} />
            </mesh>
            <mesh position={[0, 3.1, 0]}>
                <cylinderGeometry args={[0.16, 0.44, 5.4, 8]} />
                <meshStandardMaterial
                    color="#171d28"
                    metalness={0.92}
                    roughness={0.2}
                    emissive="#ff7a00"
                    emissiveIntensity={0.1}
                />
            </mesh>
            {[1.35, 2.55, 3.75, 4.95].map((y, i) => (
                <mesh key={y} position={[0, y, 0]} rotation={[Math.PI / 2, 0, 0]}>
                    <torusGeometry args={[0.52 - i * 0.055, 0.022, 8, 44]} />
                    <meshBasicMaterial color="#ff9a3c" toneMapped={false} />
                </mesh>
            ))}
            <mesh position={[0, 6.1, 0]}>
                <coneGeometry args={[0.24, 1.15, 8]} />
                <meshStandardMaterial
                    color="#ff7a00"
                    emissive="#ff7a00"
                    emissiveIntensity={1.5}
                    metalness={0.5}
                    roughness={0.3}
                />
            </mesh>
            <mesh position={[0, 6.9, 0]}>
                <sphereGeometry args={[0.1, 14, 14]} />
                <meshBasicMaterial color="#ffd9b3" toneMapped={false} />
            </mesh>
            <mesh ref={haloRef} position={[0, 4.6, 0]} rotation={[Math.PI / 2, 0, 0]}>
                <torusGeometry args={[1.35, 0.012, 8, 64]} />
                <meshBasicMaterial color="#ffb166" transparent opacity={0.55} toneMapped={false} />
            </mesh>
            <pointLight position={[0, 6.9, 0]} color="#ff7a00" intensity={16} distance={14} />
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
    const radius = 7.5;

    return (
        <group>
            {solutions.slice(0, 6).map((solution, index) => {
                const angle = (index / 6) * Math.PI * 2 + Math.PI / 6;
                const x = Math.cos(angle) * radius;
                const z = Math.sin(angle) * radius;
                const active = activeSolution === index;

                return (
                    <group key={solution.id} position={[x, 0.15, z]}>
                        <mesh position={[0, 1.1, 0]}>
                            <cylinderGeometry args={[0.015, 0.015, 2.2, 6]} />
                            <meshBasicMaterial
                                color="#ffb166"
                                transparent
                                opacity={active ? 0.95 : 0.55}
                                toneMapped={false}
                            />
                        </mesh>
                        <mesh position={[0, 2.3, 0]}>
                            <sphereGeometry args={[active ? 0.1 : 0.07, 14, 14]} />
                            <meshBasicMaterial color={active ? '#ffffff' : '#ffb166'} toneMapped={false} />
                        </mesh>
                        <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.02, 0]}>
                            <ringGeometry args={[0.28, 0.34, 32]} />
                            <meshBasicMaterial
                                color="#ff9a3c"
                                transparent
                                opacity={active ? 0.95 : 0.45}
                                side={THREE.DoubleSide}
                                toneMapped={false}
                            />
                        </mesh>
                        <Html position={[0, 2.72, 0]} center zIndexRange={[15, 0]}>
                            <button
                                type="button"
                                onClick={() => onSelectSolution(index)}
                                aria-label={`${solution.title} - ${hintLabel}`}
                                className={`pointer-events-auto flex items-center gap-1.5 whitespace-nowrap rounded-full border px-2.5 py-1 text-[11px] font-medium backdrop-blur-md transition-all duration-300 ${
                                    active
                                        ? 'border-primary bg-primary text-white shadow-[0_0_24px_rgba(255,122,0,0.65)]'
                                        : 'border-white/20 bg-black/55 text-gray-100 hover:border-primary/70 hover:bg-black/75'
                                }`}
                            >
                                <span className="font-mono text-[10px] opacity-70">
                                    {String(index + 1).padStart(2, '0')}
                                </span>
                                <span>{solution.title}</span>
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

            {/* Floating data platform */}
            <mesh position={[0, -0.16, 0]}>
                <cylinderGeometry args={[10.2, 10.6, 0.32, 64]} />
                <meshStandardMaterial color="#07080c" metalness={0.88} roughness={0.35} />
            </mesh>
            <mesh position={[0, -0.5, 0]}>
                <cylinderGeometry args={[10.35, 9.6, 0.36, 64]} />
                <meshStandardMaterial color="#120d08" metalness={0.8} roughness={0.5} emissive="#ff7a00" emissiveIntensity={0.18} />
            </mesh>
            {[3.2, 5.6, 7.9, 9.7].map((r) => (
                <mesh key={r} position={[0, 0.015, 0]} rotation={[-Math.PI / 2, 0, 0]}>
                    <ringGeometry args={[r, r + 0.035, 96]} />
                    <meshBasicMaterial color="#ff9a3c" transparent opacity={r > 9 ? 0.5 : 0.22} toneMapped={false} />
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
