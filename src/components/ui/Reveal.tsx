'use client';

import { useEffect, useRef, useState } from 'react';

type Direction = 'up' | 'left' | 'right' | 'none';

interface RevealProps {
    children: React.ReactNode;
    className?: string;
    delay?: number;
    direction?: Direction;
    as?: 'div' | 'article' | 'section' | 'li' | 'span';
}

/**
 * Lightweight scroll-reveal wrapper built on IntersectionObserver + CSS.
 * Replaces framer-motion for entrance animations with ~1KB of JS.
 */
export default function Reveal({
    children,
    className = '',
    delay = 0,
    direction = 'up',
    as: Tag = 'div',
}: RevealProps) {
    const ref = useRef<HTMLElement | null>(null);
    const [visible, setVisible] = useState(false);

    useEffect(() => {
        const el = ref.current;
        if (!el) return;

        const observer = new IntersectionObserver(
            (entries) => {
                if (entries[0].isIntersecting) {
                    setVisible(true);
                    observer.disconnect();
                }
            },
            { rootMargin: '-40px' }
        );

        observer.observe(el);
        return () => observer.disconnect();
    }, []);

    return (
        <Tag
            // eslint-disable-next-line @typescript-eslint/no-explicit-any
            ref={ref as any}
            className={`reveal ${className}`}
            data-dir={direction}
            data-visible={visible ? 'true' : 'false'}
            style={delay ? { transitionDelay: `${delay}ms` } : undefined}
        >
            {children}
        </Tag>
    );
}
