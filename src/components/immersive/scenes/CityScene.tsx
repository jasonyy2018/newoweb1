'use client';

import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { useFrame } from '@react-three/fiber';
import { Line, MeshReflectorMaterial } from '@react-three/drei';
import * as THREE from 'three';
import type { SolutionCard } from '../types';
import { createNumberTexture, createPillTexture } from '../labels';

interface CitySceneProps {
    solutions: SolutionCard[];
    activeSolution: number | null;
    onSelectSolution: (index: number) => void;
    quality: 'high' | 'low';
}

/* -------------------------------------------------------------------------- */
/*  Utilities                                                                 */
/* -------------------------------------------------------------------------- */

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

/** Curtain-wall glass facade with mullions, floor bands and a mix of lit offices. */
function createFacadeTexture(repeatX = 1, repeatY = 1, seed = 7): THREE.CanvasTexture {
    const canvas = document.createElement('canvas');
    canvas.width = 128;
    canvas.height = 256;
    const ctx = canvas.getContext('2d');
    if (!ctx) return new THREE.CanvasTexture(canvas);

    const rand = mulberry32(seed);
    const base = ctx.createLinearGradient(0, 0, 0, 256);
    base.addColorStop(0, '#16202e');
    base.addColorStop(1, '#0a0f18');
    ctx.fillStyle = base;
    ctx.fillRect(0, 0, 128, 256);

    const cols = 8;
    const rows = 20;
    const cw = 128 / cols;
    const ch = 256 / rows;

    for (let r = 0; r < rows; r++) {
        ctx.fillStyle = 'rgba(3,5,8,0.9)';
        ctx.fillRect(0, r * ch, 128, 2);
        for (let c = 0; c < cols; c++) {
            const roll = rand();
            const x = c * cw + 2;
            const y = r * ch + 3;
            const w = cw - 4;
            const h = ch - 4;
            if (roll < 0.045) {
                const g = ctx.createLinearGradient(0, y, 0, y + h);
                g.addColorStop(0, '#fff0d8');
                g.addColorStop(1, '#ffae5e');
                ctx.fillStyle = g;
            } else if (roll < 0.085) {
                const g = ctx.createLinearGradient(0, y, 0, y + h);
                g.addColorStop(0, '#e6f1ff');
                g.addColorStop(1, '#9dc2ff');
                ctx.fillStyle = g;
            } else if (roll < 0.13) {
                ctx.fillStyle = '#b8793f';
            } else if (roll < 0.18) {
                ctx.fillStyle = '#2c4162';
            } else {
                const shade = 14 + Math.floor(rand() * 20);
                const g = ctx.createLinearGradient(x, y, x + w, y + h);
                g.addColorStop(0, `rgb(${shade + 6},${shade + 14},${shade + 28})`);
                g.addColorStop(1, `rgb(${Math.max(0, shade - 2)},${shade + 3},${shade + 10})`);
                ctx.fillStyle = g;
            }
            ctx.fillRect(x, y, w, h);
        }
    }

    ctx.fillStyle = 'rgba(3,5,8,0.65)';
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

/** Cool blue glass facade with vertical LED strips for Shanghai Tower. */
function createTowerGlassTexture(): THREE.CanvasTexture {
    const canvas = document.createElement('canvas');
    canvas.width = 256;
    canvas.height = 512;
    const ctx = canvas.getContext('2d');
    if (!ctx) return new THREE.CanvasTexture(canvas);

    const rand = mulberry32(555);
    const base = ctx.createLinearGradient(0, 0, 256, 0);
    base.addColorStop(0, '#0e1b2d');
    base.addColorStop(0.5, '#14263d');
    base.addColorStop(1, '#0b1626');
    ctx.fillStyle = base;
    ctx.fillRect(0, 0, 256, 512);

    const cols = 16;
    const rows = 24;
    const cw = 256 / cols;
    const ch = 512 / rows;

    for (let r = 0; r < rows; r++) {
        ctx.fillStyle = 'rgba(3,6,10,0.75)';
        ctx.fillRect(0, r * ch, 256, 1.5);
        for (let c = 0; c < cols; c++) {
            const roll = rand();
            const x = c * cw + 1.5;
            const y = r * ch + 2.5;
            const w = cw - 3;
            const h = ch - 3.5;
            if (roll < 0.07) {
                const g = ctx.createLinearGradient(0, y, 0, y + h);
                g.addColorStop(0, '#f2f7ff');
                g.addColorStop(1, '#a9c9ff');
                ctx.fillStyle = g;
            } else if (roll < 0.12) {
                const g = ctx.createLinearGradient(0, y, 0, y + h);
                g.addColorStop(0, '#ffe9c9');
                g.addColorStop(1, '#ffb066');
                ctx.fillStyle = g;
            } else {
                const shade = 12 + Math.floor(rand() * 16);
                const g = ctx.createLinearGradient(x, y, x + w, y + h);
                g.addColorStop(0, `rgb(${shade + 6},${shade + 18},${shade + 38})`);
                g.addColorStop(1, `rgb(${Math.max(0, shade)},${shade + 8},${shade + 22})`);
                ctx.fillStyle = g;
            }
            ctx.fillRect(x, y, w, h);
        }
    }

    for (let c = 0; c < cols; c += 4) {
        const x = c * cw + 1;
        const g = ctx.createLinearGradient(x, 0, x + 2.5, 0);
        g.addColorStop(0, 'rgba(190,220,255,0)');
        g.addColorStop(0.5, 'rgba(200,228,255,0.55)');
        g.addColorStop(1, 'rgba(190,220,255,0)');
        ctx.fillStyle = g;
        ctx.fillRect(x, 0, 2.5, 512);
    }
    ctx.fillStyle = 'rgba(3,6,10,0.5)';
    for (let c = 0; c <= cols; c++) {
        ctx.fillRect(c * cw - 0.75, 0, 1.5, 512);
    }

    const texture = new THREE.CanvasTexture(canvas);
    texture.colorSpace = THREE.SRGBColorSpace;
    texture.wrapS = THREE.RepeatWrapping;
    texture.wrapT = THREE.RepeatWrapping;
    texture.repeat.set(3, 3.2);
    texture.anisotropy = 8;
    return texture;
}

/** Twisted, tapered rounded-triangle tower geometry (Shanghai Tower silhouette). */
function createShanghaiTowerGeometry(
    height: number,
    baseRadius: number,
    topRadius: number,
    twist: number,
    radial = 72,
    rows = 72
): THREE.BufferGeometry {
    const positions: number[] = [];
    const uvs: number[] = [];
    const indices: number[] = [];

    for (let i = 0; i <= rows; i++) {
        const t = i / rows;
        const y = t * height;
        const taper = THREE.MathUtils.lerp(baseRadius, topRadius, Math.pow(t, 1.15));
        const twistAngle = twist * Math.pow(t, 1.05);
        for (let j = 0; j <= radial; j++) {
            const theta = (j / radial) * Math.PI * 2;
            const lobe = 1 + 0.13 * Math.cos(3 * theta) + 0.025 * Math.cos(6 * theta);
            const r = taper * lobe;
            const a = theta + twistAngle;
            positions.push(Math.cos(a) * r, y, Math.sin(a) * r);
            uvs.push(j / radial, t);
        }
    }
    for (let i = 0; i < rows; i++) {
        for (let j = 0; j < radial; j++) {
            const a = i * (radial + 1) + j;
            const b = a + radial + 1;
            indices.push(a, b, a + 1, b, b + 1, a + 1);
        }
    }

    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
    geometry.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
    geometry.setIndex(indices);
    geometry.computeVertexNormals();
    return geometry;
}

/** SWFC silhouette: tapered blade with the trapezoidal "bottle opener" aperture. */
function createSwfcGeometry(): THREE.ExtrudeGeometry {
    const shape = new THREE.Shape();
    shape.moveTo(-0.36, 0);
    shape.lineTo(0.36, 0);
    shape.lineTo(0.3, 3.2);
    shape.lineTo(0.26, 4.0);
    shape.lineTo(0.25, 4.5);
    shape.lineTo(0.21, 4.92);
    shape.lineTo(-0.21, 4.92);
    shape.lineTo(-0.25, 4.5);
    shape.lineTo(-0.26, 4.0);
    shape.lineTo(-0.3, 3.2);
    shape.closePath();

    const hole = new THREE.Path();
    hole.moveTo(-0.1, 4.1);
    hole.lineTo(0.1, 4.1);
    hole.lineTo(0.155, 4.6);
    hole.lineTo(-0.155, 4.6);
    hole.closePath();
    shape.holes.push(hole);

    const depth = 0.42;
    const geometry = new THREE.ExtrudeGeometry(shape, {
        depth,
        bevelEnabled: false,
        curveSegments: 1,
        steps: 1,
    });
    geometry.translate(0, 0, -depth / 2);
    return geometry;
}

function createGlowTexture(): THREE.CanvasTexture {
    const canvas = document.createElement('canvas');
    canvas.width = 128;
    canvas.height = 128;
    const ctx = canvas.getContext('2d');
    if (ctx) {
        const g = ctx.createRadialGradient(64, 64, 0, 64, 64, 64);
        g.addColorStop(0, 'rgba(255,255,255,0.85)');
        g.addColorStop(0.35, 'rgba(255,255,255,0.28)');
        g.addColorStop(0.7, 'rgba(255,255,255,0.07)');
        g.addColorStop(1, 'rgba(255,255,255,0)');
        ctx.fillStyle = g;
        ctx.fillRect(0, 0, 128, 128);
    }
    const texture = new THREE.CanvasTexture(canvas);
    texture.colorSpace = THREE.SRGBColorSpace;
    return texture;
}

function createMistTexture(): THREE.CanvasTexture {
    const canvas = document.createElement('canvas');
    canvas.width = 512;
    canvas.height = 128;
    const ctx = canvas.getContext('2d');
    if (ctx) {
        const rand = mulberry32(808);
        ctx.clearRect(0, 0, 512, 128);
        for (let i = 0; i < 46; i++) {
            const x = rand() * 512;
            const y = 30 + rand() * 68;
            const r = 22 + rand() * 46;
            const g = ctx.createRadialGradient(x, y, 0, x, y, r);
            g.addColorStop(0, 'rgba(255,255,255,0.16)');
            g.addColorStop(1, 'rgba(255,255,255,0)');
            ctx.fillStyle = g;
            ctx.beginPath();
            ctx.arc(x, y, r, 0, Math.PI * 2);
            ctx.fill();
        }
    }
    const texture = new THREE.CanvasTexture(canvas);
    texture.colorSpace = THREE.SRGBColorSpace;
    texture.wrapS = THREE.RepeatWrapping;
    texture.wrapT = THREE.ClampToEdgeWrapping;
    texture.repeat.set(2, 1);
    return texture;
}

function createRippleTexture(): THREE.CanvasTexture {
    const canvas = document.createElement('canvas');
    canvas.width = 256;
    canvas.height = 256;
    const ctx = canvas.getContext('2d');
    if (ctx) {
        const rand = mulberry32(404);
        ctx.clearRect(0, 0, 256, 256);
        for (let i = 0; i < 160; i++) {
            const x = rand() * 256;
            const y = rand() * 256;
            const w = 8 + rand() * 34;
            const h = 0.6 + rand() * 1.6;
            const warm = rand() < 0.35;
            ctx.fillStyle = warm
                ? `rgba(255,190,130,${0.05 + rand() * 0.1})`
                : `rgba(160,205,255,${0.04 + rand() * 0.08})`;
            ctx.beginPath();
            ctx.ellipse(x, y, w, h, 0, 0, Math.PI * 2);
            ctx.fill();
        }
    }
    const texture = new THREE.CanvasTexture(canvas);
    texture.colorSpace = THREE.SRGBColorSpace;
    texture.wrapS = THREE.RepeatWrapping;
    texture.wrapT = THREE.RepeatWrapping;
    texture.repeat.set(3, 2.5);
    return texture;
}

function createSkyTexture(): THREE.CanvasTexture {
    const canvas = document.createElement('canvas');
    canvas.width = 512;
    canvas.height = 256;
    const ctx = canvas.getContext('2d');
    if (ctx) {
        const g = ctx.createLinearGradient(0, 0, 0, 256);
        g.addColorStop(0, '#02030a');
        g.addColorStop(0.32, '#04070f');
        g.addColorStop(0.44, '#0b101c');
        g.addColorStop(0.5, '#2a1c18');
        g.addColorStop(0.55, '#1a120f');
        g.addColorStop(1, '#080606');
        ctx.fillStyle = g;
        ctx.fillRect(0, 0, 512, 256);

        const rand = mulberry32(1212);
        for (let i = 0; i < 40; i++) {
            const x = rand() * 512;
            const y = 92 + rand() * 40;
            const r = 30 + rand() * 70;
            const warm = rand() < 0.6;
            const cg = ctx.createRadialGradient(x, y, 0, x, y, r);
            cg.addColorStop(0, warm ? 'rgba(120,78,54,0.12)' : 'rgba(40,52,84,0.12)');
            cg.addColorStop(1, 'rgba(0,0,0,0)');
            ctx.fillStyle = cg;
            ctx.fillRect(x - r, y - r, r * 2, r * 2);
        }
    }
    const texture = new THREE.CanvasTexture(canvas);
    texture.colorSpace = THREE.SRGBColorSpace;
    texture.wrapS = THREE.RepeatWrapping;
    return texture;
}

/* -------------------------------------------------------------------------- */
/*  Shared small components                                                   */
/* -------------------------------------------------------------------------- */

function PulseBeacon({
    position,
    color,
    size = 0.05,
    speed = 2,
    phase = 0,
}: {
    position: [number, number, number];
    color: string;
    size?: number;
    speed?: number;
    phase?: number;
}) {
    const ref = useRef<THREE.Mesh>(null);
    useFrame(({ clock }) => {
        if (!ref.current) return;
        const s = 0.65 + Math.sin(clock.elapsedTime * speed + phase) * 0.35;
        ref.current.scale.setScalar(Math.max(0.2, s));
    });
    return (
        <mesh ref={ref} position={position}>
            <sphereGeometry args={[size, 10, 10]} />
            <meshBasicMaterial color={color} toneMapped={false} />
        </mesh>
    );
}

function Strut({
    from,
    to,
    radius,
    topRadius = radius,
    color = '#bdb6cc',
    emissive = '#ff5ad9',
    emissiveIntensity = 0.2,
}: {
    from: [number, number, number];
    to: [number, number, number];
    radius: number;
    topRadius?: number;
    color?: string;
    emissive?: string;
    emissiveIntensity?: number;
}) {
    const { position, quaternion, length } = useMemo(() => {
        const a = new THREE.Vector3(...from);
        const b = new THREE.Vector3(...to);
        const dir = b.clone().sub(a);
        const len = dir.length();
        const q = new THREE.Quaternion().setFromUnitVectors(
            new THREE.Vector3(0, 1, 0),
            dir.normalize()
        );
        const mid = a.clone().add(b).multiplyScalar(0.5);
        return { position: mid, quaternion: q, length: len };
    }, [from, to]);

    return (
        <mesh position={position} quaternion={quaternion}>
            <cylinderGeometry args={[topRadius, radius, length, 10]} />
            <meshStandardMaterial
                color={color}
                emissive={emissive}
                emissiveIntensity={emissiveIntensity}
                metalness={0.55}
                roughness={0.34}
                envMapIntensity={1.25}
            />
        </mesh>
    );
}

/* -------------------------------------------------------------------------- */
/*  Environment: night sky, Lujiazui land, Huangpu River                      */
/* -------------------------------------------------------------------------- */

function SkyDome() {
    const texture = useMemo(() => createSkyTexture(), []);
    return (
        <mesh renderOrder={-100}>
            <sphereGeometry args={[70, 40, 24]} />
            <meshBasicMaterial
                map={texture}
                side={THREE.BackSide}
                depthWrite={false}
                depthTest={false}
                fog={false}
                toneMapped={false}
            />
        </mesh>
    );
}

function LujiazuiLand() {
    return (
        <group>
            {/* Peninsula ground */}
            <mesh position={[0, -0.16, -5.1]}>
                <boxGeometry args={[40, 0.32, 13.8]} />
                <meshStandardMaterial color="#06080c" roughness={0.85} metalness={0.25} />
            </mesh>
            {/* Stone embankment along the river */}
            <mesh position={[0, -0.12, 1.86]}>
                <boxGeometry args={[40, 0.34, 0.14]} />
                <meshStandardMaterial color="#0b0f16" roughness={0.6} metalness={0.4} />
            </mesh>
            {/* Warm promenade light strip */}
            <mesh position={[0, 0.035, 1.9]}>
                <boxGeometry args={[36, 0.018, 0.05]} />
                <meshBasicMaterial color="#ffb166" transparent opacity={0.6} toneMapped={false} />
            </mesh>
        </group>
    );
}

function WaterRipples() {
    const texA = useMemo(() => createRippleTexture(), []);
    const texB = useMemo(() => createRippleTexture(), []);
    useFrame(({ clock }) => {
        const t = clock.elapsedTime;
        texA.offset.set(t * 0.012, t * 0.004);
        texB.offset.set(-t * 0.008, -t * 0.003);
    });
    return (
        <>
            <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.238, 12.9]}>
                <planeGeometry args={[70, 22.2]} />
                <meshBasicMaterial
                    map={texA}
                    transparent
                    opacity={0.75}
                    depthWrite={false}
                    blending={THREE.AdditiveBlending}
                />
            </mesh>
            <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.234, 12.9]}>
                <planeGeometry args={[70, 22.2]} />
                <meshBasicMaterial
                    map={texB}
                    transparent
                    opacity={0.5}
                    depthWrite={false}
                    blending={THREE.AdditiveBlending}
                />
            </mesh>
        </>
    );
}

