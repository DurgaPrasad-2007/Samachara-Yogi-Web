'use client'

import { useState } from 'react'

interface IdCardData {
    fullName: string
    designation: string
    idNumber: string
    licenseNumber: string
    bloodGroup?: string | null
    joiningDate: string
    validUntil: string
    mobile: string
    email: string
    address: string
    state: string
    photoUrl?: string | null
    logoUrl?: string | null
    stampUrl?: string | null
    signatureUrl?: string | null
    status?: string
}

interface IdCardPreviewProps {
    data: IdCardData
    showBothSides?: boolean
}

function formatDate(dateStr: string): string {
    if (!dateStr) return 'DD-MM-YYYY'
    try {
        const date = new Date(dateStr)
        const day = String(date.getDate()).padStart(2, '0')
        const month = String(date.getMonth() + 1).padStart(2, '0')
        const year = date.getFullYear()
        return `${day}-${month}-${year}`
    } catch {
        return dateStr
    }
}

export function IdCardPreview({ data, showBothSides = false }: IdCardPreviewProps) {
    const [showBack, setShowBack] = useState(false)

    const statusColor = data.status === 'ACTIVE' ? 'bg-green-500' : data.status === 'REVOKED' ? 'bg-red-500' : 'bg-yellow-500'

    return (
        <div className="flex flex-col items-center gap-4">
            {/* Status badge */}
            {data.status && (
                <div className={`${statusColor} text-white text-xs font-bold px-3 py-1 rounded-full uppercase tracking-wider`}>
                    {data.status}
                </div>
            )}

            {/* Flip buttons */}
            {!showBothSides && (
                <div className="flex gap-3">
                    <button
                        onClick={() => setShowBack(false)}
                        className={`px-5 py-2 rounded-full text-xs font-bold uppercase tracking-wider transition-all ${!showBack ? 'bg-[#c0392b] text-white shadow-lg' : 'bg-white text-gray-600 shadow'
                            }`}
                    >
                        ◀ Front Side
                    </button>
                    <button
                        onClick={() => setShowBack(true)}
                        className={`px-5 py-2 rounded-full text-xs font-bold uppercase tracking-wider transition-all ${showBack ? 'bg-[#c0392b] text-white shadow-lg' : 'bg-white text-gray-600 shadow'
                            }`}
                    >
                        Back Side ▶
                    </button>
                </div>
            )}

            <div className={`flex ${showBothSides ? 'flex-row gap-6 flex-wrap justify-center' : ''}`}>
                {/* FRONT SIDE */}
                {(showBothSides || !showBack) && (
                    <div className="w-[420px] rounded-2xl overflow-hidden shadow-2xl" style={{ fontFamily: "'Roboto', sans-serif" }}>
                        {/* Header */}
                        <div className="bg-[#c0392b] px-5 pt-4 pb-3 text-center">
                            <div style={{ fontFamily: "'Oswald', sans-serif" }} className="text-white text-[30px] font-bold uppercase tracking-wider leading-none">
                                ALL INDIA WORKING <span className="text-[36px]">JOURNALIST</span> FEDERATION
                            </div>
                            <div className="h-1.5 mt-3" style={{ background: 'linear-gradient(90deg, #8B6914, #d4af37, #f5e27a, #d4af37, #8B6914)' }} />
                        </div>

                        {/* Subtitle */}
                        <div className="bg-[#1a2a4a] px-5 py-2 text-center">
                            <p className="text-white text-xs font-bold tracking-wide">Voice of the Nation</p>
                            <div className="h-1 mt-2" style={{ background: 'linear-gradient(90deg, #8B6914, #d4af37, #f5e27a, #d4af37, #8B6914)' }} />
                        </div>

                        {/* Body */}
                        <div
                            className="px-6 pt-4"
                            style={{
                                backgroundColor: '#f5f0e8',
                                backgroundImage: 'repeating-linear-gradient(-45deg, transparent, transparent 18px, rgba(180,160,120,0.12) 18px, rgba(180,160,120,0.12) 19px)',
                            }}
                        >
                            {/* Logo */}
                            <div className="flex justify-center mb-3">
                                <div className="w-[90px] h-[90px] rounded-full border-[3px] border-gray-400 bg-white overflow-hidden flex items-center justify-center">
                                    {/* Logo rendering with default */}
                                    <img
                                        src={data.logoUrl || '/id-card/logo.jpeg'}
                                        alt="Logo"
                                        className="w-full h-full object-cover rounded-full"
                                        onError={(e) => {
                                            // Fallback to text if image missing
                                            e.currentTarget.style.display = 'none';
                                            e.currentTarget.nextElementSibling?.classList.remove('hidden');
                                        }}
                                    />
                                    <div className="hidden flex-col items-center justify-center gap-px absolute inset-0 bg-white">
                                        <span style={{ fontFamily: "'Oswald', sans-serif" }} className="text-[22px] font-bold text-green-700 leading-none">IPU</span>
                                        <span className="text-[6.5px] text-[#c0392b] font-bold uppercase tracking-tight">Media Association</span>
                                    </div>
                                </div>
                            </div>

                            {/* Badge Banner */}
                            <div className="bg-[#c0392b] -mx-6 px-6 py-2 text-center mb-4">
                                <p style={{ fontFamily: "'Oswald', sans-serif" }} className="text-white text-[17px] font-bold uppercase tracking-widest">
                                    MEDIA REPRESENTATIVE CARD
                                </p>
                            </div>

                            {/* Photo */}
                            <div className="flex justify-center relative mb-4">
                                <div className="w-[172px] h-[172px] rounded-full border-[5px] border-[#d4af37] overflow-hidden bg-gray-200 flex items-center justify-center">
                                    {data.photoUrl ? (
                                        <img src={data.photoUrl} alt="Photo" className="w-full h-full object-cover" style={{ objectPosition: 'center top' }} />
                                    ) : (
                                        <div className="flex flex-col items-center justify-center text-gray-400 text-xs">
                                            <svg viewBox="0 0 24 24" className="w-12 h-12 fill-gray-300">
                                                <path d="M12 12c2.7 0 5-2.3 5-5s-2.3-5-5-5-5 2.3-5 5 2.3 5 5 5zm0 2c-3.3 0-10 1.7-10 5v2h20v-2c0-3.3-6.7-5-10-5z" />
                                            </svg>
                                            <span>Photo</span>
                                        </div>
                                    )}
                                </div>
                                {/* Stamp */}
                                <div
                                    className="absolute right-10 bottom-0 w-[78px] h-[78px] rounded-full border-2 border-dashed flex items-center justify-center overflow-hidden"
                                    style={{
                                        borderColor: 'rgba(70,90,150,0.5)',
                                        transform: 'rotate(-15deg)',
                                    }}
                                >
                                    {/* Stamp rendering with default */}
                                    <img
                                        src={data.stampUrl || '/id-card/stamp.png'}
                                        alt="Stamp"
                                        className="w-full h-full object-cover rounded-full opacity-90"
                                        style={{ mixBlendMode: 'multiply' }}
                                        onError={(e) => {
                                            e.currentTarget.style.display = 'none';
                                            e.currentTarget.nextElementSibling?.classList.remove('hidden');
                                        }}
                                    />
                                    <div className="hidden absolute inset-0 flex items-center justify-center">
                                        <span className="text-[6px] font-bold text-center" style={{ color: 'rgba(70,90,150,0.6)' }}>
                                            OFFICIAL<br />STAMP
                                        </span>
                                    </div>
                                </div>
                            </div>

                            {/* Info */}
                            <div className="flex justify-between items-end px-3 pb-4">
                                <div className="flex-1 text-center">
                                    <span style={{ fontFamily: "'Oswald', sans-serif" }} className="text-[22px] font-bold text-gray-900 uppercase tracking-wide block">
                                        {data.fullName || 'YOUR NAME'}
                                    </span>
                                    <div className="w-[55%] h-0.5 bg-gray-800 mx-auto my-1" />
                                    <span style={{ fontFamily: "'Merriweather', serif" }} className="italic text-sm text-gray-800 block mb-2">
                                        {data.designation || 'DESIGNATION'}
                                    </span>
                                    <div className="text-center">
                                        <p className="text-[13px] font-bold text-gray-900 leading-7">ID NO : {data.idNumber || 'ID-0000'}</p>
                                        <p className="text-[13px] font-bold text-gray-900 leading-7">JOINING DATE : {formatDate(data.joiningDate)}</p>
                                        <p className="text-[13px] font-bold text-gray-900 leading-7">BLOOD GROUP : {data.bloodGroup || '--'}</p>
                                    </div>
                                </div>
                                {/* QR Placeholder */}
                                <div className="w-[66px] h-[66px] border-2 border-gray-800 bg-white flex items-center justify-center ml-3 flex-shrink-0">
                                    <div className="text-[8px] text-gray-400 text-center">QR<br />CODE</div>
                                </div>
                            </div>
                        </div>

                        {/* Footer */}
                        <div className="bg-[#1a2a4a] px-4 py-2 text-center">
                            <div className="h-1 mb-2" style={{ background: 'linear-gradient(90deg, #8B6914, #d4af37, #f5e27a, #d4af37, #8B6914)' }} />
                            <p className="text-white text-xs font-bold leading-relaxed">Registered with MCA, Govt. of India</p>
                            <p className="text-white text-xs font-bold leading-relaxed">ALL INDIA WORKING JOURNALIST FEDERATION | LICENSE NUMBER : {data.licenseNumber || '------'}</p>
                        </div>
                    </div>
                )}

                {/* BACK SIDE */}
                {(showBothSides || showBack) && (
                    <div className="w-[420px] rounded-2xl overflow-hidden shadow-2xl" style={{ fontFamily: "'Roboto', sans-serif" }}>
                        {/* Header */}
                        <div className="bg-[#c0392b] px-5 pt-4 pb-3 text-center">
                            <div style={{ fontFamily: "'Oswald', sans-serif" }} className="text-white text-[30px] font-bold uppercase tracking-wider leading-none">
                                INDIAN <span className="text-[36px]">PRESS</span> UNION
                            </div>
                            <div className="h-1.5 mt-3" style={{ background: 'linear-gradient(90deg, #8B6914, #d4af37, #f5e27a, #d4af37, #8B6914)' }} />
                        </div>

                        {/* Subtitle */}
                        <div className="bg-[#1a2a4a] px-5 py-2 text-center">
                            <p className="text-white text-xs font-bold tracking-wide">Voice of the Nation</p>
                            <div className="h-1 mt-2" style={{ background: 'linear-gradient(90deg, #8B6914, #d4af37, #f5e27a, #d4af37, #8B6914)' }} />
                        </div>

                        {/* Back Body */}
                        <div
                            className="px-5 py-4"
                            style={{
                                backgroundColor: '#f5f0e8',
                                backgroundImage: 'repeating-linear-gradient(-45deg, transparent, transparent 18px, rgba(180,160,120,0.12) 18px, rgba(180,160,120,0.12) 19px)',
                            }}
                        >
                            {/* Validity Strip */}
                            <div className="flex justify-between items-center bg-[#1a2a4a] rounded-lg px-4 py-2 mb-3">
                                <div>
                                    <span style={{ fontFamily: "'Oswald', sans-serif" }} className="text-[#d4af37] text-xs uppercase tracking-wider block">Card Issued</span>
                                    <span className="text-white text-[13px] font-bold">{formatDate(data.joiningDate)}</span>
                                </div>
                                <div className="text-center">
                                    <span style={{ fontFamily: "'Oswald', sans-serif" }} className="text-[#d4af37] text-xs uppercase tracking-wider block">ID No.</span>
                                    <span className="text-white text-[13px] font-bold">{data.idNumber || 'ID-0000'}</span>
                                </div>
                                <div className="text-right">
                                    <span style={{ fontFamily: "'Oswald', sans-serif" }} className="text-[#d4af37] text-xs uppercase tracking-wider block">Valid Until</span>
                                    <span className="text-white text-[13px] font-bold">{formatDate(data.validUntil)}</span>
                                </div>
                            </div>

                            {/* Holder Details */}
                            <div className="border border-[#b8a078] rounded-lg p-3 bg-white/50 mb-3">
                                <div style={{ fontFamily: "'Oswald', sans-serif" }} className="text-[11px] text-[#c0392b] uppercase tracking-widest mb-2 border-b border-[#d4af37] pb-1">
                                    Card Holder Details
                                </div>
                                <div className="flex gap-2 mb-1.5">
                                    <div className="flex-1">
                                        <span className="text-[9px] font-bold text-gray-500 uppercase block">Name</span>
                                        <span className="text-[12px] font-bold text-gray-900 border-b border-dashed border-gray-300 pb-0.5 block min-h-[18px]">{data.fullName || 'YOUR NAME'}</span>
                                    </div>
                                    <div className="flex-1">
                                        <span className="text-[9px] font-bold text-gray-500 uppercase block">Designation</span>
                                        <span className="text-[12px] font-bold text-gray-900 border-b border-dashed border-gray-300 pb-0.5 block min-h-[18px]">{data.designation || 'DESIGNATION'}</span>
                                    </div>
                                </div>
                                <div className="flex gap-2 mb-1.5">
                                    <div className="flex-1">
                                        <span className="text-[9px] font-bold text-gray-500 uppercase block">Mobile</span>
                                        <span className="text-[12px] font-bold text-gray-900 border-b border-dashed border-gray-300 pb-0.5 block min-h-[18px]">{data.mobile || '+91 ...'}</span>
                                    </div>
                                    <div className="flex-1">
                                        <span className="text-[9px] font-bold text-gray-500 uppercase block">Blood Group</span>
                                        <span className="text-[12px] font-bold text-gray-900 border-b border-dashed border-gray-300 pb-0.5 block min-h-[18px]">{data.bloodGroup || '--'}</span>
                                    </div>
                                </div>
                                <div className="flex gap-2 mb-1.5">
                                    <div className="flex-[2]">
                                        <span className="text-[9px] font-bold text-gray-500 uppercase block">Address</span>
                                        <span className="text-[12px] font-bold text-gray-900 border-b border-dashed border-gray-300 pb-0.5 block min-h-[18px]">{data.address || 'Full Address Here'}</span>
                                    </div>
                                    <div className="flex-1">
                                        <span className="text-[9px] font-bold text-gray-500 uppercase block">State</span>
                                        <span className="text-[12px] font-bold text-gray-900 border-b border-dashed border-gray-300 pb-0.5 block min-h-[18px]">{data.state || 'State'}</span>
                                    </div>
                                </div>
                                <div className="flex gap-2">
                                    <div className="flex-[2]">
                                        <span className="text-[9px] font-bold text-gray-500 uppercase block">Email</span>
                                        <span className="text-[12px] font-bold text-gray-900 border-b border-dashed border-gray-300 pb-0.5 block min-h-[18px]">{data.email || 'email@example.com'}</span>
                                    </div>
                                </div>
                            </div>

                            {/* Terms */}
                            <div className="border border-[#b8a078] rounded-lg p-3 bg-white/50 mb-3">
                                <div style={{ fontFamily: "'Oswald', sans-serif" }} className="text-[11px] text-[#c0392b] uppercase tracking-widest mb-1.5">
                                    Terms & Conditions
                                </div>
                                <ul className="list-none p-0 space-y-0.5">
                                    {[
                                        'This card is the property of IPU Media Association and must be returned on demand.',
                                        'This card is non-transferable and valid for the period mentioned only.',
                                        'The card holder must carry this card while on duty and produce it when required.',
                                        'Misuse of this card will lead to immediate cancellation and legal action.',
                                        'IPU Media Association reserves the right to cancel this card at any time.',
                                    ].map((term, i) => (
                                        <li key={i} className="text-[10px] text-gray-600 leading-snug pl-3 relative">
                                            <span className="absolute left-0 top-px text-[7px] text-[#c0392b]">▶</span>
                                            {term}
                                        </li>
                                    ))}
                                </ul>
                            </div>

                            {/* Signatures */}
                            <div className="flex justify-between items-end gap-3 mb-1">
                                <div className="flex-1 border-b border-gray-800 text-center pb-1">
                                    <div className="h-9 flex items-end justify-center pb-1">
                                        {data.signatureUrl ? (
                                            <img src={data.signatureUrl} alt="Signature" className="max-h-[34px] max-w-full" />
                                        ) : (
                                            <span style={{ fontFamily: "'Merriweather', serif" }} className="italic text-[13px] text-[#1a2a4a]">
                                                {data.fullName || 'Signature'}
                                            </span>
                                        )}
                                    </div>
                                    <span className="text-[9px] font-bold text-gray-500 uppercase mt-1 block">Card Holder&apos;s Signature</span>
                                </div>
                                <div className="w-3.5" />
                                <div className="flex-1 border-b border-gray-800 text-center pb-1">
                                    <div className="h-9 flex items-end justify-center pb-1">
                                        <span style={{ fontFamily: "'Merriweather', serif" }} className="italic text-[13px] text-[#1a2a4a]">IPU Authority</span>
                                    </div>
                                    <span className="text-[9px] font-bold text-gray-500 uppercase mt-1 block">Authorised Signatory</span>
                                </div>
                            </div>

                            {/* Lost Notice */}
                            <div className="bg-[#fff3cd] border border-[#d4af37] rounded-md px-3 py-2 text-center mt-3">
                                <p className="text-[10px] text-[#7a5c00] font-bold leading-relaxed">
                                    🔍 If found, please return to: ALL INDIA WORKING JOURNALIST FEDERATION, New Delhi | ☎ +91-11-0000-0000
                                </p>
                            </div>
                        </div>

                        {/* Footer */}
                        <div className="bg-[#1a2a4a] px-4 py-2 text-center">
                            <div className="h-1 mb-2" style={{ background: 'linear-gradient(90deg, #8B6914, #d4af37, #f5e27a, #d4af37, #8B6914)' }} />
                            <p className="text-white text-xs font-bold leading-relaxed">Registered with MCA, Govt. of India</p>
                            <p className="text-white text-xs font-bold leading-relaxed">ALL INDIA WORKING JOURNALIST FEDERATION | LICENSE NUMBER : {data.licenseNumber || '------'}</p>
                        </div>
                    </div>
                )}
            </div>
        </div>
    )
}
