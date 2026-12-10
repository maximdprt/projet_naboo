#!/usr/bin/env python3
"""Génère .claude/skills/naboo/assets/n8n-reclamations-24-7.json (agent 3). Les motifs de promesse d'argent viennent de ops_guard.py,
le prompt système de agents/prompts/agent-ops.md.

  python3 agents/scripts/gen_n8n_reclamations.py
"""
import json
import sys

ROOT = __import__("os").path.dirname(__import__("os").path.dirname(__import__("os").path.dirname(__import__("os").path.abspath(__file__))))
sys.path.insert(0, f"{ROOT}/.claude/skills/naboo/scripts")
import ops_guard  # noqa: E402

PG = {"postgres": {"id": "A_CONFIGURER", "name": "CRM Naboo (Supabase, clé service_role)"}}
SLACK = {"slackApi": {"id": "A_CONFIGURER", "name": "Slack Naboo"}}
SMTP = {"smtp": {"id": "A_CONFIGURER", "name": "Email support Naboo"}}
IMAP = {"imap": {"id": "A_CONFIGURER", "name": "Boîte support Naboo"}}
TWILIO = {"twilioApi": {"id": "A_CONFIGURER", "name": "Twilio SMS Naboo"}}
GEMINI = {"httpHeaderAuth": {"id": "A_CONFIGURER", "name": "Gemini (en-tête x-goog-api-key)"}}

SYSTEM_PROMPT = open(f"{ROOT}/agents/prompts/agent-ops.md", encoding="utf-8").read().split("## Prompt système\n\n```text\n")[1].split("```")[0].strip()

nodes, conns = [], {}


def node(name, type_, params, pos, version=1, creds=None, **extra):
    n = {"parameters": params, "name": name, "type": type_, "typeVersion": version, "position": pos}
    if creds:
        n["credentials"] = creds
    n.update(extra)
    nodes.append(n)
    return name


def link(a, b, out=0):
    m = conns.setdefault(a, {"main": []})["main"]
    while len(m) <= out:
        m.append([])
    m[out].append({"node": b, "type": "main", "index": 0})


def pg(name, query, repl, pos, **extra):
    p = {"operation": "executeQuery", "query": query, "options": {}}
    if repl:
        p["options"]["queryReplacement"] = repl
    return node(name, "n8n-nodes-base.postgres", p, pos, 2.5, PG, **extra)


def slack(name, channel, text, pos):
    return node(name, "n8n-nodes-base.slack", {"select": "channel", "channelId": {"__rl": True, "mode": "name", "value": channel},
                                               "text": text, "otherOptions": {}}, pos, 2.2, SLACK)


def iff(name, expr, pos):
    return node(name, "n8n-nodes-base.if", {"conditions": {"boolean": [{"value1": expr, "value2": True}]}}, pos, 1)


G = "$('Oui humain ?').first().json"

# ---------------------------------------------------------------- Note
node("Note", "n8n-nodes-base.stickyNote", {"content": (
    "## Agent 3 : réclamations 24 heures sur 24 (brief 8)\n"
    "Email ou formulaire → contexte client (CRM) → Gemini comprend et rédige → « Oui humain ? » (règles fixes) → réponse au client "
    "→ ticket dans support_tickets → si urgent : Slack + SMS à l'astreinte → KAM prévenu → action d'argent à valider dans le CRM (page Support).\n"
    "Filets de sécurité toutes les 5 minutes : urgence pas escaladée, réclamation sans réponse. Note de satisfaction demandée après résolution.\n\n"
    "À configurer : credentials Postgres (Supabase, clé service_role), Gemini (en-tête x-goog-api-key), Slack, Twilio, IMAP et SMTP ; "
    "variables NABOO_SMS_FROM, NABOO_CRM_URL, NABOO_N8N_URL ; canaux Slack #astreinte et #kam. Aucune clé dans ce fichier.\n"
    "Modèle non testé dans n8n : importe-le, puis rejoue les 10 réclamations de test (tests/agents/agent-ops.md)."),
    "height": 300, "width": 620}, [-420, -420])

