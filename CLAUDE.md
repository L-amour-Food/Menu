# L'amour Food : menu en digital signage

Vue du menu du jour de la cantina L'amour Food (restaurant partenaire du coworking, Metz), **affichée sur un écran en affichage dynamique** (TV, aucun pointeur, page ouverte en permanence). Dépôt d'origine : `L-amour-Food/Menu`. Prod : https://menu.lamourfood.fr/ (Netlify). Le design néo bistrot est sur `main` (poussé) ; l'utilisateur autorise commit/push/déploiement sur ce dépôt (11/12/2026, « pas critique même si cassé 5 minutes »). Après un push : attendre le déploiement Netlify, puis tester la prod.

## Stack et commandes
- Vue 3 (`<script setup>`) + Vite, `@fontsource-variable/outfit`, QR code. Pas de Pinia/router utilisés.
- `npm run dev` · `npx vite build` (→ `dist/`) · `node --test test/*.test.mjs` (11 tests, logique pure).
- Pas de secret dans le dépôt.

## Organisation
- `src/lib/menu.js` : logique pure et testée.
  - `choisirMenu(menu, maintenant, heureBascule = 14)` → `{quand, courant, suivant}` : avant 14 h le menu du jour, après 14 h celui de demain (« Menu de demain »).
  - `instantDeReference(search, maintenant)` : paramètres de test `?refDate=AAAAMMJJ` et `?refHeure=H`.
  - `platsDuRepas(repas)` → `{ blocs, dessert, specialite }` ; gère buffet (même plat viande/végé), « pas de service », dessert ou végé absents.
  - `decouperPlat`, `libelleJour`, `cleJour`, `heureParis` : tout en Europe/Paris.
- `src/App.vue` : états chargement, erreur, « À bientôt dans la cantina… », menu complet. Rechargement des données toutes les 10 min, recalcul chaque minute, on garde le dernier menu connu si le réseau tombe. QR code = `permalink` si réservable, sinon `/a-la-carte/`. `ajuster()` réduit le texte via `--echelle` s'il déborde.
- `src/style.css` : variables de marque ; `.cadre` en container query avec `--u: min(1cqw, 1.7778cqh)` (tout est dimensionné en `u`, indépendant de la résolution). Paysage : grille carte 58u | marque / photo en arche / réservation. Portrait via `@container (orientation: portrait)`.
- `src/assets/lamourfood/` : **toutes les ressources graphiques** : `logos/` (empilé, une ligne), `legumes/` (un SVG par légume : carotte, citron-1, piment, radis, tomate-grosse-1/2, tomate-petite-1/2, découpés dans la planche du PDF), `illustrations/` (planche complète `illu-legumes.svg`, radis, bouteille, `illu-legumes-masque.svg` abandonné), `charte-PhaseCrea-AmourFood.pdf` (copie de la charte).

## API
L'API du menu renvoie, par repas, un champ `details` qui est **un objet JSON valide** (pas une chaîne Python : une erreur de lecture avait fait croire l'inverse, c'est corrigé). `platsDuRepas` le lit tel quel.

## Charte : Piste 2 « néo bistrot » (version retenue : page 12 du PDF)
**Identité retenue = logo condensé « L'AMOUR FOOD » (empilé ou sur une ligne), pas le logo à « food » en script (page 11, écarté : première erreur de ma part).** Combinaisons : jaune sur olive, rouge sur rose, rose sur vert-noir. Slogan affiché : « Cantinier & traiteur » (remplace « From Metz, with love. » de la charte, 8/12/2026) Palette de 7 couleurs : jaune, orange, rouge, rose, crème, olive, vert-noir.
Source : `~/Downloads/PhaseCréa_AmourFood_Logo_OK.pdf` (PDF vectoriel ; logos extraits avec `pdftocairo -svg` puis sélection par bbox/couleur en Python).
- Couleurs (variables CSS dans `style.css`) : rouge `--rouge`, rose `--rose`, jaune `--jaune`, vert-noir `--vert`, crème `--creme`, olive pour les sous-textes, orange pour les accents. Valeurs exactes : voir `:root` de `src/style.css`.
- Police de la charte : Axiforma (commerciale, non fournie) → remplacée par **Outfit**.

