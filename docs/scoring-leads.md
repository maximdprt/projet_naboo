# Le scoring des leads de Naboo

Version du 8 décembre 2026 (17 h). Le scoring est fait par un workflow n8n : Gemini classe, le code compte, la base trie.

- **Le barème, critère par critère, avec pourquoi ces points :** section « Le scoring des leads » du `README.md` à la racine du dépôt.
- **Le guide pour construire le workflow :** `livrables/n8n/README.md`.
- **Le code du calcul :** `livrables/n8n/scoring-leads.js`, avec 15 tests (`scoring-leads.test.js`).
- **La base :** `livrables/supabase/11-scoring-par-n8n.sql`, avec 7 tests (`livrables/supabase/tests-scoring.sql`).

## 1. Ce que produit le scoring

Trois colonnes de la table `leads`, remplies par le workflow :

| Colonne | Contenu |
|---|---|
| `lead_score` | Note sur 100 : moyenne du fit et de l'intent. Vide tant que le lead n'est pas noté. |
| `priority` | P1 à appeler cette semaine, P2 à nurturer, P3 piège, P4 ne pas contacter. |
| `score_reason` | Pourquoi : la case, le fit et l'intent sur 100, le détail des points et l'analyse de Gemini. |

La vue `v_leads_tries` classe tous les leads par priorité (P1, P2, P3, P4), puis par note décroissante. `v_leads_chauds` fait de même pour les leads actifs, avec un rang par région.

## 2. Les deux questions du cours

| | Fit | Intent |
|---|---|---|
| La question | La bonne personne, dans la bonne entreprise ? | Le bon moment ? |
| Les critères | Poste 35, taille du groupe 25, CAC 40 ou S&P 500 15, secteur 10, multinational 15, pays non couvert moins 20 | Source 50, fraîcheur 25, comité d'achat 15, engagement 10 |
| Ce que ça évite | Passer du temps sur quelqu'un qui ne décidera jamais | Appeler un groupe parfait qui n'a aucun projet |

Seuil : 60 sur chaque axe. Fit et intent forts : P1. Fit seul : P2. Intent seul : P3, un piège. Aucun : P4.

Garde-fous :
- email personnel : fit plafonné à 40 ;
- doublon (même entreprise et même téléphone ou email, ou « doublon » dans `data_issues`) : P4.

## 3. Pourquoi Gemini classe et ne compte pas

- Un LLM additionne mal, et deux passages donneraient deux notes différentes. Le barème doit donner le même résultat à chaque fois et s'expliquer point par point.
- Gemini fait ce que le code ne sait pas faire :
  - ranger un poste écrit librement dans la bonne case ;
  - deviner le secteur d'après le nom de l'entreprise ;
  - reconnaître une source mal écrite et une adresse personnelle ;
  - écrire une phrase d'analyse.
- Il répond en sortie structurée, avec des listes fermées tirées de la table `scoring_rules` : il ne peut pas inventer une catégorie.

## 4. Exemples (même barème)

| Lead | Fit | Intent | Case | Pourquoi |
|---|---|---|---|---|
| Caleb Ramirez, Head of People, Arvèle Télécom (filiale US) | 88 | 85 | P1 | Décideur, grand groupe du CAC 40, télécom, contact en filiale ; demande entrante reçue aujourd'hui, un collègue aussi en contact. |
| Caleb Shaw, Head of People, Solenne Logistique (filiale US) | 89 | 45 | P2 | Le contact parfait, mais c'est nous qui l'avons contacté sur LinkedIn. À nourrir par email. |
| Romain Clément, Développeur, Havrin Matériaux | 44 | 85 | P3 | Grand groupe et demande entrante, mais un développeur ne réserve pas de séminaires. |
| Megan Doyle, Head of People, Fairhaven Logistics | 40 | 85 | P3 | Le poste idéal, mais une adresse hotmail : identité à vérifier. |
| Éli Marchand, Office Manager, Kélys Énergie | — | — | P4 | Doublon d'Élise Marchand (même téléphone). On traite Élise. |

Sur les 105 leads, le même barème donnait 48 P1, 19 P2, 29 P3 et 9 P4. Le premier passage de n8n doit donner un ordre de grandeur proche ; les chiffres bougent avec la fraîcheur et le classement des secteurs par Gemini.

## 5. Limites

- **La fraîcheur** est la même pour tous : les leads ont été importés le même jour. Le nombre de P1 baissera dans les jours qui viennent.
- **Les effectifs** viennent du fichier importé, sans source vérifiée.
- **Le secteur** est deviné par Gemini d'après le nom de l'entreprise : à confirmer avec Clay.
- **Le seuil de 60** est un choix de départ. Après un mois, on comparera le taux de conversion de chaque case.
