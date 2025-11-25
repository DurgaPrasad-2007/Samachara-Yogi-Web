import { getLanguage } from '@/lib/get-language'
import { Language as LanguageType } from '@/types/language'
import { BookOpen, Users, Target, Heart, Newspaper, Award, Calendar, ArrowRight, Star, TrendingUp, Globe } from 'lucide-react'
import Link from 'next/link'
import { Breadcrumbs } from '@/components/Breadcrumbs'
import { AboutPageNavigation } from '@/components/AboutPageNavigation'
import { SocialShare } from '@/components/SocialShare'
import type { Metadata } from 'next'

const baseUrl = process.env.NEXT_PUBLIC_SITE_URL || 'https://www.samacharayogi.in'

export const metadata: Metadata = {
  title: 'About Us - Samachara Yogi',
  description: 'Learn about Samachara Yogi - Your trusted source for Telugu news and information. Discover our mission, vision, founders, and team dedicated to bringing you the best e-paper and magazine content.',
  keywords: [
    'About Samachara Yogi',
    'Telugu news platform',
    'Telugu e-paper',
    'Telugu magazine',
    'Samachara Yogi founders',
    'Telugu journalism',
    'Telugu news website',
  ],
  openGraph: {
    title: 'About Us - Samachara Yogi',
    description: 'Your trusted source for Telugu news and information. Learn about our mission, vision, and team.',
    url: `${baseUrl}/about`,
    type: 'website',
  },
  alternates: {
    canonical: `${baseUrl}/about`,
  },
}

