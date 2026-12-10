#!/usr/bin/env python3
"""Contrôles automatiques du skill naboo. Lancé à chaque push par la GitHub Action, ou à la main :

  python3 tests/check_skill.py

Vérifie : en-tête du skill, liens entre fichiers (skill, docs, agents, supabase, tests), abréviations interdites, chiffres clés présents dans SKILL.md,
fichiers JSON valides, scripts qui tournent, tests des briefs 1 et 8, même résultat entre le routeur Python et le nœud n8n,
schema.sql de la racine extrait de la base réelle (tables du CRM, du scoring, de l'agent 3 et du studio), liste des cibles du pari, absence de clé API,
syntaxe des requêtes SQL (si pglast est installé). Sort avec le code 1 au premier groupe d'erreurs.
"""
import glob
import json
import os
import re
import shutil
import subprocess
import sys

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SKILL = os.path.join(ROOT, ".claude", "skills", "naboo")
errors, notes = [], []


def err(msg):
    errors.append(msg)


def rel(p):
    return os.path.relpath(p, ROOT)


# 1. En-tête du skill
text = open(os.path.join(SKILL, "SKILL.md"), encoding="utf-8").read()
m = re.match(r"---\n(.*?)\n---\n", text, re.S)
if not m:
    err("SKILL.md : en-tête YAML absent")
else:
    fm = m.group(1)
    keys = re.findall(r"^([a-z_]+):", fm, re.M)
    if keys != ["name", "description"]:
        err(f"SKILL.md : l'en-tête doit contenir seulement name et description (trouvé : {keys})")
    desc = re.search(r"^description: (.*)$", fm, re.M)
    if desc and len(desc.group(1)) > 1024:
        err(f"SKILL.md : description trop longue ({len(desc.group(1))} caractères, maximum 1024)")
    if "<" in fm or ">" in fm:
        err("SKILL.md : chevrons interdits dans l'en-tête")
    if text.count("\n") > 500:
        notes.append(f"SKILL.md fait {text.count(chr(10))} lignes : au-delà de 500, déplace du contenu dans references/")

# 2. Liens entre fichiers (un lien se résout depuis le skill ou depuis la racine du dépôt)
md_files = glob.glob(os.path.join(SKILL, "**", "*.md"), recursive=True)
DOSSIERS = ["docs", "agents", "supabase", "tests"]  # livrables de vendredi 9 h : documents, agents, SQL, tests
deliverables = [f for d in DOSSIERS for f in glob.glob(os.path.join(ROOT, d, "**", "*.md"), recursive=True)] + [os.path.join(ROOT, "README.md")]
basenames = {os.path.basename(f) for f in glob.glob(os.path.join(SKILL, "**", "*"), recursive=True) if os.path.isfile(f)}
basenames |= {os.path.basename(f) for d in DOSSIERS for f in glob.glob(os.path.join(ROOT, d, "**", "*"), recursive=True) if os.path.isfile(f)}
IGNORE = {"hypotheses.json", "compte.json", "fuite.json", "capture.json", "seed.sql", "lead.json", "CHANGELOG.md", "pari.json", "DESIGN.md"}
KIT = {"PROMPT.md"}  # chemins relatifs au dossier zip envoyé au collègue, pas au dépôt
for f in md_files + deliverables:
    t = open(f, encoding="utf-8").read()
    if os.path.basename(f) in KIT:
        continue
    for ref in re.findall(r"`([^`\s]+\.(?:md|py|sql|json|csv))`", t):
        if ref.startswith("*") or ref.startswith("crm/") or "<" in ref or ref in IGNORE:
            continue  # crm/ : le front-end Next.js, contrôlé par ses propres outils
        ok = (os.path.exists(os.path.join(SKILL, ref)) or os.path.exists(os.path.join(ROOT, ref))
              or ("/" not in ref and ref in basenames))
        if not ok:
            err(f"{rel(f)} : lien cassé vers `{ref}`")
    for ref in re.findall(r"`(references/[a-z]+/)`", t):
        if not os.path.isdir(os.path.join(SKILL, ref)):
            err(f"{rel(f)} : dossier inexistant `{ref}`")

