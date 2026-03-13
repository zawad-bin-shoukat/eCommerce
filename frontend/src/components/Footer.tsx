import Link from 'next/link';
import { HiOutlineMail } from 'react-icons/hi';

const footerLinks = {
    Shop: [
        { label: 'All Products', href: '/shop' },
        { label: 'New Arrivals', href: '/shop?sort=newest' },
        { label: 'Best Sellers', href: '/shop?sort=popular' },
        { label: 'Sale', href: '/shop?sale=true' },
    ],
    Account: [
        { label: 'Sign In', href: '/auth/login' },
        { label: 'Register', href: '/auth/register' },
        { label: 'My Orders', href: '/orders' },
        { label: 'Profile', href: '/profile' },
    ],
    Support: [
        { label: 'Help Center', href: '#' },
        { label: 'Shipping Info', href: '#' },
        { label: 'Returns', href: '#' },
        { label: 'Contact Us', href: '#' },
    ],
};

export default function Footer() {
    return (
        <footer className="border-t border-surface-800/50 bg-surface-950">
            <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
                <div className="grid grid-cols-2 md:grid-cols-4 gap-8">
                    {/* Brand */}
                    <div className="col-span-2 md:col-span-1">
                        <Link href="/" className="flex items-center gap-2 mb-4">
                            <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-primary-500 to-accent-500 flex items-center justify-center">
                                <span className="text-white font-bold text-sm">S</span>
                            </div>
                            <span className="text-lg font-bold gradient-text">ShopVerse</span>
                        </Link>
                        <p className="text-surface-500 text-sm leading-relaxed mb-4">
                            Premium e-commerce platform. Discover quality products with exceptional service.
                        </p>
                        <div className="flex items-center gap-2">
                            <input type="email" placeholder="Your email" className="input text-sm py-2" />
                            <button className="btn-primary px-3 py-2">
                                <HiOutlineMail className="w-4 h-4" />
                            </button>
                        </div>
                    </div>

                    {/* Links */}
                    {Object.entries(footerLinks).map(([title, links]) => (
                        <div key={title}>
                            <h3 className="font-semibold text-surface-200 mb-3">{title}</h3>
                            <ul className="space-y-2">
                                {links.map((link) => (
                                    <li key={link.label}>
                                        <Link href={link.href} className="text-surface-500 hover:text-surface-200 text-sm transition-colors">
                                            {link.label}
                                        </Link>
                                    </li>
                                ))}
                            </ul>
                        </div>
                    ))}
                </div>

                <div className="mt-12 pt-8 border-t border-surface-800/50 flex flex-col sm:flex-row justify-between items-center gap-4">
                    <p className="text-surface-600 text-sm">© 2024 ShopVerse. All rights reserved.</p>
                    <div className="flex items-center gap-4 text-surface-600 text-sm">
                        <Link href="#" className="hover:text-surface-300 transition-colors">Privacy</Link>
                        <Link href="#" className="hover:text-surface-300 transition-colors">Terms</Link>
                        <Link href="#" className="hover:text-surface-300 transition-colors">Cookies</Link>
                    </div>
                </div>
            </div>
        </footer>
    );
}
