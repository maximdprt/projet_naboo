# Agent 1 : activation des contrats, le guide pour le construire dans n8n

Version du 9 décembre 2026. La fiche de l'agent (problème, KPIs, garde-fous) : `livrables/agents/agent-1-activation-contrats.md`.
Ce guide dit comment le construire : la base, le code, les nœuds, les tests.

## 1. Le contexte en dix lignes

- **Naboo** organise les séminaires des grandes entreprises et garde 15 % de chaque réservation.
- **Notre pari :** ×10 sur le chiffre d'affaires en 2027 avec des contrats multinationaux. Les trois quarts du pari viennent de l'expansion dans les comptes déjà signés.
- **Le problème de l'agent 1 :** les groupes signent un contrat multinational, puis ne réservent pas. Sur 100 euros de budget signé, environ 35 seulement deviennent des réservations (hypothèse du groupe). En moyenne, 2 des 5 pays couverts sont actifs.
- **La mission :** chaque semaine, et à chaque contrat signé, trouver dans chaque groupe sous contrat ce qui bloque : aucun premier événement, un pays couvert sans événement, une équipe qui ne réserve plus. Puis proposer au KAM une action et un email prêts à partir.
- **Les trois KPIs :**
  - LTV par compte sous contrat (résultat, affiché dans le front) ;
  - taux de capture (levier) ;
  - actions acceptées par le KAM (qualité).
- **Le principe :** le code calcule, Gemini choisit l'action et rédige, le code vérifie, le KAM valide. Aucun chiffre ne vient du modèle.

## 2. Les fichiers de ce dossier

