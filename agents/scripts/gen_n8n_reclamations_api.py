#!/usr/bin/env python3
"""Variante « API Supabase » du workflow de l'agent 3 : chaque nœud Postgres devient un appel HTTP aux fonctions
de supabase/scripts/12-reclamations-api-n8n.sql, avec la clé secrète Supabase (en-tête apikey) au lieu du mot de passe de la base.

  python3 agents/scripts/gen_n8n_reclamations_api.py                       # écrit assets/n8n-reclamations-24-7-api.json
  python3 agents/scripts/gen_n8n_reclamations_api.py --demo EMAIL CRM_URL SORTIE   # version démo : adresses remplies, SMS désactivé
"""
import json
import os
import sys

ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
ASSETS = os.path.join(ROOT, ".claude", "skills", "naboo", "assets")
G = "$('Oui humain ?').first().json"
T = "$('Enregistrer la réclamation').first().json.ticket_id"
SUPABASE = "https://TON_PROJET.supabase.co"
CRED = {"httpHeaderAuth": {"id": "A_CONFIGURER", "name": "Supabase (en-tête apikey = clé secrète)"}}

# nœud Postgres -> (fonction, corps JSON en expression n8n)
APPELS = {
    "Contexte client": ("n8n_contexte_client", "{ p_email: $json.from_email }"),
    "Enregistrer la réclamation": ("n8n_enregistrer_reclamation", (
        f"{{ p_received_at: {G}.received_at, p_channel: {G}.channel, p_from_email: {G}.from_email, p_from_name: {G}.from_name, "
        f"p_message: {G}.message, p_language: {G}.langue, p_company_id: {G}.company_id, p_contact_id: {G}.contact_id, "
        f"p_event_id: {G}.event_id, p_category: {G}.categorie, p_summary: {G}.resume, p_reply_text: {G}.reponse_client, "
        f"p_repondu: !$json.error, p_money_requested: {G}.argent_demande }}")),
    "Noter l'escalade": ("n8n_noter_escalade", f"{{ p_ticket_id: {T}, p_astreinte: {G}.astreinte_nom, p_canaux: 'CANAUX' }}"),
    "Noter le KAM prévenu": ("n8n_noter_kam", f"{{ p_ticket_id: {T} }}"),
    "Proposer l'action (à valider)": ("n8n_proposer_action",
                                      f"{{ p_ticket_id: {T}, p_type: {G}.action_type, p_detail: {G}.action_detail, p_montant: {G}.action_montant }}"),
    "Urgences pas encore escaladées": ("n8n_urgences_non_escaladees", "{}"),
    "Noter l'escalade (filet)": ("n8n_noter_escalade", (
        "{ p_ticket_id: $('Urgences pas encore escaladées').item.json.ticket_id, "
        "p_astreinte: $('Urgences pas encore escaladées').item.json.astreinte_nom, p_canaux: 'CANAUX (filet)' }")),
    "Réclamations sans réponse": ("n8n_sans_reponse", "{}"),
    "Noter la première réponse (filet)": ("n8n_noter_premiere_reponse", "{ p_ticket_id: $('Réclamations sans réponse').item.json.ticket_id }"),
    "Résolues sans note demandée": ("n8n_a_noter", "{}"),
    "Noter la demande de note": ("n8n_noter_demande_note", "{ p_ticket_id: $('Résolues sans note demandée').item.json.ticket_id }"),
    "Enregistrer la note": ("n8n_enregistrer_note",
                            "{ p_ticket_id: Number($json.query.ticket), p_token: $json.query.token, p_note: Number($json.query.note) }"),
}


def convertir(wf, canaux="slack, sms"):
    for n in wf["nodes"]:
        if n["type"] != "n8n-nodes-base.postgres":
            continue
        fn, corps = APPELS[n["name"]]
        n["type"] = "n8n-nodes-base.httpRequest"
        n["typeVersion"] = 4.2
        n["credentials"] = CRED
        n["parameters"] = {
            "method": "POST", "url": f"{SUPABASE}/rest/v1/rpc/{fn}",
            "authentication": "genericCredentialType", "genericAuthType": "httpHeaderAuth",
            "sendBody": True, "specifyBody": "json", "jsonBody": "={{ JSON.stringify(" + corps.replace("CANAUX", canaux) + ") }}",
            "options": {}}
    wf["name"] += " (API Supabase)"
    return wf


def main():
    wf = json.load(open(os.path.join(ASSETS, "n8n-reclamations-24-7.json"), encoding="utf-8"))
    if len(sys.argv) == 5 and sys.argv[1] == "--demo":
        email, crm, sortie = sys.argv[2], sys.argv[3].rstrip("/"), sys.argv[4]
        s = json.dumps(wf, ensure_ascii=False)
        s = s.replace("support@naboo.example", email).replace("{{ $env.NABOO_CRM_URL }}", crm)
        s = s.replace("' + $env.NABOO_N8N_URL + '", "TON_ADRESSE_N8N").replace("$env.NABOO_N8N_URL + '", "'TON_ADRESSE_N8N")
        wf = json.loads(s)
        for n in wf["nodes"]:
            if n["type"] == "n8n-nodes-base.twilio":
                n["disabled"] = True
        wf = convertir(wf, canaux="slack")
        wf["name"] = wf["name"].replace("(brief 8, agent 3)", "(démo)")
    else:
        sortie = os.path.join(ASSETS, "n8n-reclamations-24-7-api.json")
        wf = convertir(wf)
    for n in wf["nodes"]:
        if n["name"] == "Note":
            n["parameters"]["content"] += ("\n\nVariante API Supabase : les nœuds base de données appellent les fonctions de "
                                           "supabase/scripts/12-reclamations-api-n8n.sql. Remplacer TON_PROJET par l'identifiant du projet Supabase ; "
                                           "credential Header Auth : nom apikey, valeur = clé secrète (sb_secret_... ou service_role).")
    open(sortie, "w", encoding="utf-8").write(json.dumps(wf, ensure_ascii=False, indent=1) + "\n")
    print(sortie)


if __name__ == "__main__":
    main()
