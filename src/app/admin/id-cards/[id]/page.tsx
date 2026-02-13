'use client'

import { useState, useEffect } from 'react'
import { useRouter } from 'next/navigation'
import Link from 'next/link'
import { ArrowLeft, Printer, Ban, CheckCircle, Loader2 } from 'lucide-react'
import { IdCardPreview } from '@/components/IdCardPreview'

export default function IdCardDetailPage({ params }: { params: { id: string } }) {
    const router = useRouter()
    const [card, setCard] = useState<any>(null)
    const [loading, setLoading] = useState(true)

    useEffect(() => {
        async function fetchCard() {
            try {
                const res = await fetch(`/api/admin/id-cards/${params.id}`)
                if (res.ok) {
                    const data = await res.json()
                    setCard(data.card)
                }
            } catch (error) {
                console.error('Failed to fetch card:', error)
            }
            setLoading(false)
        }
        fetchCard()
    }, [params.id])

    const handleStatusChange = async (newStatus: string) => {
        if (!confirm(`Are you sure you want to change the status to ${newStatus}?`)) return

        try {
            const res = await fetch(`/api/admin/id-cards/${params.id}`, {
                method: 'PUT',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ status: newStatus }),
            })
            if (res.ok) {
                const data = await res.json()
                setCard(data.card)
            }
        } catch (error) {
            console.error('Failed to update status:', error)
        }
    }

    const handlePrint = () => {
        window.print()
    }

    if (loading) {
        return (
            <div className="flex flex-col items-center justify-center min-h-[50vh]">
                <Loader2 className="w-10 h-10 animate-spin text-red-600 mb-4" />
                <p className="text-gray-500">Loading ID card details...</p>
            </div>
        )
    }

    if (!card) {
        return (
            <div className="text-center py-20">
                <h2 className="text-2xl font-bold text-gray-800 mb-2">ID Card Not Found</h2>
                <p className="text-gray-500 mb-6">The ID card you are looking for does not exist.</p>
                <Link href="/admin/id-cards" className="text-red-600 hover:underline font-medium">
                    Back to list
                </Link>
            </div>
        )
    }

    return (
        <div className="space-y-6">
            {/* Header & Actions */}
            <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 print:hidden">
                <div className="flex items-center gap-4">
                    <Link href="/admin/id-cards" className="p-2 hover:bg-gray-100 rounded-lg transition-colors">
                        <ArrowLeft className="w-5 h-5 text-gray-600" />
                    </Link>
                    <div>
                        <h1 className="text-2xl font-bold text-gray-800 flex items-center gap-3">
                            {card.fullName}
                            <span className={`px-2.5 py-0.5 rounded-full text-xs font-bold uppercase tracking-wider border ${card.status === 'ACTIVE' ? 'bg-green-100 text-green-700 border-green-200' :
                                    card.status === 'REVOKED' ? 'bg-red-100 text-red-700 border-red-200' :
                                        'bg-yellow-100 text-yellow-700 border-yellow-200'
                                }`}>
                                {card.status}
                            </span>
                        </h1>
                        <p className="text-sm text-gray-500 mt-1 font-mono">ID: {card.idNumber} • License: {card.licenseNumber}</p>
                    </div>
                </div>

                <div className="flex gap-3">
                    <button
                        onClick={handlePrint}
                        className="flex items-center gap-2 px-4 py-2 bg-gray-900 text-white rounded-lg hover:bg-gray-800 transition-colors shadow-md"
                    >
                        <Printer className="w-4 h-4" />
                        Print Card
                    </button>

                    {card.status === 'ACTIVE' ? (
                        <button
                            onClick={() => handleStatusChange('REVOKED')}
                            className="flex items-center gap-2 px-4 py-2 bg-red-100 text-red-700 border border-red-200 rounded-lg hover:bg-red-200 transition-colors"
                        >
                            <Ban className="w-4 h-4" />
                            Revoke
                        </button>
                    ) : (
                        <button
                            onClick={() => handleStatusChange('ACTIVE')}
                            className="flex items-center gap-2 px-4 py-2 bg-green-100 text-green-700 border border-green-200 rounded-lg hover:bg-green-200 transition-colors"
                        >
                            <CheckCircle className="w-4 h-4" />
                            Activate
                        </button>
                    )}
                </div>
            </div>

            {/* Card Preview */}
            <div className="bg-white rounded-xl shadow-lg p-8 flex justify-center print:shadow-none print:p-0">
                <div className="print:hidden">
                    <IdCardPreview data={card} showBothSides={true} />
                </div>

                {/* Print-optimised layout */}
                <div className="hidden print:block w-full">
                    <style jsx global>{`
            @media print {
              @page { size: auto; margin: 0mm; }
              body { background: white; -webkit-print-color-adjust: exact; print-color-adjust: exact; }
              .print\\:hidden { display: none !important; }
              .print\\:block { display: block !important; }
              nav, aside, header, footer { display: none !important; }
              main { margin: 0; padding: 0; width: 100%; max-width: none; }
            }
          `}</style>
                    <div className="flex flex-col items-center justify-center min-h-screen gap-8">
                        <IdCardPreview data={card} showBothSides={true} />
                    </div>
                </div>
            </div>

            {/* Details Grid */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6 print:hidden">
                <div className="bg-white rounded-xl shadow p-6">
                    <h3 className="font-bold text-gray-800 mb-4 pb-2 border-b">Personal Information</h3>
                    <dl className="grid grid-cols-1 sm:grid-cols-2 gap-x-4 gap-y-4 text-sm">
                        <div>
                            <dt className="text-gray-500 text-xs uppercase mb-1">Full Name</dt>
                            <dd className="font-medium">{card.fullName}</dd>
                        </div>
                        <div>
                            <dt className="text-gray-500 text-xs uppercase mb-1">Designation</dt>
                            <dd className="font-medium">{card.designation}</dd>
                        </div>
                        <div>
                            <dt className="text-gray-500 text-xs uppercase mb-1">Blood Group</dt>
                            <dd className="font-medium">{card.bloodGroup || '-'}</dd>
                        </div>
                        <div>
                            <dt className="text-gray-500 text-xs uppercase mb-1">Created At</dt>
                            <dd className="font-medium">{new Date(card.createdAt).toLocaleDateString()}</dd>
                        </div>
                    </dl>
                </div>

                <div className="bg-white rounded-xl shadow p-6">
                    <h3 className="font-bold text-gray-800 mb-4 pb-2 border-b">Contact Information</h3>
                    <dl className="grid grid-cols-1 sm:grid-cols-2 gap-x-4 gap-y-4 text-sm">
                        <div>
                            <dt className="text-gray-500 text-xs uppercase mb-1">Mobile</dt>
                            <dd className="font-medium">{card.mobile}</dd>
                        </div>
                        <div>
                            <dt className="text-gray-500 text-xs uppercase mb-1">Email</dt>
                            <dd className="font-medium">{card.email}</dd>
                        </div>
                        <div className="sm:col-span-2">
                            <dt className="text-gray-500 text-xs uppercase mb-1">Address</dt>
                            <dd className="font-medium">{card.address}, {card.state}</dd>
                        </div>
                    </dl>
                </div>
            </div>
        </div>
    )
}
