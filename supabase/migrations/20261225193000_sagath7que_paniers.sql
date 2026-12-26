-- « Dans le panier de 3 personnes » : le vrai nombre de paniers, compté au fur et à mesure des ajouts et des retraits.
-- Un panier est un numéro au hasard fabriqué par le navigateur, sans nom, e-mail ni adresse IP. Il s'efface après 7 jours.
create table public.saga_paniers (
  panier uuid not null,
  i integer not null,
  vu_le timestamptz not null default now(),
  primary key (panier, i));
create index saga_paniers_vu_le on public.saga_paniers (vu_le);
alter table public.saga_paniers enable row level security;
revoke all on public.saga_paniers from anon, authenticated;
grant all on public.saga_paniers to service_role;

create or replace function public.saga_direct()
returns jsonb language sql stable security definer set search_path = '' as $$
  select jsonb_build_object(
    'vendues', coalesce((select jsonb_agg(i) from public.saga_unites where statut = 'vendue'), '[]'),
    'delais', coalesce((select jsonb_object_agg(i, ceil(extract(epoch from jusqua - now()))::integer)
      from public.saga_unites where statut = 'reservee' and jusqua > now()), '{}'),
    'paniers', coalesce((select jsonb_object_agg(i, n) from (select i, count(*) n
      from public.saga_paniers where vu_le > now() - interval '7 days' group by i) p), '{}'),
    'pretes', coalesce((select case when valeur = 'toutes' then 'null' else valeur end::jsonb
      from public.saga_reglages where cle = 'pretes'), '[]'));
$$;

-- Le site envoie le contenu du panier à chaque changement, et reçoit l'état à jour.
create function public.saga_panier(p_panier uuid, p_ids integer[])
returns jsonb language plpgsql security definer set search_path = '' as $$
begin
  if p_panier is null or p_ids is null or cardinality(p_ids) > 100 then raise exception 'panier invalide'; end if;
  delete from public.saga_paniers where vu_le < now() - interval '7 days' or (panier = p_panier and i <> all (p_ids));
  -- limite de taille, pour que personne ne puisse remplir la base
  if (select count(*) from public.saga_paniers) < 50000 then
    insert into public.saga_paniers (panier, i) select distinct p_panier, x from unnest(p_ids) x where x between 1 and 5000
      on conflict (panier, i) do update set vu_le = now();
  end if;
  return public.saga_direct();
end $$;
revoke all on function public.saga_panier(uuid, integer[]) from public, authenticated;
grant execute on function public.saga_panier(uuid, integer[]) to anon, service_role;
