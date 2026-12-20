'use client';

import { useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import { Float, Line, Sparkles } from '@react-three/drei';
import * as THREE from 'three';

const NODE_COUNT = 10;

export default function CoreScene({ quality }: { quality: 'high' | 'low' }) {
    const groupRef = useRef<THREE.Group>(null);
    const innerRef = useRef<THREE.Group>(null);
    const nodesRef = useRef<THREE.Group>(null);
    const ringARef = useRef<THREE.Group>(null);
    const ringBRef = useRef<THREE.Mesh>(null);
    const ringCRef = useRef<THREE.Mesh>(null);
    const lightRef = useRef<THREE.PointLight>(null);

    const nodes = useMemo(
        () =>
            Array.from({ length: NODE_COUNT }, (_, i) => {
                const angle = (i / NODE_COUNT) * Math.PI * 2;
                const radius = 2.2 + (i % 3) * 0.34;
                return {
                    position: [Math.cos(angle) * radius, Math.sin(angle * 2) * 0.7, Math.sin(angle) * radius] as [
                        number,
                        number,
                        number,
                    ],
                    size: i % 3 === 0 ? 0.05 : 0.032,
                };
            }),
        []
    );

    useFrame(({ clock }, delta) => {
        const t = clock.elapsedTime;
        if (groupRef.current) {
            groupRef.current.rotation.y += delta * 0.045;
        }
        if (innerRef.current) {
            innerRef.current.rotation.y += delta * 0.3;
            innerRef.current.rotation.x = Math.sin(t * 0.3) * 0.2;
        }
        if (nodesRef.current) {
            nodesRef.current.rotation.y += delta * 0.14;
            nodesRef.current.rotation.z = Math.sin(t * 0.18) * 0.1;
        }
        if (ringARef.current) {
            ringARef.current.rotation.z += delta * 0.2;
            ringARef.current.rotation.x = 0.55 + Math.sin(t * 0.28) * 0.18;
        }
        if (ringBRef.current) {
            ringBRef.current.rotation.z -= delta * 0.14;
            ringBRef.current.rotation.y = Math.cos(t * 0.25) * 0.32;
        }
        if (ringCRef.current) {
            ringCRef.current.rotation.y += delta * 0.1;
            ringCRef.current.rotation.z += delta * 0.07;
        }
        if (lightRef.current) {
            lightRef.current.position.x = Math.sin(t * 0.45) * 3.6;
            lightRef.current.position.z = Math.cos(t * 0.45) * 3.6;
            lightRef.current.intensity = 6 + Math.sin(t * 1.1) * 1.5;
        }
    });

    return (
        <>
            <fog attach="fog" args={['#050506', 13, 30]} />

            <ambientLight intensity={0.2} />
            <directionalLight position={[4, 5, 6]} intensity={1.5} color="#ffd2a6" />
            <directionalLight position={[-6, -2, -4]} intensity={1.3} color="#4b8dff" />
            <pointLight position={[-5, -3, 2]} intensity={9} color="#ff7a00" distance={14} />

            <group ref={groupRef}>
                <Float speed={1.0} rotationIntensity={0.1} floatIntensity={0.3}>
                    {/* Plasma core inside the glass */}
                    <group ref={innerRef}>
                        <mesh>
                            <sphereGeometry args={[0.3, 32, 32]} />
                            <meshBasicMaterial color="#ffd29a" toneMapped={false} />
                        </mesh>
                        <mesh>
                            <sphereGeometry args={[0.16, 24, 24]} />
                            <meshBasicMaterial color="#fff6e6" toneMapped={false} />
                        </mesh>
                        <mesh>
                            <sphereGeometry args={[0.56, 24, 24]} />
                            <meshBasicMaterial
                                color="#ff8a2a"
                                transparent
                                opacity={0.3}
                                blending={THREE.AdditiveBlending}
                                depthWrite={false}
                            />
                        </mesh>
                        <mesh rotation={[0.8, 0.4, 0]}>
                            <torusGeometry args={[0.46, 0.006, 8, 64]} />
                            <meshBasicMaterial color="#ffb166" transparent opacity={0.34} />
                        </mesh>
                    </group>

                    {/* Glass shell: clearcoat + env reflections for a realistic crystal ball */}
                    <mesh renderOrder={1}>
                        <sphereGeometry args={[1.22, quality === 'high' ? 64 : 32, quality === 'high' ? 64 : 32]} />
                        <meshPhysicalMaterial
                            color="#dbe6f4"
                            transparent
                            opacity={quality === 'high' ? 0.11 : 0.28}
                            roughness={0.04}
                            metalness={0}
                            clearcoat={1}
                            clearcoatRoughness={0.04}
                            ior={1.45}
                            envMapIntensity={0.9}
                            depthWrite={false}
                        />
                    </mesh>
                    <mesh renderOrder={2}>
                        <sphereGeometry args={[1.24, 48, 48]} />
                        <meshBasicMaterial
                            color="#ffb166"
                            transparent
                            opacity={0.03}
                            blending={THREE.AdditiveBlending}
                            side={THREE.BackSide}
                            depthWrite={false}
                        />
                    </mesh>
                </Float>

                {/* Orbiting data nodes with spokes back to the core */}
                <group ref={nodesRef}>
                    {nodes.map((node, index) => (
                        <group key={index}>
                            <Line
                                points={[[0, 0, 0], node.position]}
                                color={index % 3 === 0 ? '#ffb166' : '#ffffff'}
                                lineWidth={1}
                                transparent
                                opacity={index % 3 === 0 ? 0.14 : 0.07}
                            />
                            <mesh position={node.position}>
                                <sphereGeometry args={[node.size, 12, 12]} />
                                <meshBasicMaterial
                                    color={index % 3 === 0 ? '#ffb166' : '#ffffff'}
                                    transparent
                                    opacity={index % 3 === 0 ? 0.9 : 0.65}
                                    toneMapped={false}
                                />
                            </mesh>
                        </group>
                    ))}
                </group>

                {/* Precessing orbit rings */}
                <group ref={ringARef} rotation={[0.55, 0, 0]}>
                    <mesh>
                        <torusGeometry args={[2.0, 0.009, 12, 200]} />
                        <meshBasicMaterial color="#ffb166" transparent opacity={0.38} toneMapped={false} />
                    </mesh>
                    <mesh position={[2.0, 0, 0]}>
                        <sphereGeometry args={[0.038, 10, 10]} />
                        <meshBasicMaterial color="#fff1e0" toneMapped={false} />
                    </mesh>
                    <mesh position={[-2.0, 0, 0]}>
                        <sphereGeometry args={[0.028, 10, 10]} />
                        <meshBasicMaterial color="#ff9a3c" toneMapped={false} />
                    </mesh>
                </group>
                <mesh ref={ringBRef} rotation={[1.2, 0.5, 0]}>
                    <torusGeometry args={[2.62, 0.007, 12, 200]} />
                    <meshBasicMaterial color="#ffffff" transparent opacity={0.12} toneMapped={false} />
                </mesh>
                <mesh ref={ringCRef} rotation={[0.9, 0, 0]}>
                    <torusGeometry args={[3.0, 0.006, 12, 240]} />
                    <meshBasicMaterial color="#ff7a00" transparent opacity={0.16} toneMapped={false} />
                </mesh>

                <Sparkles count={60} scale={[12, 8, 10]} size={1.2} speed={0.2} color="#ffcf9e" opacity={0.35} />
                <pointLight ref={lightRef} color="#ff7a00" intensity={6} distance={16} />
            </group>
        </>
    );
}
