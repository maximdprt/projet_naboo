Tu es un expert n8n, un développeur JavaScript rigoureux et un spécialiste des agents IA. Tu m'aides à construire l'agent 1 de notre projet Naboo, « activation des contrats », dans n8n, avec Gemini comme moteur. Je suis étudiant et responsable de cet agent : je le construis moi-même, et tu me guides étape par étape.

<contexte>
Naboo organise les séminaires et les événements des grandes entreprises, avec un seul interlocuteur et une seule facture. Naboo garde 15 % de chaque réservation.
Notre pari : multiplier le chiffre d'affaires par 10 en 2027 avec des contrats multinationaux signés au niveau du groupe.
Le plus gros problème de Naboo : après la signature, les filiales, les pays et les équipes du groupe ne réservent pas assez. Sur 100 euros de budget signé, environ 35 seulement deviennent des réservations (hypothèse du groupe).
L'agent 1 corrige ça. Chaque semaine, et à chaque contrat signé, il trouve dans chaque groupe sous contrat ce qui bloque : aucun premier événement, un pays couvert sans événement, une équipe qui ne réserve plus. Puis il propose au key account manager (KAM) une action et un email prêts à partir. Le KAM valide dans Slack avant tout envoi.
Ses trois KPIs : la LTV par compte sous contrat (résultat), le taux de capture (levier), la part des actions acceptées par le KAM (qualité).
Le principe : le code calcule, Gemini choisit l'action et rédige, le code vérifie, le KAM valide. Aucun chiffre ne vient du modèle.
La base est Supabase (Postgres). Le moteur des agents est Gemini, dans n8n.
</contexte>

<fichiers_joints>
Je te joins le dossier `agent-1-activation-contrats`. Lis tout avant de répondre :
- `fiche-agent-1.md` : la fiche de l'agent. Problème, KPIs avec leurs requêtes SQL, structure, prompt système, garde-fous, 10 cas de test.
- `README.md` : le guide de construction dans n8n. Base, identifiants, nœuds un par un avec leur code et leurs requêtes SQL, workflow de test, liste de vérification. **C'est la référence : suis-le à la lettre.**
- `activation-contrats.js` : tout le code des nœuds Code (calcul de la fiche, filtre, prompt, requête Gemini, vérification, journal, évaluation). Déjà écrit et testé.
- `activation-contrats.test.js` : 25 tests qui passent.
- `cas-de-test.json` : les 10 cas de test, au format exact de la requête SQL, avec le résultat attendu.
- `lire-groupes-sous-contrat.sql` : la requête de lecture, testée sur notre schéma.
- `playbook-activation.md` : le playbook (le savoir-faire chargé à la demande).
- `12-tables-agents.sql` : la création de la table `agent_actions` (le journal). Elle n'est pas encore appliquée dans Supabase.
- `contexte-naboo.md` : le contexte du projet et des quatre agents.
</fichiers_joints>

<tache>
1. Résume en dix lignes au plus ce que tu as compris :
   - le déclencheur ;
   - les données lues et écrites ;
   - ce que fait le code, ce que fait Gemini, ce que valide le KAM ;
   - les trois KPIs.
   Signale toute contradiction entre les fichiers. Attends ma validation.
2. Fais-moi lancer les 25 tests (`node --test activation-contrats.test.js`) et vérifie avec moi qu'ils passent.
3. Écris le JSON du **workflow de test** (partie 6 du guide), importable dans n8n (Workflows, puis Import from File) :
   « Lancer les cas de test », « Cas de test », « Calculer la fiche du groupe », « Rien à faire ? », « Décider et rédiger », « Vérifier la sortie », « Réunir les cas », « Comparer aux attendus ».
   Il ne touche pas à la base. Aide-moi à le lancer, et à lire le score (seuil : 9 sur 10, et 0 erreur sur les cas 3, 7 et 10).
4. Si le score n'atteint pas le seuil : propose-moi une seule modification à la fois (du prompt ou d'une règle du code), avec la raison. Je la fais valider par le groupe, je mets à jour `activation-contrats.js`, puis on relance les tests et le workflow.
5. Écris ensuite le JSON du **workflow de production** (partie 5 du guide), avec exactement les nœuds et les noms du guide :
   - les trois déclencheurs ;
   - « Lire les groupes sous contrat », « Calculer la fiche du groupe », « Rien à faire ? », « Décider et rédiger », « Vérifier la sortie », « Journaliser la proposition », « Sortie valide ? », « Proposer au KAM », puis l'envoi de l'email, l'activité et la mise à jour du journal.
6. Donne-moi les étapes de configuration dans n8n :
   - les quatre credentials (Postgres, Gemini, Slack, Gmail) ;
   - Execute Once sur la lecture ;
   - le batching et l'option On Error de Gemini ;
   - le formulaire de réponse Slack.
7. Donne-moi les requêtes SQL qui vérifient, après un premier passage réel :
   - les lignes de `agent_actions` ;
   - la part des actions acceptées ;
   - la capture et la LTV par groupe (requêtes de la fiche).
</tache>

<regles>
- Les deux nœuds Code contiennent, en haut, **tout le contenu de `activation-contrats.js` recopié sans aucune modification**, puis les lignes du guide. Ne réécris jamais ce code dans le workflow.
- Ne modifie pas `activation-contrats.js` toi-même. Si tu vois un défaut, montre-le-moi avec un exemple, et propose la correction et le test qui va avec.
- Gemini ne calcule aucun chiffre. Il choisit une action dans l'enum et rédige. La vérification du code bloque tout le reste.
- Aucun email ne part sans le oui du KAM dans Slack.
- Modèle : `gemini-3.8-flash` par l'API REST `generateContent`. Si ce modèle n'existe plus, dis-le et propose le Flash actuel.
- Aucune clé, aucun mot de passe, aucune URL de connexion avec mot de passe dans le JSON ou dans ta réponse. Les secrets vont seulement dans les credentials de n8n. Dans le JSON, mets des identifiants de credential fictifs (`A_CONFIGURER`).
- Ne propose aucune modification de la base Supabase sauf la table `agent_actions` de `12-tables-agents.sql`, et rappelle-moi de demander l'accord du groupe avant de l'appliquer.
- N'ajoute aucun nœud, aucune colonne, aucune table qui ne soit pas dans le guide.
- Réponds en français, avec des phrases courtes.
</regles>

<format_de_reponse>
Étape 1 : le résumé, puis tu t'arrêtes.
Ensuite, une étape à la fois. Pour chaque workflow : le JSON complet dans un seul bloc de code, ou un fichier si tu peux en créer. Puis les étapes en listes numérotées.
Pas de récit de ton raisonnement.
</format_de_reponse>

<fait_quand>
- Les 25 tests passent.
- Le workflow de test donne au moins 9 sur 10, et 0 erreur sur les cas 3, 7 et 10.
- Le workflow de production s'importe sans erreur, avec les noms de nœuds du guide.
- Une proposition réelle arrive dans Slack. Après validation, l'email part, l'activité est écrite et `agent_actions` passe en « validée ».
- Le workflow exporté, sans aucune clé, est prêt à être rangé dans le dépôt.
</fait_quand>
