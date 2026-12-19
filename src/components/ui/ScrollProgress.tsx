'use client';

import { useEffect, useRef } from 'react';

export default function ScrollProgress() {
    const barRef = useRef<HTMLDivElement>(null);

    useEffect(() => {
        let raf = 0;
        const update = () => {
            raf = 0;
            const max = Math.max(1, document.documentElement.scrollHeight - window.innerHeight);
            const progress = Math.min(1, Math.max(0, window.scrollY / max));
            if (barRef.current) {
                barRef.current.style.transform = `scaleX(${progress})`;
            }
        };
        const onScroll = () => {
            if (!raf) raf = window.requestAnimationFrame(update);
        };
        update();
        window.addEventListener('scroll', onScroll, { passive: true });
        window.addEventListener('resize', onScroll);
        return () => {
            window.removeEventListener('scroll', onScroll);
            window.removeEventListener('resize', onScroll);
            if (raf) window.cancelAnimationFrame(raf);
        };
    }, []);

    return (
        <div aria-hidden="true" className="fixed top-0 inset-x-0 z-[60] h-[2px] bg-white/5 pointer-events-none">
            <div
                ref={barRef}
                className="h-full origin-left bg-gradient-to-r from-primary via-amber-400 to-primary/60"
                style={{ transform: 'scaleX(0)' }}
            />
        </div>
    );
}
