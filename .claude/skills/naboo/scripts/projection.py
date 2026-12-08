#!/usr/bin/env python3
"""Modèle de croissance de Naboo. Aucune dépendance.

Cinq commandes :

  python3 projection.py pays    [hypotheses.json]  # chiffre d'affaires projeté par pays, CAC, LTV ÷ CAC, écart à l'objectif
  python3 projection.py compte  [compte.json]      # ce que vaut un compte selon ses équipes et leur fréquence (exemple « Apple »)
  python3 projection.py fuite   [fuite.json]       # chiffre d'affaires perdu quand les demandes de démo sont traitées trop tard
  python3 projection.py capture [capture.json]     # chiffre d'affaires selon la part des budgets sous contrat réellement réservée
  python3 projection.py pari    [pari.json]        # le pari du groupe recalculé : cibles, objectif ×10, revenu par groupe et par pays

Sans fichier, chaque commande utilise l'exemple correspondant dans ../assets/.
Les sorties sont des tableaux Markdown, prêts à coller dans un doc, un CRM ou une slide.
Tous les montants sont en euros et écrits en toutes lettres (« 1,2 million d'euros »).
"""
import json
import sys
from pathlib import Path

ASSETS = Path(__file__).resolve().parent.parent / "assets"
DEFAULTS = {
    "pays": "hypotheses-pays-exemple.json",
    "compte": "compte-exemple.json",
    "fuite": "fuite-exemple.json",
    "capture": "capture-exemple.json",
    "pari": "pari-exemple.json",
}


# ---------- mise en forme ----------

def n(x: float) -> str:
    """Entier avec une espace comme séparateur de milliers : 154132067 -> '154 132 067'."""
    return f"{x:,.0f}".replace(",", " ")


def dec(x: float, d: int = 1) -> str:
    """Décimal à la française : 7.3 -> '7,3'."""
    return f"{x:.{d}f}".replace(".", ",")


def pct(x: float, signed: bool = False) -> str:
    return f"{x * 100:+.0f} %" if signed else f"{x * 100:.0f} %"


def euros(x: float) -> str:
    """Montant lisible : 1234567 -> '1,23 million d'euros' ; 4250 -> '4 250 euros'."""
    a = abs(x)
    if a >= 1e9:
        v, unit = x / 1e9, "milliard"
    elif a >= 1e6:
        v, unit = x / 1e6, "million"
    else:
        return f"{n(x)} euros"
    s = f"{v:.2f}".rstrip("0").rstrip(".").replace(".", ",")
    plural = "s" if abs(v) >= 2 else ""
    return f"{s} {unit}{plural} d'euros"


def load(path, mode):
    p = Path(path) if path else ASSETS / DEFAULTS[mode]
    with open(p, encoding="utf-8") as f:
        return json.load(f)


# ---------- pays ----------

