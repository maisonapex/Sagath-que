-- Espace client : un compte retrouve toutes ses commandes. Le mot de passe est gardé (haché) par Supabase Auth, jamais ici.
create table public.saga_clients (
  id uuid primary key references auth.users (id) on delete cascade,
  email text not null,
  prenom text,
  -- Tant que le site n'envoie pas d'e-mail, l'adresse d'un compte n'est pas vérifiée : ne jamais lui donner
  -- des commandes parce que l'adresse est la même. Il faut le code secret de la commande.
  email_verifie boolean not null default false,
  cree_le timestamptz not null default now(),
  vu_le timestamptz not null default now()
);
alter table public.saga_commandes add column client uuid references public.saga_clients (id) on delete set null;
create index saga_commandes_client on public.saga_commandes (client);

-- Nombre d'essais de création de compte par visiteur (adresse IP chiffrée), remis à zéro au bout d'une heure.
create table public.saga_essais (
  empreinte text primary key,
  n integer not null default 1,
  depuis timestamptz not null default now()
);
create function public.saga_essai(p_empreinte text)
returns integer language sql set search_path = '' as $$
  insert into public.saga_essais as e (empreinte) values (p_empreinte)
  on conflict (empreinte) do update set
    n = case when e.depuis < now() - interval '1 hour' then 1 else e.n + 1 end,
    depuis = case when e.depuis < now() - interval '1 hour' then now() else e.depuis end
  returning e.n;
$$;

-- La base clients du vendeur : chaque compte et chaque acheteur, même sans compte. À lire dans Supabase, jamais depuis le site.
create view public.saga_base_clients with (security_invoker = true) as
with achats as (
  select lower(coalesce(k.email, c.email)) as email, lower(c.email) as email_paiement, c.montant, c.paye_le,
    jsonb_array_length(c.articles) as histoires,
    (select string_agg(a->>'t', ', ') from jsonb_array_elements(c.articles) a) as titres
  from public.saga_commandes c left join public.saga_clients k on k.id = c.client
  where c.statut = 'payee' and c.mode = 'live'
), totaux as (
  select email, count(*) as commandes, sum(histoires) as histoires, round(sum(montant) / 100.0, 2) as total_euros,
    min(paye_le) as premier_achat, max(paye_le) as dernier_achat,
    string_agg(titres, ', ' order by paye_le) as titres, string_agg(distinct email_paiement, ', ') as emails_paiement
  from achats group by email
)
select coalesce(t.email, lower(k.email)) as email, k.prenom, k.id is not null as a_un_compte,
  coalesce(t.commandes, 0) as commandes, coalesce(t.histoires, 0) as histoires, coalesce(t.total_euros, 0) as total_euros,
  t.premier_achat, t.dernier_achat, t.titres, t.emails_paiement, k.cree_le as compte_cree_le, k.vu_le as derniere_visite
from totaux t full join public.saga_clients k on lower(k.email) = t.email;

alter table public.saga_clients enable row level security;
alter table public.saga_essais enable row level security;
revoke all on public.saga_clients, public.saga_essais, public.saga_base_clients from anon, authenticated;
revoke all on function public.saga_essai(text) from public, anon, authenticated;
grant all on public.saga_clients, public.saga_essais to service_role;
grant select on public.saga_base_clients to service_role;
grant execute on function public.saga_essai(text) to service_role;