function HuangpuRiver({ quality }: { quality: 'high' | 'low' }) {
    return (
        <group>
            <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.25, 12.9]}>
                <planeGeometry args={[70, 22.2]} />
                {quality === 'high' ? (
                    <MeshReflectorMaterial
                        resolution={512}
                        blur={[300, 80]}
                        mixBlur={1.2}
                        mixStrength={2.2}
                        mixContrast={1.1}
                        depthScale={0.5}
                        minDepthThreshold={0.4}
                        maxDepthThreshold={1.5}
                        color="#8ea4bd"
                        metalness={0.6}
                        roughness={0.32}
                        mirror={0.5}
                    />
                ) : (
                    <meshStandardMaterial color="#04101a" metalness={0.9} roughness={0.25} envMapIntensity={1.4} />
                )}
            </mesh>
            <WaterRipples />
        </group>
    );
}

function CityHaze() {
    const glow = useMemo(() => createGlowTexture(), []);
    return (
        <group>
            <sprite position={[-0.5, 2.2, -6]} scale={[16, 9, 1]}>
                <spriteMaterial
                    map={glow}
                    color="#ff8a3c"
                    transparent
                    opacity={0.13}
                    depthWrite={false}
                    blending={THREE.AdditiveBlending}
                />
            </sprite>
            <sprite position={[2.5, 3.0, -7]} scale={[12, 8, 1]}>
                <spriteMaterial
                    map={glow}
                    color="#4b8dff"
                    transparent
                    opacity={0.07}
                    depthWrite={false}
                    blending={THREE.AdditiveBlending}
                />
            </sprite>
        </group>
    );
}

