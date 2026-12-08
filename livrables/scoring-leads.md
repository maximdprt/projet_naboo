# Le scoring des leads de Naboo

Version du 8 décembre 2026. Construit à partir du cours de Léo (mardi après-midi) et appliqué dans Supabase (`livrables/supabase/07` puis `08`).

**En une phrase :** chaque lead reçoit deux notes sur 100, le fit (est-ce la bonne personne dans la bonne entreprise ?) et l'intent (est-ce le bon moment ?). Les deux notes le rangent dans une des quatre cases, et chaque case dit au commercial quoi faire.

## 1. Les deux questions

| | Fit | Intent |
|---|---|---|
| La question | La bonne personne, dans la bonne entreprise ? | Le bon moment ? |
| Ce qu'on regarde | Poste, taille du groupe, indice boursier, filiale, pays | Source du lead, fraîcheur, plusieurs personnes de la même entreprise |
| Ce que ça évite | Passer du temps sur quelqu'un qui ne décidera jamais | Appeler un groupe parfait qui n'a aucun projet |

**Notre client idéal (ICP)** : un grand groupe du CAC 40 ou du S&P 500 qui organise beaucoup de séminaires, dans plusieurs pays. C'est la cible du pari : un contrat multinational signé au niveau du groupe, qui oblige toutes les filiales à réserver via Naboo.

## 2. Le barème du fit (sur 100)

| Critère | Points | Règle |
|---|---|---|
| Poste | 40 maximum | Décide du budget séminaires (DRH, VP Human Resources, Head of People, Director of Employee Experience) : 40. Organise les événements (responsable événementiel, event manager) : 40. Organise au quotidien (office manager, workplace experience, services généraux, travel manager) : 30. Influence le choix (responsable RH, HR business partner) : 20. Hors persona (développeur, comptable, juridique, data) : 0. Poste inconnu : 0, à qualifier. |
| Taille du groupe | 30 maximum | 150 000 salariés et plus : 30. De 75 000 à 149 999 : 25. De 30 000 à 74 999 : 15. Moins de 30 000 : 5. Inconnue : 0. |
| ICP | 20 | Groupe du CAC 40 ou du S&P 500. |
| Contact en filiale | 10 | Le contact travaille dans une filiale (`subsidiary_country`) : c'est la porte d'entrée d'un contrat multinational. |
| Pays non couvert | moins 20 | La région du lead n'est pas un pays où Naboo opère (France, Royaume-Uni, Allemagne, Espagne, Italie, Portugal, Belgique, Pays-Bas, Suisse, Irlande, États-Unis, Canada). |

Les points des postes sont dans la table `scoring_rules` (colonne `persona` pour le rôle). On les change sans toucher au code.

## 3. Le barème de l'intent (sur 100)

| Critère | Points | Règle |
|---|---|---|
| Source | 60 maximum | Demande entrante RH ou formulaire : 60 (il a levé la main). Événement RH : 45. Recommandation d'un client : 40. Signal Clay : 20. Outbound LinkedIn : 15 (c'est nous qui avons écrit). Source manquante : 0. |
| Fraîcheur | 30 maximum | Moins de 24 heures : 30. Moins de 7 jours : 15. Au-delà : 0. Un lead refroidit vite : c'est le speed to lead du cours. |
| Plusieurs personnes de la même entreprise | 10 | Au moins un autre lead actif dans le même groupe (doublons et leads perdus exclus) : le sujet circule en interne. |

## 4. Les garde-fous : les leads douteux restent, mais ne trompent plus personne

Les 16 leads écartés au tri sont revenus dans la table. Ils sont scorés comme les autres, avec ces règles :

