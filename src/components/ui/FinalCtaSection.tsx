import { useTranslations } from 'next-intl';
import { Link } from '@/i18n/routing';
import { ArrowRight, ShieldCheck } from 'lucide-react';

export default function FinalCtaSection() {
    const t = useTranslations('HomeEnhancements');

    return (
        <section className="relative min-h-svh flex items-center overflow-hidden">
            <div
                aria-hidden="true"
                className="absolute inset-0 pointer-events-none bg-[radial-gradient(ellipse_55%_45%_at_50%_50%,rgba(5,5,6,0.72)_15%,transparent_78%)]"
            />
            <div
                aria-hidden="true"
                className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[680px] h-[680px] max-w-[95vw] max-h-[95vw] rounded-full border border-primary/15 pointer-events-none"
            />
            <div
                aria-hidden="true"
                className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[900px] h-[900px] max-w-[130vw] max-h-[130vw] rounded-full border border-white/[0.06] pointer-events-none"
            />
            <div className="container mx-auto px-4 relative z-10">
                <div className="max-w-4xl mx-auto text-center">
                    <h2 className="text-4xl sm:text-6xl lg:text-7xl font-semibold tracking-[-0.03em] mb-6 text-balance">
                        <span className="text-gradient-primary">{t('cta_title')}</span>
                    </h2>
                    <p className="text-base sm:text-lg text-gray-300 leading-relaxed max-w-2xl mx-auto mb-10 text-pretty">
                        {t('cta_subtitle')}
                    </p>
                    <Link
                        href="/contact"
                        className="btn-glow inline-flex items-center justify-center gap-2 bg-white text-[#0d0d0e] hover:bg-gray-100 px-9 py-4 rounded-full font-semibold text-base focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
                    >
                        <span>{t('cta_button')}</span>
                        <ArrowRight size={18} />
                    </Link>
                    <div className="mt-7 inline-flex items-center justify-center gap-2 text-xs text-gray-400">
                        <ShieldCheck size={14} className="text-emerald-400 shrink-0" />
                        <span>{t('cta_note')}</span>
                    </div>
                </div>
            </div>
        </section>
    );
}
