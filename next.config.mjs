/** @type {import('next').NextConfig} */
const nextConfig = {
  output: 'export', // 🔥 ეს არის მთავარი

  typescript: {
    ignoreBuildErrors: true,
  },
  eslint: {
    ignoreDuringBuilds: true,
  },
  images: {
    unoptimized: true,
  },
}

export default nextConfig