'use client';

import { Suspense, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { OrbitControls } from '@react-three/drei';
import { Bloom, EffectComposer, Vignette } from '@react-three/postprocessing';
import {
    Camera,
    Eye,
    EyeOff,
    Gauge,
    Maximize,
    Minimize,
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
    { pos: new THREE.Vector3(0, 6.6, 16.8), target: new THREE.Vector3(0, 2.4, 0), min: 6, max: 26, autoSpeed: 0.4 },
    { pos: new THREE.Vector3(0, 0.7, 7.0), target: new THREE.Vector3(0, 0.05, 0), min: 4, max: 11, autoSpeed: 0.7 },
    { pos: new THREE.Vector3(0, 1.0, 6.6), target: new THREE.Vector3(0, 0, 0), min: 4.2, max: 11, autoSpeed: 0.55 },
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
            const a = 1 - Math.exp(-delta * 2.4);
            camera.position.lerp(goalPos, a);
            controls.target.lerp(goalTarget, a);
            controls.update();
            if (camera.position.distanceTo(goalPos) < 0.08) {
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
    const veilTimerRef = useRef<number | null>(null);
    const [scene, setScene] = useState(0);
    const [veil, setVeil] = useState(false);
    const [quality, setQuality] = useState<'high' | 'low'>(() => detectQuality());
    const [isTouch] = useState(
        () => typeof window !== 'undefined' && window.matchMedia('(pointer: coarse)').matches
    );
    const [autoRotate, setAutoRotate] = useState(true);
    const [uiHidden, setUiHidden] = useState(false);
    const [selectedSolution, setSelectedSolution] = useState<number | null>(null);
    const [paused, setPaused] = useState(false);
    const [fullscreen, setFullscreen] = useState(false);
    const [showHint, setShowHint] = useState(true);

    const sceneCopy = data.scenes[scene];
    const preset = CAMERA_PRESETS[scene];
    const activeSolutionData = selectedSolution !== null ? data.solutions[selectedSolution] : null;

    useEffect(() => {
        const hintTimer = window.setTimeout(() => setShowHint(false), 6500);
        return () => window.clearTimeout(hintTimer);
    }, []);

    const switchScene = useCallback(
        (next: number) => {
            if (next === scene) return;
            setSelectedSolution(null);
            setVeil(true);
            if (veilTimerRef.current) window.clearTimeout(veilTimerRef.current);
            veilTimerRef.current = window.setTimeout(() => {
                setScene(next);
                window.requestAnimationFrame(() => setVeil(false));
            }, 180);
        },
        [scene]
    );

    useEffect(() => {
        return () => {
            if (veilTimerRef.current) window.clearTimeout(veilTimerRef.current);
        };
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

    // Ctrl + wheel zooms the scene; plain wheel is left alone for the page.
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

    // Pause the WebGL render loop when the tab is hidden.
    useEffect(() => {
        const onVisibility = () => setPaused(document.hidden);
        document.addEventListener('visibilitychange', onVisibility);
        return () => document.removeEventListener('visibilitychange', onVisibility);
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
            {/* Deep-space backdrop behind the transparent WebGL canvas */}
            <div aria-hidden="true" className="absolute inset-0 bg-[radial-gradient(ellipse_85%_60%_at_50%_-5%,rgba(255,122,0,0.14),transparent_62%)]" />
            <div aria-hidden="true" className="absolute inset-0 bg-grid bg-grid-fade opacity-30" />
            <div
                aria-hidden="true"
                className={`absolute inset-0 transition-colors duration-1000 ${
                    scene === 0
                        ? 'bg-[radial-gradient(ellipse_75%_45%_at_50%_78%,rgba(255,122,0,0.14),transparent_70%)]'
                        : scene === 1
                          ? 'bg-[radial-gradient(ellipse_50%_45%_at_50%_50%,rgba(255,122,0,0.16),transparent_70%)]'
                          : 'bg-[radial-gradient(ellipse_55%_50%_at_50%_50%,rgba(59,130,246,0.13),transparent_72%)]'
                }`}
            />

            <div className="absolute inset-0">
                <Canvas
                    dpr={quality === 'high' ? [1, 1.5] : [1, 1.1]}
                    camera={{ position: [0, 13, 30], fov: 42, near: 0.1, far: 140 }}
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
                            enableZoom={isTouch}
                            enableDamping
                            dampingFactor={0.07}
                            rotateSpeed={0.5}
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
                                    intensity={0.95}
                                    luminanceThreshold={0.55}
                                    luminanceSmoothing={0.25}
                                    mipmapBlur
                                />
                                <Vignette offset={0.22} darkness={0.72} />
                            </EffectComposer>
                        )}
                    </Suspense>
                </Canvas>
            </div>

            {/* Cinematic vignette + subtle film grain */}
            <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-0 z-10 bg-[radial-gradient(ellipse_at_center,transparent_40%,rgba(0,0,0,0.6)_100%)]"
            />
            <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-x-0 bottom-0 z-10 h-56 bg-gradient-to-t from-[#050506] via-[#050506]/55 to-transparent"
            />
            <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-x-0 top-0 z-10 h-32 bg-gradient-to-b from-[#050506]/90 to-transparent"
            />

            {/* Scene transition veil */}
            <div
                aria-hidden="true"
                className={`pointer-events-none absolute inset-0 z-[15] bg-[#050506] transition-opacity duration-300 ${
                    veil ? 'opacity-100' : 'opacity-0'
                }`}
            />

            {uiHidden ? (
                <button
                    type="button"
                    onClick={() => setUiHidden(false)}
                    className="absolute top-20 right-4 sm:top-24 sm:right-8 z-30 inline-flex items-center gap-1.5 rounded-full glass-card-strong px-3.5 py-2 text-[11px] font-medium text-white/75 hover:text-white hover:border-primary/50 transition-colors"
                >
                    <Eye size={13} />
                    {data.ui.show}
                </button>
            ) : (
                <>
                    {/* Minimal control cluster */}
                    <div className="absolute top-20 right-4 sm:top-24 sm:right-8 z-20 flex items-center gap-1.5 opacity-80 transition-opacity hover:opacity-100">
                        <button
                            type="button"
                            onClick={() => setAutoRotate((v) => !v)}
                            aria-pressed={autoRotate}
                            title={data.ui.autoRotate}
                            aria-label={data.ui.autoRotate}
                            className={`inline-flex h-8 w-8 items-center justify-center rounded-full border backdrop-blur-md transition-colors ${
                                autoRotate
                                    ? 'border-primary/50 bg-primary/20 text-primary'
                                    : 'border-white/15 bg-black/35 text-gray-300 hover:text-white hover:border-white/30'
                            }`}
                        >
                            <Orbit size={14} />
                        </button>
                        <button
                            type="button"
                            onClick={() => setQuality((q) => (q === 'high' ? 'low' : 'high'))}
                            title={`${data.ui.quality}: ${
                                quality === 'high' ? data.ui.qualityHigh : data.ui.qualityLow
                            }`}
                            aria-label={`${data.ui.quality}: ${
                                quality === 'high' ? data.ui.qualityHigh : data.ui.qualityLow
                            }`}
                            className="inline-flex h-8 items-center justify-center gap-1 rounded-full border border-white/15 bg-black/35 px-2.5 text-[10px] font-medium text-gray-300 backdrop-blur-md hover:text-white hover:border-white/30 transition-colors"
                        >
                            <Gauge size={13} />
                            <span className="hidden sm:inline">
                                {quality === 'high' ? data.ui.qualityHigh : data.ui.qualityLow}
                            </span>
                        </button>
                        <button
                            type="button"
                            onClick={handleScreenshot}
                            title={data.ui.screenshot}
                            aria-label={data.ui.screenshot}
                            className="inline-flex h-8 w-8 items-center justify-center rounded-full border border-white/15 bg-black/35 text-gray-300 backdrop-blur-md hover:text-white hover:border-white/30 transition-colors"
                        >
                            <Camera size={14} />
                        </button>
                        <button
                            type="button"
                            onClick={toggleFullscreen}
                            title={fullscreen ? 'Exit Fullscreen' : 'Fullscreen'}
                            aria-label={fullscreen ? 'Exit Fullscreen' : 'Fullscreen'}
                            className="inline-flex h-8 w-8 items-center justify-center rounded-full border border-white/15 bg-black/35 text-gray-300 backdrop-blur-md hover:text-white hover:border-white/30 transition-colors"
                        >
                            {fullscreen ? <Minimize size={14} /> : <Maximize size={14} />}
                        </button>
                        <button
                            type="button"
                            onClick={() => setUiHidden(true)}
                            title={data.ui.hide}
                            aria-label={data.ui.hide}
                            className="inline-flex h-8 w-8 items-center justify-center rounded-full border border-white/15 bg-black/35 text-gray-300 backdrop-blur-md hover:text-white hover:border-white/30 transition-colors"
                        >
                            <EyeOff size={14} />
                        </button>
                    </div>

                    {/* Bottom-left cinematic caption */}
                    <div
                        key={scene}
                        className="animate-fade-up pointer-events-auto absolute left-4 right-4 bottom-24 sm:left-10 sm:bottom-28 sm:right-auto sm:max-w-md z-20"
                    >
                        <p className="text-[10px] font-semibold uppercase tracking-[0.32em] text-primary mb-2.5">
                            {sceneCopy.eyebrow}
                        </p>
                        <h1 className="text-[1.7rem] leading-[1.08] sm:text-4xl lg:text-[2.75rem] font-semibold tracking-[-0.03em] mb-2.5 text-balance">
                            <span className="text-shimmer">{sceneCopy.titleLine1}</span>
                            {sceneCopy.titleLine2 && (
                                <span className="block text-gradient-primary mt-0.5">{sceneCopy.titleLine2}</span>
                            )}
                        </h1>
                        <p className="text-xs sm:text-sm text-gray-300/85 leading-relaxed max-w-sm mb-4 text-pretty hidden sm:block">
                            {sceneCopy.description}
                        </p>
                        <div className="flex flex-wrap items-center gap-3">
                            <Link
                                href={data.primaryCta.href}
                                className="btn-glow inline-flex items-center justify-center rounded-full bg-white px-5 py-2.5 text-xs sm:text-sm font-semibold text-[#0d0d0e] hover:bg-gray-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
                            >
                                {data.primaryCta.label}
                            </Link>
                            <Link
                                href={data.secondaryCta.href}
                                className="group inline-flex items-center gap-1.5 px-2 py-2 text-xs sm:text-sm font-medium text-gray-200 hover:text-primary transition-colors"
                            >
                                {data.secondaryCta.label}
                                <span aria-hidden="true" className="transition-transform group-hover:translate-x-0.5">
                                    →
                                </span>
                            </Link>
                        </div>
                    </div>

                    {/* Scene dock */}
                    <div className="absolute bottom-5 sm:bottom-6 left-1/2 -translate-x-1/2 z-20 flex flex-col items-center gap-2">
                        {showHint && (
                            <p className="hidden sm:block text-[10px] tracking-[0.18em] uppercase text-white/35 animate-fade-in">
                                {data.ui.hintDrag} · {data.ui.hintZoom} · {data.ui.hintSwitch} · {data.ui.hintHide}
                            </p>
                        )}
                        <div className="pointer-events-auto flex items-center gap-0.5 rounded-full glass-card p-1 backdrop-blur-xl">
                            {data.scenes.map((item, index) => (
                                <button
                                    key={item.label}
                                    type="button"
                                    onClick={() => switchScene(index)}
                                    className={`relative inline-flex items-center gap-1.5 rounded-full px-3 sm:px-4 py-1.5 text-[11px] sm:text-xs font-medium transition-all duration-300 ${
                                        scene === index
                                            ? 'bg-white/10 text-white'
                                            : 'text-gray-400 hover:text-white'
                                    }`}
                                >
                                    <span className="font-mono text-[9px] opacity-50">
                                        {String(index + 1).padStart(2, '0')}
                                    </span>
                                    {item.label}
                                    {scene === index && (
                                        <span
                                            aria-hidden="true"
                                            className="absolute left-1/2 -translate-x-1/2 -bottom-[1px] h-px w-6 bg-primary"
                                        />
                                    )}
                                </button>
                            ))}
                        </div>
                    </div>

                    {/* Desktop zoom controls */}
                    <div className="pointer-events-auto absolute bottom-6 right-8 z-20 hidden sm:flex items-center gap-1.5 opacity-70 hover:opacity-100 transition-opacity">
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
                </>
            )}

            {/* Solution detail panel */}
            {activeSolutionData && (
                <aside className="animate-fade-up absolute right-4 sm:right-8 top-32 sm:top-36 z-30 w-[min(330px,calc(100vw-2rem))] max-h-[58vh] overflow-y-auto glass-card-strong rounded-3xl p-6 shadow-2xl">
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