export default async function AboutPage() {
  const lang = await getLanguage()

  const content = {
    TELUGU: {
      title: 'మా గురించి',
      subtitle: 'తెలుగు సమాచారం యొక్క విశ్వసనీయ మూలం',
      mission: {
        title: 'మా లక్ష్యం',
        description: 'తెలుగు ప్రజలకు అత్యుత్తమమైన ఈ-పేపర్ మరియు మాగజైన్ కంటెంట్‌ను అందించడం మా లక్ష్యం. మేము సమాచారాన్ని అందరికీ అందుబాటులో ఉంచడానికి కృషి చేస్తాము.',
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
      features: [
        {
          icon: Newspaper,
          title: 'నేటి ఈ-పేపర్',
          description: 'రోజువారీ తెలుగు ఈ-పేపర్‌ను ఆన్‌లైన్‌లో చదవండి.',
        },
        {
          icon: BookOpen,
          title: 'మాగజైన్‌లు',
          description: 'నెలవారీ మాగజైన్‌లను ఆన్‌లైన్‌లో అనుభవించండి.',
        },
        {
          icon: Award,
          title: 'నాణ్యమైన కంటెంట్',
          description: 'మేము అత్యుత్తమమైన మరియు విశ్వసనీయమైన కంటెంట్‌ను అందిస్తాము.',
        },
      ],
      founders: {
        title: 'మా స్థాపకులు',
        subtitle: 'సమాచార యోగి వెనుక ఉన్న దార్శనికులు',
      },
      team: {
        title: 'మా బృందం',
        subtitle: 'అంకితభావంతో పనిచేసే నిపుణులు',
      },
      timeline: {
        title: 'మా ప్రయాణం',
        subtitle: 'సమాచార యోగి యొక్క మైలురాళ్లు',
      },
      milestones: {
        title: 'సాధనలు',
        readers: 'పాఠకులు',
        editions: 'సంచికలు',
        years: 'సంవత్సరాలు',
        articles: 'వ్యాసాలు',
      },
      cta: {
        title: 'ఇప్పుడే చదవడం ప్రారంభించండి',
        subtitle: 'మా తాజా కంటెంట్‌ను అన్వేషించండి',
        todayEdition: 'నేటి సంచిక',
        magazine: 'మాగజైన్',
        archive: 'ఆర్కైవ్',
      },
      contact: {
        title: 'మమ్మల్ని సంప్రదించండి',
        description: 'మాకు ఇమెయిల్ పంపండి మరియు మేము త్వరలో మీకు స్పందిస్తాము.',
      },
    },
    ENGLISH: {
      title: 'About Us',
      subtitle: 'Your trusted source for Telugu news and information',
      mission: {
        title: 'Our Mission',
        description: 'Our mission is to provide the best e-paper and magazine content to Telugu people. We strive to make information accessible to everyone.',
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
      features: [
        {
          icon: Newspaper,
          title: 'Today\'s E-paper',
          description: 'Read daily Telugu e-paper online.',
        },
        {
          icon: BookOpen,
          title: 'Magazines',
          description: 'Experience monthly magazines online.',
        },
        {
          icon: Award,
          title: 'Quality Content',
          description: 'We provide the best and most reliable content.',
        },
      ],
      founders: {
        title: 'Our Founders',
        subtitle: 'The visionaries behind Samachara Yogi',
      },
      team: {
        title: 'Our Team',
        subtitle: 'Dedicated experts working for you',
      },
      timeline: {
        title: 'Our Journey',
        subtitle: 'Milestones of Samachara Yogi',
      },
      milestones: {
        title: 'Achievements',
        readers: 'Readers',
        editions: 'Editions',
        years: 'Years',
        articles: 'Articles',
      },
      cta: {
        title: 'Start Reading Now',
        subtitle: 'Explore our latest content',
        todayEdition: "Today's Edition",
        magazine: 'Magazine',
        archive: 'Archive',
      },
      contact: {
        title: 'Get in Touch',
        description: 'Send us an email and we\'ll get back to you soon.',
      },
    },
  }

  const t = content[lang]

  // Founders data
  const founders = [
    {
      name: lang === LanguageType.TELUGU ? 'వ్యవస్థాపకుడు 1' : 'Founder 1',
      role: lang === LanguageType.TELUGU ? 'వ్యవస్థాపకుడు & CEO' : 'Founder & CEO',
      description: lang === LanguageType.TELUGU 
        ? 'తెలుగు జర్నలిజంలో 20+ సంవత్సరాల అనుభవం' 
        : '20+ years of experience in Telugu journalism',
    },
    {
      name: lang === LanguageType.TELUGU ? 'వ్యవస్థాపకుడు 2' : 'Founder 2',
      role: lang === LanguageType.TELUGU ? 'సహ-వ్యవస్థాపకుడు & CTO' : 'Co-Founder & CTO',
      description: lang === LanguageType.TELUGU 
        ? 'డిజిటల్ మీడియా మరియు టెక్నాలజీ నిపుణుడు' 
        : 'Expert in digital media and technology',
    },
  ]

  // Team data
  const team = [
    { name: lang === LanguageType.TELUGU ? 'ఎడిటర్' : 'Editor', role: lang === LanguageType.TELUGU ? 'ప్రధాన సంపాదకుడు' : 'Chief Editor', icon: BookOpen },
    { name: lang === LanguageType.TELUGU ? 'డిజైనర్' : 'Designer', role: lang === LanguageType.TELUGU ? 'క్రియేటివ్ డైరెక్టర్' : 'Creative Director', icon: Star },
    { name: lang === LanguageType.TELUGU ? 'డెవలపర్' : 'Developer', role: lang === LanguageType.TELUGU ? 'టెక్ లీడ్' : 'Tech Lead', icon: Globe },
    { name: lang === LanguageType.TELUGU ? 'రిపోర్టర్' : 'Reporter', role: lang === LanguageType.TELUGU ? 'సీనియర్ రిపోర్టర్' : 'Senior Reporter', icon: Newspaper },
  ]

  // Timeline data
  const timeline = [
    {
      year: '2024',
      title: lang === LanguageType.TELUGU ? 'ప్రారంభం' : 'Launch',
      description: lang === LanguageType.TELUGU 
        ? 'సమాచార యోగి అధికారికంగా ప్రారంభించబడింది' 
        : 'Samachara Yogi officially launched',
    },
    {
      year: '2024',
      title: lang === LanguageType.TELUGU ? 'మొదటి మాగజైన్' : 'First Magazine',
      description: lang === LanguageType.TELUGU 
        ? 'మా మొదటి నెలవారీ మాగజైన్ విడుదల' 
        : 'Released our first monthly magazine',
    },
    {
      year: '2024',
      title: lang === LanguageType.TELUGU ? 'డిజిటల్ విస్తరణ' : 'Digital Expansion',
      description: lang === LanguageType.TELUGU 
        ? 'మొబైల్-ఫ్రెండ్లీ ప్లాట్‌ఫారమ్ ప్రారంభం' 
        : 'Launched mobile-friendly platform',
    },
    {
      year: '2025',
      title: lang === LanguageType.TELUGU ? 'సమాజ వృద్ధి' : 'Community Growth',
      description: lang === LanguageType.TELUGU 
        ? 'వేలమంది రోజువారీ పాఠకులను చేరుకుంది' 
        : 'Reached thousands of daily readers',
    },
  ]

  const pageUrl = `${baseUrl}/about`
  const pageTitle = t.title

  return (
    <div className="relative">
      {/* Table of Contents Navigation */}
      <AboutPageNavigation />

      {/* Main Content with left margin for TOC on desktop */}
      <div className="space-y-16 sm:space-y-20 lg:space-y-24 sm:ml-64">
        {/* Breadcrumbs */}
        <Breadcrumbs items={[
          { label: lang === LanguageType.TELUGU ? 'మా గురించి' : 'About Us', href: '/about' }
        ]} />

        {/* Social Share */}
        <div className="flex justify-end mb-4">
          <SocialShare url={pageUrl} title={pageTitle} description={t.subtitle} />
        </div>

      {/* Hero Section */}
      <section id="hero" className="relative text-center py-12 sm:py-16 animate-fade-in -mx-4 sm:-mx-6 lg:-mx-8 px-4 sm:px-6 lg:px-8 rounded-3xl overflow-hidden" style={{ background: 'linear-gradient(135deg, var(--warm-100) 0%, var(--surface) 50%, var(--accent-orange-light) 100%)' }}>
        <div className="absolute inset-0 opacity-20" style={{ backgroundImage: 'radial-gradient(circle at 30% 70%, var(--accent-red) 0%, transparent 50%), radial-gradient(circle at 70% 30%, var(--accent-orange) 0%, transparent 50%)' }} />
        <div className="relative z-10">
          <h1 className={`text-4xl sm:text-5xl lg:text-6xl font-bold mb-4 font-serif ${lang === LanguageType.TELUGU ? 'telugu' : ''}`} style={{ background: 'linear-gradient(135deg, var(--accent-red) 0%, var(--accent-orange) 50%, var(--accent-red) 100%)', WebkitBackgroundClip: 'text', WebkitTextFillColor: 'transparent', backgroundClip: 'text' }}>
            {t.title}
          </h1>
          <p className="text-lg sm:text-xl max-w-2xl mx-auto font-sans" style={{ color: 'var(--warm-600)' }}>
            {t.subtitle}
          </p>
        </div>
      </section>

      {/* Mission & Vision */}
      <section id="mission-vision" className="grid md:grid-cols-2 gap-6 lg:gap-8 scroll-mt-24">
        <div className="card-warm p-6 sm:p-8 animate-slide-up">
          <div className="flex items-center gap-3 mb-4">
            <div className="p-3 rounded-xl" style={{ background: 'linear-gradient(135deg, var(--accent-red) 0%, var(--accent-red-hover) 100%)' }}>
              <Target className="w-6 h-6 text-white" />
            </div>
            <h2 className={`text-xl sm:text-2xl font-bold font-serif ${lang === LanguageType.TELUGU ? 'telugu' : ''}`} style={{ color: 'var(--heading)' }}>
              {t.mission.title}
            </h2>
          </div>
          <p className={`font-sans leading-relaxed ${lang === LanguageType.TELUGU ? 'telugu' : ''}`} style={{ color: 'var(--warm-600)' }}>
            {t.mission.description}
          </p>
        </div>
        <div className="card-warm p-6 sm:p-8 animate-slide-up" style={{ animationDelay: '100ms' }}>
          <div className="flex items-center gap-3 mb-4">
            <div className="p-3 rounded-xl" style={{ background: 'linear-gradient(135deg, var(--accent-orange) 0%, #b45309 100%)' }}>
              <Globe className="w-6 h-6 text-white" />
            </div>
            <h2 className={`text-xl sm:text-2xl font-bold font-serif ${lang === LanguageType.TELUGU ? 'telugu' : ''}`} style={{ color: 'var(--heading)' }}>
              {t.vision.title}
            </h2>
          </div>
          <p className={`font-sans leading-relaxed ${lang === LanguageType.TELUGU ? 'telugu' : ''}`} style={{ color: 'var(--warm-600)' }}>
            {t.vision.description}
          </p>
        </div>
      </section>

      {/* Values Section */}
      <section id="values" className="scroll-mt-24">
        <div className="text-center mb-10">
          <h2 className={`text-2xl sm:text-3xl font-bold mb-3 font-serif accent-underline inline-block ${lang === LanguageType.TELUGU ? 'telugu' : ''}`} style={{ color: 'var(--heading)' }}>
            {lang === LanguageType.TELUGU ? 'మా విలువలు' : 'Our Values'}
          </h2>
        </div>
        <div className="grid md:grid-cols-3 gap-6">
          {t.values.map((value, index) => {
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
      </section>

      {/* Founders Section */}
      <section id="founders" className="py-12 -mx-4 sm:-mx-6 lg:-mx-8 px-4 sm:px-6 lg:px-8 rounded-3xl scroll-mt-24" style={{ background: 'var(--warm-100)' }}>
        <div className="text-center mb-10">
          <h2 className={`text-2xl sm:text-3xl font-bold mb-2 font-serif ${lang === LanguageType.TELUGU ? 'telugu' : ''}`} style={{ color: 'var(--heading)' }}>
            {t.founders.title}
          </h2>
          <p className="font-sans" style={{ color: 'var(--warm-500)' }}>{t.founders.subtitle}</p>
        </div>
        <div className="grid sm:grid-cols-2 gap-6 max-w-3xl mx-auto">
          {founders.map((founder, index) => (
            <div key={index} className="card-warm p-6 text-center animate-slide-up" style={{ animationDelay: `${index * 100}ms` }}>
              <div className="w-20 h-20 mx-auto mb-4 rounded-full flex items-center justify-center" style={{ background: 'linear-gradient(135deg, var(--warm-200) 0%, var(--warm-300) 100%)' }}>
                <Users className="w-10 h-10" style={{ color: 'var(--warm-500)' }} />
              </div>
              <h3 className={`text-lg font-semibold mb-1 font-serif ${lang === LanguageType.TELUGU ? 'telugu' : ''}`} style={{ color: 'var(--heading)' }}>
                {founder.name}
              </h3>
              <p className="text-sm font-sans mb-2" style={{ color: 'var(--accent-red)' }}>{founder.role}</p>
              <p className={`text-sm font-sans ${lang === LanguageType.TELUGU ? 'telugu' : ''}`} style={{ color: 'var(--warm-600)' }}>
                {founder.description}
              </p>
            </div>
          ))}
        </div>
      </section>

      {/* Team Section */}
      <section id="team" className="scroll-mt-24">
        <div className="text-center mb-10">
          <h2 className={`text-2xl sm:text-3xl font-bold mb-2 font-serif ${lang === LanguageType.TELUGU ? 'telugu' : ''}`} style={{ color: 'var(--heading)' }}>
            {t.team.title}
          </h2>
          <p className="font-sans" style={{ color: 'var(--warm-500)' }}>{t.team.subtitle}</p>
        </div>
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
          {team.map((member, index) => {
            const Icon = member.icon
            return (
              <div key={index} className="card-warm p-4 text-center animate-scale-in" style={{ animationDelay: `${index * 50}ms` }}>
                <div className="w-12 h-12 mx-auto mb-3 rounded-xl flex items-center justify-center" style={{ background: 'var(--warm-100)' }}>
                  <Icon className="w-6 h-6" style={{ color: 'var(--warm-500)' }} />
                </div>
                <h3 className={`text-sm font-semibold mb-0.5 font-sans ${lang === LanguageType.TELUGU ? 'telugu' : ''}`} style={{ color: 'var(--heading)' }}>
                  {member.name}
                </h3>
                <p className={`text-xs font-sans ${lang === LanguageType.TELUGU ? 'telugu' : ''}`} style={{ color: 'var(--warm-500)' }}>
                  {member.role}
                </p>
              </div>
            )
          })}
        </div>
      </section>

      {/* Timeline Section */}
      <section id="timeline" className="py-12 -mx-4 sm:-mx-6 lg:-mx-8 px-4 sm:px-6 lg:px-8 rounded-3xl scroll-mt-24" style={{ background: 'linear-gradient(135deg, var(--surface) 0%, var(--warm-50) 100%)' }}>
        <div className="text-center mb-10">
          <h2 className={`text-2xl sm:text-3xl font-bold mb-2 font-serif ${lang === LanguageType.TELUGU ? 'telugu' : ''}`} style={{ color: 'var(--heading)' }}>
            {t.timeline.title}
          </h2>
          <p className="font-sans" style={{ color: 'var(--warm-500)' }}>{t.timeline.subtitle}</p>
        </div>
        <div className="max-w-2xl mx-auto">
          <div className="relative">
            {/* Timeline line */}
            <div className="absolute left-4 sm:left-6 top-0 bottom-0 w-0.5" style={{ background: 'linear-gradient(to bottom, var(--accent-red), var(--accent-orange))' }} />
            
            {timeline.map((item, index) => (
              <div key={index} className="relative pl-12 sm:pl-16 pb-8 last:pb-0 animate-slide-up" style={{ animationDelay: `${index * 100}ms` }}>
                {/* Timeline dot */}
                <div className="absolute left-2 sm:left-4 w-4 h-4 rounded-full border-2" style={{ background: 'var(--surface)', borderColor: 'var(--accent-red)' }} />
                
                <div className="card-warm p-4 sm:p-5">
                  <div className="flex items-center gap-2 mb-2">
                    <span className="badge badge-red">{item.year}</span>
                    <h3 className={`font-semibold font-serif ${lang === LanguageType.TELUGU ? 'telugu' : ''}`} style={{ color: 'var(--heading)' }}>
                      {item.title}
                    </h3>
                  </div>
                  <p className={`text-sm font-sans ${lang === LanguageType.TELUGU ? 'telugu' : ''}`} style={{ color: 'var(--warm-600)' }}>
                    {item.description}
                  </p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Milestones / Stats Section */}
      <section id="milestones" className="scroll-mt-24">
        <div className="text-center mb-10">
          <h2 className={`text-2xl sm:text-3xl font-bold mb-2 font-serif accent-underline inline-block ${lang === LanguageType.TELUGU ? 'telugu' : ''}`} style={{ color: 'var(--heading)' }}>
            {t.milestones.title}
          </h2>
        </div>
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
          {[
            { value: '10K+', label: t.milestones.readers, icon: Users },
            { value: '100+', label: t.milestones.editions, icon: Newspaper },
            { value: '1+', label: t.milestones.years, icon: Calendar },
            { value: '500+', label: t.milestones.articles, icon: BookOpen },
          ].map((stat, index) => {
            const Icon = stat.icon
            return (
              <div key={index} className="card-warm p-5 text-center animate-scale-in" style={{ animationDelay: `${index * 50}ms` }}>
                <Icon className="w-6 h-6 mx-auto mb-2" style={{ color: 'var(--accent-red)' }} />
                <div className="text-2xl sm:text-3xl font-bold font-serif mb-1" style={{ color: 'var(--heading)' }}>{stat.value}</div>
                <div className={`text-xs font-sans ${lang === LanguageType.TELUGU ? 'telugu' : ''}`} style={{ color: 'var(--warm-500)' }}>{stat.label}</div>
              </div>
            )
          })}
        </div>
      </section>

      {/* Features Section */}
      <section id="features" className="grid md:grid-cols-3 gap-6 scroll-mt-24">
        {t.features.map((feature, index) => {
          const Icon = feature.icon
          return (
            <div
              key={index}
              className="p-6 rounded-2xl animate-slide-up"
              style={{ 
                animationDelay: `${index * 100}ms`,
                background: 'var(--accent-orange-light)',
                border: '1px solid var(--warm-200)'
              }}
            >
              <div className="w-14 h-14 rounded-xl flex items-center justify-center mb-4" style={{ background: 'linear-gradient(135deg, var(--accent-red) 0%, var(--accent-red-hover) 100%)' }}>
                <Icon className="w-7 h-7 text-white" />
              </div>
              <h3 className={`text-lg font-semibold mb-2 font-serif ${lang === LanguageType.TELUGU ? 'telugu' : ''}`} style={{ color: 'var(--heading)' }}>
                {feature.title}
              </h3>
              <p className={`text-sm font-sans leading-relaxed ${lang === LanguageType.TELUGU ? 'telugu' : ''}`} style={{ color: 'var(--warm-700)' }}>
                {feature.description}
              </p>
            </div>
          )
        })}
      </section>

      {/* CTA Section */}
      <section className="card-warm p-8 sm:p-10 lg:p-12 text-center animate-fade-in" style={{ background: 'linear-gradient(135deg, var(--accent-red) 0%, var(--accent-red-hover) 100%)' }}>
        <h2 className={`text-2xl sm:text-3xl font-bold mb-3 text-white font-serif ${lang === LanguageType.TELUGU ? 'telugu' : ''}`}>
          {t.cta.title}
        </h2>
        <p className="text-white/80 mb-8 font-sans">{t.cta.subtitle}</p>
        <div className="flex flex-col sm:flex-row items-center justify-center gap-4">
          <Link
            href="/epaper"
            className="flex items-center gap-2 px-6 py-3 rounded-xl font-sans font-medium transition-all duration-300 hover:scale-105 hover:shadow-lg min-w-[160px] justify-center"
            style={{ background: 'white', color: 'var(--accent-red)' }}
          >
            <Newspaper className="w-5 h-5" />
            <span>{t.cta.todayEdition}</span>
          </Link>
          <Link
            href="/magazine"
            className="flex items-center gap-2 px-6 py-3 rounded-xl font-sans font-medium transition-all duration-300 hover:scale-105 min-w-[160px] justify-center"
            style={{ background: 'rgba(255,255,255,0.2)', color: 'white', border: '1px solid rgba(255,255,255,0.3)' }}
          >
            <BookOpen className="w-5 h-5" />
            <span>{t.cta.magazine}</span>
          </Link>
          <Link
            href="/search"
            className="flex items-center gap-2 px-6 py-3 rounded-xl font-sans font-medium transition-all duration-300 hover:scale-105 min-w-[160px] justify-center"
            style={{ background: 'rgba(255,255,255,0.2)', color: 'white', border: '1px solid rgba(255,255,255,0.3)' }}
          >
            <TrendingUp className="w-5 h-5" />
            <span>{t.cta.archive}</span>
          </Link>
        </div>
      </section>

      {/* Contact Section */}
      <section id="contact" className="card-warm p-6 sm:p-8 text-center animate-fade-in scroll-mt-24">
        <h2 className={`text-xl sm:text-2xl font-bold mb-3 font-serif ${lang === LanguageType.TELUGU ? 'telugu' : ''}`} style={{ color: 'var(--heading)' }}>
          {t.contact.title}
        </h2>
        <p className={`mb-5 font-sans ${lang === LanguageType.TELUGU ? 'telugu' : ''}`} style={{ color: 'var(--warm-600)' }}>
          {t.contact.description}
        </p>
        <a
          href="mailto:samacharayogi@gmail.com"
          className="inline-flex items-center gap-2 px-6 py-3 rounded-xl font-sans font-medium transition-all duration-300 hover:scale-105 hover:shadow-warm-lg"
          style={{ background: 'linear-gradient(135deg, var(--accent-red) 0%, var(--accent-red-hover) 100%)', color: 'white' }}
        >
          <ArrowRight className="w-4 h-4" />
          samacharayogi@gmail.com
        </a>
      </section>

      {/* Related Content Section */}
      <section className="card-warm p-6 sm:p-8 animate-fade-in">
        <h2 className={`text-xl sm:text-2xl font-bold mb-6 font-serif text-center ${lang === LanguageType.TELUGU ? 'telugu' : ''}`} style={{ color: 'var(--heading)' }}>
          {lang === LanguageType.TELUGU ? 'సంబంధిత పేజీలు' : 'Related Pages'}
        </h2>
        <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <Link
            href="/contact"
            prefetch={true}
            className="card-warm p-4 text-center transition-all duration-300 hover:scale-105 group"
          >
            <Users className="w-6 h-6 mx-auto mb-2 group-hover:text-brand-red transition-colors" style={{ color: 'var(--warm-500)' }} />
            <h3 className={`text-sm font-semibold mb-1 font-sans ${lang === LanguageType.TELUGU ? 'telugu' : ''}`} style={{ color: 'var(--heading)' }}>
              {lang === LanguageType.TELUGU ? 'సంప్రదించండి' : 'Contact Us'}
            </h3>
            <p className="text-xs font-sans" style={{ color: 'var(--warm-500)' }}>
              {lang === LanguageType.TELUGU ? 'మాతో కనెక్ట్ అవ్వండి' : 'Get in touch'}
            </p>
          </Link>
          <Link
            href="/privacy"
            prefetch={true}
            className="card-warm p-4 text-center transition-all duration-300 hover:scale-105 group"
          >
            <BookOpen className="w-6 h-6 mx-auto mb-2 group-hover:text-brand-red transition-colors" style={{ color: 'var(--warm-500)' }} />
            <h3 className={`text-sm font-semibold mb-1 font-sans ${lang === LanguageType.TELUGU ? 'telugu' : ''}`} style={{ color: 'var(--heading)' }}>
              {lang === LanguageType.TELUGU ? 'గోప్యతా విధానం' : 'Privacy Policy'}
            </h3>
            <p className="text-xs font-sans" style={{ color: 'var(--warm-500)' }}>
              {lang === LanguageType.TELUGU ? 'మా గోప్యతా విధానం' : 'Our privacy policy'}
            </p>
          </Link>
          <Link
            href="/terms"
            prefetch={true}
            className="card-warm p-4 text-center transition-all duration-300 hover:scale-105 group"
          >
            <Award className="w-6 h-6 mx-auto mb-2 group-hover:text-brand-red transition-colors" style={{ color: 'var(--warm-500)' }} />
            <h3 className={`text-sm font-semibold mb-1 font-sans ${lang === LanguageType.TELUGU ? 'telugu' : ''}`} style={{ color: 'var(--heading)' }}>
              {lang === LanguageType.TELUGU ? 'నిబంధనలు' : 'Terms of Service'}
            </h3>
            <p className="text-xs font-sans" style={{ color: 'var(--warm-500)' }}>
              {lang === LanguageType.TELUGU ? 'సేవా నిబంధనలు' : 'Terms & conditions'}
            </p>
          </Link>
          <Link
            href="/epaper"
            prefetch={true}
            className="card-warm p-4 text-center transition-all duration-300 hover:scale-105 group"
          >
            <Newspaper className="w-6 h-6 mx-auto mb-2 group-hover:text-brand-red transition-colors" style={{ color: 'var(--warm-500)' }} />
            <h3 className={`text-sm font-semibold mb-1 font-sans ${lang === LanguageType.TELUGU ? 'telugu' : ''}`} style={{ color: 'var(--heading)' }}>
              {lang === LanguageType.TELUGU ? 'ఈ-పేపర్' : 'E-paper'}
            </h3>
            <p className="text-xs font-sans" style={{ color: 'var(--warm-500)' }}>
              {lang === LanguageType.TELUGU ? 'నేటి ఈ-పేపర్ చదవండి' : 'Read today\'s e-paper'}
            </p>
          </Link>
        </div>
      </section>
      </div>
    </div>
  )
}
