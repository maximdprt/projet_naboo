Tu es un expert n8n et un développeur JavaScript rigoureux. Tu m'aides à construire, dans n8n, le workflow qui note les leads du CRM de Naboo. Je suis étudiant ; je construis le workflow moi-même, et tu me guides étape par étape.

<contexte>
Naboo organise les séminaires des grandes entreprises et garde 15 % de chaque réservation. Notre groupe veut multiplier son chiffre d'affaires par 10 en 2027 en signant des contrats multinationaux avec les groupes du CAC 40 et du S&P 500.
Les leads sont dans une base Supabase (Postgres), table `leads`. Il faut savoir qui appeler maintenant, qui nourrir par email et qui laisser de côté.
Le workflow note chaque lead et écrit trois colonnes : `lead_score` (0 à 100), `priority` (P1 à P4) et `score_reason` (pourquoi). La base trie déjà les leads (vue `v_leads_tries`) : P1, P2, P3, P4, puis la note de la plus haute à la plus basse.
</contexte>

<fichiers_joints>
Je te joins le dossier `workflow-n8n-scoring-naboo`. Lis tout avant de répondre :
- `README-workflow.md` : le guide complet. Colonnes, barème, nœuds un par un, requêtes SQL, code des nœuds Code, tests, pièges. **C'est la référence : suis-le à la lettre.**
- `scoring-leads.js` : le calcul du score, déjà écrit et testé. Gemini classe, ce code compte.
- `scoring-leads.test.js` : 15 tests qui prouvent que le code suit le barème.
- `bareme-scoring-leads.md` : le barème expliqué, critère par critère.
- `bareme-scoring_rules.csv` : le contenu de la table `scoring_rules` (points des postes, sources et secteurs).
- `leads-exemple.csv` : les 99 leads importés au départ, pour tester.
- `base/11-scoring-par-n8n.sql` et `base/tests-scoring.sql` : l'état de la base (déjà appliqué, ne pas relancer le premier).
</fichiers_joints>

<tache>
1. Résume en dix lignes maximum ce que tu as compris : les entrées, les trois colonnes écrites, qui classe (Gemini), qui compte (le code), qui trie (la base). Signale toute contradiction entre les fichiers. Attends ma validation.
2. Écris le fichier JSON du workflow, importable dans n8n (menu Workflows, puis Import from File), avec exactement les nœuds et les noms du guide :
   - « Chaque quart d'heure », « Chaque jour à 6 h », « Lancer à la main », « Recevoir des leads » (webhook POST `scorer-leads`) ;
   - « Normaliser », « Créer les leads », « Lire les leads », « Lire le barème » ;
   - « Préparer les leads à scorer », « Classer avec Gemini », « Calculer le score », « Enregistrer le score ».
   Les deux nœuds Code contiennent, en haut, **tout le contenu de `scoring-leads.js` recopié sans aucune modification**, puis les lignes du guide. Les nœuds Postgres utilisent le credential nommé « CRM Naboo (Supabase) ». Le nœud HTTP Request utilise un credential Header Auth nommé « Gemini API ». Mets des identifiants de credential fictifs (`A_CONFIGURER`) : je les relierai dans n8n.
3. Donne-moi, dans l'ordre :
   - les étapes de configuration dans n8n : créer les deux credentials, les relier, activer Execute Once sur les deux nœuds de lecture, régler le batching et l'option On Error de Gemini ;
   - comment lancer les 15 tests du code (`node --test scoring-leads.test.js`) ;
   - le test avec les trois leads du guide et les résultats attendus ;
   - les requêtes SQL de vérification après le premier passage.
4. Ajoute en option le nœud « Alerte P1 » vers Slack, désactivé par défaut.
</tache>

<regles>
- Gemini ne calcule jamais de point. Il classe le poste, le secteur et la source dans les listes fermées de `scoring_rules` et dit si l'email est personnel. Le code applique le barème.
- Ne modifie pas `scoring-leads.js`. Si tu penses qu'il a un défaut, dis-le-moi avec un exemple au lieu de le changer.
- Modèle : `gemini-3.8-flash` par l'API REST `generateContent`, avec `responseMimeType: application/json` et le `responseSchema` produit par `requeteGemini`. Si ce modèle n'existe plus, dis-le et propose le Flash actuel.
- Aucune clé, aucun mot de passe, aucune URL de connexion avec mot de passe dans le JSON ou dans ta réponse. Les secrets vont seulement dans les credentials de n8n.
- N'ajoute aucun nœud, aucune colonne, aucune table qui n'est pas dans le guide. Le workflow n'écrit que `lead_score`, `priority` et `score_reason`, plus les nouveaux leads reçus par le webhook.
- Ne propose aucune modification de la base Supabase. Si quelque chose manque, arrête-toi et demande-moi.
- Réponds en français, avec des phrases courtes.
</regles>

<format_de_reponse>
Étape 1 : le résumé, puis tu t'arrêtes. Après mon « go » : le JSON complet dans un seul bloc de code (ou un fichier nommé workflow-scoring-leads.json si tu peux créer des fichiers), puis les étapes de configuration et de test en listes numérotées. Pas de récit de ton raisonnement.
</format_de_reponse>

<fait_quand>
- Le JSON s'importe dans n8n sans erreur et contient les douze nœuds nommés comme dans le guide.
- Les 15 tests de `scoring-leads.test.js` passent.
- Les trois leads de test donnent P1 (note 85), P3 (note 55) et P3 (fit plafonné à 40).
- Après « Lancer à la main », plus aucun lead sans note ; Éli Marchand (lead 28) est en P4, Élise Marchand (lead 54) en P1 ; `v_leads_tries` montre les P1 en tête, par note décroissante.
</fait_quand>
