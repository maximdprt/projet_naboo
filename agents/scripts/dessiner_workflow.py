#!/usr/bin/env python3
"""Dessine un workflow n8n exporté (fichier .json) en image SVG, avec la même disposition que dans n8n.

  python3 agents/scripts/dessiner_workflow.py agents/workflows/agent-compte-rendu.json agents/workflows/agent-4-compte-rendu.svg

Chaque nœud est coloré selon son rôle : déclencheur, base Supabase, code (calcul et vérification),
modèle (Gemini, ou nœuds IA de n8n), condition, humain (Slack), email (Gmail). Chaque déclencheur a sa bande (production, rappel, test du studio).
Aucune bibliothèque à installer.
"""
import html
import json
import sys

ROLES = {
    "declencheur": ("Déclencheur", "#334155"),
    "base": ("Supabase", "#1F8A5B"),
    "code": ("Code", "#C46A12"),
    "modele": ("Modèle IA", "#2563EB"),
    "condition": ("Condition", "#6B7280"),
    "humain": ("Slack (humain)", "#7C3AED"),
    "email": ("Gmail", "#C2410C"),
    "reponse": ("Réponse", "#334155"),
}


def role(noeud):
    t = noeud["type"].split(".")[-1]
    nom = noeud["name"].lower()
    if t in ("scheduleTrigger", "formTrigger", "webhook", "emailReadImap", "manualTrigger"):
        return "declencheur"
    if noeud["type"].startswith("@n8n/n8n-nodes-langchain."):
        return "modele"
    if t == "supabase" or (t == "httpRequest" and "supabase" in json.dumps(noeud.get("parameters", {})).lower()):
        return "base"
    if t == "httpRequest" and ("gemini" in nom or "generativelanguage" in json.dumps(noeud.get("parameters", {}))):
        return "modele"
    if t == "code" or t == "set":
        return "code"
    if t == "if":
        return "condition"
    if t in ("slack", "twilio"):
        return "humain"
    if t in ("gmail", "emailSend"):
        return "email"
    if t == "respondToWebhook":
        return "reponse"
    return "code"


def couper(texte, largeur=24, lignes_max=3):
    mots, lignes, ligne = texte.split(), [], ""
    for m in mots:
        if len(ligne) + len(m) + 1 > largeur and ligne:
            lignes.append(ligne)
            ligne = m
        else:
            ligne = (ligne + " " + m).strip()
    lignes.append(ligne)
    if len(lignes) > lignes_max:
        lignes = lignes[:lignes_max]
        lignes[-1] = lignes[-1][: largeur - 1] + "…"
    return lignes