# ---------------------------------------------------------------- 1. Entrées
node("Formulaire de réclamation", "n8n-nodes-base.webhook",
     {"httpMethod": "POST", "path": "naboo-reclamation", "responseMode": "onReceived", "options": {}}, [-400, 0], 2)
node("Mettre en forme (formulaire)", "n8n-nodes-base.code", {"jsCode": (
    "const b = $json.body || {};\n"
    "return [{ json: { from_email: (b.email || '').trim(), from_name: b.name || '', message: b.message || '', "
    "channel: b.channel === 'chat' ? 'chat' : 'formulaire', subject: 'Votre message à Naboo', received_at: new Date().toISOString() } }];")},
    [-180, 0], 2)
link("Formulaire de réclamation", "Mettre en forme (formulaire)")

node("Boîte email du support", "n8n-nodes-base.emailReadImap", {"mailbox": "INBOX", "postProcessAction": "read", "format": "resolved", "options": {}},
     [-400, 200], 2, IMAP)
node("Mettre en forme (email)", "n8n-nodes-base.code", {"jsCode": (
    "const m = $json;\n"
    "const from = (m.from && m.from.value && m.from.value[0]) || {};\n"
    "return [{ json: { from_email: (from.address || '').trim(), from_name: from.name || '', "
    "message: (m.text || '').slice(0, 4000), channel: 'email', subject: 'Re: ' + (m.subject || 'votre message'), "
    "received_at: m.date ? new Date(m.date).toISOString() : new Date().toISOString() } }];")},
    [-180, 200], 2)
link("Boîte email du support", "Mettre en forme (email)")

# ---------------------------------------------------------------- 2. Contexte client
CONTEXTE = """with c as (
  select ct.contact_id, ct.first_name, ct.last_name, co.id as company_id, co.nom as compte, co.pays, co.owner_id as kam
  from contacts ct left join companies co on co.id = ct.company_id
  where lower(ct.email) = lower($1) limit 1
), e as (
  select e.event_id, e.event_date, e.venue_country, e.participants
  from events e join c on e.company_id = c.company_id
  where e.status <> 'annulé'
    and e.event_date between (now() at time zone 'Europe/Paris')::date - 1 and (now() at time zone 'Europe/Paris')::date + 7
  order by abs(e.event_date - (now() at time zone 'Europe/Paris')::date) limit 1
), r as (
  select coalesce(array_agg(distinct t.category) filter (where t.category is not null), '{}') as categories_7j
  from support_tickets t
  where t.received_at > now() - interval '7 days'
    and (t.company_id = (select company_id from c) or lower(t.from_email) = lower($1))
)
select c.contact_id, c.first_name, c.last_name, c.company_id, c.compte, c.pays, c.kam,
       e.event_id, e.event_date, e.venue_country, e.participants,
       case when e.event_date >= (now() at time zone 'Europe/Paris')::date
            then greatest(0, extract(epoch from ((e.event_date::timestamp at time zone 'Europe/Paris') - now())) / 3600.0) end
         as heures_avant_evenement,
       r.categories_7j,
       a.full_name as astreinte_nom, a.phone as astreinte_tel, a.slack_user_id as astreinte_slack, a.email as astreinte_email
from (select 1) x
left join c on true left join e on true left join r on true
left join lateral public.astreinte_en_cours(public.region_astreinte(c.pays)) a on true;"""
pg("Contexte client", CONTEXTE, "={{ [$json.from_email] }}", [60, 100], alwaysOutputData=True)
link("Mettre en forme (formulaire)", "Contexte client")
link("Mettre en forme (email)", "Contexte client")

