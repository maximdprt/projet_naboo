# Le scoring des leads de Naboo

Version du 8 décembre 2026 (15 h 45). Construit à partir du cours de Léo (mardi après-midi) et appliqué dans Supabase (fichiers `07`, `08` et `09` de `livrables/supabase/`).

**En une phrase :** chaque lead reçoit deux notes sur 100, le fit (est-ce la bonne personne dans la bonne entreprise ?) et l'intent (est-ce le bon moment ?). Les deux notes le rangent dans une des quatre cases. Chaque fiche dit ensuite au commercial pourquoi, quoi faire, quoi dire et ce que le compte peut rapporter.

## 1. Les deux questions

| | Fit | Intent |
|---|---|---|
| La question | La bonne personne, dans la bonne entreprise ? | Le bon moment ? |
| Ce qu'on regarde | Poste, taille du groupe, indice boursier, secteur, dimension multinationale, pays | Source du lead, fraîcheur, comité d'achat, engagement |
| Ce que ça évite | Passer du temps sur quelqu'un qui ne décidera jamais | Appeler un groupe parfait qui n'a aucun projet |

**Notre client idéal (ICP)** : un grand groupe du CAC 40 ou du S&P 500 qui organise beaucoup de séminaires, dans plusieurs pays. C'est la cible du pari : un contrat multinational signé au niveau du groupe, qui oblige toutes les filiales à réserver via Naboo.

## 2. Le barème du fit (sur 100)

| Critère | Points | Règle |
|---|---|---|
| Poste | 35 maximum | Décide du budget séminaires (DRH, VP Human Resources, Head of People, Director of Employee Experience) : 35. Organise les événements (responsable événementiel, event manager) : 35. Organise au quotidien (office manager, workplace experience, services généraux, travel manager) : 25. Influence le choix (responsable RH, HR business partner) : 15. Hors persona (développeur, comptable, juridique, data) : 0. Poste inconnu : 0, à qualifier. |
| Taille du groupe | 25 maximum | 150 000 salariés et plus : 25. De 75 000 à 149 999 : 20. De 30 000 à 74 999 : 12. Moins de 30 000 : 4. Inconnue : 0. |
| ICP | 15 | Groupe du CAC 40 ou du S&P 500. |
| Secteur | 10 maximum | Conseil et services, banque, assurance, tech : 10 (cœur de clientèle de Naboo : BCG, Oliver Wyman, Accenture, Société Générale, Allianz, Google). Télécom, communication, pharma, santé : 8 (beaucoup d'équipes de bureau). Énergie, agroalimentaire, distribution : 6. Matériaux, industrie, automobile, logistique, mobilité : 4 (surtout des équipes de terrain). Inconnu : 0. |
| Dimension multinationale | 15 maximum | Contact en filiale (`subsidiary_country`) : 10, c'est la porte d'entrée d'un contrat multinational. Groupe vu dans plusieurs pays parmi nos leads : 5. |
| Pays non couvert | moins 20 | La région du lead n'est pas un pays où Naboo opère (France, Royaume-Uni, Allemagne, Espagne, Italie, Portugal, Belgique, Pays-Bas, Suisse, Irlande, États-Unis, Canada). |

Les points des postes, des secteurs et des sources sont dans la table `scoring_rules`. On les change sans toucher au code, puis on lance `select rescore_leads();`.

Le secteur est **déduit du nom de l'entreprise** (« Sénalis Banque », « Vérane Pharma ») tant que Clay ne l'a pas fourni. Les points par secteur sont une hypothèse du projet, appuyée sur les clients cités publiquement.

## 3. Le barème de l'intent (sur 100)

| Critère | Points | Règle |
|---|---|---|
| Source | 50 maximum | Demande entrante RH ou formulaire : 50 (il a levé la main). Événement RH : 40. Recommandation d'un client : 35. Signal Clay : 15. Outbound LinkedIn : 10 (c'est nous qui avons écrit). Source manquante : 0. |
| Fraîcheur | 25 maximum | Moins de 24 heures : 25. Moins de 3 jours : 15. Moins de 7 jours : 8. Au-delà : 0. Un lead refroidit vite : c'est le speed to lead du cours. |
| Comité d'achat | 15 maximum | Une autre personne de la même entreprise en contact : 10. Deux ou plus : 15. Doublons et leads perdus exclus. Le sujet circule en interne. |
| Engagement | 10 maximum | Statut « qualifié » : 10. « Contacté » : 5. Il a déjà répondu. |

