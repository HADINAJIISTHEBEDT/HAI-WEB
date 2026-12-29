-- Run this in your Supabase project's SQL Editor (New query -> Run).
-- It creates the tables used by the static GitHub Pages site (admin content +
-- contact/newsletter forms) and sets Row Level Security so visitors can read
-- content and submit forms, while only the admin can change site content.

create table if not exists public.site_content (
  id text primary key,
  payload text not null,
  updated_at timestamptz not null default now()
);

create table if not exists public.contact_messages (
  id bigserial primary key,
  name text not null,
  email text not null,
  message text not null,
  created_at timestamptz not null default now()
);

create table if not exists public.newsletter_subscribers (
  id bigserial primary key,
  email text not null unique,
  created_at timestamptz not null default now()
);

create table if not exists public.link_click_events (
  id bigserial primary key,
  link_url text not null,
  link_kind text not null default 'other',
  gmail_address text,
  link_label text,
  created_at timestamptz not null default now()
);

grant usage on schema public to anon, authenticated;
grant select on public.site_content to anon, authenticated;
grant insert, update on public.site_content to authenticated;
grant insert on public.contact_messages, public.newsletter_subscribers, public.link_click_events to anon, authenticated;

alter table public.site_content enable row level security;
alter table public.contact_messages enable row level security;
alter table public.newsletter_subscribers enable row level security;
alter table public.link_click_events enable row level security;

drop policy if exists "site_content_public_read" on public.site_content;
create policy "site_content_public_read" on public.site_content
  for select to anon, authenticated using (true);

drop policy if exists "site_content_admin_insert" on public.site_content;
create policy "site_content_admin_insert" on public.site_content
  for insert to authenticated
  with check (auth.jwt() ->> 'email' = 'haisoftwareintellegence@gmail.com');

drop policy if exists "site_content_admin_update" on public.site_content;
create policy "site_content_admin_update" on public.site_content
  for update to authenticated
  using (auth.jwt() ->> 'email' = 'haisoftwareintellegence@gmail.com')
  with check (auth.jwt() ->> 'email' = 'haisoftwareintellegence@gmail.com');

drop policy if exists "contact_messages_public_insert" on public.contact_messages;
create policy "contact_messages_public_insert" on public.contact_messages
  for insert to anon, authenticated with check (true);

drop policy if exists "newsletter_subscribers_public_insert" on public.newsletter_subscribers;
create policy "newsletter_subscribers_public_insert" on public.newsletter_subscribers
  for insert to anon, authenticated with check (true);

drop policy if exists "link_click_events_public_insert" on public.link_click_events;
create policy "link_click_events_public_insert" on public.link_click_events
  for insert to anon, authenticated with check (true);
