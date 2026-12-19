import type { Metadata } from 'next';
import { getTranslations, setRequestLocale } from 'next-intl/server';
import ContactSection from '@/components/ui/ContactSection';
import PageHeader from '@/components/layout/PageHeader';
import { buildPageMetadata } from '@/lib/seo';

export async function generateMetadata({
    params,
}: {
    params: Promise<{ locale: string }>;
}): Promise<Metadata> {
    const { locale } = await params;
    const t = await getTranslations({ locale, namespace: 'Contact' });
    return buildPageMetadata({
        locale,
        path: '/contact',
        title: t('title'),
        description: t('subtitle'),
    });
}

export default async function ContactPage({
    params,
}: {
    params: Promise<{ locale: string }>;
}) {
    const { locale } = await params;
    setRequestLocale(locale);
    const t = await getTranslations({ locale, namespace: 'Contact' });

    return (
        <div>
            <PageHeader
                title={t('title')}
                description={t('subtitle')}
            />
            <ContactSection />

            <section className="py-12 bg-light">
                <div className="container mx-auto px-4">
                    <div className="max-w-4xl mx-auto grid md:grid-cols-3 gap-8">
                        <div className="text-center p-6 bg-white rounded-2xl border border-gray-200/80 shadow-xs">
                            <h3 className="font-semibold text-[#181818] mb-2">{t('support_title')}</h3>
                            <p className="text-sm text-gray-500">support@wisdomitc.com</p>
                        </div>
                        <div className="text-center p-6 bg-white rounded-2xl border border-gray-200/80 shadow-xs">
                            <h3 className="font-semibold text-[#181818] mb-2">{t('sales_title')}</h3>
                            <p className="text-sm text-gray-500">sales@wisdomitc.com</p>
                        </div>
                        <div className="text-center p-6 bg-white rounded-2xl border border-gray-200/80 shadow-xs">
                            <h3 className="font-semibold text-[#181818] mb-2">{t('general_title')}</h3>
                            <p className="text-sm text-gray-500">info@wisdomitc.com</p>
                        </div>
                    </div>
                </div>
            </section>
        </div>
    );
}