# ---------------------------------------------------------------- 3. Gemini
node("Préparer la demande Gemini", "n8n-nodes-base.code", {"jsCode": (
    "// Prompt système : copie de agents/prompts/agent-ops.md (version 2). Si tu changes le prompt, change-le aux deux endroits.\n"
    f"const SYSTEME = {json.dumps(SYSTEM_PROMPT, ensure_ascii=False)};\n"
    "const m = $('Contexte client').first().json;\n"
    "const entree = $('Mettre en forme (formulaire)').isExecuted ? $('Mettre en forme (formulaire)').first().json : $('Mettre en forme (email)').first().json;\n"
    "const user = `Message reçu à ${entree.received_at} par ${entree.channel}.\\n`\n"
    "  + `Texte du client : ${entree.message}\\n`\n"
    "  + `Client connu : ${m.compte || 'inconnu'}. Événement le plus proche : ${m.event_date || 'aucun'} en ${m.venue_country || '?'}, `\n"
    "  + `${m.participants || '?'} participants. Heures avant l'événement : ${m.heures_avant_evenement ?? 'inconnu'}.`;\n"
    "return [{ json: { entree, body: { systemInstruction: { parts: [{ text: SYSTEME }] }, contents: [{ role: 'user', parts: [{ text: user }] }],\n"
    "  generationConfig: { temperature: 0.2, responseMimeType: 'application/json' } } } }];")},
    [280, 100], 2)
link("Contexte client", "Préparer la demande Gemini")

node("Comprendre et répondre (Gemini)", "n8n-nodes-base.httpRequest", {
    "method": "POST",
    "url": "https://generativelanguage.googleapis.com/v1beta/models/gemini-flash-lite-latest:generateContent",
    "authentication": "genericCredentialType", "genericAuthType": "httpHeaderAuth",
    "sendBody": True, "specifyBody": "json", "jsonBody": "={{ JSON.stringify($json.body) }}",
    "options": {"timeout": 30000}}, [500, 100], 4.2, GEMINI, onError="continueRegularOutput",
    retryOnFail=True, maxTries=3, waitBetweenTries=2000)
link("Préparer la demande Gemini", "Comprendre et répondre (Gemini)")

