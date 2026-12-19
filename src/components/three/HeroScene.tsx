'use client';

import { useEffect, useRef } from 'react';
import { Canvas, useFrame } from '@react-three/fiber';
import { Float, Sparkles } from '@react-three/drei';
import * as THREE from 'three';

function CoreOrb() {
    const groupRef = useRef<THREE.Group>(null);
    const coreRef = useRef<THREE.Mesh>(null);
    const wireRef = useRef<THREE.Mesh>(null);
    const ringRef = useRef<THREE.Mesh>(null);
    const ringRef2 = useRef<THREE.Mesh>(null);
    const pointer = useRef({ x: 0, y: 0 });

    useEffect(() => {
        const onMove = (event: MouseEvent) => {
            pointer.current.x = (event.clientX / window.innerWidth) * 2 - 1;
            pointer.current.y = (event.clientY / window.innerHeight) * 2 - 1;
        };
        window.addEventListener('mousemove', onMove, { passive: true });
        return () => window.removeEventListener('mousemove', onMove);
    }, []);

    useFrame((state, delta) => {
        const t = state.clock.elapsedTime;
        if (groupRef.current) {
            groupRef.current.rotation.y = THREE.MathUtils.lerp(
                groupRef.current.rotation.y,
                pointer.current.x * 0.35,
                0.04
            );
            groupRef.current.rotation.x = THREE.MathUtils.lerp(
                groupRef.current.rotation.x,
                pointer.current.y * 0.22,
                0.04
            );
        }
        if (coreRef.current) {
            coreRef.current.rotation.y += delta * 0.22;
            coreRef.current.rotation.x = Math.sin(t * 0.3) * 0.12;
        }
        if (wireRef.current) {
            wireRef.current.rotation.y -= delta * 0.16;
            wireRef.current.rotation.z += delta * 0.06;
        }
        if (ringRef.current) {
            ringRef.current.rotation.z += delta * 0.28;
            ringRef.current.rotation.x = Math.sin(t * 0.4) * 0.35 + 0.4;
        }
        if (ringRef2.current) {
            ringRef2.current.rotation.z -= delta * 0.2;
            ringRef2.current.rotation.y = Math.cos(t * 0.35) * 0.35;
        }
    });

    return (
        <group ref={groupRef}>
            <Float speed={1.3} rotationIntensity={0.25} floatIntensity={0.8}>
                <mesh ref={coreRef}>
                    <icosahedronGeometry args={[1.5, 2]} />
                    <meshStandardMaterial
                        color="#ff7a00"
                        emissive="#ff4d00"
                        emissiveIntensity={0.45}
                        roughness={0.22}
                        metalness={0.85}
                        flatShading
                    />
                </mesh>
                <mesh ref={wireRef} scale={1.24}>
                    <icosahedronGeometry args={[1.5, 1]} />
                    <meshBasicMaterial color="#ffb166" wireframe transparent opacity={0.3} />
                </mesh>
            </Float>

            <mesh ref={ringRef} rotation={[0.6, 0, 0]}>
                <torusGeometry args={[2.35, 0.012, 16, 160]} />
                <meshBasicMaterial color="#ffb166" transparent opacity={0.55} />
            </mesh>
            <mesh ref={ringRef2} rotation={[1.2, 0.5, 0]}>
                <torusGeometry args={[2.75, 0.008, 16, 160]} />
                <meshBasicMaterial color="#ffffff" transparent opacity={0.18} />
            </mesh>

            <Sparkles count={80} scale={6.5} size={2.2} speed={0.35} color="#ffb166" opacity={0.65} />
        </group>
    );
}

export default function HeroScene() {
    return (
        <Canvas
            dpr={[1, 1.5]}
            camera={{ position: [0, 0, 5.4], fov: 42 }}
            gl={{ antialias: true, alpha: true, powerPreference: 'high-performance' }}
            style={{ background: 'transparent' }}
        >
            <ambientLight intensity={0.5} />
            <directionalLight position={[4, 4, 5]} intensity={2.4} color="#ffd2a6" />
            <pointLight position={[-4, -2, 3]} intensity={18} color="#ff7a00" distance={12} />
            <pointLight position={[3, 3, -3]} intensity={12} color="#ffb166" distance={14} />
            <CoreOrb />
        </Canvas>
    );
}