## Décisions et échanges (8/12/2026)
- Demande : cloner, analyser, proposer un relooking ; la vue est destinée à un écran de signalétique ; design = Piste 2 du PDF (logos, couleurs).
- Choix : mise en page indépendante de la résolution, variante portrait, pas d'interaction, timers de rafraîchissement, heure de bascule 14 h.
- Un artefact de comparaison des pistes (https://claude.ai/artifact/UmKeUM7t3L3tk1kVaqdLEb) est dépassé.
- Index : les captures de test sont dans le scratchpad de session (non durable).

## Simplification du design (8/12/2026, retour de l'utilisateur)
Première version jugée « trop chargée » par rapport à la planche de la charte. Refonte en aplats : fond rose, texte vert-noir, **sans** pastilles, cartes, séparateurs, arche, radis ni ombre. Logo ligne rouge en haut de la colonne texte, photo pleine hauteur à droite, bandeau vert-noir (QR + texte) en bas à droite ; en portrait : photo en haut, texte rose, bandeau vert-noir. Garder cette sobriété pour toute évolution.

## Légumes et layout (retours du 8/12/2026)
- Effet « masque / silhouette » des légumes **abandonné** (« ça ne va pas »). Les légumes gardent leurs couleurs d'origine.
- À chaque chargement, **un légume tiré au hasard** (glob de `legumes/*.svg`) s'affiche à côté du logo, en haut de la colonne texte (`.marque` / `.legume-tete`). Sur le thème vert-noir, les parties vert-noir du légume passent en couleur d'accent.
- Écran « À bientôt » : planche complète des légumes en bas à gauche, bloc de texte décalé pour ne pas la chevaucher.
- Photo réduite : paysage colonne de 32u (texte 68u), portrait 38u de haut.

## Bugs trouvés / corrigés
- Mauvais logo au départ (script « food ») : remplacé par le logo condensé retenu ; en-tête passé en vert-noir avec logo rose (30u paysage, 46u portrait).
- Écran « À bientôt » : la décoration légumes recouvrait le titre → décor réduit et collé au coin bas-droit, bloc remonté en portrait (`padding-bottom` 50u).
- Chrome headless affiche parfois erreur/chargement contre l'API réelle : tester avec un serveur factice local (`menu.json`, URL d'API remplacée) et `--virtual-time-budget`.

## État et reste à faire
- Vérifié visuellement : paysage, portrait, buffet, pas de service, aucun menu (captures faites ; la photo reste vide avec les données factices).
- À valider avec l'utilisateur avant commit : rendu final sur vrai écran, puis commit/push et déploiement Netlify.

## Thèmes de couleurs aléatoires (8/12/2026)
- À chaque chargement, `App.vue` tire UNE fois (pas à chaque rafraîchissement des données) un thème parmi 3 et pose `theme-1|2|3` sur `.cadre`. `?theme=1|2|3` force le thème (test).
  1. fond olive `#9c872b`, logo et accents jaune, texte crème ; 2. fond rose, logo et accents rouge, texte vert-noir ; 3. fond vert-noir, logo et accents rose, texte crème.
- `style.css` : variables sémantiques `--fond`, `--texte`, `--accent`, `--legumes` (filigrane) et `--bandeau`, `--bandeau-texte`, `--bandeau-accent` (bandeau de réservation, pris sur un autre thème : vert-noir pour 1 et 2, rose pour 3). N'utiliser `--rose/--vert/--rouge…` directement que pour une couleur de marque fixe.
- Légumes : silhouette unie `illu-legumes-masque.svg` (`currentColor` = `--legumes`), grande, en bas à gauche, derrière le texte (`.legumes` absolu, `z-index:0` ; `.entete/.plats/.bas` en `z-index:1`) ; `.bas` reprend toute la largeur. `illu-legumes.svg` (couleurs propres) n'est plus utilisé.

