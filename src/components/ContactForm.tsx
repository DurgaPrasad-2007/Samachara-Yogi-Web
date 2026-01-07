'use client'

import { useState } from 'react'
import { Send } from 'lucide-react'

interface ContactFormProps {
    content: {
        message: string
        name: string
        email: string
        subject: string
        send: string
        sending: string
    }
}

export function ContactForm({ content }: ContactFormProps) {
    const [isSubmitting, setIsSubmitting] = useState(false)

    const handleSubmit = (e: React.FormEvent<HTMLFormElement>) => {
        e.preventDefault()
        setIsSubmitting(true)

        const formData = new FormData(e.currentTarget)
        const name = formData.get('name')
        const email = formData.get('email')
        const subject = formData.get('subject')
        const message = formData.get('message')

        const whatsappNumber = process.env.NEXT_PUBLIC_CONTACT_WHATSAPP

        if (!whatsappNumber) {
            console.error('WhatsApp number is not configured')
            alert('WhatsApp contact is not configured properly.')
            setIsSubmitting(false)
            return
        }

        const text = `*New Contact Request*\n\n*Name:* ${name}\n*Email:* ${email}\n*Subject:* ${subject}\n*Message:* ${message}`
        const encodedText = encodeURIComponent(text)
        const whatsappUrl = `https://wa.me/${whatsappNumber}?text=${encodedText}`

        window.open(whatsappUrl, '_blank')
        setIsSubmitting(false)
    }

    return (
        <div className="bg-white rounded-2xl shadow-xl p-6 sm:p-8 animate-slide-up" style={{ animationDelay: '100ms' }}>
            <h2 className="text-2xl font-semibold mb-6 text-gray-800">
                {content.message}
            </h2>
            <form className="space-y-4" onSubmit={handleSubmit}>
                <div>
                    <label htmlFor="name" className="block text-sm font-medium mb-2">{content.name}</label>
                    <input
                        id="name"
                        name="name"
                        type="text"
                        required
                        className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-red-500 focus:border-transparent transition-all duration-300"
                        placeholder={content.name}
                    />
                </div>
                <div>
                    <label htmlFor="email" className="block text-sm font-medium mb-2">{content.email}</label>
                    <input
                        id="email"
                        name="email"
                        type="email"
                        required
                        className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-red-500 focus:border-transparent transition-all duration-300"
                        placeholder={content.email}
                    />
                </div>
                <div>
                    <label htmlFor="subject" className="block text-sm font-medium mb-2">{content.subject}</label>
                    <input
                        id="subject"
                        name="subject"
                        type="text"
                        required
                        className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-red-500 focus:border-transparent transition-all duration-300"
                        placeholder={content.subject}
                    />
                </div>
                <div>
                    <label htmlFor="message" className="block text-sm font-medium mb-2">{content.message}</label>
                    <textarea
                        id="message"
                        name="message"
                        rows={5}
                        required
                        className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-red-500 focus:border-transparent transition-all duration-300 resize-none"
                        placeholder={content.message}
                    />
                </div>
                <button
                    type="submit"
                    disabled={isSubmitting}
                    className="w-full flex items-center justify-center gap-2 px-6 py-3 bg-red-600 text-white rounded-lg hover:bg-red-700 hover:shadow-lg transition-all duration-300 hover:scale-105 font-semibold disabled:opacity-70 disabled:cursor-not-allowed"
                >
                    <Send className="w-5 h-5" />
                    <span>{isSubmitting ? content.sending : content.send}</span>
                </button>
            </form>
        </div>
    )
}