function scrollTexture(texture: THREE.Texture, x: number) {
    texture.offset.x = x;
}

function MistLayer() {
    const texture = useMemo(() => createMistTexture(), []);
    useFrame(({ clock }) => {
        scrollTexture(texture, clock.elapsedTime * 0.004);
    });
    return (
        <mesh position={[0, 0.7, 3.2]} renderOrder={6}>
            <planeGeometry args={[30, 2.2]} />
            <meshBasicMaterial
                map={texture}
                transparent
                opacity={0.5}
                depthWrite={false}
                blending={THREE.AdditiveBlending}
                color="#ffb98a"
                fog={false}
            />
        </mesh>
    );
}

/* -------------------------------------------------------------------------- */
/*  Generic Lujiazui / Pudong skyline                                         */
/* -------------------------------------------------------------------------- */

interface BuildingDef {
    x: number;
    z: number;
    w: number;
    d: number;
    h: number;
    rot: number;
}

interface BeaconDef {
    x: number;
    y: number;
    z: number;
}

// Landmark coordinates (shared by the scene layout and generic-building exclusion zones).
const LANDMARK_POS = {
    convention: [-3.95, 0, 1.25] as [number, number, number],
    pearl: [-3.2, 0, 0.3] as [number, number, number],
    shanghaiTower: [0.75, 0, -0.9] as [number, number, number],
    swfc: [2.6, 0, -0.25] as [number, number, number],
    jinMao: [1.4, 0, 0.65] as [number, number, number],
    ifcA: [-0.25, 0, 0.15] as [number, number, number],
    ifcB: [0.15, 0, -0.3] as [number, number, number],
    boc: [-1.45, 0, -0.3] as [number, number, number],
    aurora: [-2.45, 0, -1.5] as [number, number, number],
};

