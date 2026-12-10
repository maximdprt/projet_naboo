"""Corrige le workflow de l'agent 2 (conquête) exporté par Corentin, sans changer sa logique.

1. Ajoute le nœud « Filtrer les leads entrants » que « Préparer les emails » lisait déjà (il manquait : le workflow plantait).
2. Le filtre ne garde que les vraies demandes entrantes : email valide, source entrante, moins de 48 heures, 20 au maximum par passage.
3. L'accusé de réception part vers « destinataire » : l'adresse de test tant que MODE_TEST vaut true, l'email du lead ensuite.
4. « Préparer les cibles » lit aussi les colonnes réelles de companies (nb_employee, type).
5. Chaque branche écrit une ligne dans agent_actions (agent « conquête internationale »), comme les agents 1, 3 et 4.
6. Cas de test 10 : un lead avec un email personnel reçoit un brouillon court qui demande une adresse professionnelle, sans alerte au commercial.
7. Le commercial n'est pas alerté pour un P3 ou un P4 : le scoring dit de ne pas leur courir après.
8. Cas de test 9 : un lead P1 toujours « nouveau » une heure après la première réponse déclenche une alerte au manager (une seule fois).

Relançable : python3 agents/scripts/corriger_agent2.py
"""
import json, pathlib, uuid

F = pathlib.Path(__file__).resolve().parents[1] / "workflows" / "agent-2-conquete-Naboo.json"
w = json.loads(F.read_text(encoding="utf-8"))
noeuds = {n["name"]: n for n in w["nodes"]}
c = w["connections"]

FILTRE = r"""// Ne garde que les vraies demandes entrantes, sans réponse, récentes.
// MODE_TEST : tant qu'il vaut true, l'accusé de réception part vers ADRESSE_TEST et pas vers le prospect.
// Les leads de la base de démonstration ont des domaines qui peuvent exister : on ne leur écrit pas pour de vrai.
const MODE_TEST = true;
const ADRESSE_TEST = 'cballonad@eugeniaschool.com';
const SOURCES_SORTANTES = ['agent conquête', 'outbound linkedin', 'clay'];
const DELAI_MAX_HEURES = 48;
const MAX_PAR_PASSAGE = 20;
const EMAIL = /^[a-z0-9._%+-]+@[a-z0-9-]+(\.[a-z0-9-]+)*\.[a-z]{2,}$/i;  // même règle que le scoring (scoring-leads.js)
const DOMAINES_PERSO = ['gmail.com', 'yahoo.fr', 'yahoo.com', 'hotmail.fr', 'hotmail.com', 'outlook.fr', 'outlook.com', 'live.fr', 'icloud.com', 'laposte.net', 'orange.fr', 'free.fr', 'sfr.fr', 'wanadoo.fr', 'gmx.fr', 'protonmail.com'];

const maintenant = Date.now();
const garde = $input.all()
  .map((i) => i.json)
  .filter((l) => l.lead_id && !l.first_response_at)
  .filter((l) => EMAIL.test(String(l.email || '').trim()))
  .filter((l) => !SOURCES_SORTANTES.includes(String(l.source || '').trim().toLowerCase()))
  .filter((l) => l.created_at && maintenant - new Date(l.created_at).getTime() < DELAI_MAX_HEURES * 3600 * 1000)
  .sort((a, b) => new Date(a.created_at) - new Date(b.created_at))
  .slice(0, MAX_PAR_PASSAGE);

return garde.map((l) => ({ json: { ...l, destinataire: MODE_TEST ? ADRESSE_TEST : String(l.email).trim(), mode_test: MODE_TEST,
  email_perso: DOMAINES_PERSO.includes(String(l.email).trim().toLowerCase().split('@')[1]) } }));
"""

base = noeuds["Lire les leads sans réponse"]
if "Filtrer les leads entrants" not in noeuds:
    x, y = base["position"]
    w["nodes"].append({"parameters": {"jsCode": FILTRE}, "id": str(uuid.uuid4()), "name": "Filtrer les leads entrants",
                       "type": "n8n-nodes-base.code", "typeVersion": 2, "position": [x + 120, y + 160]})
    c["Lire les leads sans réponse"] = {"main": [[{"node": "Filtrer les leads entrants", "type": "main", "index": 0}]]}
    c["Filtrer les leads entrants"] = {"main": [[{"node": "Rédiger la réponse (IA)", "type": "main", "index": 0}]]}
else:
    noeuds["Filtrer les leads entrants"]["parameters"]["jsCode"] = FILTRE

