import Link from 'next/link';

interface ProductCardProps {
    id: string;
    name: string;
    slug: string;
    price: number;
    compareAtPrice?: number;
    imageUrl?: string;
    category?: string;
    rating?: number;
    reviewCount?: number;
}

export default function ProductCard({
    name, slug, price, compareAtPrice, imageUrl, category, rating, reviewCount,
}: ProductCardProps) {
    const discount = compareAtPrice ? Math.round(((compareAtPrice - price) / compareAtPrice) * 100) : 0;

    return (
        <Link href={`/products/${slug}`} className="group">
            <div className="card overflow-hidden hover:shadow-xl hover:shadow-primary-500/5 transition-all duration-300 hover:-translate-y-1">
                {/* Image */}
                <div className="relative aspect-square bg-surface-800 overflow-hidden">
                    {imageUrl ? (
                        <img src={imageUrl} alt={name} className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500" />
                    ) : (
                        <div className="w-full h-full flex items-center justify-center bg-gradient-to-br from-surface-800 to-surface-900">
                            <span className="text-4xl text-surface-700">📦</span>
                        </div>
                    )}
                    {discount > 0 && (
                        <span className="absolute top-3 left-3 badge-danger text-xs font-bold px-2 py-1">-{discount}%</span>
                    )}
                </div>

                {/* Info */}
                <div className="p-4">
                    {category && <p className="text-xs text-primary-400 font-medium mb-1">{category}</p>}
                    <h3 className="font-semibold text-surface-100 text-sm leading-snug mb-2 line-clamp-2 group-hover:text-primary-400 transition-colors">
                        {name}
                    </h3>
                    <div className="flex items-center gap-2">
                        <span className="text-lg font-bold text-white">${price.toFixed(2)}</span>
                        {compareAtPrice && (
                            <span className="text-sm text-surface-500 line-through">${compareAtPrice.toFixed(2)}</span>
                        )}
                    </div>
                    {rating !== undefined && (
                        <div className="flex items-center gap-1 mt-2">
                            <div className="flex">
                                {[1, 2, 3, 4, 5].map((star) => (
                                    <span key={star} className={`text-xs ${star <= Math.round(rating) ? 'text-amber-400' : 'text-surface-700'}`}>★</span>
                                ))}
                            </div>
                            {reviewCount !== undefined && (
                                <span className="text-xs text-surface-500">({reviewCount})</span>
                            )}
                        </div>
                    )}
                </div>
            </div>
        </Link>
    );
}
