const CACHE_FOR_A_DAY = [{ key: "Cache-Control", value: "public, max-age=86400" }];
const CACHE_FOR_A_YEAR = [{ key: "Cache-Control", value: "public, max-age=31536000, immutable" }];

/** @type {import('next').NextConfig} */
const nextConfig = {
  // The Docker image sets this so it only carries the files the server needs.
  output: process.env.NEXT_OUTPUT === "standalone" ? "standalone" : undefined,
  webpack: (config) => {
    // Transformers.js also ships Node only backends that the browser bundle must skip.
    config.resolve.alias = {
      ...config.resolve.alias,
      sharp$: false,
      "onnxruntime-node$": false,
    };
    // The ONNX runtime uses import.meta and resolves its own wasm URL at run time.
    // Without this rule the minifier rejects the file, and without `url: false`
    // webpack rewrites that URL and the worker crashes in the browser.
    config.module.rules.push({
      test: /\.mjs$/,
      include: /node_modules\/onnxruntime-web/,
      type: "javascript/auto",
      parser: { url: false },
    });
    // The runtime's optional Node code path raises a "critical dependency" warning
    // that does not apply in the browser.
    config.ignoreWarnings = [
      ...(config.ignoreWarnings ?? []),
      { module: /node_modules\/onnxruntime-web/ },
    ];
    return config;
  },
  headers: async () => [
    { source: "/models/:path*", headers: CACHE_FOR_A_YEAR },
    { source: "/ort/:path*", headers: CACHE_FOR_A_YEAR },
    { source: "/pglite/:path*", headers: CACHE_FOR_A_DAY },
    { source: "/pgvector/:path*", headers: CACHE_FOR_A_DAY },
  ],
};

export default nextConfig;
