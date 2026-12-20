'use client';

import dynamic from 'next/dynamic';
import { useEffect, useMemo, useState } from 'react';
import { Link } from '@/i18n/routing';
import { MousePointer2 } from 'lucide-react';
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
            <div className="absolute left-4 right-4 bottom-24 sm:left-10 sm:bottom-28 z-10 max-w-[30rem]">
                <div className="animate-fade-up">
                    <p className="mb-3 flex items-center gap-2.5 text-[11px] font-medium text-white/60">
                        <span aria-hidden="true" className="h-px w-5 bg-primary" />
                        {scene.eyebrow}
                    </p>
                    <h1 className="mb-3 text-balance">
                        {scene.titleLine2 ? (
                            <>
                                <span className="mb-1.5 block text-base font-medium tracking-[-0.01em] text-white/60 sm:text-lg">
                                    {scene.titleLine1}
                                </span>
                                <span className="block text-[2rem] font-semibold leading-[1.02] tracking-[-0.035em] text-white sm:text-[2.6rem] lg:text-[3.1rem]">
                                    {scene.titleLine2}
                                </span>
                            </>
                        ) : (
                            <span className="block text-[2rem] font-semibold leading-[1.04] tracking-[-0.035em] text-white sm:text-[2.6rem] lg:text-[3.1rem]">
                                {scene.titleLine1}
                            </span>
                        )}
                    </h1>
                    <p className="mb-5 hidden max-w-[26rem] text-sm leading-relaxed text-white/65 text-pretty sm:block">
                        {scene.description}
                    </p>
                    <div className="flex flex-wrap items-center gap-4">
                        <Link
                            href={data.primaryCta.href}
                            className="inline-flex items-center justify-center rounded-full bg-white px-5 py-2.5 text-xs font-semibold text-[#0d0d0e] transition-colors hover:bg-white/90 sm:text-sm"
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