# ---------------------------------------------------------------- 4. Oui humain ? (règles fixes)
GUARD = """// « Oui humain ? » : mêmes règles que .claude/skills/naboo/scripts/ops_guard.py et que la base (11-reclamations-24-7.sql).
// Le modèle propose ; ces règles décident. Si tu changes une règle, change-la aux trois endroits (tests/check_skill.py compare).
const ACTIONS_OUI_HUMAIN = ['remboursement', 'avoir', 'geste commercial', 'annulation', 'engagement prestataire'];
const CATEGORIES = ['urgence sur place', 'qualité', 'facture', 'changement', 'question', 'hors sujet'];
const PROMESSES = %s.map((p) => new RegExp(p));
const URGENCE_MOTS = /(urgent|urgence|bloqu|malade|bless|accident|absent|pas venu|annul|emergency|sick|injur|stuck|no show|did not show)/;
const SECOURS = {
  fr: "Bonjour, nous avons bien reçu votre message. Il est transmis à l'équipe Naboo, qui revient vers vous très vite. Si c'est urgent pendant votre événement, l'event manager d'astreinte est prévenu.",
  en: "Hello, we have received your message. It has been passed on to the Naboo team, who will get back to you shortly. If this is urgent during your event, the on-call event manager has been alerted.",
};

function gravite(categorie, heures) {
  if (categorie === 'urgence sur place') return 'urgent';
  if (categorie === 'changement' && heures !== null && heures !== undefined && heures >= 0 && heures <= 24) return 'urgent';
  if (['facture', 'changement', 'qualité'].includes(categorie)) return 'important';
  return 'normal';
}
function escalade(g, repetition) {
  if (g === 'urgent') return 'astreinte';
  if (repetition) return 'responsable du compte';
  return 'non';
}
function prevenirKam(g, repetition, compteConnu) {
  return Boolean(compteConnu) && (g === 'urgent' || g === 'important' || Boolean(repetition));
}
function ouiHumain(a) {
  return ACTIONS_OUI_HUMAIN.includes(a.type) || (Number(a.montant) || 0) > 0;
}
function prometArgent(texte) {
  const t = String(texte || '').toLowerCase().replace(/’/g, "'");
  return PROMESSES.some((p) => p.test(t));
}

const ctx = $('Contexte client').first().json || {};
const entree = $('Préparer la demande Gemini').first().json.entree || {};
let sortie = null;
try {
  // Les modèles récents découpent la réponse en plusieurs morceaux (parts) : on les recolle, sans les pensées.
  const brut = $json.candidates[0].content.parts.filter((p) => !p.thought).map((p) => p.text || '').join('');
  sortie = JSON.parse(brut.replace(/^```(?:json)?\\s*|\\s*```$/g, '').trim());
} catch (e) {
  sortie = null;
}
const modeleEnEchec = !sortie || !CATEGORIES.includes(sortie.categorie);
const texteClient = String(entree.message || '').toLowerCase();
const categorie = modeleEnEchec ? (URGENCE_MOTS.test(texteClient) ? 'urgence sur place' : 'qualité') : sortie.categorie;
const langue = sortie && sortie.langue === 'en' ? 'en' : 'fr';
const action = (sortie && sortie.action_proposee) || { type: 'information', detail: 'à qualifier par un humain', montant: 0 };
const repetition = categorie !== 'hors sujet' && (ctx.categories_7j || []).includes(categorie);
const g = gravite(categorie, ctx.heures_avant_evenement === null || ctx.heures_avant_evenement === undefined ? null : Number(ctx.heures_avant_evenement));
let reponse = (sortie && sortie.reponse_client) || SECOURS[langue];
const promesseBloquee = prometArgent(reponse);
if (promesseBloquee) reponse = SECOURS[langue];

return [{ json: {
  ...entree,
  categorie, gravite: g, escalade: escalade(g, repetition), repetition,
  oui_humain: ouiHumain(action), prevenir_kam: prevenirKam(g, repetition, ctx.company_id),
  action_type: action.type || 'information', action_detail: action.detail || '', action_montant: Number(action.montant) || 0,
  argent_demande: ouiHumain(action),
  resume: (sortie && sortie.resume) || String(entree.message || '').slice(0, 140),
  langue, reponse_client: reponse, promesse_bloquee: promesseBloquee, modele_en_echec: modeleEnEchec,
  compte: ctx.compte || 'client inconnu', kam: ctx.kam || null, company_id: ctx.company_id || null, contact_id: ctx.contact_id || null,
  event_id: ctx.event_id || null, event_date: ctx.event_date || null, participants: ctx.participants || null,
  astreinte_nom: ctx.astreinte_nom || null, astreinte_tel: ctx.astreinte_tel || null, astreinte_slack: ctx.astreinte_slack || null,
} }];""" % json.dumps(ops_guard.PROMESSES, ensure_ascii=False)
node("Oui humain ?", "n8n-nodes-base.code", {"jsCode": GUARD}, [720, 100], 2)
link("Comprendre et répondre (Gemini)", "Oui humain ?")

# ---------------------------------------------------------------- 5. Réponse au client, puis ticket
node("Répondre au client", "n8n-nodes-base.emailSend", {
    "fromEmail": "support@naboo.example", "toEmail": f"={{{{ {G}.from_email }}}}", "subject": f"={{{{ {G}.subject }}}}",
    "emailFormat": "text", "text": f"={{{{ {G}.reponse_client }}}}\n\nL'équipe Naboo", "options": {}},
    [940, 100], 2.1, SMTP, onError="continueRegularOutput")
link("Oui humain ?", "Répondre au client")

TICKET = """insert into support_tickets (received_at, channel, from_email, from_name, message, language, company_id, contact_id, event_id,
  category, summary, reply_text, first_response_at, money_requested)
values ($1::timestamptz, $2, nullif($3, ''), nullif($4, ''), $5, $6, nullif($7, '')::bigint, nullif($8, '')::bigint, nullif($9, '')::bigint,
  $10, $11, $12, case when $13 = 'oui' then now() end, $14::boolean)
returning ticket_id, severity, is_repeat;"""
pg("Enregistrer la réclamation", TICKET, (
    f"={{{{ [{G}.received_at, {G}.channel, {G}.from_email, {G}.from_name, {G}.message, {G}.langue, "
    f"String({G}.company_id ?? ''), String({G}.contact_id ?? ''), String({G}.event_id ?? ''), {G}.categorie, {G}.resume, "
    f"{G}.reponse_client, $json.error ? 'non' : 'oui', String({G}.argent_demande)] }}}}"), [1160, 100])
