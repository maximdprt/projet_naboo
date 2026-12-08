# Modèle de données du CRM Naboo

Modèle proposé par l'équipe, à confronter aux exports réels de Naboo. Le code SQL complet est dans `assets/schema.sql`.

## Les trois niveaux de client

Un client de Naboo n'est pas une seule ligne :

- le **groupe** (exemple « Apple ») signe le contrat-cadre ;
- ses **entités** sont ses filiales par pays : c'est le niveau qui donne le chiffre d'affaires par pays ;
- ses **équipes** (marketing, sales, produit…) réservent les séminaires : c'est le niveau qui mesure l'expansion.

Sans le niveau équipe, impossible de mesurer l'expansion. Sans le niveau pays, impossible de piloter l'international.

### Un groupe, ses filiales, ses pays, ses décideurs (le pari)

Le modèle « une entreprise = un pays » du pari se lit ainsi :

- **groups** : le groupe (ex. Danone). Un seul responsable de la relation (`kam_id`), son indice boursier, s'il est une cible.
- **entities** : une ligne par pays où le groupe est présent (Danone France, Danone États-Unis…). C'est l'unité du chiffre d'affaires par pays.
- **contacts** : rattachés à une entité. `is_decision_maker` marque qui décide dans ce pays (souvent les achats).
- **framework_contracts** : le contrat du groupe, avec la liste des pays couverts.

Ainsi, le CRM répond aux trois questions du récap : quel groupe cibler (requête 15), dans quel pays (entités à ouvrir),
qui décide (contacts décideurs). Détail : `references/growth/pari.md`.

## Relations

```
team_members (équipe Naboo) ── propriétaire de ──► leads, groups (key account manager), teams, contrats, opportunités

groups 1──n entities 1──n teams
groups 1──n framework_contracts
entities 1──n contacts
leads ──► groups (si l'entreprise est connue ou une fois convertie)
groups 1──n opportunities (appel d'offres, nouveau compte, expansion équipe, expansion pays, renouvellement)
teams 1──n briefs 1──n quotes
groups / entities / teams 1──n events n──n suppliers (via booking_lines)
events 0──n disputes
acquisition_costs : un enregistrement par pays et par mois (pour le CAC)
off_platform_spend : dépenses hors contrat estimées par groupe
agent_actions : journal des agents IA
```

## Les tables

