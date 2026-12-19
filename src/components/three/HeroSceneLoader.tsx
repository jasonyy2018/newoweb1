'use client';

import dynamic from 'next/dynamic';
import { useEffect, useState } from 'react';

const HeroScene = dynamic(() => import('./HeroScene'), {
    ssr: false,
    loading: () => <OrbFallback />,
});

function OrbFallback() {
    return (
        <div className="absolute inset-0 flex items-center justify-center">
            <div className="relative w-64 h-64 sm:w-80 sm:h-80">
                <div className="absolute inset-0 rounded-full bg-primary/25 blur-3xl animate-pulse-glow" />
                <div className="absolute inset-6 rounded-full bg-gradient-to-br from-primary via-amber-500 to-orange-700 opacity-80 blur-[2px]" />
                <div className="absolute inset-0 rounded-full border border-primary/30" />
            </div>
        </div>
    );
}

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

export default function HeroSceneLoader() {
    const [enabled, setEnabled] = useState(false);

    useEffect(() => {
        const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
        if (reducedMotion || !supportsWebGL()) return;

        // Defer WebGL initialisation until after first paint so it never blocks LCP.
        const idle = window.requestIdleCallback
            ? window.requestIdleCallback(() => setEnabled(true), { timeout: 1200 })
            : window.setTimeout(() => setEnabled(true), 200);

        return () => {
            if (window.cancelIdleCallback && typeof idle === 'number') {
                window.cancelIdleCallback(idle);
            } else {
                window.clearTimeout(idle as number);
            }
        };
    }, []);

    return (
        <div
            aria-hidden="true"
            className="absolute inset-y-0 right-0 w-full lg:w-[58%] pointer-events-none opacity-45 lg:opacity-100 [mask-image:radial-gradient(ellipse_75%_70%_at_60%_45%,black_30%,transparent_80%)]"
        >
            {enabled ? <HeroScene /> : <OrbFallback />}
        </div>
    );
}