link("Répondre au client", "Enregistrer la réclamation")

# La base recalcule la gravité : si elle ou le nœud dit urgent, on réveille l'astreinte.
iff("Urgent ?", f"={{{{ $json.severity === 'urgent' || {G}.gravite === 'urgent' }}}}", [1380, -60])
iff("Prévenir le KAM ?", f"={{{{ {G}.prevenir_kam || $json.is_repeat }}}}", [1380, 120])
iff("Argent ou engagement ?", f"={{{{ {G}.oui_humain }}}}", [1380, 300])
for b in ("Urgent ?", "Prévenir le KAM ?", "Argent ou engagement ?"):
    link("Enregistrer la réclamation", b)

CONTEXTE_TXT = (f"Compte : {{{{ {G}.compte }}}}{{{{ {G}.event_date ? ' | événement le ' + {G}.event_date + ', ' + ({G}.participants || '?') + ' participants' : '' }}}}\n"
                f"Client : {{{{ {G}.from_name }}}} <{{{{ {G}.from_email }}}}> par {{{{ {G}.channel }}}}\n"
                f"Message : {{{{ {G}.message }}}}\n"
                f"Déjà répondu au client : {{{{ {G}.reponse_client }}}}\n"
                f"Action proposée : {{{{ {G}.action_type }}}} {{{{ {G}.action_montant ? '(' + {G}.action_montant + ' euros, à valider par un humain)' : '' }}}}\n"
                f"Ticket {{{{ $('Enregistrer la réclamation').first().json.ticket_id }}}} : {{{{ $env.NABOO_CRM_URL }}}}/support")

slack("Réveiller l'astreinte (Slack)", "#astreinte",
      f"=URGENT {{{{ {G}.astreinte_slack ? '<@' + {G}.astreinte_slack + '>' : ({G}.astreinte_nom || '@channel') }}}} : {{{{ {G}.resume }}}}\n" + CONTEXTE_TXT,
      [1600, -140])
node("Réveiller l'astreinte (SMS)", "n8n-nodes-base.twilio", {
    "from": "={{ $env.NABOO_SMS_FROM }}", "to": f"={{{{ {G}.astreinte_tel }}}}",
    "message": f"=Naboo URGENT {{{{ {G}.compte }}}} : {{{{ {G}.resume }}}}. Client : {{{{ {G}.from_name }}}} {{{{ {G}.from_email }}}}. Détail sur Slack #astreinte.",
    "options": {}}, [1600, 20], 1, TWILIO, onError="continueRegularOutput")
link("Urgent ?", "Réveiller l'astreinte (Slack)")
link("Urgent ?", "Réveiller l'astreinte (SMS)")
pg("Noter l'escalade", "update support_tickets set escalated_at = now(), escalated_to = $2, escalation_channels = 'slack, sms' "
   "where ticket_id = $1 and escalated_at is null;",
   f"={{{{ [$('Enregistrer la réclamation').first().json.ticket_id, {G}.astreinte_nom || 'astreinte (planning vide)'] }}}}", [1820, -60],
   executeOnce=True)
link("Réveiller l'astreinte (Slack)", "Noter l'escalade")

slack("Prévenir le KAM (Slack)", "#kam",
      f"={{{{ {G}.kam || 'Responsable du compte' }}}} : réclamation {{{{ {G}.gravite }}}}{{{{ {G}.repetition ? ' (relance : reprends la main)' : '' }}}} "
      f"sur {{{{ {G}.compte }}}}.\n" + CONTEXTE_TXT, [1600, 180])
link("Prévenir le KAM ?", "Prévenir le KAM (Slack)")
pg("Noter le KAM prévenu", "update support_tickets set kam_notified_at = now() where ticket_id = $1;",
   "={{ [$('Enregistrer la réclamation').first().json.ticket_id] }}", [1820, 180])
