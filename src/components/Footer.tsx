'use client'

import Link from 'next/link'
import { Logo } from './Logo'
import { useLanguage } from '@/contexts/LanguageContext'
import { Language as LanguageType } from '@/types/language'
import { Home, BookOpen, Search, Mail, Facebook, Twitter, Instagram, Youtube, Linkedin, Newspaper } from 'lucide-react'
import { usePathname } from 'next/navigation'

export function Footer() {
  const pathname = usePathname()
  const { language } = useLanguage()

  // Hide footer on viewer pages
  if (pathname?.includes('/epaper/') || pathname?.includes('/magazine/')) {
    return null
  }

  const isTelugu = language === LanguageType.TELUGU
  const currentYear = new Date().getFullYear()

  const footerLinks = {
    main: [
      { href: '/', label: isTelugu ? 'హోమ్' : 'Home', icon: Home },
      { href: '/epaper', label: isTelugu ? 'ఈ-పేపర్' : 'E-paper', icon: Newspaper },
      { href: '/magazine', label: isTelugu ? 'మాగజైన్' : 'Magazine', icon: BookOpen },
      { href: '/search', label: isTelugu ? 'శోధించు' : 'Search', icon: Search },
    ],
    legal: [
      { href: '/privacy', label: isTelugu ? 'గోప్యతా విధానం' : 'Privacy Policy' },
      { href: '/terms', label: isTelugu ? 'నిబంధనలు' : 'Terms of Service' },
      { href: '/about', label: isTelugu ? 'మా గురించి' : 'About Us' },
      { href: '/contact', label: isTelugu ? 'సంప్రదించండి' : 'Contact' },
    ],
  }

  const socialLinks = [
    { href: 'https://www.facebook.com/share/1Xkm8g4gLq/', icon: Facebook, label: 'Facebook', ariaLabel: 'Facebook' },
    { href: 'https://x.com/DRPKRISHNAMACH1', icon: Twitter, label: 'Twitter', ariaLabel: 'Twitter' },
    { href: 'https://www.instagram.com/samacharayogi', icon: Instagram, label: 'Instagram', ariaLabel: 'Instagram' },
    { href: 'https://www.youtube.com/@samacharayogi', icon: Youtube, label: 'YouTube', ariaLabel: 'YouTube' },
    { href: 'https://www.linkedin.com/in/samachara-yogi', icon: Linkedin, label: 'LinkedIn', ariaLabel: 'LinkedIn' },
  ]

  return (
    <footer
      className="mt-auto bg-paper-warm border-t border-warm-200"
      role="contentinfo"
    >
      {/* Top crimson editorial rule */}
      <div className="h-[3px] w-full bg-brand-red" aria-hidden="true" />

      <div className="editorial-container py-12 sm:py-16">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-10 sm:gap-8 lg:gap-12">
          {/* Brand Section */}
          <div className="col-span-1 sm:col-span-2 lg:col-span-1">
            <div className="flex flex-col items-start">
              <Logo size="sm" showText={false} className="mb-5 min-h-[44px] hover:scale-[1.02] transition-transform duration-300" />
              <p className={`text-sm leading-relaxed max-w-xs mb-6 font-sans text-ink-secondary ${isTelugu ? 'telugu' : ''}`}>
                {isTelugu
                  ? 'తెలుగు ఈ-పేపర్ మరియు నెలవారీ మాగజైన్లను ఆన్‌లైన్‌లో చదవండి'
                  : 'Read today\'s Telugu e-paper and monthly magazines online.'}
              </p>
              {/* Social Links */}
              <div className="flex items-center gap-2 flex-wrap">
                {socialLinks.map((social) => {
                  const Icon = social.icon
                  return (
                    <a
                      key={social.label}
                      href={social.href}
                      target="_blank"
                      rel="noopener noreferrer"
                      aria-label={social.ariaLabel}
                      className="p-2.5 rounded-lg bg-surface text-ink-secondary border border-warm-300 hover:text-brand-red hover:border-brand-red hover:shadow-warm transition-colors duration-200 touch-manipulation min-h-[44px] min-w-[44px] flex items-center justify-center"
                    >
                      <Icon className="w-5 h-5" aria-hidden="true" />
                    </a>
                  )
                })}
              </div>
            </div>
          </div>

          {/* Quick Links */}
          <div>
            <h2 className={`text-xs font-semibold mb-4 uppercase tracking-[0.12em] font-sans text-ink-secondary ${isTelugu ? 'telugu tracking-normal' : ''}`}>
              {isTelugu ? 'ద్రుత లింక్‌లు' : 'Quick Links'}
            </h2>
            <nav aria-label={isTelugu ? 'ఫుటర్ ద్రుత లింక్‌లు' : 'Footer quick links'}>
              <ul className="space-y-1">
                {footerLinks.main.map((link) => {
                  const Icon = link.icon
                  return (
                    <li key={link.href}>
                      <Link
                        href={link.href}
                        className="flex items-center gap-2.5 text-sm text-ink-primary hover:text-brand-red transition-colors duration-200 touch-manipulation min-h-[44px] group font-sans font-medium"
                      >
                        <Icon className="w-4 h-4 flex-shrink-0 text-ink-secondary group-hover:text-brand-red transition-colors duration-200" aria-hidden="true" />
                        <span className={isTelugu ? 'telugu' : ''}>{link.label}</span>
                      </Link>
                    </li>
                  )
                })}
              </ul>
            </nav>
          </div>

          {/* Legal Links */}
          <div>
            <h2 className={`text-xs font-semibold mb-4 uppercase tracking-[0.12em] font-sans text-ink-secondary ${isTelugu ? 'telugu tracking-normal' : ''}`}>
              {isTelugu ? 'చట్టపరమైన & సంపాదకీయ' : 'Company & Legal'}
            </h2>
            <nav aria-label={isTelugu ? 'చట్టపరమైన మరియు సంపాదకీయ లింక్‌లు' : 'Legal and editorial links'}>
              <ul className="space-y-1">
                {footerLinks.legal.map((link) => (
                  <li key={link.href}>
                    <Link
                      href={link.href}
                      className="text-sm text-ink-primary hover:text-brand-red transition-colors duration-200 touch-manipulation min-h-[44px] flex items-center font-sans font-medium"
                    >
                      <span className={isTelugu ? 'telugu' : ''}>{link.label}</span>
                    </Link>
                  </li>
                ))}
              </ul>
            </nav>
          </div>

          {/* Contact Section */}
          <div>
            <h2 className={`text-xs font-semibold mb-4 uppercase tracking-[0.12em] font-sans text-ink-secondary ${isTelugu ? 'telugu tracking-normal' : ''}`}>
              {isTelugu ? 'సంప్రదించండి' : 'Editorial Desk'}
            </h2>
            <ul className="space-y-2">
              <li>
                <a
                  href="mailto:samacharayogi@gmail.com"
                  className="flex items-center gap-2.5 text-sm text-ink-primary hover:text-brand-red transition-colors duration-200 touch-manipulation min-h-[44px] group font-sans font-medium"
                >
                  <Mail className="w-4 h-4 flex-shrink-0 text-ink-secondary group-hover:text-brand-red transition-colors duration-200" aria-hidden="true" />
                  <span className="break-all group-hover:underline">samacharayogi@gmail.com</span>
                </a>
              </li>
              <li className={`text-sm leading-relaxed font-sans text-ink-secondary ${isTelugu ? 'telugu' : ''}`}>
                {isTelugu
                  ? 'మాకు ఇమెయిల్ పంపండి మరియు మేము త్వరలో మీకు స్పందిస్తాము.'
                  : 'Send us an email and we\'ll get back to you soon.'}
              </li>
            </ul>
          </div>
        </div>

        {/* Bottom Bar */}
        <div className="mt-12 pt-8 border-t border-warm-200">
          <div className="flex flex-col sm:flex-row items-center justify-between gap-4">
            <p className={`text-xs text-center sm:text-left font-sans text-ink-secondary ${isTelugu ? 'telugu' : ''}`}>
              {isTelugu
                ? `© ${currentYear} సమాచార యోగి. అన్ని హక్కులు రక్షించబడ్డాయి.`
                : `© ${currentYear} Samachara Yogi. All rights reserved.`}
            </p>
            <div className="flex items-center gap-6 text-xs font-sans text-ink-secondary">
              <Link
                href="/privacy"
                className={`hover:text-brand-red transition-colors touch-manipulation min-h-[44px] flex items-center font-medium ${isTelugu ? 'telugu' : ''}`}
              >
                {isTelugu ? 'గోప్యత' : 'Privacy'}
              </Link>
              <Link
                href="/terms"
                className={`hover:text-brand-red transition-colors touch-manipulation min-h-[44px] flex items-center font-medium ${isTelugu ? 'telugu' : ''}`}
              >
                {isTelugu ? 'నిబంధనలు' : 'Terms'}
              </Link>
            </div>
          </div>
        </div>
      </div>
    </footer>
  )
}
