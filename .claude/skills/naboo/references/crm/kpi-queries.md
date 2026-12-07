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
