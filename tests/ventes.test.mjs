// npm test
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { SITE, monte } from './aide.mjs';
import { LOTS, PRIX, prix } from '../supabase/functions/sagath7que/ventes.js';

const P = (f, e = 15) => prix({ f, e });
const refus = (code) => (e) => e.code === code;

test('un achat complet : réservée, payée, vendue pour toujours', async () => {
  const { v, achete, paie, S, q } = await monte();
  const { jeton } = await achete([1, 4], { articles: [{ i: 1, kit: true }, { i: 4 }] });
  assert.equal(S.get('cs_1').amount_total, P('short') + P('long') + PRIX.kit);
  assert.equal(S.get('cs_1').p.customer_creation, 'always');
  assert.deepEqual((await v.etat()).reservees.sort(), [1, 4]);
  await assert.rejects(achete([1], {}, 'autre'), (e) => e.code === 409 && e.corps.pris[0] === 1);
  assert.equal((await v.commande(jeton)).statut, 'attente');
  await q("insert into saga_fichiers(i,lien) values(1,'https://fichiers/1')");
  paie('cs_1');
  const c = await v.commande(jeton);
  assert.equal(c.statut, 'payee'); assert.equal(c.articles[0].lien, 'https://fichiers/1'); assert.equal(c.articles[1].lien, null);
  assert.deepEqual((await v.etat()).vendues.sort(), [1, 4]);
  await assert.rejects(achete([4], {}, 'autre'), refus(409));
});
test('le message de Stripe confirme aussi, même reçu deux fois', async () => {
  const { v, achete, paie } = await monte();
  const { jeton } = await achete([2]); paie('cs_1');
  await v.evenement({ data: { object: { id: 'cs_1' } } }); await v.evenement({ data: { object: { id: 'cs_1' } } });
  assert.equal((await v.commande(jeton)).statut, 'payee');
});
test('le prix suit le nombre d\'épisodes, et le site affiche la même grille que le paiement', async () => {
  const lis = (f) => readFileSync(new URL('../site/' + f, import.meta.url), 'utf8'), app = lis('app.js');
  assert.deepEqual(new Function('return ' + /PRIX=(\{.*?\]\]\})/.exec(app)[1])(), PRIX);
  assert.deepEqual(JSON.parse(/LOTS=(\[\[.*?\]\])/.exec(app)[1]), LOTS);
  assert.deepEqual([10, 13, 14, 16, 17, 19, 20, 23].map((e) => P('short', e)), [790, 790, 990, 990, 1190, 1190, 1390, 1390]);
  for (const s of JSON.parse(lis('histoires.json'))) {
    assert.equal(prix(s) % 100, 90, s.t);
    if (s.f === 'short') assert.ok(s.e >= 10 && s.e <= 23, `${s.t} : ${s.e} épisodes`);
  }
});
test('kits offerts dès 5 histoires, puis 10 % de remise dès 10 et 15 % dès 15', async () => {
  const cat = new Map(Array.from({ length: 20 }, (_, k) => [k + 1, { i: k + 1, f: 'short', t: 'H' + k, e: 15 }]));
  const lot = (n) => ({ articles: Array.from({ length: n }, (_, k) => ({ i: k + 1, kit: true })) });
  for (const [n, total] of [[4, 4 * 1480], [5, 5 * 990], [9, 9 * 990], [10, 10 * 891], [14, 14 * 891], [15, 15 * 841], [20, 20 * 841]]) {
    const { S, achete } = await monte({ cat });
    await achete([], lot(n)); assert.equal(S.get('cs_1').amount_total, total);
  }
});
test('un faux message ne valide rien', async () => {
  const { v, achete } = await monte();
  const { jeton } = await achete([2]);
  await v.evenement({ type: 'checkout.session.completed', data: { object: { id: 'cs_1', payment_status: 'paid' } } });
  await v.evenement({ data: { object: { id: "x' or 1=1" } } }); await v.evenement(null);
  assert.equal((await v.commande(jeton)).statut, 'attente');
});
test('deux acheteurs en même temps : un seul gagne', async () => {
  const { achete } = await monte();
  const r = await Promise.allSettled([achete([3], {}, 'a'), achete([3], {}, 'b'), achete([3, 6], {}, 'c')]);
  assert.equal(r.filter((x) => x.status === 'fulfilled').length, 1);
});
test('annuler remet en vente, sauf si le paiement est passé', async () => {
  const { v, achete, paie } = await monte();
  const a = await achete([1]); await v.annuler(a.jeton);
  assert.deepEqual((await v.etat()).reservees, []);
  const b = await achete([1]); paie('cs_2'); await v.annuler(b.jeton);
  assert.equal((await v.commande(b.jeton)).statut, 'payee');
});
test('une réservation oubliée redevient libre', async () => {
  const { achete, q, v } = await monte();
  await achete([1]); await q("update saga_unites set jusqua=now()-interval '1 minute'");
  assert.deepEqual((await v.etat()).reservees, []);
  await achete([1], {}, 'autre');
});
test('payé trop tard et déjà pris : remboursé', async () => {
  const { achete, q, v, paie, stripe } = await monte();
  const a = await achete([1]); await q("update saga_unites set jusqua=now()-interval '1 minute'");
  const b = await achete([1], {}, 'autre'); paie('cs_2'); await v.commande(b.jeton);
  paie('cs_1');
  assert.equal((await v.commande(a.jeton)).statut, 'remboursee');
  assert.deepEqual(stripe.remb, ['pi_cs_1']);
  assert.equal((await v.commande(b.jeton)).statut, 'payee');
});
test('kits offerts dès 5 histoires', async () => {
  const { S, achete } = await monte();
  await achete([], { articles: [1, 2, 3, 4, 5].map((i) => ({ i, kit: true })) });
  assert.equal(S.get('cs_1').amount_total, 3 * P('short') + 2 * P('long'));
});
test('paniers refusés', async () => {
  const { achete, v } = await monte();
  for (const a of [[], [7], [99], [1, 1], ['1'], [1.5]]) await assert.rejects(achete(a), refus(400));
  await assert.rejects(achete([1], { accord: false }), refus(400));
  await assert.rejects(achete([1], { retour: 'https://pirate.example/' }), refus(400));
  await assert.rejects(v.commande('abc'), refus(404)); await assert.rejects(v.commande(null), refus(404));
});
test('Stripe en panne : rien ne reste bloqué', async () => {
  const { achete, v, stripe } = await monte(); stripe.casse = true;
  await assert.rejects(achete([1]), refus(502));
  assert.deepEqual((await v.etat()).reservees, []);
});
test('un même visiteur ne peut pas bloquer tout le catalogue', async () => {
  const { achete } = await monte();
  for (const i of [1, 2, 3, 4, 5, 6]) await achete([i], {}, 'ip');
  await assert.rejects(achete([1], {}, 'ip'), refus(429));
});
test('en vrai paiement, seules les histoires mises en vente s\'achètent', async () => {
  const { achete, v } = await monte({ mode: 'live', pretes: [1] });
  assert.deepEqual((await v.etat()).pretes, [1]);
  await assert.rejects(achete([1, 2]), (e) => e.code === 409 && e.corps.pasprets.join() === '2');
  await achete([1]);
  await assert.rejects((await monte({ mode: 'live', pretes: [] })).achete([1]), refus(409));
});
test('quand tout est en vente, l\'adresse de l\'acheteur n\'est donnée qu\'après le paiement', async () => {
  const { achete, paie, S, v } = await monte({ mode: 'live' });
  assert.equal((await v.etat()).pretes, null);
  const { jeton } = await achete([1, 4]);
  assert.match(S.get('cs_1').p.payment_intent_data.description, /Histoire 1, Histoire 4/);
  assert.equal((await v.commande(jeton)).email, null);
  paie('cs_1');
  assert.equal((await v.commande(jeton)).email, 'client@exemple.fr');
});
test('le lien n\'est jamais donné avant le paiement', async () => {
  const { achete, q, v } = await monte();
  await q("insert into saga_fichiers(i,lien) values(1,'https://fichiers/1')");
  const { jeton } = await achete([1]);
  assert.ok(!JSON.stringify([await v.etat(), await v.commande(jeton)]).includes('fichiers/1'));
});
