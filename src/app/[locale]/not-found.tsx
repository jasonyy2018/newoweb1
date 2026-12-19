import { getTranslations } from 'next-intl/server';
import { Link } from '@/i18n/routing';
import { ArrowLeft, Compass } from 'lucide-react';

export default async function LocaleNotFound() {
    const t = await getTranslations('NotFound');

    return (
        <section className="min-h-[80vh] bg-[#181818] text-white flex items-center justify-center px-4 pt-28 pb-20">
            <div className="max-w-lg w-full bg-[#1F1F1F] border border-white/10 rounded-2xl p-8 sm:p-10 text-center">
                <div className="w-12 h-12 rounded-xl bg-primary/10 border border-primary/25 text-primary flex items-center justify-center mx-auto mb-5">
                    <Compass size={22} />
                </div>
                <p className="font-mono text-xs font-semibold uppercase tracking-widest text-primary mb-2">
                    {t('eyebrow')}
                </p>
                <h1 className="text-2xl sm:text-3xl font-semibold tracking-tight mb-3">
                    {t('title')}
                </h1>
                <p className="text-sm text-gray-300 leading-relaxed mb-8">
                    {t('description')}
                </p>
                <div className="flex flex-wrap justify-center gap-3">
                    <Link
                        href="/"
                        className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-xl bg-primary hover:bg-primary/90 text-white text-sm font-semibold transition-colors"
                    >
                        <ArrowLeft size={16} />
                        <span>{t('backHome')}</span>
                    </Link>
                    <Link
                        href="/solutions"
                        className="px-5 py-2.5 rounded-xl bg-[#272727] hover:bg-[#313131] border border-white/15 text-white text-sm font-semibold transition-colors"
                    >
                        {t('browseSolutions')}
                    </Link>
                </div>
            </div>
        </section>
    );
}
