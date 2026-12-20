'use client';

import { Suspense, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { OrbitControls } from '@react-three/drei';
import { Bloom, EffectComposer } from '@react-three/postprocessing';
import {
    Camera,
    Eye,
    EyeOff,
    Gauge,
    Maximize,
    Minimize,
    MousePointer2,
    Orbit,
    X,
    ZoomIn,
    ZoomOut,
} from 'lucide-react';
import * as THREE from 'three';
import { Link } from '@/i18n/routing';
import type { ExperienceData } from './types';
import CityScene from './scenes/CityScene';
import CoreScene from './scenes/CoreScene';
import GridScene from './scenes/GridScene';

const SCENE_KEYS = ['city', 'core', 'grid'] as const;

const CAMERA_PRESETS = [
    { pos: new THREE.Vector3(0, 8.4, 15.8), target: new THREE.Vector3(0, 1.9, 0), min: 6, max: 24, autoSpeed: 0.45 },
    { pos: new THREE.Vector3(0, 1.0, 7.2), target: new THREE.Vector3(0, 0.05, 0), min: 4, max: 11, autoSpeed: 0.75 },
    { pos: new THREE.Vector3(0, 1.2, 6.9), target: new THREE.Vector3(0, 0, 0), min: 4.2, max: 11, autoSpeed: 0.6 },
] as const;

interface OrbitLike {
    target: THREE.Vector3;
    enabled: boolean;
    update: () => void;
}

function CameraRig({
    scene,
    zoomFactorRef,
}: {
    scene: number;
    zoomFactorRef: React.MutableRefObject<number>;
}) {
    const camera = useThree((state) => state.camera);
    const controls = useThree((state) => state.controls) as unknown as OrbitLike | null;
    const animating = useRef(true);
    const preset = CAMERA_PRESETS[scene];
    const goalPos = useMemo(() => preset.pos.clone(), [preset]);
    const goalTarget = useMemo(() => preset.target.clone(), [preset]);

    useEffect(() => {
        animating.current = true;
        zoomFactorRef.current = 1;
    }, [scene, zoomFactorRef]);

    useFrame((_, delta) => {
        if (!controls) return;

        if (animating.current) {
            const a = 1 - Math.exp(-delta * 3.2);
            camera.position.lerp(goalPos, a);
            controls.target.lerp(goalTarget, a);
            controls.update();
            if (camera.position.distanceTo(goalPos) < 0.06) {
                animating.current = false;
                camera.position.copy(goalPos);
                controls.target.copy(goalTarget);
                controls.update();
            }
            return;
        }

        if (Math.abs(zoomFactorRef.current - 1) > 0.002) {
            const dir = camera.position.clone().sub(controls.target).normalize();
            const currentDist = camera.position.distanceTo(controls.target);
            const desired = THREE.MathUtils.clamp(currentDist * zoomFactorRef.current, preset.min, preset.max);
            const f = 1 - Math.exp(-delta * 9);
            const nextDist = THREE.MathUtils.lerp(currentDist, desired, f);
            camera.position.copy(controls.target).addScaledVector(dir, nextDist);
            controls.update();
            zoomFactorRef.current = THREE.MathUtils.lerp(zoomFactorRef.current, 1, f);
        }
    });

    return null;
}

function detectQuality(): 'high' | 'low' {
    if (typeof window === 'undefined') return 'low';
    const coarse = window.matchMedia('(pointer: coarse)').matches;
    const cores = navigator.hardwareConcurrency || 4;
    const memory = (navigator as Navigator & { deviceMemory?: number }).deviceMemory || 4;
    if (coarse || window.innerWidth < 768 || cores <= 4 || memory <= 4) return 'low';
    return 'high';
}

export default function ImmersiveExperience({ data }: { data: ExperienceData }) {
    const containerRef = useRef<HTMLDivElement>(null);
    const zoomFactorRef = useRef(1);
    const [scene, setScene] = useState(0);
    const [quality, setQuality] = useState<'high' | 'low'>(() => detectQuality());
    const [autoRotate, setAutoRotate] = useState(true);
    const [uiHidden, setUiHidden] = useState(false);
    const [selectedSolution, setSelectedSolution] = useState<number | null>(null);
    const [paused, setPaused] = useState(false);
    const [fullscreen, setFullscreen] = useState(false);

    const sceneCopy = data.scenes[scene];
    const preset = CAMERA_PRESETS[scene];
    const activeSolutionData = selectedSolution !== null ? data.solutions[selectedSolution] : null;

    const switchScene = useCallback((next: number) => {
        setScene(next);
        setSelectedSolution(null);
    }, []);

    // Keyboard shortcuts: 1/2/3 switch scenes, H hides UI, Esc closes panel.
    useEffect(() => {
        const onKeyDown = (event: KeyboardEvent) => {
            const tag = (event.target as HTMLElement | null)?.tagName;
            if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;

            if (event.key === '1' || event.key === '2' || event.key === '3') {
                switchScene(Number(event.key) - 1);
            } else if (event.key === 'h' || event.key === 'H') {
                setUiHidden((prev) => !prev);
            } else if (event.key === 'Escape') {
                setSelectedSolution(null);
            }
        };
        window.addEventListener('keydown', onKeyDown);
        return () => window.removeEventListener('keydown', onKeyDown);
    }, [switchScene]);

    // Ctrl + wheel zooms the scene; plain wheel continues scrolling the page.
    useEffect(() => {
        const el = containerRef.current;
        if (!el) return;
        const onWheel = (event: WheelEvent) => {
            if (!event.ctrlKey && !event.metaKey) return;
            event.preventDefault();
            const next = event.deltaY > 0 ? 1.16 : 0.86;
            zoomFactorRef.current = THREE.MathUtils.clamp(zoomFactorRef.current * next, 0.5, 2.2);
        };
        el.addEventListener('wheel', onWheel, { passive: false });
        return () => el.removeEventListener('wheel', onWheel);
    }, []);

    // Pause the WebGL render loop when the stage is scrolled out of view.
    useEffect(() => {
        const el = containerRef.current;
        if (!el || typeof IntersectionObserver === 'undefined') return;
        const observer = new IntersectionObserver(
            (entries) => setPaused(!entries[0].isIntersecting),
            { threshold: 0.02 }
        );
        observer.observe(el);
        return () => observer.disconnect();
    }, []);

    useEffect(() => {
        const onChange = () => setFullscreen(Boolean(document.fullscreenElement));
        document.addEventListener('fullscreenchange', onChange);
        return () => document.removeEventListener('fullscreenchange', onChange);
    }, []);

    const toggleFullscreen = () => {
        const el = containerRef.current;
        if (!el) return;
        if (document.fullscreenElement) {
            void document.exitFullscreen();
        } else {
            void el.requestFullscreen?.();
        }
    };

    const handleScreenshot = () => {
        const canvas = containerRef.current?.querySelector('canvas');
        if (!canvas) return;
        try {
            const link = document.createElement('a');
            link.download = `wsai-${SCENE_KEYS[scene]}-${Date.now()}.png`;
            link.href = canvas.toDataURL('image/png');
            link.click();
        } catch (error) {
            console.error('Screenshot failed:', error);
        }
    };

    const zoomBy = (factor: number) => {
        zoomFactorRef.current = THREE.MathUtils.clamp(zoomFactorRef.current * factor, 0.5, 2.2);
    };

    return (
        <div
            ref={containerRef}
            className="relative h-svh min-h-[660px] w-full overflow-hidden bg-[#050506] text-white select-none"
        >
            {/* Ambient backdrop layers behind transparent WebGL canvas */}
            <div aria-hidden="true" className="absolute inset-0 bg-[radial-gradient(ellipse_80%_60%_at_50%_-10%,rgba(255,122,0,0.16),transparent_60%)]" />
            <div aria-hidden="true" className="absolute inset-0 bg-grid bg-grid-fade opacity-40" />
            <div
                aria-hidden="true"
                className={`absolute inset-0 transition-colors duration-700 ${
                    scene === 0
                        ? 'bg-[radial-gradient(ellipse_60%_50%_at_50%_62%,rgba(255,122,0,0.14),transparent_70%)]'
                        : scene === 1
                          ? 'bg-[radial-gradient(ellipse_50%_45%_at_50%_50%,rgba(255,122,0,0.16),transparent_70%)]'
                          : 'bg-[radial-gradient(ellipse_55%_50%_at_50%_50%,rgba(59,130,246,0.14),transparent_72%)]'
                }`}
            />

            <div className="absolute inset-0">
                <Canvas
                    dpr={quality === 'high' ? [1, 1.5] : [1, 1.1]}
                    camera={{ position: [0, 8.4, 15.8], fov: 42, near: 0.1, far: 120 }}
                    frameloop={paused ? 'never' : 'always'}
                    gl={{
                        antialias: quality === 'high',
                        alpha: true,
                        powerPreference: 'high-performance',
                        preserveDrawingBuffer: true,
                    }}
                    style={{ background: 'transparent' }}
                >
                    <Suspense fallback={null}>
                        {scene === 0 && (
                            <CityScene
                                solutions={data.solutions}
                                activeSolution={selectedSolution}
                                onSelectSolution={(index) => setSelectedSolution(index)}
                                hintLabel={data.ui.citySolutionsLabel}
                            />
                        )}
                        {scene === 1 && <CoreScene />}
                        {scene === 2 && <GridScene />}

                        <CameraRig scene={scene} zoomFactorRef={zoomFactorRef} />

                        <OrbitControls
                            makeDefault
                            enablePan={false}
                            enableZoom={false}
                            enableDamping
                            dampingFactor={0.08}
                            rotateSpeed={0.55}
                            autoRotate={autoRotate && selectedSolution === null}
                            autoRotateSpeed={preset.autoSpeed}
                            minDistance={preset.min}
                            maxDistance={preset.max}
                            minPolarAngle={Math.PI * 0.16}
                            maxPolarAngle={Math.PI * 0.48}
                        />

                        {quality === 'high' && (
                            <EffectComposer multisampling={0} enableNormalPass={false}>
                                <Bloom
                                    intensity={0.75}
                                    luminanceThreshold={0.62}
                                    luminanceSmoothing={0.2}
                                    mipmapBlur
                                />
                            </EffectComposer>
                        )}
                    </Suspense>
                </Canvas>
            </div>

            {/* Cinematic vignette */}
            <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-0 z-10 bg-[radial-gradient(ellipse_at_center,transparent_42%,rgba(0,0,0,0.55)_100%)]"
            />

            {uiHidden ? (
                <button
                    type="button"
                    onClick={() => setUiHidden(false)}
                    className="absolute top-24 right-4 z-30 inline-flex items-center gap-1.5 rounded-full glass-card-strong px-3.5 py-2 text-xs font-medium text-white/80 hover:text-white hover:border-primary/50 transition-colors"
                >
                    <Eye size={14} />
                    {data.ui.show}
                </button>
            ) : (
                <div className="pointer-events-none absolute inset-0 z-20 flex flex-col justify-between p-4 pt-20 sm:p-7 sm:pt-24">
                    {/* Top bar: controls */}
                    <div className="flex items-start justify-end gap-2">
                        <div className="pointer-events-auto flex flex-wrap items-center justify-end gap-1.5">
                            <button
                                type="button"
                                onClick={() => setAutoRotate((v) => !v)}
                                aria-pressed={autoRotate}
                                title={data.ui.autoRotate}
                                className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-[11px] font-medium backdrop-blur-md transition-colors ${
                                    autoRotate
                                        ? 'border-primary/60 bg-primary/20 text-primary'
                                        : 'border-white/15 bg-black/40 text-gray-300 hover:border-white/30 hover:text-white'
                                }`}
                            >
                                <Orbit size={13} />
                                <span className="hidden sm:inline">{data.ui.autoRotate}</span>
                            </button>
                            <button
                                type="button"
                                onClick={() => setQuality((q) => (q === 'high' ? 'low' : 'high'))}
                                title={`${data.ui.quality}: ${
                                    quality === 'high' ? data.ui.qualityHigh : data.ui.qualityLow
                                }`}
                                className="inline-flex items-center gap-1.5 rounded-full border border-white/15 bg-black/40 px-3 py-1.5 text-[11px] font-medium text-gray-300 backdrop-blur-md hover:border-white/30 hover:text-white transition-colors"
                            >
                                <Gauge size={13} />
                                <span className="hidden sm:inline">
                                    {data.ui.quality}:{' '}
                                    {quality === 'high' ? data.ui.qualityHigh : data.ui.qualityLow}
                                </span>
                            </button>
                            <button
                                type="button"
                                onClick={handleScreenshot}
                                title={data.ui.screenshot}
                                aria-label={data.ui.screenshot}
                                className="inline-flex items-center gap-1.5 rounded-full border border-white/15 bg-black/40 px-3 py-1.5 text-[11px] font-medium text-gray-300 backdrop-blur-md hover:border-white/30 hover:text-white transition-colors"
                            >
                                <Camera size={13} />
                            </button>
                            <button
                                type="button"
                                onClick={toggleFullscreen}
                                title={fullscreen ? 'Exit Fullscreen' : 'Fullscreen'}
                                aria-label={fullscreen ? 'Exit Fullscreen' : 'Fullscreen'}
                                className="inline-flex items-center gap-1.5 rounded-full border border-white/15 bg-black/40 px-3 py-1.5 text-[11px] font-medium text-gray-300 backdrop-blur-md hover:border-white/30 hover:text-white transition-colors"
                            >
                                {fullscreen ? <Minimize size={13} /> : <Maximize size={13} />}
                            </button>
                            <button
                                type="button"
                                onClick={() => setUiHidden(true)}
                                title={data.ui.hide}
                                aria-label={data.ui.hide}
                                className="inline-flex items-center gap-1.5 rounded-full border border-white/15 bg-black/40 px-3 py-1.5 text-[11px] font-medium text-gray-300 backdrop-blur-md hover:border-white/30 hover:text-white transition-colors"
                            >
                                <EyeOff size={13} />
                            </button>
                        </div>
                    </div>

                    {/* Middle: scene copy */}
                    <div className="flex-1 flex items-center pt-4 sm:pt-0">
                        <div
                            key={scene}
                            className="animate-fade-up pointer-events-auto max-w-xl"
                        >
                            <p className="text-[10px] sm:text-[11px] font-semibold uppercase tracking-[0.3em] text-primary mb-4">
                                {sceneCopy.eyebrow}
                            </p>
                            <h1 className="text-[2.1rem] leading-[1.05] sm:text-5xl lg:text-6xl font-semibold tracking-[-0.03em] mb-5 text-balance">
                                <span className="block text-shimmer">{sceneCopy.titleLine1}</span>
                                <span className="block text-gradient-primary mt-1.5">{sceneCopy.titleLine2}</span>
                            </h1>
                            <p className="text-sm sm:text-base text-gray-300/90 leading-relaxed max-w-lg mb-7 text-pretty">
                                {sceneCopy.description}
                            </p>
                            <div className="flex flex-wrap items-center gap-3">
                                <Link
                                    href={data.primaryCta.href}
                                    className="btn-glow inline-flex items-center justify-center rounded-full bg-white px-6 py-3 text-sm font-semibold text-[#0d0d0e] hover:bg-gray-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
                                >
                                    {data.primaryCta.label}
                                </Link>
                                <Link
                                    href={data.secondaryCta.href}
                                    className="inline-flex items-center justify-center rounded-full glass-card-strong px-6 py-3 text-sm font-semibold text-white hover:bg-white/10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary transition-colors"
                                >
                                    {data.secondaryCta.label}
                                </Link>
                            </div>
                            {scene === 0 && (
                                <p className="mt-5 inline-flex items-center gap-1.5 text-[11px] text-gray-400">
                                    <MousePointer2 size={12} className="text-primary" />
                                    {data.ui.citySolutionsLabel}
                                </p>
                            )}
                        </div>
                    </div>

                    {/* Bottom: dock + hints */}
                    <div className="relative flex flex-col items-center gap-2.5">
                        <div className="pointer-events-auto flex items-center gap-1 rounded-full glass-card-strong p-1.5 shadow-2xl">
                            {data.scenes.map((item, index) => (
                                <button
                                    key={item.label}
                                    type="button"
                                    onClick={() => switchScene(index)}
                                    className={`inline-flex items-center gap-1.5 rounded-full px-3.5 py-2 text-[11px] sm:text-xs font-semibold transition-all duration-300 ${
                                        scene === index
                                            ? 'bg-primary text-white shadow-[0_0_24px_rgba(255,122,0,0.55)]'
                                            : 'text-gray-300 hover:text-white hover:bg-white/10'
                                    }`}
                                >
                                    <span className="font-mono text-[10px] opacity-70">
                                        {String(index + 1).padStart(2, '0')}
                                    </span>
                                    {item.label}
                                </button>
                            ))}
                        </div>

                        <p className="hidden sm:block text-[10px] tracking-wide text-gray-500">
                            {data.ui.hintDrag} · {data.ui.hintZoom} · {data.ui.hintSwitch} ·{' '}
                            {data.ui.hintHide}
                        </p>

                        {/* Zoom controls + scroll explore */}
                        <div className="pointer-events-auto absolute right-0 bottom-0 hidden sm:flex items-center gap-1.5">
                            <button
                                type="button"
                                onClick={() => zoomBy(0.84)}
                                aria-label="Zoom in"
                                className="inline-flex h-8 w-8 items-center justify-center rounded-full glass-card text-gray-300 hover:text-white hover:border-primary/50 transition-colors"
                            >
                                <ZoomIn size={14} />
                            </button>
                            <button
                                type="button"
                                onClick={() => zoomBy(1.19)}
                                aria-label="Zoom out"
                                className="inline-flex h-8 w-8 items-center justify-center rounded-full glass-card text-gray-300 hover:text-white hover:border-primary/50 transition-colors"
                            >
                                <ZoomOut size={14} />
                            </button>
                        </div>
                        <a
                            href="#services"
                            className="pointer-events-auto absolute left-0 bottom-0 hidden sm:inline-flex items-center gap-1.5 text-[11px] text-gray-400 hover:text-white transition-colors"
                        >
                            {data.ui.scrollExplore}
                            <span aria-hidden="true">↓</span>
                        </a>
                    </div>
                </div>
            )}

            {/* Solution detail panel */}
            {activeSolutionData && (
                <aside className="animate-fade-up absolute right-4 sm:right-7 top-32 sm:top-36 z-30 w-[min(340px,calc(100vw-2rem))] max-h-[62vh] overflow-y-auto glass-card-strong rounded-3xl p-6 shadow-2xl">
                    <div className="flex items-center justify-between mb-4">
                        <span className="text-[10px] font-semibold uppercase tracking-[0.25em] text-primary">
                            {data.ui.panelTitle}
                        </span>
                        <button
                            type="button"
                            onClick={() => setSelectedSolution(null)}
                            aria-label={data.ui.close}
                            className="rounded-full p-1 text-gray-400 hover:text-white hover:bg-white/10 transition-colors"
                        >
                            <X size={16} />
                        </button>
                    </div>
                    <span className="inline-block text-[11px] bg-primary/10 text-secondary border border-primary/25 px-2.5 py-1 rounded-full mb-3">
                        {activeSolutionData.benefit}
                    </span>
                    <h3 className="text-xl font-semibold text-white mb-3">{activeSolutionData.title}</h3>
                    <p className="text-sm text-gray-300 leading-relaxed mb-6">{activeSolutionData.desc}</p>
                    <Link
                        href={`/solutions/${activeSolutionData.id}`}
                        className="inline-flex items-center justify-center w-full rounded-xl bg-gradient-to-r from-primary via-orange-500 to-amber-500 px-5 py-3 text-sm font-semibold text-white hover:brightness-110 transition-all"
                    >
                        {data.ui.panelCta}
                    </Link>
                </aside>
            )}
        </div>
    );
}
