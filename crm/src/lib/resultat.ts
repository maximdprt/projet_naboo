/** Retour d'une Server Action : message court affiché sous le formulaire. */
export type Resultat = { ok: boolean; message: string; cle: number };

export const succes = (message: string): Resultat => ({ ok: true, message, cle: Date.now() });
export const echec = (message: string): Resultat => ({ ok: false, message, cle: Date.now() });

export function texte(formData: FormData, nom: string): string | null {
  const v = formData.get(nom);
  if (typeof v !== "string") return null;
  const t = v.trim();
  return t === "" ? null : t;
}

export function nombreSaisi(formData: FormData, nom: string): number | null {
  const t = texte(formData, nom);
  if (t === null) return null;
  const n = Number(t.replace(/\s/g, "").replace(",", "."));
  return Number.isFinite(n) ? n : NaN;
}