const LANDMARK_EXCLUSIONS: { x: number; z: number; r: number }[] = [
    { x: LANDMARK_POS.pearl[0], z: LANDMARK_POS.pearl[2], r: 0.9 },
    { x: LANDMARK_POS.shanghaiTower[0], z: LANDMARK_POS.shanghaiTower[2], r: 0.95 },
    { x: LANDMARK_POS.swfc[0], z: LANDMARK_POS.swfc[2], r: 0.7 },
    { x: LANDMARK_POS.jinMao[0], z: LANDMARK_POS.jinMao[2], r: 0.65 },
    { x: LANDMARK_POS.ifcA[0], z: LANDMARK_POS.ifcA[2], r: 0.55 },
    { x: LANDMARK_POS.ifcB[0], z: LANDMARK_POS.ifcB[2], r: 0.55 },
    { x: LANDMARK_POS.boc[0], z: LANDMARK_POS.boc[2], r: 0.6 },
    { x: LANDMARK_POS.aurora[0], z: LANDMARK_POS.aurora[2], r: 0.6 },
    { x: LANDMARK_POS.convention[0], z: LANDMARK_POS.convention[2], r: 0.7 },
];

function useLujiazuiLayout() {
    return useMemo(() => {
        const rand = mulberry32(20261221);
        const bodies: BuildingDef[] = [];
        const beacons: BeaconDef[] = [];

        for (let attempt = 0; attempt < 900 && bodies.length < 96; attempt++) {
            const x = (rand() * 2 - 1) * 9;
            const z = -8.5 + rand() * 8.7;
            const ellipse = (x / 9.2) ** 2 + ((z + 2.6) / 4.9) ** 2;
            if (ellipse > 1.15) continue;
            if (LANDMARK_EXCLUSIONS.some((l) => Math.hypot(x - l.x, z - l.z) < l.r)) continue;

            const d = Math.sqrt((x / 7.5) ** 2 + ((z + 2.4) / 4.2) ** 2);
            const core = THREE.MathUtils.clamp(1 - d, 0, 1);
            const h = THREE.MathUtils.clamp(0.55 + core * (0.8 + rand() * 1.6) + rand() * 0.5, 0.5, 2.45);
            const w = 0.35 + rand() * 0.5;
            const dd = 0.35 + rand() * 0.45;
            const rot = (rand() - 0.5) * 0.25;
            bodies.push({ x, z, w, d: dd, h, rot });
            if (h > 1.8) {
                beacons.push({ x, y: h + 0.08, z });
            }
        }

        // Distant Pudong skyline fading into the haze.
        const far: BuildingDef[] = [];
        const farRand = mulberry32(9917);
        for (let i = 0; i < 130; i++) {
            const backBand = farRand() < 0.72;
            const x = backBand ? (farRand() * 2 - 1) * 27 : (farRand() < 0.5 ? -1 : 1) * (11 + farRand() * 15);
            const z = backBand ? -10.5 - farRand() * 7 : -5 + farRand() * 7;
            const h = 0.5 + farRand() * 1.5;
            far.push({
                x,
                z,
                w: 0.7 + farRand() * 0.9,
                d: 0.7 + farRand() * 0.9,
                h,
                rot: (farRand() - 0.5) * 0.3,
            });
        }

        return { bodies, beacons, far };
    }, []);
}

function Buildings() {
    const { bodies, beacons, far } = useLujiazuiLayout();
    const bodyRef = useRef<THREE.InstancedMesh>(null);
    const beaconRef = useRef<THREE.InstancedMesh>(null);
    const farRef = useRef<THREE.InstancedMesh>(null);
    const texture = useMemo(() => createFacadeTexture(1, 1, 21), []);
    const farTexture = useMemo(() => createFacadeTexture(1, 1, 22), []);

    useLayoutEffect(() => {
        const dummy = new THREE.Object3D();
        const color = new THREE.Color();
        const tints = ['#ffffff', '#d6e0ee', '#c2cfe2', '#e6e2da', '#b4c2d6'];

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

        const farMesh = farRef.current;
        if (farMesh) {
            far.forEach((b, i) => {
                dummy.position.set(b.x, b.h / 2, b.z);
                dummy.scale.set(b.w, b.h, b.d);
                dummy.rotation.set(0, b.rot, 0);
                dummy.updateMatrix();
                farMesh.setMatrixAt(i, dummy.matrix);
                color.set(i % 3 === 0 ? '#6f7a8c' : '#525c6c');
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
                color.set(i % 3 === 0 ? '#ff6a55' : '#ff8a3c');
                beaconMesh.setColorAt(i, color);
            });
            beaconMesh.instanceMatrix.needsUpdate = true;
            if (beaconMesh.instanceColor) beaconMesh.instanceColor.needsUpdate = true;
        }
    }, [bodies, beacons, far]);

    return (
        <group>
            <instancedMesh ref={bodyRef} args={[undefined, undefined, bodies.length]}>
                <boxGeometry args={[1, 1, 1]} />
                <meshStandardMaterial
                    map={texture}
                    emissiveMap={texture}
                    emissive="#ffffff"
                    emissiveIntensity={0.82}
                    color="#ffffff"
                    roughness={0.32}
                    metalness={0.62}
                    envMapIntensity={1.25}
                />
            </instancedMesh>
            <instancedMesh ref={farRef} args={[undefined, undefined, far.length]}>
                <boxGeometry args={[1, 1, 1]} />
                <meshStandardMaterial
                    map={farTexture}
                    emissiveMap={farTexture}
                    emissive="#ffffff"
                    emissiveIntensity={0.45}
                    color="#ffffff"
                    roughness={0.5}
                    metalness={0.4}
                />
            </instancedMesh>
            {beacons.length > 0 && (
                <instancedMesh ref={beaconRef} args={[undefined, undefined, beacons.length]}>
                    <sphereGeometry args={[0.03, 8, 8]} />
                    <meshBasicMaterial toneMapped={false} />
                </instancedMesh>
            )}
        </group>
    );
}

