'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { Search, Loader2 } from 'lucide-react'
import Link from 'next/link'

export default function VerifyPage() {
    const router = useRouter()
    const [licenseNumber, setLicenseNumber] = useState('')
    const [loading, setLoading] = useState(false)

    const handleVerify = (e: React.FormEvent) => {
        e.preventDefault()
        if (!licenseNumber.trim()) return

        setLoading(true)
        const formattedLicense = encodeURIComponent(licenseNumber.trim())
        router.push(`/verify/${formattedLicense}`)
    }

    return (
        <div className="min-h-screen bg-gray-50 flex flex-col justify-center py-12 sm:px-6 lg:px-8">
            <div className="sm:mx-auto sm:w-full sm:max-w-md">
                <h2 className="mt-6 text-center text-3xl font-extrabold text-gray-900">
                    Verify Media ID Card
                </h2>
                <p className="mt-2 text-center text-sm text-gray-600">
                    Enter the license number to verify the authenticity of an ID card.
                </p>
            </div>

            <div className="mt-8 sm:mx-auto sm:w-full sm:max-w-md">
                <div className="bg-white py-8 px-4 shadow sm:rounded-lg sm:px-10">
                    <form className="space-y-6" onSubmit={handleVerify}>
                        <div>
                            <label htmlFor="license" className="block text-sm font-medium text-gray-700">
                                License Number
                            </label>
                            <div className="mt-1 relative rounded-md shadow-sm">
                                <input
                                    id="license"
                                    name="license"
                                    type="text"
                                    required
                                    className="focus:ring-red-500 focus:border-red-500 block w-full pl-4 pr-12 sm:text-sm border-gray-300 rounded-md py-3"
                                    placeholder="e.g. DL-ABC-1234"
                                    value={licenseNumber}
                                    onChange={(e) => setLicenseNumber(e.target.value)}
                                />
                                <div className="absolute inset-y-0 right-0 pr-3 flex items-center pointer-events-none">
                                    <Search className="h-5 w-5 text-gray-400" aria-hidden="true" />
                                </div>
                            </div>
                        </div>

                        <div>
                            <button
                                type="submit"
                                disabled={loading}
                                className="w-full flex justify-center py-3 px-4 border border-transparent rounded-md shadow-sm text-sm font-medium text-white bg-red-600 hover:bg-red-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-red-500 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
                            >
                                {loading ? (
                                    <>
                                        <Loader2 className="w-4 h-4 animate-spin mr-2" />
                                        Verifying...
                                    </>
                                ) : (
                                    'Verify Now'
                                )}
                            </button>
                        </div>
                    </form>

                    <div className="mt-6">
                        <div className="relative">
                            <div className="absolute inset-0 flex items-center">
                                <div className="w-full border-t border-gray-300" />
                            </div>
                            <div className="relative flex justify-center text-sm">
                                <span className="px-2 bg-white text-gray-500">Or return home</span>
                            </div>
                        </div>

                        <div className="mt-6 grid grid-cols-1 gap-3">
                            <Link
                                href="/"
                                className="w-full flex justify-center py-2 px-4 border border-gray-300 rounded-md shadow-sm text-sm font-medium text-gray-700 bg-white hover:bg-gray-50"
                            >
                                Back to Dashboard
                            </Link>
                        </div>
                    </div>
                </div>
            </div>
        </div>
    )
}