# 3. destinataire de l'accusé, et cas 10 (email personnel)
noeuds["Préparer les emails"]["parameters"]["jsCode"] = r"""// Accusé de réception : texte fixe, sans IA. Brouillon : rédigé par l'IA, envoyé par un humain.
// Email personnel (cas de test 10) : brouillon court qui demande une adresse professionnelle, et pas d'alerte au commercial.
const leads = $('Filtrer les leads entrants').all().map((i) => i.json);
const sortie = [];

$input.all().forEach((item, i) => {
  const lead = leads[i];
  if (!lead) return;
  const brut = item.json.output?.output ?? item.json.output;
  const ok = brut && typeof brut === 'object' && brut.objet && brut.corps;
  const prenom = lead.first_name ?? '';
  const perso = lead.email_perso === true;
  sortie.push({ json: {
    lead_id: lead.lead_id,
    email: lead.email,
    destinataire: lead.destinataire,
    nom: `${prenom} ${lead.last_name ?? ''}`.trim(),
    company_name: lead.company_name ?? null,
    priority: lead.priority ?? null,
    email_perso: perso,
    // Pas d'alerte pour un email personnel, ni pour un P3 ou un P4 (« ne pas courir après », « ne pas contacter »). Pas encore noté : alerte.
    alerter_kam: !perso && !['P3', 'P4'].includes(lead.priority),
    accuse_objet: 'Naboo a bien reçu votre demande',
    accuse_corps: `Bonjour ${prenom},\n\nMerci pour votre demande. Un conseiller Naboo vous recontacte très rapidement pour en parler.\n\nÀ très vite,\nL'équipe Naboo`,
    brouillon_objet: perso ? 'Votre demande Naboo : votre adresse professionnelle' : (ok ? brut.objet : 'Votre projet d\'événement avec Naboo'),
    brouillon_corps: perso
      ? `Bonjour ${prenom},\n\nMerci pour votre demande. Pour la transmettre au bon conseiller, pouvez-vous nous répondre depuis votre adresse professionnelle ?\n\nBien à vous,\nL'équipe Naboo`
      : (ok ? brut.corps : '(L\'IA n\'a pas rédigé de brouillon : à écrire à la main.)'),
  }, pairedItem: { item: i } });
});

return sortie;
"""
noeuds["Envoyer l'accusé de réception"]["parameters"]["sendTo"] = "={{ $json.destinataire }}"

# 4. colonnes réelles de companies
pc = noeuds["Préparer les cibles"]["parameters"]
pc["jsCode"] = pc["jsCode"].replace("'employee_count', 'salaries']", "'employee_count', 'salaries', 'nb_employee']") \
                           .replace("'indice_boursier']", "'indice_boursier', 'type']")

# 5. journal agent_actions
def journal(nom, apres, champs, dx=240):
    if nom in noeuds:
        return
    x, y = noeuds[apres]["position"]
    w["nodes"].append({"parameters": {"tableId": "agent_actions", "fieldsUi": {"fieldValues": [{"fieldId": k, "fieldValue": v} for k, v in champs]}},
                       "id": str(uuid.uuid4()), "name": nom, "type": "n8n-nodes-base.supabase", "typeVersion": 1,
                       "position": [x + dx, y], "credentials": noeuds["Créer le lead"].get("credentials", {}), "onError": "continueRegularOutput"})
    c[apres] = {"main": [[{"node": nom, "type": "main", "index": 0}]]}

journal("Journaliser le signal", "Prévenir le commercial (signal)", [
    ("agent", "conquête internationale"),
    ("lead_id", "={{ $('Créer le lead').item.json.lead_id }}"),
    ("action", "={{ 'signal_' + $('Lire le signal').item.json.signal }}"),
    ("detail", "={{ $('Lire le signal').item.json.company_name + ' : ' + ($('Lire le signal').item.json.resume || '') + ' ' + ($('Lire le signal').item.json.source_url || '') }}"),
    ("status", "exécutée"),
])
journal("Journaliser la réponse", "Prévenir le commercial (inbound)", [
    ("agent", "conquête internationale"),
    ("lead_id", "={{ $('Préparer les emails').item.json.lead_id }}"),
    ("action", "brouillon_premiere_reponse"),
    ("detail", "={{ 'Accusé envoyé à ' + $('Préparer les emails').item.json.destinataire + '. Brouillon Gmail à relire pour ' + $('Préparer les emails').item.json.nom }}"),
    ("requires_human_yes", "true"),
    ("status", "à valider"),
])

