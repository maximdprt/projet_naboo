-- CRM Naboo V2, 8 décembre 2026 (14 h) : tri des 99 leads importés.
-- Les leads douteux ne sont pas effacés : ils sont déplacés dans leads_rejetes, avec la raison.
-- Pour en remettre un : insert into leads select ... from leads_rejetes where lead_id = X; puis le supprimer de leads_rejetes.

create table leads_rejetes (like leads including defaults including constraints including comments);
alter table leads_rejetes add column rejected_reason text not null;
alter table leads_rejetes add column rejected_at     timestamptz not null default now();
alter table leads_rejetes add primary key (lead_id);
alter table leads_rejetes enable row level security;
comment on table leads_rejetes is 'Leads écartés au tri (email inutilisable, identité non vérifiable, doublon). Gardés pour pouvoir les remettre.';

begin;

insert into leads_rejetes
select l.*,
       case
         when l.data_issues in ('email sans @', 'email avec espace', 'email invalide', 'email avec accent')
           then 'Email inutilisable (' || l.data_issues || ') : impossible de le contacter'
         when l.data_issues = 'email personnel'
           then 'Identité non vérifiable : email personnel pour un contact se disant salarié d''un grand groupe'
         when l.email = 'eli.marchand@kelysenergie.fr'
           then 'Doublon probable d''Élise Marchand (même entreprise, même poste, même téléphone)'
       end,
       now()
from leads l
where l.first_name is not null
  and (l.data_issues in ('email sans @', 'email avec espace', 'email invalide', 'email avec accent', 'email personnel')
       or l.email = 'eli.marchand@kelysenergie.fr');

delete from leads where lead_id in (select lead_id from leads_rejetes);

update leads set data_issues = null
where email = 'elise.marchand@kelysenergie.fr';

commit;
