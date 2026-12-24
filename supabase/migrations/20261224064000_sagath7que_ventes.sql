-- Sagath7que : ventes à exemplaire unique. Tables séparées du reste du projet (préfixe saga_).
create table public.saga_commandes (
  id uuid primary key default gen_random_uuid(),
  numero bigint generated always as identity,
  jeton text not null unique default replace(gen_random_uuid()::text || gen_random_uuid()::text, '-', ''),
  statut text not null default 'attente' check (statut in ('attente','payee','annulee','conflit','remboursee')),
  articles jsonb not null,
  montant integer not null check (montant > 0),
  email text,
  session_id text unique,
  mode text not null check (mode in ('test','live')),
  empreinte text,
  cree_le timestamptz not null default now(),
  paye_le timestamptz
);
create index saga_commandes_empreinte on public.saga_commandes (empreinte, cree_le);

-- Une ligne par histoire réservée ou vendue : la clé primaire empêche deux acheteurs pour la même histoire.
create table public.saga_unites (
  i integer primary key,
  commande uuid not null references public.saga_commandes (id),
  statut text not null check (statut in ('reservee','vendue')),
  jusqua timestamptz
);
create index saga_unites_commande on public.saga_unites (commande);

-- Lien de livraison de chaque histoire (jamais envoyé au site avant le paiement).
create table public.saga_fichiers (
  i integer primary key,
  lien text not null,
  lien_kit text,
  ajoute_le timestamptz not null default now()
);

create table public.saga_reglages (cle text primary key, valeur text not null);

alter table public.saga_commandes enable row level security;
alter table public.saga_unites enable row level security;
alter table public.saga_fichiers enable row level security;
alter table public.saga_reglages enable row level security;
revoke all on public.saga_commandes, public.saga_unites, public.saga_fichiers, public.saga_reglages from anon, authenticated;

-- Réserve toutes les histoires d'un coup, ou aucune. Renvoie celles qui sont déjà prises.
create function public.saga_reserver(p_ids integer[], p_commande uuid, p_jusqua timestamptz)
returns integer[] language plpgsql set search_path = '' as $$
declare pris integer[];
begin
  perform pg_advisory_xact_lock(720077);
  delete from public.saga_unites where statut = 'reservee' and jusqua < now();
  select array_agg(u.i) into pris from public.saga_unites u where u.i = any (p_ids);
  if pris is not null then return pris; end if;
  insert into public.saga_unites (i, commande, statut, jusqua)
    select distinct x, p_commande, 'reservee', p_jusqua from unnest(p_ids) x;
  return '{}';
end $$;

-- Confirme un paiement. Renvoie les histoires qu'un autre acheteur aurait prises entre-temps (vide = tout va bien).
create function public.saga_finaliser(p_commande uuid, p_email text)
returns integer[] language plpgsql set search_path = '' as $$
declare ids integer[]; perdus integer[]; etat text;
begin
  perform pg_advisory_xact_lock(720077);
  select statut, (select array_agg((a->>'i')::integer) from jsonb_array_elements(articles) a)
    into etat, ids from public.saga_commandes where id = p_commande for update;
  if etat is null then raise exception 'commande inconnue'; end if;
  if etat in ('payee','conflit','remboursee') then return '{}'; end if;
  select array_agg(u.i) into perdus from public.saga_unites u
    where u.i = any (ids) and u.commande <> p_commande and (u.statut = 'vendue' or u.jusqua >= now());
  if perdus is not null then
    update public.saga_commandes set statut = 'conflit', email = p_email, paye_le = now() where id = p_commande;
    delete from public.saga_unites where commande = p_commande and statut = 'reservee';
    return perdus;
  end if;
  insert into public.saga_unites (i, commande, statut, jusqua)
    select distinct x, p_commande, 'vendue', null::timestamptz from unnest(ids) x
    on conflict (i) do update set commande = excluded.commande, statut = 'vendue', jusqua = null;
  update public.saga_commandes set statut = 'payee', email = p_email, paye_le = now() where id = p_commande;
  return '{}';
end $$;

-- Rend les histoires d'une commande abandonnée.
create function public.saga_liberer(p_commande uuid)
returns void language plpgsql set search_path = '' as $$
begin
  perform pg_advisory_xact_lock(720077);
  update public.saga_commandes set statut = 'annulee' where id = p_commande and statut = 'attente';
  if found then delete from public.saga_unites where commande = p_commande and statut = 'reservee'; end if;
end $$;

revoke all on function public.saga_reserver(integer[], uuid, timestamptz), public.saga_finaliser(uuid, text), public.saga_liberer(uuid) from public, anon, authenticated;
grant execute on function public.saga_reserver(integer[], uuid, timestamptz), public.saga_finaliser(uuid, text), public.saga_liberer(uuid) to service_role;
grant all on public.saga_commandes, public.saga_unites, public.saga_fichiers, public.saga_reglages to service_role;
