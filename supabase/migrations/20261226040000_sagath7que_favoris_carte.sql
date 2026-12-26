-- L'espace client : les favoris, le suivi des publications, le nom de chaîne et la carte enregistrée.
-- « stripe » : le numéro du client chez Stripe. La carte elle-même reste chez Stripe, jamais ici.
alter table public.saga_clients add column chaine text, add column stripe text;

create table public.saga_favoris (
  client uuid not null references public.saga_clients (id) on delete cascade,
  i integer not null,
  cree_le timestamptz not null default now(),
  primary key (client, i)
);
-- Combien d'épisodes de ses histoires la personne a déjà publiés.
create table public.saga_suivi (
  client uuid not null references public.saga_clients (id) on delete cascade,
  i integer not null,
  publies integer not null check (publies >= 0),
  maj_le timestamptz not null default now(),
  primary key (client, i)
);

-- La base clients montre aussi le nom de la chaîne et le nombre de favoris.
create or replace view public.saga_base_clients with (security_invoker = true) as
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
  t.premier_achat, t.dernier_achat, t.titres, t.emails_paiement, k.cree_le as compte_cree_le, k.vu_le as derniere_visite,
  k.chaine, (select count(*) from public.saga_favoris f where f.client = k.id) as favoris
from totaux t full join public.saga_clients k on lower(k.email) = t.email;

alter table public.saga_favoris enable row level security;
alter table public.saga_suivi enable row level security;
revoke all on public.saga_favoris, public.saga_suivi, public.saga_base_clients from anon, authenticated;
grant all on public.saga_favoris, public.saga_suivi to service_role;
grant select on public.saga_base_clients to service_role;
