'use client';

import { useQuery } from '@tanstack/react-query';
import { api } from '@/lib/api';
import { useAuthStore } from '@/lib/store';
import Link from 'next/link';
import {
    HiOutlineShieldCheck,
    HiOutlineCube,
    HiOutlineShoppingCart,
    HiOutlineClipboardList,
    HiOutlineCreditCard,
    HiOutlineUsers,
    HiOutlineHeart,
} from 'react-icons/hi';

export default function AdminPage() {
    const { isAuthenticated, user } = useAuthStore();

    const { data: healthData } = useQuery({
        queryKey: ['health-all'],
        queryFn: () => api.get<any>('/health/all'),
        refetchInterval: 30000,
    });

    if (!isAuthenticated || (user?.role !== 'ADMIN' && user?.role !== 'SUPER_ADMIN')) {
        return (
            <div className="max-w-7xl mx-auto px-4 py-20 text-center animate-fade-in">
                <HiOutlineShieldCheck className="w-16 h-16 text-surface-600 mx-auto mb-4" />
                <h1 className="text-2xl font-bold text-white mb-2">Admin Access Required</h1>
                <p className="text-surface-500 mb-6">You need admin privileges to access this page.</p>
                <Link href="/" className="btn-primary">Go Home</Link>
            </div>
        );
    }

    const services = healthData?.services || [];
    const stats = [
        { icon: HiOutlineCube, label: 'Products', value: '—', color: 'from-blue-500 to-cyan-500' },
        { icon: HiOutlineUsers, label: 'Users', value: '—', color: 'from-green-500 to-emerald-500' },
        { icon: HiOutlineClipboardList, label: 'Orders', value: '—', color: 'from-purple-500 to-violet-500' },
        { icon: HiOutlineCreditCard, label: 'Revenue', value: '$—', color: 'from-amber-500 to-orange-500' },
    ];

    return (
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 animate-fade-in">
            <div className="flex items-center justify-between mb-8">
                <div>
                    <h1 className="text-3xl font-bold text-white">Admin Dashboard</h1>
                    <p className="text-surface-500 mt-1">Manage your platform</p>
                </div>
                <span className="badge-primary text-sm">{user?.role}</span>
            </div>

            {/* Stats */}
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
                {stats.map((stat) => (
                    <div key={stat.label} className="card p-5">
                        <div className="flex items-center gap-3 mb-3">
                            <div className={`w-10 h-10 rounded-xl bg-gradient-to-br ${stat.color} flex items-center justify-center`}>
                                <stat.icon className="w-5 h-5 text-white" />
                            </div>
                            <span className="text-surface-500 text-sm">{stat.label}</span>
                        </div>
                        <p className="text-2xl font-bold text-white">{stat.value}</p>
                    </div>
                ))}
            </div>

            {/* Service Health */}
            <div className="card-glass p-6 mb-8">
                <div className="flex items-center justify-between mb-4">
                    <h2 className="text-lg font-semibold text-white">Service Health</h2>
                    <span className={`badge text-xs ${healthData?.status === 'ok' ? 'badge-success' : 'badge-warning'}`}>
                        {healthData?.status?.toUpperCase() || 'CHECKING...'}
                    </span>
                </div>
                <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3">
                    {services.length > 0 ? (
                        services.map((svc: any) => (
                            <div key={svc.name} className="p-3 bg-surface-800/50 rounded-xl border border-surface-700">
                                <div className="flex items-center gap-2 mb-1">
                                    <div className={`w-2 h-2 rounded-full ${svc.status === 'up' ? 'bg-emerald-400' : 'bg-red-400'}`} />
                                    <span className="text-sm font-medium text-surface-200 truncate">{svc.name}</span>
                                </div>
                                <p className="text-xs text-surface-500">
                                    {svc.status === 'up' ? `${svc.responseTime}ms` : 'Offline'}
                                </p>
                            </div>
                        ))
                    ) : (
                        <>
                            {['auth', 'user', 'product', 'cart', 'order', 'payment', 'notification'].map((name) => (
                                <div key={name} className="p-3 bg-surface-800/50 rounded-xl border border-surface-700">
                                    <div className="flex items-center gap-2 mb-1">
                                        <div className="w-2 h-2 rounded-full bg-surface-600" />
                                        <span className="text-sm font-medium text-surface-200">{name}-service</span>
                                    </div>
                                    <p className="text-xs text-surface-500">Not connected</p>
                                </div>
                            ))}
                        </>
                    )}
                </div>
            </div>

            {/* Quick Actions */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                {[
                    { title: 'Manage Products', desc: 'Add, edit, or remove products', href: '/admin/products', icon: HiOutlineCube },
                    { title: 'View Orders', desc: 'Track and manage customer orders', href: '/orders', icon: HiOutlineClipboardList },
                    { title: 'View Cart Activity', desc: 'Monitor active shopping carts', href: '/cart', icon: HiOutlineShoppingCart },
                ].map((action) => (
                    <Link key={action.title} href={action.href} className="card p-5 group hover:shadow-lg hover:shadow-primary-500/5 transition-all">
                        <action.icon className="w-8 h-8 text-primary-400 mb-3 group-hover:scale-110 transition-transform" />
                        <h3 className="font-semibold text-surface-200 group-hover:text-white transition-colors">{action.title}</h3>
                        <p className="text-surface-500 text-sm mt-1">{action.desc}</p>
                    </Link>
                ))}
            </div>
        </div>
    );
}