## 4. Les garde-fous : les leads douteux restent, mais ne trompent plus personne

| Problème | Règle | Effet |
|---|---|---|
| Email personnel (gmail, yahoo, outlook, orange…) pour quelqu'un qui se dit salarié d'un grand groupe | Fit plafonné à 40 : rien ne prouve qu'il travaille dans ce groupe | Il ne peut pas être P1 ni P2. On lui répond par email pour lui demander son adresse professionnelle. La fiche indique le fit qu'il aurait avec une adresse vérifiée. |
| Email mal formé (sans @, avec espace ou accent) | Pas de malus : c'est une faute de frappe, pas une fraude | Canal : téléphone. Action : « Appeler aujourd'hui, corriger l'email pendant l'appel ». |
| Doublon (même entreprise, même téléphone ou même email qu'un lead plus ancien) | P4 d'office, champ `duplicate_of` rempli | « Ne pas appeler : compléter la fiche d'origine ». Éli Marchand (28) est le doublon d'Élise Marchand (54). |
| Poste hors persona | 0 point de poste | Souvent un piège : grosse entreprise, forte intention, mauvaise personne. On lui demande qui organise les séminaires. |

## 5. Les quatre cases et ce que fait le commercial

Seuil : 60 sur 100 pour le fit comme pour l'intent.

| | Intent faible (moins de 60) | Intent fort (60 et plus) |
|---|---|---|
| **Fit fort (60 et plus)** | **P2, à nurturer** : séquence de quatre emails sur quatre semaines, adaptée au rôle. Échéance : sept jours. Canal : email. | **P1, à appeler cette semaine** : appeler dans l'heure si personne n'a répondu. Canal : téléphone. Ensuite, qualifier le besoin, les pays et le décideur du groupe sous deux jours. |
| **Fit faible (moins de 60)** | **P4, ne pas contacter.** Canal : aucun. | **P3, piège : ne pas courir après.** Réponse courte par email : demander l'adresse professionnelle, ou qui organise les séminaires. Pas de temps commercial. |

À l'intérieur d'une case, les leads sont classés par **valeur potentielle du compte**, puis par score, puis par ancienneté (le plus ancien d'abord). La vue `v_leads_chauds` donne le rang global et le rang par région.

## 6. Ce que chaque fiche donne au commercial

| Question du commercial | Champ | Exemple (Élise Marchand, Kélys Énergie) |
|---|---|---|
| Pourquoi ce score ? | `score_reason` | « À appeler cette semaine : fit 71/100 (organisateur, Office Manager chez Kélys Énergie, CAC 40, énergie) ; intent 85/100 (Demande entrante RH, reçu il y a 2 h, 1 collègue aussi en contact). » |
| Le détail des points ? | `score_details` (texte) et `score_breakdown` (JSON pour l'application) | « poste Office Manager : +25/35 ; taille 195000 salariés : +25/25 ; … » |
| Peut-on s'y fier ? | `score_confidence`, `data_completeness` | haute, 100 % des données clés connues |
| Que faire, quand, par quel canal ? | `next_action`, `next_action_`, `best_channel` | « Appeler aujourd'hui, dans l'heure », par téléphone |
| Que dire en premier ? | `call_opener` | « Bonjour Élise, vous nous avez écrit il y a 2 h au sujet d'un séminaire pour vos équipes chez Kélys Énergie, je vous rappelle tout de suite. » |
| Quelles questions poser ? | `qualification_questions` | Prochain événement, façon de réserver aujourd'hui, qui signe |
| Comment l'aborder ? | `description_leads` | « Organise les événements : proposer un premier séminaire clé en main… Le décideur est déjà en contact : Manon Moreau (DRH). Les appeler tous les deux. » |
| Qui d'autre dans l'entreprise ? | `buying_committee` | « Manon Moreau (Directeur des ressources humaines, décideur, P1) » |
| Que lui manque-t-il pour passer P1 ? | `gap_to_p1` | « Déjà P1 : appeler. » (pour un P2 : « Il manque 15 points d'intent… ») |
| Que peut rapporter le compte ? | `potential_tier`, `potential_volume`, `potential_revenue` | Compte développé : 624 000 euros de volume, 93 600 euros de chiffre d'affaires par an |
| Quelle séquence pour un P2 ? | `nurture_track` | Séquence décideurs ou organisateurs, quatre emails |
| Le compte existe-t-il déjà ? | `company_id` | Lien vers `companies` si le groupe y est déjà |
| Quel secteur ? | `industry` | énergie |

Les champs `description_leads` (angle d'approche) et `next_action_` (échéance) portent les noms choisis par le groupe dans le Table Editor.

## 7. La valeur potentielle du compte (hypothèses du skill)

| Niveau | Condition | Volume réservé par an | Chiffre d'affaires de Naboo par an |
|---|---|---|---|
| Contrat multinational | 75 000 salariés ou plus, et contact en filiale ou groupe vu dans plusieurs pays | 2 520 000 euros (pari ×10 : volume par groupe si on gagnait les 405 cibles) | 378 000 euros |
| Compte développé | 30 000 salariés ou plus, ou CAC 40 ou S&P 500 | 624 000 euros (modèle « Apple » : six équipes et un séminaire annuel de 500 personnes) | 93 600 euros |
| Récurrence | Effectif connu, plus petit | 48 000 euros (une équipe, deux séminaires par an) | 7 200 euros |
| Premier événement | Effectif inconnu | 24 225 euros (50 personnes × 1,7 jour × 285 euros) | 3 634 euros |

Les 48 leads P1 représentent environ huit millions et demi d'euros de chiffre d'affaires annuel potentiel, si chaque compte atteignait son niveau. C'est un ordre de grandeur pour prioriser, pas une prévision.

## 8. Cinq exemples réels de la base

| Lead | Fit | Intent | Case | Pourquoi |
|---|---|---|---|---|
| Caleb Ramirez, Head of People, Arvèle Télécom (filiale US) | 88 | 85 | P1 | Décideur (35), 94 000 salariés (20), CAC 40 (15), télécom (8), filiale (10) ; demande entrante (50), reçue aujourd'hui (25), un collègue en contact (10). Contrat multinational : 378 000 euros par an possibles. |
| Caleb Shaw, Head of People, Solenne Logistique (filiale US) | 89 | 45 | P2 | Le contact parfait, mais c'est nous qui l'avons contacté sur LinkedIn (10). Il lui manque 15 points d'intent : séquence décideurs. |
| Romain Clément, Développeur, Havrin Matériaux | 44 | 85 | P3 | CAC 40 de 248 000 salariés et demande entrante, mais un développeur ne réserve pas de séminaires. On lui demande qui les organise. |
| Megan Doyle, Head of People, Fairhaven Logistics | 40 | 85 | P3 | Le poste idéal, mais avec une adresse hotmail. Avec une adresse vérifiée, son fit remonterait à 79 : elle passerait en P1. |
| Éli Marchand, Office Manager, Kélys Énergie | 71 | 85 | P4 | Doublon d'Élise Marchand (même téléphone). On traite Élise. |

## 9. Le résultat au 8 décembre 2026 (105 leads)

| Case | Leads |
|---|---|
| P1, à appeler cette semaine | 48 : 29 aux États-Unis, 19 en France |
| P2, à nurturer | 19 |
| P3, piège | 29 |
| P4, ne pas contacter | 9 (dont 1 doublon et les 6 leads d'exemple sans données) |

- Les premiers à appeler : Raphaël Gautier (Kingsley Communications) en France, Caleb Ramirez (Arvèle Télécom) aux États-Unis.
- Rôles : 51 organisateurs, 22 décideurs, 11 influenceurs, 15 hors persona, 6 à qualifier.
- Valeur potentielle : 28 comptes « contrat multinational », 70 « compte développé ».
- Fiabilité : haute pour 99 leads, faible pour les 6 leads d'exemple.

## 10. Utiliser le scoring

```sql
-- Qui appeler maintenant, dans l'ordre, par région
select rang_region, region, responsable, first_name, last_name, job_title, company_name, phone,
       echeance_statut, call_opener, description_leads
from v_leads_chauds where priority = 'P1' order by region, rang_region;

-- Toute la fiche d'un lead
select score_reason, score_details, gap_to_p1, buying_committee, qualification_questions, potential_tier
from leads where lead_id = 54;

-- Changer un barème, puis tout recalculer
update scoring_rules set points = 30 where category = 'source' and value = 'recommandation';
select rescore_leads();
```

- Le score se recalcule tout seul à chaque lead créé ou modifié. Les autres leads de la même entreprise sont recalculés aussi (comité d'achat, groupe vu dans plusieurs pays).
- La fraîcheur baisse avec le temps : lancer `select rescore_leads();` chaque heure (nœud Supabase dans n8n, ou pg_cron).
- L'application reçoit les changements en temps réel.

## 11. Demain : le même scoring avec un LLM dans n8n (Gemini ou Mistral)

Le LLM ne remplace pas le barème. Il lit ce que la base ne sait pas lire (le texte libre d'une demande, une page LinkedIn, un email) et rend une **sortie structurée** qui remplit les champs du lead. La base recalcule ensuite le score avec ses règles. Ainsi, chaque score reste explicable point par point.

Consigne système, à coller dans le nœud LLM :

> Tu qualifies un lead pour Naboo, plateforme de séminaires pour grands groupes. À partir du texte fourni, extrais uniquement ce qui est écrit. Si une information manque, mets null. Ne devine jamais un effectif, un secteur ou un indice boursier. Réponds uniquement avec le JSON demandé.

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
    "industry": { "type": ["string", "null"] },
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

Le workflow :
1. Déclencheur : formulaire ou email entrant.
2. Nœud LLM avec ce schéma.
3. Insertion dans `leads`, avec la clé `service_role` rangée dans les credentials n8n.
4. Le trigger score le lead.
5. Si P1 : message Slack au KAM de la région avec `score_reason`, `call_opener`, `description_leads` et le téléphone.

## 12. Limites, et ce qu'on recalera

- **Le secteur** est déduit du nom de l'entreprise : à confirmer avec Clay. Deux holdings (4 leads) restent sans secteur.
- **La fraîcheur** est la même pour tous : les 99 leads ont été importés le même jour. Le nombre de P1 baissera mécaniquement dans les jours qui viennent.
- **Les effectifs** viennent du fichier importé, sans source vérifiée.
- **La valeur potentielle** repose sur les hypothèses du skill (modèle « Apple », pari ×10) : elle sert à classer, pas à prévoir.
- **Le seuil de 60** est un choix de départ. Après un mois, on comparera le taux de conversion de chaque case et on le déplacera si les P2 convertissent aussi bien que les P1.
- **Les 6 leads d'exemple** (Capgemini, Thales, JPMorgan…) n'ont ni poste ni effectif : ils sont en P4 tant qu'on ne les complète pas.
