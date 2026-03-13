'use client';

import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { useSearchParams } from 'next/navigation';
import { api } from '@/lib/api';
import ProductCard from '@/components/ProductCard';
import { HiOutlineAdjustments, HiOutlineSearch } from 'react-icons/hi';

export default function ShopPage() {
    const searchParams = useSearchParams();
    const [search, setSearch] = useState(searchParams.get('search') || '');
    const [category, setCategory] = useState(searchParams.get('category') || '');
    const [sort, setSort] = useState('newest');
    const [page, setPage] = useState(1);

    const { data, isLoading } = useQuery({
        queryKey: ['products', { search, category, sort, page }],
        queryFn: () =>
            api.get<any>('/api/products', {
                search: search || undefined,
                category: category || undefined,
                sort,
                page,
                limit: 12,
            }),
    });

    const products = data?.data || [];
    const totalPages = data?.meta?.totalPages || 1;

    return (
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 animate-fade-in">
            {/* Header */}
            <div className="mb-8">
                <h1 className="text-3xl font-bold text-white">Shop</h1>
                <p className="text-surface-500 mt-1">Discover our collection</p>
            </div>

            {/* Filters Bar */}
            <div className="flex flex-col sm:flex-row gap-4 mb-8">
                <div className="relative flex-1">
                    <HiOutlineSearch className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-surface-500" />
                    <input
                        type="text"
                        placeholder="Search products..."
                        className="input pl-12"
                        value={search}
                        onChange={(e) => { setSearch(e.target.value); setPage(1); }}
                    />
                </div>

                <select
                    className="input w-auto min-w-[160px]"
                    value={category}
                    onChange={(e) => { setCategory(e.target.value); setPage(1); }}
                >
                    <option value="">All Categories</option>
                    <option value="electronics">Electronics</option>
                    <option value="fashion">Fashion</option>
                    <option value="home-garden">Home & Garden</option>
                    <option value="sports">Sports</option>
                    <option value="books">Books</option>
                </select>

                <select
                    className="input w-auto min-w-[140px]"
                    value={sort}
                    onChange={(e) => setSort(e.target.value)}
                >
                    <option value="newest">Newest</option>
                    <option value="price_asc">Price: Low → High</option>
                    <option value="price_desc">Price: High → Low</option>
                    <option value="popular">Most Popular</option>
                </select>
            </div>

            {/* Results */}
            {isLoading ? (
                <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-6">
                    {[...Array(8)].map((_, i) => (
                        <div key={i} className="card overflow-hidden animate-pulse">
                            <div className="aspect-square bg-surface-800" />
                            <div className="p-4 space-y-2">
                                <div className="h-3 w-16 bg-surface-800 rounded" />
                                <div className="h-4 w-full bg-surface-800 rounded" />
                                <div className="h-5 w-20 bg-surface-800 rounded" />
                            </div>
                        </div>
                    ))}
                </div>
            ) : products.length > 0 ? (
                <>
                    <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-6">
                        {products.map((p: any) => (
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

                    {/* Pagination */}
                    {totalPages > 1 && (
                        <div className="flex justify-center gap-2 mt-8">
                            {[...Array(totalPages)].map((_, i) => (
                                <button
                                    key={i}
                                    onClick={() => setPage(i + 1)}
                                    className={`w-10 h-10 rounded-lg text-sm font-medium transition-colors ${page === i + 1
                                            ? 'bg-primary-600 text-white'
                                            : 'bg-surface-800 text-surface-400 hover:bg-surface-700'
                                        }`}
                                >
                                    {i + 1}
                                </button>
                            ))}
                        </div>
                    )}
                </>
            ) : (
                <div className="text-center py-20">
                    <HiOutlineAdjustments className="w-12 h-12 text-surface-600 mx-auto mb-4" />
                    <h3 className="text-lg font-semibold text-surface-300 mb-1">No products found</h3>
                    <p className="text-surface-500 text-sm">Try adjusting your filters or search terms</p>
                </div>
            )}
        </div>
    );
}
