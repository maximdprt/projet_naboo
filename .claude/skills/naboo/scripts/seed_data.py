#!/usr/bin/env python3
"""Données d'exemple pour le CRM Naboo. Aucune dépendance.

Génère un fichier SQL d'insertions compatible avec assets/schema.sql, cohérent avec les unit economics du projet :
- 2025 : 4 000 clients actifs et 17 millions d'euros de chiffre d'affaires (commission de 15 %) ;
- 2024 : environ 10 millions d'euros ; 2023 : environ 2,25 millions d'euros (15 millions d'euros de volume) ;
- 2026 jusqu'au 7 décembre : scénario de base d'environ 24 millions d'euros ;
- environ 200 demandes de démo par mois en 2026, dont 30 % traitées après 48 heures, qui convertissent moins bien ;
- environ 346 millions d'euros de budgets sous contrat-cadre fin 2026.

TOUTES LES DONNÉES SONT FICTIVES (noms inventés, domaines en .example). Elles servent à construire et démontrer le CRM.

Usage :
  python3 seed_data.py > seed.sql                      # échelle complète (environ 4 000 clients en 2025)
  python3 seed_data.py --echelle 0.1 > seed.sql        # 10 % des clients et des montants (pratique pour l'éditeur SQL de Supabase)
  python3 seed_data.py --graine 7 > seed.sql           # autre tirage aléatoire

Puis : psql -f assets/schema.sql && psql -f seed.sql
"""
import argparse
import math
import random
import sys
from datetime import date, datetime, timedelta

TODAY = date(2026, 12, 7)
TAKE = 0.15
COST_PER_PERSON_DAY = 285

# Objectifs de chiffre d'affaires par année (échelle 1), après mise à l'échelle des volumes.
REVENUE_TARGET = {2023: 2_250_000, 2024: 10_000_000, 2025: 17_000_000, 2026: 24_000_000}
CONTRACT_BUDGETS_TOTAL = 346_000_000

# Répartition des 4 000 clients 2025 par pays (hypothèse de travail de references/growth/countries.md).
COUNTRY_CLIENTS = {"FR": 2200, "GB": 500, "DE": 300, "ES": 200, "IT": 160, "NL": 120, "BE": 110, "CH": 70, "US": 300, "CA": 40}
REGION = {"FR": "France", "GB": "Royaume-Uni", "DE": "Allemagne", "US": "Amérique du Nord", "CA": "Amérique du Nord"}
CAC = {"FR": 1500}
DEFAULT_CAC = 2000

STAGE_PROBABILITY = {  # chance de signer selon l'étape : hypothèse du projet, à caler sur l'historique réel
    "équipe identifiée": 0.1, "chef d'équipe contacté": 0.25, "premier brief": 0.5, "bilan à envoyer": 0.7,
    "appel d'offres reçu": 0.1, "réponse envoyée": 0.3, "short-list": 0.5,
}
SEGMENT_MIX = [("PME", 0.74), ("ETI", 0.20), ("grand compte", 0.045), ("CAC 40", 0.015)]
# Poids des volumes par segment : les grands comptes pèsent l'essentiel du volume (concentration réelle chez Naboo).
SEGMENT_WEIGHT = {"PME": 1.0, "ETI": 2.0, "grand compte": 6.0, "CAC 40": 15.0}
DEPARTMENTS = ["marketing", "sales", "produit", "tech", "RH", "direction", "finance"]
SECTORS = ["Tech", "Conseil", "Banque", "Assurance", "Industrie", "Énergie", "Luxe", "Distribution", "Santé", "Médias"]
SUFFIX = {"FR": "SA", "GB": "Ltd", "DE": "GmbH", "US": "Inc", "CA": "Inc", "ES": "SL", "IT": "SpA", "NL": "BV", "BE": "SA", "CH": "AG"}
SYL = ["ver", "lu", "ca", "sto", "ria", "no", "va", "mer", "ti", "sa", "bel", "or", "ka", "zen", "pho", "ly", "dra", "mi", "ten", "co"]
FIRST = ["Camille", "Léa", "Hugo", "Inès", "Lucas", "Chloé", "Nathan", "Emma", "Oliver", "Amelia", "Jonas", "Mia", "Ethan", "Ava", "Marco", "Sofia"]
LAST = ["Martin", "Bernard", "Durand", "Lefèvre", "Moreau", "Smith", "Taylor", "Müller", "Schmidt", "Johnson", "Brown", "Rossi", "García", "Peeters"]


