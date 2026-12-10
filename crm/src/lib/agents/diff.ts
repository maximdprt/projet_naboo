/** Différence ligne à ligne (plus longue sous-séquence commune), écrite à la main : aucune dépendance. */
export type LigneDiff = { type: "egal" | "ajout" | "retrait"; texte: string; numeroA: number | null; numeroB: number | null };

export function diffLignes(avant: string, apres: string): LigneDiff[] {
  const a = avant.split("\n");
  const b = apres.split("\n");
  const n = a.length;
  const m = b.length;
  // Table des longueurs de la plus longue sous-séquence commune, à partir de la fin.
  const lcs: Uint32Array[] = Array.from({ length: n + 1 }, () => new Uint32Array(m + 1));
  for (let i = n - 1; i >= 0; i--) {
    for (let j = m - 1; j >= 0; j--) {
      lcs[i][j] = a[i] === b[j] ? lcs[i + 1][j + 1] + 1 : Math.max(lcs[i + 1][j], lcs[i][j + 1]);
    }
  }
  const sortie: LigneDiff[] = [];
  let i = 0;
  let j = 0;
  while (i < n && j < m) {
    if (a[i] === b[j]) {
      sortie.push({ type: "egal", texte: a[i], numeroA: i + 1, numeroB: j + 1 });
      i++;
      j++;
    } else if (lcs[i + 1][j] >= lcs[i][j + 1]) {
      sortie.push({ type: "retrait", texte: a[i], numeroA: i + 1, numeroB: null });
      i++;
    } else {
      sortie.push({ type: "ajout", texte: b[j], numeroA: null, numeroB: j + 1 });
      j++;
    }
  }
  for (; i < n; i++) sortie.push({ type: "retrait", texte: a[i], numeroA: i + 1, numeroB: null });
  for (; j < m; j++) sortie.push({ type: "ajout", texte: b[j], numeroA: null, numeroB: j + 1 });
  return sortie;
}

/** Ne garde que les changements et 2 lignes de contexte autour ; les blocs égaux longs sont résumés. */
export function diffCompact(lignes: LigneDiff[], contexte = 2): (LigneDiff | { type: "saut"; nombre: number })[] {
  const garder = lignes.map(() => false);
  lignes.forEach((l, k) => {
    if (l.type !== "egal") for (let d = -contexte; d <= contexte; d++) if (lignes[k + d]) garder[k + d] = true;
  });
  const sortie: (LigneDiff | { type: "saut"; nombre: number })[] = [];
  let saut = 0;
  lignes.forEach((l, k) => {
    if (garder[k]) {
      if (saut) sortie.push({ type: "saut", nombre: saut });
      saut = 0;
      sortie.push(l);
    } else saut++;
  });
  if (saut) sortie.push({ type: "saut", nombre: saut });
  return sortie;
}

/** Les réglages (hors prompt et connaissances) qui changent entre deux configs, en phrases. */
export function reglagesQuiChangent(a: Record<string, unknown>, b: Record<string, unknown>, libelles: Record<string, string> = {}): string[] {
  const phrases: string[] = [];
  const lire = (v: unknown) => (v === undefined ? "absent" : typeof v === "boolean" ? (v ? "actif" : "inactif") : Array.isArray(v) ? (v.length ? v.join(", ") : "aucun") : String(v));
  const parcourir = (x: unknown, y: unknown, chemin: string[]) => {
    const cle = chemin.join(".");
    if (["prompt_systeme", "connaissances"].includes(chemin[0])) return;
    if (Array.isArray(x) && Array.isArray(y) && x.some((e) => e && typeof e === "object" && "valeur" in e)) {
      for (const e of y as { valeur: string; active: boolean }[]) {
        const avant = (x as { valeur: string; active: boolean }[]).find((z) => z.valeur === e.valeur);
        if (avant && avant.active !== e.active) phrases.push(`${e.valeur} : ${avant.active ? "active" : "inactive"} devient ${e.active ? "active" : "inactive"}`);
      }
      return;
    }
    if (x && y && typeof x === "object" && typeof y === "object" && !Array.isArray(x) && !Array.isArray(y)) {
      for (const k of new Set([...Object.keys(x), ...Object.keys(y)])) parcourir((x as Record<string, unknown>)[k], (y as Record<string, unknown>)[k], [...chemin, k]);
      return;
    }
    if (JSON.stringify(x) !== JSON.stringify(y)) phrases.push(`${libelles[cle] ?? cle} : ${lire(x)} devient ${lire(y)}`);
  };
  parcourir(a, b, []);
  return phrases;
}
