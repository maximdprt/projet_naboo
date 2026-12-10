# Workflow n8n : scorer et trier les leads de Naboo

Ce document donne tout le contexte pour construire le workflow n8n qui score les leads. On peut le suivre seul, nœud par nœud.
Version du 8 décembre 2026. Base Supabase déjà prête (fichier `livrables/supabase/11-scoring-par-n8n.sql`, appliqué).

## 1. Pourquoi ce workflow

- **Naboo** organise les séminaires des grandes entreprises. Il garde 15 % de chaque réservation (10 % payés par le prestataire, 5 % par le client).
- **Notre pari :** multiplier le chiffre d'affaires par 10 en 2027 en signant des contrats multinationaux avec les grands groupes du CAC 40 et du S&P 500. Un contrat signé au niveau du groupe oblige toutes ses filiales, dans tous les pays, à réserver via Naboo.
- **Le problème :** 105 leads arrivent, et on ne peut pas tous les appeler. Il faut savoir qui appeler maintenant, qui nourrir par email et qui laisser de côté.
- **Le rôle du workflow :** donner une note et une priorité à chaque lead, avec la raison, dans la base. Le CRM lit ensuite le classement en temps réel.

## 2. Ce que le workflow doit faire, en une phrase

Lire les leads sans note dans Supabase, faire classer chacun par Gemini (poste, secteur, source), appliquer le barème du README, puis écrire **trois colonnes** : `lead_score`, `priority`, `score_reason`.

## 3. Les trois colonnes à remplir dans `leads`

| Colonne | Type | Valeurs autorisées | Contenu |
|---|---|---|---|
| `lead_score` | integer | 0 à 100 | La note : moyenne du fit et de l'intent, arrondie. Sert à trier à l'intérieur d'une priorité. |
| `priority` | text | `P1`, `P2`, `P3`, `P4` (contrainte dans la base) | La case du quadrant fit × intent. |
| `score_reason` | text | libre | Pourquoi ce score : la case, le fit et l'intent sur 100, le détail des points, l'analyse de Gemini. |

Rien d'autre n'est écrit par le workflow. Le fit et l'intent ne sont pas stockés à part : ils sont écrits dans `score_reason`.

Exemple de `score_reason` :
> P1, à appeler cette semaine. Fit 95/100 : poste Head of People +35 ; taille 160 000 salariés +25 ; S&P 500 +15 ; secteur banque +10 ; multinational (filiale FR) +10. Intent 75/100 : source Demande entrante RH +50 ; reçu aujourd'hui +25. Analyse : décideur RH dans une filiale d'un groupe américain.

## 4. Le tri, déjà fait par la base

Le workflow n'a rien à trier. Deux vues lisent les trois colonnes :
- `v_leads_tries` : tous les leads, classés par priorité (P1, P2, P3, P4), puis par note de la plus haute à la plus basse, puis par ancienneté. Les leads pas encore scorés sont à la fin (`a_scorer` vaut vrai).
- `v_leads_chauds` : la même chose pour les leads actifs (nouveau, contacté, qualifié), avec un rang par région.

```sql
select rang, priority, lead_score, first_name, last_name, company_name, score_reason from v_leads_tries;
```

## 5. Les données à lire

**Table `leads`, colonnes utiles au score :** `lead_id`, `first_name`, `last_name`, `email`, `phone`, `job_title`, `company_name`, `country` (pays du siège), `subsidiary_country` (pays de la filiale du contact, vide s'il est au siège), `stock_index` (CAC 40, S&P 500, aucun), `employees` (effectif du groupe), `source`, `status` (nouveau, contacté, qualifié, converti, perdu), `data_issues` (problèmes repérés à l'import ; « doublon de 54 » pour Éli Marchand), `created_at`, `lead_score` (vide = à scorer).

**Table `scoring_rules`, le barème modifiable :** `category` (`job_title`, `source` ou `industry`), `value` (en minuscules), `points`, `label`. 44 lignes : 22 postes, 6 sources, 16 secteurs. Les points du poste, de la source et du secteur viennent de cette table : si l'équipe change un point, le workflow le prend en compte au passage suivant.

