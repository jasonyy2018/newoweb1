import '@/app/globals.css';
import { Geist, Geist_Mono } from 'next/font/google';
import { NextIntlClientProvider, hasLocale } from 'next-intl';
import { getMessages, getTranslations, setRequestLocale } from 'next-intl/server';
import { notFound } from 'next/navigation';
import { routing } from '@/i18n/routing';
import Header from '@/components/layout/Header';
import Footer from '@/components/layout/Footer';
import AiChatWidget from '@/components/chat/AiChatWidget';
import ConditionalLayout from '@/components/layout/ConditionalLayout';
import ConsentAnalytics from '@/components/analytics/ConsentAnalytics';
import { SITE_NAME, SITE_URL, buildAlternates, localizedPath } from '@/lib/seo';
import type { Metadata, Viewport } from 'next';

const geist = Geist({ subsets: ['latin'], variable: '--font-geist' });
const geistMono = Geist_Mono({ subsets: ['latin'], variable: '--font-geist-mono' });

// Only these namespaces are needed by client components; server components
// read messages directly via getTranslations so we avoid shipping everything.
const CLIENT_NAMESPACES = ['Common', 'Contact', 'Chat'] as const;

export const viewport: Viewport = {
    themeColor: '#FF7A00',
    width: 'device-width',
    initialScale: 1,
};

export function generateStaticParams() {
    return routing.locales.map((locale) => ({ locale }));
}

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }): Promise<Metadata> {
    const { locale } = await params;
    const isEn = locale === 'en';
    const isJa = locale === 'ja';

    const title = isEn
        ? 'WSAI - Artificial Intelligence Powered Digital Transformation'
        : isJa
            ? 'WSAI - AIによるデジタルトランスフォーメーション'
            : 'WSAI - 人工智能驱动的数字化转型专家';

    const description = isEn
        ? 'WSAI provides professional AI solutions, IoT system integration, and customized software development to help enterprises achieve digital transformation.'
        : isJa
            ? 'WSAIは、企業のデジタルトランスフォーメーションを支援するために、プロフェッショナルなAIソリューション、IoTシステム統合、カスタマイズされたソフトウェア開発を提供します。'
            : 'WSAI提供专业的人工智能解决方案、IoT系统集成及定制化软件开发，助力企业实现智慧数字化转型。';

    return {
        metadataBase: new URL(SITE_URL),
        title: {
            default: title,
            template: `%s | ${SITE_NAME}`,
        },
        description,
        keywords: ['AI solutions', 'Digital Transformation', 'IoT', 'Software Development', 'Artificial Intelligence', '人工智能', '数字化转型', '物联网'],
        alternates: buildAlternates(locale),
        openGraph: {
            title,
            description,
            url: localizedPath(locale),
            siteName: SITE_NAME,
            images: [{ url: '/logo.png', width: 800, height: 600 }],
            locale,
            type: 'website',
        },
        twitter: {
            card: 'summary_large_image',
            title,
            description,
            images: ['/logo.png'],
        },
    };
}

export default async function LocaleLayout({
    children,
    params
}: {
    children: React.ReactNode;
    params: Promise<{ locale: string }>;
}) {
    const { locale } = await params;

    if (!hasLocale(routing.locales, locale)) {
        notFound();
    }

    setRequestLocale(locale);

    const allMessages = await getMessages();
    const clientMessages = Object.fromEntries(
        CLIENT_NAMESPACES
            .map((ns) => [ns, (allMessages as Record<string, unknown>)[ns]] as const)
            .filter(([, value]) => Boolean(value))
    );

    const tConsent = await getTranslations({ locale, namespace: 'Consent' });
    const adsEnabled = process.env.NEXT_PUBLIC_ENABLE_ADS === 'true';
    const matomoEnabled = process.env.NODE_ENV === 'production';

    const jsonLd = {
        '@context': 'https://schema.org',
        '@graph': [
            {
                '@type': 'Organization',
                '@id': `${SITE_URL}/#organization`,
                name: SITE_NAME,
                url: SITE_URL,
                logo: `${SITE_URL}/logo.png`,
                description: 'Artificial Intelligence Powered Digital Transformation Expert',
                address: {
                    '@type': 'PostalAddress',
                    streetAddress: '1F, Building 10, Lane 4718, Gonghexin Road',
                    addressLocality: "Jing'an District, Shanghai",
                    addressCountry: 'CN',
                },
                contactPoint: {
                    '@type': 'ContactPoint',
                    telephone: '+86-18964673689',
                    email: 'jyu@wisdomitc.com',
                    contactType: 'customer service',
                    availableLanguage: ['zh', 'en', 'ja'],
                },
            },
            {
                '@type': 'WebSite',
                '@id': `${SITE_URL}/#website`,
                name: SITE_NAME,
                url: SITE_URL,
                inLanguage: locale,
                publisher: { '@id': `${SITE_URL}/#organization` },
            },
        ],
    };

    return (
        <html
            lang={locale}
            className={`${geist.variable} ${geistMono.variable} scroll-smooth`}
            suppressHydrationWarning
        >
            <body className="font-sans antialiased text-dark bg-light" suppressHydrationWarning>
                <script
                    type="application/ld+json"
                    dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
                />
                <NextIntlClientProvider messages={clientMessages}>
                    <ConditionalLayout excludePaths={['/admin']}>
                        <Header />
                    </ConditionalLayout>

                    <main id="main-content">{children}</main>

                    <ConditionalLayout excludePaths={['/admin']} excludeHome>
                        <AiChatWidget />
                        <Footer />
                    </ConditionalLayout>

                    <ConditionalLayout excludePaths={['/admin']}>
                        <ConsentAnalytics
                            adsEnabled={adsEnabled}
                            matomoEnabled={matomoEnabled}
                            messages={{
                                text: tConsent('text'),
                                accept: tConsent('accept'),
                                decline: tConsent('decline'),
                                privacy: tConsent('privacy'),
                                privacyHref: localizedPath(locale, '/privacy'),
                            }}
                        />
                    </ConditionalLayout>
                </NextIntlClientProvider>
            </body>
        </html>
    );
}
