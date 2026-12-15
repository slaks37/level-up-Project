import React, { useState } from 'react';
import { ArrowRight, Menu, X } from 'lucide-react';
import type { Language } from '../../types';
import { PUBLIC_NAV_LINKS } from '../../data/homepageContent';
import { trackHomepageEvent } from '../../services/homepageEvents';

interface PublicNavbarProps {
  lang: Language;
  onChangeLang: (lang: Language) => void;
  onOpenAuth: (mode: 'login' | 'register') => void;
}

export const PublicNavbar: React.FC<PublicNavbarProps> = ({
  lang,
  onChangeLang,
  onOpenAuth,
}) => {
  const isId = lang === 'id';
  const [mobileOpen, setMobileOpen] = useState(false);

  const handlePrimaryClick = () => {
    setMobileOpen(false);
    trackHomepageEvent('hero_cta_clicked', { location: 'navbar', action: 'register' });
    onOpenAuth('register');
  };

  const handleLoginClick = () => {
    setMobileOpen(false);
    trackHomepageEvent('hero_cta_clicked', { location: 'navbar', action: 'login' });
    onOpenAuth('login');
  };

  return (
    <header className="sticky top-0 z-40 bg-white text-slate-900 border-b border-slate-500/10 safe-top">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-4">
        {/* Brand Logo (preserving approved Level Up emblem) */}
        <a
          href="#beranda"
          onClick={() => setMobileOpen(false)}
          className="flex items-center gap-2.5 min-w-0 group focus:outline-none focus-visible:ring-2 focus-visible:ring-amber-400 rounded"
        >
          <img
            src="/favicon.svg"
            alt="Level Up Logo"
            className="w-8 h-8 rounded-md shadow-xs shrink-0"
          />
          <div className="min-w-0">
            <p className="font-hud text-sm sm:text-base font-bold tracking-wider text-slate-900 leading-none">
              LEVEL UP
            </p>
            <p className="text-[10px] font-mono tracking-wider text-slate-600 leading-tight mt-0.5">
              By Sociopreneur
            </p>
          </div>
        </a>

        {/* Desktop Anchor Navigation */}
        <nav aria-label={isId ? 'Navigasi utama' : 'Main navigation'} className="hidden lg:flex items-center gap-6">
          {PUBLIC_NAV_LINKS.map((item) => (
            <a
              key={item.href}
              href={item.href}
              className="text-xs font-medium text-slate-700 hover:text-slate-900 transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-amber-400 rounded px-1 py-0.5"
            >
              {isId ? item.label : item.labelEn}
            </a>
          ))}
        </nav>

        {/* Right Actions */}
        <div className="hidden md:flex items-center gap-2.5 shrink-0">
          <div
            className="flex items-center bg-white/5 border border-slate-500/20 rounded p-0.5 font-mono text-[10px] font-bold"
            role="group"
            aria-label={isId ? 'Pilihan bahasa' : 'Language options'}
          >
            <button
              type="button"
              onClick={() => onChangeLang('id')}
              aria-pressed={isId}
              className={`px-2 py-1 rounded transition ${
                lang === 'id' ? 'bg-sky-100 text-slate-950' : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              ID
            </button>
            <button
              type="button"
              onClick={() => onChangeLang('en')}
              aria-pressed={!isId}
              className={`px-2 py-1 rounded transition ${
                lang === 'en' ? 'bg-sky-100 text-slate-950' : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              EN
            </button>
          </div>

          <button
            type="button"
            onClick={handleLoginClick}
            className="px-3.5 py-2 rounded-md text-xs font-semibold text-slate-900 hover:text-slate-900 hover:bg-white/10 transition focus:outline-none focus-visible:ring-2 focus-visible:ring-amber-400"
          >
            {isId ? 'Masuk' : 'Sign in'}
          </button>
          <button
            type="button"
            onClick={handlePrimaryClick}
            className="px-4 py-2 rounded-md bg-[#ffcb34] hover:bg-amber-400 text-slate-950 font-hud font-bold text-xs uppercase tracking-wider flex items-center gap-1.5 transition btn-anime focus:outline-none focus-visible:ring-2 focus-visible:ring-amber-300"
          >
            <span>{isId ? 'Mulai Perjalananku' : 'Start My Journey'}</span>
            <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
          </button>
        </div>

        {/* Mobile & Tablet Menu Toggle */}
        <div className="flex lg:hidden items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={handlePrimaryClick}
            className="md:hidden px-3 py-1.5 rounded-md bg-[#ffcb34] hover:bg-amber-400 text-slate-950 font-hud font-bold text-[11px] uppercase tracking-wider"
          >
            {isId ? 'Mulai' : 'Start'}
          </button>
          <button
            type="button"
            onClick={() => setMobileOpen((prev) => !prev)}
            aria-expanded={mobileOpen}
            aria-controls="public-mobile-nav"
            aria-label={mobileOpen ? (isId ? 'Tutup menu' : 'Close menu') : (isId ? 'Buka menu' : 'Open menu')}
            className="p-2 rounded-md border border-slate-500/20 text-slate-900 hover:bg-black/5 transition"
          >
            {mobileOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>
      </div>

      {/* Mobile Navigation Drawer */}
      {mobileOpen && (
        <div
          id="public-mobile-nav"
          className="lg:hidden border-t border-slate-500/10 bg-white backdrop-blur-lg px-4 py-4 space-y-4"
        >
          <nav aria-label={isId ? 'Navigasi seluler' : 'Mobile navigation'} className="grid grid-cols-2 gap-2">
            {PUBLIC_NAV_LINKS.map((item) => (
              <a
                key={item.href}
                href={item.href}
                onClick={() => setMobileOpen(false)}
                className="px-3 py-2.5 rounded-md text-sm font-medium text-slate-700 hover:bg-white/10 hover:text-slate-900 transition"
              >
                {isId ? item.label : item.labelEn}
              </a>
            ))}
          </nav>

          <div className="pt-3 border-t border-slate-500/10 flex flex-col gap-2.5">
            <div className="flex items-center justify-between">
              <span className="text-xs font-mono text-slate-600">{isId ? 'Bahasa aplikasi' : 'App language'}</span>
              <div className="flex items-center bg-white/5 border border-slate-500/15 rounded p-0.5 font-mono text-[11px] font-bold">
                <button
                  type="button"
                  onClick={() => onChangeLang('id')}
              aria-pressed={isId}
                  className={`px-2.5 py-1 rounded ${lang === 'id' ? 'bg-sky-100 text-slate-950' : 'text-slate-600'}`}
                >
                  ID
                </button>
                <button
                  type="button"
                  onClick={() => onChangeLang('en')}
              aria-pressed={!isId}
                  className={`px-2.5 py-1 rounded ${lang === 'en' ? 'bg-sky-100 text-slate-950' : 'text-slate-600'}`}
                >
                  EN
                </button>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={handleLoginClick}
                className="py-2.5 rounded-md border border-slate-500/20 text-slate-900 font-hud font-bold text-xs uppercase tracking-wider"
              >
                {isId ? 'Masuk' : 'Sign in'}
              </button>
              <button
                type="button"
                onClick={handlePrimaryClick}
                className="py-2.5 rounded-md bg-amber-500 text-slate-950 font-hud font-bold text-xs uppercase tracking-wider"
              >
                {isId ? 'Mulai Perjalananku' : 'Start My Journey'}
              </button>
            </div>
          </div>
        </div>
      )}
    </header>
  );
};
