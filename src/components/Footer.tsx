'use client'

import Link from 'next/link'
import { Logo } from './Logo'
import { useLanguage } from '@/contexts/LanguageContext'
import { Language as LanguageType } from '@/types/language'
import { Home, BookOpen, Search, Mail, Facebook, Twitter, Instagram, Youtube, Linkedin } from 'lucide-react'

export function Footer() {
  const { language } = useLanguage()

  const currentYear = new Date().getFullYear()

  const footerLinks = {
    main: [
      { href: '/', label: language === LanguageType.TELUGU ? 'హోమ్' : 'Home', icon: Home },
      { href: '/epaper', label: language === LanguageType.TELUGU ? 'ఈ-పేపర్' : 'E-paper', icon: BookOpen },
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
    { href: 'https://www.facebook.com/people/సమాచార-యోగి-జాతీయ-రాజకీయ-సామాజిక-దినపత్రిక/61580305437905', icon: Facebook, label: 'Facebook', ariaLabel: 'Facebook' },
    { href: 'https://twitter.com/samacharayogi', icon: Twitter, label: 'Twitter', ariaLabel: 'Twitter' },
    { href: 'https://www.instagram.com/samacharayogi', icon: Instagram, label: 'Instagram', ariaLabel: 'Instagram' },
    { href: 'https://www.youtube.com/@samacharayogi', icon: Youtube, label: 'YouTube', ariaLabel: 'YouTube' },
    { href: 'https://www.linkedin.com/in/samachara-yogi', icon: Linkedin, label: 'LinkedIn', ariaLabel: 'LinkedIn' },
  ]

  return (
    <footer className="bg-white border-t-2 border-gray-200 mt-auto animate-fade-in shadow-lg">
      <div className="container mx-auto px-4 sm:px-6 lg:px-8 py-10 sm:py-16">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-8 sm:gap-6 lg:gap-8">
          {/* Brand Section */}
          <div className="col-span-1 sm:col-span-2 lg:col-span-1 animate-slide-up" style={{ animationDelay: '0ms' }}>
            <div className="mb-6 sm:mb-8 flex flex-col items-start">
              <Logo size="sm" showText={true} className="mb-4 sm:mb-6 hover:scale-105 transition-transform duration-300" />
              <p className="text-sm sm:text-base text-gray-600 mb-6 leading-relaxed max-w-md">
                {language === LanguageType.TELUGU 
                  ? 'తెలుగు ఈ-పేపర్ మరియు నెలవారీ మాగజైన్లను ఆన్‌లైన్‌లో చదవండి'
                  : 'Read today\'s Telugu e-paper and monthly magazines online'}
              </p>
              {/* Social Links */}
              <div className="flex items-center gap-3 sm:gap-2 flex-wrap">
                {socialLinks.map((social, index) => {
                  const Icon = social.icon
                  return (
                    <a
                      key={social.label}
                      href={social.href}
                      target="_blank"
                      rel="noopener noreferrer"
                      aria-label={social.ariaLabel}
                      className="p-2 sm:p-2.5 rounded-lg bg-gray-100 hover:bg-gray-200 text-gray-600 hover:text-red-600 transition-all duration-300 hover:scale-110 hover:shadow-md touch-manipulation min-h-[44px] min-w-[44px] flex items-center justify-center"
                      style={{ animationDelay: `${index * 50}ms` }}
                    >
                      <Icon className="w-5 h-5 sm:w-6 sm:h-6 transition-transform duration-300 hover:rotate-12" />
                    </a>
                  )
                })}
              </div>
            </div>
          </div>

          {/* Quick Links */}
          <div className="animate-slide-up" style={{ animationDelay: '100ms' }}>
            <h3 className="text-sm font-semibold text-gray-800 mb-4 uppercase tracking-wide">
              {language === LanguageType.TELUGU ? 'ద్రుత లింక్‌లు' : 'Quick Links'}
            </h3>
            <ul className="space-y-3">
              {footerLinks.main.map((link, index) => {
                const Icon = link.icon
                return (
                  <li key={link.href} style={{ animationDelay: `${(index + 1) * 50}ms` }}>
                    <Link
                      href={link.href}
                      className="flex items-center gap-2 text-sm text-gray-600 hover:text-red-600 transition-all duration-300 hover:translate-x-1 touch-manipulation min-h-[44px] sm:min-h-[36px] group"
                    >
                      <Icon className="w-4 h-4 flex-shrink-0 transition-transform duration-300 group-hover:scale-110" />
                      <span>{link.label}</span>
                    </Link>
                  </li>
                )
              })}
            </ul>
          </div>

          {/* Legal Links */}
          <div className="animate-slide-up" style={{ animationDelay: '200ms' }}>
            <h3 className="text-sm font-semibold text-gray-800 mb-4 uppercase tracking-wide">
              {language === LanguageType.TELUGU ? 'చట్టపరమైన' : 'Legal'}
            </h3>
            <ul className="space-y-3">
              {footerLinks.legal.map((link, index) => (
                <li key={link.href} style={{ animationDelay: `${(index + 1) * 50}ms` }}>
                  <Link
                    href={link.href}
                    className="text-sm text-gray-600 hover:text-red-600 transition-all duration-300 hover:translate-x-1 touch-manipulation min-h-[44px] sm:min-h-[36px] flex items-center group"
                  >
                    <span className="group-hover:underline">{link.label}</span>
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          {/* Contact Section */}
          <div className="animate-slide-up" style={{ animationDelay: '300ms' }}>
            <h3 className="text-sm font-semibold text-gray-800 mb-4 uppercase tracking-wide">
              {language === LanguageType.TELUGU ? 'సంప్రదించండి' : 'Contact'}
            </h3>
            <ul className="space-y-3">
              <li>
                <a
                  href="mailto:samacharayogi@gmail.com"
                  className="flex items-center gap-2 text-sm text-gray-600 hover:text-red-600 transition-all duration-300 hover:translate-x-1 touch-manipulation min-h-[44px] sm:min-h-[36px] group"
                >
                  <Mail className="w-4 h-4 flex-shrink-0 transition-transform duration-300 group-hover:scale-110" />
                  <span className="break-all group-hover:underline">samacharayogi@gmail.com</span>
                </a>
              </li>
              <li className="text-sm text-gray-600 leading-relaxed">
                {language === LanguageType.TELUGU 
                  ? 'మాకు ఇమెయిల్ పంపండి మరియు మేము త్వరలో మీకు స్పందిస్తాము.'
                  : 'Send us an email and we\'ll get back to you soon.'}
              </li>
            </ul>
          </div>
        </div>

        {/* Bottom Bar */}
        <div className="mt-10 sm:mt-16 pt-8 sm:pt-10 border-t-2 border-gray-200">
          <div className="flex flex-col sm:flex-row items-center justify-between gap-4 sm:gap-0">
            <p className="text-xs sm:text-sm text-gray-500 text-center sm:text-left">
              {language === LanguageType.TELUGU 
                ? `© ${currentYear} సమాచార యోగి. అన్ని హక్కులు రక్షించబడ్డాయి.`
                : `© ${currentYear} Samachara Yogi. All rights reserved.`}
            </p>
            <div className="flex items-center gap-4 sm:gap-6 text-xs sm:text-sm text-gray-500">
              <Link
                href="/privacy"
                className="hover:text-red-600 transition-colors touch-manipulation min-h-[44px] sm:min-h-[36px] flex items-center"
              >
                {language === LanguageType.TELUGU ? 'గోప్యత' : 'Privacy'}
              </Link>
              <Link
                href="/terms"
                className="hover:text-red-600 transition-colors touch-manipulation min-h-[44px] sm:min-h-[36px] flex items-center"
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

