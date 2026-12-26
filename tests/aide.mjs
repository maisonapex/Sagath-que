// Pour les essais : vraie base Postgres en mémoire (PGlite) et faux Stripe.
import { readFileSync, readdirSync } from 'node:fs';
import { PGlite } from '@electric-sql/pglite';
import { ventes } from '../supabase/functions/sagath7que/ventes.js';
import { comptes } from '../supabase/functions/sagath7que/comptes.js';
import { cartes } from '../supabase/functions/sagath7que/cartes.js';

export const SITE = 'https://sagath7que.netlify.app';
const CAT = new Map([[1, 'short'], [2, 'short'], [3, 'short'], [4, 'long'], [5, 'long'], [6, 'short'], [7, 'short']].map(([i, f]) => [i, { i, f, t: 'Histoire ' + i, e: 15, ...(i === 7 ? { v: 1 } : {}) }]));
export async function monte({ mode = 'test', site = SITE, cat = CAT, pretes = null } = {}) {
  const pg = new PGlite();
  await pg.exec('create role anon; create role authenticated; create role service_role; create schema auth; create table auth.users (id uuid primary key default gen_random_uuid(), email text unique, mdp text);');
  const dos = new URL('../supabase/migrations/', import.meta.url);
  for (const f of readdirSync(dos).sort()) await pg.exec(readFileSync(new URL(f, dos), 'utf8'));
  const q = async (s, p) => (await pg.query(s, p)).rows, un = async (s, p) => (await q(s, p))[0] ?? null;
  const c = (r) => r && { ...r, numero: Number(r.numero) };
  const db = {
    pretes: async () => pretes,
    unites: () => q('select i,commande,statut,jusqua from saga_unites'),
    fichiers: (ids) => ids ? q('select * from saga_fichiers where i=any($1)', [ids]) : q('select * from saga_fichiers'),
    nouvelle: async (x) => c(await un('insert into saga_commandes(articles,montant,mode,empreinte,client) values($1,$2,$3,$4,$5) returning *', [JSON.stringify(x.articles), x.montant, x.mode, x.empreinte, x.client])),
    essais: async (e, d) => Number((await un("select count(*) n from saga_commandes where empreinte=$1 and statut in ('attente','annulee') and cree_le>=$2", [e, d])).n),
    reserver: async (ids, id, j) => (await un('select saga_reserver($1,$2,$3) r', [ids, id, j])).r,
    finaliser: async (id, m) => (await un('select saga_finaliser($1,$2) r', [id, m])).r,
    prolonger: (id, j) => q("update saga_unites set jusqua=$2 where commande=$1 and statut='reservee'", [id, j]),
    liberer: (id) => q('select saga_liberer($1)', [id]),
    session: (id, s) => q('update saga_commandes set session_id=$2 where id=$1', [id, s]),
    statut: (id, s) => q('update saga_commandes set statut=$2 where id=$1', [id, s]),
    parId: async (id) => c(await un('select * from saga_commandes where id=$1', [id])),
    parJeton: async (j) => c(await un('select * from saga_commandes where jeton=$1', [j])),
    parSession: async (s) => c(await un('select * from saga_commandes where session_id=$1', [s])),
    client: (x) => un('insert into saga_clients(id,email,prenom) values($1,$2,$3) on conflict (id) do update set email=excluded.email, prenom=coalesce(excluded.prenom,saga_clients.prenom), vu_le=now() returning *', [x.id, x.email, x.prenom ?? null]),
    commandesDe: async (id) => (await q("select * from saga_commandes where client=$1 and statut in ('payee','remboursee','attente') order by numero desc", [id])).map(c),
    rattacher: (id, l) => q('update saga_commandes set client=$1 where jeton=any($2) and client is null', [id, l]),
    essai: async (e) => (await un('select saga_essai($1) n', [e])).n,
    fiche: (id, f) => un('update saga_clients set prenom=$2, chaine=$3 where id=$1 returning *', [id, f.prenom, f.chaine]),
    lieStripe: async (id, s, avant) => await un('update saga_clients set stripe=$2 where id=$1 and stripe is not distinct from $3 returning *', [id, s, avant]) ?? await un('select * from saga_clients where id=$1', [id]),
    favoris: async (id) => (await q('select i from saga_favoris where client=$1 order by cree_le desc, i desc', [id])).map((x) => x.i),
    aimer: (id, l) => q('insert into saga_favoris(client,i) select $1, unnest($2::int[]) on conflict do nothing', [id, l]),
    plusAimer: (id, l) => q('delete from saga_favoris where client=$1 and i=any($2)', [id, l]),
    suivi: async (id) => Object.fromEntries((await q('select i,publies from saga_suivi where client=$1', [id])).map((x) => [x.i, x.publies])),
    suivre: (id, i, n) => q('insert into saga_suivi(client,i,publies) values($1,$2,$3) on conflict (client,i) do update set publies=excluded.publies', [id, i, n]),
  };
  const S = new Map(), remb = [], clients = new Map(), pms = new Map(); let n = 0;
  const existe = (id) => { if (!clients.has(id)) throw new Error(`No such customer: '${id}'`); return clients.get(id); };
  const stripe = {
    mode, S, remb, clients, pms, casse: false, sansCarte: false, clePublique: 'pk_faux',
    async client(p, id) { if (stripe.sansCarte) throw new Error('panne'); const k = id ?? 'cus_' + (clients.size + 1); if (id) existe(id); clients.set(k, { ...clients.get(k), ...p, id: k }); return clients.get(k); },
    async cartes(id) { if (stripe.sansCarte) throw new Error('panne'); existe(id); return [...pms.values()].filter((x) => x.customer === id).reverse(); },
    async montrable(id) { pms.get(id).allow_redisplay = 'always'; },
    async oublie(id) { pms.delete(id); },
    async enregistre(p) { const id = 'cs_' + ++n; existe(p.customer); S.set(id, { id, client_secret: id + '_secret', status: 'open', payment_status: 'unpaid', metadata: p.metadata, p }); return S.get(id); },
    async session(p) { if (stripe.casse || (stripe.sansCarte && p.customer)) throw new Error('panne'); const id = 'cs_' + ++n; S.set(id, { id, client_secret: id + '_secret', status: 'open', payment_status: 'unpaid', metadata: p.metadata, currency: 'eur', amount_total: p.line_items.reduce((t, l) => t + l.quantity * l.price_data.unit_amount, 0), p }); return S.get(id); },
    async lire(id) { return S.get(id); },
    async expirer(id) { if (S.get(id).status !== 'open') throw new Error('session fermée'); S.get(id).status = 'expired'; },
    async paiement(id) { return { id, status: stripe.banque ?? 'requires_payment_method' }; },
    async rembourser(pi) { remb.push(pi); },
  };
  const paie = (id) => Object.assign(S.get(id), { status: 'complete', payment_status: 'paid', payment_intent: 'pi_' + id, customer_details: { email: 'client@exemple.fr' } });
  // comme Stripe : la carte tapée est rattachée au client si la personne l'a demandé
  const attache = (client, last4, allow_redisplay = 'unspecified', an = 2030) => { const id = 'pm_' + (pms.size + 1) + last4; pms.set(id, { id, customer: client, allow_redisplay, card: { brand: 'visa', display_brand: 'visa', last4, exp_month: 12, exp_year: an, fingerprint: 'f' + last4 } }); return id; };
  const catalogue = async () => cat, ca = cartes({ db, stripe, sites: [site] });
  const v = ventes({ db, stripe, catalogue, sites: [site], urlApi: 'x', clientStripe: ca.client });
  // faux Supabase Auth : le jeton d'accès est « ey » suivi du numéro de la personne
  const auth = {
    cree: async (e, m) => un('insert into auth.users(email,mdp) values($1,$2) on conflict (email) do nothing returning id, email', [e, m]),
    qui: async (a) => /^ey[0-9a-f-]{36}$/.test(a) ? un('select id, email from auth.users where id=$1', [a.slice(2)]) : null,
    entre: async (e, m) => un('select id, email from auth.users where email=lower($1) and mdp=$2', [e, m]),
  };
  const cl = comptes({ db, auth, verifie: v.verifie, cartes: ca, catalogue });
  const inscrit = async (email, e = 'ip') => { await cl.inscription({ email, mdp: 'motdepasse', prenom: 'Léa' }, e); return 'ey' + (await auth.entre(email, 'motdepasse')).id; };
  const achete = (ids, plus = {}, e = 'ip', client = null) => v.achat({ accord: true, retour: site + '/', articles: ids.map((i) => ({ i })), ...plus }, e, client);
  return { pg, q, db, stripe, paie, attache, v, achete, S, cl, auth, inscrit };
}
