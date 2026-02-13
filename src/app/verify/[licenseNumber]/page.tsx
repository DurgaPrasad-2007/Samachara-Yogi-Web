'use client'

import { useState, useEffect } from 'react'
import Link from 'next/link'
import { CheckCircle, XCircle, AlertCircle, ArrowLeft, Loader2 } from 'lucide-react'
import { IdCardPreview } from '@/components/IdCardPreview'

export default function VerifyResultPage({ params }: { params: { licenseNumber: string } }) {
    const [result, setResult] = useState<any>(null)
    const [loading, setLoading] = useState(true)
    const [error, setError] = useState('')

    useEffect(() => {
        async function verifyCard() {
            try {
                const res = await fetch(`/api/verify/${params.licenseNumber}`)
                if (res.ok) {
                    const data = await res.json()
                    setResult(data)
                } else {
                    const data = await res.json()
                    if (res.status === 404) {
                        setResult({ found: false })
                    } else {
                        setError(data.error || 'Verification failed')
                    }
                }
            } catch {
                setError('Network error. Please try again.')
            }
            setLoading(false)
        }
        verifyCard()
    }, [params.licenseNumber])

    if (loading) {
        return (
            <div className="min-h-screen bg-gray-50 flex flex-col items-center justify-center">
                <Loader2 className="w-12 h-12 animate-spin text-red-600 mb-4" />
                <p className="text-gray-500 font-medium">Verifying credentials...</p>
            </div>
        )
    }

    return (
        <div className="min-h-screen bg-gray-50 py-12 px-4 sm:px-6 lg:px-8">
            <div className="max-w-3xl mx-auto">
                <div className="mb-8">
                    <Link href="/verify" className="inline-flex items-center text-sm text-gray-500 hover:text-gray-900 transition-colors">
                        <ArrowLeft className="w-4 h-4 mr-1" />
                        Verify another ID
                    </Link>
                </div>

                {error ? (
                    <div className="bg-white rounded-lg shadow-lg p-8 text-center">
                        <div className="mx-auto flex items-center justify-center h-16 w-16 rounded-full bg-red-100 mb-4">
                            <AlertCircle className="h-8 w-8 text-red-600" />
                        </div>
                        <h3 className="text-lg font-medium text-gray-900">Verification Error</h3>
                        <p className="mt-2 text-gray-500">{error}</p>
                    </div>
                ) : !result?.found ? (
                    <div className="bg-white rounded-lg shadow-lg p-8 text-center border-t-4 border-red-500">
                        <div className="mx-auto flex items-center justify-center h-16 w-16 rounded-full bg-red-100 mb-4">
                            <XCircle className="h-8 w-8 text-red-600" />
                        </div>
                        <h3 className="text-xl font-bold text-gray-900 mb-2">Invalid ID Card</h3>
                        <p className="text-gray-600 mb-6">
                            No record found for license number <span className="font-mono font-bold text-gray-800">{decodeURIComponent(params.licenseNumber)}</span>.
                        </p>
                        <p className="text-sm text-gray-500 bg-gray-50 p-4 rounded-lg inline-block">
                            Please check the number and try again. If you believe this is an error, contact the administration.
                        </p>
                    </div>
                ) : (
                    <div className="space-y-8">
                        {/* Status Banner */}
                        <div className={`rounded-lg shadow-lg p-6 text-center border-t-4 ${result.card.statusDisplay === 'ACTIVE' ? 'bg-white border-green-500' :
                                result.card.statusDisplay === 'REVOKED' ? 'bg-red-50 border-red-500' :
                                    'bg-yellow-50 border-yellow-500'
                            }`}>
                            <div className={`mx-auto flex items-center justify-center h-16 w-16 rounded-full mb-4 ${result.card.statusDisplay === 'ACTIVE' ? 'bg-green-100' :
                                    result.card.statusDisplay === 'REVOKED' ? 'bg-red-100' :
                                        'bg-yellow-100'
                                }`}>
                                {result.card.statusDisplay === 'ACTIVE' ? (
                                    <CheckCircle className="h-8 w-8 text-green-600" />
                                ) : result.card.statusDisplay === 'REVOKED' ? (
                                    <XCircle className="h-8 w-8 text-red-600" />
                                ) : (
                                    <AlertCircle className="h-8 w-8 text-yellow-600" />
                                )}
                            </div>

                            <h3 className="text-2xl font-bold text-gray-900 mb-1">
                                {result.card.statusDisplay === 'ACTIVE' ? 'Verified Successfully' :
                                    result.card.statusDisplay === 'REVOKED' ? 'ID Card Revoked' :
                                        'ID Card Expired'}
                            </h3>

                            <p className="text-gray-600">
                                {result.card.statusDisplay === 'ACTIVE' ? 'This ID card is valid and active.' :
                                    result.card.statusDisplay === 'REVOKED' ? 'This ID card has been revoked by the authority.' :
                                        'This ID card has expired.'}
                            </p>
                        </div>

                        {/* Card Preview */}
                        <div className="flex justify-center">
                            <IdCardPreview data={result.card} showBothSides={true} />
                        </div>

                        {/* Meta Info */}
                        <div className="bg-white rounded-lg shadow p-6 text-center text-sm text-gray-500">
                            Verified at {new Date().toLocaleString()} • License: {result.card.licenseNumber}
                        </div>
                    </div>
                )}
            </div>
        </div>
    )
}
