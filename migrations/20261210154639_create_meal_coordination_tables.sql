-- TableForAll: public meal requests with organizer ownership and public partner offers.
-- Public fields are limited to event coordination details; never store personal contact data here.

create table public.meal_requests (
  id uuid primary key default gen_random_uuid(),
  owner_id text not null default auth.uid() references auth."user"(id) on delete cascade,
  title text not null check (char_length(title) between 3 and 120),
  event_at timestamptz not null,
  location_label text not null check (char_length(location_label) between 1 and 160),
  servings_needed integer not null check (servings_needed between 1 and 5000),
  needs jsonb not null default '[]'::jsonb check (jsonb_typeof(needs) = 'array'),
  notes text not null default '' check (char_length(notes) <= 2000),
  is_public boolean not null default true,
  created_at timestamptz not null default now()
);

create index meal_requests_owner_idx on public.meal_requests (owner_id);
create index meal_requests_event_at_idx on public.meal_requests (event_at);
alter table public.meal_requests enable row level security;

create policy "meal_requests_public_or_owner_select" on public.meal_requests for select
  to anon, authenticated using (is_public or owner_id = (select auth.uid()));
create policy "meal_requests_owner_insert" on public.meal_requests for insert
  to authenticated with check (owner_id = (select auth.uid()));
create policy "meal_requests_owner_update" on public.meal_requests for update
  to authenticated using (owner_id = (select auth.uid()))
  with check (owner_id = (select auth.uid()));
create policy "meal_requests_owner_delete" on public.meal_requests for delete
  to authenticated using (owner_id = (select auth.uid()));
grant select on public.meal_requests to anon, authenticated;
grant insert, update, delete on public.meal_requests to authenticated;

create table public.partner_offers (
  id uuid primary key default gen_random_uuid(),
  request_id uuid not null references public.meal_requests(id) on delete cascade,
  partner_id text not null default auth.uid() references auth."user"(id) on delete cascade,
  partner_name text not null check (char_length(partner_name) between 2 and 120),
  servings integer not null check (servings between 1 and 5000),
  coverage jsonb not null default '[]'::jsonb check (jsonb_typeof(coverage) = 'array'),
  created_at timestamptz not null default now(),
  unique (request_id, partner_id)
);

create index partner_offers_request_idx on public.partner_offers (request_id);
create index partner_offers_partner_idx on public.partner_offers (partner_id);
alter table public.partner_offers enable row level security;

create policy "offers_visible_with_public_request_or_to_partner" on public.partner_offers for select
  to anon, authenticated using (
    partner_id = (select auth.uid())
    or exists (
      select 1 from public.meal_requests r
      where r.id = request_id and (r.is_public or r.owner_id = (select auth.uid()))
    )
  );
create policy "offers_insert_by_partner_for_public_request" on public.partner_offers for insert
  to authenticated with check (
    partner_id = (select auth.uid())
    and exists (select 1 from public.meal_requests r where r.id = request_id and r.is_public)
  );
create policy "offers_update_by_partner" on public.partner_offers for update
  to authenticated using (partner_id = (select auth.uid()))
  with check (partner_id = (select auth.uid()));
create policy "offers_delete_by_partner" on public.partner_offers for delete
  to authenticated using (partner_id = (select auth.uid()));
grant select on public.partner_offers to anon, authenticated;
grant insert, update, delete on public.partner_offers to authenticated;

