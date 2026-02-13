'use client'

import { useState, useEffect, useCallback } from 'react'
import Link from 'next/link'
import { Search, Plus, Eye, Ban, CheckCircle, IdCard, Loader2 } from 'lucide-react'

interface IdCardItem {
    id: string
    fullName: string
    designation: string
    idNumber: string
    licenseNumber: string
    status: string
    createdAt: string
    mobile: string
    email: string
}

export default function IdCardsListPage() {
    const [cards, setCards] = useState<IdCardItem[]>([])
    const [loading, setLoading] = useState(true)
    const [search, setSearch] = useState('')
    const [statusFilter, setStatusFilter] = useState('')
    const [pagination, setPagination] = useState({ total: 0, page: 1, totalPages: 1 })

    const fetchCards = useCallback(async (page = 1) => {
        setLoading(true)
        try {
            const params = new URLSearchParams()
            if (search) params.set('search', search)
            if (statusFilter) params.set('status', statusFilter)
            params.set('page', String(page))
            params.set('limit', '15')

            const res = await fetch(`/api/admin/id-cards?${params}`)
            if (res.ok) {
                const data = await res.json()
                setCards(data.cards)
                setPagination(data.pagination)
            }
        } catch (error) {
            console.error('Failed to fetch cards:', error)
        }
        setLoading(false)
    }, [search, statusFilter])

    useEffect(() => {
        fetchCards()
    }, [fetchCards])

    const handleStatusChange = async (cardId: string, newStatus: string) => {
        try {
            const res = await fetch(`/api/admin/id-cards/${cardId}`, {
                method: 'PUT',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ status: newStatus }),
            })
            if (res.ok) {
                fetchCards(pagination.page)
            }
        } catch (error) {
            console.error('Failed to update status:', error)
        }
    }

    const statusBadge = (status: string) => {
        const colors: Record<string, string> = {
            ACTIVE: 'bg-green-100 text-green-700 border-green-200',
            REVOKED: 'bg-red-100 text-red-700 border-red-200',
            EXPIRED: 'bg-yellow-100 text-yellow-700 border-yellow-200',
        }
        return (
            <span className={`px-2.5 py-1 rounded-full text-[11px] font-bold uppercase tracking-wider border ${colors[status] || 'bg-gray-100 text-gray-600'}`}>
                {status}
            </span>
        )
    }

    return (
        <div className="space-y-6">
            {/* Header */}
            <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
                <div>
                    <h1 className="text-2xl sm:text-3xl font-bold text-gray-800 flex items-center gap-3">
                        <IdCard className="w-8 h-8 text-red-600" />
                        ID Card Management
                    </h1>
                    <p className="text-sm text-gray-500 mt-1">Issue and manage media representative ID cards</p>
                </div>
                <Link
                    href="/admin/id-cards/create"
                    className="flex items-center gap-2 px-5 py-2.5 bg-red-600 text-white rounded-lg hover:bg-red-700 transition-colors font-medium shadow-md"
                >
                    <Plus className="w-5 h-5" />
                    Issue New Card
                </Link>
            </div>

            {/* Search & Filters */}
            <div className="bg-white rounded-xl shadow-lg p-5">
                <div className="flex flex-col sm:flex-row gap-3">
                    <div className="relative flex-1">
                        <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-400" />
                        <input
                            type="text"
                            placeholder="Search by name, license number, ID, or email..."
                            value={search}
                            onChange={(e) => setSearch(e.target.value)}
                            className="w-full pl-10 pr-4 py-2.5 border border-gray-300 rounded-lg focus:ring-2 focus:ring-red-500 focus:border-red-500 outline-none text-sm"
                        />
                    </div>
                    <select
                        value={statusFilter}
                        onChange={(e) => setStatusFilter(e.target.value)}
                        className="px-4 py-2.5 border border-gray-300 rounded-lg focus:ring-2 focus:ring-red-500 focus:border-red-500 outline-none text-sm bg-white"
                    >
                        <option value="">All Status</option>
                        <option value="ACTIVE">Active</option>
                        <option value="REVOKED">Revoked</option>
                        <option value="EXPIRED">Expired</option>
                    </select>
                </div>
            </div>

            {/* Cards Table */}
            <div className="bg-white rounded-xl shadow-lg overflow-hidden">
                {loading ? (
                    <div className="py-20 text-center">
                        <Loader2 className="w-8 h-8 animate-spin mx-auto text-red-600 mb-3" />
                        <p className="text-gray-500">Loading cards...</p>
                    </div>
                ) : cards.length === 0 ? (
                    <div className="py-20 text-center">
                        <IdCard className="w-16 h-16 mx-auto text-gray-300 mb-4" />
                        <h3 className="text-lg font-semibold text-gray-700 mb-1">No ID Cards Found</h3>
                        <p className="text-gray-500 text-sm mb-4">
                            {search || statusFilter ? 'No cards match your search criteria.' : 'Get started by issuing your first ID card.'}
                        </p>
                        {!search && !statusFilter && (
                            <Link
                                href="/admin/id-cards/create"
                                className="inline-flex items-center gap-2 px-5 py-2.5 bg-red-600 text-white rounded-lg hover:bg-red-700 transition-colors font-medium"
                            >
                                <Plus className="w-4 h-4" />
                                Issue First Card
                            </Link>
                        )}
                    </div>
                ) : (
                    <>
                        <div className="overflow-x-auto">
                            <table className="w-full text-sm">
                                <thead className="bg-gray-50 border-b border-gray-200">
                                    <tr>
                                        <th className="text-left px-5 py-3 font-semibold text-gray-600">Name</th>
                                        <th className="text-left px-5 py-3 font-semibold text-gray-600">ID Number</th>
                                        <th className="text-left px-5 py-3 font-semibold text-gray-600">License Number</th>
                                        <th className="text-left px-5 py-3 font-semibold text-gray-600">Designation</th>
                                        <th className="text-left px-5 py-3 font-semibold text-gray-600">Status</th>
                                        <th className="text-left px-5 py-3 font-semibold text-gray-600">Created</th>
                                        <th className="text-right px-5 py-3 font-semibold text-gray-600">Actions</th>
                                    </tr>
                                </thead>
                                <tbody className="divide-y divide-gray-100">
                                    {cards.map(card => (
                                        <tr key={card.id} className="hover:bg-gray-50 transition-colors">
                                            <td className="px-5 py-3.5">
                                                <div className="font-medium text-gray-900">{card.fullName}</div>
                                                <div className="text-xs text-gray-500">{card.email}</div>
                                            </td>
                                            <td className="px-5 py-3.5 font-mono text-xs text-gray-700">{card.idNumber}</td>
                                            <td className="px-5 py-3.5 font-mono text-xs text-gray-700">{card.licenseNumber}</td>
                                            <td className="px-5 py-3.5 text-gray-700">{card.designation}</td>
                                            <td className="px-5 py-3.5">{statusBadge(card.status)}</td>
                                            <td className="px-5 py-3.5 text-gray-500 text-xs">
                                                {new Date(card.createdAt).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' })}
                                            </td>
                                            <td className="px-5 py-3.5">
                                                <div className="flex items-center justify-end gap-2">
                                                    <Link
                                                        href={`/admin/id-cards/${card.id}`}
                                                        className="p-2 hover:bg-blue-50 rounded-lg transition-colors text-blue-600"
                                                        title="View Card"
                                                    >
                                                        <Eye className="w-4 h-4" />
                                                    </Link>
                                                    {card.status === 'ACTIVE' ? (
                                                        <button
                                                            onClick={() => handleStatusChange(card.id, 'REVOKED')}
                                                            className="p-2 hover:bg-red-50 rounded-lg transition-colors text-red-600"
                                                            title="Revoke Card"
                                                        >
                                                            <Ban className="w-4 h-4" />
                                                        </button>
                                                    ) : (
                                                        <button
                                                            onClick={() => handleStatusChange(card.id, 'ACTIVE')}
                                                            className="p-2 hover:bg-green-50 rounded-lg transition-colors text-green-600"
                                                            title="Activate Card"
                                                        >
                                                            <CheckCircle className="w-4 h-4" />
                                                        </button>
                                                    )}
                                                </div>
                                            </td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>

                        {/* Pagination */}
                        {pagination.totalPages > 1 && (
                            <div className="flex items-center justify-between px-5 py-3 border-t border-gray-200 bg-gray-50">
                                <span className="text-sm text-gray-600">
                                    Showing {(pagination.page - 1) * 15 + 1}-{Math.min(pagination.page * 15, pagination.total)} of {pagination.total}
                                </span>
                                <div className="flex gap-2">
                                    <button
                                        disabled={pagination.page <= 1}
                                        onClick={() => fetchCards(pagination.page - 1)}
                                        className="px-3 py-1.5 text-sm border border-gray-300 rounded-lg hover:bg-gray-100 disabled:opacity-50 disabled:cursor-not-allowed"
                                    >
                                        Previous
                                    </button>
                                    <button
                                        disabled={pagination.page >= pagination.totalPages}
                                        onClick={() => fetchCards(pagination.page + 1)}
                                        className="px-3 py-1.5 text-sm border border-gray-300 rounded-lg hover:bg-gray-100 disabled:opacity-50 disabled:cursor-not-allowed"
                                    >
                                        Next
                                    </button>
                                </div>
                            </div>
                        )}
                    </>
                )}
            </div>
        </div>
    )
}
