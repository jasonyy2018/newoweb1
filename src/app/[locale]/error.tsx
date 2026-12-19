'use client';

import { useEffect } from 'react';
import { useTranslations } from 'next-intl';
import { AlertTriangle, RotateCw } from 'lucide-react';

export default function LocaleError({
    error,
    reset,
}: {
    error: Error & { digest?: string };
    reset: () => void;
}) {
    const t = useTranslations('Common');

    useEffect(() => {
        console.error('Page error:', error);
    }, [error]);

    return (
        <section className="min-h-[70vh] bg-[#181818] text-white flex items-center justify-center px-4 pt-28 pb-20">
            <div className="max-w-lg w-full bg-[#1F1F1F] border border-white/10 rounded-2xl p-8 sm:p-10 text-center">
                <div className="w-12 h-12 rounded-xl bg-red-500/10 border border-red-500/25 text-red-400 flex items-center justify-center mx-auto mb-5">
                    <AlertTriangle size={22} />
                </div>
                <h1 className="text-2xl sm:text-3xl font-semibold tracking-tight mb-3">
                    {t('error_title')}
                </h1>
                <p className="text-sm text-gray-300 leading-relaxed mb-8">
                    {t('error_description')}
                </p>
                <button
                    type="button"
                    onClick={reset}
                    className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-primary hover:bg-primary/90 text-white text-sm font-semibold transition-colors"
                >
                    <RotateCw size={16} />
                    <span>{t('error_retry')}</span>
                </button>
            </div>
        </section>
    );
}