def sql(v):
    if v is None:
        return "null"
    if isinstance(v, bool):
        return "true" if v else "false"
    if isinstance(v, (int,)):
        return str(v)
    if isinstance(v, float):
        return f"{v:.2f}"
    if isinstance(v, (date, datetime)):
        return f"'{v.isoformat()}'"
    if isinstance(v, list):
        return "'{" + ",".join(v) + "}'"
    return "'" + str(v).replace("'", "''") + "'"


class Writer:
    def __init__(self, out):
        self.out = out

    def insert(self, table, cols, rows, chunk=500):
        for i in range(0, len(rows), chunk):
            part = rows[i:i + chunk]
            self.out.write(f"insert into {table} ({', '.join(cols)}) values\n")
            self.out.write(",\n".join("(" + ", ".join(sql(r[c]) for c in cols) + ")" for r in part))
            self.out.write(";\n")


def rand_date(rng, start, end):
    return start + timedelta(days=rng.randint(0, max(0, (end - start).days)))


def company_name(rng, country, used):
    while True:
        name = "".join(rng.choice(SYL) for _ in range(rng.choice([2, 3]))).capitalize() + " " + SUFFIX[country]
        if name not in used:
            used.add(name)
            return name


def person(rng):
    return f"{rng.choice(FIRST)} {rng.choice(LAST)}"


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--echelle", type=float, default=1.0)
    ap.add_argument("--graine", type=int, default=42)
    args = ap.parse_args()
    rng = random.Random(args.graine)
    rng2 = random.Random(args.graine + 1)  # champs ajoutés le 8 décembre : flux séparé pour garder les mêmes totaux
    k = args.echelle
    w = Writer(sys.stdout)
    out = sys.stdout
    out.write("-- Données d'exemple FICTIVES pour le CRM Naboo, générées par scripts/seed_data.py\n")
    out.write(f"-- échelle {k}, graine {args.graine}, date de référence {TODAY.isoformat()}\nbegin;\n")

    # ---------- équipe Naboo ----------
    members, mid = [], 0
    def add_member(name, role, region):
        nonlocal mid
        mid += 1
        members.append({"id": mid, "full_name": name, "role": role, "region": region,
                        "slack_handle": "@" + name.split()[0].lower() + str(mid), "active": True})
        return mid
    sdr = {r: [add_member(person(rng), "SDR", r) for _ in range(2)] for r in ["France", "Royaume-Uni", "Allemagne", "Europe", "Amérique du Nord"]}
    kam = {r: [add_member(person(rng), "key account manager", r) for _ in range(3)] for r in sdr}
    country_mgr = {r: add_member(person(rng), "responsable pays", r) for r in sdr}
    add_member(person(rng), "direction", "France")
    w.insert("team_members", ["id", "full_name", "role", "region", "slack_handle", "active"], members)

    def region_of(c):
        return REGION.get(c, "Europe")

    # ---------- groupes, entités, équipes ----------
    used = set()
    groups, entities, teams, contacts = [], [], [], []
    gid = eid = tid = cid = 0

    def new_group(country, start_year, active_2025, churn_after=None):
        nonlocal gid, eid, tid, cid
        seg = rng.choices([s for s, _ in SEGMENT_MIX], [p for _, p in SEGMENT_MIX])[0]
        gid += 1
        g = {"id": gid, "name": company_name(rng, country, used), "sector": rng.choice(SECTORS), "hq_country": country,
             "segment": seg, "status": "client", "first_signed_at": None, "start_year": start_year,
             "acquisition_source": rng.choice(["appel d'offres"] if seg in ("CAC 40", "grand compte") and rng.random() < .6
                                              else ["demande de démo", "inbound", "recommandation", "signal"]),
             "kam_id": rng.choice(kam[region_of(country)]) if seg in ("CAC 40", "grand compte", "ETI") else None,
             "churn_after": churn_after, "teams": []}
        groups.append(g)
        countries = [country]
        if seg in ("CAC 40", "grand compte"):
            extra = [c for c in ["FR", "GB", "DE", "US", "ES"] if c != country]
            countries += rng.sample(extra, rng.randint(1, 3 if seg == "grand compte" else 4))
        n_teams = {"PME": 1, "ETI": rng.randint(1, 2), "grand compte": rng.randint(3, 5), "CAC 40": rng.randint(5, 8)}[seg]
        for i, c in enumerate(countries):
            eid += 1
            entities.append({"id": eid, "group_id": gid, "country": c, "name": g["name"] + (f" {c}" if i else ""),
                             "opened_at": None, "status": "à ouvrir"})
            dept_count = n_teams if i == 0 else rng.randint(1, max(1, n_teams // 2))
            for d in rng.sample(DEPARTMENTS, min(dept_count, len(DEPARTMENTS))):
                tid += 1
                size = {"PME": rng.randint(10, 30), "ETI": rng.randint(20, 60)}.get(seg, rng.randint(40, 120))
                t = {"id": tid, "entity_id": eid, "country": c, "department": d, "headcount": size,
                     "expected_frequency": "annuel", "last_event_date": None, "status": "à ouvrir",
                     "owner_id": g["kam_id"], "order": len(g["teams"])}
                teams.append(t)
                g["teams"].append(t)
            for role in (["achats", "CFO"] if seg in ("CAC 40", "grand compte") and i == 0 else []) + ["organisateur"]:
                cid += 1
                nm = person(rng)
                contacts.append({"id": cid, "entity_id": eid, "team_id": None, "full_name": nm,
                                 "email": nm.lower().replace(" ", ".").replace("é", "e").replace("è", "e").replace("ü", "u").replace("í", "i") + f"@{g['name'].split()[0].lower()}.example",
                                 "phone": None, "role": role,
                                 "seniority": {"achats": "head of", "CFO": "dirigeant"}.get(role, "manager"),
                                 "is_decision_maker": role == "achats" or (role == "organisateur" and seg in ("PME", "ETI")),
                                 "first_event_date": None, "last_event_date": None})
        return g

    # Clients actifs en 2025, répartis par pays.
    for c, nb in COUNTRY_CLIENTS.items():
        for _ in range(max(1, round(nb * k))):
            new_group(c, rng.choices([2023, 2024, 2025], [0.2, 0.35, 0.45])[0], True)
    # Clients perdus après 2024.
    for _ in range(round(300 * k)):
        new_group(rng.choice(list(COUNTRY_CLIENTS)), rng.choice([2023, 2024]), False, churn_after=2024)
    # Nouveaux clients 2026 (scénario de base : environ 2 200).
    new_2026 = []
    for c, share in [("FR", 800), ("GB", 300), ("DE", 200), ("ES", 120), ("IT", 90), ("NL", 50), ("BE", 25), ("CH", 15), ("US", 540), ("CA", 60)]:
        for _ in range(round(share * k)):
            new_2026.append(new_group(c, 2026, False))
    # Quelques prospects sans événement.
    for _ in range(round(400 * k)):
        g = new_group(rng.choice(list(COUNTRY_CLIENTS)), 2027, False)
        g["status"] = "prospect"

    # ---------- événements ----------
    events, eventid = [], 0
    for g in groups:
        if g["start_year"] > 2026:
            continue
        for yr in range(g["start_year"], 2027):
            if g["churn_after"] and yr > g["churn_after"]:
                break
            if yr == 2026 and g["start_year"] < 2026 and rng.random() < 0.06:
                break  # quelques clients perdus en 2026
            tenure = yr - g["start_year"]
            n_active = min(len(g["teams"]), 1 + tenure * (2 if g["segment"] in ("CAC 40", "grand compte") else 1))
            year_end = TODAY if yr == 2026 else date(yr, 12, 31)
            year_start = date(yr, 1, 1)
            if yr == g["start_year"]:
                year_start = rand_date(rng, date(yr, 1, 1), date(yr, 10, 31) if yr < 2026 else date(2026, 10, 31))
                if g["first_signed_at"] is None:
                    g["first_signed_at"] = year_start - timedelta(days=rng.randint(10, 60))
            for t in sorted(g["teams"], key=lambda x: x["order"])[:n_active]:
                freq = 1 if tenure == 0 else rng.choice([1, 2, 2, 4] if g["segment"] != "PME" else [1, 1, 2])
                t["expected_frequency"] = {1: "annuel", 2: "semestriel", 4: "trimestriel"}[freq]
                for _ in range(freq):
                    d = rand_date(rng, year_start, year_end)
                    people = max(8, int(t["headcount"] * rng.uniform(0.7, 1.0)))
                    days = rng.choice([1.0, 1.5, 2.0, 2.0, 2.5])
                    eventid += 1
                    events.append({"id": eventid, "group": g, "team": t, "event_date": d, "participants": people, "days": days,
                                   "type": "séminaire d'équipe" if t["department"] != "direction" else "offsite direction",
                                   "raw": people * days * COST_PER_PERSON_DAY * rng.uniform(0.8, 1.3) * SEGMENT_WEIGHT[g["segment"]]})
            if g["segment"] in ("CAC 40", "grand compte") and tenure >= 1 and rng.random() < 0.6:
                d = rand_date(rng, year_start, year_end)
                eventid += 1
                t0 = g["teams"][0]
                events.append({"id": eventid, "group": g, "team": None, "entity_id": t0["entity_id"], "country": t0["country"],
                               "event_date": d, "participants": rng.randint(250, 800), "days": 2.0, "type": "séminaire annuel",
                               "raw": 0})
                events[-1]["raw"] = events[-1]["participants"] * 2 * COST_PER_PERSON_DAY * rng.uniform(0.9, 1.2) * SEGMENT_WEIGHT[g["segment"]]

    # Statut : les événements passés sont livrés (2 % annulés, jamais le premier d'un groupe dans l'année).
    seen = set()
    for e in sorted(events, key=lambda x: x["event_date"]):
        key = (e["group"]["id"], e["event_date"].year)
        e["status"] = "annulé" if key in seen and rng.random() < 0.02 else "livré"
        seen.add(key)

    # Mise à l'échelle des volumes livrés pour retomber sur les objectifs de chiffre d'affaires de chaque année.
    for yr, target in REVENUE_TARGET.items():
        evs = [e for e in events if e["event_date"].year == yr]
        raw = sum(e["raw"] for e in evs if e["status"] == "livré")
        factor = target * k / TAKE / raw if raw else 0
        for e in evs:
            e["volume"] = round(e["raw"] * factor, 2)

    # Quelques événements futurs confirmés (décembre 2026 et début 2027).
    future = []
    for g in rng.sample([g for g in groups if g["teams"] and g["start_year"] <= 2026 and not g["churn_after"]], round(150 * k)):
        t = rng.choice(g["teams"])
        eventid += 1
        people = max(8, int(t["headcount"] * 0.9))
        future.append({"id": eventid, "group": g, "team": t, "event_date": rand_date(rng, TODAY + timedelta(days=1), date(2027, 3, 31)),
                       "participants": people, "days": 2.0, "type": "séminaire d'équipe",
                       "volume": round(people * 2 * COST_PER_PERSON_DAY * rng.uniform(0.9, 1.2), 2), "status": "confirmé"})
    events += future

    ev_rows = []
    for e in events:
        t = e["team"]
        entity_id = t["entity_id"] if t else e["entity_id"]
        country = t["country"] if t else e["country"]
        past = e["event_date"] <= TODAY
        status = e["status"]
        ev_rows.append({"id": e["id"], "group_id": e["group"]["id"], "entity_id": entity_id, "team_id": t["id"] if t else None,
                        "brief_id": None, "country": country, "venue_country": country, "event_date": e["event_date"],
                        "participants": e["participants"], "days": e["days"], "type": e["type"], "volume": e["volume"],
                        "supplier_rate": 0.10, "client_rate": 0.05, "status": status,
                        "changes_count": 1 if rng.random() < 0.12 else 0,
                        "csat": round(rng.uniform(3.6, 5.0), 1) if past and status == "livré" else None})

    # Mise à jour des équipes, entités et contacts à partir des événements livrés.
    ent_by_id = {x["id"]: x for x in entities}
    team_events = {}
    for r in ev_rows:
        if r["status"] != "livré":
            continue
        ent = ent_by_id[r["entity_id"]]
        ent["status"] = "active"
        ent["opened_at"] = min(filter(None, [ent["opened_at"], r["event_date"]]))
        if r["team_id"]:
            team_events.setdefault(r["team_id"], []).append(r["event_date"])
    months = {"trimestriel": 3, "semestriel": 6, "annuel": 12}
    for t in teams:
        ds = sorted(team_events.get(t["id"], []))
        if not ds:
            t["status"] = "à ouvrir"
            continue
        t["last_event_date"] = ds[-1]
        recent = [d for d in ds if d > TODAY - timedelta(days=365)]
        next_expected = ds[-1] + timedelta(days=30 * months[t["expected_frequency"]])
        if ds[-1] < TODAY - timedelta(days=365):
            t["status"] = "inactive"
        elif next_expected < TODAY:
            t["status"] = "à relancer"
        elif len(recent) >= 2:
            t["status"] = "récurrente"
        else:
            t["status"] = "active"
    for g in groups:
        if g["churn_after"]:
            g["status"] = "perdu"
        if g["first_signed_at"] is None and g["status"] != "prospect":
            g["first_signed_at"] = date(g["start_year"], 1, 15)

    # ---------- contrats-cadres ----------
    vol12 = {}
    for r in ev_rows:
        if r["status"] == "livré" and r["event_date"] > TODAY - timedelta(days=365):
            vol12[r["group_id"]] = vol12.get(r["group_id"], 0) + r["volume"]
    # Les plus gros comptes signent un contrat-cadre ; leur budget confié dépasse ce qu'ils réservent déjà (capture à développer).
    big = [g for g in groups if g["segment"] in ("CAC 40", "grand compte") and g["status"] != "perdu" and g["start_year"] <= 2026]
    big.sort(key=lambda g: -vol12.get(g["id"], 0))
    contracted = big[: max(1, round(len(big) * 0.3))]
    weights = [max(vol12.get(g["id"], 0), 1) * rng.uniform(1.5, 6.0) for g in contracted]
    contracts = []
    for i, (g, wgt) in enumerate(zip(contracted, weights), 1):
        g["status"] = "sous contrat"
        start = max(g["first_signed_at"], rand_date(rng, date(2024, 1, 1), date(2026, 11, 15)))
        if rng.random() < 0.15:
            start = rand_date(rng, date(2026, 8, 1), date(2026, 11, 30))  # contrats récents : onboarding à suivre
        end = date(start.year + 3, start.month, min(start.day, 28))
        renewal = "à renégocier" if end <= TODAY + timedelta(days=183) else "en cours"
        contracts.append({"id": i, "group_id": g["id"], "start_date": start, "end_date": end, "exclusive": rng.random() < 0.8,
                          "annual_budget": round(CONTRACT_BUDGETS_TOTAL * k * wgt / sum(weights), 2),
                          "countries": sorted({ent_by_id[t["entity_id"]]["country"] for t in g["teams"]}),
                          "renewal_status": renewal, "owner_id": g["kam_id"],
                          "renewal_contacted_at": (end - timedelta(days=rng2.randint(20, 150)))
                          if end <= TODAY + timedelta(days=183) and rng2.random() < 0.5 else None})

    # ---------- leads 2026 (environ 200 par mois) ----------
    leads, lid = [], 0
    conv_targets = list(new_2026)
    rng.shuffle(conv_targets)
    day = date(2026, 1, 1)
    while day < TODAY:
        for _ in range(max(0, round(rng.gauss(200 / 30.4, 2) * k))):
            lid += 1
            country = rng.choices(list(COUNTRY_CLIENTS), list(COUNTRY_CLIENTS.values()))[0]
            region = region_of(country)
            received = datetime(day.year, day.month, day.day, rng.randint(7, 21), rng.randint(0, 59))
            seniority = rng.choices(["dirigeant", "head of", "manager", "stagiaire", "autre"], [0.12, 0.25, 0.38, 0.1, 0.15])[0]
            in_persona = seniority in ("dirigeant", "head of", "manager") and rng.random() < 0.85
            owner = None if rng.random() < 0.08 else rng.choice(sdr[region])
            u = rng.random()
            if owner is None:
                u = max(u, 0.75)  # sans propriétaire, la réponse arrive tard ou jamais
            if u < 0.40:
                delay = timedelta(minutes=rng.randint(2, 59))
            elif u < 0.70:
                delay = timedelta(hours=rng.uniform(1, 47.9))
            elif u < 0.90:
                delay = timedelta(hours=rng.uniform(48, 240))
            else:
                delay = None
            first = received + delay if delay else None
            if first and first.date() > TODAY:
                first = None
            late = first is None or (first - received) > timedelta(hours=48)
            p_conv = (0.05 if late else 0.15) * (1.3 if in_persona else 0.4)
            status = "nouveau" if first is None else rng.choice(["contacté", "qualifié", "disqualifié"])
            conv_group = None
            if first and rng.random() < p_conv and conv_targets:
                status = "converti"
                conv_group = conv_targets.pop()["id"]
            score = max(0, min(100, int(rng.gauss(70 if in_persona else 35, 15))))
            leads.append({"id": lid, "received_at": received, "channel": rng.choices(["demande de démo", "brief", "formulaire", "salon"], [0.55, 0.3, 0.1, 0.05])[0],
                          "source": rng.choice(["SEO", "campagne", "recommandation", "LinkedIn", "direct"]),
                          "company_name": company_name(rng, country, used), "group_id": None, "contact_name": person(rng),
                          "email": None, "job_title": None, "seniority": seniority, "in_persona": in_persona,
                          "phone_found": rng.random() < 0.7, "enrichment_provider": rng.choice(["Clay", "Clay", "Lusha", "FullEnrich"]),
                          "score": score, "estimated_annual_revenue": float(rng.choice([4250, 5000, 12000, 30000, 150000]) * (1 if score > 50 else 0.5)),
                          "country": country, "routing_region": region, "owner_id": owner,
                          "assigned_at": received + timedelta(minutes=1) if owner else None,
                          "first_response_at": first, "first_response_mode": None if not first else ("appel" if rng.random() < 0.3 else "email"),
                          "called_at": first if first and rng.random() < 0.3 else None, "status": status, "converted_group_id": conv_group})
        day += timedelta(days=1)

    # ---------- coûts d'acquisition (2025-2026) ----------
    acq = {}
    for g in groups:
        if g["first_signed_at"] and g["first_signed_at"].year >= 2025 and g["status"] != "prospect":
            key = (g["hq_country"], date(g["first_signed_at"].year, g["first_signed_at"].month, 1))
            acq[key] = acq.get(key, 0) + 1
    acq_rows = []
    for i, ((c, m), nb) in enumerate(sorted(acq.items()), 1):
        cost = nb * CAC.get(c, DEFAULT_CAC) * rng.uniform(0.85, 1.15)
        acq_rows.append({"id": i, "country": c, "month": m, "sales_cost": round(cost * 0.65, 2),
                         "marketing_cost": round(cost * 0.35, 2), "new_clients": nb})

    # ---------- prestataires, lignes de réservation, litiges ----------
    suppliers, sid = [], 0
    for c in COUNTRY_CLIENTS:
        for _ in range(max(5, round(60 * k * (3 if c == "FR" else 1)))):
            sid += 1
            suppliers.append({"id": sid, "name": company_name(rng, c, used).replace(SUFFIX[c], "").strip() + " " + rng.choice(["Hôtel", "Domaine", "Traiteur", "Activités", "Cars"]),
                              "type": rng.choice(["hébergement", "salle", "restauration", "activité", "transport"]),
                              "country": c, "city": None, "status": "actif", "negotiated_rate": 0.10,
                              "quality_score": round(rng.uniform(3.5, 5.0), 1)})
    sup_by_country = {}
    for s in suppliers:
        sup_by_country.setdefault(s["country"], []).append(s)
    lines, disputes, lnid, did = [], [], 0, 0
    for r in ev_rows:
        if r["status"] != "livré":
            continue
        parts = rng.randint(2, 4)
        cuts = sorted(rng.random() for _ in range(parts - 1))
        shares = [b - a for a, b in zip([0] + cuts, cuts + [1])]
        for sh in shares:
            lnid += 1
            s = rng.choice(sup_by_country[r["country"]])
            due = r["event_date"] + timedelta(days=30)
            late_days = rng.choice([0] * 7 + [5, 15, 40])
            paid = due + timedelta(days=late_days) if due + timedelta(days=late_days) <= TODAY else None
            lines.append({"id": lnid, "event_id": r["id"], "supplier_id": s["id"], "type": s["type"],
                          "amount": round(r["volume"] * sh, 2), "commission_rate": 0.10, "due_at": due, "paid_at": paid})
        if rng.random() < 0.03:
            did += 1
            opened = r["event_date"] + timedelta(days=rng.randint(1, 20))
            disputes.append({"id": did, "event_id": r["id"], "origin": rng.choice(["client", "prestataire"]),
                             "reason": rng.choice(["changement de dates", "facture contestée", "prestation non conforme", "paiement en retard"]),
                             "amount": round(r["volume"] * rng.uniform(0.02, 0.2), 2), "opened_at": min(opened, TODAY),
                             "resolved_at": opened + timedelta(days=rng.randint(5, 60)) if rng.random() < 0.7 and opened + timedelta(days=60) < TODAY else None})

    # ---------- opportunités ----------
    opps, oid = [], 0
    for g in contracted:
        for t in g["teams"]:
            if t["status"] == "à ouvrir" and rng.random() < 0.5:
                oid += 1
                opps.append({"id": oid, "group_id": g["id"], "lead_id": None, "type": "expansion équipe", "country": t["country"],
                             "entity_id": t["entity_id"], "team_id": t["id"], "annual_amount": round(t["headcount"] * 1.7 * COST_PER_PERSON_DAY * 2 * TAKE * k, 2) if k < 1 else round(t["headcount"] * 1.7 * COST_PER_PERSON_DAY * 2 * TAKE, 2),
                             "stage": rng.choice(["équipe identifiée", "chef d'équipe contacté", "premier brief"]),
                             "expected_close_date": rand_date(rng, TODAY, date(2027, 6, 30)), "closed_at": None, "outcome": None,
                             "loss_reason": None, "competitor": None, "owner_id": g["kam_id"]})
    for c in contracts:
        if c["renewal_status"] == "à renégocier":
            oid += 1
            opps.append({"id": oid, "group_id": c["group_id"], "lead_id": None, "type": "renouvellement", "country": None,
                         "entity_id": None, "team_id": None, "annual_amount": round(c["annual_budget"] * TAKE, 2), "stage": "bilan à envoyer",
                         "expected_close_date": c["end_date"], "closed_at": None, "outcome": None, "loss_reason": None,
                         "competitor": None, "owner_id": c["owner_id"]})
    for g in rng.sample([g for g in groups if g["status"] == "prospect"], min(round(60 * k) or 1, len([g for g in groups if g["status"] == "prospect"]))):
        oid += 1
        won = rng.random()
        opps.append({"id": oid, "group_id": g["id"], "lead_id": None, "type": "appel d'offres", "country": g["hq_country"],
                     "entity_id": None, "team_id": None, "annual_amount": round(rng.uniform(150_000, 1_500_000) * k, 2) if k < 1 else round(rng.uniform(150_000, 1_500_000), 2),
                     "stage": rng.choice(["appel d'offres reçu", "réponse envoyée", "short-list"]) if won < 0.6 else "clos",
                     "expected_close_date": rand_date(rng, TODAY, date(2027, 6, 30)),
                     "closed_at": rand_date(rng, date(2026, 1, 1), TODAY) if won >= 0.6 else None,
                     "outcome": None if won < 0.6 else ("perdue" if won > 0.95 else "gagnée"),
                     "loss_reason": "prix" if won > 0.95 else None, "competitor": "agence MICE" if won > 0.95 else None,
                     "owner_id": rng.choice(kam[region_of(g["hq_country"])])})

    # ---------- dépenses hors contrat (estimations pour quelques comptes) ----------
    off, ofid = [], 0
    for c in contracts[: max(1, len(contracts) // 3)]:
        ofid += 1
        off.append({"id": ofid, "group_id": c["group_id"], "entity_id": None, "period_start": TODAY - timedelta(days=365),
                    "period_end": TODAY, "amount": round(vol12.get(c["group_id"], 0) * rng.uniform(0.05, 0.15) / 0.9, 2),
                    "category": "séminaires réservés en direct", "source": "estimation du key account manager"})

    # ---------- champs du pari et du pipeline (8 décembre) ----------
    cac40 = sorted([g for g in groups if g["segment"] == "CAC 40" and g["hq_country"] == "FR"], key=lambda g: -vol12.get(g["id"], 0))
    cac40_ids = {g["id"] for g in cac40[:40]}  # l'indice compte 40 valeurs : pas plus de 40 groupes marqués
    for g in groups:
        if g["id"] in cac40_ids:
            g["index_membership"] = "CAC 40"
        elif g["segment"] in ("CAC 40", "grand compte") and g["hq_country"] == "US":
            g["index_membership"] = "S&P 500"
        else:
            g["index_membership"] = "aucun"
        g["is_target"] = g["index_membership"] != "aucun" and g["status"] != "sous contrat"
    for c in contracts:
        if c["renewal_contacted_at"] and c["renewal_contacted_at"] > TODAY:
            c["renewal_contacted_at"] = None
    for o in opps:
        if o["outcome"]:
            o["probability"] = 1.0 if o["outcome"] == "gagnée" else 0.0
            o["last_activity_at"] = datetime(o["closed_at"].year, o["closed_at"].month, o["closed_at"].day, 10, 0)
        else:
            o["probability"] = STAGE_PROBABILITY.get(o["stage"], 0.2)
            last = TODAY - timedelta(days=int(rng2.expovariate(1 / 25)))
            o["last_activity_at"] = datetime(last.year, last.month, last.day, rng2.randint(8, 19), 0)
        if not o["outcome"] and rng2.random() < 0.25:
            o["expected_close_date"] = rand_date(rng2, TODAY, date(2026, 12, 31))  # quelques signatures attendues avant le 31 décembre

    # ---------- réclamations clients (brief 8, agent ops) ----------
    ems = []
    for r in ["France", "Royaume-Uni", "Allemagne", "Europe", "Amérique du Nord"]:
        for _ in range(2):
            mid += 1
            nm = person(rng2)
            ems.append({"id": mid, "full_name": nm, "role": "event manager", "region": r,
                        "slack_handle": "@" + nm.split()[0].lower() + str(mid), "active": True})
    em_by_region = {}
    for m in ems:
        em_by_region.setdefault(m["region"], []).append(m["id"])
    contacts_by_entity = {}
    for c in contacts:
        contacts_by_entity.setdefault(c["entity_id"], []).append(c["id"])
    tickets, tkid = [], 0
    recent = [r for r in ev_rows if r["status"] in ("livré", "confirmé") and date(2026, 6, 1) <= r["event_date"] <= TODAY]
    for r in rng2.sample(recent, min(len(recent), round(len(recent) * 0.06))):
        tkid += 1
        cat = rng2.choices(["urgence sur place", "facture", "changement", "question", "hors sujet"], [0.2, 0.3, 0.25, 0.2, 0.05])[0]
        sev = "urgent" if cat == "urgence sur place" else ("important" if cat in ("facture", "changement") else "normal")
        night = rng2.random() < 0.3
        hour = rng2.choice([0, 1, 2, 3, 4, 5, 22, 23]) if night else rng2.randint(8, 20)
        received = datetime(r["event_date"].year, r["event_date"].month, r["event_date"].day, hour, rng2.randint(0, 59))
        # aujourd'hui, sans agent : la nuit, la réponse attend le matin
        wait = timedelta(hours=(8 - hour) % 24 + rng2.uniform(0, 2)) if night else timedelta(minutes=rng2.randint(10, 300))
        first = received + wait
        esc = sev == "urgent" and rng2.random() < 0.6
        reg = region_of(r["country"])
        tickets.append({"id": tkid, "group_id": r["group_id"], "event_id": r["id"],
                        "contact_id": rng2.choice(contacts_by_entity[r["entity_id"]]) if contacts_by_entity.get(r["entity_id"]) else None,
                        "received_at": received, "channel": rng2.choice(["email", "formulaire", "chat", "téléphone"]),
                        "category": cat, "severity": sev, "summary": f"Réclamation de catégorie « {cat} » (exemple)",
                        "first_response_at": first if first.date() <= TODAY else None,
                        "escalated_to": rng2.choice(em_by_region[reg]) if esc else None,
                        "escalated_at": first if esc else None,
                        "resolved_at": first + timedelta(hours=rng2.uniform(1, 72)) if rng2.random() < 0.85 else None,
                        "is_repeat": rng2.random() < 0.08})

    # ---------- écriture ----------
    for g in groups:
        g.pop("teams", None)
    w.insert("groups", ["id", "name", "sector", "hq_country", "segment", "status", "first_signed_at", "acquisition_source", "kam_id",
                        "index_membership", "is_target"], groups)
    w.insert("entities", ["id", "group_id", "country", "name", "opened_at", "status"], entities)
    w.insert("teams", ["id", "entity_id", "department", "headcount", "expected_frequency", "last_event_date", "status", "owner_id"], teams)
    w.insert("contacts", ["id", "entity_id", "team_id", "full_name", "email", "phone", "role", "seniority", "is_decision_maker",
                          "first_event_date", "last_event_date"], contacts)
    w.insert("framework_contracts", ["id", "group_id", "start_date", "end_date", "exclusive", "annual_budget", "countries", "renewal_status",
                                     "renewal_contacted_at", "owner_id"], contracts)
    w.insert("leads", ["id", "received_at", "channel", "source", "company_name", "group_id", "contact_name", "email", "job_title", "seniority",
                       "in_persona", "phone_found", "enrichment_provider", "score", "estimated_annual_revenue", "country", "routing_region",
                       "owner_id", "assigned_at", "first_response_at", "first_response_mode", "called_at", "status", "converted_group_id"], leads)
    w.insert("opportunities", ["id", "group_id", "lead_id", "type", "country", "entity_id", "team_id", "annual_amount", "stage", "probability",
                               "expected_close_date", "last_activity_at", "closed_at", "outcome", "loss_reason", "competitor", "owner_id"], opps)
    w.insert("events", ["id", "group_id", "entity_id", "team_id", "brief_id", "country", "venue_country", "event_date", "participants", "days",
                        "type", "volume", "supplier_rate", "client_rate", "status", "changes_count", "csat"], ev_rows)
    w.insert("suppliers", ["id", "name", "type", "country", "city", "status", "negotiated_rate", "quality_score"], suppliers)
    w.insert("booking_lines", ["id", "event_id", "supplier_id", "type", "amount", "commission_rate", "due_at", "paid_at"], lines)
    w.insert("disputes", ["id", "event_id", "origin", "reason", "amount", "opened_at", "resolved_at"], disputes)
    w.insert("team_members", ["id", "full_name", "role", "region", "slack_handle", "active"], ems)
    w.insert("support_tickets", ["id", "group_id", "event_id", "contact_id", "received_at", "channel", "category", "severity", "summary",
                                 "first_response_at", "escalated_to", "escalated_at", "resolved_at", "is_repeat"], tickets)
    w.insert("acquisition_costs", ["id", "country", "month", "sales_cost", "marketing_cost", "new_clients"], acq_rows)
    w.insert("off_platform_spend", ["id", "group_id", "entity_id", "period_start", "period_end", "amount", "category", "source"], off)

    # Recaler les séquences après des identifiants explicites.
    for t in ["team_members", "groups", "entities", "teams", "contacts", "framework_contracts", "leads", "opportunities",
              "events", "suppliers", "booking_lines", "disputes", "acquisition_costs", "off_platform_spend", "support_tickets"]:
        out.write(f"select setval(pg_get_serial_sequence('{t}', 'id'), coalesce((select max(id) from {t}), 1));\n")
    out.write("commit;\n")
    print(f"-- {len(groups)} groupes, {len(teams)} équipes, {len(ev_rows)} événements, {len(leads)} leads, {len(contracts)} contrats-cadres",
          file=sys.stderr)


if __name__ == "__main__":
    main()