**Ce que la base fait toute seule :**
- un lead créé arrive sans note : le workflow le score au passage suivant ;
- si on modifie une donnée qui compte (poste, entreprise, effectif, indice, source, pays, email, téléphone), la base vide sa note : il sera rescoré ;
- le responsable (`owner_id`) est déjà rempli par région : KAM France, KAM États-Unis ou KAM Europe.

## 6. Le barème (identique au README du dépôt)

**Fit : la bonne personne dans la bonne entreprise (100 points)**
- **Poste : 35.** Décideur (DRH, Head of People) ou responsable événementiel : 35. Office manager, travel manager : 25. RH non décideur : 15. Développeur, comptable, juridique : 0.
- **Taille du groupe : 25.** 150 000 salariés et plus : 25 ; 75 000 et plus : 20 ; 30 000 et plus : 12 ; moins : 4 ; inconnue : 0.
- **CAC 40 ou S&P 500 : 15.**
- **Secteur : 10.** Conseil, banque, assurance, tech : 10 ; télécom, communication, pharma, santé : 8 ; énergie, agroalimentaire, distribution : 6 ; industrie, matériaux, automobile, logistique, mobilité : 4.
- **Multinational : 15.** Contact en filiale : 10. Groupe qui nous écrit depuis plusieurs pays : 5.
- **Pays non couvert par Naboo : moins 20.** Pays couverts : FR, GB, DE, ES, IT, PT, BE, NL, CH, IE, US, CA.

**Intent : le bon moment (100 points)**
- **Source : 50.** Demande entrante RH ou formulaire : 50 ; événement RH : 40 ; recommandation : 35 ; Clay : 15 ; prospection LinkedIn : 10.
- **Fraîcheur : 25.** Moins de 24 heures : 25 ; moins de 3 jours : 15 ; moins de 7 jours : 8 ; au-delà : 0.
- **Comité d'achat : 15.** Une autre personne de la même entreprise : 10 ; deux ou plus : 15.
- **Engagement : 10.** Contacté : 5 ; qualifié : 10.

**Les cases (seuil 60 sur chaque axe)**
- P1, à appeler cette semaine : fit ≥ 60 et intent ≥ 60.
- P2, à nurturer : fit ≥ 60, intent < 60.
- P3, piège : intent ≥ 60, fit < 60.
- P4, ne pas contacter : ni l'un ni l'autre.

