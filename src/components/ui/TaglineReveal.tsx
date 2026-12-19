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
        <section className="relative py-24 lg:py-32 bg-[#111112] border-y border-white/10 overflow-hidden">
            <div
                aria-hidden="true"
                className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[700px] h-[300px] rounded-full bg-primary/10 blur-[120px] pointer-events-none"
            />
            <div className="container mx-auto px-4 relative z-10">
                <div ref={containerRef} className="max-w-3xl mx-auto text-center">
                    <p className="text-3xl sm:text-4xl lg:text-5xl font-semibold tracking-tight leading-snug text-balance">
                        {tokens.map((token, idx) => (
                            <span
                                key={idx}
                                className={`transition-all duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] ${
                                    idx < revealedCount
                                        ? 'opacity-100 text-gradient-primary'
                                        : 'opacity-20 text-white'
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
