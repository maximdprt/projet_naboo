# Une page par agent et par workflow

Version du 9 décembre 2026. Format demandé par l'encadrant : pour chaque agent ou workflow, quatre points, plus l'owner et les bénéficiaires.
1. **Le problème** auquel il répond.
2. **L'agent et la métrique** qu'il améliore.
3. **Les données** qu'il faut récupérer : dans le CRM, et à l'extérieur.
4. **Comment on sait que ça marche** : dans 3 à 4 mois, la métrique a bougé, et voici ce qu'on aura généré.

On y ajoute :
- **où on le voit** : la page du front et la requête du dashboard ;
- **l'owner** : la personne à qui écrire pour comprendre le problème ou le prompt ;
- **les bénéficiaires**.

Le détail (prompt complet, workflow nœud par nœud, garde-fous, 10 cas de test) est dans la fiche complète de chaque agent.

| # | Agent ou workflow | Owner | Métrique principale | Bénéficiaires |
|---|---|---|---|---|
| 1 | Agent activation des contrats | Maxim Duprat (mduprat@eugeniaschool.com) | Taux de capture, donc LTV | KAM, CEO, finance |
| 2 | Agent conquête internationale | [prénom nom, email] | CAC par pays | Sales, marketing, CEO |
| 3 | Agent réclamations 24 heures sur 24 | [prénom nom, email] | Délai de première réponse | Opérations (astreinte), clients, KAM |
| 4 | Agent compte rendu et mise à jour du CRM | Maxim Duprat (mduprat@eugeniaschool.com) | Deals sans activité depuis 45 jours | Sales, head of sales, CEO |
| W | Workflow de scoring des leads (n8n) | [prénom nom, email] | Conversion des leads P1 | Sales, marketing |

Les montants sont des estimations ou des hypothèses du groupe, tirées du skill du projet. Ce ne sont pas des chiffres de Naboo.

---

## Agent 1 : activation des contrats

**Owner :** Maxim Duprat (mduprat@eugeniaschool.com) · **Bénéficiaires :**
- les **KAM** : ils savent chaque semaine quel groupe relancer, et reçoivent un email prêt ;
- le **CEO** : il voit la part des budgets signés qui devient du chiffre d'affaires ;
- la **finance** : le chiffre d'affaires devient plus prévisible.

1. **Le problème.** Naboo signe des contrats multinationaux, mais les filiales ne réservent pas. Sur 100 euros de budget signé, environ 35 seulement deviennent des réservations. En moyenne, 2 des 5 pays couverts sont actifs, et 4 contrats sur 10 n'ont aucun événement 90 jours après la signature.
2. **L'agent et la métrique.** On crée un agent qui trouve, chaque semaine, ce qui bloque dans chaque groupe sous contrat (aucun premier événement, un pays couvert inactif, une équipe qui ne réserve plus), puis propose au KAM une action et un email prêts à partir. Il améliore :
   - le **taux de capture** des budgets signés (de 35 % vers 40 %) ;
   - donc la **LTV** de chaque compte sous contrat.
   La qualité se mesure à la part des propositions acceptées par le KAM (cible : au moins 70 %).
