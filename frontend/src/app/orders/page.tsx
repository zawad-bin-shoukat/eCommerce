'use client';

import { useQuery } from '@tanstack/react-query';
import { api } from '@/lib/api';
import { useAuthStore } from '@/lib/store';
import Link from 'next/link';
import { HiOutlineClipboardList, HiOutlineEye } from 'react-icons/hi';

const statusStyles: Record<string, string> = {
    PENDING: 'badge-warning',
    CONFIRMED: 'badge-primary',
    PAID: 'badge-success',
    SHIPPED: 'badge-primary',
    DELIVERED: 'badge-success',
    CANCELLED: 'badge-danger',
    REFUNDED: 'badge-danger',
};

export default function OrdersPage() {
    const { isAuthenticated } = useAuthStore();

    const { data: orders, isLoading } = useQuery({
        queryKey: ['orders'],
        queryFn: () => api.get<any[]>('/api/orders'),
        enabled: isAuthenticated,
    });

    if (!isAuthenticated) {
        return (
            <div className="max-w-7xl mx-auto px-4 py-20 text-center animate-fade-in">
                <HiOutlineClipboardList className="w-16 h-16 text-surface-600 mx-auto mb-4" />
                <h1 className="text-2xl font-bold text-white mb-2">Sign in to view orders</h1>
                <Link href="/auth/login" className="btn-primary mt-4">Sign In</Link>
            </div>
        );
    }

    return (
        <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-8 animate-fade-in">
            <h1 className="text-3xl font-bold text-white mb-8">My Orders</h1>

            {isLoading ? (
                <div className="space-y-4">
                    {[1, 2, 3].map((i) => (
                        <div key={i} className="card p-6 animate-pulse">
                            <div className="h-4 w-32 bg-surface-800 rounded mb-3" />
                            <div className="h-3 w-48 bg-surface-800 rounded" />
                        </div>
                    ))}
                </div>
            ) : !orders || orders.length === 0 ? (
                <div className="text-center py-16">
                    <HiOutlineClipboardList className="w-16 h-16 text-surface-600 mx-auto mb-4" />
                    <h2 className="text-xl font-semibold text-surface-300 mb-2">No orders yet</h2>
                    <p className="text-surface-500 mb-6">Place your first order to see it here.</p>
                    <Link href="/shop" className="btn-primary">Browse Shop</Link>
                </div>
            ) : (
                <div className="space-y-4">
                    {orders.map((order: any) => (
                        <div key={order.id} className="card p-4 sm:p-6">
                            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                                <div className="space-y-1">
                                    <div className="flex items-center gap-3">
                                        <h3 className="font-semibold text-surface-100 text-sm">
                                            Order #{order.id.slice(0, 8).toUpperCase()}
                                        </h3>
                                        <span className={statusStyles[order.status] || 'badge-primary'}>
                                            {order.status}
                                        </span>
                                    </div>
                                    <p className="text-surface-500 text-xs">
                                        {new Date(order.createdAt).toLocaleDateString('en-US', {
                                            year: 'numeric', month: 'long', day: 'numeric',
                                        })}
                                        {' · '}
                                        {order.items?.length || 0} item(s)
                                    </p>
                                </div>

                                <div className="flex items-center gap-4">
                                    <div className="text-right">
                                        <p className="text-lg font-bold gradient-text">${Number(order.total).toFixed(2)}</p>
                                    </div>
                                </div>
                            </div>

                            {/* Order Items Preview */}
                            {order.items && order.items.length > 0 && (
                                <div className="mt-4 pt-4 border-t border-surface-800 grid grid-cols-1 sm:grid-cols-2 gap-2">
                                    {order.items.slice(0, 4).map((item: any) => (
                                        <div key={item.id} className="flex items-center gap-3 p-2 bg-surface-800/30 rounded-lg">
                                            <div className="w-10 h-10 rounded-lg bg-surface-800 flex items-center justify-center shrink-0">
                                                <span className="text-lg">📦</span>
                                            </div>
                                            <div className="min-w-0 flex-1">
                                                <p className="text-xs text-surface-300 truncate">{item.name || `Product #${item.productId?.slice(0, 6)}`}</p>
                                                <p className="text-xs text-surface-500">Qty: {item.quantity} · ${Number(item.price).toFixed(2)}</p>
                                            </div>
                                        </div>
                                    ))}
                                    {order.items.length > 4 && (
                                        <p className="text-xs text-surface-500 col-span-full text-center">+{order.items.length - 4} more item(s)</p>
                                    )}
                                </div>
                            )}
                        </div>
                    ))}
                </div>
            )}
        </div>
    );
}