## Un légume dans le coin quand il n'y a pas de plat (8/12/2026)
- Sans plat, **un seul légume tiré au hasard** s'affiche en bas à droite (`.legume-coin`, `src/App.vue` + `src/style.css`), à la place de la grande planche de légumes (`illu-legumes.svg`, plus utilisée, `.plein-decor` supprimé). Même glob `tousLesLegumes` ; tirage `legumeDuCoin` une fois par chargement, différent de `legumeDuJour` (logo) quand les deux sont à l'écran.
- Deux états : « aucun menu » (`.plein-rose`, légume dans le coin de l'écran, texte décalé par `padding-right` pour ne pas le toucher) et « menu sans plat / pas de service » (`.au-dessus-du-bandeau`, posé juste au-dessus du bandeau QR). Tailles en `--u` (22u paysage, 32u portrait). L'état avec plats n'est pas modifié.
- Thème 3 : `[fill='#21372B']` du légume prend `--accent`, comme pour `.legume-tete`.

## Compatibilité anciens navigateurs : Chromecast / TV (11/12/2026)
Bug constaté sur un Chromecast ancien (casté depuis Home Assistant), version inconnue : reproduit sur **Chrome 100** (BrowserStack Live, Windows 10) : texte minuscule, logo et QR géants.
- **Cause** : `--u: min(1cqw, …)` + `@container` ; unités de conteneur = Chrome 105+. Une variable invalide rend invalide tout `calc(var(--u)*N)`.
- **Correctif** : le cadre est tout l'écran, donc `vw/vh` ; `--u:1vw` par défaut puis `min(1vw,1.7778vh)` dans `@supports (width:min(1px,2px))` ; portrait en `@media (orientation: portrait)` ; calcul JS de `--u` (`App.vue`, `calculerU`) si `min()` n'existe pas (avant Chrome 79) ; `gap` des flex remplacé par `margin` sur `> * + *` (gap flex = Chrome 84) ; `inset` écrit en 4 propriétés ; `build.target` = `es2017/chrome61/safari11` (réécrit `??`).
- **Piège** : en retirant un `gap`, recalculer les marges voisines (ex. `.jour` : gap 2,6u + marge −1,6u = 1u).
- **Piège 2 (vu sur Chrome 100 réel)** : `.plats` centré par `justify-content:center` + `overflow:hidden` : le débordement part en haut ET en bas, et les vieux Chrome ne comptent pas celui du haut dans `scrollHeight` → `ajuster()` ne réduisait pas et l'étiquette « Viande & végé » et la dernière ligne étaient coupées. Remplacé par `margin-top:auto` sur le premier enfant et `margin-bottom:auto` sur le dernier ; `ajuster()` : tolérance 4 px, plancher 0,4, puis si ça déborde encore il réduit **toute la colonne** (`--g` sur `.ecran`, `.carte{--u:calc(var(--u0)*var(--g,1))}`, jusqu'à 0,5) : mesuré sur Chrome 100 réel, la zone des plats ne faisait que 102 px pour 130 px de contenu même à 0,4. `--u0` = unité de base (`--u` en découle) ; garde anti-boucle (`enCours`, `derniereTaille`) car réduire la colonne change la taille observée par le ResizeObserver.
- **Limite** : avant Chrome 61 / Safari 11, `type="module"` n'existe pas → `@vitejs/plugin-legacy` si la TV est plus ancienne.
- **Test** : rendu pixel pour pixel identique avant/après sur Chrome récent (3 thèmes, paysage, portrait, sans plat) et, sous un Chrome 100 simulé (CSS sans cqw/@container), identique au rendu récent. Outils : `../lamourfood-theme/tests/compat/`.

## 11/12/2026 : illustrations et écran « À bientôt »
- Pool de légumes élargi : bouilloire, planche, bouteille, farfalle (lot de 3), rôti (nouveau, remplace l'ancien) ; sur le thème 1 (olive), `[fill='#9C872B']` prend `--accent`. `cursor:none` retiré (le pointeur reste visible). « Cantinier & traiteur » est sous le logo, au-dessus de « À bientôt dans la cantina… ».
