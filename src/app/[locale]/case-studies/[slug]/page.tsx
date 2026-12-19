import { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { getTranslations, setRequestLocale } from 'next-intl/server';
import CaseDetailClient from '@/components/ui/client/CaseDetailClient';
import EnterpriseJsonLd from '@/components/geo/EnterpriseJsonLd';
import { CASE_SLUGS, getCaseImage } from '@/lib/siteData';
import { buildPageMetadata } from '@/lib/seo';

function isCaseSlug(slug: string): boolean {
    return (CASE_SLUGS as readonly string[]).includes(slug);
}

export function generateStaticParams() {
    return CASE_SLUGS.map((slug) => ({ slug }));
}

export async function generateMetadata({
    params
}: {
    params: Promise<{ locale: string; slug: string }>;
}): Promise<Metadata> {
    const { locale, slug } = await params;
    if (!isCaseSlug(slug)) return { title: 'Not Found' };

    const t = await getTranslations({ locale, namespace: 'Cases' });
    const title = t(`items.${slug}.title`);
    const description = t(`items.${slug}.desc`);

    return buildPageMetadata({
        locale,
        path: `/case-studies/${slug}`,
        title,
        description,
        image: getCaseImage(slug),
    });
}

export default async function CaseDetail({ params }: { params: Promise<{ locale: string, slug: string }> }) {
    const { locale, slug } = await params;
    if (!isCaseSlug(slug)) {
        notFound();
    }
    setRequestLocale(locale);

    const t = await getTranslations({ locale, namespace: 'Cases' });
    const tCommon = await getTranslations({ locale, namespace: 'Common' });

    const caseData = {
        title: t(`items.${slug}.title`),
        client: t(`items.${slug}.client`),
        category: t(`items.${slug}.category`),
        challenge: t(`items.${slug}.challenge`),
        solution: t(`items.${slug}.solution`),
        results: t.raw(`items.${slug}.results`),
        features: t.raw(`items.${slug}.features`) as string[],
        image: getCaseImage(slug)
    };

    return (
        <>
            <EnterpriseJsonLd
                type="case-study"
                breadcrumbs={[
                    { name: 'Home', url: `/${locale}` },
                    { name: tCommon('cases'), url: `/${locale}/case-studies` },
                    { name: caseData.title, url: `/${locale}/case-studies/${slug}` },
                ]}
                caseStudy={{
                    title: caseData.title,
                    client: caseData.client,
                    industry: caseData.category,
                    challenge: caseData.challenge,
                    solution: caseData.solution,
                    url: `/${locale}/case-studies/${slug}`,
                    image: caseData.image,
                    results: caseData.results,
                }}
            />
            <CaseDetailClient
                caseData={caseData}
                locale={locale}
            />
        </>
    );
}
