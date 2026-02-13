'use client'

import { useState, useCallback } from 'react'
import { useRouter } from 'next/navigation'
import { ArrowLeft, Loader2, Save } from 'lucide-react'
import Link from 'next/link'
import { IdCardPreview } from '@/components/IdCardPreview'

function generateIDNumber(): string {
    const randomDigits = Math.floor(1000 + Math.random() * 9000)
    return `AIWJF-${randomDigits}`
}

function generateLicenseNumber(state: string, name: string): string {
    if (!state || !name) return ''
    const stateCode = state.substring(0, 2).toUpperCase()
    const nameParts = name.trim().split(' ')
    const initials = nameParts.map(part => part[0]).join('').toUpperCase().substring(0, 3)
    const randomDigits = Math.floor(1000 + Math.random() * 9000)
    return `${stateCode}-${initials}-${randomDigits}`
}

interface FormData {
    fullName: string
    designation: string
    idNumber: string
    licenseNumber: string
    bloodGroup: string
    joiningDate: string
    validUntil: string
    mobile: string
    email: string
    address: string
    state: string
    photoUrl: string
    logoUrl: string
    stampUrl: string
    signatureUrl: string
}

export default function CreateIdCardPage() {
    const router = useRouter()
    const [saving, setSaving] = useState(false)
    const [error, setError] = useState('')

    const [form, setForm] = useState<FormData>({
        fullName: '',
        designation: '',
        idNumber: '',
        licenseNumber: '',
        bloodGroup: '',
        joiningDate: '',
        validUntil: '',
        mobile: '',
        email: '',
        address: '',
        state: '',
        photoUrl: '',
        logoUrl: '',
        stampUrl: '',
        signatureUrl: '',
    })

    const updateField = useCallback((field: keyof FormData, value: string) => {
        setForm(prev => {
            const updated = { ...prev, [field]: value }

            // Auto-generate ID number when name is entered for first time
            if (field === 'fullName' && value.length >= 2 && !prev.idNumber) {
                updated.idNumber = generateIDNumber()
            }

            // Auto-generate license when state + name are available
            if ((field === 'state' || field === 'fullName') && !prev.licenseNumber) {
                const name = field === 'fullName' ? value : prev.fullName
                const state = field === 'state' ? value : prev.state
                if (name && state) {
                    updated.licenseNumber = generateLicenseNumber(state, name)
                }
            }

            return updated
        })
    }, [])

    const handleFileUpload = useCallback(async (field: 'photoUrl' | 'logoUrl' | 'stampUrl' | 'signatureUrl', file: File) => {
        // Convert to base64 data URL for preview and storage
        // In production, this would upload to Supabase storage
        const reader = new FileReader()
        reader.onload = (e) => {
            const result = e.target?.result as string
            setForm(prev => ({ ...prev, [field]: result }))
        }
        reader.readAsDataURL(file)
    }, [])

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault()
        setError('')

        // Validate required fields
        if (!form.fullName || !form.designation || !form.joiningDate || !form.validUntil || !form.mobile || !form.email || !form.address || !form.state) {
            setError('Please fill in all required fields')
            return
        }

        if (!form.idNumber) {
            setError('ID number is missing. Please enter a name first.')
            return
        }

        if (!form.licenseNumber) {
            setError('License number is missing. Please enter name and state first.')
            return
        }

        setSaving(true)
        try {
            const res = await fetch('/api/admin/id-cards', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(form),
            })

            if (res.ok) {
                const data = await res.json()
                router.push(`/admin/id-cards/${data.card.id}`)
            } else {
                const data = await res.json()
                setError(data.error || 'Failed to create ID card')
            }
        } catch {
            setError('Network error. Please try again.')
        }
        setSaving(false)
    }

    return (
        <div className="space-y-6">
            {/* Header */}
            <div className="flex items-center gap-4">
                <Link href="/admin/id-cards" className="p-2 hover:bg-gray-100 rounded-lg transition-colors">
                    <ArrowLeft className="w-5 h-5 text-gray-600" />
                </Link>
                <div>
                    <h1 className="text-2xl sm:text-3xl font-bold text-gray-800">Issue New ID Card</h1>
                    <p className="text-sm text-gray-500 mt-1">Fill in the details to generate a media representative card</p>
                </div>
            </div>

            <div className="grid grid-cols-1 xl:grid-cols-2 gap-8">
                {/* Form */}
                <form onSubmit={handleSubmit} className="space-y-6">
                    {error && (
                        <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-lg text-sm">
                            {error}
                        </div>
                    )}

                    {/* Personal Details */}
                    <div className="bg-white rounded-xl shadow-lg p-6">
                        <h2 className="text-lg font-bold text-gray-800 mb-4 pb-2 border-b border-gray-200">Personal Details</h2>
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                            <div>
                                <label className="block text-xs font-bold text-gray-500 uppercase mb-1">
                                    Full Name <span className="text-red-500">*</span>
                                </label>
                                <input
                                    type="text"
                                    value={form.fullName}
                                    onChange={(e) => updateField('fullName', e.target.value)}
                                    placeholder="Enter full name"
                                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-red-500 focus:border-red-500 outline-none text-sm"
                                    required
                                />
                            </div>
                            <div>
                                <label className="block text-xs font-bold text-gray-500 uppercase mb-1">
                                    Designation <span className="text-red-500">*</span>
                                </label>
                                <input
                                    type="text"
                                    value={form.designation}
                                    onChange={(e) => updateField('designation', e.target.value)}
                                    placeholder="e.g. Reporter"
                                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-red-500 focus:border-red-500 outline-none text-sm"
                                    required
                                />
                            </div>
                            <div>
                                <label className="block text-xs font-bold text-gray-500 uppercase mb-1">
                                    ID Number <span className="text-gray-400 text-[10px] normal-case">(Auto-generated)</span>
                                </label>
                                <input
                                    type="text"
                                    value={form.idNumber}
                                    readOnly
                                    className="w-full px-3 py-2 border border-gray-300 rounded-lg bg-gray-50 text-sm uppercase font-mono"
                                    placeholder="Auto-generated"
                                />
                            </div>
                            <div>
                                <label className="block text-xs font-bold text-gray-500 uppercase mb-1">Blood Group</label>
                                <input
                                    type="text"
                                    value={form.bloodGroup}
                                    onChange={(e) => updateField('bloodGroup', e.target.value.toUpperCase())}
                                    placeholder="e.g. B+ve"
                                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-red-500 focus:border-red-500 outline-none text-sm uppercase"
                                    maxLength={5}
                                />
                            </div>
                            <div>
                                <label className="block text-xs font-bold text-gray-500 uppercase mb-1">
                                    Joining Date <span className="text-red-500">*</span>
                                </label>
                                <input
                                    type="date"
                                    value={form.joiningDate}
                                    onChange={(e) => updateField('joiningDate', e.target.value)}
                                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-red-500 focus:border-red-500 outline-none text-sm"
                                    required
                                />
                            </div>
                            <div>
                                <label className="block text-xs font-bold text-gray-500 uppercase mb-1">
                                    Valid Until <span className="text-red-500">*</span>
                                </label>
                                <input
                                    type="date"
                                    value={form.validUntil}
                                    onChange={(e) => updateField('validUntil', e.target.value)}
                                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-red-500 focus:border-red-500 outline-none text-sm"
                                    required
                                />
                            </div>
                        </div>
                    </div>

                    {/* Contact Details */}
                    <div className="bg-white rounded-xl shadow-lg p-6">
                        <h2 className="text-lg font-bold text-gray-800 mb-4 pb-2 border-b border-gray-200">Contact Details</h2>
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                            <div>
                                <label className="block text-xs font-bold text-gray-500 uppercase mb-1">
                                    Mobile No. <span className="text-red-500">*</span>
                                </label>
                                <input
                                    type="tel"
                                    value={form.mobile}
                                    onChange={(e) => updateField('mobile', e.target.value)}
                                    placeholder="+91-XXXXXXXXXX"
                                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-red-500 focus:border-red-500 outline-none text-sm"
                                    required
                                />
                            </div>
                            <div>
                                <label className="block text-xs font-bold text-gray-500 uppercase mb-1">
                                    Email <span className="text-red-500">*</span>
                                </label>
                                <input
                                    type="email"
                                    value={form.email}
                                    onChange={(e) => updateField('email', e.target.value.toLowerCase())}
                                    placeholder="email@example.com"
                                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-red-500 focus:border-red-500 outline-none text-sm"
                                    required
                                />
                            </div>
                            <div className="sm:col-span-2">
                                <label className="block text-xs font-bold text-gray-500 uppercase mb-1">
                                    Address <span className="text-red-500">*</span>
                                </label>
                                <input
                                    type="text"
                                    value={form.address}
                                    onChange={(e) => updateField('address', e.target.value)}
                                    placeholder="Full Address"
                                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-red-500 focus:border-red-500 outline-none text-sm"
                                    required
                                />
                            </div>
                            <div>
                                <label className="block text-xs font-bold text-gray-500 uppercase mb-1">
                                    State / District <span className="text-red-500">*</span>
                                </label>
                                <input
                                    type="text"
                                    value={form.state}
                                    onChange={(e) => updateField('state', e.target.value)}
                                    placeholder="State"
                                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-red-500 focus:border-red-500 outline-none text-sm"
                                    required
                                />
                            </div>
                            <div>
                                <label className="block text-xs font-bold text-gray-500 uppercase mb-1">
                                    License Number <span className="text-gray-400 text-[10px] normal-case">(Auto-generated)</span>
                                </label>
                                <input
                                    type="text"
                                    value={form.licenseNumber}
                                    readOnly
                                    className="w-full px-3 py-2 border border-gray-300 rounded-lg bg-gray-50 text-sm uppercase font-mono"
                                    placeholder="Auto-generated"
                                />
                            </div>
                        </div>
                    </div>

                    {/* File Uploads */}
                    <div className="bg-white rounded-xl shadow-lg p-6">
                        <h2 className="text-lg font-bold text-gray-800 mb-4 pb-2 border-b border-gray-200">Uploads</h2>
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                            <div>
                                <label className="block text-xs font-bold text-gray-500 uppercase mb-1">Photo</label>
                                <input
                                    type="file"
                                    accept="image/jpeg,image/jpg,image/png"
                                    onChange={(e) => e.target.files?.[0] && handleFileUpload('photoUrl', e.target.files[0])}
                                    className="w-full text-sm text-gray-600 file:mr-3 file:py-2 file:px-4 file:rounded-lg file:border-0 file:text-sm file:font-medium file:bg-red-50 file:text-red-700 hover:file:bg-red-100 cursor-pointer"
                                />
                            </div>
                            <div>
                                <label className="block text-xs font-bold text-gray-500 uppercase mb-1">Signature</label>
                                <input
                                    type="file"
                                    accept="image/jpeg,image/jpg,image/png"
                                    onChange={(e) => e.target.files?.[0] && handleFileUpload('signatureUrl', e.target.files[0])}
                                    className="w-full text-sm text-gray-600 file:mr-3 file:py-2 file:px-4 file:rounded-lg file:border-0 file:text-sm file:font-medium file:bg-blue-50 file:text-blue-700 hover:file:bg-blue-100 cursor-pointer"
                                />
                            </div>
                        </div>
                    </div>

                    {/* Submit */}
                    <button
                        type="submit"
                        disabled={saving}
                        className="w-full flex items-center justify-center gap-2 px-6 py-3 bg-red-600 text-white rounded-xl hover:bg-red-700 transition-colors font-bold text-lg shadow-lg disabled:opacity-50 disabled:cursor-not-allowed"
                    >
                        {saving ? (
                            <>
                                <Loader2 className="w-5 h-5 animate-spin" />
                                Creating Card...
                            </>
                        ) : (
                            <>
                                <Save className="w-5 h-5" />
                                Issue ID Card
                            </>
                        )}
                    </button>
                </form>

                {/* Live Preview */}
                <div className="xl:sticky xl:top-8 self-start">
                    <h2 className="text-lg font-bold text-gray-800 mb-4">Live Preview</h2>
                    <div className="bg-gradient-to-br from-gray-200 to-gray-300 p-6 rounded-xl">
                        <IdCardPreview data={form} />
                    </div>
                </div>
            </div>
        </div>
    )
}