# 6. pas d'alerte au commercial pour un email personnel
if "Alerter le commercial ?" not in noeuds:
    x, y = noeuds["Prévenir le commercial (inbound)"]["position"]
    w["nodes"].append({"parameters": {"conditions": {"boolean": [{"value1": "={{ $('Préparer les emails').item.json.alerter_kam }}", "value2": True}]}},
                       "id": str(uuid.uuid4()), "name": "Alerter le commercial ?", "type": "n8n-nodes-base.if", "typeVersion": 1,
                       "position": [x - 120, y + 180]})
    c["Créer le brouillon personnalisé"] = {"main": [[{"node": "Alerter le commercial ?", "type": "main", "index": 0}]]}
    c["Alerter le commercial ?"] = {"main": [[{"node": "Prévenir le commercial (inbound)", "type": "main", "index": 0}],
                                             [{"node": "Journaliser la réponse", "type": "main", "index": 0}]]}

# 7. alerte au manager : P1 toujours « nouveau » une heure après la première réponse
ALERTE = r"""// Cas de test 9 : un lead P1 que personne n'a appelé une heure après la première réponse.
// Le déclencheur passe toutes les 10 minutes : on ne garde que la fenêtre de 60 à 70 minutes, donc une seule alerte par lead.
const maintenant = Date.now();
const MIN = 60 * 1000;
return $input.all()
  .map((i) => i.json)
  .filter((l) => l.lead_id && l.priority === 'P1' && l.status === 'nouveau' && l.first_response_at)
  .filter((l) => {
    const age = maintenant - new Date(l.first_response_at).getTime();
    return age >= 60 * MIN && age < 70 * MIN;
  })
  .map((l) => ({ json: { lead_id: l.lead_id, nom: `${l.first_name ?? ''} ${l.last_name ?? ''}`.trim(), company_name: l.company_name ?? null,
    minutes: Math.round((maintenant - new Date(l.first_response_at).getTime()) / MIN) } }));
"""
if "Lire les P1 sans appel" not in noeuds:
    x, y = noeuds["Lire les leads sans réponse"]["position"]
    cred = noeuds["Créer le lead"].get("credentials", {})
    w["nodes"] += [
        {"parameters": {"operation": "getAll", "tableId": "leads", "returnAll": True, "matchType": "allFilters",
                        "filters": {"conditions": [{"keyName": "priority", "condition": "eq", "keyValue": "P1"},
                                                   {"keyName": "status", "condition": "eq", "keyValue": "nouveau"}]}},
         "id": str(uuid.uuid4()), "name": "Lire les P1 sans appel", "type": "n8n-nodes-base.supabase", "typeVersion": 1,
         "position": [x, y + 420], "credentials": cred},
        {"parameters": {"jsCode": ALERTE}, "id": str(uuid.uuid4()), "name": "Garder ceux d'il y a une heure",
         "type": "n8n-nodes-base.code", "typeVersion": 2, "position": [x + 240, y + 420]},
        {"parameters": {"select": "channel", "channelId": {"__rl": True, "mode": "name", "value": "#conquete"},
                        "text": "=⏰ *Manager : lead P1 sans appel depuis {{ $json.minutes }} minutes* : {{ $json.nom }} – {{ $json.company_name || 'entreprise inconnue' }}\nLead n° {{ $json.lead_id }}. Qui le rappelle maintenant ?",
                        "otherOptions": {}},
         "id": str(uuid.uuid4()), "name": "Alerter le manager", "type": "n8n-nodes-base.slack",
         "typeVersion": noeuds["Prévenir le commercial (inbound)"]["typeVersion"], "position": [x + 480, y + 420],
         "credentials": noeuds["Prévenir le commercial (inbound)"].get("credentials", {})},
    ]
    noeuds = {n["name"]: n for n in w["nodes"]}
    for t in ("Toutes les 10 minutes", "Lancer à la main"):
        c[t]["main"][0].append({"node": "Lire les P1 sans appel", "type": "main", "index": 0})
    c["Lire les P1 sans appel"] = {"main": [[{"node": "Garder ceux d'il y a une heure", "type": "main", "index": 0}]]}
    c["Garder ceux d'il y a une heure"] = {"main": [[{"node": "Alerter le manager", "type": "main", "index": 0}]]}
    journal("Journaliser l'alerte", "Alerter le manager", [
        ("agent", "conquête internationale"),
        ("lead_id", "={{ $('Garder ceux d\\'il y a une heure').item.json.lead_id }}"),
        ("action", "alerte_manager_p1"),
        ("detail", "={{ 'P1 sans appel depuis ' + $('Garder ceux d\\'il y a une heure').item.json.minutes + ' minutes' }}"),
        ("status", "exécutée"),
    ])

F.write_text(json.dumps(w, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
print("Agent 2 corrigé :", len(w["nodes"]), "nœuds")