def pays(cfg):
    take = cfg.get("take_rate", 0.15)
    lifetime = cfg.get("duree_vie_annees", 3)
    rows = []
    for c in cfg["pays"]:
        clients, arpa = c["clients_depart"], c["arpa"]
        nrr, new, cac = c["nrr"], c["nouveaux_clients"], c["cac"]
        ramp = c.get("montee_en_charge", cfg.get("montee_en_charge", 0.5))
        ca0 = clients * arpa
        ca_exist = ca0 * nrr
        ca_new = new * arpa * ramp
        rows.append({
            "nom": c["nom"], "clients": clients, "arpa": arpa, "ca0": ca0, "nrr": nrr, "new": new, "cac": cac,
            "ca_exist": ca_exist, "ca_new": ca_new, "ca1": ca_exist + ca_new, "spend": new * cac,
            "ltv_cac": arpa * lifetime / cac if cac else float("inf"),
            "payback": cac / (arpa / 12) if arpa else float("inf"),
        })
    ca0 = sum(r["ca0"] for r in rows)
    ca1 = sum(r["ca1"] for r in rows)
    spend = sum(r["spend"] for r in rows)

    out = [f"# Projection {cfg.get('annee_cible', 'N+1')} : {cfg.get('scenario', 'scénario')}", ""]
    out.append(f"Hypothèses : commission de {pct(take)}, durée de vie d'un client de {lifetime} ans, "
               "nouveaux clients comptés sur une demi-année la première année (montée en charge).")
    out.append("")
    out.append("| Pays | Clients | Revenu moyen par client | Chiffre d'affaires de départ | NRR | Nouveaux clients | CAC | "
               "Chiffre d'affaires projeté | Croissance | Dépense d'acquisition | LTV ÷ CAC | Remboursement du CAC |")
    out.append("|---|---|---|---|---|---|---|---|---|---|---|---|")
    for r in rows:
        g = r["ca1"] / r["ca0"] - 1 if r["ca0"] else 0
        out.append(f"| {r['nom']} | {n(r['clients'])} | {euros(r['arpa'])} | {euros(r['ca0'])} | {pct(r['nrr'])} | "
                   f"{n(r['new'])} | {euros(r['cac'])} | {euros(r['ca1'])} | {pct(g, True)} | {euros(r['spend'])} | "
                   f"{dec(r['ltv_cac'])} | {dec(r['payback'])} mois |")
    g = ca1 / ca0 - 1 if ca0 else 0
    out.append(f"| **Total** | **{n(sum(r['clients'] for r in rows))}** | | **{euros(ca0)}** | | "
               f"**{n(sum(r['new'] for r in rows))}** | | **{euros(ca1)}** | **{pct(g, True)}** | **{euros(spend)}** | | |")
    out.append("")
    exist = sum(r["ca_exist"] for r in rows) - ca0
    new = sum(r["ca_new"] for r in rows)
    out.append(f"- Croissance venant des comptes existants (expansion) : {euros(exist)}. Venant des nouveaux clients : {euros(new)}.")
    out.append(f"- Volume réservé nécessaire : {euros(ca1 / take)}.")
    target = cfg.get("objectif_ca")
    if target:
        gap = target - ca1
        if gap > 0:
            out.append(f"- Objectif : {euros(target)}. Écart restant : {euros(gap)}, "
                       f"soit {euros(gap / take)} de volume réservé en plus à trouver.")
        else:
            out.append(f"- Objectif : {euros(target)}. Objectif dépassé de {euros(-gap)}.")
    return "\n".join(out)


# ---------- compte ----------

def compte(cfg):
    take = cfg.get("take_rate", 0.15)
    cpd = cfg.get("cout_par_personne_jour", 285)
    out = [f"# Valeur d'un compte : {cfg.get('nom', 'compte type')}", ""]
    out.append(f"Hypothèses : commission de {pct(take)}, {cpd} euros par personne et par jour.")
    out.append("")
    out.append("| Étape | Équipes actives | Événements par équipe et par an | Séminaire annuel d'entreprise | "
               "Volume réservé par an | Chiffre d'affaires de Naboo par an |")
    out.append("|---|---|---|---|---|---|")
    first = last = None
    for st in cfg["etapes"]:
        vol = sum(t["personnes"] * t.get("jours", 1.7) * cpd * t["evenements_par_an"] for t in st["equipes"])
        sa = st.get("seminaire_annuel")
        if sa:
            vol += sa["personnes"] * sa.get("jours", 2) * cpd
        ca = vol * take
        first = first or ca
        last = ca
        freq = ", ".join(f"{t['nom']} x{t['evenements_par_an']}" for t in st["equipes"])
        out.append(f"| {st['nom']} | {len(st['equipes'])} | {freq} | {'oui' if sa else 'non'} | {euros(vol)} | {euros(ca)} |")
    out.append("")
    out.append(f"- Entre la première équipe et le compte entièrement développé, le chiffre d'affaires est multiplié par {last / first:.0f}, "
               "sans nouveau coût d'acquisition.")
    return "\n".join(out)


# ---------- fuite ----------

