// Réglages du site en ligne.
// image : adresse de la couverture d'une histoire. api : adresse des ventes (vide = paiement simulé).
// paypal : true affiche son logo dans le panier et en bas de page, à mettre seulement si PayPal est activé dans Stripe.
// delai : temps annoncé pour l'envoi des vidéos par e-mail, par exemple '24 heures' (vide = pas affiché).
// vendeur (nom d'entreprise, SIRET, adresse), contact et mediateur : affichés dans les pages légales, à remplir avant l'ouverture au public.
window.SAGA={image:s=>'couvertures/'+s.i+'.webp',api:'https://zadbrlqdctbqkcwosbxo.supabase.co/functions/v1/sagath7que',paypal:true,delai:'',vendeur:'Starter Digital, SIRET 984 778 720 00016',contact:'contact@starterdigital.fr',mediateur:''};
