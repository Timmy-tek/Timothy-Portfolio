/** @type {import('next').NextConfig} */
const nextConfig = {
  typescript: {
    ignoreBuildErrors: true,
  },
  images: {
    unoptimized: true,
  },
  // Add this block to fix the root directory inference
  experimental: {
    turbopack: {
      root: '.',
    },
  },
}

export default nextConfig