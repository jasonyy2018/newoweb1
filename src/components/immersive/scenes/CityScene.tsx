'use client';

import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { useFrame } from '@react-three/fiber';
import { MeshReflectorMaterial, Sparkles } from '@react-three/drei';
import * as THREE from 'three';
import type { SolutionCard } from '../types';
import { createNumberTexture, createPillTexture } from '../labels';

interface CitySceneProps {
    solutions: SolutionCard[];
    activeSolution: number | null;
    onSelectSolution: (index: number) => void;
    quality: 'high' | 'low';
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

/** Curtain-wall glass facade with mullions, floor bands and a few lit offices. */
function createFacadeTexture(repeatX = 1, repeatY = 1): THREE.CanvasTexture {
    const canvas = document.createElement('canvas');
    canvas.width = 128;
    canvas.height = 256;
    const ctx = canvas.getContext('2d');
    if (!ctx) return new THREE.CanvasTexture(canvas);

    const base = ctx.createLinearGradient(0, 0, 0, 256);
    base.addColorStop(0, '#131a24');
    base.addColorStop(1, '#0b0f16');
    ctx.fillStyle = base;
    ctx.fillRect(0, 0, 128, 256);

    const cols = 8;
    const rows = 20;
    const cw = 128 / cols;
    const ch = 256 / rows;

    for (let r = 0; r < rows; r++) {
        ctx.fillStyle = 'rgba(4,6,9,0.85)';
        ctx.fillRect(0, r * ch, 128, 2);
        for (let c = 0; c < cols; c++) {
            const roll = Math.random();
            const x = c * cw + 2;
            const y = r * ch + 3;
            const w = cw - 4;
            const h = ch - 4;
            if (roll < 0.035) {
                const g = ctx.createLinearGradient(0, y, 0, y + h);
                g.addColorStop(0, '#ffe9c9');
                g.addColorStop(1, '#ffb066');
                ctx.fillStyle = g;
            } else if (roll < 0.1) {
                ctx.fillStyle = '#b8793f';
            } else if (roll < 0.15) {
                ctx.fillStyle = '#2a3a52';
            } else {
                const shade = 15 + Math.floor(Math.random() * 18);
                const g = ctx.createLinearGradient(x, y, x + w, y + h);
                g.addColorStop(0, `rgb(${shade + 6},${shade + 12},${shade + 22})`);
                g.addColorStop(1, `rgb(${Math.max(0, shade - 2)},${shade + 2},${shade + 8})`);
                ctx.fillStyle = g;
            }
            ctx.fillRect(x, y, w, h);
        }
    }

    ctx.fillStyle = 'rgba(4,6,9,0.6)';
    for (let c = 0; c <= cols; c++) {
        ctx.fillRect(c * cw - 1, 0, 2, 256);
    }

    const texture = new THREE.CanvasTexture(canvas);
    texture.colorSpace = THREE.SRGBColorSpace;
    texture.wrapS = THREE.RepeatWrapping;
    texture.wrapT = THREE.RepeatWrapping;
    texture.repeat.set(repeatX, repeatY);
    texture.anisotropy = 8;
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

interface CrownDef {
    x: number;
    z: number;
    w: number;
    d: number;
    h: number;
    y: number;
    rot: number;
}

interface BeaconDef {
    x: number;
    y: number;
    z: number;
}

function useCityLayout() {
    return useMemo(() => {
        const rand = mulberry32(20261220);
        const bodies: BuildingDef[] = [];
        const crowns: CrownDef[] = [];
        const beacons: BeaconDef[] = [];

        const rings = [2.6, 3.5, 4.5, 5.6, 6.7, 7.8, 8.8];
        const avenueAngles = [0, Math.PI / 2, Math.PI, (Math.PI * 3) / 2];

        rings.forEach((r, ri) => {
            const count = Math.max(5, Math.floor((2 * Math.PI * r) / 1.28));
            for (let i = 0; i < count; i++) {
                const angle = (i / count) * Math.PI * 2 + ri * 0.31;
                const nearAvenue = avenueAngles.some((a) => {
                    const diff = Math.abs(Math.atan2(Math.sin(angle - a), Math.cos(angle - a)));
                    return diff < 0.16;
                });
                if (nearAvenue) continue;
                if (rand() < 0.26) continue;

                const rr = r + (rand() - 0.5) * 0.28;
                const x = Math.cos(angle) * rr;
                const z = Math.sin(angle) * rr;
                const baseHeight = Math.max(0.62, 3.5 - rr * 0.27);
                const h = baseHeight * (0.5 + rand() * 1.0);
                const w = 0.4 + rand() * 0.34;
                const d = 0.4 + rand() * 0.34;
                const rot = (rand() - 0.5) * 0.1;
                bodies.push({ x, z, w, d, h, rot });

                if (h > 1.7 && rand() < 0.55) {
                    const crownH = h * (0.2 + rand() * 0.2);
                    const cw = w * (0.5 + rand() * 0.2);
                    const cd = d * (0.5 + rand() * 0.2);
                    crowns.push({ x, z, w: cw, d: cd, h: crownH, y: h + crownH / 2, rot });
                    if (rand() < 0.5) {
                        beacons.push({ x, y: h + crownH + 0.1, z });
                    }
                } else if (h > 1.4 && rand() < 0.3) {
                    beacons.push({ x, y: h + 0.08, z });
                }
            }
        });

        // Distant skyline ring that fades into the haze.
        const far: BuildingDef[] = [];
        const farRand = mulberry32(9917);
        for (let i = 0; i < 84; i++) {
            const angle = (i / 84) * Math.PI * 2 + (farRand() - 0.5) * 0.08;
            const rr = 10.2 + farRand() * 3.2;
            const h = 0.8 + farRand() * 2.6;
            far.push({
                x: Math.cos(angle) * rr,
                z: Math.sin(angle) * rr,
                w: 0.7 + farRand() * 0.6,
                d: 0.7 + farRand() * 0.6,
                h,
                rot: (farRand() - 0.5) * 0.2,
            });
        }

        return { bodies, crowns, beacons, far };
    }, []);
}

function Buildings() {
    const { bodies, crowns, beacons, far } = useCityLayout();
    const bodyRef = useRef<THREE.InstancedMesh>(null);
    const crownRef = useRef<THREE.InstancedMesh>(null);
    const beaconRef = useRef<THREE.InstancedMesh>(null);
    const farRef = useRef<THREE.InstancedMesh>(null);
    const texture = useMemo(() => createFacadeTexture(), []);

    useLayoutEffect(() => {
        const dummy = new THREE.Object3D();
        const color = new THREE.Color();
        const tints = ['#ffffff', '#d9dee8', '#c4cad6', '#e8e2d8', '#b6bfcc'];

        const bodyMesh = bodyRef.current;
        if (bodyMesh) {
            bodies.forEach((b, i) => {
                dummy.position.set(b.x, b.h / 2, b.z);
                dummy.scale.set(b.w, b.h, b.d);
                dummy.rotation.set(0, b.rot, 0);
                dummy.updateMatrix();
                bodyMesh.setMatrixAt(i, dummy.matrix);
                color.set(tints[i % tints.length]);
                bodyMesh.setColorAt(i, color);
            });
            bodyMesh.instanceMatrix.needsUpdate = true;
            if (bodyMesh.instanceColor) bodyMesh.instanceColor.needsUpdate = true;
        }

        const crownMesh = crownRef.current;
        if (crownMesh) {
            crowns.forEach((c, i) => {
                dummy.position.set(c.x, c.y, c.z);
                dummy.scale.set(c.w, c.h, c.d);
                dummy.rotation.set(0, c.rot, 0);
                dummy.updateMatrix();
                crownMesh.setMatrixAt(i, dummy.matrix);
                color.set(tints[(i + 2) % tints.length]);
                crownMesh.setColorAt(i, color);
            });
            crownMesh.instanceMatrix.needsUpdate = true;
            if (crownMesh.instanceColor) crownMesh.instanceColor.needsUpdate = true;
        }

        const farMesh = farRef.current;
        if (farMesh) {
            far.forEach((b, i) => {
                dummy.position.set(b.x, b.h / 2, b.z);
                dummy.scale.set(b.w, b.h, b.d);
                dummy.rotation.set(0, b.rot, 0);
                dummy.updateMatrix();
                farMesh.setMatrixAt(i, dummy.matrix);
                color.set(i % 3 === 0 ? '#8b93a0' : '#6d7480');
                farMesh.setColorAt(i, color);
            });
            farMesh.instanceMatrix.needsUpdate = true;
            if (farMesh.instanceColor) farMesh.instanceColor.needsUpdate = true;
        }

        const beaconMesh = beaconRef.current;
        if (beaconMesh) {
            beacons.forEach((b, i) => {
                dummy.position.set(b.x, b.y, b.z);
                dummy.scale.setScalar(1);
                dummy.rotation.set(0, 0, 0);
                dummy.updateMatrix();
                beaconMesh.setMatrixAt(i, dummy.matrix);
                color.set(i % 4 === 0 ? '#ffe6cc' : '#ff8a3c');
                beaconMesh.setColorAt(i, color);
            });
            beaconMesh.instanceMatrix.needsUpdate = true;
            if (beaconMesh.instanceColor) beaconMesh.instanceColor.needsUpdate = true;
        }
    }, [bodies, crowns, beacons, far]);

    return (
        <group>
            <instancedMesh ref={bodyRef} args={[undefined, undefined, bodies.length]}>
                <boxGeometry args={[1, 1, 1]} />
                <meshStandardMaterial
                    map={texture}
                    emissiveMap={texture}
                    emissive="#ffffff"
                    emissiveIntensity={0.85}
                    color="#ffffff"
                    roughness={0.34}
                    metalness={0.62}
                    envMapIntensity={1.2}
                />
            </instancedMesh>
            {crowns.length > 0 && (
                <instancedMesh ref={crownRef} args={[undefined, undefined, crowns.length]}>
                    <boxGeometry args={[1, 1, 1]} />
                    <meshStandardMaterial
                        map={texture}
                        emissiveMap={texture}
                        emissive="#ffffff"
                        emissiveIntensity={0.8}
                        color="#ffffff"
                        roughness={0.34}
                        metalness={0.62}
                        envMapIntensity={1.2}
                    />
                </instancedMesh>
            )}
            {far.length > 0 && (
                <instancedMesh ref={farRef} args={[undefined, undefined, far.length]}>
                    <boxGeometry args={[1, 1, 1]} />
                    <meshStandardMaterial
                        map={texture}
                        emissiveMap={texture}
                        emissive="#ffffff"
                        emissiveIntensity={0.55}
                        color="#ffffff"
                        roughness={0.5}
                        metalness={0.4}
                    />
                </instancedMesh>
            )}
            {beacons.length > 0 && (
                <instancedMesh ref={beaconRef} args={[undefined, undefined, beacons.length]}>
                    <sphereGeometry args={[0.032, 8, 8]} />
                    <meshBasicMaterial toneMapped={false} />
                </instancedMesh>
            )}
        </group>
    );
}

function CentralTower() {
    const haloRef = useRef<THREE.Mesh>(null);
    const beaconRef = useRef<THREE.Mesh>(null);
    const beaconLightRef = useRef<THREE.PointLight>(null);
    const towerTexture = useMemo(() => createFacadeTexture(3, 5), []);

    useFrame(({ clock }, delta) => {
        const t = clock.elapsedTime;
        if (haloRef.current) {
            haloRef.current.rotation.z += delta * 0.28;
            haloRef.current.scale.setScalar(1 + Math.sin(t * 1.4) * 0.05);
        }
        if (beaconRef.current) {
            beaconRef.current.scale.setScalar(0.8 + Math.sin(t * 2.2) * 0.2);
        }
        if (beaconLightRef.current) {
            beaconLightRef.current.intensity = 9 + Math.sin(t * 2.2) * 3;
        }
    });

    return (
        <group>
            {/* Stone podium */}
            <mesh position={[0, 0.24, 0]}>
                <cylinderGeometry args={[1.05, 1.3, 0.48, 32]} />
                <meshStandardMaterial color="#0b0e13" metalness={0.55} roughness={0.48} envMapIntensity={1.2} />
            </mesh>
            <mesh position={[0, 0.5, 0]} rotation={[Math.PI / 2, 0, 0]}>
                <torusGeometry args={[0.92, 0.018, 8, 64]} />
                <meshBasicMaterial color="#ffb166" toneMapped={false} transparent opacity={0.9} />
            </mesh>
            {/* Glass tower with lit curtain wall */}
            <mesh position={[0, 3.85, 0]}>
                <cylinderGeometry args={[0.26, 0.6, 6.4, 32, 1, true]} />
                <meshStandardMaterial
                    map={towerTexture}
                    emissiveMap={towerTexture}
                    emissive="#ffffff"
                    emissiveIntensity={0.85}
                    color="#dfe6f0"
                    metalness={0.5}
                    roughness={0.28}
                    envMapIntensity={1.5}
                    side={THREE.DoubleSide}
                />
            </mesh>
            {/* Crown */}
            <mesh position={[0, 7.35, 0]}>
                <cylinderGeometry args={[0.12, 0.26, 0.7, 24]} />
                <meshStandardMaterial color="#12161e" metalness={0.85} roughness={0.25} envMapIntensity={1.4} />
            </mesh>
            <mesh position={[0, 7.72, 0]} rotation={[Math.PI / 2, 0, 0]}>
                <torusGeometry args={[0.2, 0.014, 8, 32]} />
                <meshBasicMaterial color="#ffb166" toneMapped={false} />
            </mesh>
            {/* Spire + beacon */}
            <mesh position={[0, 8.6, 0]}>
                <cylinderGeometry args={[0.012, 0.05, 1.5, 8]} />
                <meshStandardMaterial color="#1a1f29" emissive="#ff7a00" emissiveIntensity={0.35} metalness={0.8} roughness={0.3} />
            </mesh>
            <mesh ref={beaconRef} position={[0, 9.4, 0]}>
                <sphereGeometry args={[0.07, 16, 16]} />
                <meshBasicMaterial color="#fff1e0" toneMapped={false} />
            </mesh>
            {/* Subtle upward beam */}
            <mesh position={[0, 12, 0]}>
                <cylinderGeometry args={[0.015, 0.32, 5.2, 24, 1, true]} />
                <meshBasicMaterial
                    color="#ff9a3c"
                    transparent
                    opacity={0.04}
                    side={THREE.DoubleSide}
                    depthWrite={false}
                    toneMapped={false}
                />
            </mesh>
            <mesh ref={haloRef} position={[0, 6.0, 0]} rotation={[Math.PI / 2, 0, 0]}>
                <torusGeometry args={[1.0, 0.008, 8, 64]} />
                <meshBasicMaterial color="#ffb166" transparent opacity={0.3} toneMapped={false} />
            </mesh>
            <pointLight ref={beaconLightRef} position={[0, 9.0, 0]} color="#ff7a00" intensity={10} distance={15} />
        </group>
    );
}

function TrafficStreams() {
    const meshRef = useRef<THREE.InstancedMesh>(null);
    const roads = useMemo(
        () => [
            { radius: 3.05, speed: 0.16, direction: 1, count: 12 },
            { radius: 5.05, speed: 0.1, direction: -1, count: 16 },
            { radius: 7.25, speed: 0.075, direction: 1, count: 18 },
        ],
        []
    );
    const total = roads.reduce((sum, r) => sum + r.count, 0);

    useLayoutEffect(() => {
        const mesh = meshRef.current;
        if (!mesh) return;
        const color = new THREE.Color();
        let idx = 0;
        roads.forEach((road) => {
            for (let i = 0; i < road.count; i++) {
                color.set(i % 3 === 0 ? '#ffcf9e' : road.direction > 0 ? '#ff9a3c' : '#ff6a3d');
                mesh.setColorAt(idx, color);
                idx++;
            }
        });
        if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
    }, [roads]);

    useFrame(({ clock }) => {
        const mesh = meshRef.current;
        if (!mesh) return;
        const t = clock.elapsedTime;
        const dummy = new THREE.Object3D();
        let idx = 0;
        roads.forEach((road, ri) => {
            for (let i = 0; i < road.count; i++) {
                const angle = (i / road.count) * Math.PI * 2 + t * road.speed * road.direction + ri * 0.7;
                dummy.position.set(Math.cos(angle) * road.radius, 0.07, Math.sin(angle) * road.radius);
                dummy.rotation.set(0, -angle + (road.direction > 0 ? 0 : Math.PI), 0);
                dummy.scale.set(1, 1, 1);
                dummy.updateMatrix();
                mesh.setMatrixAt(idx, dummy.matrix);
                idx++;
            }
        });
        mesh.instanceMatrix.needsUpdate = true;
    });

    return (
        <instancedMesh ref={meshRef} args={[undefined, undefined, total]}>
            <boxGeometry args={[0.035, 0.02, 0.32]} />
            <meshBasicMaterial toneMapped={false} transparent opacity={0.9} />
        </instancedMesh>
    );
}

function StreetLights() {
    const meshRef = useRef<THREE.InstancedMesh>(null);
    const items = useMemo(() => {
        const rand = mulberry32(4242);
        const list: { x: number; y: number; z: number }[] = [];
        [3.05, 5.05, 7.25, 9.6].forEach((r, ri) => {
            const count = 24 + ri * 6;
            for (let i = 0; i < count; i++) {
                const angle = (i / count) * Math.PI * 2 + ri * 0.4;
                list.push({ x: Math.cos(angle) * r, y: 0.2 + rand() * 0.1, z: Math.sin(angle) * r });
            }
        });
        return list;
    }, []);

    useLayoutEffect(() => {
        const mesh = meshRef.current;
        if (!mesh) return;
        const dummy = new THREE.Object3D();
        const color = new THREE.Color();
        items.forEach((item, i) => {
            dummy.position.set(item.x, item.y, item.z);
            dummy.scale.setScalar(1);
            dummy.updateMatrix();
            mesh.setMatrixAt(i, dummy.matrix);
            color.set(i % 3 === 0 ? '#ffe2bf' : '#ffb166');
            mesh.setColorAt(i, color);
        });
        mesh.instanceMatrix.needsUpdate = true;
        if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
    }, [items]);

    return (
        <instancedMesh ref={meshRef} args={[undefined, undefined, items.length]}>
            <sphereGeometry args={[0.028, 8, 8]} />
            <meshBasicMaterial toneMapped={false} />
        </instancedMesh>
    );
}

function OrbitPulses() {
    const groupRef = useRef<THREE.Group>(null);
    const count = 7;

    useFrame(({ clock }) => {
        const group = groupRef.current;
        if (!group) return;
        const t = clock.elapsedTime;
        group.children.forEach((child, i) => {
            const angle = t * (0.18 + (i % 3) * 0.07) + i * 1.3;
            const radius = 3.8 + (i % 4) * 1.25;
            child.position.set(
                Math.cos(angle) * radius,
                1.4 + (i % 3) * 0.85 + Math.sin(t * 1.1 + i) * 0.18,
                Math.sin(angle) * radius
            );
        });
    });

    return (
        <group ref={groupRef}>
            {Array.from({ length: count }, (_, i) => (
                <mesh key={i}>
                    <sphereGeometry args={[0.032, 10, 10]} />
                    <meshBasicMaterial color={i % 3 === 0 ? '#ffd2a6' : '#ff9a3c'} toneMapped={false} />
                </mesh>
            ))}
        </group>
    );
}

function Hotspots({ solutions, activeSolution, onSelectSolution }: CitySceneProps) {
    const radius = 8.7;
    const [hovered, setHovered] = useState<number | null>(null);
    const items = useMemo(() => solutions.slice(0, 6), [solutions]);
    const numberTextures = useMemo(() => items.map((_, i) => createNumberTexture(i + 1)), [items]);
    const labelTextures = useMemo(() => items.map((s) => createPillTexture(s.title)), [items]);

    useEffect(() => {
        document.body.style.cursor = hovered !== null ? 'pointer' : '';
        return () => {
            document.body.style.cursor = '';
        };
    }, [hovered]);

    return (
        <group>
            {items.map((solution, index) => {
                const angle = (index / 6) * Math.PI * 2 + Math.PI / 6;
                const x = Math.cos(angle) * radius;
                const z = Math.sin(angle) * radius;
                const active = activeSolution === index;
                const showLabel = active || hovered === index;
                const label = labelTextures[index];
                const labelWidth = 0.36 * label.aspect;

                return (
                    <group key={solution.id} position={[x, 0.1, z]}>
                        <mesh position={[0, 1.75, 0]}>
                            <cylinderGeometry args={[0.01, 0.01, 3.5, 6]} />
                            <meshBasicMaterial
                                color="#ffb166"
                                transparent
                                opacity={active ? 0.9 : 0.28}
                                toneMapped={false}
                            />
                        </mesh>
                        <mesh position={[0, 3.55, 0]}>
                            <sphereGeometry args={[active ? 0.085 : 0.05, 14, 14]} />
                            <meshBasicMaterial color={active ? '#ffffff' : '#ffb166'} toneMapped={false} />
                        </mesh>
                        <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.02, 0]}>
                            <ringGeometry args={[0.24, 0.29, 32]} />
                            <meshBasicMaterial
                                color="#ff9a3c"
                                transparent
                                opacity={active ? 0.95 : 0.3}
                                side={THREE.DoubleSide}
                                toneMapped={false}
                            />
                        </mesh>

                        {/* Number badge */}
                        <sprite
                            position={[0, 3.95, 0]}
                            scale={active ? [0.52, 0.52, 1] : [0.44, 0.44, 1]}
                            renderOrder={20}
                        >
                            <spriteMaterial
                                map={numberTextures[index]}
                                transparent
                                depthTest={false}
                                depthWrite={false}
                                toneMapped={false}
                                color={active ? '#ffb166' : '#ffffff'}
                            />
                        </sprite>

                        {/* Solution name on hover / active */}
                        {showLabel && (
                            <sprite
                                position={[0.3 + labelWidth / 2, 3.95, 0]}
                                scale={[labelWidth, 0.36, 1]}
                                renderOrder={21}
                            >
                                <spriteMaterial
                                    map={label.texture}
                                    transparent
                                    depthTest={false}
                                    depthWrite={false}
                                    toneMapped={false}
                                />
                            </sprite>
                        )}

                        {/* Invisible hit area for pointer + touch */}
                        <mesh
                            position={[0, 3.95, 0]}
                            onPointerOver={(event) => {
                                event.stopPropagation();
                                setHovered(index);
                            }}
                            onPointerOut={() => setHovered((prev) => (prev === index ? null : prev))}
                            onClick={(event) => {
                                event.stopPropagation();
                                onSelectSolution(index);
                            }}
                        >
                            <sphereGeometry args={[0.38, 8, 8]} />
                            <meshBasicMaterial transparent opacity={0} depthWrite={false} />
                        </mesh>
                    </group>
                );
            })}
        </group>
    );
}

