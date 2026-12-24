// npm test
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { SITE, monte } from './aide.mjs';
import { APRES, FIN, PRIX, grille, prix } from '../supabase/functions/sagath7que/ventes.js';

const G = grille(Date.now()), P = (f, e = 40) => prix({ f, e }, G);
const refus = (code) => (e) => e.code === code;

test('un achat complet : réservée, payée, vendue pour toujours', async () => {
  const { v, achete, paie, S, q } = await monte();
  const { jeton } = await achete([1, 4], { articles: [{ i: 1, kit: true }, { i: 4 }] });
  assert.equal(S.get('cs_1').amount_total, P('short') + P('long') + G.kit);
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
  const site = (nom) => new Function('return ' + new RegExp(nom + '=(\\{.*?\\]\\]\\})').exec(app)[1])();
  assert.deepEqual([site('PRIX'), site('APRES')], [PRIX, APRES]);
  assert.equal(Date.parse(/fin:Date\.parse\('(.*?)'\)/.exec(app)[1]), FIN);
  const E = [30, 39, 40, 49, 50, 59, 60, 74], T = (g) => E.map((e) => prix({ f: 'short', e }, g));
  assert.deepEqual(T(PRIX), [790, 790, 990, 990, 1190, 1190, 1390, 1390]);
  assert.deepEqual(T(APRES), [1990, 1990, 2490, 2490, 2990, 2990, 3490, 3490]);
  for (const s of JSON.parse(lis('histoires.json'))) for (const g of [PRIX, APRES]) assert.equal(prix(s, g) % 100, 90, s.t);
});
test('les prix de Noël s\'arrêtent tout seuls à la date annoncée', async () => {
  const cat = new Map([[1, { i: 1, f: 'short', t: 'Petite', e: 31 }], [2, { i: 2, f: 'short', t: 'Grande', e: 74 }], [3, { i: 3, f: 'long', t: 'Longue', e: 9 }]]);
  for (const [t, total] of [[FIN - 1, 790 + 1390 + 1990 + 490], [FIN, 1990 + 3490 + 4990 + 1290]]) {
    const { S, achete } = await monte({ cat, maintenant: () => t });
    await achete([], { articles: [{ i: 1, kit: true }, { i: 2 }, { i: 3 }] });
    assert.equal(S.get('cs_1').amount_total, total);
  }
});
test('15 % de remise dès 10 histoires, kits offerts compris', async () => {
  const cat = new Map(Array.from({ length: 12 }, (_, k) => [k + 1, { i: k + 1, f: 'short', t: 'H' + k, e: 40 }]));
  const lot = (n) => ({ articles: Array.from({ length: n }, (_, k) => ({ i: k + 1, kit: true })) });
  for (const [n, total] of [[9, 9 * 990], [10, 10 * 841], [12, 12 * 841]]) {
    const { S, achete } = await monte({ cat, maintenant: () => FIN - 1 });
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
test('en vrai paiement, seules les histoires dont les vidéos sont prêtes se vendent', async () => {
  const { achete, q, v } = await monte({ mode: 'live' });
  await assert.rejects(achete([1]), (e) => e.code === 409 && e.corps.pasprets[0] === 1);
  await q("insert into saga_fichiers(i,lien) values(1,'https://fichiers/1')");
  assert.deepEqual((await v.etat()).pretes, [1]); await achete([1]);
});
test('avec l\'envoi par e-mail, toutes les histoires se vendent et l\'adresse n\'est donnée qu\'après le paiement', async () => {
  const { achete, paie, S, v } = await monte({ mode: 'live', parMail: true });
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