def fuite(cfg):
    out = ["# Chiffre d'affaires perdu par les demandes de démo traitées trop tard", ""]
    out.append("| Scénario | Demandes par mois | Traitées trop tard | Clients perdus par mois | Perdu chaque mois (revenu annuel) | "
               "Clients perdus sur un an | Perdu sur un an | Volume réservé perdu sur un an | CAC gaspillé |")
    out.append("|---|---|---|---|---|---|---|---|---|")
    notes = []
    for s in cfg["scenarios"]:
        late = s["demandes_par_mois"] * s["part_traitee_trop_tard"]
        if "conversion_rapide" in s and "conversion_lente" in s:
            # formule du cours : volume × écart de taux (rapide − lent)
            ecart = s["conversion_rapide"] - s["conversion_lente"]
        else:
            ecart = s.get("taux_perte_si_retard", 0.10)
        lost = s.get("clients_perdus_par_mois", late * ecart)
        rev = s["revenu_par_client_an"]
        year_clients = lost * 12
        year_rev = year_clients * rev
        gmv = year_clients * s.get("volume_par_client_an", 0)
        cac = year_clients * s.get("cac", 0)
        out.append(f"| {s['nom']} | {n(s['demandes_par_mois'])} | {n(late)} ({pct(s['part_traitee_trop_tard'])}) | {dec(lost, 0)} | "
                   f"{euros(lost * rev)} | {n(year_clients)} | {euros(year_rev)} | {euros(gmv) if gmv else '-'} | "
                   f"{euros(cac) if cac else '-'} |")
        if s.get("nrr"):
            notes.append(f"- {s['nom']} : avec une NRR de {pct(s['nrr'])}, ces {n(year_clients)} clients auraient rapporté "
                         f"{euros(year_rev * s['nrr'])} l'année suivante.")
    out.append("")
    out.append("- « Perdu chaque mois » = clients perdus dans le mois × revenu par client et par an.")
    out.append("- « Perdu sur un an » = douze mois de pertes, soit douze cohortes de clients qui ne signeront pas.")
    out.append("- « CAC gaspillé » = clients perdus × CAC : l'argent dépensé pour faire venir ces leads, sans résultat.")
    out += notes
    return "\n".join(out)


# ---------- capture ----------

def capture(cfg):
    take = cfg.get("take_rate", 0.15)
    fx = cfg.get("dollar_en_euros", 0.85)
    zones = cfg["zones"]
    total_eur = sum(z["budget_dollars"] * fx for z in zones)
    rates = cfg.get("taux_de_capture", [0.5, 0.7, 0.9, 1.0])
    out = ["# Chiffre d'affaires selon la capture des budgets sous contrat-cadre", ""]
    out.append(f"Hypothèses : commission de {pct(take)} ; 1 dollar = {dec(fx, 2)} euro ; budgets annuels sous contrat ({cfg.get('date', '')}).")
    out.append("")
    out.append("| Zone | Budgets sous contrat | " + " | ".join(f"Capture {pct(r)}" for r in rates) + " |")
    out.append("|---|---|" + "---|" * len(rates))
    for z in zones:
        eur = z["budget_dollars"] * fx
        out.append(f"| {z['nom']} | {euros(eur)} | " + " | ".join(euros(eur * r * take) for r in rates) + " |")
    out.append(f"| **Total** | **{euros(total_eur)}** | " + " | ".join(f"**{euros(total_eur * r * take)}**" for r in rates) + " |")
    out.append("")
    target = cfg.get("objectif_ca")
    if target:
        need = target / (total_eur * take)
        out.append(f"- Pour atteindre {euros(target)} avec ces seuls budgets, il faudrait capter {pct(need)} des budgets sous contrat.")
    out.append(f"- Chaque point de capture gagné vaut {euros(total_eur * 0.01 * take)} de chiffre d'affaires par an.")
    return "\n".join(out)


# ---------- pari ----------

