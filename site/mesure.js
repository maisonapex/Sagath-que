// Compte les visites avec Cloudflare Web Analytics : gratuit, sans cookie, sans reconnaître les visiteurs.
// Jamais sur la page d'une commande : son adresse contient le code secret de l'achat.
if(!location.search.includes('commande'))document.head.append(Object.assign(document.createElement('script'),{type:'module',src:'https://static.cloudflareinsights.com/beacon.min.js?token=c432524f00d14caab4a5708c0ea02454'}));
