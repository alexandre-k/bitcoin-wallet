import { execSync } from 'node:child_process';
import { readFileSync, writeFileSync } from 'node:fs';

// Build stamp shown in the page and published as public/version.json, so the
// app can tell when a newer deploy is out (see src/components/version).
const pkg = JSON.parse(readFileSync(new URL('./package.json', import.meta.url), 'utf8'));
const commit = (() => {
  if (process.env.GITHUB_SHA) return process.env.GITHUB_SHA.slice(0, 7);
  try {
    return execSync('git rev-parse --short HEAD').toString().trim();
  } catch {
    return 'dev';
  }
})();
const builtAt = new Date().toISOString();
const appVersion = `${pkg.version}+${commit}`;
writeFileSync(
  new URL('./public/version.json', import.meta.url),
  JSON.stringify({ version: appVersion, builtAt }) + '\n'
);

/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,
  // Static export for GitHub Pages, served under /bitcoin-wallet
  output: 'export',
  basePath: '/bitcoin-wallet',
  images: { unoptimized: true },
  env: {
    NEXT_PUBLIC_APP_VERSION: appVersion,
    NEXT_PUBLIC_BUILT_AT: builtAt,
  },

  webpack: (config, { isServer }) => {
    // Enable WebAssembly if it's not the server
    if (!isServer) {
      config.experiments = {
        ...config.experiments,
        asyncWebAssembly: true,
        layers: true,
      };
    }

    // Find and modify the existing rule that handles SVG imports
    const fileLoaderRule = config.module.rules.find(
      (rule) => rule.test && rule.test.toString().includes('svg')
    );

    if (fileLoaderRule) {
      // Exclude SVGs from the default file-loader as we will handle them with svgr and url-loader
      fileLoaderRule.exclude = /\.svg$/i;

      // Reapply the existing rule but only for SVG imports ending in ?url
      config.module.rules.push({
        ...fileLoaderRule,
        test: /\.svg$/i,
        resourceQuery: /url/, // Apply this rule to SVG imports with a 'url' query
      });

      // Convert all other *.svg imports to React components
      config.module.rules.push({
        test: /\.svg$/i,
        issuer: { and: [/\.(js|ts|md)x?$/] }, // Ensure SVGs are processed only when imported from JS, TS, or MDX files
        resourceQuery: { not: [/url/] }, // Exclude SVGs that end with ?url
        use: ['@svgr/webpack'],
      });
    }

    return config;
  },
};

export default nextConfig;
