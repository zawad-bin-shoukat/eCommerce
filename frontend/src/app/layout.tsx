import type { Metadata } from 'next';
import './globals.css';
import Providers from '@/providers';
import Navbar from '@/components/Navbar';
import Footer from '@/components/Footer';

export const metadata: Metadata = {
    title: {
        default: 'ShopVerse — Premium E-Commerce',
        template: '%s | ShopVerse',
    },
    description: 'Discover premium products with an elegant shopping experience. Fast delivery, secure payments, and exceptional quality.',
    keywords: ['ecommerce', 'online shopping', 'premium', 'products', 'shop'],
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
    return (
        <html lang="en" className="dark">
            <body className="min-h-screen flex flex-col">
                <Providers>
                    <Navbar />
                    <main className="flex-1">{children}</main>
                    <Footer />
                </Providers>
            </body>
        </html>
    );
}
