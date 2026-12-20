'use client';

import dynamic from 'next/dynamic';
import { useEffect, useMemo, useState } from 'react';
import { Link } from '@/i18n/routing';
import { ArrowRight, MousePointer2 } from 'lucide-react';
import type { ExperienceData } from './types';

function supportsWebGL(): boolean {
    try {
        const canvas = document.createElement('canvas');
        return Boolean(
            canvas.getContext('webgl2') ||
                canvas.getContext('webgl') ||
                canvas.getContext('experimental-webgl')
        );
    } catch {
        return false;
    }
}

function StageFallback({ data }: { data: ExperienceData }) {
    const scene = data.scenes[0];
    return (
        <section className="relative h-svh min-h-[660px] w-full overflow-hidden bg-[#050506] text-white">
            <div aria-hidden="true" className="absolute inset-0 bg-grid bg-grid-fade opacity-40" />
            <div
                aria-hidden="true"
                className="absolute top-1/2 right-[-4%] sm:right-[6%] -translate-y-1/2 w-[380px] h-[380px] sm:w-[560px] sm:h-[560px] rounded-full bg-primary/20 blur-[140px] animate-pulse-glow"
            />
            <div
                aria-hidden="true"
                className="absolute top-1/2 right-[8%] sm:right-[16%] -translate-y-1/2 w-44 h-44 sm:w-72 sm:h-72 rounded-full bg-gradient-to-br from-primary via-amber-500 to-orange-700 opacity-70 blur-[2px] animate-float"
            />
            <div
                aria-hidden="true"
                className="absolute inset-0 bg-[radial-gradient(ellipse_at_center,transparent_40%,rgba(0,0,0,0.6)_100%)]"
            />
            <div className="absolute left-4 right-4 bottom-24 sm:left-10 sm:bottom-28 z-10 max-w-md">
                <div className="animate-fade-up">
                    <p className="text-[10px] font-semibold uppercase tracking-[0.32em] text-primary mb-2.5">
                        {scene.eyebrow}
                    </p>
                    <h1 className="text-[1.7rem] leading-[1.08] sm:text-4xl lg:text-[2.75rem] font-semibold tracking-[-0.03em] mb-2.5 text-balance">
                        <span className="text-shimmer">{scene.titleLine1}</span>
                        {scene.titleLine2 && (
                            <span className="block text-gradient-primary mt-0.5">{scene.titleLine2}</span>
                        )}
                    </h1>
                    <p className="text-xs sm:text-sm text-gray-300/85 leading-relaxed max-w-sm mb-4 text-pretty hidden sm:block">
                        {scene.description}
                    </p>
                    <div className="flex flex-wrap items-center gap-3">
                        <Link
                            href={data.primaryCta.href}
                            className="btn-glow inline-flex items-center justify-center gap-2 rounded-full bg-white px-5 py-2.5 text-xs sm:text-sm font-semibold text-[#0d0d0e] hover:bg-gray-100"
                        >
                            {data.primaryCta.label}
                            <ArrowRight size={15} />
                        </Link>
                        <Link
                            href={data.secondaryCta.href}
                            className="inline-flex items-center justify-center rounded-full glass-card-strong px-5 py-2.5 text-xs sm:text-sm font-semibold text-white hover:bg-white/10 transition-colors"
                        >
                            {data.secondaryCta.label}
                        </Link>
                    </div>
                    <p className="mt-4 inline-flex items-center gap-1.5 text-[10px] text-gray-500">
                        <MousePointer2 size={11} className="text-primary" />
                        {data.ui.posterHint}
                    </p>
                </div>
            </div>
        </section>
    );
}

/**
 * Lightweight client entry: keeps Three.js out of the initial bundle and
 * mounts the WebGL experience after first paint when the device supports it.
 */
export default function ImmersiveStage({ data }: { data: ExperienceData }) {
    const [enabled, setEnabled] = useState(false);

    const Experience = useMemo(
        () =>
            dynamic(() => import('./ImmersiveExperience'), {
                ssr: false,
                loading: () => <StageFallback data={data} />,
            }),
        [data]
    );

    useEffect(() => {
        const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
        const connection = (navigator as Navigator & { connection?: { saveData?: boolean } }).connection;
        if (reduced || connection?.saveData || !supportsWebGL()) return;

        const timer = window.setTimeout(() => setEnabled(true), 300);
        return () => window.clearTimeout(timer);
    }, []);

    if (!enabled) return <StageFallback data={data} />;
    return <Experience data={data} />;
}
