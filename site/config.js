// Réglages du site en ligne.
// image : adresse de la couverture d'une histoire. api : adresse des ventes (vide = paiement simulé).
// direct : ce qui est vendu ou réservé en ce moment, relu toutes les 10 secondes. Sa clé est publique et ne donne accès à rien d'autre.
// panier : reçoit le contenu du panier à chaque changement, pour compter « Dans le panier de 3 personnes ».
// compte et cle : service des comptes clients, avec sa clé publique (vide = pas de compte client).
// paypal : true affiche son logo dans le panier et en bas de page, à mettre seulement si PayPal est activé dans Stripe.
// delai : temps annoncé pour l'envoi des vidéos par e-mail, par exemple '24 heures' (vide = pas affiché).
// vendeur (nom d'entreprise, SIRET, adresse), contact et mediateur : affichés dans les pages légales, à remplir avant l'ouverture au public.
window.SAGA={image:s=>'couvertures/'+s.i+'.webp',api:'https://zadbrlqdctbqkcwosbxo.supabase.co/functions/v1/sagath7que',direct:'https://zadbrlqdctbqkcwosbxo.supabase.co/rest/v1/rpc/saga_direct?apikey=sb_publishable_8i4RT_RN0Mj0oZTPtZt3cg_QarFQBb_',panier:'https://zadbrlqdctbqkcwosbxo.supabase.co/rest/v1/rpc/saga_panier?apikey=sb_publishable_8i4RT_RN0Mj0oZTPtZt3cg_QarFQBb_',compte:'https://zadbrlqdctbqkcwosbxo.supabase.co/auth/v1',cle:'sb_publishable_8i4RT_RN0Mj0oZTPtZt3cg_QarFQBb_',paypal:true,delai:'',vendeur:'Starter Digital, SIRET 984 778 720 00016',contact:'contact@starterdigital.fr',mediateur:''};
