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
import SceneEnvironment from './SceneEnvironment';
import CityScene from './scenes/CityScene';
import CoreScene from './scenes/CoreScene';
import GridScene from './scenes/GridScene';

const SCENE_KEYS = ['city', 'core', 'grid'] as const;

// Subjects are framed right of centre (target shifted left) to leave room for the caption.
// Scene 0 (Shanghai skyline) is a fixed waterfront vantage: orbit is clamped and
// the "auto rotate" control becomes a slow cinematic drift instead of a full spin.
const CAMERA_PRESETS = [
    {
        pos: new THREE.Vector3(-1.6, 3.25, 13.6),
        target: new THREE.Vector3(-1.6, 2.2, -1.4),
        min: 9.5,
        max: 26,
        autoSpeed: 0.3,
        azimuthLimit: 0.42 as number | null,
        minPolar: Math.PI * 0.3,
        maxPolar: Math.PI * 0.492,
    },
    {
        pos: new THREE.Vector3(-1.0, 0.7, 9.2),
        target: new THREE.Vector3(-1.0, 0.1, 0),
        min: 5,
        max: 12,
        autoSpeed: 0.55,
        azimuthLimit: null as number | null,
        minPolar: Math.PI * 0.16,
        maxPolar: Math.PI * 0.48,
    },
    {
        pos: new THREE.Vector3(-1.35, 1.2, 9.8),
        target: new THREE.Vector3(-1.35, 0.05, 0),
        min: 5,
        max: 13,
        autoSpeed: 0.4,
        azimuthLimit: null as number | null,
        minPolar: Math.PI * 0.16,
        maxPolar: Math.PI * 0.48,
    },
] as const;

const GRAIN_BACKGROUND =
    "url(\"data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='160' height='160'%3E%3Cfilter id='n'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.85' numOctaves='2' stitchTiles='stitch'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23n)' opacity='0.55'/%3E%3C/svg%3E\")";

interface OrbitLike {
    target: THREE.Vector3;
    enabled: boolean;
    update: () => void;
}

const LOOK_TARGET = new THREE.Vector3();

