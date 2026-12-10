import path from "node:path";
import type { NextConfig } from "next";

// CRM authentifié : tout est dynamique (session par cookie), donc pas de Cache Components.
const nextConfig: NextConfig = {
  // 127.0.0.1 : évite les cookies partagés par toutes les apps sur localhost (erreur HTTP 431).
  allowedDevOrigins: ["127.0.0.1"],
  // Pas de pastille « N » de Next.js en bas de l'écran : elle s'affiche aussi pendant la présentation (/presentation).
  devIndicators: false,
  // Sous Windows, le processus enfant « static paths worker » de next dev plante au démarrage
  // (code 3221225794) : toutes les pages à identifiant (/comptes/[id], /agents/[slug]) tombaient en erreur 500.
  // Des threads à la place des processus enfants contournent le problème.
  experimental: {
    workerThreads: true,
  },
  // Le studio des agents n'est plus dans le CRM : ses adresses mènent aux îles (le code reste dans app/(crm)/agents).
  redirects() {
    return [
      { source: "/agents", destination: "/iles", permanent: false },
      { source: "/agents/:slug", destination: "/iles?agent=:slug", permanent: false },
      // La présentation s'écrit aussi avec l'accent (/présentation) : même page.
      { source: "/pr%C3%A9sentation", destination: "/presentation", permanent: false },
      { source: "/pr%C3%A9sentation/:reste*", destination: "/presentation", permanent: false },
    ];
  },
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
