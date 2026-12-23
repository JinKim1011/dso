/** @type {import('next').NextConfig} */
const nextConfig = {
  output: "export",
  transpilePackages: ["@repo/ui", "@repo/contracts"],
};

export default nextConfig;
