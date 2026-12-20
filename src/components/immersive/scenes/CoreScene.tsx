'use client';

import { useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import { Float, Sparkles } from '@react-three/drei';
import * as THREE from 'three';

const NODE_COUNT = 12;

export default function CoreScene() {
    const groupRef = useRef<THREE.Group>(null);
    const coreRef = useRef<THREE.Mesh>(null);
    const wireRef = useRef<THREE.Mesh>(null);
    const nodesRef = useRef<THREE.Group>(null);
    const ringARef = useRef<THREE.Mesh>(null);
    const ringBRef = useRef<THREE.Mesh>(null);
    const ringCRef = useRef<THREE.Mesh>(null);
    const lightRef = useRef<THREE.PointLight>(null);

    const nodePositions = useMemo(
        () =>
            Array.from({ length: NODE_COUNT }, (_, i) => {
                const angle = (i / NODE_COUNT) * Math.PI * 2;
                const radius = 2.35 + (i % 3) * 0.35;
                return {
                    position: [Math.cos(angle) * radius, Math.sin(angle * 2) * 0.75, Math.sin(angle) * radius] as [
                        number,
                        number,
                        number,
                    ],
                    size: i % 3 === 0 ? 0.07 : 0.045,
                };
            }),
        []
    );

    useFrame(({ clock }, delta) => {
        const t = clock.elapsedTime;
        if (groupRef.current) {
            groupRef.current.rotation.y += delta * 0.06;
        }
        if (coreRef.current) {
            coreRef.current.rotation.y += delta * 0.22;
            coreRef.current.rotation.x = Math.sin(t * 0.25) * 0.15;
        }
        if (wireRef.current) {
            wireRef.current.rotation.y -= delta * 0.14;
            wireRef.current.rotation.z += delta * 0.05;
        }
        if (nodesRef.current) {
            nodesRef.current.rotation.y += delta * 0.18;
            nodesRef.current.rotation.z = Math.sin(t * 0.2) * 0.12;
        }
        if (ringARef.current) {
            ringARef.current.rotation.z += delta * 0.26;
            ringARef.current.rotation.x = 0.55 + Math.sin(t * 0.3) * 0.22;
        }
        if (ringBRef.current) {
            ringBRef.current.rotation.z -= delta * 0.18;
            ringBRef.current.rotation.y = Math.cos(t * 0.28) * 0.35;
        }
        if (ringCRef.current) {
            ringCRef.current.rotation.y += delta * 0.14;
            ringCRef.current.rotation.z += delta * 0.1;
        }
        if (lightRef.current) {
            lightRef.current.position.x = Math.sin(t * 0.5) * 4;
            lightRef.current.position.z = Math.cos(t * 0.5) * 4;
            lightRef.current.intensity = 20 + Math.sin(t * 1.2) * 4;
        }
    });

    return (
        <>
            <fog attach="fog" args={['#050506', 11, 26]} />

            <ambientLight intensity={0.32} />
            <directionalLight position={[4, 5, 6]} intensity={2.1} color="#ffd2a6" />
            <pointLight position={[-5, -3, 2]} intensity={12} color="#ff7a00" distance={14} />

            <group ref={groupRef}>
                <Float speed={1.1} rotationIntensity={0.15} floatIntensity={0.5}>
                    <mesh ref={coreRef}>
                        <icosahedronGeometry args={[1.5, 2]} />
                        <meshStandardMaterial
                            color="#ff7a00"
                            emissive="#ff4d00"
                            emissiveIntensity={0.65}
                            roughness={0.22}
                            metalness={0.9}
                            flatShading
                        />
                    </mesh>
                    <mesh scale={1.03}>
                        <icosahedronGeometry args={[1.5, 1]} />
                        <meshBasicMaterial color="#ffb166" wireframe transparent opacity={0.18} />
                    </mesh>
                </Float>

                <mesh ref={wireRef} scale={1.26}>
                    <icosahedronGeometry args={[1.5, 1]} />
                    <meshBasicMaterial color="#ffb166" wireframe transparent opacity={0.24} />
                </mesh>

                <group ref={nodesRef}>
                    {nodePositions.map((node, index) => (
                        <mesh key={index} position={node.position}>
                            <sphereGeometry args={[node.size, 12, 12]} />
                            <meshBasicMaterial
                                color={index % 3 === 0 ? '#ffb166' : '#ffffff'}
                                transparent
                                opacity={0.85}
                                toneMapped={false}
                            />
                        </mesh>
                    ))}
                </group>

                <mesh ref={ringARef} rotation={[0.6, 0, 0]}>
                    <torusGeometry args={[2.45, 0.014, 16, 200]} />
                    <meshBasicMaterial color="#ffb166" transparent opacity={0.55} toneMapped={false} />
                </mesh>
                <mesh ref={ringBRef} rotation={[1.2, 0.5, 0]}>
                    <torusGeometry args={[3.05, 0.01, 16, 200]} />
                    <meshBasicMaterial color="#ffffff" transparent opacity={0.18} toneMapped={false} />
                </mesh>
                <mesh ref={ringCRef} rotation={[0.9, 0, 0]}>
                    <torusGeometry args={[3.85, 0.008, 16, 240]} />
                    <meshBasicMaterial color="#ff7a00" transparent opacity={0.24} toneMapped={false} />
                </mesh>

                <Sparkles count={110} scale={[13, 9, 10]} size={1.9} speed={0.25} color="#ffb166" opacity={0.55} />
                <pointLight ref={lightRef} color="#ff7a00" intensity={20} distance={18} />
            </group>
        </>
    );
}