| Problème | Règle | Effet |
|---|---|---|
| Email personnel (gmail, yahoo, outlook, orange…) pour quelqu'un qui se dit salarié d'un grand groupe | Fit plafonné à 40 : rien ne prouve qu'il travaille dans ce groupe | Il ne peut pas être P1 ni P2. S'il a une forte intention, c'est un piège : « Vérifier l'identité avant tout effort ». |
| Email mal formé (sans @, avec espace ou accent) | Pas de malus : c'est une faute de frappe, pas une fraude | Canal : téléphone. Action : « Appeler aujourd'hui, corriger l'email pendant l'appel ». |
| Doublon (même entreprise, même téléphone ou même email qu'un lead plus ancien) | P4 d'office, champ `duplicate_of` rempli | « Ne pas appeler : compléter la fiche d'origine ». Éli Marchand (28) est le doublon d'Élise Marchand (54). |
| Poste hors persona | 0 point de poste | Souvent un piège : grosse entreprise, forte intention, mauvaise personne. |

## 5. Les quatre cases et ce que fait le commercial

Seuil : 60 sur 100 pour le fit comme pour l'intent.

| | Intent faible (moins de 60) | Intent fort (60 et plus) |
|---|---|---|
| **Fit fort (60 et plus)** | **P2, à nurturer** : séquence de quatre emails et newsletter. Échéance : sept jours. Canal : email. | **P1, à appeler cette semaine** : appeler dans l'heure si personne n'a répondu. Canal : téléphone. Ensuite, qualifier le besoin, les pays et le décideur du groupe sous deux jours. |
| **Fit faible (moins de 60)** | **P4, ne pas contacter.** Canal : aucun. | **P3, piège : ne pas courir après.** Réponse type, ou demander qui organise les séminaires, ou vérifier l'identité. Pas de temps commercial. |

L'**angle d'approche** (`sales_angle`) dépend du rôle :
- Décideur : viser le contrat-cadre groupe, toutes filiales comprises.
- Organisateur : proposer un premier séminaire clé en main, puis demander qui signe au niveau du groupe.
- Influenceur : obtenir un rendez-vous avec le décideur RH ou achats.
- Hors persona : demander le nom de la personne qui organise les séminaires.
- Contact en filiale : proposer un contrat multinational qui couvre le pays du siège et celui de la filiale.

## 6. Cinq exemples réels de la base

| Lead | Fit | Intent | Case | Pourquoi |
|---|---|---|---|---|
| Caleb Ramirez, Head of People, Arvèle Télécom (filiale US) | 95 | 100 | P1 | Décideur (40), 94 000 salariés (25), CAC 40 (20), filiale (10) ; demande entrante (60), reçue aujourd'hui (30), un collègue a aussi écrit (10). |
| Caleb Shaw, Head of People, Solenne Logistique (filiale US) | 100 | 55 | P2 | Le contact parfait, mais c'est nous qui l'avons contacté sur LinkedIn (15). À nourrir, pas à harceler. |
| Romain Clément, Développeur, Havrin Matériaux | 50 | 100 | P3 | CAC 40 de 248 000 salariés et demande entrante, mais un développeur ne réserve pas de séminaires. |
| Megan Doyle, Head of People, Fairhaven Logistics | 40 | 100 | P3 | Le poste idéal, mais avec une adresse hotmail : identité à vérifier avant tout. |
| Éli Marchand, Office Manager, Kélys Énergie | 80 | 100 | P4 | Doublon d'Élise Marchand (même téléphone). On traite Élise. |

## 7. Les champs de la table `leads`

| Champ | Contenu |
|---|---|
| `fit_score`, `intent_score`, `lead_score` | Les deux notes sur 100 et leur moyenne (pour trier dans une même case). |
| `priority`, `segment` | P1 à P4 et le nom de la case. |
| `score_reason` | Pourquoi ce score, en une phrase. |
| `score_details` | Le détail des points (« poste Head of People (décide du budget séminaires) : +40 ; … »). |
| `persona` | Décideur, organisateur, influenceur, hors persona, à qualifier. |
| `email_valid`, `identity_verified`, `duplicate_of`, `data_issues` | La qualité de la donnée. |
| `best_channel` | Téléphone, email, LinkedIn ou aucun. |
| `next_action`, `next_action_due` | Ce qu'il faut faire, et avant quand. |
| `sales_angle` | Comment parler du contrat multinational à cette personne. |
| `owner_id` | Le responsable, attribué par région : KAM France, KAM États-Unis, KAM Europe. |
| `scored_at` | Date du dernier calcul. |

Le score se recalcule tout seul à chaque lead créé ou modifié. Les autres leads de la même entreprise sont recalculés aussi. L'application reçoit les changements en temps réel.

## 8. Le résultat au 8 décembre 2026 (105 leads)

| Case | Leads |
|---|---|
| P1, à appeler cette semaine | 50 : 30 aux États-Unis, 20 en France |
| P2, à nurturer | 21 |
| P3, piège | 27 |
| P4, ne pas contacter | 7 (dont 1 doublon) |

Rôles : 51 organisateurs, 22 décideurs, 11 influenceurs, 15 hors persona, 6 à qualifier.

## 9. Utiliser le scoring

```sql
-- Qui appeler maintenant, par région
select region, responsable, first_name, last_name, job_title, company_name, phone, next_action, sales_angle
from v_leads_chauds where priority = 'P1' order by region, lead_score desc;

-- Pourquoi ce lead a ce score
select score_reason, score_details from leads where lead_id = 54;

-- Changer un barème, puis tout recalculer
update scoring_rules set points = 35 where category = 'source' and value = 'recommandation';
select rescore_leads();
```

La fraîcheur baisse avec le temps : lancer `select rescore_leads();` chaque heure (nœud Supabase dans n8n, ou pg_cron).

## 10. Demain : le même scoring avec un LLM dans n8n (Gemini ou Mistral)

Le LLM ne remplace pas le barème. Il lit ce que la base ne sait pas lire (le texte libre d'une demande, une page LinkedIn, un email) et rend une **sortie structurée** qui remplit les champs du lead. La base recalcule ensuite le score avec ses règles.

Consigne système, à coller dans le nœud LLM :

> Tu qualifies un lead pour Naboo, plateforme de séminaires pour grands groupes. À partir du texte fourni, extrais uniquement ce qui est écrit. Si une information manque, mets null. Ne devine jamais un effectif ou un indice boursier. Réponds uniquement avec le JSON demandé.

Schéma de sortie (JSON Schema, mode « structured output ») :

```json
{
  "type": "object",
  "properties": {
    "first_name": { "type": ["string", "null"] },
    "last_name": { "type": ["string", "null"] },
    "job_title": { "type": ["string", "null"] },
    "persona": { "enum": ["décideur", "organisateur", "influenceur", "hors persona", "à qualifier"] },
    "company_name": { "type": ["string", "null"] },
    "country": { "type": ["string", "null"], "description": "Pays du siège, code à deux lettres" },
    "subsidiary_country": { "type": ["string", "null"], "description": "Pays de la filiale du contact, code à deux lettres" },
    "source": { "enum": ["Demande entrante RH", "Formulaire", "Événement RH", "Recommandation", "Clay", "Outbound LinkedIn", null] },
    "besoin": { "type": ["string", "null"], "description": "Le projet en une phrase : type d'événement, date, nombre de participants, pays" },
    "pays_mentionnes": { "type": "array", "items": { "type": "string" } },
    "preuve": { "type": "string", "description": "La phrase du texte qui justifie persona et besoin" }
  },
  "required": ["persona", "source", "pays_mentionnes", "preuve"],
  "additionalProperties": false
}
```

Le workflow : déclencheur (formulaire ou email) → nœud LLM avec ce schéma → insertion dans `leads` avec la clé `service_role` rangée dans les credentials n8n → le trigger score le lead → si P1, message Slack au KAM de la région avec `score_reason`, `sales_angle` et le téléphone.

## 11. Limites, et ce qu'on recalera

- **Le secteur** n'est pas encore dans la table : le cours le cite pour le fit. On l'ajoutera quand Clay enrichira les leads.
- **La fraîcheur** est la même pour tous : les 99 leads ont été importés le même jour. Le nombre de P1 baissera mécaniquement dans les jours qui viennent.
- **Les effectifs** viennent du fichier importé, sans source vérifiée.
- **Le seuil de 60** est un choix de départ. Après un mois, on comparera le taux de conversion de chaque case et on le déplacera si les P2 convertissent aussi bien que les P1.
- **Les 6 leads d'exemple** (Capgemini, Thales, JPMorgan…) n'ont ni poste ni effectif : ils sont en P4 tant qu'on ne les complète pas.
