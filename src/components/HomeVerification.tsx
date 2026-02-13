'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { Search, ShieldCheck, ArrowRight, Loader2 } from 'lucide-react'

interface HomeVerificationProps {
    translations: {
        title: string
        subtitle: string
        inputPlaceholder: string
        buttonText: string
        verifying: string
    }
}

export function HomeVerification({ translations }: HomeVerificationProps) {
    const router = useRouter()
    const [licenseNumber, setLicenseNumber] = useState('')
    const [isVerifying, setIsVerifying] = useState(false)

    const handleVerify = (e: React.FormEvent) => {
        e.preventDefault()
        if (!licenseNumber.trim()) return

        setIsVerifying(true)
        // Simulate brief delay for better UX or just route immediately
        // Routing immediately is better
        router.push(`/verify/${encodeURIComponent(licenseNumber.trim())}`)
    }

    return (
        <section className="card-warm p-6 sm:p-8 lg:p-10 animate-slide-up relative overflow-hidden group" style={{ background: 'linear-gradient(135deg, var(--surface) 0%, var(--warm-50) 100%)', border: '1px solid var(--warm-200)' }}>
            {/* Background Pattern */}
            <div className="absolute inset-0 opacity-5 pointer-events-none"
                style={{
                    backgroundImage: 'radial-gradient(circle at 20% 50%, #059669 1px, transparent 1px), radial-gradient(circle at 80% 50%, #059669 1px, transparent 1px)',
                    backgroundSize: '20px 20px'
                }}
            />

            <div className="relative z-10 flex flex-col md:flex-row md:items-center justify-between gap-8">
                {/* Text Content */}
                <div className="flex items-start gap-4 max-w-xl">
                    <div className="p-3 rounded-xl flex-shrink-0 shadow-lg shadow-green-100 group-hover:scale-110 transition-transform duration-300"
                        style={{ background: 'linear-gradient(135deg, #059669 0%, #10b981 100%)' }}>
                        <ShieldCheck className="w-8 h-8 text-white" />
                    </div>
                    <div>
                        <h2 className="text-xl sm:text-2xl font-bold mb-2 font-serif" style={{ color: 'var(--heading)' }}>
                            {translations.title}
                        </h2>
                        <p className="text-sm sm:text-base font-sans readable-width text-gray-600">
                            {translations.subtitle}
                        </p>
                    </div>
                </div>

                {/* Input Form */}
                <form onSubmit={handleVerify} className="flex-1 w-full md:max-w-md">
                    <div className="relative flex items-center">
                        <div className="absolute left-3 text-gray-400">
                            <ShieldCheck className="w-5 h-5" />
                        </div>
                        <input
                            type="text"
                            value={licenseNumber}
                            onChange={(e) => setLicenseNumber(e.target.value)}
                            placeholder={translations.inputPlaceholder}
                            className="w-full pl-10 pr-32 py-4 rounded-xl border border-gray-200 focus:outline-none focus:ring-2 focus:ring-green-500/50 focus:border-green-500 transition-all font-sans text-gray-800 bg-white/80 backdrop-blur-sm shadow-sm hover:shadow-md"
                        />
                        <div className="absolute right-1.5 top-1.5 bottom-1.5">
                            <button
                                type="submit"
                                disabled={!licenseNumber.trim() || isVerifying}
                                className="h-full px-5 rounded-lg flex items-center gap-2 text-white font-medium text-sm transition-all hover:shadow-lg disabled:opacity-70 disabled:cursor-not-allowed"
                                style={{ background: 'linear-gradient(135deg, #059669 0%, #10b981 100%)' }}
                            >
                                {isVerifying ? (
                                    <>
                                        <Loader2 className="w-4 h-4 animate-spin" />
                                        <span>{translations.verifying}</span>
                                    </>
                                ) : (
                                    <>
                                        <span>{translations.buttonText}</span>
                                        <ArrowRight className="w-4 h-4" />
                                    </>
                                )}
                            </button>
                        </div>
                    </div>
                </form>
            </div>
        </section>
    )
}
