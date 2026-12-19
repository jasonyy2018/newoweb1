'use client';

import dynamic from 'next/dynamic';
import { useEffect, useState } from 'react';

const HomeBackdrop = dynamic(() => import('./HomeBackdrop'), {
    ssr: false,
    loading: () => <BackdropFallback />,
});

function BackdropFallback() {
    return (
        <div className="absolute inset-0">
            <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[460px] h-[460px] sm:w-[620px] sm:h-[620px] rounded-full bg-primary/20 blur-[140px] animate-pulse-glow" />
            <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-56 h-56 sm:w-72 sm:h-72 rounded-full bg-gradient-to-br from-primary via-amber-500 to-orange-700 opacity-70 blur-[2px]" />
            <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-72 h-72 sm:w-96 sm:h-96 rounded-full border border-primary/25" />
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

/**
 * Fixed full-viewport cinematic 3D backdrop for the home page.
 * Loaded after first paint; falls back to CSS visuals for reduced-motion / no-WebGL clients.
 */
export default function HomeBackdropLoader() {
    const [enabled, setEnabled] = useState(false);

    useEffect(() => {
        const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
        if (reducedMotion || !supportsWebGL()) return;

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
        <div aria-hidden="true" className="fixed inset-0 z-0 pointer-events-none overflow-hidden bg-[#050506]">
            {/* Deep-space ambient layers */}
            <div className="absolute inset-0 bg-[radial-gradient(ellipse_80%_60%_at_50%_-10%,rgba(255,122,0,0.16),transparent_60%)]" />
            <div className="absolute inset-0 bg-grid opacity-[0.18]" />
            <div className="absolute inset-0 [mask-image:radial-gradient(ellipse_75%_65%_at_50%_45%,black_25%,transparent_80%)]">
                {enabled ? <HomeBackdrop /> : <BackdropFallback />}
            </div>
            {/* Cinematic vignette */}
            <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_center,transparent_35%,rgba(0,0,0,0.55)_100%)]" />
            <div className="absolute inset-x-0 top-0 h-40 bg-gradient-to-b from-[#050506] to-transparent" />
            <div className="absolute inset-x-0 bottom-0 h-40 bg-gradient-to-t from-[#050506] to-transparent" />
        </div>
    );
}
