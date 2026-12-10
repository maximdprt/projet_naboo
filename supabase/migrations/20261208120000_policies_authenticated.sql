-- REMPLACÉE par livrables/supabase/06 et 07 (déjà appliqués). Ne pas rejouer.
-- Policies : lecture, création et modification réservées au rôle authenticated.
-- Pas de delete, pas d'accès anon. Les vues (security_invoker) suivent ces règles.
-- (select auth.uid()) is not null : vrai pour toute session connectée, évalué une fois par requête.

create policy "companies_select_authenticated" on public.companies
  for select to authenticated using ((select auth.uid()) is not null);
create policy "companies_insert_authenticated" on public.companies
  for insert to authenticated with check ((select auth.uid()) is not null);
create policy "companies_update_authenticated" on public.companies
  for update to authenticated using ((select auth.uid()) is not null) with check ((select auth.uid()) is not null);

create policy "contacts_select_authenticated" on public.contacts
  for select to authenticated using ((select auth.uid()) is not null);
create policy "contacts_insert_authenticated" on public.contacts
  for insert to authenticated with check ((select auth.uid()) is not null);
create policy "contacts_update_authenticated" on public.contacts
  for update to authenticated using ((select auth.uid()) is not null) with check ((select auth.uid()) is not null);

create policy "deals_select_authenticated" on public.deals
  for select to authenticated using ((select auth.uid()) is not null);
create policy "deals_insert_authenticated" on public.deals
  for insert to authenticated with check ((select auth.uid()) is not null);
create policy "deals_update_authenticated" on public.deals
  for update to authenticated using ((select auth.uid()) is not null) with check ((select auth.uid()) is not null);

create policy "activities_select_authenticated" on public.activities
  for select to authenticated using ((select auth.uid()) is not null);
create policy "activities_insert_authenticated" on public.activities
  for insert to authenticated with check ((select auth.uid()) is not null);
create policy "activities_update_authenticated" on public.activities
  for update to authenticated using ((select auth.uid()) is not null) with check ((select auth.uid()) is not null);

create policy "leads_select_authenticated" on public.leads
  for select to authenticated using ((select auth.uid()) is not null);
create policy "leads_insert_authenticated" on public.leads
  for insert to authenticated with check ((select auth.uid()) is not null);
create policy "leads_update_authenticated" on public.leads
  for update to authenticated using ((select auth.uid()) is not null) with check ((select auth.uid()) is not null);

create policy "events_select_authenticated" on public.events
  for select to authenticated using ((select auth.uid()) is not null);
create policy "events_insert_authenticated" on public.events
  for insert to authenticated with check ((select auth.uid()) is not null);
create policy "events_update_authenticated" on public.events
  for update to authenticated using ((select auth.uid()) is not null) with check ((select auth.uid()) is not null);