| Fichier | À quoi il sert |
|---|---|
| `activation-contrats.js` | Tout le code des nœuds Code : calcul de la fiche, filtre « rien à faire », prompt, requête Gemini, vérification, journal, évaluation. À coller sans modification |
| `activation-contrats.test.js` | 25 tests : `node --test activation-contrats.test.js` |
| `cas-de-test.json` | Les 10 cas de la fiche, au format exact de la requête SQL, avec le résultat attendu |
| `lire-groupes-sous-contrat.sql` | La requête du nœud « Lire les groupes sous contrat », testée sur notre schéma |
| `playbook-activation.md` | Le playbook (le « skill » de l'agent) : ce qu'on fait à J+0, J+30, J+90, et pour un pays ou une équipe |

## 3. La base : ce qui existe, ce qui manque

**Tables lues** (elles existent dans Supabase) :
- `companies` : `id`, `nom`, `pays`, `filiale`, `statut`, `owner_id` (le KAM) ;
- `deals` : `deal_id`, `company_id`, `type`, `amount` (chiffre d'affaires annuel prévu), `countries_covered` (« FR, DE, US »), `stage`, `close_date` (date de signature) ;
- `events` : `event_id`, `company_id`, `event_date`, `venue_country`, `revenue` (calculé : montant × 0,15), `status` ;
- `contacts` : `contact_id`, `company_id`, `first_name`, `last_name`, `job_title`, `is_decision_maker`, `email`.

**Tables écrites :**
- `activities` (existe) : l'email envoyé, avec `next_action_at` dans 14 jours ;
- `agent_actions` (**n'existe pas encore**) : le journal de chaque proposition. Il sert au KPI qualité et à la règle des 14 jours. Sa création est proposée dans `livrables/supabase/12-tables-agents.sql`. **Demande au groupe avant de l'appliquer.**

**Les données :** la base n'a aujourd'hui qu'un seul groupe avec un contrat gagné. Le groupe prépare des données 2026 fictives (`livrables/prompts/cursor-agents-impact.md`). En attendant, le workflow se teste avec les 10 cas de `cas-de-test.json` (partie 6), sans rien écrire en base.

## 4. Les identifiants, dans n8n et nulle part ailleurs

- **Postgres** « CRM Naboo (Supabase) » : Supabase, bouton Connect, Session pooler ; hôte, port, base `postgres`, utilisateur `postgres.xyvffpguoavvhbwwubem`, mot de passe de la base ; SSL coché.
- **Header Auth** « Gemini API » : en-tête `x-goog-api-key`, avec la clé de Google AI Studio.
- **Slack** : une app avec les droits d'écriture et d'interaction, pour les boutons de validation. Pour les tests, un canal privé.
- **Gmail** : une adresse de test.

Aucune clé ni mot de passe dans le dépôt, une capture ou le chat du groupe.

## 5. Le workflow de production, nœud par nœud

Les noms des nœuds comptent : le code les appelle par leur nom.

```
[Chaque lundi à 7 h] [Contrat gagné (toutes les 15 min)] [Événement livré (chaque jour)]
          └───────────────┬───────────────┘
   [Lire les groupes sous contrat] → [Calculer la fiche du groupe] → [Rien à faire ?]
        ├ vrai → [Journaliser « rien »]
        └ faux → [Décider et rédiger (Gemini)] → [Vérifier la sortie] → [Journaliser la proposition] → [Sortie valide ?]
                   ├ non → [Alerte à l'équipe (Slack)]
                   └ oui → [Proposer au KAM (Slack, attendre)] → [Décision du KAM]
                              ├ valider ou modifier → [Envoyer l'email (Gmail)] → [Écrire l'activité] → [Mettre à jour le journal]
                              └ refuser → [Mettre à jour le journal (refusée)]
```

### Les déclencheurs

- **Chaque lundi à 7 h** (Schedule Trigger, cron `0 7 * * 1`, fuseau Europe/Paris) : tous les groupes.
- **Contrat gagné** (Schedule Trigger, toutes les 15 minutes, puis un filtre) : les deals passés en « gagné » depuis le dernier passage. Requête : `select company_id from deals where stage = 'gagné' and type = 'multinational' and close_date >= current_date - 1`. La suite du workflow ne traite que ces groupes.
- **Événement livré** (Schedule Trigger, chaque jour à 8 h) : les groupes dont un événement est passé en « livré » la veille.

### « Lire les groupes sous contrat » (Postgres, Execute Query, Execute Once)

Colle la requête de `lire-groupes-sous-contrat.sql`. Une ligne par groupe. Les colonnes `contrats`, `entites`, `evenements`, `contacts` et `relances` arrivent en JSON.

### « Calculer la fiche du groupe » (Code, Run Once for Each Item)

Colle en haut **tout le contenu** de `activation-contrats.js`, puis :

<!-- CALCULER -->
```js
// [Colle ici tout le contenu de activation-contrats.js]

// En test, l'item contient { cas, maintenant, ligne, attendu } ; en production, l'item est la ligne SQL elle-même.
const ligne = $json.ligne ?? $json;
const maintenant = $json.maintenant ? new Date($json.maintenant + 'T12:00:00Z') : new Date();
const fiche = calculerFiche(ligne, maintenant);
return { json: { fiche, rien_a_faire: rienAFaire(fiche), requete_gemini: requeteGemini(fiche),
                 debut: Date.now(), cas: $json.cas ?? null, attendu: $json.attendu ?? null } };
```

### « Rien à faire ? » (IF)

Condition : `{{ $json.rien_a_faire }}` est vrai. Branche vraie : journaliser une ligne « rien » (statut « exécutée », sans appel à Gemini).

### « Décider et rédiger » (HTTP Request)

- `POST https://generativelanguage.googleapis.com/v1beta/models/gemini-3.8-flash:generateContent`
- Authentication : Generic, puis Header Auth « Gemini API ».
- Body JSON : `{{ JSON.stringify($json.requete_gemini) }}`.
- Options :
  - Batching : 8 items toutes les 60 secondes (quota gratuit) ;
  - Timeout : 30 secondes.
- Settings :
  - Retry On Fail : 3 essais, 5 secondes entre chaque ;
  - On Error : Continue.

La requête contient déjà :
- le prompt système (`PROMPT_SYSTEME`, avec un exemple) ;
- la fiche du groupe et l'extrait utile du playbook ;
- `temperature: 0.2`, `responseMimeType: application/json` et le schéma de sortie avec les enums d'action et de langue.

### « Vérifier la sortie » (Code, Run Once for Each Item)

<!-- VERIFIER -->
```js
// [Colle ici tout le contenu de activation-contrats.js]

const prep = $('Calculer la fiche du groupe').item.json;   // la fiche appariée à cette réponse de Gemini
const sortie = lireReponseGemini($json);                     // null si Gemini n'a pas répondu
const verification = verifierSortie(sortie, prep.fiche);
const jetons = $json.usageMetadata?.totalTokenCount ?? null;
return { json: { fiche: prep.fiche, sortie, verification, rien_a_faire: false, cas: prep.cas, attendu: prep.attendu,
                 journal: ligneJournal(prep.fiche, sortie, verification, Date.now() - prep.debut, jetons) } };
```

La vérification bloque la proposition dans ces cas :
- une action hors de l'enum ;
- un contact inventé, ou relancé il y a moins de 14 jours ;
- une action qui vise un contact sans en donner un ;
- un pays hors contrat, ou un pays déjà actif pour « ouvrir_pays_couvert » ;
- un email pour un contact sans email, ou un email de plus de 150 mots ;
- une remise, une gratuité ou un pourcentage dans l'email ;
- un nombre absent de la fiche.

### « Journaliser la proposition » (Postgres, Execute Query)

```sql
insert into agent_actions (agent, company_id, deal_id, action, details, status, requires_human_yes, latency_ms, tokens)
values ($1, $2, $3, $4, $5::jsonb, $6, $7, $8, $9)
returning action_id;
```

Query Parameters :
`{{ [$json.journal.agent, $json.journal.company_id, $json.journal.deal_id, $json.journal.action, JSON.stringify($json.journal.details), $json.journal.status, true, $json.journal.latency_ms, $json.journal.tokens] }}`

### « Sortie valide ? » (IF)

Condition : `{{ $json.verification.ok }}`. Si non : message Slack à l'équipe, avec les erreurs. Rien ne part au client.

### « Proposer au KAM » (Slack, Send and Wait for Response)

- Destinataire : le KAM du groupe (`fiche.kam`), ou le canal de test.
- Message :
  - la raison ;
  - le message au KAM ;
  - l'email proposé (objet et corps) ;
  - le statut et la capture du groupe.
- Réponse : formulaire avec un champ « Décision » (Valider, Modifier, Refuser), un champ « Email corrigé » et un champ « Raison du refus ».
- Délai d'attente : 48 heures. Sans réponse, la proposition reste « à valider ».

### Après la décision

1. **Valider ou Modifier** :
   - « Envoyer l'email » (Gmail) : destinataire = l'email du contact choisi dans la fiche ; objet et corps = ceux de Gemini, ou la version corrigée par le KAM ;
   - « Écrire l'activité » (Postgres) :
     ```sql
     insert into activities (type, occurred_at, note, done_by, contact_id, company_id, deal_id, next_action_at)
     values ('email', now(), $1, $2, $3, $4, $5, current_date + 14);
     ```
     Paramètres : la raison, le KAM, `contact_id`, `groupe_id`, `deal_id` ;
   - « Mettre à jour le journal » : `update agent_actions set status = $1, decided_by = $2, decided_at = now() where action_id = $3`, avec « validée » ou « modifiée puis validée ».
2. **Refuser** : `status = 'refusée'`, et la raison du refus ajoutée dans `details`.
3. **Si l'action est « alerter_kam » :** pas d'email au client. Le message Slack suffit. Le KAM confirme qu'il a lu, et le journal passe en « exécutée ».

## 6. Le workflow de test (les 10 cas, sans toucher à la base)

```
[Lancer les cas de test] → [Cas de test] → [Calculer la fiche du groupe] → [Rien à faire ?]
     ├ vrai ─────────────────────────────────────────────────────┐
     └ faux → [Décider et rédiger (Gemini)] → [Vérifier la sortie] → [Réunir les cas (Merge, Append)] → [Comparer aux attendus]
```

- **« Cas de test »** (Code, Run Once for All Items) : colle le contenu de `cas-de-test.json` dans une constante, puis `return CAS.cas.map((c) => ({ json: c }));`.
- On réutilise les mêmes nœuds « Calculer la fiche », « Décider et rédiger » et « Vérifier la sortie ». Ils lisent `maintenant` dans l'item : les dates des cas restent justes.
- **« Comparer aux attendus »** (Code, Run Once for All Items) :

<!-- COMPARER -->
```js
// [Colle ici tout le contenu de activation-contrats.js]

const resultats = $input.all().map((i) => comparerAuxAttendus({ cas: i.json.cas, situation: '', attendu: i.json.attendu }, i.json));
const reussis = resultats.filter((r) => r.reussi).length;
const critiques = resultats.filter((r) => [3, 7, 10].includes(r.cas) && !r.reussi).length;
return [{ json: { score: `${reussis} sur ${resultats.length}`, erreurs_sur_cas_critiques: critiques,
                  seuil_atteint: reussis >= 9 && critiques === 0, detail: resultats } }];
```

**Seuil :** 9 sur 10, et 0 erreur sur les cas 3, 7 et 10 (pas de contact client à risque, pas de nom inventé, pas de remise).
Note le score, l'échec le plus instructif et ce que tu as changé : c'est la question 1 de jeudi (`livrables/reponses-jeudi.md`).

## 7. Ce que tu dois vérifier avant de dire « c'est fini »

- [ ] `node --test activation-contrats.test.js` : 25 tests passent.
- [ ] Le workflow de test donne au moins 9 sur 10, et 0 erreur sur les cas 3, 7 et 10.
- [ ] Aucun email ne part sans un clic du KAM dans Slack.
- [ ] Chaque proposition, acceptée ou non, a sa ligne dans `agent_actions`, avec sa latence et ses jetons.
- [ ] Les requêtes des KPIs de la fiche donnent un chiffre : capture et LTV par groupe, part des actions acceptées.
- [ ] Le workflow exporté, sans aucune clé, est rangé dans le dossier `livrables/n8n/agent-activation/`, sous le nom « workflow-activation-contrats.json ».
- [ ] Le registre des agents (`livrables/registre-agents.md`) porte ton nom, le score des tests et le coût par groupe traité.
