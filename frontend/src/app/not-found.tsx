import Link from 'next/link';

export default function NotFound() {
    return (
        <div className="min-h-[70vh] flex items-center justify-center px-4 animate-fade-in">
            <div className="text-center">
                <span className="text-8xl font-black gradient-text">404</span>
                <h1 className="text-2xl font-bold text-white mt-4 mb-2">Page not found</h1>
                <p className="text-surface-500 mb-6">The page you&apos;re looking for doesn&apos;t exist.</p>
                <Link href="/" className="btn-primary">Go Home</Link>
            </div>
        </div>
    );
}
