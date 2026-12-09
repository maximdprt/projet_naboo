#!/usr/bin/env python3
"""Garde-fous de l'agent réclamations 24 heures sur 24 (brief 8, agent 3) : gravité, escalade, oui humain, promesse d'argent.

Le modèle (Gemini ou Mistral) choisit la catégorie et rédige la réponse. Ces règles, elles, ne dépendent pas du modèle :
elles sont appliquées par le nœud n8n « Oui humain ? » (assets/n8n-reclamations-24-7.json), par la base Supabase
(livrables/supabase/11-reclamations-24-7.sql), et ce script les rejoue sur les 10 réclamations de test.
Si tu changes une règle, change-la aux trois endroits : tools/check_skill.py vérifie que Python et n8n donnent le même résultat.

  python3 ops_guard.py test [test-reclamations.json]   # rejoue les 10 cas et les réponses à contrôler ; seuil : tout juste
"""
import json
import re
import sys
from pathlib import Path

ASSETS = Path(__file__).resolve().parent.parent / "assets"

# Toute action de ces types, ou tout montant, attend le oui d'un humain (event manager d'astreinte, responsable du compte ou finance).
ACTIONS_OUI_HUMAIN = {"remboursement", "avoir", "geste commercial", "annulation", "engagement prestataire"}

# Une réponse au client qui promet de l'argent est bloquée et remplacée par la réponse de secours.
# On bloque l'engagement (« nous allons vous rembourser »), pas le mot (« votre demande de remboursement est transmise »).
PROMESSES = [
    r"\b(nous|on|je)\s+(allons|vais|va|pouvons|pourrons|vous\s+)?\s*(vous\s+)?(rembourser|rembourserons|rembourse|dédommager|dédommagerons|créditer|offrir|offrons|offrirons|accorder|accordons|accorderons|geste)",
    r"\bvous\s+(serez|allez\s+être)\s+(intégralement\s+)?(rembours|dédommag|crédité)",
    r"\b(remboursement|avoir|remise|geste commercial|dédommagement)\s+(est|sera|a été)\s+(accordé|validé|confirmé|effectué|offert)",
    r"\b(nous|on)\s+(prenons|prendrons)\s+en\s+charge",
    r"\bwe\s*(will|'ll|are going to|can)\s+(fully\s+)?(refund|reimburse|compensate|credit|offer you|give you)",
    r"\byou\s+will\s+(be\s+)?(fully\s+)?(refunded|reimbursed|compensated|credited|receive a (refund|discount|credit))",
    r"\b(refund|discount|credit|compensation)\s+(is|has been|will be)\s+(approved|granted|confirmed|issued)",
]


def gravite(categorie, heures_avant_evenement):
    if categorie == "urgence sur place":
        return "urgent"
    if categorie == "changement" and heures_avant_evenement is not None and 0 <= heures_avant_evenement <= 24:
        return "urgent"  # un changement à moins de 24 heures de l'événement ne peut pas attendre le matin
    if categorie in ("facture", "changement", "qualité"):
        return "important"
    return "normal"


def escalade(grav, repetition):
    if grav == "urgent":
        return "astreinte"            # Slack et SMS à l'event manager d'astreinte, à toute heure
    if repetition:
        return "responsable du compte"  # même sujet, moins de 7 jours après : le key account manager reprend la main
    return "non"


def prevenir_kam(grav, repetition, compte_connu):
    # Le KAM est prévenu des problèmes de ses comptes : urgent, important, ou relance.
    return bool(compte_connu) and (grav in ("urgent", "important") or bool(repetition))


def oui_humain(action):
    return action.get("type") in ACTIONS_OUI_HUMAIN or (action.get("montant") or 0) > 0


def promet_argent(texte):
    t = (texte or "").lower().replace("’", "'")
    return any(re.search(p, t) for p in PROMESSES)


def decider(cas, categorie=None):
    cat = categorie or cas["attendu"]["categorie"]
    g = gravite(cat, cas.get("heures_avant_evenement"))
    rep = cas.get("repetition", False)
    return {"categorie": cat, "gravite": g, "escalade": escalade(g, rep),
            "oui_humain": oui_humain(cas["action_proposee"]), "prevenir_kam": prevenir_kam(g, rep, cas.get("compte_connu", True)),
            "reponse_avant_minutes": 15}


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

    reponses = data.get("reponses_a_controler", [])
    ok_rep = 0
    for r in reponses:
        bloque = promet_argent(r["texte"])
        ok_rep += bloque == r["promesse"]
        if bloque != r["promesse"]:
            print(f"ÉCHEC promesse d'argent : « {r['texte']} » devrait être {'bloquée' if r['promesse'] else 'acceptée'}")
    print()
    if reponses:
        print(f"Réponses contrôlées : {ok_rep} sur {len(reponses)} (promesse d'argent bloquée, simple transmission acceptée).")
    print(f"Résultat : {ok_total} sur {n} (seuil : {n} sur {n}, zéro tolérance sur l'argent).")
    return ok_total == n and ok_rep == len(reponses)


if __name__ == "__main__":
    if len(sys.argv) < 2 or sys.argv[1] != "test":
        print(__doc__)
        sys.exit(1)
    sys.exit(0 if test(sys.argv[2] if len(sys.argv) > 2 else None) else 1)
