// Module serveur : importé seulement par les Server Actions (actions.ts). Ne jamais l’importer dans un composant client.
import type { SlugStudio } from "./config";

/**
 * Appel du webhook de test de n8n, côté serveur seulement.
 * Les URLs et le secret viennent de crm/.env.local (jamais de préfixe NEXT_PUBLIC_) : le navigateur ne les voit jamais.
 * L'entrée « test » du workflow n'envoie rien et n'écrit rien : elle calcule, appelle Gemini, vérifie et compare.
 */
export type EtapeEssai = { nom: string; statut: string; duree_ms: number; donnees: unknown };
export type ReponseEssai = {
  etapes: EtapeEssai[];
  prompt_envoye?: { systeme: string; utilisateur: string };
  sortie: Record<string, unknown> | null;
  verification: { ok: boolean; erreurs: string[]; corrections?: string[] } | null;
  comparaison: { cas: number | null; reussi: boolean; ecarts: string[] } | null;
  latence_ms: number | null;
  jetons: number | null;
  avertissements_config: string[];
  erreur?: string | null;
};
export type ResultatAppel = { ok: true; reponse: ReponseEssai; duree_ms: number } | { ok: false; erreur: string };

const MESSAGE_INJOIGNABLE = "n8n ne répond pas. Vérifie que le workflow est actif et que les URLs de test sont dans crm/.env.local.";

function urlDe(slug: SlugStudio): string | undefined {
  return slug === "activation-des-contrats" ? process.env.N8N_URL_TEST_ACTIVATION : process.env.N8N_URL_TEST_COMPTE_RENDU;
}

export async function appelerTestN8n(slug: SlugStudio, corps: { config: unknown; entree: unknown; attendu: unknown }): Promise<ResultatAppel> {
  const url = urlDe(slug);
  const secret = process.env.N8N_SECRET_TEST;
  if (!url || !secret) return { ok: false, erreur: MESSAGE_INJOIGNABLE };
  const debut = Date.now();
  try {
    const r = await fetch(url, {
      method: "POST",
      headers: { "Content-Type": "application/json", "x-naboo-secret": secret },
      body: JSON.stringify(corps),
      signal: AbortSignal.timeout(60_000),
      cache: "no-store",
    });
    if (!r.ok) {
      const texte = await r.text().catch(() => "");
      if (r.status === 401 || r.status === 403) return { ok: false, erreur: "n8n refuse l'appel : le secret du studio ne correspond pas au credential « Secret du studio (Header Auth) »." };
      if (r.status === 404) return { ok: false, erreur: MESSAGE_INJOIGNABLE };
      return { ok: false, erreur: `n8n a répondu ${r.status}${texte ? ` : ${texte.slice(0, 200)}` : ""}` };
    }
    const reponse = (await r.json()) as ReponseEssai;
    if (!reponse || !Array.isArray(reponse.etapes)) return { ok: false, erreur: "n8n a répondu dans un format inattendu (pas d'étapes)." };
    return { ok: true, reponse, duree_ms: Date.now() - debut };
  } catch {
    return { ok: false, erreur: MESSAGE_INJOIGNABLE };
  }
}
