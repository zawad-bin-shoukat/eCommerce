import Link from 'next/link';
import { HiArrowRight, HiOutlineShieldCheck, HiOutlineTruck, HiOutlineRefresh, HiOutlineCreditCard } from 'react-icons/hi';
import ProductCard from '@/components/ProductCard';

async function getFeaturedProducts() {
    try {
        const res = await fetch(
            `${process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3000'}/api/products?limit=8&sort=newest`,
            { next: { revalidate: 120 } }
        );
        if (!res.ok) return [];
        const data = await res.json();
        return data?.data || data || [];
    } catch {
        return [];
    }
}

const features = [
    { icon: HiOutlineTruck, title: 'Free Shipping', desc: 'On orders over $99' },
    { icon: HiOutlineShieldCheck, title: 'Secure Payment', desc: '256-bit encryption' },
    { icon: HiOutlineRefresh, title: 'Easy Returns', desc: '30-day return policy' },
    { icon: HiOutlineCreditCard, title: 'Flexible Payment', desc: 'Multiple options' },
];

const categories = [
    { name: 'Electronics', slug: 'electronics', emoji: '💻', gradient: 'from-blue-600 to-cyan-600' },
    { name: 'Fashion', slug: 'fashion', emoji: '👗', gradient: 'from-pink-600 to-rose-600' },
    { name: 'Home & Garden', slug: 'home-garden', emoji: '🏡', gradient: 'from-green-600 to-emerald-600' },
    { name: 'Sports', slug: 'sports', emoji: '⚽', gradient: 'from-orange-600 to-amber-600' },
    { name: 'Books', slug: 'books', emoji: '📚', gradient: 'from-purple-600 to-violet-600' },
    { name: 'Toys', slug: 'toys', emoji: '🎮', gradient: 'from-red-600 to-pink-600' },
];

export default async function HomePage() {
    const products = await getFeaturedProducts();
    return (
        <div className="animate-fade-in">
            {/* Hero */}
            <section className="relative overflow-hidden">
                <div className="absolute inset-0 bg-gradient-to-br from-primary-950/50 via-surface-950 to-accent-950/30" />
                <div className="absolute inset-0 overflow-hidden">
                    <div className="absolute -top-40 -right-40 w-80 h-80 bg-primary-500/10 rounded-full blur-3xl" />
                    <div className="absolute -bottom-40 -left-40 w-80 h-80 bg-accent-500/10 rounded-full blur-3xl" />
                </div>
                <div className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-24 sm:py-32 lg:py-40">
                    <div className="max-w-3xl">
                        <span className="badge-primary text-sm mb-6 inline-block">✨ New Season Collection</span>
                        <h1 className="text-4xl sm:text-5xl lg:text-7xl font-black tracking-tight leading-[1.1] mb-6">
                            Discover{' '}
                            <span className="gradient-text">Premium</span>
                            <br />
                            Products
                        </h1>
                        <p className="text-lg sm:text-xl text-surface-400 leading-relaxed mb-8 max-w-xl">
                            Handpicked quality products with exceptional design. Experience shopping reimagined with fast delivery and secure payments.
                        </p>
                        <div className="flex flex-wrap gap-4">
                            <Link href="/shop" className="btn-primary text-base px-8 py-4 gap-2">
                                Browse Shop <HiArrowRight className="w-5 h-5" />
                            </Link>
                            <Link href="/auth/register" className="btn-secondary text-base px-8 py-4">
                                Create Account
                            </Link>
                        </div>
                    </div>
                </div>
            </section>

            {/* Features */}
            <section className="border-y border-surface-800/50 bg-surface-900/30">
                <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
                    <div className="grid grid-cols-2 lg:grid-cols-4 gap-6">
                        {features.map((f) => (
                            <div key={f.title} className="flex items-center gap-3">
                                <div className="w-10 h-10 rounded-lg bg-primary-500/10 flex items-center justify-center shrink-0">
                                    <f.icon className="w-5 h-5 text-primary-400" />
                                </div>
                                <div>
                                    <p className="font-semibold text-surface-100 text-sm">{f.title}</p>
                                    <p className="text-surface-500 text-xs">{f.desc}</p>
                                </div>
                            </div>
                        ))}
                    </div>
                </div>
            </section>

            {/* Categories */}
            <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16">
                <div className="flex items-end justify-between mb-8">
                    <div>
                        <h2 className="text-2xl sm:text-3xl font-bold text-white">Shop by Category</h2>
                        <p className="text-surface-500 mt-1">Find what you&apos;re looking for</p>
                    </div>
                    <Link href="/shop" className="btn-ghost text-primary-400 text-sm hidden sm:flex items-center gap-1">
                        View All <HiArrowRight className="w-4 h-4" />
                    </Link>
                </div>
                <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-4">
                    {categories.map((cat) => (
                        <Link
                            key={cat.slug}
                            href={`/shop?category=${cat.slug}`}
                            className="group relative overflow-hidden rounded-2xl bg-gradient-to-br p-6 text-center hover:-translate-y-1 transition-all duration-300"
                        >
                            <div className={`absolute inset-0 bg-gradient-to-br ${cat.gradient} opacity-10 group-hover:opacity-20 transition-opacity`} />
                            <div className="relative">
                                <span className="text-3xl mb-3 block">{cat.emoji}</span>
                                <p className="font-semibold text-surface-200 text-sm">{cat.name}</p>
                            </div>
                        </Link>
                    ))}
                </div>
            </section>

            {/* Featured Products */}
            <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16">
                <div className="flex items-end justify-between mb-8">
                    <div>
                        <h2 className="text-2xl sm:text-3xl font-bold text-white">Featured Products</h2>
                        <p className="text-surface-500 mt-1">Popular picks for you</p>
                    </div>
                    <Link href="/shop" className="btn-ghost text-primary-400 text-sm hidden sm:flex items-center gap-1">
                        See All <HiArrowRight className="w-4 h-4" />
                    </Link>
                </div>
                {products.length > 0 ? (
                    <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-6">
                        {products.slice(0, 8).map((p: any) => (
                            <ProductCard
                                key={p.id}
                                id={p.id}
                                name={p.name}
                                slug={p.slug}
                                price={Number(p.price)}
                                compareAtPrice={p.compareAtPrice ? Number(p.compareAtPrice) : undefined}
                                imageUrl={p.images?.[0]?.url}
                                category={p.category?.name}
                                rating={p.avgRating}
                                reviewCount={p.reviewCount}
                            />
                        ))}
                    </div>
                ) : (
                    <div className="text-center py-12">
                        <span className="text-5xl mb-4 block">🛍️</span>
                        <p className="text-surface-400">Products are coming soon!</p>
                        <p className="text-surface-600 text-sm mt-1">Check back shortly for our newest arrivals.</p>
                    </div>
                )}
            </section>

            {/* CTA */}
            <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16">
                <div className="card-glass p-8 sm:p-12 text-center relative overflow-hidden">
                    <div className="absolute inset-0 bg-gradient-to-r from-primary-600/10 via-accent-600/10 to-pink-600/10" />
                    <div className="relative">
                        <h2 className="text-2xl sm:text-3xl font-bold text-white mb-3">Ready to get started?</h2>
                        <p className="text-surface-400 mb-6 max-w-md mx-auto">
                            Create an account and start shopping. It only takes a minute.
                        </p>
                        <Link href="/auth/register" className="btn-primary text-base px-8 py-3">
                            Create Free Account
                        </Link>
                    </div>
                </div>
            </section>
        </div>
    );
}