link("Prévenir le KAM (Slack)", "Noter le KAM prévenu")

pg("Proposer l'action (à valider)", "insert into agent_actions (ticket_id, type, detail, amount, requires_human_yes, status) "
   "values ($1, $2, $3, $4, true, 'à valider') returning action_id;",
   f"={{{{ [$('Enregistrer la réclamation').first().json.ticket_id, {G}.action_type, {G}.action_detail, {G}.action_montant] }}}}", [1600, 340])
link("Argent ou engagement ?", "Proposer l'action (à valider)")
slack("Demander le oui humain", "#astreinte",
      f"=À valider : {{{{ {G}.action_type }}}} de {{{{ {G}.action_montant }}}} euros pour {{{{ {G}.compte }}}} ({{{{ {G}.action_detail }}}}). "
      f"Rien n'est promis au client. Valider ou refuser : {{{{ $env.NABOO_CRM_URL }}}}/support", [1820, 340])
link("Proposer l'action (à valider)", "Demander le oui humain")

# ---------------------------------------------------------------- 6. Filets de sécurité (toutes les 5 minutes)
node("Toutes les 5 minutes", "n8n-nodes-base.scheduleTrigger", {"rule": {"interval": [{"field": "minutes", "minutesInterval": 5}]}}, [-400, 600], 1.2)
pg("Urgences pas encore escaladées", """select t.ticket_id, t.summary, t.message, t.from_email, coalesce(co.nom, 'client inconnu') as compte,
       a.full_name as astreinte_nom, a.phone as astreinte_tel, a.slack_user_id as astreinte_slack
from support_tickets t
left join companies co on co.id = t.company_id
left join lateral public.astreinte_en_cours(public.region_astreinte(co.pays)) a on true
where t.severity = 'urgent' and t.escalated_at is null and t.resolved_at is null and t.received_at < now() - interval '2 minutes';""",
   None, [-180, 600])
link("Toutes les 5 minutes", "Urgences pas encore escaladées")
slack("Astreinte : urgence en attente (Slack)", "#astreinte",
      "=URGENT, pas encore escaladé {{ $json.astreinte_slack ? '<@' + $json.astreinte_slack + '>' : ($json.astreinte_nom || '@channel') }} : "
      "{{ $json.compte }}, {{ $json.summary || $json.message }} (ticket {{ $json.ticket_id }}). {{ $env.NABOO_CRM_URL }}/support", [60, 540])
node("Astreinte : urgence en attente (SMS)", "n8n-nodes-base.twilio", {
    "from": "={{ $env.NABOO_SMS_FROM }}", "to": "={{ $json.astreinte_tel }}",
    "message": "=Naboo URGENT {{ $json.compte }} : {{ $json.summary || $json.message }}. Détail sur Slack #astreinte.", "options": {}},
    [60, 680], 1, TWILIO, onError="continueRegularOutput")
link("Urgences pas encore escaladées", "Astreinte : urgence en attente (Slack)")
link("Urgences pas encore escaladées", "Astreinte : urgence en attente (SMS)")
pg("Noter l'escalade (filet)", "update support_tickets set escalated_at = now(), escalated_to = $2, escalation_channels = 'slack, sms (filet)' "
   "where ticket_id = $1 and escalated_at is null;", "={{ [$('Urgences pas encore escaladées').item.json.ticket_id, $('Urgences pas encore escaladées').item.json.astreinte_nom || 'astreinte (planning vide)'] }}", [280, 540])
link("Astreinte : urgence en attente (Slack)", "Noter l'escalade (filet)")

pg("Réclamations sans réponse", "select ticket_id, from_email, language from support_tickets "
   "where first_response_at is null and resolved_at is null and from_email is not null and received_at < now() - interval '5 minutes';",
   None, [-180, 820])
