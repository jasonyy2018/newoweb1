'use client';

import { useEffect, useRef, useState } from 'react';

export default function TaglineReveal({ text }: { text: string }) {
    const containerRef = useRef<HTMLDivElement>(null);
    const [revealedCount, setRevealedCount] = useState(0);

    // Split by whitespace for Latin/spaced text, or into short segments for CJK
    const tokens =
        text.split(' ').length >= 6
            ? text.split(' ').map((w, i, arr) => (i < arr.length - 1 ? `${w} ` : w))
            : text.match(/.{1,3}/g) || [text];

    useEffect(() => {
        const el = containerRef.current;
        if (!el) return;

        let timer: ReturnType<typeof setInterval> | null = null;
        const observer = new IntersectionObserver(
            (entries) => {
                if (entries[0].isIntersecting) {
                    observer.disconnect();
                    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
                        setRevealedCount(tokens.length);
                        return;
                    }
                    let current = 0;
                    timer = setInterval(() => {
                        current += 1;
                        setRevealedCount(current);
                        if (current >= tokens.length && timer) {
                            clearInterval(timer);
                        }
                    }, 45);
                }
            },
            { threshold: 0.35 }
        );

        observer.observe(el);
        return () => {
            observer.disconnect();
            if (timer) clearInterval(timer);
        };
    }, [tokens.length]);

    return (
        <section className="relative min-h-svh flex items-center py-24 overflow-hidden">
            <div
                aria-hidden="true"
                className="absolute inset-0 pointer-events-none bg-[radial-gradient(ellipse_60%_45%_at_50%_50%,rgba(5,5,6,0.72)_20%,transparent_78%)]"
            />
            <div className="container mx-auto px-4 relative z-10">
                <div ref={containerRef} className="max-w-4xl mx-auto text-center">
                    <p className="text-3xl sm:text-5xl lg:text-6xl font-semibold tracking-[-0.02em] leading-[1.18] text-balance">
                        {tokens.map((token, idx) => (
                            <span
                                key={idx}
                                className={`transition-all duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] ${
                                    idx < revealedCount
                                        ? 'opacity-100 text-gradient-primary'
                                        : 'opacity-15 text-white'
                                }`}
                            >
                                {token}
                            </span>
                        ))}
                    </p>
                </div>
            </div>
        </section>
    );
}
