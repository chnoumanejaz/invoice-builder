import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // The app has no server: `next build` writes a static site to `out/`.
  output: "export",
  // Emit `/clients/index.html` so any static host resolves the routes.
  trailingSlash: true,
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
