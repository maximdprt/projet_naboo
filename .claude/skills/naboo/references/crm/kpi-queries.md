# Requêtes SQL des KPIs (Postgres / Supabase)

Toutes les requêtes tournent sur le schéma de `assets/schema.sql`. Elles ont été testées sur Postgres 16 avec les données d'exemple
de `scripts/seed_data.py`. Les noms des KPIs et leurs formules sont ceux de `references/business/metrics.md`.

Conventions :

- seuls les événements `status = 'livré'` comptent dans le chiffre d'affaires ;
- `events.revenue` = volume × (10 % + 5 %) est une colonne calculée par la base ;
- `events.country` est le pays de l'**entité cliente** (pour le chiffre d'affaires par pays), pas le pays du lieu ;
- la date de référence est `current_date`. Pour une démonstration figée, remplace `current_date` par `date '2026-12-07'`.

## 0. Vérification des totaux (à lancer après chaque import)

Avec les données d'exemple à l'échelle 1, 2025 doit donner 4 000 clients et 17 millions d'euros de chiffre d'affaires.

```sql
select extract(year from event_date)::int as annee,
       count(*) as evenements,
       count(distinct group_id) as clients_actifs,
       round(sum(volume)) as volume_reserve,
       round(sum(revenue)) as chiffre_affaires
from events
where status = 'livré'
group by 1
order by 1;
```

## 1. Croissance du chiffre d'affaires (métrique principale)

```sql
with ca as (
  select extract(year from event_date)::int as annee, sum(revenue) as ca
  from events
  where status = 'livré'
  group by 1
)
select annee, round(ca) as chiffre_affaires,
       round(100 * (ca / nullif(lag(ca) over (order by annee), 0) - 1), 1) as croissance_pct
from ca
order by annee;
```

Attention : l'année en cours est incomplète. Pour comparer à périmètre égal, ajoute `and extract(doy from event_date) <= extract(doy from current_date)`.

## 2. Chiffre d'affaires, clients et croissance par pays (moteur 2)

```sql
with ca as (
  select country, extract(year from event_date)::int as annee,
         sum(revenue) as ca, count(distinct group_id) as clients
  from events
  where status = 'livré'
  group by 1, 2
)
select country as pays, annee, clients, round(ca) as chiffre_affaires,
       round(ca / nullif(clients, 0)) as revenu_moyen_par_client,
       round(100 * (ca / nullif(lag(ca) over (partition by country order by annee), 0) - 1), 1) as croissance_pct
from ca
order by pays, annee;
```

## 3. NRR globale et comptes perdus (moteur 1)

```sql
with g as (
  select group_id, extract(year from event_date)::int as annee, sum(revenue) as ca
  from events
  where status = 'livré'
  group by 1, 2
)
select p.annee + 1 as annee,
       count(*) as comptes_de_l_annee_precedente,
       count(*) filter (where n.ca is null) as comptes_perdus,
       count(*) filter (where n.ca < p.ca) as comptes_en_baisse,
       round(100 * sum(coalesce(n.ca, 0)) / nullif(sum(p.ca), 0), 1) as nrr_pct   -- un compte perdu compte pour 0
from g p
left join g n on n.group_id = p.group_id and n.annee = p.annee + 1
where p.annee < extract(year from current_date)
group by 1
order by 1;
```

Si l'historique des clients rachetés (BizMeeting, pro-ven) est importé, exclus-les l'année de leur intégration.
Pour la NRR par segment, ajoute `join groups gr on gr.id = p.group_id` et `gr.segment` dans le `group by`.

## 4. Pénétration des comptes : équipes actives et événements par équipe

```sql
select gr.name as groupe, gr.segment,
       count(distinct t.id) filter (where t.status in ('active', 'récurrente', 'à relancer')) as equipes_actives,
       count(distinct t.id) as equipes_connues,
       round(100.0 * count(distinct t.id) filter (where t.status in ('active', 'récurrente', 'à relancer'))
             / nullif(count(distinct t.id), 0)) as penetration_pct,
       round(count(e.id)::numeric / nullif(count(distinct e.team_id), 0), 1) as evenements_par_equipe_12_mois,
       round(coalesce(sum(e.revenue), 0)) as chiffre_affaires_12_mois
from groups gr
join entities en on en.group_id = gr.id
join teams t on t.entity_id = en.id
left join events e on e.team_id = t.id and e.status = 'livré'
                   and e.event_date > current_date - interval '12 months'
where gr.segment in ('CAC 40', 'grand compte')
group by gr.name, gr.segment
order by chiffre_affaires_12_mois desc
limit 20;
```

