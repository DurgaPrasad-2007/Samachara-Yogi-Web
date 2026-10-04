import type { Metadata } from 'next'
import { getLanguage } from '@/lib/get-language'
import { Language as LanguageType } from '@/types/language'
import { Shield, Lock, Eye, FileText } from 'lucide-react'

export const metadata: Metadata = {
  title: 'Privacy Policy',
  description: 'How Samachara Yogi collects, uses and protects your personal data.',
  alternates: { canonical: '/privacy' },
}


export default async function PrivacyPage() {
  const lang = await getLanguage()

  const content = {
    TELUGU: {
      title: 'గోప్యతా విధానం',
      lastUpdated: 'చివరిగా నవీకరించబడింది',
      sections: [
        {
          icon: Shield,
          title: 'సమాచార సేకరణ',
          content: 'మేము మీకు మా సేవలను అందించడానికి అవసరమైన సమాచారాన్ని మాత్రమే సేకరిస్తాము. ఇందులో మీ పేరు, ఇమెయిల్ చిరునామా మరియు ఇతర సంబంధిత వివరాలు ఉంటాయి.',
        },
        {
          icon: Lock,
          title: 'సమాచార భద్రత',
          content: 'మీ సమాచారం యొక్క భద్రత మాకు ప్రాధాన్యత. మేము మీ డేటాను రక్షించడానికి ఆధునిక భద్రతా చర్యలను ఉపయోగిస్తాము మరియు మీ వ్యక్తిగత సమాచారాన్ని మూడవ పక్షాలతో భాగస్వామ్యం చేయము.',
        },
        {
          icon: Eye,
          title: 'కుకీలు మరియు ట్రాకింగ్',
          content: 'మేము మా వెబ్‌సైట్ యొక్క పనితీరును మెరుగుపరచడానికి మరియు మీ అనుభవాన్ని మెరుగుపరచడానికి కుకీలను ఉపయోగిస్తాము. మీరు మీ బ్రౌజర్ సెట్టింగ్‌ల ద్వారా కుకీలను నిర్వహించవచ్చు.',
        },
        {
          icon: FileText,
          title: 'మీ హక్కులు',
          content: 'మీరు ఎప్పుడైనా మీ వ్యక్తిగత సమాచారాన్ని యాక్సెస్ చేయడానికి, సవరించడానికి లేదా తొలగించడానికి హక్కు కలిగి ఉన్నారు. ఏవైనా ప్రశ్నలు లేదా ఆందోళనలు ఉంటే దయచేసి మాకు సంప్రదించండి.',
        },
      ],
    },
    ENGLISH: {
      title: 'Privacy Policy',
      lastUpdated: 'Last Updated',
      sections: [
        {
          icon: Shield,
          title: 'Information Collection',
          content: 'We only collect information that is necessary to provide you with our services. This includes your name, email address, and other relevant details.',
        },
        {
          icon: Lock,
          title: 'Data Security',
          content: 'The security of your information is our priority. We use modern security measures to protect your data and do not share your personal information with third parties.',
        },
        {
          icon: Eye,
          title: 'Cookies and Tracking',
          content: 'We use cookies to improve the performance of our website and enhance your experience. You can manage cookies through your browser settings.',
        },
        {
          icon: FileText,
          title: 'Your Rights',
          content: 'You have the right to access, modify, or delete your personal information at any time. If you have any questions or concerns, please contact us.',
        },
      ],
    },
  }

  const t = content[lang]

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-12">
      <div className="bg-white rounded-2xl shadow-xl overflow-hidden animate-fade-in">
        {/* Header */}
        <div className="bg-red-600 p-6 sm:p-8 text-white shadow-lg">
          <h1 className={`text-3xl sm:text-4xl font-bold mb-2 text-white ${lang === LanguageType.TELUGU ? 'telugu' : ''}`}>
            {t.title}
          </h1>
          <p className="text-red-100 text-sm sm:text-base">
            {t.lastUpdated}: {new Date().toLocaleDateString(lang === LanguageType.TELUGU ? 'te-IN' : 'en-US', { 
              year: 'numeric', 
              month: 'long', 
              day: 'numeric' 
            })}
          </p>
        </div>

        {/* Content */}
        <div className="p-6 sm:p-8 space-y-8">
          {t.sections.map((section, index) => {
            const Icon = section.icon
            return (
              <div
                key={index}
                className="border border-gray-200 rounded-xl p-6 hover:shadow-lg transition-all duration-300 hover:border-red-200 animate-slide-up"
                style={{ animationDelay: `${index * 100}ms` }}
              >
                <div className="flex items-start gap-4">
                  <div className="flex-shrink-0 w-12 h-12 bg-red-100 rounded-lg flex items-center justify-center">
                    <Icon className="w-6 h-6 text-red-600" />
                  </div>
                  <div className="flex-1">
                    <h2 className={`text-xl sm:text-2xl font-semibold mb-3 text-gray-800 ${lang === LanguageType.TELUGU ? 'telugu' : ''}`}>
                      {section.title}
                    </h2>
                    <p className={`text-gray-600 leading-relaxed ${lang === LanguageType.TELUGU ? 'telugu' : ''}`}>
                      {section.content}
                    </p>
                  </div>
                </div>
              </div>
            )
          })}
        </div>

        {/* Contact Section */}
        <div className="bg-gray-50 border-t border-gray-200 p-6 sm:p-8">
          <p className={`text-gray-600 text-center ${lang === LanguageType.TELUGU ? 'telugu' : ''}`}>
            {lang === LanguageType.TELUGU 
              ? 'ఏవైనా ప్రశ్నలు ఉంటే, దయచేసి మాకు samacharayogi@gmail.com వద్ద సంప్రదించండి.'
              : 'If you have any questions, please contact us at samacharayogi@gmail.com'}
          </p>
        </div>
      </div>
    </div>
  )
}

