import type { Metadata } from "next";
// Police servie depuis le paquet (aucun appel réseau au build) : Schibsted Grotesk 400 et 600.
import "@fontsource/schibsted-grotesk/400.css";
import "@fontsource/schibsted-grotesk/600.css";
import "./globals.css";

export const metadata: Metadata = {
  title: "Naboo CRM",
  description: "La tour de contrôle des comptes multinationaux de Naboo.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="fr" className="h-full antialiased">
      <body className="min-h-full text-texte">{children}</body>
    </html>
  );
}