**Garde-fous**
- Email personnel (gmail, hotmail, outlook, orange…) : fit plafonné à 40. On ne peut pas vérifier que la personne travaille dans ce groupe.
- Doublon (même entreprise et même téléphone ou email qu'un lead plus ancien, ou « doublon » dans `data_issues`) : P4.

## 7. Le principe : Gemini classe, le code compte

- **Gemini ne donne aucun point.** Un LLM n'est pas fiable pour additionner, et deux passages donneraient deux notes différentes.
- **Gemini fait ce que le code ne sait pas faire :**
  - ranger un poste écrit librement dans la bonne case (« Chief People Officer » = « head of people », « Responsable RSE » = aucun) ;
  - deviner le secteur d'après le nom de l'entreprise ;
  - reconnaître une source mal écrite et une adresse personnelle ;
  - écrire une phrase d'analyse.
- **Il répond en sortie structurée,** avec des listes fermées tirées de `scoring_rules`. Il ne peut pas inventer une catégorie.
- **Le code applique le barème,** toujours de la même façon. Ce code est dans `livrables/n8n/scoring-leads.js`, et 15 tests prouvent qu'il suit le README (`node --test livrables/n8n/scoring-leads.test.js`).
- **Si Gemini ne répond pas** (quota, panne), le score est quand même calculé avec les correspondances exactes du barème. `score_reason` le signale.

## 8. Avant de commencer : les identifiants, rangés dans n8n et nulle part ailleurs

Aucune clé ni mot de passe dans le dépôt, une capture d'écran ou le chat du groupe. Seulement dans les credentials de n8n.

1. **Credential Postgres** « CRM Naboo (Supabase) ».
   - Dans Supabase : projet CRM_naboo, bouton **Connect**, onglet **Session pooler**.
   - Recopie l'hôte, le port, la base `postgres`, l'utilisateur (`postgres.xyvffpguoavvhbwwubem`) et le mot de passe de la base. Coche SSL.
   - Ce compte passe outre la RLS : il est réservé au serveur n8n.
2. **Credential Header Auth** « Gemini API ».
   - Nom de l'en-tête : `x-goog-api-key`. Valeur : la clé créée sur Google AI Studio.

## 9. Le workflow, nœud par nœud

```
[Recevoir des leads (Webhook)] → [Normaliser] → [Créer les leads] ─┐
[Chaque quart d'heure] ────────────────────────────────────────────┤
[Chaque jour à 6 h] ───────────────────────────────────────────────┼→ [Lire les leads] → [Lire le barème] → [Préparer les leads à scorer]
[Lancer à la main] ────────────────────────────────────────────────┘        → [Classer avec Gemini] → [Calculer le score] → [Enregistrer le score] → [Alerte P1 (facultatif)]
```

Les noms des nœuds comptent : le code les appelle par leur nom. Garde-les exactement.

### 9.1 Les déclencheurs

- **Chaque quart d'heure** (Schedule Trigger, toutes les 15 minutes) : score les leads sans note, plus leurs collègues de la même entreprise (leur comité d'achat a changé).
- **Chaque jour à 6 h** (Schedule Trigger, expression cron `0 6 * * *`, fuseau Europe/Paris) : rescore **tous** les leads. La fraîcheur baisse avec le temps, et l'engagement change quand un commercial passe un lead en « contacté ».
- **Lancer à la main** (Manual Trigger) : rescore tous les leads, pour tester.
- **Recevoir des leads** (Webhook, POST, chemin `scorer-leads`) : pour « donner des leads » au workflow. Corps attendu :

```json
{ "leads": [ { "first_name": "Léa", "last_name": "Martin", "email": "lea.martin@kelysenergie.fr", "phone": "+33600000000",
               "job_title": "VP Human Resources", "company": "Kélys Énergie", "lead_source": "Formulaire",
               "index": "CAC 40", "country": "FR", "subsidiary_country": "US", "employees": 195000 } ] }
```

### 9.2 « Normaliser » (Code, Run Once for All Items ; seulement après le webhook)

Accepte les en-têtes du fichier du cours (`company`, `lead_source`, `index`) et ceux de la base (`company_name`, `source`, `stock_index`). Sortie : un item par lead.

```js
const corps = $input.first().json.body ?? {};
const brut = corps.leads ?? corps;
const liste = Array.isArray(brut) ? brut : [brut];
return liste.map((l) => ({ json: {
  first_name: l.first_name ?? null, last_name: l.last_name ?? null, email: l.email ?? null, phone: l.phone ?? null,
  job_title: l.job_title ?? null, company_name: l.company_name ?? l.company ?? null, source: l.source ?? l.lead_source ?? null,
  stock_index: ['CAC 40', 'S&P 500'].includes(l.stock_index ?? l.index) ? (l.stock_index ?? l.index) : 'aucun',
  country: l.country ?? null, subsidiary_country: l.subsidiary_country || null,
  employees: l.employees ? Number(l.employees) : null,
} }));
```

Ce nœud éclate le tableau reçu en un item par lead.

### 9.3 « Créer les leads » (Postgres, Execute Query)

```sql
insert into leads (first_name, last_name, email, phone, job_title, company_name, source, stock_index, country, subsidiary_country, employees)
values ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11)
returning lead_id;
```

Query Parameters (expression) :
`{{ [$json.first_name, $json.last_name, $json.email, $json.phone, $json.job_title, $json.company_name, $json.source, $json.stock_index, $json.country, $json.subsidiary_country, $json.employees] }}`

### 9.4 « Lire les leads » (Postgres, Execute Query)

Dans les Settings du nœud, active **Execute Once** : sinon il s'exécute une fois par lead reçu.

```sql
select lead_id, first_name, last_name, email, phone, job_title, company_name, country, subsidiary_country,
       stock_index, employees, source, status, data_issues, created_at, lead_score
from leads order by lead_id;
```

