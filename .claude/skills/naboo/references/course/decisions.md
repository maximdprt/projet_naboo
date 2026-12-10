# Journal des décisions et rôles du groupe

Ce qui est décidé ici ne se rediscute pas sans une nouvelle ligne datée. Ajoute les décisions les plus récentes en haut du tableau.

## Les décisions

| Date | Décision | Pourquoi | Qui a décidé | Où c'est appliqué |
|---|---|---|---|---|
| 10 décembre 2026 | L'horizon du ×10 passe à 2027 : 170 millions d'euros en 2027 (avant : vers 2028) | Message du pitch de vendredi ; plus ambitieux que l'objectif de Naboo (environ ×7,5 en 2027) | Maxim Duprat | `references/growth/pari.md`, `SKILL.md`, slides `/pitch` |
| 10 décembre 2026 | `schema.sql` à la racine devient le schéma réel de la base Supabase ; le modèle de départ reste dans `assets/schema.sql` | Le prof demande le schéma du CRM construit ; la copie du modèle n'avait ni le scoring, ni les réclamations, ni le studio | Maxim Duprat | `schema.sql`, `tests/check_skill.py` |
| 8 décembre 2026 | Le pari : 405 cibles (540 entreprises du CAC 40 et du S&P 500, moins 135 déjà clientes), et non 430 | Calcul refait à la demande du récap ; liste dans `assets/cibles-indices.csv` | Groupe (à valider) | `references/growth/pari.md` |
| 8 décembre 2026 | Le ×10 part de 17 millions d'euros (2025) : objectif 170 millions d'euros, vers 2028 | Seul chiffre public ; Naboo vise environ ×7,5 en 2027 | Groupe (à valider) | `references/growth/pari.md` |
| 8 décembre 2026 | On garde 15 % de commission malgré le conflit des sources (17 % contre 6 %) | Hypothèse fixée avec l'encadrant ; 6 % est sans doute la seule part client | Groupe | partout |
| 8 décembre 2026 | Outils de la semaine : CRM sur Google Sheet puis Supabase ; agents dans n8n avec Gemini ou Mistral ; Claude reste l'assistant du repo | Récap du lundi | Encadrant | `references/crm/build-guide.md`, `references/agents/architecture.md` |
| 8 décembre 2026 | Deux agents livrés : l'agent revenue (brief 1, speed to lead) et l'agent ops (brief 8, réclamation client à 2 heures du matin) | Programme de mercredi ; questions du CEO de mercredi et jeudi | Groupe (à valider) | `docs/` |
| 7 décembre 2026 | Un seul skill `naboo` pour tout le groupe, dans le dépôt GitHub `projet_naboo` | Que tout le monde travaille avec le même contexte | Groupe | tout le dépôt |
| 7 décembre 2026 | Rien ne se construit sans one-page brief signé | Méthode du cours : « je signe, puis tu construis » | Encadrant | `references/briefs/one-page-briefs.md` |
| 7 décembre 2026 | Le brief 1 (demandes traitées trop tard) est le premier à construire | Le plus rapide à prouver ; sujet des agents de mercredi ; exemple de la slide du cours | Groupe | CRM, agent speed to lead |
| 7 décembre 2026 | Rythme 2026 estimé à environ 35 millions d'euros par an | 300 millions de dollars d'événements gérés annoncés en octobre 2026, moins pro-ven, × 15 % | Groupe (estimation) | `references/business/unit-economics.md` |
| 7 décembre 2026 | Commission de 15 % = 10 % prestataire + 5 % client | Les sources donnent 13 à 17 % ; modèle à double commission comme Airbnb | Encadrant | partout |
| 7 décembre 2026 | La métrique est la croissance du chiffre d'affaires, portée par l'expansion des comptes et l'ouverture de pays | Ce que vise Naboo (x3 par an) ; demandé par l'encadrant | Encadrant | `references/growth/growth-model.md` |
| 7 décembre 2026 | Focus pays du pitch : les États-Unis, avec un CAC de 2 000 euros et 5 000 euros par client et par an | Exemple de l'encadrant ; priorité 2027 de Naboo | Encadrant | `references/growth/countries.md` |
| 7 décembre 2026 | Montants en toutes lettres, tout en français, phrases courtes | Préférence de l'équipe et lisibilité | Groupe | partout |

## Les questions ouvertes

| Question | Ce qui bloque | Qui s'en occupe | Échéance |
|---|---|---|---|
| Les 300 millions de dollars annoncés en octobre 2026 sont-ils un volume annuel réservé ? | Conditionne l'estimation 2026 | [membre] | avant vendredi |
| Quel CRM et quels outils Naboo utilise-t-il vraiment ? | Contexte pour la démo (on construit dans Supabase quoi qu'il arrive) | [membre] | mardi |
| Combien de groupes du CAC 40 et du S&P 500 sont clients, et dans combien de pays ? | Le quart du S&P 500 n'est pas sourcé | [membre] | jeudi |
| Quelle est la source de 2024 qui donne 6 % de commission ? | Conflit de sources signalé par le récap | [membre] | jeudi |

## Les rôles dans le groupe

| Membre | Rôle pour la semaine | Briefs suivis |
|---|---|---|
| [nom] | Joue le CEO de Naboo : signe les briefs | tous |
| [nom] | CRM (mardi) | 2, 3, 4 |
| [nom] | Agent revenue (mercredi matin) : responsable, métrique, 10 cas | 1 |
| [nom] | Agent ops (mercredi après-midi) : responsable, métrique, 10 cas | 8 |
| [nom] | Pitch et slides (vendredi) | tous |
| [nom] | Gardien du skill : relit les pull requests et le `CHANGELOG.md` | — |
