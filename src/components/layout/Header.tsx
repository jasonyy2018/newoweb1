'use client';

import { useState, useEffect, useRef } from 'react';
import { useTranslations } from 'next-intl';
import { Link, usePathname } from '@/i18n/routing';
import Image from 'next/image';
import { Menu, X, ArrowUpRight } from 'lucide-react';
import LanguageSwitcher from './LanguageSwitcher';

export default function Header() {
    const t = useTranslations('Common');
    const pathname = usePathname();
    const [isScrolled, setIsScrolled] = useState(false);
    const [isMenuOpen, setIsMenuOpen] = useState(false);
    const menuButtonRef = useRef<HTMLButtonElement>(null);
    const mobileNavRef = useRef<HTMLElement>(null);

    useEffect(() => {
        const handleScroll = () => {
            setIsScrolled(window.scrollY > 24);
        };
        handleScroll();
        window.addEventListener('scroll', handleScroll, { passive: true });
        return () => window.removeEventListener('scroll', handleScroll);
    }, []);

    // Lock body scroll and support Escape / focus management while the drawer is open.
    useEffect(() => {
        if (!isMenuOpen) return;

        const previousOverflow = document.body.style.overflow;
        document.body.style.overflow = 'hidden';
        const firstLink = mobileNavRef.current?.querySelector<HTMLElement>('a, button');
        firstLink?.focus();

        const handleKeyDown = (event: KeyboardEvent) => {
            if (event.key === 'Escape') {
                setIsMenuOpen(false);
                menuButtonRef.current?.focus();
                return;
            }
            if (event.key !== 'Tab') return;

            const focusable = mobileNavRef.current?.querySelectorAll<HTMLElement>(
                'a[href], button:not([disabled])'
            );
            if (!focusable || focusable.length === 0) return;
            const first = focusable[0];
            const last = focusable[focusable.length - 1];

            if (event.shiftKey && document.activeElement === first) {
                event.preventDefault();
                last.focus();
            } else if (!event.shiftKey && document.activeElement === last) {
                event.preventDefault();
                first.focus();
            }
        };

        document.addEventListener('keydown', handleKeyDown);
        return () => {
            document.body.style.overflow = previousOverflow;
            document.removeEventListener('keydown', handleKeyDown);
        };
    }, [isMenuOpen]);

    const navItems = [
        { href: '/', label: t('home') },
        { href: '/about', label: t('about') },
        { href: '/solutions', label: t('solutions') },
        { href: '/case-studies', label: t('cases') },
        { href: '/blog', label: t('blog') },
        { href: '/pricing', label: t('pricing') },
        { href: '/contact', label: t('contact') },
    ];

    const isActive = (href: string) => {
        if (href === '/') return pathname === '/';
        return pathname.startsWith(href);
    };

    return (
        <>
            <a
                href="#main-content"
                className="sr-only focus:not-sr-only focus:fixed focus:top-4 focus:left-4 focus:z-[100] focus:px-4 focus:py-2 focus:rounded-lg focus:bg-primary focus:text-white focus:font-semibold focus:outline-none"
            >
                {t('skip_to_content')}
            </a>

            <header className="fixed top-0 inset-x-0 z-50 px-4 pt-3 pointer-events-none">
                <div
                    className={`container mx-auto pointer-events-auto transition-all duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] rounded-2xl border ${
                        isScrolled
                            ? 'bg-[#181818]/90 backdrop-blur-xl border-white/15 shadow-2xl px-5 py-2.5'
                            : 'bg-[#181818]/65 backdrop-blur-md border-white/10 px-5 py-3'
                    }`}
                >
                    <div className="flex justify-between items-center">
                        <Link
                            href="/"
                            className="flex items-center gap-2.5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary rounded-lg pr-2"
                        >
                            <div className="relative w-9 h-9 overflow-hidden rounded-lg border border-white/15 bg-white/5">
                                <Image
                                    src="/logo.png"
                                    alt="WSAI Logo"
                                    width={36}
                                    height={36}
                                    className="object-cover w-full h-full"
                                    priority
                                />
                            </div>
                            <span className="text-white font-semibold text-lg tracking-tight">
                                WSAI
                            </span>
                        </Link>

                        {/* Desktop Navigation */}
                        <nav aria-label="Main navigation" className="hidden lg:flex items-center gap-1">
                            {navItems.map((item) => {
                                const active = isActive(item.href);
                                return (
                                    <Link
                                        key={item.href}
                                        href={item.href}
                                        className={`relative px-3.5 py-2 rounded-lg text-sm font-medium transition-colors duration-300 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary ${
                                            active
                                                ? 'text-white bg-white/10'
                                                : 'text-gray-300 hover:text-white hover:bg-white/5'
                                        }`}
                                    >
                                        {active && (
                                            <span
                                                aria-hidden="true"
                                                className="absolute left-3.5 right-3.5 -bottom-0.5 h-px bg-gradient-to-r from-transparent via-primary to-transparent"
                                            />
                                        )}
                                        {item.label}
                                    </Link>
                                );
                            })}
                        </nav>

                        <div className="hidden lg:flex items-center gap-3">
                            <LanguageSwitcher />
                            <Link
                                href="/contact"
                                className="btn-glow inline-flex items-center gap-1.5 bg-gradient-to-r from-primary via-orange-500 to-amber-500 hover:brightness-110 text-white px-4 py-2 rounded-xl text-sm font-semibold focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white"
                            >
                                <span>{t('consult')}</span>
                                <ArrowUpRight size={15} />
                            </Link>
                        </div>

                        {/* Mobile menu button */}
                        <button
                            ref={menuButtonRef}
                            type="button"
                            onClick={() => setIsMenuOpen(!isMenuOpen)}
                            aria-label={isMenuOpen ? 'Close navigation menu' : 'Open navigation menu'}
                            aria-expanded={isMenuOpen}
                            aria-controls="mobile-navigation"
                            className="lg:hidden p-2 rounded-lg text-white hover:bg-white/10 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
                        >
                            {isMenuOpen ? <X size={24} /> : <Menu size={24} />}
                        </button>
                    </div>
                </div>

                {/* Mobile Full-Height Drawer */}
                <div
                    className={`lg:hidden fixed inset-0 top-[72px] bg-[#181818]/98 backdrop-blur-2xl transition-all duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] pointer-events-auto ${
                        isMenuOpen
                            ? 'opacity-100 translate-y-0 visible'
                            : 'opacity-0 -translate-y-3 invisible pointer-events-none'
                    }`}
                >
                    <nav id="mobile-navigation" ref={mobileNavRef} aria-label="Mobile navigation" className="container mx-auto px-6 py-8 flex flex-col gap-2">
                        {navItems.map((item, idx) => {
                            const active = isActive(item.href);
                            return (
                                <Link
                                    key={item.href}
                                    href={item.href}
                                    onClick={() => setIsMenuOpen(false)}
                                    style={{
                                        transitionDelay: isMenuOpen ? `${Math.min(idx * 50, 300)}ms` : '0ms',
                                    }}
                                    className={`px-4 py-3.5 rounded-xl text-base font-medium border transition-all duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] ${
                                        isMenuOpen ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-4'
                                    } ${
                                        active
                                            ? 'bg-white/10 border-white/20 text-white'
                                            : 'border-white/5 text-gray-300 hover:bg-white/5 hover:text-white'
                                    }`}
                                >
                                    {item.label}
                                </Link>
                            );
                        })}

                        <div className="mt-6 pt-6 border-t border-white/10 flex items-center justify-between gap-4">
                            <LanguageSwitcher />
                            <Link
                                href="/contact"
                                onClick={() => setIsMenuOpen(false)}
                                className="inline-flex items-center gap-1.5 bg-primary text-white px-5 py-2.5 rounded-xl text-sm font-semibold active:scale-[0.98]"
                            >
                                <span>{t('consult')}</span>
                                <ArrowUpRight size={16} />
                            </Link>
                        </div>
                    </nav>
                </div>
            </header>
        </>
    );
}
