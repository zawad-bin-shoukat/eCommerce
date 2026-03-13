/** @type {import('next').NextConfig} */
const nextConfig = {
    output: 'standalone',
    images: {
        domains: ['via.placeholder.com', 'picsum.photos', 'images.unsplash.com'],
        unoptimized: true,
    },
    async rewrites() {
        const apiUrl = process.env.API_GATEWAY_URL || 'http://localhost:3000';
        return [
            {
                source: '/api/:path*',
                destination: `${apiUrl}/api/:path*`,
            },
        ];
    },
};

module.exports = nextConfig;
