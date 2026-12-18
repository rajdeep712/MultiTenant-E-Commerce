/** @type {import('next').NextConfig} */
const internalApiBase = (
  process.env.INTERNAL_API_URL || "http://127.0.0.1:5000/api"
).replace(/\/+$/, "");

const nextConfig = {
  reactStrictMode: true,
  images: {
    remotePatterns: [
      {
        protocol: "https",
        hostname: "*.googleusercontent.com",
        pathname: "/**",
      },
    ],
  },
  async rewrites() {
    return [
      {
        source: "/api/:path*",
        destination: `${internalApiBase}/:path*`,
      },
    ];
  },
};

export default nextConfig;