3. **Les données.**
   - **Du CRM :** `deals` (contrats gagnés : montant annuel, pays couverts, date de signature), `companies` (groupe et filiales, KAM), `events` (réservations et chiffre d'affaires par pays), `contacts` (décideurs par pays, emails), `agent_actions` (relances déjà faites).
   - **De l'externe :** Gemini (choisir l'action, rédiger l'email), Slack (validation du KAM), Gmail (envoi). Aucune donnée externe sur les clients.
4. **Comment on sait que ça marche.**
   - **Dans 3 à 4 mois :** la capture des groupes traités par l'agent dépasse de 5 points celle des groupes témoins, tirés au hasard.
   - **Ce qu'on aura généré :** chaque point de capture vaut environ 520 000 euros de chiffre d'affaires par an. Cinq points sur les 120 groupes, c'est environ 2,6 millions d'euros par an.
   - **Avant le lancement :** au moins 9 sur 10 aux cas de test.

**Où on le voit :** page « Impact des agents », onglet « Activation des contrats » (vues `v_kpi_activation_mensuel` et `v_kpi_activation_synthese`).

```sql
-- Capture et LTV par groupe sous contrat
with groupes as (select c.id as company_id, coalesce(c.filiale, c.id) as groupe_id from companies c),
contrat as (select g.groupe_id, sum(d.amount) as ca_annuel_contrat from deals d join groupes g on g.company_id = d.company_id
            where d.stage = 'gagné' group by g.groupe_id),
realise as (select g.groupe_id, sum(e.revenue) as ca_12_mois from events e join groupes g on g.company_id = e.company_id
            where e.status in ('confirmé', 'livré') and e.event_date >= current_date - 365 group by g.groupe_id)
select co.nom as groupe, round(coalesce(r.ca_12_mois, 0) * 3) as ltv_3_ans,
       round(100.0 * coalesce(r.ca_12_mois, 0) / nullif(ct.ca_annuel_contrat, 0), 1) as taux_capture_pct
from contrat ct join companies co on co.id = ct.groupe_id left join realise r on r.groupe_id = ct.groupe_id
order by taux_capture_pct nulls first;
```

**Le détail :**
- la fiche complète : `livrables/agents/agent-1-activation-contrats.md` ;
- le code et le prompt : `livrables/n8n/agent-activation/activation-contrats.js` ;
- le guide n8n : `livrables/n8n/agent-activation/README.md`.

---

## Agent 2 : conquête internationale

**Owner :** [prénom nom, email] · **Bénéficiaires :**
- les **sales** (SDR et KAM) : ils reçoivent des cibles chaudes et des leads entrants déjà notés, avec la phrase d'accroche ;
- le **marketing** : il voit quelles sources et quels signaux amènent des rendez-vous ;
- le **CEO** : il suit le coût d'acquisition par pays, et décide où investir.

1. **Le problème.** Signer un nouveau client coûte trop cher. Les commerciaux prospectent à la main, sans signal d'achat. Et 3 demandes entrantes sur 10 attendent plus de 48 heures, alors qu'une demande traitée vite convertit 3 fois mieux (15 % contre 5 %, exemple du cours).
2. **L'agent et la métrique.** On crée un agent qui :
   - surveille chaque jour les 405 groupes du CAC 40 et du S&P 500 qui ne sont pas clients, repère un signal d'achat sourcé, crée le lead et prépare l'approche ;
   - répond en moins d'une heure aux leads entrants chauds, et prévient le commercial.

   Il améliore :
   - le **CAC par pays** (de 2 000 euros aux États-Unis vers 1 600 euros) ;
   - grâce à la **conversion lead → rendez-vous**.

   La qualité se mesure à la part de ses leads notés P1 ou P2 (cible : au moins 60 %).
3. **Les données.**
   - **Du CRM :** `leads` (source, note, priorité, statut, date de première réponse), `companies` (cibles et statut), `deals` (nouveaux clients gagnés), `couts_acquisition` (coûts par pays et par mois), `activities` (appels et rendez-vous), `scoring_rules` (barème).
   - **De l'externe :** actualités publiques des groupes (recherche Google intégrée à Gemini : nominations, ouvertures de bureaux, levées, appels d'offres), Gemini (classer et rédiger), Slack, Gmail. Clay en option, pour trouver un contact professionnel.
4. **Comment on sait que ça marche.**
   - **Dans 3 à 4 mois :**
     - le CAC moyen baisse de 15 à 25 % ;
     - la conversion des leads traités par l'agent est 1,5 fois celle d'avant ;
     - 95 % des leads entrants P1 reçoivent une réponse en moins d'une heure.
   - **Ce qu'on aura généré :**
     - la fuite des demandes traitées trop tard est bouchée : environ 306 000 euros de chiffre d'affaires par an (exemple du cours) ;
     - chaque groupe gagné par la veille vaut environ 378 000 euros par an (hypothèse du pari).
   - **Avant le lancement :** au moins 9 sur 10 aux cas de test.

**Où on le voit :** page « Impact des agents », onglet « Conquête internationale » (vues `v_kpi_conquete_mensuel`, `v_kpi_conquete_synthese` et `v_ltv_cac`).

```sql
-- Le dashboard des leads : leads entrants et de veille par semaine, délai de réponse aux P1, conversion
select date_trunc('week', created_at)::date as semaine,
       count(*) filter (where source is distinct from 'Agent conquête') as leads_entrants,
       count(*) filter (where source = 'Agent conquête') as leads_veille,
       round((percentile_cont(0.5) within group (order by extract(epoch from first_response_at - created_at) / 3600)
              filter (where priority = 'P1'))::numeric, 1) as delai_median_p1_heures,
       round(100.0 * count(*) filter (where status in ('qualifié', 'converti')) / nullif(count(*), 0), 1) as conversion_rdv_pct
from leads where created_at >= date '2026-01-01' group by 1 order by 1;
```