/* -------------------------------------------------------------------------- */
/*  Lujiazui landmarks                                                        */
/* -------------------------------------------------------------------------- */

function OrientalPearl({ position }: { position: [number, number, number] }) {
    const beaconRef = useRef<THREE.Mesh>(null);
    const lightRef = useRef<THREE.PointLight>(null);
    const legs = useMemo(
        () =>
            [0, 1, 2].map((i) => {
                const a = (i / 3) * Math.PI * 2 + Math.PI / 6;
                return {
                    from: [Math.cos(a) * 0.62, 0, Math.sin(a) * 0.62] as [number, number, number],
                    to: [Math.cos(a) * 0.13, 0.95, Math.sin(a) * 0.13] as [number, number, number],
                };
            }),
        []
    );
    const columns = useMemo(
        () =>
            [0, 1, 2].map((i) => {
                const a = (i / 3) * Math.PI * 2 + Math.PI / 6;
                return { x: Math.cos(a) * 0.16, z: Math.sin(a) * 0.16 };
            }),
        []
    );
    const upperColumns = useMemo(
        () =>
            [0, 1, 2].map((i) => {
                const a = (i / 3) * Math.PI * 2 + Math.PI / 6 + Math.PI / 3;
                return { x: Math.cos(a) * 0.1, z: Math.sin(a) * 0.1 };
            }),
        []
    );

    useFrame(({ clock }) => {
        const t = clock.elapsedTime;
        if (beaconRef.current) beaconRef.current.scale.setScalar(0.7 + Math.sin(t * 2.4) * 0.3);
        if (lightRef.current) lightRef.current.intensity = 4.2 + Math.sin(t * 1.2) * 1.2;
    });

    return (
        <group position={position}>
            <mesh position={[0, 0.07, 0]}>
                <cylinderGeometry args={[0.5, 0.62, 0.14, 28]} />
                <meshStandardMaterial color="#0b0e15" metalness={0.55} roughness={0.45} envMapIntensity={1.2} />
            </mesh>
            <mesh position={[0, 0.15, 0]} rotation={[Math.PI / 2, 0, 0]}>
                <torusGeometry args={[0.48, 0.012, 6, 48]} />
                <meshBasicMaterial color="#ff7ae0" transparent opacity={0.7} toneMapped={false} />
            </mesh>

            {legs.map((leg, i) => (
                <Strut
                    key={i}
                    from={leg.from}
                    to={leg.to}
                    radius={0.075}
                    topRadius={0.055}
                    color="#c4bcd4"
                    emissive="#ff5ad9"
                    emissiveIntensity={0.22}
                />
            ))}

            {/* Lower sphere */}
            <mesh position={[0, 0.95, 0]}>
                <sphereGeometry args={[0.27, 40, 28]} />
                <meshStandardMaterial
                    color="#2b0e3d"
                    emissive="#b33dff"
                    emissiveIntensity={0.85}
                    metalness={0.45}
                    roughness={0.22}
                    envMapIntensity={1.5}
                />
            </mesh>
            {[-0.75, -0.35, 0.05, 0.45, 0.78].map((lat, i) => (
                <mesh key={i} position={[0, 0.95 + Math.sin(lat) * 0.27, 0]} rotation={[Math.PI / 2, 0, 0]}>
                    <torusGeometry args={[Math.cos(lat) * 0.27 + 0.006, 0.009, 6, 48]} />
                    <meshBasicMaterial
                        color={i % 2 === 0 ? '#ff9bea' : '#ffd6f7'}
                        transparent
                        opacity={0.8}
                        toneMapped={false}
                    />
                </mesh>
            ))}

            {columns.map((c, i) => (
                <mesh key={i} position={[c.x, 1.84, c.z]}>
                    <cylinderGeometry args={[0.028, 0.034, 1.78, 10]} />
                    <meshStandardMaterial
                        color="#bdb6cc"
                        emissive="#ff5ad9"
                        emissiveIntensity={0.2}
                        metalness={0.55}
                        roughness={0.32}
                        envMapIntensity={1.3}
                    />
                </mesh>
            ))}
            <mesh position={[0, 2.2, 0]}>
                <cylinderGeometry args={[0.04, 0.055, 2.5, 12]} />
                <meshStandardMaterial color="#8f89a0" metalness={0.6} roughness={0.35} envMapIntensity={1.2} />
            </mesh>

            {/* Upper sphere */}
            <mesh position={[0, 2.72, 0]}>
                <sphereGeometry args={[0.235, 36, 26]} />
                <meshStandardMaterial
                    color="#2b0e3d"
                    emissive="#c04bff"
                    emissiveIntensity={0.85}
                    metalness={0.45}
                    roughness={0.22}
                    envMapIntensity={1.5}
                />
            </mesh>
            {[-0.7, -0.25, 0.2, 0.65].map((lat, i) => (
                <mesh key={i} position={[0, 2.72 + Math.sin(lat) * 0.235, 0]} rotation={[Math.PI / 2, 0, 0]}>
                    <torusGeometry args={[Math.cos(lat) * 0.235 + 0.005, 0.008, 6, 44]} />
                    <meshBasicMaterial
                        color={i % 2 === 0 ? '#ff9bea' : '#ffd6f7'}
                        transparent
                        opacity={0.8}
                        toneMapped={false}
                    />
                </mesh>
            ))}

            {upperColumns.map((c, i) => (
                <mesh key={i} position={[c.x, 3.13, c.z]}>
                    <cylinderGeometry args={[0.02, 0.026, 0.84, 8]} />
                    <meshStandardMaterial
                        color="#bdb6cc"
                        emissive="#ff5ad9"
                        emissiveIntensity={0.2}
                        metalness={0.55}
                        roughness={0.32}
                        envMapIntensity={1.3}
                    />
                </mesh>
            ))}

            {/* Top capsule + antenna */}
            <mesh position={[0, 3.6, 0]}>
                <sphereGeometry args={[0.1, 24, 18]} />
                <meshStandardMaterial
                    color="#3a1450"
                    emissive="#e26bff"
                    emissiveIntensity={1.0}
                    metalness={0.4}
                    roughness={0.25}
                    envMapIntensity={1.4}
                />
            </mesh>
            <mesh position={[0, 4.16, 0]}>
                <cylinderGeometry args={[0.007, 0.042, 1.04, 10]} />
                <meshStandardMaterial
                    color="#1a1f29"
                    emissive="#ff7ae0"
                    emissiveIntensity={0.25}
                    metalness={0.8}
                    roughness={0.3}
                    envMapIntensity={1.3}
                />
            </mesh>
            <mesh position={[0, 4.02, 0]} rotation={[Math.PI / 2, 0, 0]}>
                <torusGeometry args={[0.05, 0.008, 6, 24]} />
                <meshBasicMaterial color="#ff9bea" transparent opacity={0.75} toneMapped={false} />
            </mesh>
            <mesh ref={beaconRef} position={[0, 4.68, 0]}>
                <sphereGeometry args={[0.045, 12, 12]} />
                <meshBasicMaterial color="#ffe3fa" toneMapped={false} />
            </mesh>
            <pointLight ref={lightRef} position={[0, 1.1, 0.35]} color="#d24bff" intensity={4.2} distance={5.5} />
            <pointLight position={[0, 2.75, 0.3]} color="#e06bff" intensity={3} distance={4.2} />
        </group>
    );
}

