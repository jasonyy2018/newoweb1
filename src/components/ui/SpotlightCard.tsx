'use client';

import { useRef } from 'react';

export default function SpotlightCard({
    children,
    className = '',
}: {
    children: React.ReactNode;
    className?: string;
}) {
    const ref = useRef<HTMLDivElement>(null);

    const handleMouseMove = (event: React.MouseEvent<HTMLDivElement>) => {
        const el = ref.current;
        if (!el) return;
        const rect = el.getBoundingClientRect();
        el.style.setProperty('--mx', `${event.clientX - rect.left}px`);
        el.style.setProperty('--my', `${event.clientY - rect.top}px`);
    };

    return (
        <div ref={ref} onMouseMove={handleMouseMove} className={`spotlight-card ${className}`}>
            {children}
        </div>
    );
}
