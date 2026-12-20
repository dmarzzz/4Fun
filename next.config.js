/** @type {import('next').NextConfig} */
const nextConfig = {
  experimental: { esmExternals: 'loose',  serverActions: true, },
  // Ref links for the X and Instagram bios: infra/ref-links sends the visitor back to the home page with ?ref= set, and the page's script counts it.
  async redirects() {
    return [{ source: '/:ref(x|ig)', destination: 'https://go.dmarz.xyz/:ref', permanent: false }];
  },
  webpack: (config, { isServer }) => {
    if (!isServer) {
      config.resolve.fallback = {
        ...config.resolve.fallback,
        crypto: require.resolve('crypto-browserify'),
      };
    }
    return config;
  },
};

module.exports = nextConfig;
