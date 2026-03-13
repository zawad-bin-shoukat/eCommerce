'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import toast from 'react-hot-toast';
import { api } from '@/lib/api';
import { useAuthStore } from '@/lib/store';
import { HiOutlineShoppingCart, HiCheck } from 'react-icons/hi';

interface Variant {
    id: string;
    name: string;
    price: number;
}

interface AddToCartButtonProps {
    productId: string;
    variants?: Variant[];
}

export default function AddToCartButton({ productId, variants }: AddToCartButtonProps) {
    const router = useRouter();
    const { isAuthenticated } = useAuthStore();
    const [quantity, setQuantity] = useState(1);
    const [selectedVariant, setSelectedVariant] = useState<string | null>(null);
    const [loading, setLoading] = useState(false);
    const [added, setAdded] = useState(false);

    const handleAddToCart = async () => {
        if (!isAuthenticated) {
            toast.error('Please sign in to add items to cart');
            router.push('/auth/login');
            return;
        }

        setLoading(true);
        try {
            await api.post('/api/cart/items', {
                productId,
                quantity,
                ...(selectedVariant ? { variantId: selectedVariant } : {}),
            });
            setAdded(true);
            toast.success('Added to cart!');
            setTimeout(() => setAdded(false), 2000);
        } catch (err: any) {
            toast.error(err.message || 'Failed to add to cart');
        } finally {
            setLoading(false);
        }
    };

    return (
        <div className="space-y-4 pt-4">
            {/* Variant Selector */}
            {variants && variants.length > 0 && (
                <div>
                    <h3 className="text-sm font-semibold text-surface-300 mb-2">Variants</h3>
                    <div className="flex flex-wrap gap-2">
                        {variants.map((v) => (
                            <button
                                key={v.id}
                                onClick={() => setSelectedVariant(selectedVariant === v.id ? null : v.id)}
                                className={`px-4 py-2 rounded-xl border text-sm transition-colors ${selectedVariant === v.id
                                        ? 'border-primary-500 text-primary-400 bg-primary-500/10'
                                        : 'border-surface-700 text-surface-300 hover:border-primary-500 hover:text-primary-400'
                                    }`}
                            >
                                {v.name} — ${Number(v.price).toFixed(2)}
                            </button>
                        ))}
                    </div>
                </div>
            )}

            {/* Quantity + Add to Cart */}
            <div className="flex gap-3">
                <div className="flex items-center bg-surface-800 rounded-xl border border-surface-700">
                    <button
                        type="button"
                        onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                        className="px-4 py-3 text-surface-400 hover:text-white transition-colors"
                        aria-label="Decrease quantity"
                    >
                        −
                    </button>
                    <span className="px-3 text-white font-medium min-w-[2rem] text-center">{quantity}</span>
                    <button
                        type="button"
                        onClick={() => setQuantity((q) => q + 1)}
                        className="px-4 py-3 text-surface-400 hover:text-white transition-colors"
                        aria-label="Increase quantity"
                    >
                        +
                    </button>
                </div>

                <button
                    onClick={handleAddToCart}
                    disabled={loading}
                    className="btn-primary flex-1 py-3 gap-2 disabled:opacity-50 disabled:cursor-not-allowed"
                >
                    {loading ? (
                        <svg className="animate-spin w-5 h-5" fill="none" viewBox="0 0 24 24">
                            <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                            <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v8z" />
                        </svg>
                    ) : added ? (
                        <>
                            <HiCheck className="w-5 h-5" /> Added!
                        </>
                    ) : (
                        <>
                            <HiOutlineShoppingCart className="w-5 h-5" /> Add to Cart
                        </>
                    )}
                </button>
            </div>
        </div>
    );
}