| Table | Rôle | Champs clés |
|---|---|---|
| **team_members** | L'équipe Naboo : chaque étape a un propriétaire | nom, rôle (SDR, account executive, key account manager, event manager, responsable pays…), région, compte Slack |
| **leads** | Demandes entrantes (étapes 1 à 3) | heure de réception, canal (demande de démo, brief, formulaire, salon, signal), source, entreprise, contact, poste, **niveau** (dirigeant, head of, manager, stagiaire), **dans le persona**, téléphone trouvé, fournisseur d'enrichissement, **score**, **potentiel annuel en euros**, pays, région de routage, **propriétaire**, heure d'attribution, **heure de première réponse**, mode de réponse, heure d'appel, statut |
| **groups** | Le client au niveau du groupe | nom, secteur, pays du siège, segment (CAC 40, grand compte, ETI, PME), statut (prospect, client, sous contrat, perdu), date de première signature, source d'acquisition, key account manager (**le responsable unique de la relation**), **indice** (CAC 40, S&P 500, aucun), **cible du pari** (oui / non) |
| **entities** | Filiales par pays | groupe, **pays**, nom, date d'ouverture, statut (active, à ouvrir) |
| **teams** | Équipes qui réservent | entité, département, effectif, **fréquence attendue** (trimestriel, semestriel, annuel), **dernier événement**, statut (à ouvrir, active, récurrente, à relancer, inactive), propriétaire |
| **contacts** | Personnes chez le client | entité, équipe, rôle (achats, CFO, organisateur, chef d'équipe, finance), niveau, **décideur** (oui / non), premier et dernier événement |
| **framework_contracts** | Contrats-cadres | groupe, début, fin, exclusif, **budget annuel confié**, pays couverts, statut de renouvellement, **date du premier contact de renouvellement**, propriétaire |
| **opportunities** | Tout ce qui peut rapporter | groupe, lead d'origine, **type**, pays, entité, équipe, montant annuel potentiel, étape, **probabilité**, date de clôture prévue, **dernière activité**, résultat, raison de perte, concurrent, propriétaire |
| **briefs** | Demandes d'événement | équipe, contact, heure de réception, participants, jours, ville, pays, budget, **heure du premier devis** |
| **quotes** | Devis | brief, montant, version, généré par IA, statut |
| **events** | Le revenu | groupe, entité, équipe, **pays de l'entité**, pays du lieu, date, participants, jours, type, **volume**, taux prestataire (10 %), taux client (5 %), **commission prestataire, frais client et chiffre d'affaires calculés par la base**, statut, nombre de modifications, satisfaction |
| **suppliers** | Prestataires | nom, type, pays, ville, statut, commission négociée, note qualité |
| **booking_lines** | Ce que chaque prestataire fournit sur un événement | événement, prestataire, type, montant, taux de commission, **échéance**, **date de paiement** |
| **disputes** | Litiges | événement, origine (client, prestataire), motif, montant, ouverture, résolution |
| **acquisition_costs** | Pour le CAC par pays | pays, mois, coûts commerciaux, coûts marketing, nouveaux clients |
| **off_platform_spend** | Dépenses hors contrat | groupe, entité, période, montant, catégorie, source |
| **agent_actions** | Journal des agents | agent, date, groupe, équipe, lead, action, statut (à valider, validée, refusée, envoyée), validé par, événement obtenu, chiffre d'affaires obtenu |

Deux vues SQL sont fournies : `v_team_next_event` (prochain événement attendu par équipe) et `v_lead_speed` (délai de réponse de chaque lead).

## Les pipelines

**0. Leads** (étapes 1 à 3 de la baignoire)
Lead reçu → Routé vers un propriétaire (immédiat) → Première réponse (moins d'une heure) → Qualifié (persona) → Opportunité créée

**1. Appels d'offres et nouveaux comptes** (moteur 2, par pays)
Prospect → Premier rendez-vous achats → Appel d'offres reçu → Réponse envoyée → Short-list → Contrat signé → Premier événement livré

**2. Événement** (le revenu)
Brief reçu → Devis envoyé → Devis accepté → Prestataires confirmés → Livré → Facturé au client → Prestataires payés → Satisfaction reçue

**3. Expansion de compte** (moteur 1)
Équipe identifiée → Chef d'équipe contacté → Premier brief → Premier événement → Récurrence atteinte
Même logique pour une **filiale ou un pays** du groupe : Entité identifiée → Achats locaux rencontrés → Ajout au contrat-cadre → Premier événement

**4. Cycle de vie d'une équipe**
À ouvrir → Active (premier événement) → Récurrente (au moins 2 événements sur 12 mois) → À relancer (prochain événement attendu dépassé) → Inactive (plus de 12 mois)

**5. Renouvellement**
Échéance à 6 mois → Bilan chiffré envoyé → Négociation → Renouvelé ou perdu (avec concurrent et raison)

## Correspondance avec les outils

| Concept | Salesforce | HubSpot | Supabase / Postgres |
|---|---|---|---|
| Groupe et entités | Account avec hiérarchie parent / enfant | Company avec associations parent / enfant | `groups`, `entities` |
| Équipe | Objet personnalisé `Team__c` | Objet personnalisé | `teams` |
| Contact | Contact | Contact | `contacts` |
| Lead | Lead | Contact avec statut de lead, ou objet Lead | `leads` |
| Contrat-cadre | Contract | Objet personnalisé | `framework_contracts` |
| Opportunité | Opportunity (un type d'enregistrement par type) | Deal (un pipeline par type) | `opportunities` |
| Brief et devis | Objet personnalisé ou Quote | Deal (pipeline événement) et Quote | `briefs`, `quotes` |
| Événement | Objet personnalisé `Event__c` | Objet personnalisé | `events` |
| Prestataire | Account (type prestataire) | Company (type prestataire) | `suppliers` |
| Litige | Case | Ticket | `disputes` |
| Propriétaire | User | User (owner) | `team_members` |

Dans HubSpot ou Salesforce, les champs calculés (commission, chiffre d'affaires) deviennent des champs formule ou des propriétés calculées.

## Règles de saisie

- **Champs obligatoires** : propriétaire sur chaque lead, compte, équipe, contrat et opportunité ; pays sur chaque entité et événement ;
  heure de réception sur chaque lead. Un propriétaire vide est une fuite.
- **Le statut d'une équipe se calcule** à partir de ses événements, il ne se saisit pas à la main.
- **Le chiffre d'affaires se calcule** à partir du volume et des taux, il ne se saisit pas.
- **Données personnelles** : organisateurs et participants sont des personnes réelles ; ne stocke que l'utile, jamais de données de paiement.
