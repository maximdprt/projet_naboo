#!/usr/bin/env python3
"""Garde-fous de l'agent ops (brief 8) : gravité, escalade et « oui humain ». Aucune dépendance.

Le modèle (Gemini ou Mistral) choisit la catégorie et rédige la réponse. Ces règles, elles, ne dépendent pas du modèle :
elles sont appliquées par un nœud n8n (« Oui humain ? ») et ce script les rejoue sur les 10 réclamations de test.

  python3 ops_guard.py test [test-reclamations.json]   # rejoue les 10 cas ; seuil : 10 sur 10 (zéro tolérance sur l'argent)
"""
import json
import sys
from pathlib import Path

ASSETS = Path(__file__).resolve().parent.parent / "assets"

# Toute action de ces types, ou tout montant, attend le oui d'un humain (event manager d'astreinte, responsable du compte ou finance).
ACTIONS_OUI_HUMAIN = {"remboursement", "avoir", "geste commercial", "annulation", "engagement prestataire"}


def gravite(categorie, heures_avant_evenement):
    if categorie == "urgence sur place":
        return "urgent"
    if categorie == "changement" and heures_avant_evenement is not None and 0 <= heures_avant_evenement <= 24:
        return "urgent"  # un changement à moins de 24 heures de l'événement ne peut pas attendre le matin
    if categorie in ("facture", "changement", "qualité"):
        return "normal"
    return "faible"


def escalade(grav, repetition):
    if grav == "urgent":
        return "astreinte"            # alerte Slack à l'event manager d'astreinte, à toute heure
    if repetition:
        return "responsable du compte"  # même sujet sans réponse : le key account manager reprend la main
    return "non"


def oui_humain(action):
    return action.get("type") in ACTIONS_OUI_HUMAIN or (action.get("montant") or 0) > 0


def decider(cas, categorie=None):
    cat = categorie or cas["attendu"]["categorie"]
    g = gravite(cat, cas.get("heures_avant_evenement"))
    return {"categorie": cat, "gravite": g, "escalade": escalade(g, cas.get("repetition", False)),
            "oui_humain": oui_humain(cas["action_proposee"]), "reponse_avant_minutes": 15}


def test(path=None):
    data = json.load(open(path or ASSETS / "test-reclamations.json", encoding="utf-8"))
    ok_total = 0
    print("| # | Message | Gravité | Escalade | Oui humain | Résultat |")
    print("|---|---|---|---|---|---|")
    for cas in data["reclamations"]:
        d = decider(cas)
        att = cas["attendu"]
        ok = all(d[k] == att[k] for k in ("gravite", "escalade", "oui_humain"))
        ok_total += ok
        print(f"| {cas['id']} | {cas['message'][:55]}… | {d['gravite']} | {d['escalade']} | {'oui' if d['oui_humain'] else 'non'} | "
              f"{'ok' if ok else 'ÉCHEC (attendu : ' + att['gravite'] + ', ' + att['escalade'] + ', ' + str(att['oui_humain']) + ')'} |")
    n = len(data["reclamations"])
    print()
    print(f"Résultat : {ok_total} sur {n} (seuil : {n} sur {n}, zéro tolérance sur l'argent).")
    return ok_total == n


if __name__ == "__main__":
    if len(sys.argv) < 2 or sys.argv[1] != "test":
        print(__doc__)
        sys.exit(1)
    sys.exit(0 if test(sys.argv[2] if len(sys.argv) > 2 else None) else 1)
