const CACHE_FOR_A_DAY = [{ key: "Cache-Control", value: "public, max-age=86400" }];
const CACHE_FOR_A_YEAR = [{ key: "Cache-Control", value: "public, max-age=31536000, immutable" }];

/** @type {import('next').NextConfig} */
const nextConfig = {
  // The Docker image sets this so it only carries the files the server needs.
  output: process.env.NEXT_OUTPUT === "standalone" ? "standalone" : undefined,
  turbopack: {
    // Transformers.js also ships Node only backends that the browser bundle must skip.
    resolveAlias: {
      sharp: { browser: "./scripts/empty.js" },
      "onnxruntime-node": { browser: "./scripts/empty.js" },
    },
  },
  headers: async () => [
    { source: "/models/:path*", headers: CACHE_FOR_A_YEAR },
    { source: "/ort/:path*", headers: CACHE_FOR_A_YEAR },
    { source: "/pglite/:path*", headers: CACHE_FOR_A_DAY },
    { source: "/pgvector/:path*", headers: CACHE_FOR_A_DAY },
  ],
};

export default nextConfig;
