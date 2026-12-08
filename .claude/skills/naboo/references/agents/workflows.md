# Workflows pas à pas

Trois workflows prêts à construire mercredi, sur le modèle de ce que fait l'entreprise de l'intervenant :
un outil d'orchestration (n8n ou équivalent : Make, Zapier), Clay pour l'enrichissement, Slack pour les alertes,
le CRM de `references/crm/` comme base, et un modèle de langage pour rédiger.

---

## Workflow 1 : speed to lead (demande de démo → rappel dans l'heure)

Deux fichiers prêts à l'emploi :

- `scripts/lead_router.py` : les règles de score et de routage en Python, avec le test du brief 1
  (`python3 scripts/lead_router.py test` : 10 demandes de test, seuil de 9 routées correctement ; résultat actuel : 10 sur 10).
- `assets/n8n-speed-to-lead.json` : le workflow complet à importer dans n8n (18 nœuds). Le nœud « Score et routage » contient les mêmes règles en JavaScript.
  Le code de ce nœud a été exécuté et donne les mêmes résultats que le script Python ; l'import dans n8n reste à faire et à tester.
  À configurer : identifiants Postgres, Slack et SMTP, variable `CLAY_WEBHOOK_URL`, noms des commerciaux.
  Note : Clay fonctionne souvent en asynchrone (une table Clay qui renvoie le résultat vers un second webhook) ; adapte le nœud « Enrichir avec Clay » à votre compte.

### Les étapes (nœuds n8n)

| # | Nœud | Ce qu'il fait | Écrit dans le CRM |
|---|---|---|---|
| 1 | Webhook | Reçoit le formulaire : nom, email, entreprise, pays, besoin | — |
| 2 | Postgres : insert | Crée le lead avec `received_at = now()`, canal, source | `leads` |
| 3 | Postgres : select | L'entreprise est-elle déjà un groupe client ? sous contrat ? | — |
| 4 | Clay (webhook d'une table Clay, ou requête HTTP) | Enrichit : poste, niveau, taille, secteur, LinkedIn ; téléphone en cascade (Lusha, FullEnrich…) | `seniority`, `in_persona`, `phone_found`, `enrichment_provider` |
| 5 | Code | Calcule le score et le potentiel annuel (règles ci-dessous) | `score`, `estimated_annual_revenue` |
| 6 | Code | Choisit la région et le propriétaire (règles ci-dessous) | `routing_region`, `owner_id`, `assigned_at` |
| 7 | Email | Envoie la réponse automatique avec un lien de prise de rendez-vous | `first_response_at`, `first_response_mode = 'email automatique'` |
| 8 | Slack | Poste l'alerte dans le canal de la région, et mentionne le propriétaire | `agent_actions` |
| 9 | Wait 30 minutes, puis Postgres : select | Le lead a-t-il été appelé (`called_at`) ? | — |
| 10 | Slack (si non) | Relance le propriétaire en message direct | `agent_actions` |
| 11 | Wait 30 minutes, puis Postgres : select | Toujours pas d'appel ? | — |
| 12 | Slack (si non) | Escalade au responsable pays | `agent_actions` |

Note : l'email automatique compte comme première réponse pour le KPI « délai de première réponse ».
Suis aussi le **délai d'appel** (`called_at`), car c'est l'appel humain qui fait la différence (96 % des entreprises n'appellent jamais).

### Les règles de score (0 à 100)

