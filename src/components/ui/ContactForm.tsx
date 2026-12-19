'use client';

import { useState } from 'react';
import Script from 'next/script';
import { useTranslations } from 'next-intl';
import { submitConsultation } from '@/app/actions/consultation';
import { Link } from '@/i18n/routing';
import { CheckCircle, AlertCircle, Loader2 } from 'lucide-react';

interface ServiceOption {
    value: string;
    label: string;
}

const ERROR_MESSAGE_KEYS: Record<string, string> = {
    rate_limit: 'error_rate_limit',
    privacy: 'error_privacy',
    captcha: 'error_captcha',
};

export default function ContactForm() {
    const t = useTranslations('Contact');
    const serviceOptions = t.raw('service_options') as ServiceOption[];
    const turnstileSiteKey = process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY;
    const [status, setStatus] = useState<'idle' | 'loading' | 'success' | 'error'>('idle');
    const [errorKey, setErrorKey] = useState('error_submit');

    async function handleSubmit(formData: FormData) {
        setStatus('loading');
        const result = await submitConsultation(formData);
        if (result.success) {
            setStatus('success');
            (document.getElementById('contact-form') as HTMLFormElement).reset();
        } else {
            setErrorKey(ERROR_MESSAGE_KEYS[result.code || ''] || 'error_submit');
            setStatus('error');
        }
    }

    return (
        <div className="bg-white p-8 rounded-2xl shadow-xl">
            {status === 'success' ? (
                <div className="text-center py-12">
                    <CheckCircle className="w-16 h-16 text-green-500 mx-auto mb-4" />
                    <h3 className="text-2xl font-bold mb-2">{t('success_title')}</h3>
                    <p className="text-gray-600">{t('success_desc')}</p>
                    <button
                        onClick={() => setStatus('idle')}
                        className="mt-6 text-primary font-medium hover:underline"
                    >
                        {t('resubmit')}
                    </button>
                </div>
            ) : (
                <form id="contact-form" action={handleSubmit} className="space-y-6">
                    {/* Honeypot field for bots - hidden from real users */}
                    <div className="hidden" aria-hidden="true">
                        <label htmlFor="website">Website</label>
                        <input id="website" name="website" type="text" tabIndex={-1} autoComplete="off" />
                    </div>

                    <div className="grid md:grid-cols-2 gap-6">
                        <div>
                            <label htmlFor="contact-name" className="block text-sm font-medium text-gray-700 mb-2">{t('name')}</label>
                            <input
                                id="contact-name"
                                name="name"
                                type="text"
                                required
                                maxLength={100}
                                className="w-full px-4 py-3 rounded-xl border border-gray-200 focus:ring-2 focus:ring-primary focus:border-transparent transition-all outline-none"
                                placeholder={t('name')}
                            />
                        </div>
                        <div>
                            <label htmlFor="contact-email" className="block text-sm font-medium text-gray-700 mb-2">{t('email')}</label>
                            <input
                                id="contact-email"
                                name="email"
                                type="email"
                                required
                                maxLength={100}
                                className="w-full px-4 py-3 rounded-xl border border-gray-200 focus:ring-2 focus:ring-primary focus:border-transparent transition-all outline-none"
                                placeholder={t('email')}
                            />
                        </div>
                    </div>

                    <div className="grid md:grid-cols-2 gap-6">
                        <div>
                            <label htmlFor="contact-company" className="block text-sm font-medium text-gray-700 mb-2">{t('company')}</label>
                            <input
                                id="contact-company"
                                name="company"
                                type="text"
                                maxLength={200}
                                className="w-full px-4 py-3 rounded-xl border border-gray-200 focus:ring-2 focus:ring-primary focus:border-transparent transition-all outline-none"
                                placeholder={t('company')}
                            />
                        </div>
                        <div>
                            <label htmlFor="contact-phone" className="block text-sm font-medium text-gray-700 mb-2">{t('phone')}</label>
                            <input
                                id="contact-phone"
                                name="phone"
                                type="tel"
                                maxLength={50}
                                className="w-full px-4 py-3 rounded-xl border border-gray-200 focus:ring-2 focus:ring-primary focus:border-transparent transition-all outline-none"
                                placeholder={t('phone')}
                            />
                        </div>
                    </div>

                    <div>
                        <label htmlFor="contact-service" className="block text-sm font-medium text-gray-700 mb-2">{t('service')}</label>
                        <select
                            id="contact-service"
                            name="service"
                            defaultValue=""
                            className="w-full px-4 py-3 rounded-xl border border-gray-200 bg-white focus:ring-2 focus:ring-primary focus:border-transparent transition-all outline-none"
                        >
                            <option value="">{t('service_placeholder')}</option>
                            {serviceOptions.map((option) => (
                                <option key={option.value} value={option.label}>
                                    {option.label}
                                </option>
                            ))}
                        </select>
                    </div>

                    <div>
                        <label htmlFor="contact-message" className="block text-sm font-medium text-gray-700 mb-2">{t('message')}</label>
                        <textarea
                            id="contact-message"
                            name="message"
                            rows={4}
                            maxLength={5000}
                            className="w-full px-4 py-3 rounded-xl border border-gray-200 focus:ring-2 focus:ring-primary focus:border-transparent transition-all outline-none resize-none"
                            placeholder={t('message')}
                        ></textarea>
                    </div>

                    <label className="flex items-start gap-3 text-sm text-gray-600">
                        <input
                            type="checkbox"
                            name="privacy"
                            required
                            className="mt-1 h-4 w-4 rounded border-gray-300 text-primary focus:ring-primary"
                        />
                        <span>
                            {t('privacy_consent')}{' '}
                            <Link href="/privacy" className="text-primary underline hover:text-primary/80">
                                {t('privacy_policy')}
                            </Link>
                        </span>
                    </label>

                    {turnstileSiteKey && (
                        <>
                            <Script
                                src="https://challenges.cloudflare.com/turnstile/v0/api.js"
                                strategy="lazyOnload"
                            />
                            <div className="cf-turnstile" data-sitekey={turnstileSiteKey} />
                        </>
                    )}

                    {status === 'error' && (
                        <div className="flex items-center text-red-500 bg-red-50 p-4 rounded-xl" role="alert">
                            <AlertCircle className="w-5 h-5 mr-2 shrink-0" />
                            <span>{t(errorKey)}</span>
                        </div>
                    )}

                    <div className="space-y-4">
                        <button
                            type="submit"
                            disabled={status === 'loading'}
                            className="w-full bg-primary text-white py-4 rounded-xl font-bold text-lg hover:bg-primary/90 transition-all shadow-lg hover:shadow-primary/25 flex items-center justify-center group disabled:opacity-70"
                        >
                            {status === 'loading' ? (
                                <Loader2 className="w-6 h-6 animate-spin" />
                            ) : (
                                <>
                                    {t('submit')}
                                    <span className="ml-2 group-hover:translate-x-1 transition-transform">→</span>
                                </>
                            )}
                        </button>

                        <div className="flex flex-wrap justify-center gap-6 text-xs text-gray-400">
                            <div className="flex items-center">
                                <CheckCircle size={14} className="mr-1 text-green-500" />
                                {t('response_24h')}
                            </div>
                            <div className="flex items-center">
                                <CheckCircle size={14} className="mr-1 text-green-500" />
                                {t('secure_data')}
                            </div>
                            <div className="flex items-center">
                                <CheckCircle size={14} className="mr-1 text-green-500" />
                                {t('free_tech_plan')}
                            </div>
                        </div>
                    </div>
                </form>
            )}
        </div>
    );
}
