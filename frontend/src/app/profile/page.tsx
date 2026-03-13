'use client';

import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import toast from 'react-hot-toast';
import { api } from '@/lib/api';
import { useAuthStore } from '@/lib/store';
import Link from 'next/link';
import { HiOutlineUser, HiOutlinePencil, HiOutlinePlus } from 'react-icons/hi';

export default function ProfilePage() {
    const { isAuthenticated, user } = useAuthStore();
    const queryClient = useQueryClient();

    const { data: profile, isLoading } = useQuery({
        queryKey: ['profile'],
        queryFn: () => api.get<any>('/api/users/profile'),
        enabled: isAuthenticated,
    });

    const { data: addresses } = useQuery({
        queryKey: ['addresses'],
        queryFn: () => api.get<any[]>('/api/users/addresses'),
        enabled: isAuthenticated,
    });

    const [editing, setEditing] = useState(false);
    const [form, setForm] = useState({ firstName: '', lastName: '', phone: '' });

    const updateProfile = useMutation({
        mutationFn: (data: any) => api.put('/api/users/profile', data),
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: ['profile'] });
            toast.success('Profile updated');
            setEditing(false);
        },
        onError: (err: any) => toast.error(err.message),
    });

    if (!isAuthenticated) {
        return (
            <div className="max-w-7xl mx-auto px-4 py-20 text-center animate-fade-in">
                <HiOutlineUser className="w-16 h-16 text-surface-600 mx-auto mb-4" />
                <h1 className="text-2xl font-bold text-white mb-2">Sign in to view profile</h1>
                <Link href="/auth/login" className="btn-primary mt-4">Sign In</Link>
            </div>
        );
    }

    return (
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-8 animate-fade-in">
            <h1 className="text-3xl font-bold text-white mb-8">My Profile</h1>

            <div className="grid md:grid-cols-2 gap-8">
                {/* Profile Card */}
                <div className="card-glass p-6">
                    <div className="flex items-center gap-4 mb-6">
                        <div className="w-16 h-16 rounded-2xl bg-gradient-to-br from-primary-500 to-accent-500 flex items-center justify-center">
                            <span className="text-white font-bold text-2xl">{user?.email?.[0]?.toUpperCase()}</span>
                        </div>
                        <div>
                            <h2 className="text-lg font-semibold text-white">
                                {profile?.firstName ? `${profile.firstName} ${profile.lastName}` : user?.email}
                            </h2>
                            <p className="text-surface-500 text-sm">{user?.email}</p>
                            <span className="badge-primary text-xs mt-1">{user?.role}</span>
                        </div>
                    </div>

                    {editing ? (
                        <div className="space-y-4">
                            <input
                                className="input"
                                placeholder="First Name"
                                value={form.firstName}
                                onChange={(e) => setForm({ ...form, firstName: e.target.value })}
                            />
                            <input
                                className="input"
                                placeholder="Last Name"
                                value={form.lastName}
                                onChange={(e) => setForm({ ...form, lastName: e.target.value })}
                            />
                            <input
                                className="input"
                                placeholder="Phone"
                                value={form.phone}
                                onChange={(e) => setForm({ ...form, phone: e.target.value })}
                            />
                            <div className="flex gap-2">
                                <button onClick={() => updateProfile.mutate(form)} className="btn-primary flex-1 py-2 text-sm">
                                    Save
                                </button>
                                <button onClick={() => setEditing(false)} className="btn-secondary flex-1 py-2 text-sm">
                                    Cancel
                                </button>
                            </div>
                        </div>
                    ) : (
                        <div className="space-y-3">
                            <div className="flex justify-between text-sm">
                                <span className="text-surface-500">Phone</span>
                                <span className="text-surface-200">{profile?.phone || '—'}</span>
                            </div>
                            <div className="flex justify-between text-sm">
                                <span className="text-surface-500">Member since</span>
                                <span className="text-surface-200">{profile?.createdAt ? new Date(profile.createdAt).toLocaleDateString() : '—'}</span>
                            </div>
                            <button
                                onClick={() => {
                                    setForm({
                                        firstName: profile?.firstName || '',
                                        lastName: profile?.lastName || '',
                                        phone: profile?.phone || '',
                                    });
                                    setEditing(true);
                                }}
                                className="btn-ghost text-primary-400 text-sm w-full justify-center gap-1 mt-2"
                            >
                                <HiOutlinePencil className="w-4 h-4" /> Edit Profile
                            </button>
                        </div>
                    )}
                </div>

                {/* Addresses */}
                <div className="card-glass p-6">
                    <div className="flex items-center justify-between mb-4">
                        <h3 className="font-semibold text-white">Addresses</h3>
                        <button className="btn-ghost text-primary-400 text-sm gap-1">
                            <HiOutlinePlus className="w-4 h-4" /> Add
                        </button>
                    </div>
                    {addresses && addresses.length > 0 ? (
                        <div className="space-y-3">
                            {addresses.map((addr: any) => (
                                <div key={addr.id} className="p-3 bg-surface-800/50 rounded-xl border border-surface-700 text-sm">
                                    <div className="flex items-center gap-2 mb-1">
                                        <span className="font-medium text-surface-200">{addr.label}</span>
                                        {addr.isDefault && <span className="badge-success text-xs">Default</span>}
                                    </div>
                                    <p className="text-surface-500">{addr.street}, {addr.city}, {addr.state} {addr.zip}</p>
                                </div>
                            ))}
                        </div>
                    ) : (
                        <p className="text-surface-500 text-sm text-center py-8">No addresses saved yet.</p>
                    )}
                </div>
            </div>
        </div>
    );
}
