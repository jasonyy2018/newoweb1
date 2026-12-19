import type { Metadata } from 'next';
import Image from 'next/image';
import { getTranslations, setRequestLocale } from 'next-intl/server';
import { Link } from '@/i18n/routing';
import { Lightbulb, ShieldCheck, Target, Handshake, Users } from 'lucide-react';
import { AdBanner } from '@/components/ads';
import Reveal from '@/components/ui/Reveal';
import HeroBackdrop from '@/components/ui/HeroBackdrop';
import { buildPageMetadata } from '@/lib/seo';

const valueIcons: Record<string, typeof Lightbulb> = {
    innovation: Lightbulb,
    trust: ShieldCheck,
    impact: Target,
    partnership: Handshake,
};

export async function generateMetadata({
    params,
}: {
    params: Promise<{ locale: string }>;
}): Promise<Metadata> {
    const { locale } = await params;
    const t = await getTranslations({ locale, namespace: 'About' });
    return buildPageMetadata({
        locale,
        path: '/about',
        title: t('hero_title'),
        description: t('hero_subtitle'),
    });
}

export default async function AboutPage({
    params,
}: {
    params: Promise<{ locale: string }>;
}) {
    const { locale } = await params;
    setRequestLocale(locale);
    const t = await getTranslations({ locale, namespace: 'About' });

    const valueKeys = ['innovation', 'trust', 'impact', 'partnership'];
    const team = t.raw('team') as { name: string; role: string; bio: string }[];
    const milestones = t.raw('milestones') as { year: string; event: string }[];

    return (
        <div className="min-h-screen">
            {/* Hero Section */}
            <section className="bg-[#0d0d0e] pt-32 pb-24 relative overflow-hidden">
                <HeroBackdrop />
                <div className="container mx-auto px-4 relative z-10 text-center">
                    <div className="animate-fade-up max-w-3xl mx-auto">
                        <h1 className="text-4xl md:text-6xl font-bold text-white mb-6 leading-tight">
                            <span className="text-gradient-primary">{t('hero_title')}</span>
                        </h1>
                        <p className="text-xl text-gray-300 leading-relaxed">
                            {t('hero_subtitle')}
                        </p>
                    </div>
                </div>
            </section>

            {/* Company Story Section */}
            <section className="py-24 bg-white">
                <div className="container mx-auto px-4">
                    <div className="grid lg:grid-cols-2 gap-16 items-center">
                        <Reveal direction="left">
                            <span className="text-primary font-bold text-sm uppercase tracking-widest">
                                {t('story_label')}
                            </span>
                            <h2 className="text-3xl md:text-4xl font-bold text-dark mt-3 mb-8 leading-tight">
                                {t('story_title')}
                            </h2>
                            <div className="space-y-5 text-gray-600 text-lg leading-relaxed">
                                <p>{t('story_p1')}</p>
                                <p>{t('story_p2')}</p>
                                <p className="font-medium text-gray-800">{t('story_p3')}</p>
                            </div>
                        </Reveal>

                        <Reveal direction="right" className="relative">
                            <div className="relative rounded-3xl overflow-hidden shadow-2xl aspect-4/3">
                                <Image
                                    src="https://images.unsplash.com/photo-1522071820081-009f0129c71c?auto=format&fit=crop&w=800&q=80"
                                    alt="WSAI team collaboration"
                                    fill
                                    sizes="(min-width: 1024px) 50vw, 100vw"
                                    className="object-cover"
                                />
                            </div>
                            <div className="absolute -bottom-6 -left-6 bg-primary text-white p-6 rounded-2xl shadow-xl hidden md:flex flex-col items-center">
                                <div className="text-4xl font-bold">50+</div>
                                <div className="text-sm opacity-80 mt-1">AI Projects</div>
                            </div>
                            <div className="absolute -top-4 -right-4 bg-dark text-white p-5 rounded-2xl shadow-xl hidden md:flex flex-col items-center">
                                <div className="text-3xl font-bold">98%</div>
                                <div className="text-sm opacity-80 mt-1">Satisfaction</div>
                            </div>
                        </Reveal>
                    </div>
                </div>
            </section>

            {/* Core Values Section */}
            <section className="py-24 bg-light">
                <div className="container mx-auto px-4">
                    <div className="text-center max-w-2xl mx-auto mb-16">
                        <span className="text-primary font-bold text-sm uppercase tracking-widest">
                            {t('values_label')}
                        </span>
                        <h2 className="text-3xl md:text-4xl font-bold text-dark mt-3">
                            {t('values_title')}
                        </h2>
                    </div>

                    <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-8">
                        {valueKeys.map((key, i) => {
                            const Icon = valueIcons[key];
                            return (
                                <Reveal
                                    key={key}
                                    delay={i * 100}
                                    className="bg-white p-8 rounded-2xl shadow-lg hover:shadow-xl transition-all duration-300 group border border-gray-100"
                                >
                                    <div className="w-14 h-14 bg-primary/10 rounded-xl flex items-center justify-center text-primary group-hover:bg-primary group-hover:text-white transition-colors duration-300 mb-6">
                                        <Icon size={28} />
                                    </div>
                                    <h3 className="text-xl font-bold text-dark mb-3">
                                        {t(`values.${key}.title`)}
                                    </h3>
                                    <p className="text-gray-500 leading-relaxed">
                                        {t(`values.${key}.desc`)}
                                    </p>
                                </Reveal>
                            );
                        })}
                    </div>
                </div>
            </section>

            <AdBanner position="between-sections" />

            {/* Team Section */}
            <section className="py-24 bg-white">
                <div className="container mx-auto px-4">
                    <div className="text-center max-w-2xl mx-auto mb-16">
                        <span className="text-primary font-bold text-sm uppercase tracking-widest">
                            {t('team_label')}
                        </span>
                        <h2 className="text-3xl md:text-4xl font-bold text-dark mt-3 mb-4">
                            {t('team_title')}
                        </h2>
                        <p className="text-gray-500 text-lg">{t('team_desc')}</p>
                    </div>

                    <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-8">
                        {team.map((member, i) => (
                            <Reveal key={i} delay={i * 100} className="text-center group">
                                <div className="w-28 h-28 mx-auto bg-linear-to-br from-primary/20 to-secondary/20 rounded-full flex items-center justify-center mb-6 group-hover:from-primary/30 group-hover:to-secondary/30 transition-all duration-300">
                                    <Users size={40} className="text-primary" />
                                </div>
                                <h3 className="text-lg font-bold text-dark mb-1">{member.name}</h3>
                                <p className="text-primary font-semibold text-sm mb-3">{member.role}</p>
                                <p className="text-gray-500 text-sm leading-relaxed">{member.bio}</p>
                            </Reveal>
                        ))}
                    </div>
                </div>
            </section>

            {/* Milestones Timeline Section */}
            <section className="py-24 bg-dark relative overflow-hidden">
                <div className="absolute top-0 left-1/2 w-px h-full bg-white/10"></div>
                <div className="container mx-auto px-4 relative z-10">
                    <div className="text-center max-w-2xl mx-auto mb-16">
                        <span className="text-primary font-bold text-sm uppercase tracking-widest">
                            {t('milestones_label')}
                        </span>
                        <h2 className="text-3xl md:text-4xl font-bold text-white mt-3">
                            {t('milestones_title')}
                        </h2>
                    </div>

                    <div className="max-w-3xl mx-auto space-y-0">
                        {milestones.map((ms, i) => (
                            <Reveal
                                key={i}
                                delay={i * 80}
                                direction={i % 2 === 0 ? 'left' : 'right'}
                                className={`flex items-center gap-6 py-6 ${i % 2 === 0 ? 'flex-row' : 'flex-row-reverse'}`}
                            >
                                <div className={`flex-1 ${i % 2 === 0 ? 'text-right' : 'text-left'}`}>
                                    <div className="inline-block bg-white/5 backdrop-blur-sm border border-white/10 rounded-2xl p-6 hover:bg-white/10 transition-colors duration-300">
                                        <div className="text-primary font-bold text-lg mb-1">{ms.year}</div>
                                        <p className="text-gray-300 text-sm">{ms.event}</p>
                                    </div>
                                </div>
                                <div className="w-4 h-4 bg-primary rounded-full shrink-0 ring-4 ring-primary/20"></div>
                                <div className="flex-1"></div>
                            </Reveal>
                        ))}
                    </div>
                </div>
            </section>

            {/* CTA Section */}
            <section className="py-24 bg-light">
                <div className="container mx-auto px-4 text-center">
                    <Reveal>
                        <h2 className="text-4xl font-bold text-dark mb-6">{t('cta_title')}</h2>
                        <p className="text-xl text-gray-600 mb-10 max-w-2xl mx-auto">
                            {t('cta_desc')}
                        </p>
                        <Link
                            href="/contact"
                            className="bg-primary text-white px-12 py-4 rounded-full font-bold text-lg hover:shadow-xl hover:shadow-primary/20 transition-all inline-block"
                        >
                            {t('cta_button')}
                        </Link>
                    </Reveal>
                </div>
            </section>
        </div>
    );
}
