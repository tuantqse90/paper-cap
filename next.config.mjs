/** @type {import('next').NextConfig} */
const nextConfig = {
  output: 'standalone',
  poweredByHeader: false,
  devIndicators: false,
  // The server reads these at run time: fonts for share cards, snapshots the boards start from.
  outputFileTracingIncludes: { '*': ['assets/fonts/**', 'data/seed/**'] },
  // Never shipped: the local response cache, the design sources, docs and tests.
  outputFileTracingExcludes: { '*': ['.cache/**', 'design/**', 'docs/**', 'tests/**', 'scripts/**'] },
};
export default nextConfig;
