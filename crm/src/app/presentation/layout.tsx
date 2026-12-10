import localFont from "next/font/local";
import "./deck.css";

// Polices de la charte du deck, en fichiers locaux (aucun appel réseau, aucune installation).
const archivo = localFont({
  src: "./polices/archivo-variable.woff2",
  weight: "100 900",
  variable: "--police-titre",
  declarations: [{ prop: "font-stretch", value: "62% 125%" }],
});
const hanken = localFont({ src: "./polices/hanken-grotesk-variable.woff2", weight: "100 900", variable: "--police-texte" });

export const metadata = { title: "Présentation | Projet Naboo" };

export default function LayoutPresentation({ children }: { children: React.ReactNode }) {
  return <div className={`${archivo.variable} ${hanken.variable}`}>{children}</div>;
}