def pari(cfg):
    take = cfg.get("take_rate", 0.15)
    univers = sum(i["entreprises"] for i in cfg["indices"])
    part = cfg.get("part_deja_cliente", 0.25)
    deja = univers * part
    cibles = univers - deja
    annonce = cfg.get("cibles_annoncees_par_le_groupe")
    depart = cfg["ca_depart"]
    mult = cfg.get("multiple", 10)
    objectif = depart * mult
    gap = objectif - depart
    part_cibles = cfg.get("part_du_gap_par_les_cibles", 1.0)
    gap_cibles = gap * part_cibles
    pays_n = cfg.get("pays_par_groupe", 5)
    evt = cfg.get("personnes_par_evenement", 50) * cfg.get("jours_par_evenement", 1.7) * cfg.get("cout_par_personne_jour", 285)

    out = ["# Le pari du groupe, recalculé", ""]
    out.append("## 1. Les cibles")
    out.append("")
    out.append("| Indice | Entreprises |")
    out.append("|---|---|")
    for i in cfg["indices"]:
        out.append(f"| {i['nom']} | {n(i['entreprises'])} |")
    out.append(f"| **Total** | **{n(univers)}** |")
    out.append("")
    out.append(f"- Déjà clientes ({pct(part)}) : {n(deja)} entreprises. Restantes : **{n(cibles)} entreprises**.")
    if annonce:
        out.append(f"- Le groupe annonçait environ {n(annonce)} cibles : écart de {n(annonce - cibles)}. "
                   f"{n(annonce)} cibles supposeraient un univers de {n(annonce / (1 - part))} entreprises.")
    out.append("")
    out.append("## 2. L'objectif")
    out.append("")
    out.append(f"- Départ : {euros(depart)} ({cfg.get('annee_depart', '')}). Objectif ×{mult} : **{euros(objectif)}**.")
    out.append(f"- Chiffre d'affaires à créer : {euros(gap)} par an, dont {pct(part_cibles)} apportés par les nouvelles cibles, "
               f"soit {euros(gap_cibles)}.")
    out.append(f"- Commission de {pct(take)} : il faut donc {euros(gap_cibles / take)} de volume réservé en plus chez les cibles.")
    out.append("")
    out.append("## 3. Ce que doit rapporter chaque groupe gagné")
    out.append("")
    out.append(f"Hypothèses : {pays_n} pays par groupe ; un événement moyen = {euros(evt)} de volume "
               f"({cfg.get('personnes_par_evenement', 50)} personnes, {dec(cfg.get('jours_par_evenement', 1.7))} jour, "
               f"{n(cfg.get('cout_par_personne_jour', 285))} euros par personne et par jour).")
    out.append("")
    out.append("| Part des cibles gagnée | Groupes gagnés | Revenu par groupe et par an | Volume par groupe | "
               "Revenu par groupe et par pays | Événements par pays et par an |")
    out.append("|---|---|---|---|---|---|")
    for r in cfg.get("taux_de_gain", [1.0, 0.5, 0.25]):
        won = cibles * r
        rev = gap_cibles / won
        gmv = rev / take
        out.append(f"| {pct(r)} | {n(won)} | {euros(rev)} | {euros(gmv)} | {euros(rev / pays_n)} | {dec(gmv / pays_n / evt, 0)} |")
    out.append("")
    moy = cfg.get("revenu_moyen_par_client_actuel")
    if moy:
        out.append(f"- Pour comparer : un client rapporte aujourd'hui {euros(moy)} par an en moyenne.")
    out.append("- Chaque ligne suppose que tout le chiffre d'affaires à créer vient des cibles. "
               "L'expansion des clients actuels réduit d'autant l'effort demandé.")
    return "\n".join(out)


def main():
    commands = {"pays": pays, "compte": compte, "fuite": fuite, "capture": capture, "pari": pari}
    if len(sys.argv) < 2 or sys.argv[1] not in commands:
        print(__doc__)
        sys.exit(1)
    mode = sys.argv[1]
    path = sys.argv[2] if len(sys.argv) > 2 else None
    print(commands[mode](load(path, mode)))


if __name__ == "__main__":
    main()
