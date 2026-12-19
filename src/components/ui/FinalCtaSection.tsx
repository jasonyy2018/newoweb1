import { useTranslations } from 'next-intl';
import { Link } from '@/i18n/routing';
import { ArrowRight, ShieldCheck } from 'lucide-react';

export default function FinalCtaSection() {
    const t = useTranslations('HomeEnhancements');

    return (
        <section className="relative py-24 bg-[#0d0d0e] text-white border-t border-white/10 overflow-hidden">
            <div aria-hidden="true" className="absolute inset-0 bg-grid bg-grid-fade opacity-50 pointer-events-none" />
            <div
                aria-hidden="true"
                className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[640px] h-[360px] rounded-full bg-primary/15 blur-[120px] pointer-events-none animate-pulse-glow"
            />
            <div className="container mx-auto px-4 relative z-10">
                <div className="max-w-3xl mx-auto glass-card-strong rounded-3xl p-8 sm:p-12 text-center relative overflow-hidden">
                    <div aria-hidden="true" className="absolute top-0 inset-x-0 h-px divider-glow" />
                    <h2 className="text-3xl sm:text-4xl font-semibold tracking-tight mb-4 text-balance">
                        <span className="text-gradient-primary">{t('cta_title')}</span>
                    </h2>
                    <p className="text-base text-gray-300 leading-relaxed max-w-xl mx-auto mb-8 text-pretty">
                        {t('cta_subtitle')}
                    </p>
                    <Link
                        href="/contact"
                        className="btn-glow inline-flex items-center justify-center gap-2 bg-gradient-to-r from-primary via-orange-500 to-amber-500 hover:brightness-110 text-white px-7 py-3.5 rounded-xl font-semibold text-base focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white"
                    >
                        <span>{t('cta_button')}</span>
                        <ArrowRight size={18} />
                    </Link>
                    <div className="mt-6 inline-flex items-center justify-center gap-2 text-xs text-gray-400">
                        <ShieldCheck size={14} className="text-emerald-400 shrink-0" />
                        <span>{t('cta_note')}</span>
                    </div>
                </div>
            </div>
        </section>
    );
}
