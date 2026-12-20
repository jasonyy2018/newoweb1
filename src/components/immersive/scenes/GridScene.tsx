'use client';

import { useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import { Html, Line, Sparkles } from '@react-three/drei';
import * as THREE from 'three';

const GLOBE_RADIUS = 2.2;

interface CityNode {
    name: string;
    lat: number;
    lon: number;
    hub?: boolean;
}

const CITIES: CityNode[] = [
    { name: 'SHANGHAI · HQ', lat: 31.23, lon: 121.47, hub: true },
    { name: 'TOKYO', lat: 35.68, lon: 139.69 },
    { name: 'SINGAPORE', lat: 1.35, lon: 103.82 },
    { name: 'SYDNEY', lat: -33.87, lon: 151.21 },
    { name: 'DUBAI', lat: 25.2, lon: 55.27 },
    { name: 'FRANKFURT', lat: 50.11, lon: 8.68 },
    { name: 'LONDON', lat: 51.51, lon: -0.13 },
    { name: 'NEW YORK', lat: 40.71, lon: -74.01 },
    { name: 'SAN FRANCISCO', lat: 37.77, lon: -122.42 },
    { name: 'SÃO PAULO', lat: -23.55, lon: -46.63 },
];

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
            <sphereGeometry args={[0.035, 10, 10]} />
            <meshBasicMaterial color={color} toneMapped={false} />
        </mesh>
    );
}

export default function GridScene() {
    const groupRef = useRef<THREE.Group>(null);

    const atmosphereMaterial = useMemo(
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
                        float intensity = pow(0.72 - dot(vNormal, vec3(0.0, 0.0, 1.0)), 3.0);
                        gl_FragColor = vec4(vec3(1.0, 0.52, 0.2) * intensity, intensity * 0.9);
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
            const lift = GLOBE_RADIUS + 0.55 + dist * 0.38;
            mid.normalize().multiplyScalar(lift);
            const curve = new THREE.QuadraticBezierCurve3(hub.clone(), mid, end.clone());
            return {
                curve,
                points: curve.getPoints(48),
                color: index % 2 === 0 ? '#ff9a3c' : '#7dd3fc',
                speed: 0.16 + (index % 4) * 0.045,
                offset: index * 0.17,
            };
        });
        return { arcs: arcList, cityPositions: positions };
    }, []);

    useFrame((_, delta) => {
        if (groupRef.current) {
            groupRef.current.rotation.y += delta * 0.055;
        }
    });

    return (
        <>
            <fog attach="fog" args={['#050506', 12, 28]} />

            <ambientLight intensity={0.4} />
            <directionalLight position={[5, 5, 6]} intensity={1.8} color="#cfe3ff" />
            <pointLight position={[-5, -2, 3]} intensity={10} color="#ff7a00" distance={14} />

            <group ref={groupRef}>
                {/* Globe body */}
                <mesh>
                    <sphereGeometry args={[GLOBE_RADIUS, 64, 48]} />
                    <meshStandardMaterial
                        color="#050a12"
                        emissive="#0a1c33"
                        emissiveIntensity={0.7}
                        metalness={0.82}
                        roughness={0.26}
                    />
                </mesh>

                {/* Latitude / longitude wireframe */}
                <mesh>
                    <sphereGeometry args={[GLOBE_RADIUS * 1.001, 32, 20]} />
                    <meshBasicMaterial color="#3a7ca5" wireframe transparent opacity={0.17} toneMapped={false} />
                </mesh>

                {/* Fresnel atmosphere rim */}
                <mesh scale={1.16}>
                    <sphereGeometry args={[GLOBE_RADIUS, 48, 32]} />
                    <primitive object={atmosphereMaterial} attach="material" />
                </mesh>

                {/* City nodes */}
                {cityPositions.map((pos, index) => (
                    <group key={CITIES[index].name} position={pos}>
                        <mesh>
                            <sphereGeometry args={[index === 0 ? 0.06 : 0.035, 12, 12]} />
                            <meshBasicMaterial
                                color={index === 0 ? '#ffb166' : '#ffffff'}
                                toneMapped={false}
                            />
                        </mesh>
                        {index === 0 && (
                            <mesh rotation={[Math.PI / 2, 0, 0]}>
                                <ringGeometry args={[0.1, 0.13, 24]} />
                                <meshBasicMaterial color="#ff9a3c" side={THREE.DoubleSide} toneMapped={false} />
                            </mesh>
                        )}
                        <Html center zIndexRange={[10, 0]}>
                            <span
                                className={`pointer-events-none whitespace-nowrap font-mono tracking-wider transition-opacity ${
                                    index === 0
                                        ? 'text-[10px] font-semibold text-primary'
                                        : 'text-[8px] text-white/35'
                                }`}
                            >
                                {CITIES[index].name}
                            </span>
                        </Html>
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
                            opacity={index % 2 === 0 ? 0.55 : 0.35}
                        />
                        <PulseDot curve={arc.curve} offset={arc.offset} speed={arc.speed} color="#ffd2a6" />
                    </group>
                ))}

                <Sparkles count={170} scale={[16, 12, 12]} size={1.7} speed={0.2} color="#cfe3ff" opacity={0.55} />
            </group>
        </>
    );
}
