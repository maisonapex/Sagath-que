# Sagath7que

Boutique d'histoires vidéo vendues une seule fois chacune.

- `site/` : le site, servi tel quel, sans construction. Sur Cloudflare Pages : branche `main`, commande `exit 0`, dossier `site`. Adresse prévue : https://sagath7que.pages.dev. Les en-têtes de sécurité sont dans `site/_headers`.
- `supabase/migrations/` : la base des ventes (tables `saga_…`). La clé primaire de `saga_unites` empêche deux acheteurs pour la même histoire.
- `supabase/functions/sagath7que/` : les ventes. Elle calcule les prix, réserve, ouvre le paiement Stripe, vérifie le paiement et donne les liens.
- `tests/` : essais avec une vraie base Postgres en mémoire et un faux Stripe.

## Essayer sur son ordinateur

```
npm install
npm test        # les règles de vente
npm run essai   # le site complet avec un faux formulaire Stripe, sur http://127.0.0.1:8100
```

## Comment se passe une vente

1. L'acheteur passe au paiement : ses histoires sont réservées 31 minutes, avec 10 minutes de marge.
2. Il paie dans le formulaire de Stripe, affiché sur la page « Paiement » du site (`site/paiement.js`). Sa carte part directement chez Stripe, le site ne la voit jamais. L'argent arrive sur le compte Stripe du vendeur.
3. Stripe prévient la fonction, qui redemande à Stripe si la commande est vraiment payée.
4. Les histoires passent en « Plus disponible » pour tout le monde. L'acheteur trouve ses liens et son certificat sur sa page d'achat.
5. Si une histoire a été prise entre-temps, il est remboursé automatiquement.

## Réglages

- Clés Stripe : deux secrets de la fonction Supabase, du même mode. `SAGATH7QUE_STRIPE_KEY` = clé secrète (`sk_…`), jamais dans ce dépôt. `SAGATH7QUE_STRIPE_PUBLIC` = clé publique (`pk_…`). Une clé `sk_test_` ouvre le mode test, une clé `sk_live_` ouvre les vraies ventes.
- La version de `stripe.js` (`endive`, dans `site/paiement.js`) va avec la version d'API de `stripe.js` de la fonction (`2026-12-16.endive`) : changer les deux ensemble.
- Les vidéos partent par e-mail après l'achat : l'adresse de l'acheteur est dans Stripe et sur la commande. Le délai annoncé se règle dans `site/config.js` (`delai`). Si un lien est mis dans la table `saga_fichiers` (`i` = numéro de l'histoire, `lien`, `lien_kit`), il s'affiche aussi sur la page d'achat.
- Espace client : `site/compte.js` (page « Mon compte ») et `comptes.js` dans la fonction. Les comptes sont tenus par Supabase Auth, la fiche client est dans `saga_clients`, et chaque commande garde son compte dans la colonne `client`. L'adresse d'un compte n'est pas vérifiée tant que le site n'envoie pas d'e-mail : une commande n'entre dans un compte que si elle est passée en étant connecté, ou avec son code secret.
- Favoris et suivi des publications : tables `saga_favoris` et `saga_suivi`, écrites par `POST /ranger`. Sans compte, les favoris restent dans le navigateur ; ils entrent dans le compte à la connexion.
- Carte enregistrée : `cartes.js`. Elle est gardée par Stripe, la base ne garde que le numéro de client (`saga_clients.stripe`). Un paiement ne part que si la personne appuie sur « Payer ». Avant de changer à la main le mot de passe de quelqu'un, ou de supprimer son compte, supprimer aussi son client dans le tableau de bord de Stripe (sa carte part avec), ou au moins vider `saga_clients.stripe` pour que le compte ne propose plus cette carte.
- Base clients : la vue `saga_base_clients` réunit les comptes et les acheteurs sans compte. Elle se lit dans Supabase, jamais depuis le site.
- Avant de passer en vraies ventes, vider les achats de test : `delete from saga_unites; delete from saga_commandes where mode = 'test';`
- Adresses où le site a le droit de vendre : réglage `adresses` de la table `saga_reglages`, par exemple `["https://sagath7que.pages.dev"]`. Il est lu au démarrage de la fonction.
- Histoires en vente : réglage `pretes` de la même table. `toutes`, ou la liste des numéros, par exemple `[12,45]`. Les autres affichent « Bientôt en vente ». Pris en compte tout de suite.
- Vendeur (nom, SIRET, adresse), e-mail de contact et médiateur : `site/config.js`, à remplir avant l'ouverture au public.
- Couvertures : `site/couvertures/<numéro>.webp`. Une histoire sans couverture n'est pas dans `site/histoires.json`.
