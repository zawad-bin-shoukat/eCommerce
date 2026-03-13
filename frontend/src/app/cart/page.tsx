'use client';

import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import Link from 'next/link';
import toast from 'react-hot-toast';
import { api } from '@/lib/api';
import { useAuthStore } from '@/lib/store';
import { HiOutlineTrash, HiOutlineShoppingBag, HiArrowRight } from 'react-icons/hi';

export default function CartPage() {
    const { isAuthenticated } = useAuthStore();
    const queryClient = useQueryClient();

    const { data: cart, isLoading } = useQuery({
        queryKey: ['cart'],
        queryFn: () => api.get<any>('/api/cart'),
        enabled: isAuthenticated,
    });

    const updateMutation = useMutation({
        mutationFn: ({ itemId, quantity }: { itemId: string; quantity: number }) =>
            api.put(`/api/cart/items/${itemId}`, { quantity }),
        onSuccess: () => queryClient.invalidateQueries({ queryKey: ['cart'] }),
        onError: (err: any) => toast.error(err.message),
    });

    const removeMutation = useMutation({
        mutationFn: (itemId: string) => api.delete(`/api/cart/items/${itemId}`),
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: ['cart'] });
            toast.success('Item removed');
        },
        onError: (err: any) => toast.error(err.message),
    });

    if (!isAuthenticated) {
        return (
            <div className="max-w-7xl mx-auto px-4 py-20 text-center animate-fade-in">
                <HiOutlineShoppingBag className="w-16 h-16 text-surface-600 mx-auto mb-4" />
                <h1 className="text-2xl font-bold text-white mb-2">Sign in to view cart</h1>
                <p className="text-surface-500 mb-6">You need to be logged in to manage your cart.</p>
                <Link href="/auth/login" className="btn-primary">Sign In</Link>
            </div>
        );
    }

    const items = cart?.items || [];
    const subtotal = items.reduce((sum: number, item: any) => sum + (Number(item.price) * item.quantity), 0);

    return (
        <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-8 animate-fade-in">
            <h1 className="text-3xl font-bold text-white mb-8">Shopping Cart</h1>

            {isLoading ? (
                <div className="space-y-4">
                    {[1, 2, 3].map((i) => (
                        <div key={i} className="card p-6 animate-pulse flex gap-4">
                            <div className="w-20 h-20 bg-surface-800 rounded-xl" />
                            <div className="flex-1 space-y-2">
                                <div className="h-4 w-48 bg-surface-800 rounded" />
                                <div className="h-3 w-24 bg-surface-800 rounded" />
                            </div>
                        </div>
                    ))}
                </div>
            ) : items.length === 0 ? (
                <div className="text-center py-16">
                    <HiOutlineShoppingBag className="w-16 h-16 text-surface-600 mx-auto mb-4" />
                    <h2 className="text-xl font-semibold text-surface-300 mb-2">Your cart is empty</h2>
                    <p className="text-surface-500 mb-6">Add some products to get started.</p>
                    <Link href="/shop" className="btn-primary">Browse Shop</Link>
                </div>
            ) : (
                <div className="grid lg:grid-cols-3 gap-8">
                    {/* Cart Items */}
                    <div className="lg:col-span-2 space-y-4">
                        {items.map((item: any) => (
                            <div key={item.id} className="card p-4 sm:p-6 flex gap-4">
                                <div className="w-20 h-20 sm:w-24 sm:h-24 rounded-xl bg-surface-800 overflow-hidden shrink-0">
                                    <div className="w-full h-full flex items-center justify-center">
                                        <span className="text-3xl">📦</span>
                                    </div>
                                </div>
                                <div className="flex-1 min-w-0">
                                    <h3 className="font-semibold text-surface-100 text-sm sm:text-base truncate">
                                        Product #{item.productId.slice(0, 8)}
                                    </h3>
                                    {item.variantId && (
                                        <p className="text-xs text-surface-500 mt-0.5">Variant: {item.variantId.slice(0, 8)}</p>
                                    )}
                                    <p className="text-primary-400 font-bold mt-1">${Number(item.price).toFixed(2)}</p>
                                    <div className="flex items-center gap-3 mt-2">
                                        <div className="flex items-center bg-surface-800 rounded-lg border border-surface-700">
                                            <button
                                                onClick={() => updateMutation.mutate({ itemId: item.id, quantity: Math.max(1, item.quantity - 1) })}
                                                className="px-3 py-1 text-surface-400 hover:text-white text-sm"
                                            >−</button>
                                            <span className="px-2 text-sm text-white">{item.quantity}</span>
                                            <button
                                                onClick={() => updateMutation.mutate({ itemId: item.id, quantity: item.quantity + 1 })}
                                                className="px-3 py-1 text-surface-400 hover:text-white text-sm"
                                            >+</button>
                                        </div>
                                        <button
                                            onClick={() => removeMutation.mutate(item.id)}
                                            className="p-1.5 rounded-lg hover:bg-red-500/10 text-surface-500 hover:text-red-400 transition-colors"
                                        >
                                            <HiOutlineTrash className="w-4 h-4" />
                                        </button>
                                    </div>
                                </div>
                                <div className="text-right">
                                    <p className="font-bold text-white">${(Number(item.price) * item.quantity).toFixed(2)}</p>
                                </div>
                            </div>
                        ))}
                    </div>

                    {/* Summary */}
                    <div className="lg:col-span-1">
                        <div className="card-glass p-6 sticky top-24">
                            <h3 className="font-semibold text-white text-lg mb-4">Order Summary</h3>
                            <div className="space-y-3 text-sm">
                                <div className="flex justify-between text-surface-400">
                                    <span>Subtotal ({items.length} items)</span>
                                    <span className="text-white">${subtotal.toFixed(2)}</span>
                                </div>
                                <div className="flex justify-between text-surface-400">
                                    <span>Shipping</span>
                                    <span className="text-emerald-400">Free</span>
                                </div>
                                <div className="flex justify-between text-surface-400">
                                    <span>Tax</span>
                                    <span className="text-white">${(subtotal * 0.08).toFixed(2)}</span>
                                </div>
                                <div className="border-t border-surface-700 pt-3 flex justify-between">
                                    <span className="font-semibold text-white">Total</span>
                                    <span className="text-xl font-bold gradient-text">${(subtotal * 1.08).toFixed(2)}</span>
                                </div>
                            </div>
                            <Link href="/checkout" className="btn-primary w-full mt-6 gap-2">
                                Checkout <HiArrowRight className="w-4 h-4" />
                            </Link>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
}
