'use client';

import { Environment, Lightformer } from '@react-three/drei';

/**
 * Procedural HDR-style environment (no external assets): cool night sky above,
 * warm city glow below, amber and blue accents at the sides. Gives PBR materials
 * (glass, wet asphalt, metal) realistic reflections.
 */
export default function SceneEnvironment() {
    return (
        <Environment resolution={256} frames={1}>
            <Lightformer
                form="rect"
                intensity={1.1}
                color="#8fb2ff"
                position={[0, 6, -2]}
                rotation={[Math.PI / 2, 0, 0]}
                scale={[14, 14, 1]}
            />
            <Lightformer
                form="rect"
                intensity={2.2}
                color="#ffb166"
                position={[0, -3, 5]}
                scale={[14, 2.5, 1]}
            />
            <Lightformer
                form="rect"
                intensity={1.5}
                color="#ff7a00"
                position={[-7, 1, 1]}
                rotation={[0, Math.PI / 2, 0]}
                scale={[9, 2.5, 1]}
            />
            <Lightformer
                form="rect"
                intensity={1.1}
                color="#3b82f6"
                position={[7, 1, -3]}
                rotation={[0, -Math.PI / 2, 0]}
                scale={[9, 3, 1]}
            />
            <Lightformer
                form="ring"
                intensity={0.9}
                color="#ffffff"
                position={[0, 2, 8]}
                scale={[4, 4, 1]}
            />
        </Environment>
    );
}
