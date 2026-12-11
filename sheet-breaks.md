# Ce qui casse dans un Google Sheet, et ce que Supabase fait à la place

Mardi 8 décembre, le CRM est passé par le Google Sheet `CRM_naboo` avant Supabase (`supabase/scripts/README.md`).
Cette page a été écrite après coup, le 11 décembre : elle reprend les six tests du cours et montre où notre base règle chaque cassure.

| Test du cours | Ce qui casse dans un Sheet | Ce que fait notre Supabase |
|---|---|---|
| Renommer une entreprise | Le nom est tapé à la main sur chaque contact et chaque deal : il faut le corriger partout | Contacts, deals et activités pointent vers `companies.id` (clé étrangère) : on renomme une fois (`supabase/scripts/01-tables.sql`) |
| Un deuxième deal pour un contact | Une nouvelle ligne ou une nouvelle colonne, au choix de chacun | Une ligne de plus dans `deals`, reliée au contact et à l'entreprise |
| La même personne deux fois | Rien ne l'empêche | `contacts.email` est unique ; dans `leads`, un doublon est repéré et relié à l'original (`duplicate_of`, `08-table-leads-unique.sql`), puis classé P4 par le scoring |
| Deux personnes modifient la même ligne | Le dernier qui écrit gagne, sans trace | Chaque écriture est une transaction ; le CRM se met à jour en temps réel pour toute l'équipe (`06-securite-temps-reel.sql`) |
| « Le chiffre d'affaires du trimestre » | Une formule fragile, qui casse quand une ligne bouge | Une requête enregistrée (vue) : `v_combien_on_signe_31_decembre`, voir `queries/` |
| Qui a le droit de voir quoi | Tout le monde voit tout, le lien circule | Sécurité ligne par ligne sur les 17 tables (45 règles), accès sur invitation seulement |