export default function CityScene(props: CitySceneProps) {
    const { quality } = props;

    return (
        <>
            <fog attach="fog" args={['#06070a', 17, 42]} />

            <ambientLight intensity={0.16} />
            <directionalLight position={[6, 16, 10]} intensity={1.2} color="#b9ccff" />
            <directionalLight position={[-7, 5, -6]} intensity={0.9} color="#ffb166" />
            <pointLight position={[0, 5, 0]} intensity={10} color="#ff7a00" distance={18} />

            {/* Wet asphalt platform with reflections */}
            <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0, 0]}>
                <circleGeometry args={[17, 72]} />
                {quality === 'high' ? (
                    <MeshReflectorMaterial
                        blur={[320, 90]}
                        resolution={512}
                        mixBlur={1}
                        mixStrength={2.4}
                        mixContrast={1}
                        depthScale={1.1}
                        minDepthThreshold={0.4}
                        maxDepthThreshold={1.4}
                        color="#05070a"
                        metalness={0.72}
                        roughness={0.82}
                        mirror={0}
                    />
                ) : (
                    <meshStandardMaterial color="#06080b" metalness={0.85} roughness={0.4} />
                )}
            </mesh>

            {/* Road rings */}
            {[3.05, 5.05, 7.25, 9.6, 12.4].map((r) => (
                <mesh key={r} position={[0, 0.012, 0]} rotation={[-Math.PI / 2, 0, 0]}>
                    <ringGeometry args={[r, r + 0.03, 96]} />
                    <meshBasicMaterial
                        color="#ff9a3c"
                        transparent
                        opacity={r > 10 ? 0.14 : 0.12}
                        toneMapped={false}
                    />
                </mesh>
            ))}

            <Buildings />
            <CentralTower />
            <TrafficStreams />
            <StreetLights />
            <OrbitPulses />
            <Hotspots {...props} />

            <Sparkles count={70} scale={[24, 9, 24]} size={1.2} speed={0.2} color="#ffcf9e" opacity={0.35} />
        </>
    );
}
