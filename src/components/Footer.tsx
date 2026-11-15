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

  const currentYear = new Date().getFullYear()

  const footerLinks = {
    main: [
      { href: '/', label: language === LanguageType.TELUGU ? 'హోమ్' : 'Home', icon: Home },
      { href: '/epaper', label: language === LanguageType.TELUGU ? 'ఈ-పేపర్' : 'E-paper', icon: Newspaper },
      { href: '/magazine', label: language === LanguageType.TELUGU ? 'మాగజైన్' : 'Magazine', icon: BookOpen },
      { href: '/search', label: language === LanguageType.TELUGU ? 'శోధించు' : 'Search', icon: Search },
    ],
    legal: [
      { href: '/privacy', label: language === LanguageType.TELUGU ? 'గోప్యతా విధానం' : 'Privacy Policy' },
      { href: '/terms', label: language === LanguageType.TELUGU ? 'నిబంధనలు' : 'Terms of Service' },
      { href: '/about', label: language === LanguageType.TELUGU ? 'మా గురించి' : 'About Us' },
      { href: '/contact', label: language === LanguageType.TELUGU ? 'సంప్రదించండి' : 'Contact' },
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
    <footer className="mt-auto animate-fade-in" style={{ background: 'var(--warm-100)', borderTop: '1px solid var(--warm-200)' }} role="contentinfo">
      {/* Decorative gradient top border */}
      <div className="h-1" style={{ background: 'linear-gradient(90deg, var(--accent-red), var(--accent-orange), var(--accent-red))' }} />
      <div className="editorial-container py-12 sm:py-16">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-10 sm:gap-8 lg:gap-12">
          {/* Brand Section */}
          <div className="col-span-1 sm:col-span-2 lg:col-span-1 animate-slide-up" style={{ animationDelay: '0ms' }}>
            <div className="flex flex-col items-start">
              <Logo size="sm" showText={false} className="mb-5 hover:scale-105 transition-transform duration-300" />
              <p className="text-sm leading-relaxed max-w-xs mb-6 font-sans" style={{ color: 'var(--warm-600)' }}>
                {language === LanguageType.TELUGU
                  ? 'తెలుగు ఈ-పేపర్ మరియు నెలవారీ మాగజైన్లను ఆన్‌లైన్‌లో చదవండి'
                  : 'Read today\'s Telugu e-paper and monthly magazines online'}
              </p>
              {/* Social Links */}
              <div className="flex items-center gap-2 flex-wrap">
                {socialLinks.map((social, index) => {
                  const Icon = social.icon
                  return (
                    <a
                      key={social.label}
                      href={social.href}
                      target="_blank"
                      rel="noopener noreferrer"
                      aria-label={social.ariaLabel}
                      className="p-2.5 rounded-lg transition-all duration-300 hover:scale-110 touch-manipulation min-h-[44px] min-w-[44px] flex items-center justify-center social-link"
                      style={{
                        background: 'var(--surface)',
                        color: 'var(--warm-500)',
                        border: '1px solid var(--warm-200)'
                      }}
                    >
                      <Icon className="w-5 h-5 transition-transform duration-300" />
                    </a>
                  )
                })}
              </div>
            </div>
          </div>

          {/* Quick Links */}
          <div className="animate-slide-up" style={{ animationDelay: '100ms' }}>
            <h3 className="text-xs font-semibold mb-5 uppercase tracking-wider font-sans" style={{ color: 'var(--warm-500)' }}>
              {language === LanguageType.TELUGU ? 'ద్రుత లింక్‌లు' : 'Quick Links'}
            </h3>
            <ul className="space-y-2">
              {footerLinks.main.map((link, index) => {
                const Icon = link.icon
                return (
                  <li key={link.href}>
                    <Link
                      href={link.href}
                      className="flex items-center gap-2.5 text-sm transition-all duration-300 hover:translate-x-1 touch-manipulation min-h-[40px] group font-sans"
                      style={{ color: 'var(--warm-700)' }}
                    >
                      <Icon className="w-4 h-4 flex-shrink-0 transition-all duration-300 group-hover:scale-110" style={{ color: 'var(--warm-400)' }} />
                      <span className="group-hover:text-brand-red">{link.label}</span>
                    </Link>
                  </li>
                )
              })}
            </ul>
          </div>

          {/* Legal Links */}
          <div className="animate-slide-up" style={{ animationDelay: '200ms' }}>
            <h3 className="text-xs font-semibold mb-5 uppercase tracking-wider font-sans" style={{ color: 'var(--warm-500)' }}>
              {language === LanguageType.TELUGU ? 'చట్టపరమైన' : 'Legal'}
            </h3>
            <ul className="space-y-2">
              {footerLinks.legal.map((link) => (
                <li key={link.href}>
                  <Link
                    href={link.href}
                    className="text-sm transition-all duration-300 hover:translate-x-1 touch-manipulation min-h-[40px] flex items-center group font-sans"
                    style={{ color: 'var(--warm-700)' }}
                  >
                    <span className="group-hover:text-brand-red">{link.label}</span>
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          {/* Contact Section */}
          <div className="animate-slide-up" style={{ animationDelay: '300ms' }}>
            <h3 className="text-xs font-semibold mb-5 uppercase tracking-wider font-sans" style={{ color: 'var(--warm-500)' }}>
              {language === LanguageType.TELUGU ? 'సంప్రదించండి' : 'Contact'}
            </h3>
            <ul className="space-y-3">
              <li>
                <a
                  href="mailto:samacharayogi@gmail.com"
                  className="flex items-center gap-2.5 text-sm transition-all duration-300 hover:translate-x-1 touch-manipulation min-h-[40px] group font-sans"
                  style={{ color: 'var(--warm-700)' }}
                >
                  <Mail className="w-4 h-4 flex-shrink-0 transition-all duration-300 group-hover:scale-110" style={{ color: 'var(--warm-400)' }} />
                  <span className="break-all group-hover:text-brand-red group-hover:underline">samacharayogi@gmail.com</span>
                </a>
              </li>
              <li className="text-sm leading-relaxed font-sans" style={{ color: 'var(--warm-600)' }}>
                {language === LanguageType.TELUGU
                  ? 'మాకు ఇమెయిల్ పంపండి మరియు మేము త్వరలో మీకు స్పందిస్తాము.'
                  : 'Send us an email and we\'ll get back to you soon.'}
              </li>
            </ul>
          </div>
        </div>

        {/* Bottom Bar */}
        <div className="mt-12 pt-8" style={{ borderTop: '1px solid var(--warm-200)' }}>
          <div className="flex flex-col sm:flex-row items-center justify-between gap-4">
            <p className="text-xs text-center sm:text-left font-sans" style={{ color: 'var(--warm-500)' }}>
              {language === LanguageType.TELUGU
                ? `© ${currentYear} సమాచార యోగి. అన్ని హక్కులు రక్షించబడ్డాయి.`
                : `© ${currentYear} Samachara Yogi. All rights reserved.`}
            </p>
            <div className="flex items-center gap-6 text-xs font-sans" style={{ color: 'var(--warm-500)' }}>
              <Link
                href="/privacy"
                className="hover:text-brand-red transition-colors touch-manipulation min-h-[40px] flex items-center"
              >
                {language === LanguageType.TELUGU ? 'గోప్యత' : 'Privacy'}
              </Link>
              <Link
                href="/terms"
                className="hover:text-brand-red transition-colors touch-manipulation min-h-[40px] flex items-center"
              >
                {language === LanguageType.TELUGU ? 'నిబంధనలు' : 'Terms'}
              </Link>
            </div>
          </div>
        </div>
      </div>
    </footer>
  )
}

