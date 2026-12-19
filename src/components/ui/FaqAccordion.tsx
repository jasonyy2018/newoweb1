'use client';

import { useState } from 'react';
import { ChevronDown } from 'lucide-react';

interface FaqItem {
    q: string;
    a: string;
}

export default function FaqAccordion({ items }: { items: FaqItem[] }) {
    const [openIndex, setOpenIndex] = useState<number | null>(0);

    return (
        <div className="max-w-3xl mx-auto space-y-3">
            {items.map((item, idx) => {
                const isOpen = openIndex === idx;
                return (
                    <div
                        key={idx}
                        className={`glass-card rounded-2xl overflow-hidden transition-all duration-300 ${
                            isOpen ? 'border-primary/40 shadow-[0_0_35px_-12px_rgba(255,122,0,0.5)]' : 'hover:border-white/20'
                        }`}
                    >
                        <button
                            type="button"
                            aria-expanded={isOpen}
                            onClick={() => setOpenIndex(isOpen ? null : idx)}
                            className="w-full px-6 py-5 text-left flex items-center justify-between gap-4 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-inset cursor-pointer"
                        >
                            <span className={`font-semibold text-base transition-colors ${isOpen ? 'text-white' : 'text-gray-200'}`}>
                                {item.q}
                            </span>
                            <ChevronDown
                                size={18}
                                className={`shrink-0 transition-transform duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] ${
                                    isOpen ? 'rotate-180 text-primary' : 'text-gray-400'
                                }`}
                            />
                        </button>
                        {isOpen && (
                            <div className="px-6 pb-5 pt-4 text-sm text-gray-400 leading-relaxed border-t border-white/10 text-pretty">
                                {item.a}
                            </div>
                        )}
                    </div>
                );
            })}
        </div>
    );
}