Il lit tous les leads, pas seulement ceux à scorer : le comité d'achat, le groupe vu dans plusieurs pays et les doublons se calculent sur l'ensemble.

### 9.5 « Lire le barème » (Postgres, Execute Query, Execute Once)

```sql
select category, value, points, label from scoring_rules;
```

### 9.6 « Préparer les leads à scorer » (Code, Run Once for All Items)

Colle en haut **tout le contenu** de `livrables/n8n/scoring-leads.js` (c'est le code testé), puis ces lignes :

<!-- PREPARER -->
```js
// [Colle ici tout le contenu de livrables/n8n/scoring-leads.js]

const tousLesLeads = $('Lire les leads').all().map((i) => i.json);
const bareme = rangerBareme($('Lire le barème').all().map((i) => i.json));

// Passage quotidien ou lancement à la main : tous les leads. Sinon : les leads sans note et leurs collègues.
let tout = false;
try { tout = $('Chaque jour à 6 h').isExecuted || $('Lancer à la main').isExecuted; } catch (e) { tout = false; }

const LIMITE = 150; // garde-fou sur le nombre d'appels à Gemini par passage
return leadsAScorer(tousLesLeads, tout).slice(0, LIMITE).map((lead) => ({
  json: { lead, contexte: contexteDuLead(lead, tousLesLeads), requete_gemini: requeteGemini(lead, bareme) },
}));
```

Si un déclencheur n'existe pas dans ton workflow, retire son nom de la ligne `tout = …`.

### 9.7 « Classer avec Gemini » (HTTP Request)

- Méthode : `POST`.
- URL : `https://generativelanguage.googleapis.com/v1beta/models/gemini-3.8-flash:generateContent`. Le modèle est un des Flash actuels ; s'il change, remplace seulement ce nom.
- Authentication : Generic Credential Type, puis Header Auth, puis le credential « Gemini API ».
- Send Body : JSON, Specify Body « Using JSON », valeur : `{{ JSON.stringify($json.requete_gemini) }}`.
- Options :
  - Batching : 8 items par lot, 60 000 ms entre les lots, pour rester sous le quota gratuit (environ 14 minutes pour 105 leads) ;
  - Timeout : 30 000 ms.
- Settings :
  - Retry On Fail : oui, 3 essais, 5 000 ms entre les essais ;
  - On Error : **Continue** (le score sera calculé sans Gemini plutôt que de bloquer tout le passage).

La requête préparée contient la consigne, la fiche du lead, `temperature: 0`, `responseMimeType: application/json` et un `responseSchema` avec des listes fermées :
- `poste_reference` : un des 22 postes de `scoring_rules`, ou « aucun » ;
- `secteur` : un des 16 secteurs, ou « inconnu » ;
- `source_reference` : une des 6 sources, ou « inconnue » ;
- `email_personnel` : vrai ou faux ;
- `analyse` : une phrase.

### 9.8 « Calculer le score » (Code, Run Once for Each Item)

Colle de nouveau en haut tout le contenu de `scoring-leads.js`, puis :

<!-- CALCULER -->
```js
// [Colle ici tout le contenu de livrables/n8n/scoring-leads.js]

const prep = $('Préparer les leads à scorer').item.json;          // le lead et son contexte, appariés à cette réponse
const bareme = rangerBareme($('Lire le barème').all().map((i) => i.json));
const classification = lireReponseGemini($json);                    // null si Gemini n'a pas répondu
return { json: calculerScore(prep.lead, prep.contexte, classification, bareme, new Date()) };
```

Sortie : `{ lead_id, lead_score, priority, score_reason }`.

### 9.9 « Enregistrer le score » (Postgres, Execute Query)

```sql
update leads set lead_score = $1, priority = $2, score_reason = $3 where lead_id = $4;
```

Query Parameters (expression) : `{{ [$json.lead_score, $json.priority, $json.score_reason, $json.lead_id] }}`

Cette mise à jour ne vide pas la note : la remise à zéro ne se déclenche que si le poste, l'entreprise, l'effectif, l'indice, la source, le pays, l'email ou le téléphone changent.

### 9.10 « Alerte P1 » (facultatif : IF, puis Slack)

- Condition : `{{ $json.priority }}` égal à `P1`.
- Message au KAM de la région : nom, entreprise, `score_reason` et téléphone. Le lead attend une réponse dans l'heure : c'est le speed to lead du cours.
- Au passage quotidien, beaucoup de P1 sont déjà connus. N'alerte que les leads sans `first_response_at`, ou seulement depuis le déclencheur « Chaque quart d'heure ».

## 10. Tester

1. **Le code**, sans n8n : `node --test livrables/n8n/scoring-leads.test.js`. 15 tests, tous doivent passer.
2. **Trois leads à la main**, avec le webhook ou un insert dans Supabase. Résultats attendus :

| Lead | Résultat attendu |
|---|---|
| Head of People, 160 000 salariés, S&P 500, banque, filiale FR d'un groupe US, demande entrante | P1, note 85 (fit 95, intent 75) |
| Développeur, 248 000 salariés, CAC 40, matériaux, événement RH | P3, note 55 (fit 44, intent 65) |
| Head of People avec une adresse gmail, demande entrante | P3, fit plafonné à 40 |

3. **Le premier vrai passage** (« Lancer à la main ») : les 105 leads reçoivent une note.

```sql
select count(*) filter (where lead_score is null) as sans_note, count(*) as total from leads;   -- sans_note doit valoir 0
select priority, count(*) from leads group by 1 order by 1;
select priority, lead_score, score_reason from leads where lead_id in (28, 54);                 -- Éli : P4 doublon ; Élise : P1
select rang, priority, lead_score, first_name, company_name from v_leads_tries limit 10;        -- P1 en tête, notes décroissantes
```

Ordre de grandeur attendu (calculé avec le même barème avant le passage à n8n) : environ 48 P1, 19 P2, 29 P3, 9 P4. Les chiffres bougent avec la fraîcheur et avec le classement du secteur par Gemini.

## 11. Les pièges à éviter

- **Les nœuds de lecture s'exécutent une fois par item** si tu oublies **Execute Once** : 105 lectures de toute la table.
- **L'appariement des items :** `$('Préparer les leads à scorer').item` retrouve le lead qui correspond à la réponse de Gemini. Ne mets pas de nœud qui fusionne ou réordonne les items entre « Préparer » et « Calculer ».
- **Le quota de Gemini :** sans batching, le passage quotidien de 105 appels se fait refuser. Garde 8 appels par minute sur l'offre gratuite.
- **Ne demande jamais à Gemini de calculer le score.** Il classe ; le code compte. C'est ce qui rend chaque note explicable point par point.
- **Le barème vit à deux endroits liés :** la table `scoring_rules` (postes, sources, secteurs) et `scoring-leads.js` (taille, indice, multinational, pays, fraîcheur, comité, engagement, seuil, plafond). Si un point change, change aussi le README et `scoring-leads.test.js`.
- **Les dates :** `created_at` arrive en texte ISO depuis Postgres ; le code s'en charge.
- **Aucune clé dans le dépôt.** Si tu exportes le workflow en JSON pour le mettre dans `livrables/n8n/`, vérifie qu'il ne contient que les noms des credentials, pas leurs valeurs.

## 12. Fait quand

- [ ] Les 15 tests de `scoring-leads.test.js` passent.
- [ ] Les trois leads de test donnent P1, P3 et P3, avec les notes attendues.
- [ ] Après « Lancer à la main », plus aucun lead sans note ; Éli Marchand est en P4, Élise Marchand en P1.
- [ ] `v_leads_tries` montre les P1 en tête, puis les P2, P3 et P4, chaque groupe par note décroissante.
- [ ] Un lead envoyé au webhook est créé, scoré et classé en moins d'une minute.
- [ ] Le passage du quart d'heure et le passage quotidien tournent, sans erreur de quota.
- [ ] Le workflow exporté est rangé dans le dossier `livrables/n8n/`, sous le nom « workflow-scoring-leads.json », sans aucune clé.
