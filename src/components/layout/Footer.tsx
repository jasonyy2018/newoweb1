import { getTranslations } from 'next-intl/server';
import { Link } from '@/i18n/routing';
import Image from 'next/image';
import { MapPin, Phone, Mail } from 'lucide-react';
import CookieSettingsButton from '@/components/analytics/CookieSettingsButton';

export default async function Footer() {
    const tCommon = await getTranslations('Common');
    const tContact = await getTranslations('Contact');
    const tSolutions = await getTranslations('Solutions');
    const tConsent = await getTranslations('Consent');

    return (
        <footer className="relative bg-[#0d0d0e] text-white border-t border-white/10 py-16 overflow-hidden">
            <div aria-hidden="true" className="absolute top-0 inset-x-0 h-px divider-glow" />
            <div
                aria-hidden="true"
                className="absolute bottom-[-60%] left-1/2 -translate-x-1/2 w-[700px] h-[420px] rounded-full bg-primary/10 blur-[130px] pointer-events-none"
            />
            <div className="container mx-auto px-4 relative z-10">
                <div className="grid md:grid-cols-4 gap-12">
                    <div className="col-span-1 md:col-span-2">
                        <Link href="/" className="inline-flex items-center gap-2.5 mb-5">
                            <div className="relative w-10 h-10 overflow-hidden rounded-lg border border-white/15 bg-white/5">
                                <Image
                                    src="/logo.png"
                                    alt="WSAI Logo"
                                    width={40}
                                    height={40}
                                    className="object-cover w-full h-full"
                                />
                            </div>
                            <span className="text-white font-semibold text-xl tracking-tight">WSAI</span>
                        </Link>
                        <p className="text-gray-400 text-sm leading-relaxed max-w-sm">
                            {tCommon('title')}
                        </p>
                    </div>

                    <div>
                        <h4 className="text-sm font-semibold uppercase tracking-wider text-gray-300 mb-5">
                            {tCommon('solutions')}
                        </h4>
                        <ul className="space-y-3 text-sm">
                            <li>
                                <Link href="/solutions/data-analytics" className="text-gray-400 hover:text-white transition-colors">
                                    {tSolutions('items.data-analytics.title')}
                                </Link>
                            </li>
                            <li>
                                <Link href="/solutions/nlp" className="text-gray-400 hover:text-white transition-colors">
                                    {tSolutions('items.nlp.title')}
                                </Link>
                            </li>
                            <li>
                                <Link href="/solutions/computer-vision" className="text-gray-400 hover:text-white transition-colors">
                                    {tSolutions('items.computer-vision.title')}
                                </Link>
                            </li>
                            <li>
                                <Link href="/solutions/predictive-analytics" className="text-gray-400 hover:text-white transition-colors">
                                    {tSolutions('items.predictive-analytics.title')}
                                </Link>
                            </li>
                        </ul>
                    </div>

                    <div>
                        <h4 className="text-sm font-semibold uppercase tracking-wider text-gray-300 mb-5">
                            {tCommon('contact')}
                        </h4>
                        <ul className="space-y-3.5 text-sm text-gray-400">
                            <li className="flex items-start gap-2.5">
                                <MapPin size={16} className="text-primary shrink-0 mt-0.5" />
                                <span>{tContact('address')}</span>
                            </li>
                            <li className="flex items-center gap-2.5">
                                <Phone size={16} className="text-primary shrink-0" />
                                <a href="tel:+8618964673689" className="hover:text-white transition-colors font-mono">
                                    +86 18964673689
                                </a>
                            </li>
                            <li className="flex items-center gap-2.5">
                                <Mail size={16} className="text-primary shrink-0" />
                                <a href="mailto:jyu@wisdomitc.com" className="hover:text-white transition-colors">
                                    jyu@wisdomitc.com
                                </a>
                            </li>
                        </ul>
                    </div>
                </div>

                <div className="border-t border-white/10 mt-12 pt-8 flex flex-col md:flex-row justify-between items-center gap-4 text-gray-400 text-xs">
                    <div className="flex flex-col md:flex-row items-center gap-2 md:gap-4">
                        <p>© {new Date().getFullYear()} WSAI. {tCommon('allRightsReserved')}</p>
                        <a
                            href="https://beian.miit.gov.cn/"
                            target="_blank"
                            rel="noopener noreferrer"
                            className="hover:text-white transition-colors"
                        >
                            沪ICP备19026127号-1
                        </a>
                    </div>
                    <div className="flex flex-wrap justify-center gap-5">
                        <Link href="/about" className="hover:text-white transition-colors">{tCommon('about')}</Link>
                        <Link href="/contact" className="hover:text-white transition-colors">{tCommon('contact')}</Link>
                        <Link href="/pricing" className="hover:text-white transition-colors">{tCommon('pricing')}</Link>
                        <Link href="/privacy" className="hover:text-white transition-colors">{tCommon('privacy')}</Link>
                        <Link href="/terms" className="hover:text-white transition-colors">{tCommon('terms')}</Link>
                        <Link href="/refund" className="hover:text-white transition-colors">{tCommon('refund')}</Link>
                        <CookieSettingsButton label={tConsent('manage')} />
                    </div>
                </div>
            </div>
        </footer>
    );
}
