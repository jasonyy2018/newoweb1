'use client';

import { useLayoutEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import { Line, Sparkles, useTexture } from '@react-three/drei';
import * as THREE from 'three';
import { createPillTexture } from '../labels';

const GLOBE_RADIUS = 2.0;
// Rotates the globe so Shanghai (the hub) starts facing the viewer.
const HUB_FACING_ROTATION = -2.59;

interface CityNode {
    name: string;
    lat: number;
    lon: number;
    hub?: boolean;
}

const CITIES: CityNode[] = [
    { name: 'Shanghai', lat: 31.23, lon: 121.47, hub: true },
    { name: 'Tokyo', lat: 35.68, lon: 139.69 },
    { name: 'Singapore', lat: 1.35, lon: 103.82 },
    { name: 'Sydney', lat: -33.87, lon: 151.21 },
    { name: 'Dubai', lat: 25.2, lon: 55.27 },
    { name: 'Frankfurt', lat: 50.11, lon: 8.68 },
    { name: 'London', lat: 51.51, lon: -0.13 },
    { name: 'New York', lat: 40.71, lon: -74.01 },
    { name: 'San Francisco', lat: 37.77, lon: -122.42 },
    { name: 'São Paulo', lat: -23.55, lon: -46.63 },
];

function configureTexture(texture: THREE.Texture, colorSpace: THREE.ColorSpace, anisotropy: number) {
    texture.colorSpace = colorSpace;
    texture.anisotropy = anisotropy;
    texture.needsUpdate = true;
}

function latLonToVec3(lat: number, lon: number, radius: number): THREE.Vector3 {
    const phi = ((90 - lat) * Math.PI) / 180;
    const theta = ((lon + 180) * Math.PI) / 180;
    return new THREE.Vector3(
        -radius * Math.sin(phi) * Math.cos(theta),
        radius * Math.cos(phi),
        radius * Math.sin(phi) * Math.sin(theta)
    );
}

function PulseDot({
    curve,
    offset,
    speed,
    color,
}: {
    curve: THREE.QuadraticBezierCurve3;
    offset: number;
    speed: number;
    color: string;
}) {
    const ref = useRef<THREE.Mesh>(null);

    useFrame(({ clock }) => {
        const mesh = ref.current;
        if (!mesh) return;
        const t = (clock.elapsedTime * speed + offset) % 1;
        curve.getPoint(t, mesh.position);
    });

    return (
        <mesh ref={ref}>
            <sphereGeometry args={[0.038, 10, 10]} />
            <meshBasicMaterial color={color} toneMapped={false} />
        </mesh>
    );
}

function OrbitRing() {
    const satRef = useRef<THREE.Mesh>(null);

    useFrame(({ clock }) => {
        if (!satRef.current) return;
        const angle = clock.elapsedTime * 0.25;
        satRef.current.position.set(Math.cos(angle) * 3.05, 0, Math.sin(angle) * 3.05);
    });

    return (
        <group rotation={[0.28, 0, 0.14]}>
            <mesh rotation={[Math.PI / 2, 0, 0]}>
                <torusGeometry args={[3.05, 0.005, 8, 180]} />
                <meshBasicMaterial color="#7dd3fc" transparent opacity={0.14} toneMapped={false} />
            </mesh>
            <mesh ref={satRef}>
                <sphereGeometry args={[0.042, 10, 10]} />
                <meshBasicMaterial color="#cfe3ff" toneMapped={false} />
            </mesh>
        </group>
    );
}

export default function GridScene() {
    const groupRef = useRef<THREE.Group>(null);
    const cloudRef = useRef<THREE.Mesh>(null);

    const textures = useTexture({
        day: '/textures/earth/earth_atmos_2048.jpg',
        night: '/textures/earth/earth_lights_2048.png',
        clouds: '/textures/earth/earth_clouds_1024.png',
        normal: '/textures/earth/earth_normal_2048.jpg',
    });

    useLayoutEffect(() => {
        configureTexture(textures.day, THREE.SRGBColorSpace, 8);
        configureTexture(textures.night, THREE.SRGBColorSpace, 8);
        configureTexture(textures.clouds, THREE.NoColorSpace, 8);
        configureTexture(textures.normal, THREE.NoColorSpace, 4);
    }, [textures]);

    const normalScale = useMemo(() => new THREE.Vector2(0.5, 0.5), []);
    const hubLabel = useMemo(() => createPillTexture('Shanghai', { dot: true }), []);

    const blueAtmosphere = useMemo(
        () =>
            new THREE.ShaderMaterial({
                vertexShader: `
                    varying vec3 vNormal;
                    void main() {
                        vNormal = normalize(normalMatrix * normal);
                        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
                    }
                `,
                fragmentShader: `
                    varying vec3 vNormal;
                    void main() {
                        float intensity = pow(0.66 - dot(vNormal, vec3(0.0, 0.0, 1.0)), 3.2);
                        gl_FragColor = vec4(vec3(0.32, 0.58, 1.0) * intensity * 0.9, intensity * 0.5);
                    }
                `,
                blending: THREE.AdditiveBlending,
                side: THREE.BackSide,
                transparent: true,
                depthWrite: false,
            }),
        []
    );

    const warmAtmosphere = useMemo(
        () =>
            new THREE.ShaderMaterial({
                vertexShader: `
                    varying vec3 vNormal;
                    void main() {
                        vNormal = normalize(normalMatrix * normal);
                        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
                    }
                `,
                fragmentShader: `
                    varying vec3 vNormal;
                    void main() {
                        float intensity = pow(0.52 - dot(vNormal, vec3(0.0, 0.0, 1.0)), 4.0);
                        gl_FragColor = vec4(vec3(1.0, 0.56, 0.26) * intensity * 0.8, intensity * 0.32);
                    }
                `,
                blending: THREE.AdditiveBlending,
                side: THREE.BackSide,
                transparent: true,
                depthWrite: false,
            }),
        []
    );

    const { arcs, cityPositions } = useMemo(() => {
        const positions = CITIES.map((city) => latLonToVec3(city.lat, city.lon, GLOBE_RADIUS * 1.005));
        const hub = positions[0];
        const arcList = positions.slice(1).map((end, index) => {
            const mid = hub.clone().add(end).multiplyScalar(0.5);
            const dist = hub.distanceTo(end);
            const lift = GLOBE_RADIUS + 0.45 + dist * 0.34;
            mid.normalize().multiplyScalar(lift);
            const curve = new THREE.QuadraticBezierCurve3(hub.clone(), mid, end.clone());
            return {
                curve,
                points: curve.getPoints(48),
                color: index % 2 === 0 ? '#ff9a3c' : '#7dd3fc',
                speed: 0.15 + (index % 4) * 0.04,
                offset: index * 0.17,
            };
        });
        return { arcs: arcList, cityPositions: positions };
    }, []);

    useFrame((_, delta) => {
        if (groupRef.current) {
            groupRef.current.rotation.y += delta * 0.026;
        }
        if (cloudRef.current) {
            cloudRef.current.rotation.y += delta * 0.012;
        }
    });

    return (
        <>
            <fog attach="fog" args={['#050506', 13, 34]} />

            <ambientLight intensity={0.12} />
            {/* Sun key light — creates a realistic day/night terminator */}
            <directionalLight position={[7, 2, 4]} intensity={2.4} color="#ffffff" />
            <directionalLight position={[-6, -1, -4]} intensity={0.7} color="#5b9cff" />
            <pointLight position={[-5, -2, 3]} intensity={2.5} color="#ff7a00" distance={12} />

            <group ref={groupRef} rotation={[0, HUB_FACING_ROTATION, 0]}>
                {/* Earth — NASA Blue Marble day map + night city lights + terrain normals */}
                <mesh>
                    <sphereGeometry args={[GLOBE_RADIUS, 96, 64]} />
                    <meshStandardMaterial
                        map={textures.day}
                        color="#a9b8ca"
                        emissiveMap={textures.night}
                        emissive="#ffd2a6"
                        emissiveIntensity={1.5}
                        normalMap={textures.normal}
                        normalScale={normalScale}
                        roughness={0.62}
                        metalness={0.05}
                        envMapIntensity={0.5}
                    />
                </mesh>

                {/* Drifting cloud layer */}
                <mesh ref={cloudRef}>
                    <sphereGeometry args={[GLOBE_RADIUS * 1.008, 64, 48]} />
                    <meshBasicMaterial
                        alphaMap={textures.clouds}
                        color="#b9c9e0"
                        transparent
                        opacity={0.26}
                        depthWrite={false}
                    />
                </mesh>

                {/* Atmosphere shells */}
                <mesh scale={1.035}>
                    <sphereGeometry args={[GLOBE_RADIUS, 48, 32]} />
                    <primitive object={warmAtmosphere} attach="material" />
                </mesh>
                <mesh scale={1.12}>
                    <sphereGeometry args={[GLOBE_RADIUS, 48, 32]} />
                    <primitive object={blueAtmosphere} attach="material" />
                </mesh>

                {/* City nodes */}
                {cityPositions.map((pos, index) => (
                    <group key={CITIES[index].name} position={pos}>
                        <mesh>
                            <sphereGeometry args={[index === 0 ? 0.055 : 0.026, 12, 12]} />
                            <meshBasicMaterial
                                color={index === 0 ? '#ffb166' : '#ffffff'}
                                transparent
                                opacity={index === 0 ? 1 : 0.75}
                                toneMapped={false}
                            />
                        </mesh>
                        {index === 0 && (
                            <>
                                <mesh rotation={[Math.PI / 2, 0, 0]}>
                                    <ringGeometry args={[0.095, 0.125, 24]} />
                                    <meshBasicMaterial color="#ff9a3c" side={THREE.DoubleSide} toneMapped={false} />
                                </mesh>
                                <sprite
                                    position={pos.clone().normalize().multiplyScalar(0.36)}
                                    scale={[0.34 * hubLabel.aspect, 0.34, 1]}
                                    renderOrder={20}
                                >
                                    <spriteMaterial
                                        map={hubLabel.texture}
                                        transparent
                                        depthTest={false}
                                        depthWrite={false}
                                        toneMapped={false}
                                    />
                                </sprite>
                            </>
                        )}
                    </group>
                ))}

                {/* Connection arcs + moving data pulses */}
                {arcs.map((arc, index) => (
                    <group key={index}>
                        <Line
                            points={arc.points}
                            color={arc.color}
                            lineWidth={1}
                            transparent
                            opacity={index % 2 === 0 ? 0.6 : 0.35}
                        />
                        <PulseDot curve={arc.curve} offset={arc.offset} speed={arc.speed} color="#ffd2a6" />
                        <PulseDot curve={arc.curve} offset={arc.offset + 0.5} speed={arc.speed} color="#cfe3ff" />
                    </group>
                ))}

                <OrbitRing />
                <Sparkles count={100} scale={[16, 12, 12]} size={1.2} speed={0.2} color="#cfe3ff" opacity={0.35} />
            </group>
        </>
    );
}
