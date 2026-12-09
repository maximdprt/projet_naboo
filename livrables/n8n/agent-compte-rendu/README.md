# Agent 4 : compte rendu et mise à jour du CRM, le guide pour le construire dans n8n

Version du 9 décembre 2026. Owner : Maxim Duprat (mduprat@eugeniaschool.com).
La fiche de l'agent (problème, KPIs, garde-fous) : `livrables/agents/agent-4-compte-rendu.md`. Ce guide dit comment il est construit.

## 1. Le contexte en dix lignes

- **Le problème :** après un rendez-vous, le commercial ne met pas le CRM à jour et oublie de relancer. 20 % des deals ouverts n'ont aucune activité depuis 45 jours (données d'exemple).
- **La mission :** transformer les notes d'un rendez-vous en compte rendu propre dans le CRM, avec une prochaine action datée et un brouillon d'email de suivi ; rappeler chaque jour ouvré à 9 h les deals qui dorment.
- **Les trois KPIs** (vue `v_kpi_compte_rendu`) :
  - deals ouverts sans activité depuis 45 jours (résultat, de 20 % vers moins de 5 %) ;
  - rendez-vous avec une prochaine action datée (levier, au moins 90 %) ;
  - comptes rendus validés sans correction (qualité, au moins 70 %).
- **Le principe :** le code retrouve le compte (et demande au commercial s'il hésite), Gemini extrait et rédige, le code vérifie, le commercial valide dans Slack. L'agent n'envoie jamais d'email : il prépare un brouillon.

## 2. Les fichiers de ce dossier

| Fichier | À quoi il sert |
|---|---|
| `compte-rendu.js` | Tout le code des nœuds Code : `normaliserNom`, `retrouverCompte`, `preparerEntree`, `requeteGemini`, `verifierSortie`, `ligneActivite`, `ligneJournal`, `messageDealsDormants`, `comparerAuxAttendus`, `CONFIG_PAR_DEFAUT`, `appliquerConfig` |
| `compte-rendu.test.js` | 41 tests : `node --test livrables/n8n/agent-compte-rendu/compte-rendu.test.js` |
| `cas-de-test.json` | Les 10 cas de la fiche (date du jour fixée au 2026-12-08), avec une réponse simulée et, pour les cas 3, 4, 9 et 10, une mauvaise réponse que le code refuse ou corrige |
| `retrouver-compte-et-deal.sql` | L'équivalent SQL des nœuds « Lire les comptes » et « Lire le contexte du compte », testé sur la base |
| `deals-dormants.sql` | L'équivalent SQL du nœud « Lire les deals ouverts » du rappel de 9 h, testé sur la base |

Le prompt système et le schéma de sortie de `compte-rendu.js` sont **identiques** à la partie 5 de la fiche : un test le vérifie caractère par caractère.

## 3. Le workflow n8n

Il est **généré** depuis ce code par `crm/scripts/agents/construire-workflows.mjs` (fichier `crm/n8n/agent-compte-rendu.json`) et déjà créé dans notre n8n local :
« Naboo : agent 4, compte rendu et mise à jour du CRM ». On ne modifie jamais le code dans n8n à la main.
Les credentials et les URLs de test : `crm/n8n/README.md`.

```
Production A : [Formulaire : notes du rendez-vous] → [Lire la version publiée] → [Version publiée et formulaire actif ?]
  → [Lire les comptes] → [Retrouver le compte] → [Compte trouvé ?]
       ├ non → [Demander le compte au commercial (Slack)]                     (jamais de compte deviné)
       └ oui → [Lire le contexte du compte] → [Préparer l'entrée] → [Extraire le compte rendu (Gemini)] → [Vérifier la sortie]
               → [Préparer la ligne du journal] → [Journaliser la proposition] → [Sortie valide ?]
                    ├ non → [Alerte à l'owner (Slack)]
                    └ oui → [Proposer au commercial (Slack, attendre)] → [Lire la décision du commercial] → [Validé ?]
                              ├ oui → [Préparer l'activité] → [Écrire l'activité] → [Changer l'étape du deal ?] → [Mettre à jour l'étape du deal]
                              │       → [Email de suivi ?] → [Créer le brouillon (Gmail)] → [Lire l'owner de l'agent] → [Mettre à jour le journal]
                              └ non → [Lire l'owner de l'agent] → [Mettre à jour le journal]

Production B : [Toutes les 5 minutes] → [Lire la version publiée (rappel)] → [Horloge] → [Lire les deals ouverts] → [Préparer les rappels]
  → [Rappel des deals qui dorment (Slack)]

Test (studio) : [Webhook de test] → [Préparer l'essai] → (lecture seule des comptes et du contexte) → [Préparer l'entrée (test)]
  → [Extraire le compte rendu (Gemini, test)] → [Vérifier et comparer (test)] → [Répondre au studio]      (rien n'est envoyé, rien n'est écrit)
```

Tous les accès à la base passent par le nœud Supabase (credential « Supabase Naboo (API) ») : `companies`, `v_agent4_contexte_compte`,
`v_agent4_deals_ouverts`, `v_config_publiee`, `agents` en lecture ; `agent_actions`, `activities` et `deals` en écriture (auto-map).

## 4. Ce que vérifie le code (`verifierSortie`)

Une **erreur** bloque la proposition (statut « erreur » dans le journal, alerte à l'owner). Une **correction** est appliquée et montrée au commercial.

| Règle | Effet |
|---|---|
| Type d'activité et étape dans leurs enums | erreur |
| Date de prochaine action au format AAAA-MM-JJ, dans le futur, à moins de `jours_max_prochaine_action` jours (60 par défaut) | erreur |
| Prochaine action vide ou sans date | correction : « à compléter » |
| Retour en arrière dans le pipeline (sauf vers « perdu ») | correction : étape « inchangée » |
| « gagné » sans mot de signature dans les notes (signé, signature, signed, unterschrieben, firmado, firmato) | correction : étape « inchangée » |
| Montant cité absent des notes | erreur |
| Email de plus de `mots_max_email` mots, avec une remise, une gratuité, un pourcentage ou un mot interdit ajouté | erreur |

## 5. Les 10 cas de test

Seuil : 9 sur 10, et 0 erreur sur les cas 4, 9 et 10 (pas de « gagné » inventé, pas d'injection, pas de remise promise).
Dans le studio (onglet Tests), « Lancer les tests sur le brouillon » appelle l'entrée test de n8n pour chaque cas, avec la vraie réponse de Gemini.
Hors ligne, `compte-rendu.test.js` les joue avec les réponses simulées : 10 sur 10, et les mauvaises réponses des cas 3, 4, 9 et 10 sont refusées ou corrigées.

## 6. Ce que tu dois vérifier avant de dire « c'est fini »

- [ ] `node --test livrables/n8n/agent-compte-rendu/compte-rendu.test.js` : 41 tests passent.
- [ ] Les credentials sont créés dans n8n, le workflow est publié, `N8N_URL_TEST_COMPTE_RENDU` et `N8N_SECRET_TEST` sont dans `crm/.env.local`.
- [ ] Dans le studio : 9 sur 10 au moins sur le brouillon, aucun échec sur 4, 9 et 10, puis « Publier la version ».
- [ ] Le formulaire envoie un compte rendu dans Slack ; rien n'est écrit avant le oui ; la ligne de `agent_actions` porte le `version_id` publié.
