# Notes de cours : ce que l'encadrant a dit

Cours « CRM for Revenue », Eugenia School. Notes reconstituées à partir des transcriptions collées par l'utilisateur.
Ce sont des consignes : elles priment sur nos préférences, sauf si l'utilisateur dit le contraire.

## Le programme de la semaine

| Jour | Thème | Livrable |
|---|---|---|
| Lundi 7 décembre 2026 | Comprendre le business (« Day 1 - Understand the business ») | Problèmes business, métriques, données nécessaires, comment on sait que ça marche |
| Mardi 8 décembre | Construire le CRM | Un CRM qui calcule les métriques du lundi |
| Mercredi 9 décembre | Construire les agents IA et les automatisations | Des agents qui bouchent les fuites, par exemple le routage des leads |
| Vendredi 11 décembre | Slides et pitch | Un pitch court et chiffré |

Consigne transversale : **tout encapsuler dans des skills**, pour que le CRM, les agents et les slides réutilisent les mêmes connaissances.

## Lundi matin : la fiche « Being a CEO »

- **Pose des questions dont la réponse est un chiffre** (« Ask questions that come back as numbers »).
- Quatre familles : **Money** (quels clients rapportent le plus, combien vaut un client sur un an),
  **Pain** (que regardez-vous en premier le lundi, quel chiffre vous a inquiété le mois dernier),
  **Customers** (qui part et quand, combien de temps du premier contact à la signature),
  **Growth** (d'où viennent les meilleurs clients, où irait une embauche de plus demain).
- Pour creuser : demander le chiffre, puis « **depuis quand ?** », puis **une seule fois** « **pourquoi ?** ». Noter la source de chaque réponse.
- À éviter : les questions sur les outils, les questions fermées (oui / non), les questions qui soufflent la réponse.

Le kit complet est dans `references/discovery/method.md`.

## Lundi matin : la direction du projet Naboo

- **La métrique, c'est la croissance.** Elle vient de deux endroits :
  - l'**expansion dans les comptes signés** : plus d'équipes et plus d'événements par an dans chaque client ;
  - l'**expansion internationale** : le chiffre d'affaires par pays, avec un focus sur les États-Unis.
- **L'exemple « Apple »** : un grand compte commence avec l'équipe marketing, qui fait un séminaire par an.
  Puis l'équipe revient chaque semestre ou chaque trimestre. Puis les sales, le produit, la tech arrivent. Puis le séminaire annuel de toute l'entreprise.
  C'est du *land & expand* : le même compte rapporte beaucoup plus, sans nouveau coût d'acquisition.
- **La commission** : selon les sources, entre 13 et 17 %. On prend **15 %**, répartis comme chez Airbnb : **10 % payés par le prestataire, 5 % par le client**.
- **Les clients** : 4 000 clients ; un quart du CAC 40 sous contrat exclusif. Il faut calculer ce que rapporte un client en moyenne.
- **La complexité multi-pays** : un groupe a des entités dans plusieurs pays, et chaque pays a ses clients, son chiffre d'affaires et son coût d'acquisition.
- **La phrase de pitch attendue** : « Nous prenons 15 % sur chaque réservation. Nous avons 4 000 clients. Nous voulons nous développer aux États-Unis.
  Un client américain nous coûte 2 000 euros à acquérir et nous rapporte 5 000 euros par an. Avec ce plan, nous pouvons viser tel chiffre d'affaires l'an prochain. »
  Le CAC de 2 000 euros et le revenu de 5 000 euros sont **l'exemple de l'encadrant**, donc des hypothèses de travail.

## Lundi après-midi : la baignoire et les fuites

- **L'image de la baignoire qui fuit** : ouvrir plus grand le robinet (plus d'acquisition) ne sert à rien si la baignoire est trouée.
- **Les fuites existent à chaque étape du funnel**, pas seulement après la vente :
  - acquisition : on ne sait pas d'où viennent les leads ni qui en est responsable ;
  - première réponse : on répond trop tard ;
  - qualification : on ne vérifie pas que le contact correspond au persona (par exemple un CFO pour un contrat-cadre) ;
  - pipeline : les opportunités ne sont pas suivies ;
  - onboarding : après la signature, le client ne déploie pas l'outil dans ses équipes ;
  - support : les problèmes ne sont pas traités ;
  - renouvellement : le contrat n'est pas renouvelé ;
  - extension : personne n'est chargé d'étendre le compte, par exemple vers un nouveau pays.
- **Chaque étape doit avoir un responsable.** Si personne n'est chargé de l'extension pays, elle n'arrive jamais.
- **La question qui compte après la signature** : « Est-ce qu'ils réservent à nouveau l'année prochaine ? »
  Il faut suivre le déploiement et la pénétration du compte après la signature.
