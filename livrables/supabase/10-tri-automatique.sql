-- CRM Naboo V2, 8 décembre 2026 (16 h 30) : le tri des leads se fait tout seul.
--
-- Déjà en place (fichiers 08 et 09) :
--   - chaque lead créé ou modifié est scoré avant d'être enregistré (trigger leads_score_before) ;
--   - les autres leads de la même entreprise sont rescorés juste après (trigger leads_rescore_company) :
--     comité d'achat, groupe vu dans plusieurs pays, doublons.
-- Ce fichier ajoute le recalcul de tous les leads existants, chaque heure, à la cinquième minute :
--   la fraîcheur baisse avec le temps (25 points le premier jour, 15 jusqu'à 3 jours, 8 jusqu'à 7 jours, puis 0).
-- Le tri lui-même est la vue v_leads_chauds (rang global et rang par région : priorité, valeur potentielle, score, ancienneté).

create extension if not exists pg_cron with schema pg_catalog;

select cron.unschedule(jobid) from cron.job where jobname = 'rescorer-les-leads-chaque-heure';

select cron.schedule('rescorer-les-leads-chaque-heure', '5 * * * *', 'select public.rescore_leads()');

select jobname, schedule, command, active from cron.job where jobname = 'rescorer-les-leads-chaque-heure';