## 5. Équipes à relancer (prochain événement attendu dépassé)

```sql
select gr.name as groupe, en.country as pays, t.department as equipe, t.expected_frequency as frequence,
       t.last_event_date as dernier_evenement, v.next_expected_date::date as prochain_attendu,
       tm.full_name as responsable
from v_team_next_event v
join teams t on t.id = v.id
join entities en on en.id = t.entity_id
join groups gr on gr.id = en.group_id
left join team_members tm on tm.id = t.owner_id
where v.next_expected_date < current_date
  and t.last_event_date > current_date - interval '18 months'
order by gr.segment, v.next_expected_date
limit 50;
```

## 6. CAC, revenu moyen, LTV ÷ CAC et remboursement par pays

```sql
with cac as (
  select country, sum(sales_cost + marketing_cost) / nullif(sum(new_clients), 0) as cac
  from acquisition_costs
  where month >= date_trunc('year', current_date)
  group by country
), arpa as (
  select country, sum(revenue) / nullif(count(distinct group_id), 0) as arpa
  from events
  where status = 'livré' and event_date > current_date - interval '12 months'
  group by country
)
select a.country as pays, round(a.arpa) as revenu_moyen_par_client, round(c.cac) as cac,
       round((a.arpa * 3) / nullif(c.cac, 0), 1) as ltv_sur_cac_3_ans,
       round(c.cac / nullif(a.arpa / 12, 0), 1) as mois_pour_rembourser_le_cac
from arpa a
left join cac c using (country)
order by a.arpa desc;
```

Le CAC se calcule par pays du siège (`acquisition_costs.country`) ; le revenu moyen par pays de l'entité. Garde la même convention partout.

## 7. Vitesse de réponse aux leads (speed to lead)

```sql
select date_trunc('month', received_at)::date as mois,
       count(*) as leads,
       round(avg(response_hours)::numeric, 1) as delai_moyen_heures,
       round(100 * avg(answered_within_1h::int), 1) as pct_en_moins_d_une_heure,
       round(100 * avg(late_48h::int), 1) as pct_apres_48h_ou_jamais,
       round(100 * avg((owner_id is null)::int), 1) as pct_sans_proprietaire,
       round(100 * avg((called_at is not null)::int), 1) as pct_appeles
from v_lead_speed
group by 1
order by 1 desc;
```

Par commercial (pour mettre le délai de rappel dans les objectifs) : remplace `date_trunc(…)` par `owner_id` et joins `team_members`.

## 8. Chiffre d'affaires perdu par les demandes traitées trop tard

Compare la conversion des leads traités en moins de 48 heures et après 48 heures, puis valorise l'écart au revenu moyen par client.

```sql
with l as (
  select late_48h as en_retard, (status = 'converti')::int as converti
  from v_lead_speed
  where received_at > current_date - interval '12 months'
), t as (
  select count(*) filter (where en_retard) as leads_en_retard,
         avg(converti) filter (where not en_retard) as conversion_a_temps,
         avg(converti) filter (where en_retard) as conversion_en_retard
  from l
)
select leads_en_retard,
       round(100 * conversion_a_temps, 1) as conversion_a_temps_pct,
       round(100 * conversion_en_retard, 1) as conversion_en_retard_pct,
       round(leads_en_retard * (conversion_a_temps - conversion_en_retard)) as clients_perdus_sur_12_mois,
       round(leads_en_retard * (conversion_a_temps - conversion_en_retard) * 4250) as chiffre_affaires_annuel_perdu
from t;
```

4 250 euros est le revenu moyen par client et par an (hypothèse de `references/business/unit-economics.md`). Remplace-le par la valeur réelle du pays quand elle existe.

## 9. Délai de déploiement après signature (onboarding)