def dessiner(chemin_json, chemin_svg, titre=None, bandes=None):
    w = json.load(open(chemin_json, encoding="utf-8"))
    noeuds = [n for n in w["nodes"] if not n["type"].endswith("stickyNote")]
    par_nom = {n["name"]: n for n in noeuds}
    EX, EY = 0.9, 1.5          # écartement horizontal et vertical (les noms sont écrits sous les nœuds)
    L, H = 124, 56               # taille d'un nœud
    pos = {n["name"]: (n["position"][0] * EX, n["position"][1] * EY) for n in noeuds}
    xs = [p[0] for p in pos.values()]
    ys = [p[1] for p in pos.values()]
    marge = 60
    ox, oy = -min(xs) + marge + 30, -min(ys) + marge + 90
    larg = max(xs) - min(xs) + L + 2 * marge + 120
    haut = max(ys) - min(ys) + H + 2 * marge + 200

    def p(nom):
        x, y = pos[nom]
        return x + ox, y + oy

    # Ce que chaque déclencheur atteint : une bande par branche.
    suivants = {}
    for src, sorties in w["connections"].items():
        for i, sortie in enumerate(sorties.get("main", [])):
            for c in sortie or []:
                suivants.setdefault(src, []).append((i, c["node"]))
    # Le lancement à la main passe en dernier : il ne reçoit une bande que s'il atteint des nœuds à lui.
    declencheurs = sorted((n for n in noeuds if role(n) == "declencheur"), key=lambda n: n["type"].endswith("manualTrigger"))
    declencheurs = [n["name"] for n in declencheurs]
    svg = []
    deja = set()
    for d in declencheurs:
        vus, file = [d], [d]
        while file:
            for _, s in suivants.get(file.pop(0), []):
                if s not in vus and s in par_nom:
                    vus.append(s)
                    file.append(s)
        vus = [v for v in vus if v not in deja]
        if not vus:
            continue
        deja.update(vus)
        bx = [p(v)[0] for v in vus]
        by = [p(v)[1] for v in vus]
        x0, y0 = min(bx) - 30, min(by) - 44
        x1, y1 = max(bx) + L + 70, max(by) + H + 64
        texte = (bandes or {}).get(d, d)
        test = "test" in d.lower()
        svg.append(f'<rect x="{x0:.0f}" y="{y0:.0f}" width="{x1 - x0:.0f}" height="{y1 - y0:.0f}" rx="14" '
                   f'fill="{"#F3F4F6" if test else "#F5F8FF"}" stroke="{"#D1D5DB" if test else "#D6E0F5"}" stroke-dasharray="{"6 5" if test else "0"}"/>')
        svg.append(f'<text x="{x0 + 16:.0f}" y="{y0 + 24:.0f}" class="bande">{html.escape(texte)}</text>')

    # Liens
    for src, sorties in w["connections"].items():
        if src not in par_nom:
            continue
        nb = len(sorties.get("main", []))
        for i, sortie in enumerate(sorties.get("main", [])):
            for c in sortie or []:
                if c["node"] not in par_nom:
                    continue
                x1, y1 = p(src)
                x2, y2 = p(c["node"])
                sy = y1 + H * ((i + 1) / (nb + 1) if nb > 1 else 0.5)
                ax, ay, bx2, by2 = x1 + L, sy, x2, y2 + H / 2
                dx = max(40, (bx2 - ax) / 2)
                svg.append(f'<path d="M{ax:.0f},{ay:.0f} C{ax + dx:.0f},{ay:.0f} {bx2 - dx:.0f},{by2:.0f} {bx2 - 6:.0f},{by2:.0f}" class="lien"/>')
                svg.append(f'<path d="M{bx2 - 7:.0f},{by2 - 4:.0f} L{bx2:.0f},{by2:.0f} L{bx2 - 7:.0f},{by2 + 4:.0f}" class="fleche"/>')
                if par_nom[src]["type"].endswith(".if"):
                    svg.append(f'<text x="{ax + 6:.0f}" y="{ay - 4:.0f}" class="port">{"oui" if i == 0 else "non"}</text>')

    # Nœuds
    for n in noeuds:
        x, y = p(n["name"])
        r = role(n)
        libelle, couleur = ROLES[r]
        if n["type"].endswith("supabase"):
            table = n.get("parameters", {}).get("tableId")
            if isinstance(table, dict):
                table = table.get("value")
            if table:
                libelle = str(table)
        rx = 26 if r == "declencheur" else 10
        svg.append(f'<rect x="{x:.0f}" y="{y:.0f}" width="{L}" height="{H}" rx="{rx}" fill="#FFFFFF" stroke="{couleur}" stroke-width="2"/>')
        svg.append(f'<rect x="{x:.0f}" y="{y:.0f}" width="{L}" height="16" rx="{min(rx, 8)}" fill="{couleur}"/>')
        svg.append(f'<rect x="{x:.0f}" y="{y + 8:.0f}" width="{L}" height="8" fill="{couleur}"/>')
        svg.append(f'<text x="{x + L / 2:.0f}" y="{y + 12:.0f}" class="tag">{html.escape(ROLES[r][0])}</text>')
        t = n["type"].split(".")[-1]
        dedans = {"declencheur": {"scheduleTrigger": "planifié", "formTrigger": "formulaire", "webhook": "webhook",
                                  "emailReadImap": "boîte email", "manualTrigger": "à la main"}.get(t, "déclencheur"),
                  "base": libelle, "code": "calcule ou vérifie", "modele": "classe et rédige", "condition": "si… alors",
                  "humain": "attend le oui" if "attendre" in n["name"].lower() or "oui humain" in n["name"].lower() else "message",
                  "email": "email", "reponse": "réponse au studio"}[r]
        if len(dedans) > 19:
            dedans = dedans[:18] + "…"
        svg.append(f'<text x="{x + L / 2:.0f}" y="{y + 40:.0f}" class="dedans" fill="{couleur}" style="fill:{couleur}">{html.escape(dedans)}</text>')
        for k, ligne in enumerate(couper(n["name"])):
            svg.append(f'<text x="{x + L / 2:.0f}" y="{y + H + 17 + k * 15:.0f}" class="nom">{html.escape(ligne)}</text>')

    # Titre et légende
    entete = [f'<text x="{marge}" y="44" class="titre">{html.escape(titre or w.get("name", ""))}</text>',
              f'<text x="{marge}" y="68" class="sous">Dessiné depuis l\'export n8n ({html.escape(chemin_json)}) par agents/scripts/dessiner_workflow.py</text>']
    lx = marge
    for cle in ["declencheur", "base", "code", "modele", "condition", "humain", "email"]:
        nom, couleur = ROLES[cle]
        entete.append(f'<rect x="{lx}" y="{haut - 44}" width="14" height="14" rx="3" fill="{couleur}"/>')
        entete.append(f'<text x="{lx + 20}" y="{haut - 33}" class="legende">{html.escape(nom)}</text>')
        lx += 30 + len(nom) * 8
    style = """<style>
      text { font-family: Inter, 'Segoe UI', Helvetica, Arial, sans-serif; fill: #1F2937; }
      .titre { font-size: 26px; font-weight: 700; }
      .sous { font-size: 14px; fill: #6B7280; }
      .bande { font-size: 15px; font-weight: 600; fill: #475569; }
      .nom { font-size: 12.5px; text-anchor: middle; }
      .tag { font-size: 10px; font-weight: 700; fill: #FFFFFF; text-anchor: middle; }
      .dedans { font-size: 12px; text-anchor: middle; font-weight: 600; }
      .port { font-size: 10px; fill: #6B7280; }
      .legende { font-size: 13px; fill: #374151; }
      .lien { fill: none; stroke: #9CA3AF; stroke-width: 1.6; }
      .fleche { fill: none; stroke: #9CA3AF; stroke-width: 1.6; }
    </style>"""
    contenu = (f'<svg xmlns="http://www.w3.org/2000/svg" width="{larg:.0f}" height="{haut:.0f}" viewBox="0 0 {larg:.0f} {haut:.0f}">'
               + style + f'<rect width="100%" height="100%" fill="#FFFFFF"/>' + "".join(entete) + "".join(svg) + "</svg>\n")
    open(chemin_svg, "w", encoding="utf-8").write(contenu)
    print(f"écrit : {chemin_svg} ({len(noeuds)} nœuds)")


if __name__ == "__main__":
    if len(sys.argv) < 3:
        sys.exit(__doc__)
    dessiner(sys.argv[1], sys.argv[2], sys.argv[3] if len(sys.argv) > 3 else None)