function ShanghaiTower({ position }: { position: [number, number, number] }) {
    const height = 6.32;
    const geometry = useMemo(
        () => createShanghaiTowerGeometry(height, 0.58, 0.34, Math.PI * 0.72, 72, 72),
        [height]
    );
    const texture = useMemo(() => createTowerGlassTexture(), []);
    const ledLines = useMemo(() => {
        const lines: [number, number, number][][] = [];
        for (let k = 0; k < 3; k++) {
            const pts: [number, number, number][] = [];
            const theta = (k / 3) * Math.PI * 2;
            for (let i = 0; i <= 40; i++) {
                const t = 0.04 + (i / 40) * 0.94;
                const y = t * height;
                const taper = THREE.MathUtils.lerp(0.58, 0.34, Math.pow(t, 1.15));
                const twistAngle = Math.PI * 0.72 * Math.pow(t, 1.05);
                const lobe = 1 + 0.13 * Math.cos(3 * theta) + 0.025 * Math.cos(6 * theta);
                const r = taper * lobe * 1.015;
                const a = theta + twistAngle;
                pts.push([Math.cos(a) * r, y, Math.sin(a) * r]);
            }
            lines.push(pts);
        }
        return lines;
    }, [height]);

    return (
        <group position={position}>
            <mesh position={[0, 0.18, 0]}>
                <cylinderGeometry args={[0.82, 0.9, 0.36, 40]} />
                <meshStandardMaterial color="#0a0e15" metalness={0.6} roughness={0.4} envMapIntensity={1.2} />
            </mesh>
            <mesh geometry={geometry}>
                <meshStandardMaterial
                    map={texture}
                    emissiveMap={texture}
                    emissive="#ffffff"
                    emissiveIntensity={0.95}
                    color="#b9cdea"
                    metalness={0.78}
                    roughness={0.2}
                    envMapIntensity={1.5}
                    side={THREE.DoubleSide}
                />
            </mesh>
            {ledLines.map((pts, i) => (
                <Line key={i} points={pts} color="#bfe0ff" lineWidth={1.1} transparent opacity={0.42} />
            ))}
            <mesh position={[0, height + 0.02, 0]} rotation={[Math.PI / 2, 0, 0]}>
                <torusGeometry args={[0.3, 0.018, 8, 48]} />
                <meshBasicMaterial color="#cfe8ff" toneMapped={false} />
            </mesh>
            <mesh position={[0, height + 0.16, 0]}>
                <cylinderGeometry args={[0.2, 0.28, 0.28, 32, 1, true]} />
                <meshStandardMaterial
                    color="#1a2433"
                    metalness={0.8}
                    roughness={0.3}
                    emissive="#6fa8ff"
                    emissiveIntensity={0.25}
                    side={THREE.DoubleSide}
                />
            </mesh>
            <mesh position={[0, height + 0.42, 0]}>
                <cylinderGeometry args={[0.01, 0.035, 0.5, 8]} />
                <meshStandardMaterial color="#1a1f29" metalness={0.8} roughness={0.3} />
            </mesh>
            <PulseBeacon position={[0, height + 0.7, 0]} color="#ffe9d2" size={0.06} speed={1.6} />
            <pointLight position={[0, height - 1.0, 0.6]} color="#9fc8ff" intensity={2.5} distance={4.5} />
        </group>
    );
}

function WorldFinancialCenter({ position }: { position: [number, number, number] }) {
    const geometry = useMemo(() => createSwfcGeometry(), []);
    const texture = useMemo(() => createFacadeTexture(1.6, 1.0, 77), []);
    const rims = useMemo(() => {
        const hole: [number, number][] = [
            [-0.1, 4.1],
            [0.1, 4.1],
            [0.155, 4.6],
            [-0.155, 4.6],
            [-0.1, 4.1],
        ];
        return [0.216, -0.216].map((z) => hole.map(([x, y]) => [x, y, z] as [number, number, number]));
    }, []);

    return (
        <group position={position}>
            <mesh geometry={geometry}>
                <meshStandardMaterial
                    map={texture}
                    emissiveMap={texture}
                    emissive="#ffffff"
                    emissiveIntensity={0.95}
                    color="#aebfd8"
                    metalness={0.72}
                    roughness={0.22}
                    envMapIntensity={1.45}
                />
            </mesh>
            {rims.map((pts, i) => (
                <Line key={i} points={pts} color="#d6ecff" lineWidth={1.3} transparent opacity={0.85} />
            ))}
            <PulseBeacon position={[0, 4.96, 0]} color="#ff8a6a" size={0.045} speed={1.8} phase={0.4} />
            <pointLight position={[0, 4.5, 0.6]} color="#9fc8ff" intensity={1.8} distance={4} />
        </group>
    );
}

