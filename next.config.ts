import type { NextConfig } from "next";

import { parseConfig } from "./src/server/config";

parseConfig(process.env);

const nextConfig: NextConfig = {
  devIndicators: false,
  logging: { incomingRequests: false },
  turbopack: {
    root: process.cwd(),
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