# 3. Abréviations interdites (montants en toutes lettres)
BANNED = [(r"\d\s?M€", "« M€ »"), (r"\d\s?Md\s?[€$]", "« Md »"), (r"\d\s?k€", "« k€ »"), (r"≈", "« ≈ » (écris « environ »)")]
ALLOWED_LINES = ("jamais « 17 M€ »", "abréviations « M€ »")
for f in [x for x in md_files if not x.endswith("examples.md")] + deliverables + glob.glob(os.path.join(SKILL, "assets", "*.json")):
    for i, line in enumerate(open(f, encoding="utf-8"), 1):
        if any(a in line for a in ALLOWED_LINES):
            continue
        for pat, label in BANNED:
            if re.search(pat, line):
                err(f"{rel(f)}:{i} : abréviation interdite {label}")

# 4. Chiffres clés présents dans SKILL.md (source unique de vérité)
REQUIRED = ["15 %", "10 % payés par le prestataire", "5 % payés par le client", "17 millions d'euros", "4 000 entreprises",
            "4 250 euros", "346 millions d'euros", "520 000 euros", "306 000 euros", "25 500 euros", "2 000 euros", "5 000 euros",
            "405 cibles", "170 millions d'euros"]
for r in REQUIRED:
    if r not in text:
        err(f"SKILL.md : chiffre clé absent « {r} »")

# 5. Faits corrigés qui ne doivent pas réapparaître
STALE = [(r"Daphni", "le seed n'a pas été mené par Daphni"), (r"Seed \(Daphni\)", "idem")]
for f in md_files:
    t = open(f, encoding="utf-8").read()
    for pat, why in STALE:
        if re.search(pat, t):
            err(f"{rel(f)} : fait corrigé qui réapparaît ({why})")

# 6. JSON valides
for f in glob.glob(os.path.join(SKILL, "assets", "*.json")):
    try:
        json.load(open(f, encoding="utf-8"))
    except Exception as e:
        err(f"{rel(f)} : JSON invalide ({e})")


def run(cmd, label):
    r = subprocess.run(cmd, cwd=SKILL, capture_output=True, text=True)
    if r.returncode != 0:
        err(f"{label} : échec\n{r.stdout[-800:]}{r.stderr[-800:]}")
    return r


# 7. Scripts
for c in ["pays", "compte", "fuite", "capture", "pari"]:
    run([sys.executable, "scripts/projection.py", c], f"projection.py {c}")
r = run([sys.executable, "scripts/seed_data.py", "--echelle", "0.05"], "seed_data.py")
if r.returncode == 0 and "insert into events" not in r.stdout:
    err("seed_data.py : aucune insertion d'événements produite")
r = run([sys.executable, "scripts/lead_router.py", "test"], "test du brief 1 (lead_router.py)")
if "TEST RÉUSSI" in r.stdout:
    notes.append(r.stdout.strip().splitlines()[-3])
r = run([sys.executable, "scripts/ops_guard.py", "test"], "test du brief 8 (ops_guard.py)")
if r.returncode == 0:
    notes.append("Brief 8 : " + r.stdout.strip().splitlines()[-1])

# 7 bis. schema.sql de la racine = le schéma réel du CRM dans Supabase (demandé pour vendredi)
# Le modèle de départ du skill reste dans assets/schema.sql (testé par run_sql_tests.py).
root_schema = os.path.join(ROOT, "schema.sql")
if not os.path.exists(root_schema):
    err("schema.sql absent à la racine du dépôt (demandé pour vendredi) : régénère-le depuis Supabase")
else:
    contenu_schema = open(root_schema, encoding="utf-8").read()
    attendus = ["create table public.leads", "lead_score", "score_reason", "create table public.support_tickets",
                "create table public.agent_versions", "create table public.agent_test_runs", "create table public.agent_actions",
                "enable row level security", "create policy"]
    manquants = [a for a in attendus if a not in contenu_schema]
    if manquants:
        err(f"schema.sql de la racine incomplet, il manque : {', '.join(manquants)} (régénère-le depuis la base Supabase)")

