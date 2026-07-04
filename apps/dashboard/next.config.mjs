/** @type {import('next').NextConfig} */
const nextConfig = {
  transpilePackages: ['@repo/shared'],
  basePath: '/dashboard',
};

export default nextConfig;
