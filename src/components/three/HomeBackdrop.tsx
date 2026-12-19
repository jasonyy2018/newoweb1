'use client';

import { useEffect, useMemo, useRef } from 'react';
import { Canvas, useFrame } from '@react-three/fiber';
import { Float, Sparkles } from '@react-three/drei';
import * as THREE from 'three';

const NODE_COUNT = 10;

function ScrollScene() {
    const rootRef = useRef<THREE.Group>(null);
    const coreRef = useRef<THREE.Mesh>(null);
    const wireRef = useRef<THREE.Mesh>(null);
    const nodesRef = useRef<THREE.Group>(null);
    const ringARef = useRef<THREE.Mesh>(null);
    const ringBRef = useRef<THREE.Mesh>(null);
    const ringCRef = useRef<THREE.Mesh>(null);
    const lightRef = useRef<THREE.PointLight>(null);

    const progress = useRef(0);
    const scrollTarget = useRef(0);
    const pointer = useRef({ x: 0, y: 0 });

    const nodePositions = useMemo(
        () =>
            Array.from({ length: NODE_COUNT }, (_, i) => {
                const angle = (i / NODE_COUNT) * Math.PI * 2;
                const radius = 2.5 + (i % 3) * 0.35;
                return {
                    position: [Math.cos(angle) * radius, Math.sin(angle * 2) * 0.8, Math.sin(angle) * radius] as [
                        number,
                        number,
                        number,
                    ],
                    size: i % 3 === 0 ? 0.07 : 0.045,
                };
            }),
        []
    );

    useEffect(() => {
        const updateScroll = () => {
            const max = Math.max(1, document.documentElement.scrollHeight - window.innerHeight);
            scrollTarget.current = Math.min(1, Math.max(0, window.scrollY / max));
        };
        updateScroll();
        window.addEventListener('scroll', updateScroll, { passive: true });
        window.addEventListener('resize', updateScroll);

        const onMove = (event: MouseEvent) => {
            pointer.current.x = (event.clientX / window.innerWidth) * 2 - 1;
            pointer.current.y = (event.clientY / window.innerHeight) * 2 - 1;
        };
        window.addEventListener('mousemove', onMove, { passive: true });

        return () => {
            window.removeEventListener('scroll', updateScroll);
            window.removeEventListener('resize', updateScroll);
            window.removeEventListener('mousemove', onMove);
        };
    }, []);

    useFrame((state, delta) => {
        const t = state.clock.elapsedTime;
        progress.current = THREE.MathUtils.lerp(progress.current, scrollTarget.current, 0.06);
        const p = progress.current;

        if (rootRef.current) {
            rootRef.current.rotation.y = THREE.MathUtils.lerp(
                rootRef.current.rotation.y,
                pointer.current.x * 0.35 + p * Math.PI * 1.6,
                0.04
            );
            rootRef.current.rotation.x = THREE.MathUtils.lerp(
                rootRef.current.rotation.x,
                pointer.current.y * 0.2 + Math.sin(p * Math.PI) * 0.35,
                0.04
            );
            const scale = 1 + Math.sin(p * Math.PI) * 0.22 - p * 0.12;
            rootRef.current.scale.setScalar(THREE.MathUtils.lerp(rootRef.current.scale.x, scale, 0.05));
            rootRef.current.position.y = THREE.MathUtils.lerp(
                rootRef.current.position.y,
                Math.sin(t * 0.4) * 0.1 + (0.5 - p) * 0.5,
                0.04
            );
            rootRef.current.position.x = THREE.MathUtils.lerp(
                rootRef.current.position.x,
                Math.cos(p * Math.PI * 2) * 0.6,
                0.04
            );
        }

        if (coreRef.current) {
            coreRef.current.rotation.y += delta * 0.2;
            coreRef.current.rotation.x = Math.sin(t * 0.25) * 0.15;
        }
        if (wireRef.current) {
            wireRef.current.rotation.y -= delta * 0.12;
            wireRef.current.rotation.z += delta * 0.05;
        }
        if (nodesRef.current) {
            nodesRef.current.rotation.y += delta * 0.16;
            nodesRef.current.rotation.z = Math.sin(t * 0.2) * 0.12;
        }
        if (ringARef.current) {
            ringARef.current.rotation.z += delta * 0.25;
            ringARef.current.rotation.x = 0.55 + Math.sin(t * 0.3) * 0.22;
        }
        if (ringBRef.current) {
            ringBRef.current.rotation.z -= delta * 0.18;
            ringBRef.current.rotation.y = Math.cos(t * 0.28) * 0.35;
        }
        if (ringCRef.current) {
            ringCRef.current.rotation.y += delta * 0.14;
            ringCRef.current.rotation.z = 0.9 + p * 1.4;
        }
        if (lightRef.current) {
            lightRef.current.position.x = Math.sin(t * 0.5) * 4;
            lightRef.current.position.z = Math.cos(t * 0.5) * 4;
            lightRef.current.intensity = 20 + Math.sin(t * 1.2) * 4;
        }
    });

    return (
        <group ref={rootRef}>
            <Float speed={1.1} rotationIntensity={0.15} floatIntensity={0.5}>
                <mesh ref={coreRef}>
                    <icosahedronGeometry args={[1.45, 2]} />
                    <meshStandardMaterial
                        color="#ff7a00"
                        emissive="#ff4d00"
                        emissiveIntensity={0.55}
                        roughness={0.22}
                        metalness={0.9}
                        flatShading
                    />
                </mesh>
            </Float>

            <mesh ref={wireRef} scale={1.28}>
                <icosahedronGeometry args={[1.45, 1]} />
                <meshBasicMaterial color="#ffb166" wireframe transparent opacity={0.22} />
            </mesh>

            <group ref={nodesRef}>
                {nodePositions.map((node, index) => (
                    <mesh key={index} position={node.position}>
                        <sphereGeometry args={[node.size, 12, 12]} />
                        <meshBasicMaterial color={index % 3 === 0 ? '#ffb166' : '#ffffff'} transparent opacity={0.8} />
                    </mesh>
                ))}
            </group>

            <mesh ref={ringARef} rotation={[0.6, 0, 0]}>
                <torusGeometry args={[2.5, 0.012, 16, 200]} />
                <meshBasicMaterial color="#ffb166" transparent opacity={0.5} />
            </mesh>
            <mesh ref={ringBRef} rotation={[1.2, 0.5, 0]}>
                <torusGeometry args={[3.1, 0.008, 16, 200]} />
                <meshBasicMaterial color="#ffffff" transparent opacity={0.16} />
            </mesh>
            <mesh ref={ringCRef} rotation={[0.9, 0, 0]}>
                <torusGeometry args={[4.0, 0.006, 16, 240]} />
                <meshBasicMaterial color="#ff7a00" transparent opacity={0.22} />
            </mesh>

            <Sparkles count={110} scale={[14, 9, 10]} size={1.9} speed={0.25} color="#ffb166" opacity={0.55} />
            <pointLight ref={lightRef} color="#ff7a00" intensity={20} distance={18} />
        </group>
    );
}

export default function HomeBackdrop() {
    return (
        <Canvas
            dpr={[1, 1.5]}
            camera={{ position: [0, 0, 6.2], fov: 42 }}
            gl={{ antialias: true, alpha: true, powerPreference: 'high-performance' }}
            style={{ background: 'transparent' }}
        >
            <ambientLight intensity={0.35} />
            <directionalLight position={[4, 5, 6]} intensity={2.2} color="#ffd2a6" />
            <pointLight position={[-5, -3, 2]} intensity={12} color="#ff7a00" distance={14} />
            <ScrollScene />
        </Canvas>
    );
}
