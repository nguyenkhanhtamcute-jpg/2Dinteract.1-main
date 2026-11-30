/** @type {import('next').NextConfig} */
const nextConfig = {
  eslint: {
    ignoreDuringBuilds: true,
  },
  // The bundled WASM SWC minifier corrupts template literals with backticks
  // (Radix UI error messages), producing chunks with syntax errors.
  swcMinify: false,
  images: { unoptimized: true },
};

module.exports = nextConfig;