# 7 ter. Liste des cibles du pari
import csv  # noqa: E402
rows = list(csv.DictReader(open(os.path.join(SKILL, "assets", "cibles-indices.csv"), encoding="utf-8")))
by_index = {}
for row in rows:
    by_index[row["indice"]] = by_index.get(row["indice"], 0) + 1
if by_index != {"CAC 40": 40, "S&P 500": 500}:
    err(f"cibles-indices.csv : attendu 40 lignes CAC 40 et 500 lignes S&P 500, trouvé {by_index}")

# 7 quater. Aucune clé API dans le dépôt
SECRET = re.compile(r"AIza[0-9A-Za-z_\-]{30,}|sk-[A-Za-z0-9]{20,}|xox[bpa]-[A-Za-z0-9-]{10,}|eyJ[A-Za-z0-9_\-]{30,}\.[A-Za-z0-9_\-]{20,}")
# Fichiers du dépôt seulement (suivis par git ou nouveaux non ignorés) : ni node_modules, ni .next, ni .env.local.
try:
    fichiers_depot = subprocess.run(["git", "ls-files", "--cached", "--others", "--exclude-standard"], cwd=ROOT,
                                    capture_output=True, text=True, encoding="utf-8", check=True).stdout.splitlines()
    fichiers_depot = [os.path.join(ROOT, x) for x in fichiers_depot]
except (OSError, subprocess.CalledProcessError):
    fichiers_depot = glob.glob(os.path.join(ROOT, "**", "*"), recursive=True)
for f in fichiers_depot:
    if ".git" + os.sep in f or not os.path.isfile(f) or f.endswith((".png", ".jpg", ".pdf", ".zip")):
        continue
    try:
        t = open(f, encoding="utf-8").read()
    except UnicodeDecodeError:
        continue
    if SECRET.search(t):
        err(f"{rel(f)} : ressemble à une clé API. Supprime-la, révoque-la, crée-en une nouvelle")

# 8. Même résultat entre le routeur Python et le nœud n8n
if shutil.which("node"):
    sys.path.insert(0, os.path.join(SKILL, "scripts"))
    import lead_router  # noqa: E402
    data = json.load(open(os.path.join(SKILL, "assets", "test-leads.json"), encoding="utf-8"))
    wf = json.load(open(os.path.join(SKILL, "assets", "n8n-speed-to-lead.json"), encoding="utf-8"))
    code = next(n for n in wf["nodes"] if n["name"] == "Score et routage")["parameters"]["jsCode"]
    js = """
const code = %s; const leads = %s; const out = []; const st = {};
for (const l of leads) {
  const data = {'Formulaire demande de démo': {body: {company: l.description, name: 'Test', email: l.email, country: l.country}},
    'Enrichir avec Clay': {seniority: l.seniority, function: l.function, employees: l.employees},
    'Chercher un contrat': l.contract_kam ? {kam: l.contract_kam, cac40: !!l.cac40} : {}, 'Créer le lead': {id: l.id}};
  const $ = (n) => ({first: () => ({json: data[n]})});
  const r = new Function('$', '$getWorkflowStaticData', code)($, () => st)[0].json;
  out.push([r.score, r.niveau, r.potentiel, r.proprietaire]);
}
console.log(JSON.stringify(out));""" % (json.dumps(code), json.dumps(data["demandes"]))
    r = subprocess.run(["node", "-e", js], capture_output=True, text=True)
    if r.returncode != 0:
        err(f"nœud n8n « Score et routage » : erreur JavaScript\n{r.stderr[-800:]}")
    else:
        js_out = json.loads(r.stdout)
        counters = {}
        for lead, jo in zip(data["demandes"], js_out):
            p = lead_router.process(lead, data["equipe"], counters)
            po = [p["score"], p["niveau"], p["potentiel_annuel_euros"], p["proprietaire"]]
            if po != jo:
                err(f"routeur : la demande {lead['id']} donne {po} en Python et {jo} dans n8n")
        if not any("routeur" in e for e in errors):
            notes.append("Routeur Python et nœud n8n : mêmes résultats sur les 10 demandes de test.")
