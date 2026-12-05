// Where the site is served under a sub-path (a project page: example.com/name), say it here as
// "/name". Next puts it before the pages' own links and scripts; files in public/ get it through
// components/journey/asset.js.
const basePath = ""

/** @type {import('next').NextConfig} */
const nextConfig = {
  poweredByHeader: false,
  reactStrictMode: true,
  basePath,
  env: { NEXT_PUBLIC_BASE_PATH: basePath },
  experimental: {
    optimizePackageImports: ["@react-three/fiber", "three"],
  },
}

export default nextConfig
