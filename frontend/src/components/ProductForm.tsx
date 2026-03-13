'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { useQuery } from '@tanstack/react-query';
import toast from 'react-hot-toast';
import Link from 'next/link';
import { api } from '@/lib/api';
import { useAuthStore } from '@/lib/store';
import { HiArrowLeft, HiOutlinePhotograph, HiOutlineTrash, HiOutlinePlus } from 'react-icons/hi';

interface ProductFormProps {
    productId?: string; // if present, we're editing
}

export default function ProductForm({ productId }: ProductFormProps) {
    const router = useRouter();
    const { isAuthenticated, user } = useAuthStore();
    const isEdit = !!productId;

    const [loading, setLoading] = useState(false);
    const [form, setForm] = useState({
        name: '',
        description: '',
        shortDescription: '',
        sku: '',
        price: '',
        compareAtPrice: '',
        categoryId: '',
        isDigital: false,
        isActive: true,
    });
    const [imageUrls, setImageUrls] = useState<string[]>(['']);

    // Fetch categories for dropdown
    const { data: categories } = useQuery({
        queryKey: ['categories'],
        queryFn: () => api.get<any[]>('/api/categories'),
        enabled: isAuthenticated,
    });

    // If editing, fetch existing product
    const { data: existing, isLoading: loadingProduct } = useQuery({
        queryKey: ['product', productId],
        queryFn: () => api.get<any>(`/api/products/${productId}`),
        enabled: isAuthenticated && isEdit,
    });

    useEffect(() => {
        if (existing && isEdit) {
            setForm({
                name: existing.name || '',
                description: existing.description || '',
                shortDescription: existing.shortDescription || '',
                sku: existing.sku || '',
                price: String(existing.price || ''),
                compareAtPrice: existing.compareAtPrice ? String(existing.compareAtPrice) : '',
                categoryId: existing.categoryId || '',
                isDigital: existing.isDigital || false,
                isActive: existing.isActive !== false,
            });
            if (existing.images?.length > 0) {
                setImageUrls(existing.images.map((img: any) => img.url));
            }
        }
    }, [existing, isEdit]);

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!form.name || !form.sku || !form.price) {
            toast.error('Name, SKU, and Price are required');
            return;
        }

        setLoading(true);
        try {
            const payload = {
                name: form.name,
                description: form.description || undefined,
                shortDescription: form.shortDescription || undefined,
                sku: form.sku,
                price: parseFloat(form.price),
                compareAtPrice: form.compareAtPrice ? parseFloat(form.compareAtPrice) : undefined,
                categoryId: form.categoryId || undefined,
                isDigital: form.isDigital,
                isActive: form.isActive,
            };

            let product: any;
            if (isEdit) {
                product = await api.put(`/api/products/${productId}`, payload);
                toast.success('Product updated!');
            } else {
                product = await api.post<any>('/api/products', payload);
                toast.success('Product created!');
            }

            // Add images (for new products, or new images for existing)
            const validUrls = imageUrls.filter(u => u.trim());
            if (validUrls.length > 0) {
                const pid = product?.id || productId;
                const existingUrls = existing?.images?.map((img: any) => img.url) || [];
                for (const url of validUrls) {
                    if (!existingUrls.includes(url)) {
                        try {
                            await api.post(`/api/products/${pid}/images`, {
                                url,
                                isPrimary: validUrls.indexOf(url) === 0,
                            });
                        } catch {
                            // Image add failed silently — product still saved
                        }
                    }
                }
            }

            router.push('/admin/products');
        } catch (err: any) {
            toast.error(err.message || 'Failed to save product');
        } finally {
            setLoading(false);
        }
    };

    if (!isAuthenticated || (user?.role !== 'ADMIN' && user?.role !== 'SUPER_ADMIN')) {
        return (
            <div className="max-w-7xl mx-auto px-4 py-20 text-center">
                <h1 className="text-2xl font-bold text-white mb-2">Admin Access Required</h1>
            </div>
        );
    }

    if (isEdit && loadingProduct) {
        return (
            <div className="max-w-4xl mx-auto px-4 py-8">
                <div className="card p-8 animate-pulse space-y-4">
                    <div className="h-6 w-48 bg-surface-800 rounded" />
                    <div className="h-10 w-full bg-surface-800 rounded" />
                    <div className="h-10 w-full bg-surface-800 rounded" />
                </div>
            </div>
        );
    }

    const inputClass = 'input';
    const labelClass = 'block text-sm font-medium text-surface-300 mb-1.5';

    return (
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-8 animate-fade-in">
            {/* Header */}
            <div className="flex items-center gap-3 mb-8">
                <Link href="/admin/products" className="p-2 rounded-lg hover:bg-surface-800 text-surface-400 hover:text-white transition-colors">
                    <HiArrowLeft className="w-5 h-5" />
                </Link>
                <h1 className="text-2xl font-bold text-white">{isEdit ? 'Edit Product' : 'New Product'}</h1>
            </div>

            <form onSubmit={handleSubmit} className="space-y-6">
                {/* Basic Info */}
                <div className="card-glass p-6">
                    <h2 className="text-lg font-semibold text-white mb-4">Basic Information</h2>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                        <div className="sm:col-span-2">
                            <label className={labelClass}>Product Name *</label>
                            <input className={inputClass} placeholder="iPhone 15 Pro Max" value={form.name}
                                onChange={e => setForm({ ...form, name: e.target.value })} required />
                        </div>
                        <div>
                            <label className={labelClass}>SKU *</label>
                            <input className={inputClass} placeholder="IPHONE-15-PM-256" value={form.sku}
                                onChange={e => setForm({ ...form, sku: e.target.value })} required />
                        </div>
                        <div>
                            <label className={labelClass}>Category</label>
                            <select className={inputClass} value={form.categoryId}
                                onChange={e => setForm({ ...form, categoryId: e.target.value })}>
                                <option value="">Uncategorized</option>
                                {(categories || []).map((cat: any) => (
                                    <option key={cat.id} value={cat.id}>{cat.name}</option>
                                ))}
                            </select>
                        </div>
                        <div className="sm:col-span-2">
                            <label className={labelClass}>Short Description</label>
                            <input className={inputClass} placeholder="Brief product summary" value={form.shortDescription}
                                onChange={e => setForm({ ...form, shortDescription: e.target.value })} />
                        </div>
                        <div className="sm:col-span-2">
                            <label className={labelClass}>Full Description</label>
                            <textarea className={`${inputClass} min-h-[120px]`} placeholder="Detailed product description..."
                                value={form.description}
                                onChange={e => setForm({ ...form, description: e.target.value })} />
                        </div>
                    </div>
                </div>

                {/* Pricing */}
                <div className="card-glass p-6">
                    <h2 className="text-lg font-semibold text-white mb-4">Pricing</h2>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                        <div>
                            <label className={labelClass}>Price *</label>
                            <input className={inputClass} type="number" step="0.01" min="0" placeholder="99.99"
                                value={form.price} onChange={e => setForm({ ...form, price: e.target.value })} required />
                        </div>
                        <div>
                            <label className={labelClass}>Compare-at Price</label>
                            <input className={inputClass} type="number" step="0.01" min="0" placeholder="129.99"
                                value={form.compareAtPrice} onChange={e => setForm({ ...form, compareAtPrice: e.target.value })} />
                        </div>
                    </div>
                </div>

                {/* Images */}
                <div className="card-glass p-6">
                    <div className="flex items-center justify-between mb-4">
                        <h2 className="text-lg font-semibold text-white">Images</h2>
                        <button type="button" onClick={() => setImageUrls([...imageUrls, ''])}
                            className="btn-ghost text-primary-400 text-sm gap-1">
                            <HiOutlinePlus className="w-4 h-4" /> Add Image
                        </button>
                    </div>
                    <div className="space-y-3">
                        {imageUrls.map((url, idx) => (
                            <div key={idx} className="flex gap-3 items-start">
                                <div className="w-12 h-12 rounded-lg bg-surface-800 overflow-hidden shrink-0">
                                    {url ? (
                                        <img src={url} alt="" className="w-full h-full object-cover"
                                            onError={e => (e.currentTarget.style.display = 'none')} />
                                    ) : (
                                        <div className="w-full h-full flex items-center justify-center">
                                            <HiOutlinePhotograph className="w-5 h-5 text-surface-600" />
                                        </div>
                                    )}
                                </div>
                                <input
                                    className={`${inputClass} flex-1`}
                                    placeholder="https://example.com/product-image.jpg"
                                    value={url}
                                    onChange={e => {
                                        const updated = [...imageUrls];
                                        updated[idx] = e.target.value;
                                        setImageUrls(updated);
                                    }}
                                />
                                {imageUrls.length > 1 && (
                                    <button type="button" onClick={() => setImageUrls(imageUrls.filter((_, i) => i !== idx))}
                                        className="p-2 rounded-lg hover:bg-red-500/10 text-surface-400 hover:text-red-400">
                                        <HiOutlineTrash className="w-4 h-4" />
                                    </button>
                                )}
                            </div>
                        ))}
                        <p className="text-xs text-surface-600">
                            Enter image URLs. The first image will be the primary product image.
                        </p>
                    </div>
                </div>

                {/* Settings */}
                <div className="card-glass p-6">
                    <h2 className="text-lg font-semibold text-white mb-4">Settings</h2>
                    <div className="space-y-3">
                        <label className="flex items-center gap-3 cursor-pointer">
                            <input type="checkbox" className="form-checkbox rounded border-surface-600 bg-surface-800 text-primary-500"
                                checked={form.isActive}
                                onChange={e => setForm({ ...form, isActive: e.target.checked })} />
                            <span className="text-surface-300 text-sm">Active (visible in shop)</span>
                        </label>
                        <label className="flex items-center gap-3 cursor-pointer">
                            <input type="checkbox" className="form-checkbox rounded border-surface-600 bg-surface-800 text-primary-500"
                                checked={form.isDigital}
                                onChange={e => setForm({ ...form, isDigital: e.target.checked })} />
                            <span className="text-surface-300 text-sm">Digital product (no shipping)</span>
                        </label>
                    </div>
                </div>

                {/* Submit */}
                <div className="flex gap-3 justify-end">
                    <Link href="/admin/products" className="btn-secondary px-6 py-3">Cancel</Link>
                    <button type="submit" disabled={loading} className="btn-primary px-8 py-3 disabled:opacity-50">
                        {loading ? 'Saving...' : isEdit ? 'Update Product' : 'Create Product'}
                    </button>
                </div>
            </form>
        </div>
    );
}