function JinMaoTower({ position }: { position: [number, number, number] }) {
    const texture = useMemo(() => createFacadeTexture(2, 1, 31), []);
    const tiers = useMemo(
        () => [
            { y0: 0, y1: 1.45, r: 0.48 },
            { y0: 1.45, y1: 2.12, r: 0.43 },
            { y0: 2.12, y1: 2.66, r: 0.38 },
            { y0: 2.66, y1: 3.08, r: 0.33 },
            { y0: 3.08, y1: 3.4, r: 0.28 },
            { y0: 3.4, y1: 3.64, r: 0.23 },
            { y0: 3.64, y1: 3.82, r: 0.18 },
        ],
        []
    );

    return (
        <group position={position}>
            {tiers.map((tier, i) => {
                const h = tier.y1 - tier.y0;
                return (
                    <group key={i}>
                        <mesh position={[0, (tier.y0 + tier.y1) / 2, 0]} rotation={[0, Math.PI / 8, 0]}>
                            <cylinderGeometry args={[tier.r * 0.95, tier.r, h, 8]} />
                            <meshStandardMaterial
                                map={texture}
                                emissiveMap={texture}
                                emissive="#ffd9a8"
                                emissiveIntensity={0.95}
                                color="#cdb692"
                                metalness={0.55}
                                roughness={0.3}
                                envMapIntensity={1.35}
                            />
                        </mesh>
                        <mesh position={[0, tier.y1 - 0.02, 0]} rotation={[0, Math.PI / 8, 0]}>
                            <cylinderGeometry args={[tier.r * 1.16, tier.r * 1.02, 0.05, 8]} />
                            <meshStandardMaterial
                                color="#141018"
                                metalness={0.7}
                                roughness={0.35}
                                emissive="#ff9a3c"
                                emissiveIntensity={0.25}
                            />
                        </mesh>
                        <mesh position={[0, tier.y1 - 0.055, 0]} rotation={[Math.PI / 2, 0, 0]}>
                            <torusGeometry args={[tier.r * 1.13, 0.011, 6, 40]} />
                            <meshBasicMaterial color="#ffb166" transparent opacity={0.85} toneMapped={false} />
                        </mesh>
                    </group>
                );
            })}
            <mesh position={[0, 3.95, 0]} rotation={[0, Math.PI / 8, 0]}>
                <coneGeometry args={[0.16, 0.26, 8]} />
                <meshStandardMaterial
                    color="#17131b"
                    metalness={0.75}
                    roughness={0.3}
                    emissive="#ffb166"
                    emissiveIntensity={0.3}
                />
            </mesh>
            <mesh position={[0, 4.12, 0]}>
                <cylinderGeometry args={[0.008, 0.032, 0.34, 8]} />
                <meshStandardMaterial
                    color="#1a1f29"
                    emissive="#ffb166"
                    emissiveIntensity={0.35}
                    metalness={0.8}
                    roughness={0.3}
                />
            </mesh>
            <PulseBeacon position={[0, 4.3, 0]} color="#ffe9d2" size={0.045} speed={2.0} phase={1.2} />
            <pointLight position={[0, 2.4, 0.45]} color="#ffb166" intensity={2.2} distance={4.5} />
        </group>
    );
}

function GlassTower({
    position,
    w,
    d,
    h,
    seed = 3,
    crown = '#ffe2bf',
    tint = '#ffffff',
}: {
    position: [number, number, number];
    w: number;
    d: number;
    h: number;
    seed?: number;
    crown?: string;
    tint?: string;
}) {
    const texture = useMemo(() => createFacadeTexture(2, Math.max(1.4, h * 0.85), seed), [seed, h]);
    return (
        <group position={position}>
            <mesh position={[0, h / 2, 0]}>
                <boxGeometry args={[w, h, d]} />
                <meshStandardMaterial
                    map={texture}
                    emissiveMap={texture}
                    emissive="#ffffff"
                    emissiveIntensity={0.95}
                    color={tint}
                    metalness={0.62}
                    roughness={0.3}
                    envMapIntensity={1.35}
                />
            </mesh>
            <mesh position={[0, h + 0.025, 0]}>
                <boxGeometry args={[w * 0.86, 0.05, d * 0.86]} />
                <meshBasicMaterial color={crown} toneMapped={false} />
            </mesh>
            <PulseBeacon position={[0, h + 0.12, 0]} color="#ff7a5a" size={0.035} speed={1.5} phase={seed} />
        </group>
    );
}

function ConventionCenter({ position }: { position: [number, number, number] }) {
    const spheres = [
        { cx: -0.24, cy: 0.32, r: 0.22 },
        { cx: 0.26, cy: 0.27, r: 0.17 },
    ];
    return (
        <group position={position}>
            <mesh position={[0, 0.1, 0]}>
                <boxGeometry args={[1.1, 0.2, 0.46]} />
                <meshStandardMaterial color="#0b0e15" metalness={0.5} roughness={0.45} envMapIntensity={1.2} />
            </mesh>
            {spheres.map((s, i) => (
                <group key={i}>
                    <mesh position={[s.cx, s.cy, 0]}>
                        <sphereGeometry args={[s.r, 32, 24]} />
                        <meshStandardMaterial
                            color="#3a2a14"
                            emissive="#ffb166"
                            emissiveIntensity={0.6}
                            metalness={0.65}
                            roughness={0.22}
                            envMapIntensity={1.5}
                        />
                    </mesh>
                    <mesh position={[s.cx, s.cy, 0]} rotation={[Math.PI / 2, 0, 0]}>
                        <torusGeometry args={[s.r * 0.98, 0.008, 6, 40]} />
                        <meshBasicMaterial color="#ffd9a8" transparent opacity={0.65} toneMapped={false} />
                    </mesh>
                </group>
            ))}
        </group>
    );
}

/* -------------------------------------------------------------------------- */
/*  Waterfront life                                                           */
/* -------------------------------------------------------------------------- */

function PromenadeLights() {
    const meshRef = useRef<THREE.InstancedMesh>(null);
    const items = useMemo(() => {
        const rand = mulberry32(5151);
        const list: { x: number; y: number; z: number; scale: number }[] = [];
        for (let x = -17; x <= 17; x += 0.42) {
            list.push({ x, y: 0.12, z: 1.76, scale: 0.8 + rand() * 0.5 });
        }
        for (let i = 0; i < 26; i++) {
            list.push({ x: -9 + rand() * 18, y: 0.1, z: 0.6 + rand() * 1.0, scale: 0.5 + rand() * 0.4 });
        }
        return list;
    }, []);

    useLayoutEffect(() => {
        const mesh = meshRef.current;
        if (!mesh) return;
        const dummy = new THREE.Object3D();
        const color = new THREE.Color();
        items.forEach((it, i) => {
            dummy.position.set(it.x, it.y, it.z);
            dummy.scale.setScalar(it.scale);
            dummy.updateMatrix();
            mesh.setMatrixAt(i, dummy.matrix);
            color.set(i % 4 === 0 ? '#fff0dc' : i % 4 === 1 ? '#ffb166' : i % 4 === 2 ? '#ffd2a6' : '#ffe2bf');
            mesh.setColorAt(i, color);
        });
        mesh.instanceMatrix.needsUpdate = true;
        if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
    }, [items]);

    return (
        <instancedMesh ref={meshRef} args={[undefined, undefined, items.length]}>
            <sphereGeometry args={[0.022, 8, 8]} />
            <meshBasicMaterial toneMapped={false} />
        </instancedMesh>
    );
}

