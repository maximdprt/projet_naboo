#!/usr/bin/env python3
"""Score et routage des demandes entrantes de Naboo (brief 1 : demandes traitées trop tard). Aucune dépendance.

Les règles sont celles de references/agents/workflows.md. La même logique existe en JavaScript dans le nœud
« Score et routage » du workflow n8n (assets/n8n-speed-to-lead.json) : si tu changes une règle ici, change-la là-bas.

Usage :
  python3 lead_router.py test                    # lance les 10 demandes de test du brief 1 (assets/test-leads.json)
  python3 lead_router.py route lead.json         # score et routage d'une demande (un objet JSON)

Le test réussit si au moins 9 demandes sur 10 sont routées vers le bon propriétaire avec le bon niveau de priorité
(critère écrit avant la construction, comme le demande la méthode du one-page brief).
"""
import json
import sys
from pathlib import Path

ASSETS = Path(__file__).resolve().parent.parent / "assets"

SENIORITY_POINTS = {"dirigeant": 30, "head of": 25, "manager": 15, "stagiaire": 0, "autre": 5}
PERSONA = {"achats", "cfo", "rh", "office manager", "communication", "marketing", "chef d'équipe"}
PRIORITY_COUNTRIES = {"US", "GB", "DE"}
PERSONAL_DOMAINS = {"gmail.com", "outlook.com", "hotmail.com", "yahoo.com", "icloud.com", "hotmail.fr", "orange.fr", "free.fr"}

REGION_BY_COUNTRY = {
    "FR": "France", "BE": "France", "LU": "France", "CH-FR": "France",
    "GB": "Royaume-Uni", "IE": "Royaume-Uni",
    "DE": "Allemagne", "AT": "Allemagne", "CH-DE": "Allemagne",
    "US": "Amérique du Nord", "CA": "Amérique du Nord",
}
SLACK_CHANNEL = {"France": "#leads-france", "Royaume-Uni": "#leads-uk", "Allemagne": "#leads-dach",
                 "Europe": "#leads-europe", "Amérique du Nord": "#leads-north-america"}


def size_points(employees):
    if employees is None:
        return 5
    if employees > 5000:
        return 30
    if employees >= 1000:
        return 20
    if employees >= 250:
        return 10
    return 5


def score_lead(lead):
    """Score de 0 à 100 et niveau (chaud, tiède, froid)."""
    s = SENIORITY_POINTS.get((lead.get("seniority") or "autre").lower(), 5)
    if (lead.get("function") or "").lower() in PERSONA:
        s += 20
    s += size_points(lead.get("employees"))
    if lead.get("country") in PRIORITY_COUNTRIES:
        s += 10
    if lead.get("existing_client") or lead.get("contract_kam"):
        s += 10
    domain = (lead.get("email") or "").split("@")[-1].lower()
    if domain in PERSONAL_DOMAINS:
        s -= 20
    s = max(0, min(100, s))
    band = "chaud" if s >= 70 else "tiède" if s >= 40 else "froid"
    return s, band


def potential(lead):
    """Potentiel annuel de chiffre d'affaires affiché dans l'alerte (hypothèses de travail)."""
    if lead.get("cac40"):
        return 500_000
    e = lead.get("employees") or 0
    if e > 5000:
        return 150_000
    if e >= 250:
        return 12_000
    return 5_000 if lead.get("country") == "US" else 4_250


def region_of(country):
    return REGION_BY_COUNTRY.get(country, "Europe")


def route(lead, team, counters):
    """Propriétaire du lead. Règles : groupe sous contrat → son key account manager ; sinon SDR de la région,
    à tour de rôle parmi les disponibles ; sinon le responsable pays. Jamais de lead sans propriétaire."""
    if lead.get("contract_kam"):
        return lead["contract_kam"], "key account manager du groupe sous contrat"
    region = region_of(lead.get("country"))
    sdrs = [m for m in team["sdr"].get(region, []) if m.get("available", True)]
    if sdrs:
        i = counters.get(region, 0) % len(sdrs)
        counters[region] = counters.get(region, 0) + 1
        return sdrs[i]["name"], f"SDR {region} (tour de rôle)"
    return team["country_manager"][region], f"responsable pays {region} (aucun SDR disponible)"


def process(lead, team, counters):
    s, band = score_lead(lead)
    owner, why = route(lead, team, counters)
    region = region_of(lead.get("country"))
    return {"id": lead.get("id"), "score": s, "niveau": band, "potentiel_annuel_euros": potential(lead),
            "region": region, "canal_slack": SLACK_CHANNEL[region], "proprietaire": owner, "raison": why,
            "action": {"chaud": "appel dans l'heure, obligatoire",
                       "tiède": "email automatique, puis appel dans la journée",
                       "froid": "email automatique et contenu de suivi ; revue humaine hebdomadaire"}[band]}


def euros(x):
    return f"{x:,.0f}".replace(",", " ") + " euros"


def run_test():
    data = json.load(open(ASSETS / "test-leads.json", encoding="utf-8"))
    team, counters, ok = data["equipe"], {}, 0
    print("| # | Demande | Score | Niveau | Potentiel | Propriétaire attendu | Propriétaire obtenu | Résultat |")
    print("|---|---|---|---|---|---|---|---|")
    for lead in data["demandes"]:
        r = process(lead, team, counters)
        good = r["proprietaire"] == lead["attendu"]["proprietaire"] and r["niveau"] == lead["attendu"]["niveau"]
        ok += good
        print(f"| {lead['id']} | {lead['description']} | {r['score']} | {r['niveau']} | {euros(r['potentiel_annuel_euros'])} | "
              f"{lead['attendu']['proprietaire']} ({lead['attendu']['niveau']}) | {r['proprietaire']} | {'réussi' if good else 'ÉCHEC'} |")
    need = data.get("seuil", 9)
    total = len(data["demandes"])
    print(f"\nRésultat : {ok} sur {total} routées vers le bon propriétaire avec le bon niveau. Seuil du brief : {need} sur {total}.")
    print("TEST RÉUSSI" if ok >= need else "TEST ÉCHOUÉ")
    print("Rappel : le délai réel de rappel (moins d'une heure) se mesure en conditions réelles avec la requête 7 du CRM.")
    return ok >= need


def main():
    if len(sys.argv) >= 2 and sys.argv[1] == "test":
        sys.exit(0 if run_test() else 1)
    if len(sys.argv) >= 3 and sys.argv[1] == "route":
        lead = json.load(open(sys.argv[2], encoding="utf-8"))
        team = json.load(open(ASSETS / "test-leads.json", encoding="utf-8"))["equipe"]
        print(json.dumps(process(lead, team, {}), ensure_ascii=False, indent=2))
        return
    print(__doc__)
    sys.exit(1)


if __name__ == "__main__":
    main()