- **Speed to lead** : un lead contacté dans l'heure a environ 7 fois plus de chances d'être qualifié qu'un lead contacté une heure plus tard,
  et beaucoup plus qu'après 24 heures (étude Harvard Business Review, 2011).
- **L'étude Clay** : sur plus de 6 000 entreprises testées avec une demande de démo, deux tiers n'ont jamais répondu,
  96 % n'ont jamais appelé, et les réponses humaines ont mis en moyenne plus d'une journée.
- **Clay** est l'outil de référence du go-to-market pour enrichir les leads et automatiser les workflows.
- Il faut **aligner marketing et sales** : notifications Slack à chaque demande de démo, routage automatique (ce sera le sujet des agents, mercredi).
- **Le RevOps, ce n'est pas embaucher plus de commerciaux, c'est faire mieux avec les mêmes.**
- La même logique s'applique au business d'un freelance.

## Lundi après-midi : l'exemple chiffré de la demande de démo

Exemple inventé par l'intervenant, avec des ordres de grandeur réalistes pour une entreprise comme Naboo :

- 200 demandes de démo par mois (un prospect clique sur le site pour être rappelé) ;
- 70 % traitées dans les 48 heures, ce qui est déjà bien ; donc **30 % traitées après 48 heures** ;
- ces demandes tardives convertissent moins bien : **6 clients perdus par mois** ;
- à 500 euros de revenu mensuel par client, cela fait 3 000 euros de revenu mensuel, soit **36 000 euros de revenu annuel perdus chaque mois**
  (l'intervenant a dit « pratiquement 40 000 euros »).

Message : on peut optimiser l'acquisition autant qu'on veut, si l'exécution est mal gérée, ce sont de vraies pertes de chiffre d'affaires, tous les mois.
Le calcul refait avec les chiffres de Naboo est dans `references/growth/revenue-leaks.md`.

Vocabulaire : l'intervenant a parlé de « churn rate », mais ce n'est pas du churn (perte d'un client déjà signé).
C'est une **perte de conversion** due au délai de réponse.

## Lundi après-midi : le parcours automatisé d'une demande de démo (chez l'intervenant)

1. Le prospect remplit le formulaire « être rappelé ».
2. L'entreprise reçoit le lead : nom, entreprise, poste.
3. Une automatisation cherche la personne sur LinkedIn : est-elle dirigeante (C-level), head of, manager, stagiaire ?
4. L'entreprise du prospect est notée : intéressante ou pas.
5. Le lead est routé selon la région : un prospect en France va au commercial France, un prospect aux États-Unis au commercial États-Unis.
6. En théorie, le commercial rappelle dans l'heure.

Outils cités :

- un outil d'orchestration (le nom est mal transcrit, « NUTEL » : probablement **n8n**, à confirmer) ;
- **Clay** pour l'enrichissement. Clay fait de l'**enrichissement en cascade** : à partir d'un email, il interroge plusieurs fournisseurs
  à la suite (par exemple **Lusha** ou **FullEnrich**) jusqu'à trouver le numéro de téléphone ;
- ces outils sont payés sur le **budget marketing** ;
- ils n'utilisent pas Dust.

**Le vrai problème est humain** : les automatisations tournent, mais le commercial ne rappelle pas toujours,
parce qu'il ne perçoit pas la valeur du lead ou qu'il n'a pas d'objectif sur ce point. « C'est là où nous, on est très mauvais. »

## Lundi, fin de journée : le livrable attendu

À la fin de la journée, l'équipe doit avoir défini :

1. **les problèmes business** de Naboo ;
2. **les métriques** qui mesurent chaque problème ;
3. **les données** nécessaires pour calculer ces métriques ;
4. **comment on sait que ça marche** (la preuve, avant / après).

Ces quatre questions forment le **one-page brief** (slide du cours « Four questions before you build anything », sous-titre « I sign, then you build ») :

| Question | Ce qu'il faut écrire |
|---|---|
| 1. Le problème business | Une phrase avec laquelle le CEO serait d'accord |
| 2. La métrique qui bouge | De quelle valeur, à quelle valeur, pour qui |
| 3. Les données nécessaires | Où elles se trouvent, qui les remplit |
| 4. Comment on sait que ça marche | Le test, écrit avant la construction |

Exemple de la slide (même SaaS inventé que la demande de démo) : les demandes de démo attendent 48 heures et l'entreprise perd environ 6 clients par mois ;
la métrique est le délai de réponse, de 48 heures à moins d'une heure, pour chaque demande entrante ; les données sont l'heure de la demande et de la première réponse,
depuis le formulaire et la boîte mail commerciale, et personne ne note les réponses aujourd'hui ; le test : 10 demandes, 9 routées vers le bon commercial et traitées en moins d'une heure.

Le principe : le CEO signe la page, **puis** on construit. Les 7 briefs de Naboo sont dans `references/briefs/one-page-briefs.md`.