function RiverBoats() {
    const boats = useMemo(
        () => [
            { z: 4.6, speed: 0.26, offset: 2, len: 0.95, cabin: 0.42, color: '#ffcf9e' },
            { z: 6.6, speed: -0.19, offset: 11, len: 0.7, cabin: 0.32, color: '#ffe2bf' },
            { z: 3.4, speed: 0.16, offset: 19, len: 0.55, cabin: 0.26, color: '#dbe9ff' },
        ],
        []
    );
    const refs = useRef<(THREE.Group | null)[]>([]);

    useFrame(({ clock }) => {
        const t = clock.elapsedTime;
        boats.forEach((b, i) => {
            const g = refs.current[i];
            if (!g) return;
            const span = 30;
            const x = (((t * b.speed + b.offset) % span) + span) % span - span / 2;
            g.position.set(x, -0.2 + Math.sin(t * 1.3 + i * 1.7) * 0.008, b.z);
        });
    });

    return (
        <group>
            {boats.map((b, i) => (
                <group
                    key={i}
                    ref={(el) => {
                        refs.current[i] = el;
                    }}
                >
                    <mesh>
                        <boxGeometry args={[b.len, 0.055, 0.15]} />
                        <meshStandardMaterial color="#0a0e14" metalness={0.4} roughness={0.5} />
                    </mesh>
                    <mesh position={[0, 0.045, 0]}>
                        <boxGeometry args={[b.cabin, 0.055, 0.11]} />
                        <meshStandardMaterial color="#121822" metalness={0.3} roughness={0.4} />
                    </mesh>
                    <mesh position={[0, 0.045, 0]}>
                        <boxGeometry args={[b.cabin * 0.86, 0.02, 0.116]} />
                        <meshBasicMaterial color={b.color} toneMapped={false} />
                    </mesh>
                    <mesh position={[b.len * 0.42, 0.075, 0]}>
                        <sphereGeometry args={[0.02, 8, 8]} />
                        <meshBasicMaterial color="#fff1e0" toneMapped={false} />
                    </mesh>
                </group>
            ))}
        </group>
    );
}

/* -------------------------------------------------------------------------- */
/*  Solution hotspots along the Lujiazui waterfront                           */
/* -------------------------------------------------------------------------- */

const HOTSPOT_SLOTS = [
    { x: -4.4, z: 1.5, h: 2.35 },
    { x: -2.6, z: 1.55, h: 2.65 },
    { x: -0.8, z: 1.55, h: 2.35 },
    { x: 1.0, z: 1.55, h: 2.65 },
    { x: 2.8, z: 1.55, h: 2.35 },
    { x: 4.6, z: 1.5, h: 2.65 },
];

function Hotspots({ solutions, activeSolution, onSelectSolution }: CitySceneProps) {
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
                const slot = HOTSPOT_SLOTS[index % HOTSPOT_SLOTS.length];
                const active = activeSolution === index;
                const showLabel = active || hovered === index;
                const label = labelTextures[index];
                const labelWidth = 0.36 * label.aspect;
                const badgeY = slot.h + 0.38;

                return (
                    <group key={solution.id} position={[slot.x, 0.04, slot.z]}>
                        <mesh position={[0, slot.h / 2, 0]}>
                            <cylinderGeometry args={[0.009, 0.009, slot.h, 6]} />
                            <meshBasicMaterial
                                color="#ffb166"
                                transparent
                                opacity={active ? 0.9 : 0.3}
                                toneMapped={false}
                            />
                        </mesh>
                        <mesh position={[0, slot.h, 0]}>
                            <sphereGeometry args={[active ? 0.08 : 0.048, 14, 14]} />
                            <meshBasicMaterial color={active ? '#ffffff' : '#ffb166'} toneMapped={false} />
                        </mesh>
                        <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.02, 0]}>
                            <ringGeometry args={[0.2, 0.25, 32]} />
                            <meshBasicMaterial
                                color="#ff9a3c"
                                transparent
                                opacity={active ? 0.95 : 0.32}
                                side={THREE.DoubleSide}
                                toneMapped={false}
                            />
                        </mesh>

                        <sprite
                            position={[0, badgeY, 0]}
                            scale={active ? [0.5, 0.5, 1] : [0.42, 0.42, 1]}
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

                        {showLabel && (
                            <sprite
                                position={[0.28 + labelWidth / 2, badgeY, 0]}
                                scale={[labelWidth, 0.34, 1]}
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

                        <mesh
                            position={[0, badgeY, 0]}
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
                            <sphereGeometry args={[0.36, 8, 8]} />
                            <meshBasicMaterial transparent opacity={0} depthWrite={false} />
                        </mesh>
                    </group>
                );
            })}
        </group>
    );
}

/* -------------------------------------------------------------------------- */
/*  Scene                                                                     */
/* -------------------------------------------------------------------------- */

export default function CityScene(props: CitySceneProps) {
    const { quality } = props;

    return (
        <>
            <fog attach="fog" args={['#0c0a0d', 16, 48]} />
            <SkyDome />

            <ambientLight intensity={0.18} />
            <directionalLight position={[6, 14, 8]} intensity={0.9} color="#9db8ff" />
            <directionalLight position={[-8, 4, 9]} intensity={0.5} color="#ffb166" />
            {/* Promenade floodlights that lift the river reflections */}
            <pointLight position={[-3.2, 0.9, 2.6]} color="#ffb166" intensity={5} distance={10} />
            <pointLight position={[2.4, 0.9, 2.6]} color="#ffb166" intensity={5} distance={10} />

            <LujiazuiLand />
            <HuangpuRiver quality={quality} />
            <CityHaze />
            <MistLayer />

            <Buildings />

            <ConventionCenter position={LANDMARK_POS.convention} />
            <OrientalPearl position={LANDMARK_POS.pearl} />
            <ShanghaiTower position={LANDMARK_POS.shanghaiTower} />
            <WorldFinancialCenter position={LANDMARK_POS.swfc} />
            <JinMaoTower position={LANDMARK_POS.jinMao} />
            <GlassTower position={LANDMARK_POS.ifcA} w={0.42} d={0.38} h={2.45} seed={11} crown="#d9e8ff" />
            <GlassTower position={LANDMARK_POS.ifcB} w={0.4} d={0.36} h={2.3} seed={12} crown="#d9e8ff" />
            <GlassTower position={LANDMARK_POS.boc} w={0.46} d={0.42} h={2.55} seed={13} crown="#ffe2bf" />
            <GlassTower position={LANDMARK_POS.aurora} w={0.5} d={0.42} h={1.9} seed={14} crown="#ffd2a6" />

            <PromenadeLights />
            <RiverBoats />
            <Hotspots {...props} />
        </>
    );
}
