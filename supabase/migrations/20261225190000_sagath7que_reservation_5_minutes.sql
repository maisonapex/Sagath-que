-- Une réservation terminée n'est plus effacée ici : la fonction de vente ferme d'abord l'ancienne page de paiement
-- chez Stripe, puis rend l'histoire. Ainsi, deux personnes ne peuvent jamais payer la même.
create or replace function public.saga_reserver(p_ids integer[], p_commande uuid, p_jusqua timestamptz)
returns integer[] language plpgsql set search_path = '' as $$
declare pris integer[];
begin
  perform pg_advisory_xact_lock(720077);
  select array_agg(u.i) into pris from public.saga_unites u where u.i = any (p_ids);
  if pris is not null then return pris; end if;
  insert into public.saga_unites (i, commande, statut, jusqua)
    select distinct x, p_commande, 'reservee', p_jusqua from unnest(p_ids) x;
  return '{}';
end $$;

-- Ce que le site relit toutes les quelques secondes : histoires vendues, secondes restantes de chaque réservation,
-- histoires en vente. Ouvert à tous : ni commande, ni e-mail, ni prix. Les tables, elles, restent fermées.
create function public.saga_direct()
returns jsonb language sql stable security definer set search_path = '' as $$
  select jsonb_build_object(
    'vendues', coalesce((select jsonb_agg(i) from public.saga_unites where statut = 'vendue'), '[]'),
    'delais', coalesce((select jsonb_object_agg(i, ceil(extract(epoch from jusqua - now()))::integer)
      from public.saga_unites where statut = 'reservee' and jusqua > now()), '{}'),
    'pretes', coalesce((select case when valeur = 'toutes' then 'null' else valeur end::jsonb
      from public.saga_reglages where cle = 'pretes'), '[]'));
$$;
revoke all on function public.saga_direct() from public, authenticated;
grant execute on function public.saga_direct() to anon, service_role;