| Critère | Points |
|---|---|
| Niveau : dirigeant (C-level) | 30 |
| Niveau : head of | 25 |
| Niveau : manager | 15 |
| Niveau : stagiaire ou étudiant | 0 |
| Dans le persona (achats, CFO, RH, office manager, communication, marketing, chef d'équipe) | 20 |
| Taille : plus de 5 000 salariés | 30 |
| Taille : 1 000 à 5 000 | 20 |
| Taille : 250 à 1 000 | 10 |
| Taille : moins de 250 | 5 |
| Pays prioritaire (États-Unis, Royaume-Uni, Allemagne) | 10 |
| Groupe déjà client ou sous contrat | 10 |
| Email personnel (gmail, outlook…) | −20 |

Score plafonné entre 0 et 100. Trois niveaux d'action :

- **70 et plus (chaud)** : appel dans l'heure, obligatoire.
- **40 à 69 (tiède)** : email automatique, puis appel dans la journée.
- **moins de 40 (froid)** : email automatique et contenu de suivi ; un humain vérifie chaque semaine qu'aucun bon lead n'a été mal noté.

### Le potentiel annuel affiché

| Segment estimé | Potentiel annuel de chiffre d'affaires |
|---|---|
| PME | 4 250 euros (5 000 euros aux États-Unis) |
| ETI | 12 000 euros |
| Grand compte | 150 000 euros |
| CAC 40 ou équivalent | 500 000 euros |

Ces valeurs sont des hypothèses de travail tirées des unit economics. Remplace-les par les vraies moyennes du CRM dès qu'elles existent.

### Les règles de routage

| Pays du prospect | Région | Canal Slack |
|---|---|---|
| France, Belgique, Suisse romande, Luxembourg | France | `#leads-france` |
| Royaume-Uni, Irlande | Royaume-Uni | `#leads-uk` |
| Allemagne, Autriche, Suisse alémanique | Allemagne | `#leads-dach` |
| Espagne, Italie, Pays-Bas, autres pays d'Europe | Europe | `#leads-europe` |
| États-Unis, Canada | Amérique du Nord | `#leads-north-america` |

1. Si le groupe a déjà un contrat-cadre : le lead va à son **key account manager**, toujours.
2. Sinon : le commercial (SDR) de la région, **à tour de rôle**, parmi ceux qui sont disponibles.
3. Si aucun commercial n'est disponible : le responsable pays.
4. Jamais de lead sans propriétaire.

### L'alerte Slack type

```
🔥 Nouveau lead chaud — potentiel 150 000 euros par an
Entreprise : [nom] · [secteur] · [effectif] salariés · [pays]
Contact : [prénom nom], [poste] (head of) — dans le persona
Besoin : séminaire de 80 personnes en mars, région Lyon
Déjà client : non
Score : 82/100 · Téléphone trouvé : oui
Propriétaire : @[commercial] — à appeler avant [heure + 1 h]
```

Le potentiel en euros vient **en premier** : c'est ce qui donne au commercial une raison de rappeler vite.

### Ce qu'on mesure

Requêtes 7 et 8 du CRM, chaque semaine : délai moyen, part en moins d'une heure, part après 48 heures, part sans propriétaire,
part appelée, chiffre d'affaires perdu. Cible : moins de 5 % des leads traités après 48 heures.

---

## Workflow 2 : relance des équipes

| # | Nœud | Ce qu'il fait |
|---|---|---|
| 1 | Planning (chaque lundi à 7 heures) | Démarre le workflow |
| 2 | Postgres : select | Équipes dont le prochain événement attendu tombe dans 60 jours ou est dépassé (`v_team_next_event`, requête 5) |
| 3 | Postgres : select | Pour chaque équipe : derniers lieux, budget par personne, satisfaction, contact organisateur |
| 4 | Filtre | Exclut les équipes avec une mauvaise satisfaction (moins de 3,5) : elles partent en escalade au key account manager |
| 5 | Modèle de langage | Rédige un message court et deux idées de lieux dans le budget habituel |
| 6 | Postgres : insert | Écrit la proposition dans `agent_actions` (statut « à valider ») |
| 7 | Slack | Envoie à l'event manager la liste des messages à valider |
| 8 | Après validation | Envoie l'email ; crée une tâche de suivi à 10 jours |

Prompt du modèle de langage (à adapter) :

```
Tu écris pour Naboo à l'organisateur d'une équipe cliente.
Équipe : [département] de [groupe], [effectif] personnes.
Dernier séminaire : [date], [lieu], satisfaction [note]/5, budget [montant] euros par personne.
Fréquence habituelle : [fréquence]. Prochain séminaire attendu : [date].
Écris un message de 4 phrases maximum, en [langue], qui propose de préparer le prochain séminaire,
avec deux idées de lieux dans le même budget. Ton chaleureux et professionnel. Pas de promesse de prix.
```

---

## Workflow 3 : alerte d'onboarding

| # | Nœud | Ce qu'il fait |
|---|---|---|
| 1 | Planning (chaque lundi) | Démarre le workflow |
| 2 | Postgres : select | Contrats signés sans événement à 30, 60 ou 90 jours, ou avec moins de 3 équipes actives à 90 jours (requête 9) |
| 3 | Modèle de langage | Propose un plan de déploiement : équipes à activer en premier, contacts, premier événement à viser |
| 4 | Postgres : insert | Écrit le plan dans `agent_actions` |
| 5 | Slack | Alerte le key account manager ; à 90 jours, copie au head of sales |

---

## Les pièges à éviter

- **Automatiser sans propriétaire** : une alerte Slack que personne n'est chargé de traiter ne bouche aucune fuite.
- **Oublier l'humain** : sans potentiel en euros, sans objectif et sans escalade, les commerciaux ne rappellent pas.
- **Ne pas mesurer** : sans heure de réception et heure de réponse dans le CRM, impossible de prouver l'effet de l'agent.
- **Enrichir sans limite** : chaque requête Clay, Lusha ou FullEnrich coûte ; suis le budget d'enrichissement par lead converti.
