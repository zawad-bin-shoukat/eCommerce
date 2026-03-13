'use client';

import Link from 'next/link';
import { useState } from 'react';
import { useAuthStore } from '@/lib/store';
import { HiOutlineShoppingBag, HiOutlineUser, HiOutlineSearch, HiOutlineMenu, HiOutlineX } from 'react-icons/hi';

export default function Navbar() {
    const { isAuthenticated, user, logout } = useAuthStore();
    const [mobileOpen, setMobileOpen] = useState(false);
    const [searchOpen, setSearchOpen] = useState(false);

    return (
        <header className="sticky top-0 z-50 bg-surface-950/80 backdrop-blur-xl border-b border-surface-800/50">
            <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
                <div className="flex items-center justify-between h-16">
                    {/* Logo */}
                    <Link href="/" className="flex items-center gap-2">
                        <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-primary-500 to-accent-500 flex items-center justify-center">
                            <span className="text-white font-bold text-sm">S</span>
                        </div>
                        <span className="text-xl font-bold gradient-text hidden sm:block">ShopVerse</span>
                    </Link>

                    {/* Desktop Nav */}
                    <nav className="hidden md:flex items-center gap-1">
                        <Link href="/" className="btn-ghost text-sm">Home</Link>
                        <Link href="/shop" className="btn-ghost text-sm">Shop</Link>
                        <Link href="/orders" className="btn-ghost text-sm">Orders</Link>
                        {user?.role === 'ADMIN' || user?.role === 'SUPER_ADMIN' ? (
                            <Link href="/admin" className="btn-ghost text-sm text-accent-400">Admin</Link>
                        ) : null}
                    </nav>

                    {/* Right Actions */}
                    <div className="flex items-center gap-2">
                        <button
                            onClick={() => setSearchOpen(!searchOpen)}
                            className="p-2 rounded-lg hover:bg-surface-800 text-surface-400 hover:text-white transition-colors"
                        >
                            <HiOutlineSearch className="w-5 h-5" />
                        </button>

                        <Link href="/cart" className="relative p-2 rounded-lg hover:bg-surface-800 text-surface-400 hover:text-white transition-colors">
                            <HiOutlineShoppingBag className="w-5 h-5" />
                            <span className="absolute -top-0.5 -right-0.5 w-4 h-4 bg-primary-500 rounded-full text-[10px] flex items-center justify-center text-white font-bold">0</span>
                        </Link>

                        {isAuthenticated ? (
                            <div className="relative group">
                                <button className="flex items-center gap-2 p-2 rounded-lg hover:bg-surface-800 transition-colors">
                                    <div className="w-7 h-7 rounded-full bg-gradient-to-br from-primary-500 to-accent-500 flex items-center justify-center">
                                        <span className="text-white text-xs font-bold">{user?.email?.[0]?.toUpperCase()}</span>
                                    </div>
                                </button>
                                <div className="absolute right-0 mt-2 w-48 card-glass p-2 opacity-0 invisible group-hover:opacity-100 group-hover:visible transition-all duration-200 z-50">
                                    <p className="px-3 py-2 text-xs text-surface-500 truncate">{user?.email}</p>
                                    <Link href="/profile" className="block px-3 py-2 text-sm rounded-lg hover:bg-surface-800 transition-colors">Profile</Link>
                                    <Link href="/orders" className="block px-3 py-2 text-sm rounded-lg hover:bg-surface-800 transition-colors">My Orders</Link>
                                    <button onClick={logout} className="w-full text-left px-3 py-2 text-sm rounded-lg hover:bg-red-500/10 text-red-400 transition-colors">
                                        Sign Out
                                    </button>
                                </div>
                            </div>
                        ) : (
                            <Link href="/auth/login" className="btn-primary text-sm px-4 py-2">
                                Sign In
                            </Link>
                        )}

                        <button onClick={() => setMobileOpen(!mobileOpen)} className="md:hidden p-2 rounded-lg hover:bg-surface-800 text-surface-400">
                            {mobileOpen ? <HiOutlineX className="w-5 h-5" /> : <HiOutlineMenu className="w-5 h-5" />}
                        </button>
                    </div>
                </div>

                {/* Search Bar */}
                {searchOpen && (
                    <div className="pb-4 animate-slide-down">
                        <div className="relative">
                            <HiOutlineSearch className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-surface-500" />
                            <input
                                type="text"
                                placeholder="Search products..."
                                className="input pl-12"
                                autoFocus
                            />
                        </div>
                    </div>
                )}

                {/* Mobile Nav */}
                {mobileOpen && (
                    <div className="md:hidden pb-4 animate-slide-down">
                        <nav className="flex flex-col gap-1">
                            <Link href="/" className="px-3 py-2 rounded-lg hover:bg-surface-800 text-sm" onClick={() => setMobileOpen(false)}>Home</Link>
                            <Link href="/shop" className="px-3 py-2 rounded-lg hover:bg-surface-800 text-sm" onClick={() => setMobileOpen(false)}>Shop</Link>
                            <Link href="/orders" className="px-3 py-2 rounded-lg hover:bg-surface-800 text-sm" onClick={() => setMobileOpen(false)}>Orders</Link>
                        </nav>
                    </div>
                )}
            </div>
        </header>
    );
}
