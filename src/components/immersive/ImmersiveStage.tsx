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
        <section className="relative min-h-svh w-full overflow-hidden bg-[#050506] text-white flex items-center pt-28 pb-16">
            <div aria-hidden="true" className="absolute inset-0 bg-grid bg-grid-fade opacity-50" />
            <div
                aria-hidden="true"
                className="absolute top-1/2 right-[8%] -translate-y-1/2 w-[420px] h-[420px] sm:w-[560px] sm:h-[560px] rounded-full bg-primary/20 blur-[140px] animate-pulse-glow"
            />
            <div
                aria-hidden="true"
                className="absolute top-1/2 right-[14%] -translate-y-1/2 w-48 h-48 sm:w-72 sm:h-72 rounded-full bg-gradient-to-br from-primary via-amber-500 to-orange-700 opacity-70 blur-[2px] animate-float"
            />
            <div className="container mx-auto px-4 relative z-10">
                <div className="max-w-xl">
                    <p className="text-[10px] sm:text-[11px] font-semibold uppercase tracking-[0.3em] text-primary mb-4">
                        {scene.eyebrow}
                    </p>
                    <h1 className="text-[2.1rem] leading-[1.05] sm:text-5xl lg:text-6xl font-semibold tracking-[-0.03em] mb-5 text-balance">
                        <span className="block text-shimmer">{scene.titleLine1}</span>
                        <span className="block text-gradient-primary mt-1.5">{scene.titleLine2}</span>
                    </h1>
                    <p className="text-sm sm:text-base text-gray-300/90 leading-relaxed max-w-lg mb-7 text-pretty">
                        {scene.description}
                    </p>
                    <div className="flex flex-wrap items-center gap-3 mb-6">
                        <Link
                            href={data.primaryCta.href}
                            className="btn-glow inline-flex items-center justify-center gap-2 rounded-full bg-white px-6 py-3 text-sm font-semibold text-[#0d0d0e] hover:bg-gray-100"
                        >
                            {data.primaryCta.label}
                            <ArrowRight size={16} />
                        </Link>
                        <Link
                            href={data.secondaryCta.href}
                            className="inline-flex items-center justify-center rounded-full glass-card-strong px-6 py-3 text-sm font-semibold text-white hover:bg-white/10 transition-colors"
                        >
                            {data.secondaryCta.label}
                        </Link>
                    </div>
                    <p className="inline-flex items-center gap-1.5 text-[11px] text-gray-400">
                        <MousePointer2 size={12} className="text-primary" />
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
