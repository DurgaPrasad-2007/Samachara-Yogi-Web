import type { Metadata } from 'next'
import { getLanguage } from '@/lib/get-language'
import { Language as LanguageType } from '@/types/language'
import { Mail, MessageSquare, Send, MapPin, Phone } from 'lucide-react'

export const metadata: Metadata = {
  title: 'Contact Samachara Yogi',
  description: 'Get in touch with the Samachara Yogi editorial and advertising team.',
  alternates: { canonical: '/contact' },
}


export default async function ContactPage() {
  const lang = await getLanguage()

  const content = {
    TELUGU: {
      title: 'మమ్మల్ని సంప్రదించండి',
      subtitle: 'మాకు మీ సందేశాన్ని పంపండి',
      form: {
        name: 'పేరు',
        email: 'ఇమెయిల్',
        subject: 'విషయం',
        message: 'సందేశం',
        send: 'పంపించు',
        sending: 'పంపుతోంది...',
      },
      info: {
        email: 'ఇమెయిల్',
        phone: 'ఫోన్',
        address: 'చిరునామా',
      },
      success: 'మీ సందేశం విజయవంతంగా పంపబడింది!',
      error: 'దోషం సంభవించింది. దయచేసి మళ్లీ ప్రయత్నించండి.',
    },
    ENGLISH: {
      title: 'Contact Us',
      subtitle: 'Send us your message',
      form: {
        name: 'Name',
        email: 'Email',
        subject: 'Subject',
        message: 'Message',
        send: 'Send',
        sending: 'Sending...',
      },
      info: {
        email: 'Email',
        phone: 'Phone',
        address: 'Address',
      },
      success: 'Your message has been sent successfully!',
      error: 'An error occurred. Please try again.',
    },
  }

  const t = content[lang]

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-12">
      <div className="text-center mb-8 sm:mb-12 animate-fade-in">
        <h1 className={`text-3xl sm:text-4xl lg:text-5xl font-bold mb-4 text-red-600 ${lang === LanguageType.TELUGU ? 'telugu' : ''}`}>
          {t.title}
        </h1>
        <p className="text-lg sm:text-xl text-gray-600">
          {t.subtitle}
        </p>
      </div>

      <div className="grid md:grid-cols-2 gap-6 sm:gap-8">
        {/* Contact Form */}
        <div className="bg-white rounded-2xl shadow-xl p-6 sm:p-8 animate-slide-up" style={{ animationDelay: '100ms' }}>
          <h2 className={`text-2xl font-semibold mb-6 text-gray-800 ${lang === LanguageType.TELUGU ? 'telugu' : ''}`}>
            {t.form.message}
          </h2>
          <form className="space-y-4">
            <div>
              <label className="block text-sm font-medium mb-2">{t.form.name}</label>
              <input
                type="text"
                className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-red-500 focus:border-transparent transition-all duration-300"
                placeholder={t.form.name}
              />
            </div>
            <div>
              <label className="block text-sm font-medium mb-2">{t.form.email}</label>
              <input
                type="email"
                className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-red-500 focus:border-transparent transition-all duration-300"
                placeholder={t.form.email}
              />
            </div>
            <div>
              <label className="block text-sm font-medium mb-2">{t.form.subject}</label>
              <input
                type="text"
                className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-red-500 focus:border-transparent transition-all duration-300"
                placeholder={t.form.subject}
              />
            </div>
            <div>
              <label className="block text-sm font-medium mb-2">{t.form.message}</label>
              <textarea
                rows={5}
                className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-red-500 focus:border-transparent transition-all duration-300 resize-none"
                placeholder={t.form.message}
              />
            </div>
            <button
              type="submit"
              className="w-full flex items-center justify-center gap-2 px-6 py-3 bg-red-600 text-white rounded-lg hover:bg-red-700 hover:shadow-lg transition-all duration-300 hover:scale-105 font-semibold"
            >
              <Send className="w-5 h-5" />
              <span>{t.form.send}</span>
            </button>
          </form>
        </div>

        {/* Contact Information */}
        <div className="space-y-6 sm:space-y-8">
          <div className="bg-white rounded-2xl shadow-xl p-6 sm:p-8 animate-slide-up" style={{ animationDelay: '200ms' }}>
            <h2 className={`text-2xl font-semibold mb-6 text-gray-800 ${lang === LanguageType.TELUGU ? 'telugu' : ''}`}>
              {t.info.email}
            </h2>
            <a
              href="mailto:samacharayogi@gmail.com"
              className="flex items-center gap-3 text-gray-700 hover:text-red-600 transition-all duration-300 hover:translate-x-2 group"
            >
              <div className="w-12 h-12 bg-red-100 rounded-lg flex items-center justify-center group-hover:scale-110 transition-transform duration-300">
                <Mail className="w-6 h-6 text-red-600" />
              </div>
              <div>
                <p className="font-medium">samacharayogi@gmail.com</p>
                <p className="text-sm text-gray-500">{lang === LanguageType.TELUGU ? 'మాకు ఇమెయిల్ పంపండి' : 'Send us an email'}</p>
              </div>
            </a>
          </div>

          <div className="bg-red-50 rounded-2xl shadow-xl p-6 sm:p-8 border border-red-100 animate-slide-up" style={{ animationDelay: '300ms' }}>
            <h2 className={`text-2xl font-semibold mb-6 text-gray-800 ${lang === LanguageType.TELUGU ? 'telugu' : ''}`}>
              {lang === LanguageType.TELUGU ? 'మాకు సంప్రదించండి' : 'Get in Touch'}
            </h2>
            <p className={`text-gray-600 leading-relaxed mb-4 ${lang === LanguageType.TELUGU ? 'telugu' : ''}`}>
              {lang === LanguageType.TELUGU 
                ? 'మీరు మాకు ఇమెయిల్ ద్వారా సంప్రదించవచ్చు. మేము 24-48 గంటలలో మీకు స్పందిస్తాము.'
                : 'You can contact us via email. We will respond to you within 24-48 hours.'}
            </p>
            <div className="flex items-center gap-3 mt-6">
              <MessageSquare className="w-6 h-6 text-red-600" />
              <p className="text-sm text-gray-600">
                {lang === LanguageType.TELUGU 
                  ? 'మీ ప్రశ్నలు మరియు సూచనలను స్వాగతం చేస్తాము'
                  : 'We welcome your questions and suggestions'}
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}

