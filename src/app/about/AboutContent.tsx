'use client'

import { useLanguage } from '@/contexts/LanguageContext'
import { Language as LanguageType } from '@/types/language'
import { BookOpen, Users, Target, Heart, Newspaper, Award, Star, TrendingUp, Globe, Mail, MapPin, Phone, Clock } from 'lucide-react'
import Link from 'next/link'
import Image from 'next/image'

export default function AboutContent() {
  const { language: lang } = useLanguage()

  const content = {
    TELUGU: {
      tabs: {
        about: 'మా గురించి',
        founders: 'స్థాపకులు',
        team: 'బృందం',
      },
      about: {
        title: 'సమాచార యోగి గురించి',
        subtitle: 'తెలుగు సమాచారం యొక్క విశ్వసనీయ మూలం',
        description: 'సమాచార యోగి ఒక ప్రముఖ తెలుగు డిజిటల్ వార్తా ప్లాట్‌ఫారమ్, రోజువారీ ఈ-పేపర్ మరియు నెలవారీ మాగజైన్‌లను అందిస్తుంది. మేము తెలుగు ప్రజలకు అత్యుత్తమమైన, విశ్వసనీయమైన సమాచారాన్ని అందించడానికి కృషి చేస్తాము.',
        mission: {
          title: 'మా లక్ష్యం',
          description: 'తెలుగు ప్రజలకు నాణ్యమైన, నిజాయితీగా మరియు విశ్వసనీయమైన వార్తలు మరియు సమాచారాన్ని అందించడం మా లక్ష్యం. మేము ఈ-పేపర్ మరియు మాగజైన్ ద్వారా అసలైన, ఖచ్చితమైన సమాచారాన్ని అందరికీ అందుబాటులో ఉంచడానికి కృషి చేస్తాము.',
        },
        vision: {
          title: 'మా దృష్టి',
          description: 'ప్రపంచవ్యాప్తంగా తెలుగు వారికి అత్యంత విశ్వసనీయ డిజిటల్ వార్తా వేదికగా మారడం మా దృష్టి.',
        },
        values: [
          {
            icon: Heart,
            title: 'నిబద్ధత',
            description: 'మేము మా పాఠకులకు నిబద్ధతతో ఉంటాము మరియు అత్యుత్తమమైన కంటెంట్‌ను అందిస్తాము.',
          },
          {
            icon: Target,
            title: 'నాణ్యత',
            description: 'మేము మా కంటెంట్ యొక్క నాణ్యతను నిర్ధారిస్తాము మరియు మా పాఠకులకు విశ్వసనీయమైన సమాచారాన్ని అందిస్తాము.',
          },
          {
            icon: Users,
            title: 'సమాజం',
            description: 'మేము తెలుగు సమాజాన్ని బలోపేతం చేయడానికి మరియు సమాచారాన్ని అందరికీ అందుబాటులో ఉంచడానికి కృషి చేస్తాము.',
          },
        ],
      },
      founders: {
        title: 'మా స్థాపకులు',
        subtitle: 'సమాచార యోగి వెనుక ఉన్న దార్శనికులు',
      },
      team: {
        title: 'మా బృందం',
        subtitle: 'అంకితభావంతో పనిచేసే నిపుణులు',
      },
      contact: {
        title: 'మమ్మల్ని సంప్రదించండి',
        email: 'samacharayogi@gmail.com',
        address: 'హైదరాబాద్, తెలంగాణ, భారతదేశం',
        phone: '+91 94402 27802',
        hours: 'సోమ - శని: 9 AM - 6 PM',
      },
    },
    ENGLISH: {
      tabs: {
        about: 'About Us',
        founders: 'Founders',
        team: 'Team',
      },
      about: {
        title: 'About Samachara Yogi',
        subtitle: 'Your trusted source for Telugu news and information',
        description: 'Samachara Yogi is a leading Telugu digital news platform, providing daily e-papers and monthly magazines. We strive to deliver the best, most reliable information to Telugu-speaking people worldwide.',
        mission: {
          title: 'Our Mission',
          description: 'Our mission is to deliver quality, authentic, and reliable news and information to Telugu-speaking people. We are committed to providing real, accurate information through our e-papers and magazines, making trustworthy news accessible to everyone.',
        },
        vision: {
          title: 'Our Vision',
          description: 'To become the most trusted digital news platform for Telugu speakers worldwide.',
        },
        values: [
          {
            icon: Heart,
            title: 'Commitment',
            description: 'We are committed to our readers and provide the best content.',
          },
          {
            icon: Target,
            title: 'Quality',
            description: 'We ensure the quality of our content and provide reliable information to our readers.',
          },
          {
            icon: Users,
            title: 'Community',
            description: 'We work to strengthen the Telugu community and make information accessible to everyone.',
          },
        ],
      },
      founders: {
        title: 'Our Founders',
        subtitle: 'The visionaries behind Samachara Yogi',
      },
      team: {
        title: 'Our Team',
        subtitle: 'Dedicated experts working for you',
      },
      contact: {
        title: 'Get in Touch',
        email: 'samacharayogi@gmail.com',
        address: 'Hyderabad, Telangana, India',
        phone: '+91 94402 27802',
        hours: 'Mon - Sat: 9 AM - 6 PM',
      },
    },
  }

  const t = content[lang]

  // Founders data
  const founders = [
    {
      name: 'Dr. P. Krishnamachary',
      role: lang === LanguageType.TELUGU ? 'వ్యవస్థాపకుడు, ప్రధాన ప్రచురణకర్త మరియు సంపాదకుడు' : 'Founder, Chief Publisher and Editor',
      image: '/Founder.jpeg',
      description: lang === LanguageType.TELUGU 
        ? 'తెలుగు జర్నలిజంలో 20+ సంవత్సరాల అనుభవం. డిజిటల్ మీడియా మరియు వార్తా పత్రికల రంగంలో నిపుణుడు.' 
        : '20+ years of experience in Telugu journalism. Expert in digital media and newspaper industry.',
      achievements: lang === LanguageType.TELUGU 
        ? ['ప్రముఖ పత్రికలలో సంపాదకుడు', 'అనేక అవార్డులు పొందినవారు', 'డిజిటల్ మీడియా పయనీర్']
        : ['Editor at leading publications', 'Award-winning journalist', 'Digital media pioneer'],
    },
    {
      name: 'Poloju Durga Prasad Chary',
      role: lang === LanguageType.TELUGU ? 'CEO మరియు CTO' : 'CEO and CTO',
      image: '/CEO and CTO.png',
      description: lang === LanguageType.TELUGU 
        ? 'డిజిటల్ మీడియా మరియు టెక్నాలజీ నిపుణుడు. వెబ్ డెవలప్‌మెంట్ మరియు సాఫ్ట్‌వేర్ ఆర్కిటెక్చర్‌లో 2 సంవత్సరాల అనుభవం.' 
        : 'Expert in digital media and technology. 2 years of experience in web development and software architecture.',
      achievements: lang === LanguageType.TELUGU 
        ? ['టెక్ స్టార్టప్‌ల స్థాపకుడు', 'స్కేలబుల్ సిస్టమ్‌ల నిర్మాణం', 'ఇన్నోవేటివ్ సొల్యూషన్‌లు']
        : ['Tech startup founder', 'Built scalable systems', 'Innovative solutions'],
    },
  ]

  // Team data
  const team = [
    { 
      name: lang === LanguageType.TELUGU ? 'ఎడిటర్' : 'Editor', 
      role: lang === LanguageType.TELUGU ? 'ప్రధాన సంపాదకుడు' : 'Chief Editor', 
      icon: BookOpen,
      description: lang === LanguageType.TELUGU ? 'కంటెంట్ నాణ్యత మరియు సంపాదకీయ నిర్ణయాలు' : 'Content quality and editorial decisions',
    },
    { 
      name: lang === LanguageType.TELUGU ? 'డిజైనర్' : 'Designer', 
      role: lang === LanguageType.TELUGU ? 'క్రియేటివ్ డైరెక్టర్' : 'Creative Director', 
      icon: Star,
      description: lang === LanguageType.TELUGU ? 'విజువల్ డిజైన్ మరియు బ్రాండ్ ఐడెంటిటీ' : 'Visual design and brand identity',
    },
    { 
      name: lang === LanguageType.TELUGU ? 'డెవలపర్' : 'Developer', 
      role: lang === LanguageType.TELUGU ? 'టెక్ లీడ్' : 'Tech Lead', 
      icon: Globe,
      description: lang === LanguageType.TELUGU ? 'ప్లాట్‌ఫారమ్ డెవలప్‌మెంట్ మరియు టెక్నికల్ ఆపరేషన్‌లు' : 'Platform development and technical operations',
    },
    { 
      name: lang === LanguageType.TELUGU ? 'రిపోర్టర్' : 'Reporter', 
      role: lang === LanguageType.TELUGU ? 'సీనియర్ రిపోర్టర్' : 'Senior Reporter', 
      icon: Newspaper,
      description: lang === LanguageType.TELUGU ? 'వార్తా సేకరణ మరియు రిపోర్టింగ్' : 'News gathering and reporting',
    },
  ]

  return (
    <div className="space-y-8 sm:space-y-10">
      {/* Hero Section */}
      <section className="text-center py-8 sm:py-10 pb-6 sm:pb-8">
        <h1 className={`text-3xl sm:text-4xl lg:text-5xl font-bold mb-3 font-serif ${lang === LanguageType.TELUGU ? 'telugu' : ''}`} style={{ color: 'var(--heading)' }}>
          {t.about.title}
        </h1>
        <p className="text-base sm:text-lg max-w-2xl mx-auto font-sans leading-relaxed" style={{ color: 'var(--warm-600)' }}>
          {t.about.subtitle}
        </p>
      </section>

      {/* About Us Section */}
      <div className="space-y-10 animate-fade-in">
            {/* Description */}
            <div className="card-warm p-6 sm:p-8">
              <p className={`text-base sm:text-lg leading-relaxed font-sans ${lang === LanguageType.TELUGU ? 'telugu' : ''}`} style={{ color: 'var(--warm-700)' }}>
                {t.about.description}
              </p>
            </div>

            {/* Mission & Vision */}
            <div className="grid md:grid-cols-2 gap-6 lg:gap-8">
              <div className="card-warm p-6 sm:p-8 animate-slide-up">
                <div className="flex items-center gap-3 mb-4">
                  <div className="p-3 rounded-xl" style={{ background: 'linear-gradient(135deg, var(--accent-red) 0%, var(--accent-red-hover) 100%)' }}>
                    <Target className="w-6 h-6 text-white" />
                  </div>
                  <h2 className={`text-xl sm:text-2xl font-bold font-serif ${lang === LanguageType.TELUGU ? 'telugu' : ''}`} style={{ color: 'var(--heading)' }}>
                    {t.about.mission.title}
                  </h2>
                </div>
                <p className={`font-sans leading-relaxed ${lang === LanguageType.TELUGU ? 'telugu' : ''}`} style={{ color: 'var(--warm-600)' }}>
                  {t.about.mission.description}
                </p>
              </div>
              <div className="card-warm p-6 sm:p-8 animate-slide-up" style={{ animationDelay: '100ms' }}>
                <div className="flex items-center gap-3 mb-4">
                  <div className="p-3 rounded-xl" style={{ background: 'linear-gradient(135deg, var(--accent-orange) 0%, #b45309 100%)' }}>
                    <Globe className="w-6 h-6 text-white" />
                  </div>
                  <h2 className={`text-xl sm:text-2xl font-bold font-serif ${lang === LanguageType.TELUGU ? 'telugu' : ''}`} style={{ color: 'var(--heading)' }}>
                    {t.about.vision.title}
                  </h2>
                </div>
                <p className={`font-sans leading-relaxed ${lang === LanguageType.TELUGU ? 'telugu' : ''}`} style={{ color: 'var(--warm-600)' }}>
                  {t.about.vision.description}
                </p>
              </div>
            </div>

            {/* Values */}
            <div>
              <div className="text-center mb-8">
                <h2 className={`text-2xl sm:text-3xl font-bold mb-3 font-serif accent-underline inline-block ${lang === LanguageType.TELUGU ? 'telugu' : ''}`} style={{ color: 'var(--heading)' }}>
                  {lang === LanguageType.TELUGU ? 'మా విలువలు' : 'Our Values'}
                </h2>
              </div>
              <div className="grid md:grid-cols-3 gap-6">
                {t.about.values.map((value, index) => {
                  const Icon = value.icon
                  return (
                    <div
                      key={index}
                      className="card-warm p-6 text-center animate-slide-up"
                      style={{ animationDelay: `${index * 100}ms` }}
                    >
                      <div className="w-16 h-16 mx-auto mb-4 rounded-2xl flex items-center justify-center" style={{ background: 'rgba(196, 30, 58, 0.1)' }}>
                        <Icon className="w-8 h-8" style={{ color: 'var(--accent-red)' }} />
                      </div>
                      <h3 className={`text-lg font-semibold mb-2 font-serif ${lang === LanguageType.TELUGU ? 'telugu' : ''}`} style={{ color: 'var(--heading)' }}>
                        {value.title}
                      </h3>
                      <p className={`text-sm font-sans leading-relaxed ${lang === LanguageType.TELUGU ? 'telugu' : ''}`} style={{ color: 'var(--warm-600)' }}>
                        {value.description}
                      </p>
                    </div>
                  )
                })}
              </div>
            </div>

            {/* Contact Info */}
            <div className="card-warm p-6 sm:p-8">
              <h2 className={`text-xl sm:text-2xl font-bold mb-6 font-serif ${lang === LanguageType.TELUGU ? 'telugu' : ''}`} style={{ color: 'var(--heading)' }}>
                {t.contact.title}
              </h2>
              <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4">
                <div className="flex items-start gap-3">
                  <Mail className="w-5 h-5 flex-shrink-0 mt-1" style={{ color: 'var(--accent-red)' }} />
                  <div>
                    <p className="text-xs font-sans mb-1" style={{ color: 'var(--warm-500)' }}>{lang === LanguageType.TELUGU ? 'ఇమెయిల్' : 'Email'}</p>
                    <a href={`mailto:${t.contact.email}`} className="text-sm font-sans hover:text-brand-red transition-colors" style={{ color: 'var(--warm-700)' }}>
                      {t.contact.email}
                    </a>
                  </div>
                </div>
                <div className="flex items-start gap-3">
                  <MapPin className="w-5 h-5 flex-shrink-0 mt-1" style={{ color: 'var(--accent-red)' }} />
                  <div>
                    <p className="text-xs font-sans mb-1" style={{ color: 'var(--warm-500)' }}>{lang === LanguageType.TELUGU ? 'చిరునామా' : 'Address'}</p>
                    <p className={`text-sm font-sans ${lang === LanguageType.TELUGU ? 'telugu' : ''}`} style={{ color: 'var(--warm-700)' }}>
                      {t.contact.address}
                    </p>
                  </div>
                </div>
                <div className="flex items-start gap-3">
                  <Phone className="w-5 h-5 flex-shrink-0 mt-1" style={{ color: 'var(--accent-red)' }} />
                  <div>
                    <p className="text-xs font-sans mb-1" style={{ color: 'var(--warm-500)' }}>{lang === LanguageType.TELUGU ? 'ఫోన్' : 'Phone'}</p>
                    <a href={`tel:${t.contact.phone.replace(/\s/g, '')}`} className="text-sm font-sans" style={{ color: 'var(--warm-700)' }}>
                      {t.contact.phone}
                    </a>
                  </div>
                </div>
                <div className="flex items-start gap-3">
                  <Clock className="w-5 h-5 flex-shrink-0 mt-1" style={{ color: 'var(--accent-red)' }} />
                  <div>
                    <p className="text-xs font-sans mb-1" style={{ color: 'var(--warm-500)' }}>{lang === LanguageType.TELUGU ? 'పని గంటలు' : 'Hours'}</p>
                    <p className={`text-sm font-sans ${lang === LanguageType.TELUGU ? 'telugu' : ''}`} style={{ color: 'var(--warm-700)' }}>
                      {t.contact.hours}
                    </p>
                  </div>
                </div>
              </div>
            </div>
          </div>

      {/* Founders Section */}
      <section className="space-y-8 animate-fade-in">
        <div className="text-center mb-8">
          <h2 className={`text-2xl sm:text-3xl font-bold mb-2 font-serif ${lang === LanguageType.TELUGU ? 'telugu' : ''}`} style={{ color: 'var(--heading)' }}>
            {t.founders.title}
          </h2>
          <p className="font-sans" style={{ color: 'var(--warm-500)' }}>{t.founders.subtitle}</p>
        </div>
        <div className="grid md:grid-cols-2 gap-6 lg:gap-8 max-w-5xl mx-auto">
          {founders.map((founder, index) => (
            <div key={index} className="card-warm p-6 sm:p-8 animate-slide-up" style={{ animationDelay: `${index * 100}ms` }}>
              <div className="flex items-start gap-4 mb-4">
                <div className="w-20 h-20 rounded-full flex items-center justify-center flex-shrink-0 overflow-hidden bg-warm-200">
                  <Image
                    src={founder.image}
                    alt={founder.name}
                    width={80}
                    height={80}
                    className="w-full h-full object-cover rounded-full"
                    unoptimized
                  />
                </div>
                <div className="flex-1">
                  <h3 className={`text-xl font-semibold mb-1 font-serif ${lang === LanguageType.TELUGU ? 'telugu' : ''}`} style={{ color: 'var(--heading)' }}>
                    {founder.name}
                  </h3>
                  <p className="text-sm font-sans mb-3" style={{ color: 'var(--accent-red)' }}>{founder.role}</p>
                </div>
              </div>
              <p className={`text-sm font-sans leading-relaxed mb-4 ${lang === LanguageType.TELUGU ? 'telugu' : ''}`} style={{ color: 'var(--warm-600)' }}>
                {founder.description}
              </p>
              <div className="space-y-2">
                {founder.achievements.map((achievement, idx) => (
                  <div key={idx} className="flex items-center gap-2">
                    <Award className="w-4 h-4 flex-shrink-0" style={{ color: 'var(--accent-orange)' }} />
                    <p className={`text-xs font-sans ${lang === LanguageType.TELUGU ? 'telugu' : ''}`} style={{ color: 'var(--warm-600)' }}>
                      {achievement}
                    </p>
                  </div>
                ))}
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Team Section */}
      <section className="space-y-8 animate-fade-in">
        <div className="text-center mb-8">
          <h2 className={`text-2xl sm:text-3xl font-bold mb-2 font-serif ${lang === LanguageType.TELUGU ? 'telugu' : ''}`} style={{ color: 'var(--heading)' }}>
            {t.team.title}
          </h2>
          <p className="font-sans" style={{ color: 'var(--warm-500)' }}>{t.team.subtitle}</p>
        </div>
        <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-6">
          {team.map((member, index) => {
            const Icon = member.icon
            return (
              <div key={index} className="card-warm p-5 text-center animate-scale-in" style={{ animationDelay: `${index * 50}ms` }}>
                <div className="w-16 h-16 mx-auto mb-4 rounded-2xl flex items-center justify-center" style={{ background: 'var(--warm-100)' }}>
                  <Icon className="w-8 h-8" style={{ color: 'var(--accent-red)' }} />
                </div>
                <h3 className={`text-base font-semibold mb-1 font-sans ${lang === LanguageType.TELUGU ? 'telugu' : ''}`} style={{ color: 'var(--heading)' }}>
                  {member.name}
                </h3>
                <p className={`text-sm font-sans mb-2 ${lang === LanguageType.TELUGU ? 'telugu' : ''}`} style={{ color: 'var(--accent-red)' }}>
                  {member.role}
                </p>
                <p className={`text-xs font-sans ${lang === LanguageType.TELUGU ? 'telugu' : ''}`} style={{ color: 'var(--warm-500)' }}>
                  {member.description}
                </p>
              </div>
            )
          })}
        </div>
      </section>

      {/* CTA Section */}
      <section className="card-warm p-8 sm:p-10 lg:p-12 text-center animate-fade-in" style={{ background: 'linear-gradient(135deg, var(--accent-red) 0%, var(--accent-red-hover) 100%)' }}>
        <h2 className={`text-2xl sm:text-3xl font-bold mb-3 text-white font-serif ${lang === LanguageType.TELUGU ? 'telugu' : ''}`}>
          {lang === LanguageType.TELUGU ? 'ఇప్పుడే చదవడం ప్రారంభించండి' : 'Start Reading Now'}
        </h2>
        <p className="text-white/80 mb-8 font-sans">
          {lang === LanguageType.TELUGU ? 'మా తాజా కంటెంట్‌ను అన్వేషించండి' : 'Explore our latest content'}
        </p>
        <div className="flex flex-col sm:flex-row items-center justify-center gap-4">
          <Link
            href="/epaper"
            className="flex items-center gap-2 px-6 py-3 rounded-xl font-sans font-medium transition-all duration-300 hover:scale-105 hover:shadow-lg min-w-[160px] justify-center"
            style={{ background: 'white', color: 'var(--accent-red)' }}
          >
            <Newspaper className="w-5 h-5" />
            <span>{lang === LanguageType.TELUGU ? 'నేటి సంచిక' : "Today's Edition"}</span>
          </Link>
          <Link
            href="/magazine"
            className="flex items-center gap-2 px-6 py-3 rounded-xl font-sans font-medium transition-all duration-300 hover:scale-105 min-w-[160px] justify-center"
            style={{ background: 'rgba(255,255,255,0.2)', color: 'white', border: '1px solid rgba(255,255,255,0.3)' }}
          >
            <BookOpen className="w-5 h-5" />
            <span>{lang === LanguageType.TELUGU ? 'మాగజైన్' : 'Magazine'}</span>
          </Link>
          <Link
            href="/search"
            className="flex items-center gap-2 px-6 py-3 rounded-xl font-sans font-medium transition-all duration-300 hover:scale-105 min-w-[160px] justify-center"
            style={{ background: 'rgba(255,255,255,0.2)', color: 'white', border: '1px solid rgba(255,255,255,0.3)' }}
          >
            <TrendingUp className="w-5 h-5" />
            <span>{lang === LanguageType.TELUGU ? 'ఆర్కైవ్' : 'Archive'}</span>
          </Link>
        </div>
      </section>
    </div>
  )
}