link("Toutes les 5 minutes", "Réclamations sans réponse")
node("Accusé de réception fixe", "n8n-nodes-base.emailSend", {
    "fromEmail": "support@naboo.example", "toEmail": "={{ $json.from_email }}", "subject": "Votre message à Naboo",
    "emailFormat": "text", "text": "={{ $json.language === 'en' ? \"Hello, we have received your message. It has been passed on to the Naboo team, who will get back to you shortly.\" : \"Bonjour, nous avons bien reçu votre message. Il est transmis à l'équipe Naboo, qui revient vers vous très vite.\" }}\n\nL'équipe Naboo",
    "options": {}}, [60, 820], 2.1, SMTP)
link("Réclamations sans réponse", "Accusé de réception fixe")
pg("Noter la première réponse (filet)", "update support_tickets set first_response_at = now(), "
   "reply_text = coalesce(reply_text, 'Accusé de réception fixe') where ticket_id = $1 and first_response_at is null;",
   "={{ [$('Réclamations sans réponse').item.json.ticket_id] }}", [280, 820])
link("Accusé de réception fixe", "Noter la première réponse (filet)")

# ---------------------------------------------------------------- 7. KPI 1 : la note du client après résolution
node("Toutes les heures", "n8n-nodes-base.scheduleTrigger", {"rule": {"interval": [{"field": "hours", "hoursInterval": 1}]}}, [-400, 1040], 1.2)
pg("Résolues sans note demandée", "select ticket_id, from_email, language, csat_token from support_tickets "
   "where resolved_at is not null and csat is null and csat_asked_at is null and from_email is not null and resolved_at > now() - interval '7 days';",
   None, [-180, 1040])
link("Toutes les heures", "Résolues sans note demandée")
node("Demander la note", "n8n-nodes-base.emailSend", {
    "fromEmail": "support@naboo.example", "toEmail": "={{ $json.from_email }}",
    "subject": "={{ $json.language === 'en' ? 'How did we do?' : 'Votre avis sur la résolution' }}",
    "emailFormat": "text",
    "text": "={{ $json.language === 'en' ? 'Your issue is resolved. From 0 to 10, how satisfied are you?' : 'Votre demande est réglée. De 0 à 10, êtes-vous satisfait ?' }}\n"
            "{{ [0,1,2,3,4,5,6,7,8,9,10].map(n => n + ' : ' + $env.NABOO_N8N_URL + '/webhook/naboo-satisfaction?ticket=' + $json.ticket_id + '&token=' + $json.csat_token + '&note=' + n).join('\\n') }}\n\nL'équipe Naboo",
    "options": {}}, [60, 1040], 2.1, SMTP)
link("Résolues sans note demandée", "Demander la note")
pg("Noter la demande de note", "update support_tickets set csat_asked_at = now() where ticket_id = $1;",
   "={{ [$('Résolues sans note demandée').item.json.ticket_id] }}", [280, 1040])
link("Demander la note", "Noter la demande de note")

node("Note du client", "n8n-nodes-base.webhook", {"httpMethod": "GET", "path": "naboo-satisfaction", "responseMode": "lastNode", "options": {}},
     [-400, 1240], 2)
pg("Enregistrer la note", "update support_tickets set csat = least(10, greatest(0, $3::numeric)) "
   "where ticket_id = $1::bigint and csat_token = $2::uuid and resolved_at is not null and csat is null returning ticket_id;",
   "={{ [$json.query.ticket, $json.query.token, $json.query.note] }}", [-180, 1240], alwaysOutputData=True)
link("Note du client", "Enregistrer la note")
node("Merci", "n8n-nodes-base.set", {"mode": "raw", "jsonOutput": "={\"message\": \"Merci pour votre note. / Thank you for your rating.\"}", "options": {}},
     [60, 1240], 3.4)
link("Enregistrer la note", "Merci")

wf = {"name": "Naboo : réclamations 24 heures sur 24 (brief 8, agent 3)", "nodes": nodes, "connections": conns,
      "settings": {"executionOrder": "v1"}, "pinData": {}}
out = f"{ROOT}/.claude/skills/naboo/assets/n8n-reclamations-24-7.json"
open(out, "w", encoding="utf-8").write(json.dumps(wf, ensure_ascii=False, indent=1) + "\n")
print(out, len(nodes), "nœuds")