**Le détail :** la fiche complète, avec les trois prompts, le workflow et les tests : `livrables/agents/agent-2-conquete-internationale.md`.

---

## Agent 3 : réclamations client 24 heures sur 24

**Owner :** [prénom nom, email] · **Bénéficiaires :**
- les **opérations** (event managers d'astreinte) : ils ne sont réveillés que pour une vraie urgence, avec le contexte ;
- les **clients** : ils ont une réponse en moins de 15 minutes, même à 2 heures du matin ;
- les **KAM** : ils sont prévenus des relances et des demandes d'argent ;
- le **CEO** : la relation client protège le renouvellement.

1. **Le problème.** Quand un client se plaint pendant un événement, la nuit ou le week-end, personne ne répond avant le lendemain matin (environ 7 heures la nuit, données d'exemple). L'événement se dégrade, et la réservation de l'année suivante est en jeu.
2. **L'agent et la métrique.** On crée un agent qui répond à chaque réclamation, classe sa gravité, réveille l'astreinte si c'est urgent, et ne promet jamais d'argent sans un humain. Il améliore :
   - le **délai de première réponse** (vers moins de 15 minutes, 24 heures sur 24) ;
   - donc la **satisfaction après résolution** (cible : au moins 8 sur 10).
   La qualité se mesure à la part des urgences escaladées à temps (cible : 100 %).
3. **Les données.**
   - **Du CRM :** `support_tickets` (réclamations, délais, gravité, satisfaction), `events` (événement en cours ou à venir du client), `companies` et `contacts` (qui est le client, qui est son KAM).
   - **De l'externe :** la boîte email de support et le formulaire, Gemini (comprendre et répondre), Slack et SMS (astreinte), le planning d'astreinte des opérations.
4. **Comment on sait que ça marche.**
   - **Dans 3 mois :** 100 % des réclamations ont une réponse en moins de 15 minutes, les urgences sont toutes escaladées, et la satisfaction est au moins à 8 sur 10.
   - **Ce qu'on aura généré :** des renouvellements protégés. Un grand compte représente 150 000 euros à 1,5 million d'euros de chiffre d'affaires par an.
   - **Tolérance zéro :** aucune promesse d'argent sans validation.

**Où on le voit :** page « Support » du front (à construire cet après-midi).

```sql
-- Le dashboard du support : délai de première réponse, urgences escaladées à temps, satisfaction (30 derniers jours)
select round(percentile_cont(0.5) within group (order by extract(epoch from first_response_at - received_at) / 60)::numeric, 1) as delai_median_min,
       round(100.0 * count(*) filter (where extract(epoch from first_response_at - received_at) <= 900) / nullif(count(*), 0), 1) as sous_15_min_pct,
       round(100.0 * count(*) filter (where severity = 'urgent' and escalation = 'astreinte' and escalated_at - received_at <= interval '15 minutes')
             / nullif(count(*) filter (where severity = 'urgent'), 0), 1) as urgences_escaladees_pct,
       round(avg(csat), 1) as csat_moyen
from support_tickets where received_at >= now() - interval '30 days';
```

**Le détail :** la fiche complète, avec le prompt, les règles d'escalade et les 10 réclamations de test : `livrables/agents/agent-3-reclamations.md`.

---

## Agent 4 : compte rendu et mise à jour du CRM

**Owner :** Maxim Duprat (mduprat@eugeniaschool.com) · **Bénéficiaires :**
- les **sales** : le compte rendu, la prochaine action et l'email de suivi sont écrits pour eux ;
- le **head of sales** : son pipeline devient fiable ;
- le **CEO** : la prévision de signature est juste ;
- les **agents 1 et 2** : ils travaillent sur des données à jour.

1. **Le problème.** Après un rendez-vous, le commercial ne met pas le CRM à jour et oublie de relancer : c'est le « problème humain » cité par l'intervenant. Des deals meurent en silence : 20 % des deals ouverts n'ont aucune activité depuis 45 jours (données d'exemple).
2. **L'agent et la métrique.** On crée un agent qui transforme les notes ou la transcription d'un rendez-vous en compte rendu dans le CRM, avec une prochaine action datée et un email de suivi prêt. Chaque matin, il rappelle les deals qui dorment. Il améliore :
   - la **part des deals sans activité depuis 45 jours** (de 20 % vers moins de 5 %) ;
   - grâce à la **part des rendez-vous avec une prochaine action datée** (cible : au moins 90 %).
   La qualité se mesure à la part des comptes rendus validés sans correction (cible : au moins 70 %).
3. **Les données.**
   - **Du CRM :** `activities` (comptes rendus, prochaines actions), `deals` (étape, montant, probabilité), `contacts`, `companies`, `agent_actions` (validations).
   - **De l'externe :** les notes du commercial (commande Slack ou formulaire), les transcriptions de réunion (Drive, en option), Gemini (extraire et rédiger), Slack (validation), Gmail (brouillon de suivi).
4. **Comment on sait que ça marche.**
   - **Dans 3 mois :** moins de 5 % de deals ouverts sans activité depuis 45 jours, et au moins 90 % des rendez-vous avec une prochaine action datée.
   - **Ce qu'on aura généré :** la valeur pondérée des deals dormants remise en mouvement. Elle se mesure dans le CRM (requête ci-dessous).

**Où on le voit :** page « Pipeline » du front, bloc « Deals qui dorment ».

```sql
-- Le dashboard du pipeline : deals ouverts sans activité depuis 45 jours, et la valeur pondérée en jeu
select count(*) as deals_dormants, round(sum(d.amount * d.probability)) as valeur_ponderee_en_jeu
from deals d where d.stage not in ('gagné', 'perdu')
  and not exists (select 1 from activities a where a.deal_id = d.deal_id and a.occurred_at >= now() - interval '45 days');
```

**Le détail :** la fiche complète, avec le prompt, le workflow et les 10 cas de test : `livrables/agents/agent-4-compte-rendu.md`.

---

## Workflow : scoring des leads (n8n)

**Owner :** [prénom nom, email] · **Bénéficiaires :**
- les **sales** : ils savent qui appeler en premier, et pourquoi ;
- le **marketing** : il voit la qualité des leads par source ;
- l'**agent 2** : il s'appuie sur la note pour répondre et router.

1. **Le problème.** Les commerciaux ne savent pas quels leads appeler en premier. Ils courent après de mauvais profils (un développeur dans un grand groupe, une adresse gmail) pendant que les bons attendent.
2. **Le workflow et la métrique.** On crée un workflow qui note chaque lead : fit (la bonne personne dans la bonne entreprise) et intent (le bon moment). Gemini classe le poste, le secteur et la source ; le code applique le barème du README ; la base trie P1, P2, P3, P4. Il améliore la **conversion des leads P1** : le temps commercial va aux leads qui signent.
3. **Les données.**
   - **Du CRM :** `leads` (poste, entreprise, effectif, indice, pays, source, statut, date de création), `scoring_rules` (barème modifiable).
   - **De l'externe :** Gemini (classer le poste, le secteur et la source). Clay plus tard, pour confirmer le secteur.
4. **Comment on sait que ça marche.**
   - **Dans 3 mois :** les P1 convertissent au moins 2 fois mieux que les P3 et les P4, et 95 % des P1 sont rappelés en moins d'une heure.
   - **Si ce n'est pas le cas :** on déplace le seuil de 60 ou les points du barème.
   - **Ce qu'on aura généré :** le même nombre de commerciaux signe plus, parce qu'ils appellent d'abord les P1.

**Où on le voit :** page « Leads » du front, et vue `v_leads_tries`.

```sql
-- Le dashboard du scoring : conversion et rappel en moins d'une heure, par priorité
select priority, count(*) as leads,
       round(100.0 * count(*) filter (where status in ('qualifié', 'converti')) / nullif(count(*), 0), 1) as conversion_pct,
       round(100.0 * count(*) filter (where first_response_at - created_at <= interval '1 hour') / nullif(count(*), 0), 1) as rappeles_sous_1h_pct
from leads where lead_score is not null group by 1 order by 1;
```

**Le détail :**
- le barème expliqué : section « Le scoring des leads » du `README.md` ;
- le guide du workflow : `livrables/n8n/README.md` ;
- le code : `livrables/n8n/scoring-leads.js`.
