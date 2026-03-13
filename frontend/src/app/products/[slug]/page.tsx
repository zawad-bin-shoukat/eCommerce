import { Metadata } from 'next';
import AddToCartButton from '@/components/AddToCartButton';

// Dynamic metadata for SEO
export async function generateMetadata({ params }: { params: { slug: string } }): Promise<Metadata> {
    try {
        const res = await fetch(`${process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3000'}/api/products/${params.slug}`);
        if (!res.ok) return { title: 'Product Not Found' };
        const product = await res.json();
        return {
            title: product.seoTitle || product.name,
            description: product.seoDescription || product.shortDescription || product.description?.slice(0, 160),
            keywords: product.seoKeywords || [],
        };
    } catch {
        return { title: 'Product' };
    }
}

// Server Component for product data
async function getProduct(slug: string) {
    try {
        const res = await fetch(`${process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3000'}/api/products/${slug}`, {
            next: { revalidate: 60 },
        });
        if (!res.ok) return null;
        return res.json();
    } catch {
        return null;
    }
}

export default async function ProductPage({ params }: { params: { slug: string } }) {
    const product = await getProduct(params.slug);

    if (!product) {
        return (
            <div className="max-w-7xl mx-auto px-4 py-20 text-center animate-fade-in">
                <span className="text-6xl mb-4 block">🔍</span>
                <h1 className="text-2xl font-bold text-white mb-2">Product not found</h1>
                <p className="text-surface-500">This product may have been removed or doesn&apos;t exist yet.</p>
            </div>
        );
    }

    const primaryImage = product.images?.find((img: any) => img.isPrimary) || product.images?.[0];

    return (
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 animate-fade-in">
            <div className="grid lg:grid-cols-2 gap-8 lg:gap-12">
                {/* Images */}
                <div className="space-y-4">
                    <div className="aspect-square rounded-2xl bg-surface-900 border border-surface-800 overflow-hidden">
                        {primaryImage ? (
                            <img src={primaryImage.url} alt={primaryImage.alt || product.name} className="w-full h-full object-cover" />
                        ) : (
                            <div className="w-full h-full flex items-center justify-center bg-gradient-to-br from-surface-800 to-surface-900">
                                <span className="text-8xl text-surface-700">📦</span>
                            </div>
                        )}
                    </div>
                    {product.images?.length > 1 && (
                        <div className="grid grid-cols-4 gap-3">
                            {product.images.map((img: any) => (
                                <div key={img.id} className="aspect-square rounded-xl bg-surface-900 border border-surface-800 overflow-hidden cursor-pointer hover:border-primary-500 transition-colors">
                                    <img src={img.url} alt={img.alt || ''} className="w-full h-full object-cover" />
                                </div>
                            ))}
                        </div>
                    )}
                </div>

                {/* Details */}
                <div className="space-y-6">
                    {product.category && (
                        <span className="badge-primary">{product.category.name}</span>
                    )}

                    <h1 className="text-3xl sm:text-4xl font-bold text-white leading-tight">{product.name}</h1>

                    <div className="flex items-baseline gap-3">
                        <span className="text-3xl font-bold gradient-text">${Number(product.price).toFixed(2)}</span>
                        {product.compareAtPrice && (
                            <span className="text-lg text-surface-500 line-through">${Number(product.compareAtPrice).toFixed(2)}</span>
                        )}
                    </div>

                    {product.shortDescription && (
                        <p className="text-surface-400 leading-relaxed">{product.shortDescription}</p>
                    )}

                    {/* Add to Cart (interactive client component) */}
                    <AddToCartButton
                        productId={product.id}
                        variants={product.variants?.map((v: any) => ({
                            id: v.id,
                            name: v.name,
                            price: Number(v.price),
                        }))}
                    />

                    {/* Description */}
                    {product.description && (
                        <div className="pt-6 border-t border-surface-800">
                            <h3 className="text-sm font-semibold text-surface-300 mb-3">Description</h3>
                            <p className="text-surface-400 leading-relaxed text-sm whitespace-pre-line">{product.description}</p>
                        </div>
                    )}

                    {/* SKU */}
                    <div className="pt-4 border-t border-surface-800 flex items-center gap-4 text-xs text-surface-600">
                        <span>SKU: {product.sku}</span>
                        {product.isDigital && <span className="badge-primary">Digital Product</span>}
                    </div>
                </div>
            </div>
        </div>
    );
}