function CameraRig({
    scene,
    zoomFactorRef,
    autoRotate,
}: {
    scene: number;
    zoomFactorRef: React.MutableRefObject<number>;
    autoRotate: boolean;
}) {
    const camera = useThree((state) => state.camera);
    const controls = useThree((state) => state.controls) as unknown as OrbitLike | null;
    const size = useThree((state) => state.size);
    const animating = useRef(true);
    const pointer = useRef({ x: 0, y: 0 });
    const smoothed = useRef({ x: 0, y: 0 });
    const dragging = useRef(false);
    const sway = useRef(new THREE.Vector3());
    const preset = CAMERA_PRESETS[scene];
    const aspect = size.width / Math.max(1, size.height);

    // Scene 0 is a wide waterfront panorama: on portrait screens centre the
    // landmark cluster and pull back so Oriental Pearl, Shanghai Tower and the
    // Jin Mao / SWFC pair all stay in frame.
    const goalPos = useMemo(() => {
        if (scene !== 0) return preset.pos.clone();
        const pos = preset.pos.clone();
        if (aspect < 1) {
            const targetX = -0.35;
            const distScale = THREE.MathUtils.clamp(1.1 / aspect, 1, 1.65);
            pos.x = targetX;
            pos.y = preset.pos.y + 0.4;
            pos.z = preset.pos.z * distScale;
        }
        return pos;
    }, [scene, preset, aspect]);
    const goalTarget = useMemo(() => {
        const target = preset.target.clone();
        if (scene === 0 && aspect < 1) {
            target.x = -0.35;
            target.y = preset.target.y + 0.15;
        }
        return target;
    }, [scene, preset, aspect]);

    useEffect(() => {
        animating.current = true;
        zoomFactorRef.current = 1;
    }, [scene, zoomFactorRef]);

    useEffect(() => {
        animating.current = true;
    }, [goalPos, goalTarget]);

    useEffect(() => {
        const onMove = (event: PointerEvent) => {
            if (event.pointerType === 'touch') return;
            pointer.current.x = (event.clientX / window.innerWidth) * 2 - 1;
            pointer.current.y = (event.clientY / window.innerHeight) * 2 - 1;
        };
        const onDown = () => {
            dragging.current = true;
        };
        const onUp = () => {
            dragging.current = false;
        };
        window.addEventListener('pointermove', onMove, { passive: true });
        window.addEventListener('pointerdown', onDown, { passive: true });
        window.addEventListener('pointerup', onUp, { passive: true });
        window.addEventListener('pointercancel', onUp, { passive: true });
        return () => {
            window.removeEventListener('pointermove', onMove);
            window.removeEventListener('pointerdown', onDown);
            window.removeEventListener('pointerup', onUp);
            window.removeEventListener('pointercancel', onUp);
        };
    }, []);

    useFrame(({ clock }, delta) => {
        if (!controls) return;

        const goalX = dragging.current ? 0 : pointer.current.x;
        const goalY = dragging.current ? 0 : pointer.current.y;
        const pEase = 1 - Math.exp(-delta * 2.2);
        smoothed.current.x += (goalX - smoothed.current.x) * pEase;
        smoothed.current.y += (goalY - smoothed.current.y) * pEase;

        if (animating.current) {
            if (sway.current.lengthSq() > 0) {
                camera.position.sub(sway.current);
                sway.current.set(0, 0, 0);
            }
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

        // Gentle look-at parallax that follows the pointer.
        const lookX = goalTarget.x + smoothed.current.x * 0.45;
        const lookY = goalTarget.y - smoothed.current.y * 0.22;
        const lookEase = 1 - Math.exp(-delta * 2.6);
        LOOK_TARGET.set(lookX, lookY, goalTarget.z);
        controls.target.lerp(LOOK_TARGET, lookEase);

        if (Math.abs(zoomFactorRef.current - 1) > 0.002) {
            const dir = camera.position.clone().sub(controls.target).normalize();
            const currentDist = camera.position.distanceTo(controls.target);
            const desired = THREE.MathUtils.clamp(currentDist * zoomFactorRef.current, preset.min, preset.max);
            const f = 1 - Math.exp(-delta * 9);
            const nextDist = THREE.MathUtils.lerp(currentDist, desired, f);
            camera.position.copy(controls.target).addScaledVector(dir, nextDist);
            zoomFactorRef.current = THREE.MathUtils.lerp(zoomFactorRef.current, 1, f);
        }
        controls.update();

        // Scene 0: replace a full orbit with a slow riverside drift so the
        // skyline composition stays photographic. Remove the previous offset
        // before adding the new one so OrbitControls never accumulates it.
        if (scene === 0) {
            camera.position.sub(sway.current);
            if (autoRotate && !dragging.current) {
                const t = clock.elapsedTime;
                sway.current.set(
                    Math.sin(t * 0.11) * 0.55,
                    Math.sin(t * 0.083) * 0.1,
                    Math.sin(t * 0.07) * 0.3
                );
            } else {
                sway.current.set(0, 0, 0);
            }
            camera.position.add(sway.current);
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
            <div
                aria-hidden="true"
                className="absolute inset-0 bg-[radial-gradient(ellipse_70%_55%_at_62%_42%,rgba(255,122,0,0.09),transparent_65%)]"
            />
            <div aria-hidden="true" className="absolute inset-0 bg-grid bg-grid-fade opacity-20" />
            <div
                aria-hidden="true"
                className={`absolute inset-0 transition-colors duration-1000 ${
                    scene === 0
                        ? 'bg-[radial-gradient(ellipse_60%_45%_at_60%_75%,rgba(255,122,0,0.10),transparent_70%)]'
                        : scene === 1
                          ? 'bg-[radial-gradient(ellipse_45%_45%_at_60%_45%,rgba(255,122,0,0.11),transparent_70%)]'
                          : 'bg-[radial-gradient(ellipse_50%_50%_at_60%_45%,rgba(59,130,246,0.10),transparent_72%)]'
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
                        <SceneEnvironment />
                        {scene === 0 && (
                            <CityScene
                                solutions={data.solutions}
                                activeSolution={selectedSolution}
                                onSelectSolution={(index) => setSelectedSolution(index)}
                                quality={quality}
                            />
                        )}
                        {scene === 1 && <CoreScene quality={quality} />}
                        {scene === 2 && <GridScene />}

                        <CameraRig scene={scene} zoomFactorRef={zoomFactorRef} autoRotate={autoRotate} />

                        <OrbitControls
                            makeDefault
                            enablePan={false}
                            enableZoom={isTouch}
                            enableDamping
                            dampingFactor={0.07}
                            rotateSpeed={0.5}
                            autoRotate={autoRotate && selectedSolution === null && scene !== 0}
                            autoRotateSpeed={preset.autoSpeed}
                            minDistance={preset.min}
                            maxDistance={preset.max}
                            minAzimuthAngle={preset.azimuthLimit !== null ? -preset.azimuthLimit : -Infinity}
                            maxAzimuthAngle={preset.azimuthLimit !== null ? preset.azimuthLimit : Infinity}
                            minPolarAngle={preset.minPolar}
                            maxPolarAngle={preset.maxPolar}
                        />

                        {quality === 'high' && (
                            <EffectComposer multisampling={0} enableNormalPass={false}>
                                <Bloom
                                    intensity={0.75}
                                    luminanceThreshold={0.72}
                                    luminanceSmoothing={0.2}
                                    mipmapBlur
                                />
                                <Vignette offset={0.22} darkness={0.72} />
                            </EffectComposer>
                        )}
                    </Suspense>
                </Canvas>
            </div>

            {/* Cinematic scrims + film grain */}
            <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-0 z-10 bg-[radial-gradient(ellipse_at_center,transparent_42%,rgba(0,0,0,0.6)_100%)]"
            />
            <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-x-0 bottom-0 z-10 h-64 bg-gradient-to-t from-[#050506] via-[#050506]/45 to-transparent"
            />
            <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-y-0 left-0 z-10 hidden w-[52%] bg-[linear-gradient(90deg,rgba(5,5,6,0.85)_0%,rgba(5,5,6,0.45)_40%,transparent_100%)] sm:block"
            />
            <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-x-0 top-0 z-10 h-28 bg-gradient-to-b from-[#050506]/85 to-transparent"
            />
            <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-0 z-[11] opacity-[0.05] mix-blend-overlay"
                style={{ backgroundImage: GRAIN_BACKGROUND }}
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
                    <div className="absolute top-20 right-4 sm:top-24 sm:right-8 z-20 flex items-center gap-1.5 opacity-75 transition-opacity hover:opacity-100">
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

                    {/* Bottom-left caption */}
                    <div
                        key={scene}
                        className="animate-fade-up pointer-events-auto absolute left-4 right-4 bottom-24 sm:left-10 sm:bottom-28 sm:right-auto sm:max-w-[30rem] z-20"
                    >
                        <p className="mb-3 flex items-center gap-2.5 text-[11px] font-medium text-white/60">
                            <span aria-hidden="true" className="h-px w-5 bg-primary" />
                            {sceneCopy.eyebrow}
                        </p>
                        <h1 className="mb-3 text-balance">
                            {sceneCopy.titleLine2 ? (
                                <>
                                    <span className="mb-1.5 block text-base font-medium tracking-[-0.01em] text-white/60 sm:text-lg">
                                        {sceneCopy.titleLine1}
                                    </span>
                                    <span className="block text-[2rem] font-semibold leading-[1.02] tracking-[-0.035em] text-white sm:text-[2.6rem] lg:text-[3.1rem]">
                                        {sceneCopy.titleLine2}
                                    </span>
                                </>
                            ) : (
                                <span className="block text-[2rem] font-semibold leading-[1.04] tracking-[-0.035em] text-white sm:text-[2.6rem] lg:text-[3.1rem]">
                                    {sceneCopy.titleLine1}
                                </span>
                            )}
                        </h1>
                        <p className="mb-5 hidden max-w-[26rem] text-sm leading-relaxed text-white/65 text-pretty sm:block">
                            {sceneCopy.description}
                        </p>
                        <div className="flex flex-wrap items-center gap-4">
                            <Link
                                href={data.primaryCta.href}
                                className="inline-flex items-center justify-center rounded-full bg-white px-5 py-2.5 text-xs font-semibold text-[#0d0d0e] transition-colors hover:bg-white/90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2 focus-visible:ring-offset-[#050506] sm:text-sm"
                            >
                                {data.primaryCta.label}
                            </Link>
                            <Link
                                href={data.secondaryCta.href}
                                className="inline-flex items-center px-1 py-2 text-xs font-medium text-white/75 underline decoration-white/20 underline-offset-[6px] transition-colors hover:text-white hover:decoration-primary sm:text-sm"
                            >
                                {data.secondaryCta.label}
                            </Link>
                        </div>
                    </div>

                    {/* Scene dock */}
                    <div className="absolute bottom-5 sm:bottom-6 left-1/2 -translate-x-1/2 z-20 flex flex-col items-center gap-2.5">
                        {showHint && (
                            <p className="hidden sm:block text-[11px] text-white/40 animate-fade-in">
                                {data.ui.hintDrag} · {data.ui.hintZoom} · {data.ui.hintSwitch} · {data.ui.hintHide}
                            </p>
                        )}
                        <div className="pointer-events-auto flex items-center gap-1 rounded-full border border-white/10 bg-black/40 p-1 backdrop-blur-xl">
                            {data.scenes.map((item, index) => (
                                <button
                                    key={item.label}
                                    type="button"
                                    onClick={() => switchScene(index)}
                                    className={`relative inline-flex items-center gap-2 whitespace-nowrap rounded-full px-3 py-1.5 text-[11px] font-medium transition-colors sm:px-4 sm:text-xs ${
                                        scene === index
                                            ? 'bg-white/10 text-white'
                                            : 'text-white/50 hover:text-white'
                                    }`}
                                >
                                    <kbd
                                        className={`rounded border px-1 py-0.5 font-mono text-[9px] leading-none ${
                                            scene === index
                                                ? 'border-primary/50 text-primary'
                                                : 'border-white/15 text-white/40'
                                        }`}
                                    >
                                        {index + 1}
                                    </kbd>
                                    {item.label}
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
                <aside className="animate-fade-up absolute right-4 sm:right-8 top-32 sm:top-36 z-30 w-[min(340px,calc(100vw-2rem))] max-h-[58vh] overflow-y-auto rounded-3xl border border-white/10 bg-[#0b0d12]/85 p-6 shadow-2xl backdrop-blur-2xl">
                    <div className="mb-5 flex items-center justify-between">
                        <span className="flex items-center gap-2 text-[11px] font-medium text-white/55">
                            <span aria-hidden="true" className="h-px w-4 bg-primary" />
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
                    <p className="mb-2 text-[11px] font-medium text-secondary">{activeSolutionData.benefit}</p>
                    <h3 className="mb-3 text-[1.35rem] font-semibold leading-tight tracking-[-0.02em] text-white">
                        {activeSolutionData.title}
                    </h3>
                    <p className="mb-6 text-sm leading-relaxed text-white/65">{activeSolutionData.desc}</p>
                    <Link
                        href={`/solutions/${activeSolutionData.id}`}
                        className="inline-flex w-full items-center justify-center rounded-full bg-white px-5 py-3 text-sm font-semibold text-[#0d0d0e] transition-colors hover:bg-white/90"
                    >
                        {data.ui.panelCta}
                    </Link>
                </aside>
            )}
        </div>
    );
}
