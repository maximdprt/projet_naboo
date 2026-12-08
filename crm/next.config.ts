import path from "node:path";
import type { NextConfig } from "next";

// CRM authentifié : tout est dynamique (session par cookie), donc pas de Cache Components.
const nextConfig: NextConfig = {
  // 127.0.0.1 : évite les cookies partagés par toutes les apps sur localhost (erreur HTTP 431).
  allowedDevOrigins: ["127.0.0.1"],
  turbopack: {
    root: path.resolve(__dirname),
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