```sql
select gr.name as groupe, fc.start_date as signature,
       min(e.event_date) as premier_evenement,
       min(e.event_date) - fc.start_date as jours_avant_premier_evenement,
       current_date - fc.start_date as jours_depuis_signature,
       tm.full_name as responsable
from framework_contracts fc
join groups gr on gr.id = fc.group_id
left join events e on e.group_id = gr.id and e.status = 'livré' and e.event_date >= fc.start_date
left join team_members tm on tm.id = fc.owner_id
group by gr.name, fc.start_date, tm.full_name
having min(e.event_date) is null or min(e.event_date) - fc.start_date > 60
order by jours_depuis_signature desc;
```

La requête liste les contrats **en retard** : pas d'événement, ou un premier événement plus de 60 jours après la signature.

## 10. Capture des budgets sous contrat

```sql
select gr.name as groupe, round(fc.annual_budget) as budget_annuel,
       round(coalesce(sum(e.volume), 0)) as volume_12_mois,
       round(100 * coalesce(sum(e.volume), 0) / nullif(fc.annual_budget, 0), 1) as capture_pct,
       round((fc.annual_budget - coalesce(sum(e.volume), 0)) * 0.15) as chiffre_affaires_restant_a_capter
from framework_contracts fc
join groups gr on gr.id = fc.group_id
left join events e on e.group_id = gr.id and e.status = 'livré'
                   and e.event_date > current_date - interval '12 months'
group by gr.name, fc.annual_budget
order by chiffre_affaires_restant_a_capter desc
limit 20;
```

## 11. Contrats à renouveler dans les 6 mois

```sql
select gr.name as groupe, fc.end_date as echeance, round(fc.annual_budget) as budget_annuel,
       round(coalesce(sum(e.revenue), 0)) as chiffre_affaires_12_mois,
       fc.renewal_status as statut, tm.full_name as responsable
from framework_contracts fc
join groups gr on gr.id = fc.group_id
left join team_members tm on tm.id = fc.owner_id
left join events e on e.group_id = gr.id and e.status = 'livré'
                   and e.event_date > current_date - interval '12 months'
where fc.end_date between current_date and current_date + interval '6 months'
group by gr.name, fc.end_date, fc.annual_budget, fc.renewal_status, tm.full_name
order by fc.end_date;
```

## 12. Litiges et paiements des prestataires

```sql
with ev as (
  select date_trunc('quarter', event_date)::date as trimestre, count(*) as evenements
  from events where status = 'livré' group by 1
), d as (
  select date_trunc('quarter', e.event_date)::date as trimestre, count(*) as litiges
  from disputes di join events e on e.id = di.event_id group by 1
), p as (
  select date_trunc('quarter', e.event_date)::date as trimestre,
         round(avg(bl.paid_at - bl.due_at), 1) as retard_moyen_jours,
         round(100 * avg((bl.paid_at is null or bl.paid_at > bl.due_at)::int), 1) as pct_paiements_en_retard
  from booking_lines bl join events e on e.id = bl.event_id
  where bl.due_at <= current_date
  group by 1
)
select ev.trimestre, ev.evenements,
       round(100.0 * coalesce(d.litiges, 0) / nullif(ev.evenements, 0), 1) as litiges_pour_100_evenements,
       p.retard_moyen_jours, p.pct_paiements_en_retard
from ev
left join d using (trimestre)
left join p using (trimestre)
order by ev.trimestre desc;
```

## 13. Qui j'appelle cette semaine (question du CEO, mardi)

