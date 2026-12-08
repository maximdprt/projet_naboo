# Naboo : l'entretien de découverte

But : repartir de chaque entretien avec des **chiffres sourcés**, pas des impressions.
Ces chiffres remplacent les hypothèses de travail de `references/growth/working-assumptions.md`
et alimentent le CRM (`references/crm/`), les agents (`references/agents/`) et le pitch (`references/pitch/`).

Avant de préparer un entretien, relis `references/business/` : ne pose pas une question dont la réponse est déjà publique.
Fais plutôt valider le chiffre public (« La presse parle de 17 % de take rate : c'est toujours vrai ? »).

## La méthode : des questions qui reviennent sous forme de chiffres

Une réponse chiffrée se compare, se suit dans le temps et se met dans un outil. Une opinion, non.

| Famille | Question de base (fiche du cours) | Version Naboo |
|---|---|---|
| **Money** | Quels clients apportent le plus de revenu ? | Quelle part du volume font vos 10 plus gros comptes ? |
| | Combien vaut un client sur un an ? | Combien de chiffre d'affaires fait un compte sous contrat la première année, puis la deuxième ? Et un client moyen, dans chaque pays ? |
| **Pain** | Que regardez-vous en premier le lundi ? | Quel chiffre ouvrez-vous en premier le lundi matin, et où le voyez-vous ? |
| | Quel chiffre vous a inquiété le mois dernier ? | Quel chiffre vous a inquiété le mois dernier, et de combien a-t-il bougé ? |
| **Customers** | Qui part, et quand ? | Combien de comptes ont réservé moins cette année que l'an dernier, et à quel moment du contrat ? |
| | Combien de temps du premier contact à la signature ? | Combien de jours entre le premier rendez-vous achats et la signature, en France et aux États-Unis ? Puis jusqu'au premier événement ? |
| **Growth** | D'où viennent vos meilleurs clients ? | Vos 10 meilleurs comptes : appel d'offres, demande de démo, recommandation, rachat ? |
| | Une embauche de plus demain : où irait-elle ? | Une personne de plus demain : commercial aux États-Unis, key account manager, event manager, data ? Combien de chiffre d'affaires en plus attendez-vous ? |

La banque complète, par interlocuteur, est dans `references/discovery/question-bank.md`.

## Comment creuser

1. **Demande un chiffre**, puis « **depuis quand ?** ». Un chiffre sans date ne dit pas s'il monte ou s'il baisse.
2. **Relance une seule fois avec « pourquoi ? »** pour passer du symptôme à la cause. Une seule relance :
   au-delà, l'interlocuteur se justifie au lieu d'informer.
3. **Écris chaque réponse avec sa source** : qui l'a dit et quand (« CEO, 9 décembre »). Sans source, un chiffre ne peut ni être vérifié ni mis à jour.

Si l'interlocuteur ne connaît pas le chiffre, c'est une information en soi : note « inconnu » et demande **où** il pourrait se trouver
(outil, personne, export). Un chiffre que personne ne suit est souvent le premier tableau de bord à construire.

## Les questions qui gâchent un entretien

| Type | Exemple à éviter | Pourquoi | Reformulation |
|---|---|---|---|
| Outil | « Quel CRM utilisez-vous ? » | Décrit un logiciel, pas le business | « Combien de temps entre une demande reçue et la première réponse, et où le voyez-vous ? » |
| Oui / non | « Le churn est-il un problème ? » | Ferme la discussion, aucun chiffre | « Combien de comptes ont réservé moins cette année que l'an dernier ? » |
| Orientée | « L'IA pourrait-elle vous aider ? » | Souffle la réponse attendue | « Quelle tâche répétitive prend le plus d'heures par semaine à vos équipes ? » |

Avant l'entretien, relis ta liste et réécris toute question qui tombe dans un de ces trois pièges.

## Préparer un entretien

1. Identifie l'interlocuteur (CEO, sales, opérations, finance, prestataire, client) et la durée.
2. Choisis 6 à 10 questions dans `references/discovery/question-bank.md`, au moins une par famille.
3. Ajoute les hypothèses à tester en priorité (`references/discovery/hypotheses.md`) : chacune correspond à une question chiffrée.
4. Retire toute question dont la réponse est publique ; à la place, fais valider le chiffre public.
5. Prépare le journal à partir de `assets/answer-log.md`.

Format de sortie d'une préparation :

```
# Entretien [interlocuteur] — [date]
Objectif : [ce qu'on veut savoir, en une phrase]
Hypothèses testées : H1, H4, H10…
## Questions (ordre conseillé)
1. [Famille] Question → chiffre attendu ; relance « depuis quand ? »
…
## Chiffres publics à faire valider
- …
```

## Débriefer un entretien

1. Remplis le journal (`assets/answer-log.md`) : question, chiffre, depuis quand, pourquoi, source.
2. Confronte chaque réponse aux hypothèses (`references/discovery/hypotheses.md`) : **confirmée**, **infirmée** ou **à préciser**.
3. Mets à jour les hypothèses de `references/growth/` (fichier et JSON) et relance le script si un chiffre a changé.
4. Signale les écarts avec les chiffres publics : la parole de l'équipe Naboo prime, mais l'écart est une information.
5. Liste les chiffres « inconnus » : ce sont les premiers candidats pour le CRM ou un tableau de bord.
6. Termine par 3 conclusions maximum, chacune appuyée sur un chiffre sourcé.
