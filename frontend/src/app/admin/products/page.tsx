'use client';

import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import Link from 'next/link';
import toast from 'react-hot-toast';
import { api } from '@/lib/api';
import { useAuthStore } from '@/lib/store';
import {
    HiOutlineShieldCheck,
    HiOutlineCube,
    HiOutlinePlus,
    HiOutlinePencil,
    HiOutlineTrash,
    HiArrowLeft,
} from 'react-icons/hi';

export default function AdminProductsPage() {
    const { isAuthenticated, user } = useAuthStore();
    const queryClient = useQueryClient();
    const [page, setPage] = useState(1);

    const { data, isLoading } = useQuery({
        queryKey: ['admin-products', page],
        queryFn: () => api.get<any>('/api/products', { page, limit: 20 }),
        enabled: isAuthenticated,
    });

    const deleteMutation = useMutation({
        mutationFn: (id: string) => api.delete(`/api/products/${id}`),
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: ['admin-products'] });
            toast.success('Product deleted');
        },
        onError: (err: any) => toast.error(err.message || 'Failed to delete'),
    });

    if (!isAuthenticated || (user?.role !== 'ADMIN' && user?.role !== 'SUPER_ADMIN')) {
        return (
            <div className="max-w-7xl mx-auto px-4 py-20 text-center animate-fade-in">
                <HiOutlineShieldCheck className="w-16 h-16 text-surface-600 mx-auto mb-4" />
                <h1 className="text-2xl font-bold text-white mb-2">Admin Access Required</h1>
                <Link href="/" className="btn-primary mt-4">Go Home</Link>
            </div>
        );
    }

    const products = data?.data || [];
    const totalPages = data?.meta?.totalPages || 1;

    return (
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 animate-fade-in">
            {/* Header */}
            <div className="flex items-center justify-between mb-8">
                <div className="flex items-center gap-3">
                    <Link href="/admin" className="p-2 rounded-lg hover:bg-surface-800 text-surface-400 hover:text-white transition-colors">
                        <HiArrowLeft className="w-5 h-5" />
                    </Link>
                    <div>
                        <h1 className="text-2xl font-bold text-white">Products</h1>
                        <p className="text-surface-500 text-sm">Manage your product catalog</p>
                    </div>
                </div>
                <Link href="/admin/products/new" className="btn-primary gap-2">
                    <HiOutlinePlus className="w-4 h-4" /> Add Product
                </Link>
            </div>

            {/* Table */}
            {isLoading ? (
                <div className="space-y-3">
                    {[...Array(5)].map((_, i) => (
                        <div key={i} className="card p-4 animate-pulse flex gap-4">
                            <div className="w-12 h-12 bg-surface-800 rounded-xl" />
                            <div className="flex-1 space-y-2">
                                <div className="h-4 w-48 bg-surface-800 rounded" />
                                <div className="h-3 w-24 bg-surface-800 rounded" />
                            </div>
                        </div>
                    ))}
                </div>
            ) : products.length === 0 ? (
                <div className="text-center py-16">
                    <HiOutlineCube className="w-16 h-16 text-surface-600 mx-auto mb-4" />
                    <h2 className="text-xl font-semibold text-surface-300 mb-2">No products yet</h2>
                    <p className="text-surface-500 mb-6">Create your first product to start selling.</p>
                    <Link href="/admin/products/new" className="btn-primary">Create Product</Link>
                </div>
            ) : (
                <>
                    <div className="card overflow-hidden">
                        <table className="w-full text-sm">
                            <thead>
                                <tr className="bg-surface-800/50 text-surface-400 text-left">
                                    <th className="px-4 py-3 font-medium">Product</th>
                                    <th className="px-4 py-3 font-medium hidden sm:table-cell">SKU</th>
                                    <th className="px-4 py-3 font-medium">Price</th>
                                    <th className="px-4 py-3 font-medium hidden sm:table-cell">Status</th>
                                    <th className="px-4 py-3 font-medium text-right">Actions</th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-surface-800">
                                {products.map((product: any) => (
                                    <tr key={product.id} className="hover:bg-surface-800/30 transition-colors">
                                        <td className="px-4 py-3">
                                            <div className="flex items-center gap-3">
                                                <div className="w-10 h-10 rounded-lg bg-surface-800 overflow-hidden shrink-0">
                                                    {product.images?.[0]?.url ? (
                                                        <img src={product.images[0].url} alt="" className="w-full h-full object-cover" />
                                                    ) : (
                                                        <div className="w-full h-full flex items-center justify-center text-lg">📦</div>
                                                    )}
                                                </div>
                                                <div className="min-w-0">
                                                    <p className="font-medium text-surface-100 truncate">{product.name}</p>
                                                    <p className="text-xs text-surface-500 truncate">{product.category?.name || 'Uncategorized'}</p>
                                                </div>
                                            </div>
                                        </td>
                                        <td className="px-4 py-3 text-surface-400 font-mono text-xs hidden sm:table-cell">{product.sku}</td>
                                        <td className="px-4 py-3">
                                            <span className="font-semibold text-white">${Number(product.price).toFixed(2)}</span>
                                            {product.compareAtPrice && (
                                                <span className="text-xs text-surface-500 line-through ml-2">
                                                    ${Number(product.compareAtPrice).toFixed(2)}
                                                </span>
                                            )}
                                        </td>
                                        <td className="px-4 py-3 hidden sm:table-cell">
                                            <span className={`badge text-xs ${product.isActive !== false ? 'badge-success' : 'badge-danger'}`}>
                                                {product.isActive !== false ? 'Active' : 'Draft'}
                                            </span>
                                        </td>
                                        <td className="px-4 py-3 text-right">
                                            <div className="flex items-center justify-end gap-1">
                                                <Link
                                                    href={`/admin/products/${product.id}/edit`}
                                                    className="p-2 rounded-lg hover:bg-surface-700 text-surface-400 hover:text-primary-400 transition-colors"
                                                >
                                                    <HiOutlinePencil className="w-4 h-4" />
                                                </Link>
                                                <button
                                                    onClick={() => {
                                                        if (confirm(`Delete "${product.name}"? This cannot be undone.`)) {
                                                            deleteMutation.mutate(product.id);
                                                        }
                                                    }}
                                                    className="p-2 rounded-lg hover:bg-red-500/10 text-surface-400 hover:text-red-400 transition-colors"
                                                >
                                                    <HiOutlineTrash className="w-4 h-4" />
                                                </button>
                                            </div>
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>

                    {/* Pagination */}
                    {totalPages > 1 && (
                        <div className="flex justify-center gap-2 mt-6">
                            {[...Array(totalPages)].map((_, i) => (
                                <button
                                    key={i}
                                    onClick={() => setPage(i + 1)}
                                    className={`w-9 h-9 rounded-lg text-sm font-medium transition-colors ${page === i + 1 ? 'bg-primary-600 text-white' : 'bg-surface-800 text-surface-400 hover:bg-surface-700'
                                        }`}
                                >
                                    {i + 1}
                                </button>
                            ))}
                        </div>
                    )}
                </>
            )}
        </div>
    );
}