La liste d'appels de la semaine, triée par valeur pondérée. Trois sources : les deals à signer avant le 31 décembre,
les renouvellements dont la date limite de contact (60 jours avant l'échéance) tombe cette semaine ou est passée, et les leads chauds jamais appelés. Pour chaque ligne : qui décide chez le client.

```sql
with a_appeler as (
  select 'deal à signer avant le 31 décembre' as raison, o.group_id, o.country as pays, o.owner_id,
         o.annual_amount * o.probability as valeur_ponderee, o.expected_close_date as echeance
  from opportunities o
  where o.outcome is null
    and o.expected_close_date between current_date and make_date(extract(year from current_date)::int, 12, 31)
  union all
  select 'renouvellement pas encore contacté', fc.group_id, null, fc.owner_id,
         fc.annual_budget * 0.15, fc.end_date
  from framework_contracts fc
  where fc.end_date >= current_date
    and fc.end_date - 60 <= current_date + 7          -- la date limite des 60 jours tombe cette semaine, ou est déjà passée
    and fc.renewal_contacted_at is null
  union all
  select 'lead chaud jamais appelé', l.group_id, l.country, l.owner_id,
         l.estimated_annual_revenue * 0.15, (l.received_at + interval '1 hour')::date
  from leads l
  where l.score >= 70 and l.called_at is null
    and l.status in ('nouveau', 'contacté')
    and l.received_at >= current_date - interval '14 days'
)
select a.raison, coalesce(g.name, '(nouveau lead)') as compte, a.pays, tm.full_name as responsable,
       (select c.full_name || ' (' || c.role || ')'
          from contacts c join entities e on e.id = c.entity_id
         where e.group_id = a.group_id and c.is_decision_maker
         order by c.id limit 1) as qui_decide,
       round(a.valeur_ponderee) as valeur_ponderee, a.echeance
from a_appeler a
left join groups g on g.id = a.group_id
left join team_members tm on tm.id = a.owner_id
order by a.valeur_ponderee desc nulls last
limit 20;
```

## 14. Combien on signe d'ici le 31 décembre (question du CEO, mardi)

Le pipeline pondéré : montant × probabilité, pour les deals ouverts dont la signature est attendue avant la fin de l'année.
La ligne « Total » répond au CEO en un chiffre. Montants en chiffre d'affaires annuel (euros).

```sql
select coalesce(o.type, 'Total') as type_de_deal,
       count(*) as deals,
       round(sum(o.annual_amount)) as montant_brut,
       round(sum(o.annual_amount * o.probability)) as montant_pondere,
       round(100 * avg(o.probability)) as probabilite_moyenne_pct
from opportunities o
where o.outcome is null
  and o.expected_close_date between current_date and make_date(extract(year from current_date)::int, 12, 31)
group by rollup (o.type)
order by grouping(o.type), montant_pondere desc;
```

## 15. Groupes cibles du pari, par indice et par pays

Les groupes du CAC 40 et du S&P 500 pas encore sous contrat (`is_target`), pays par pays (`references/growth/pari.md`).
« Avec décideur » = au moins un contact `is_decision_maker` dans cette entité.

```sql
select g.index_membership as indice, e.country as pays,
       count(distinct g.id) as groupes_cibles,
       count(distinct g.id) filter (where e.status = 'active') as deja_actifs_dans_ce_pays,
       count(distinct g.id) filter (where exists (select 1 from contacts c
                                                   where c.entity_id = e.id and c.is_decision_maker)) as avec_decideur,
       count(distinct g.id) filter (where g.kam_id is null) as sans_responsable
from groups g
join entities e on e.group_id = g.id
where g.is_target
group by g.index_membership, e.country
order by groupes_cibles desc;
```

## 16. Leads sans propriétaire après 24 heures (fuite « acquisition »)

Chiffre du cours : % de nouveaux leads non attribués après 24 heures.

```sql
select date_trunc('month', l.received_at)::date as mois,
       count(*) as leads,
       count(*) filter (where l.owner_id is null or l.assigned_at > l.received_at + interval '24 hours') as non_attribues_24h,
       round(100.0 * count(*) filter (where l.owner_id is null or l.assigned_at > l.received_at + interval '24 hours')
             / count(*), 1) as pct_non_attribues_24h
from leads l
where l.received_at < current_date - interval '1 day'
group by 1
order by 1 desc;
```

## 17. Taux de gain par segment (fuite « qualification »)

Chiffre du cours : taux de gain par segment. Un segment où l'on perd souvent est un segment où les commerciaux courent après de mauvais profils.

```sql
select g.segment, o.type,
       count(*) filter (where o.outcome is not null) as deals_clos,
       count(*) filter (where o.outcome = 'gagnée') as gagnes,
       round(100.0 * count(*) filter (where o.outcome = 'gagnée')
             / nullif(count(*) filter (where o.outcome is not null), 0), 1) as taux_de_gain_pct
from opportunities o
join groups g on g.id = o.group_id
group by g.segment, o.type
having count(*) filter (where o.outcome is not null) > 0
order by g.segment, o.type;
```

## 18. Deals qui meurent en silence (fuite « pipeline »)

Chiffre du cours : % de deals ouverts sans activité depuis 45 jours. Par responsable, pour savoir qui relancer.

```sql
select coalesce(tm.full_name, '(sans responsable)') as responsable,
       count(*) as deals_ouverts,
       count(*) filter (where o.last_activity_at < current_date - interval '45 days' or o.last_activity_at is null) as sans_activite_45j,
       round(100.0 * count(*) filter (where o.last_activity_at < current_date - interval '45 days' or o.last_activity_at is null)
             / count(*), 1) as pct_sans_activite_45j,
       round(sum(o.annual_amount) filter (where o.last_activity_at < current_date - interval '45 days'
                                          or o.last_activity_at is null)) as montant_en_danger
from opportunities o
left join team_members tm on tm.id = o.owner_id
where o.outcome is null
group by rollup (tm.full_name)
order by grouping(tm.full_name), pct_sans_activite_45j desc;
```

## 19. Renouvellements contactés 60 jours avant l'échéance (fuite « renouvellement »)

Chiffre du cours : % de renouvellements contactés au moins 60 jours avant l'échéance.
Les contrats « en retard » ont passé la date des 60 jours sans aucun contact : ce sont les appels à passer aujourd'hui.
Le pourcentage ne compte que les contrats déjà jugeables (contactés, ou dont la date limite est passée).

```sql
select fc.id as contrat, g.name as groupe, fc.end_date as echeance,
       (fc.end_date - 60) as contacter_au_plus_tard,
       fc.renewal_contacted_at as contacte_le,
       case
         when fc.renewal_contacted_at <= (fc.end_date - 60) then 'à temps'
         when fc.renewal_contacted_at is not null then 'trop tard'
         when current_date > (fc.end_date - 60) then 'en retard, pas contacté'
         else 'à venir'
       end as statut,
       round(100.0 * count(*) filter (where fc.renewal_contacted_at <= (fc.end_date - 60)) over ()
             / nullif(count(*) filter (where fc.renewal_contacted_at is not null
                                       or current_date > (fc.end_date - 60)) over (), 0), 1) as pct_contactes_a_temps
from framework_contracts fc
join groups g on g.id = fc.group_id
where fc.end_date between current_date and current_date + interval '6 months'
order by fc.end_date;
```

## 20. Comptes en danger (score de santé sous 60)

Alerte du niveau 2 du Demo Day. Le score vient de la vue `v_account_health` (règles dans `assets/schema.sql`).
Triés par chiffre d'affaires en jeu : on appelle d'abord les comptes qui pèsent le plus.

```sql
select h.name as groupe, h.status as statut, h.health_score as score_de_sante,
       round(coalesce(h.vol_12m, 0) * 0.15) as chiffre_affaires_12_mois,
       round(coalesce(h.vol_prev_12m, 0) * 0.15) as chiffre_affaires_12_mois_precedents,
       h.last_event as dernier_evenement,
       tm.full_name as responsable
from v_account_health h
left join team_members tm on tm.id = h.kam_id
where h.health_score < 60
order by coalesce(h.vol_12m, 0) + coalesce(h.vol_prev_12m, 0) desc
limit 20;
```

## 21. Réclamations : délai de première réponse et tickets répétés (fuite « support »)

Chiffres du cours : délai de première réponse ; % de tickets répétés. Brief 8 : cible de moins de 15 minutes, 24 heures sur 24.
« Nuit » = reçu entre 21 h et 8 h.

```sql
select t.severity as gravite,
       (extract(hour from t.received_at) >= 21 or extract(hour from t.received_at) < 8) as nuit,
       count(*) as reclamations,
       round(percentile_cont(0.5) within group (order by extract(epoch from (t.first_response_at - t.received_at)) / 60)::numeric)
         as delai_median_minutes,
       round(100.0 * count(*) filter (where t.first_response_at - t.received_at <= interval '15 minutes') / count(*), 1)
         as pct_repondu_15_min,
       round(100.0 * count(*) filter (where t.severity = 'urgent' and t.escalated_at is not null) / count(*), 1)
         as pct_escalade,
       round(100.0 * count(*) filter (where t.is_repeat) / count(*), 1) as pct_tickets_repetes
from support_tickets t
where t.received_at > current_date - interval '6 months'
group by 1, 2
order by 1, 2;
```