else:
    notes.append("node absent : comparaison Python / n8n non faite.")

# 8 bis. Agent réclamations : mêmes décisions entre ops_guard.py et le nœud n8n « Oui humain ? »
if shutil.which("node"):
    sys.path.insert(0, os.path.join(SKILL, "scripts"))
    import ops_guard  # noqa: E402
    data = json.load(open(os.path.join(SKILL, "assets", "test-reclamations.json"), encoding="utf-8"))
    wf = json.load(open(os.path.join(SKILL, "assets", "n8n-reclamations-24-7.json"), encoding="utf-8"))
    code = next(n for n in wf["nodes"] if n["name"] == "Oui humain ?")["parameters"]["jsCode"]
    cas = [{"categorie": c["attendu"]["categorie"], "reponse": "Votre demande est transmise à l'équipe.", "action": c["action_proposee"],
            "heures": c.get("heures_avant_evenement"), "repetition": c.get("repetition", False)} for c in data["reclamations"]]
    cas += [{"categorie": "question", "reponse": r["texte"], "action": {"type": "information", "montant": 0}, "heures": None, "repetition": False}
            for r in data.get("reponses_a_controler", [])]
    js = """
const code = %s; const cas = %s; const out = [];
for (const c of cas) {
  const data = {
    'Contexte client': {company_id: 1, compte: 'Test', heures_avant_evenement: c.heures, categories_7j: c.repetition ? [c.categorie] : []},
    'Préparer la demande Gemini': {entree: {message: 'test', from_email: 'test@client.example'}},
  };
  const $ = (n) => ({first: () => ({json: data[n]})});
  const $json = {candidates: [{content: {parts: [{text: JSON.stringify({categorie: c.categorie, resume: 'test', langue: 'fr',
    reponse_client: c.reponse, action_proposee: c.action})}]}}]};
  const r = new Function('$', '$json', code)($, $json)[0].json;
  out.push([r.gravite, r.escalade, r.oui_humain, r.prevenir_kam, r.promesse_bloquee]);
}
console.log(JSON.stringify(out));""" % (json.dumps(code), json.dumps(cas, ensure_ascii=False))
    r = subprocess.run(["node", "-e", js], capture_output=True, text=True)
    if r.returncode != 0:
        err(f"nœud n8n « Oui humain ? » : erreur JavaScript\n{r.stderr[-800:]}")
    else:
        avant = len(errors)
        for c, jo in zip(cas, json.loads(r.stdout)):
            g = ops_guard.gravite(c["categorie"], c["heures"])
            po = [g, ops_guard.escalade(g, c["repetition"]), ops_guard.oui_humain(c["action"]),
                  ops_guard.prevenir_kam(g, c["repetition"], True), ops_guard.promet_argent(c["reponse"])]
            if po != jo:
                err(f"agent réclamations : « {c['reponse'][:40]} » ({c['categorie']}) donne {po} en Python et {jo} dans n8n")
        if len(errors) == avant:
            notes.append(f"ops_guard.py et nœud n8n « Oui humain ? » : mêmes décisions sur les {len(cas)} cas de test.")

# 9. Syntaxe SQL
try:
    import pglast
    sqls = [open(os.path.join(SKILL, "assets", "schema.sql"), encoding="utf-8").read()]
    sqls += re.findall(r"```sql\n(.*?)```", open(os.path.join(SKILL, "references", "crm", "kpi-queries.md"), encoding="utf-8").read(), re.S)
    for i, q in enumerate(sqls):
        try:
            pglast.parse_sql(q)
        except Exception as e:
            err(f"SQL invalide (bloc {i}) : {e}")
    notes.append(f"{len(sqls)} blocs SQL analysés.")
except ImportError:
    notes.append("pglast absent : syntaxe SQL non vérifiée (pip install pglast).")

for n in notes:
    print("·", n)
if errors:
    print(f"\n{len(errors)} erreur(s) :")
    for e in errors:
        print("✗", e)
    sys.exit(1)
print("\nTous les contrôles sont passés.")
