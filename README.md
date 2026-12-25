# Livraison à trottinette

Version : 1.2.2 (2026-12-26)

Jeu 3D de trottinette électrique en ville : livraisons, quêtes et garage.

**▶ Démo en ligne : [https://yoannservices.github.io/livraison-trottinette/](https://yoannservices.github.io/livraison-trottinette/)**

## Fonctionnalités

- Ville ouverte : livraisons de colis, pièces à ramasser, quêtes
- Téléphone en jeu : livraisons, carte, trottinettes
- 10 trottinettes modélisées, de plus en plus grosses et puissantes ; chaque amélioration (freins, pneus, batterie, écran, moteur, 3 niveaux) se voit sur le modèle
- Police : un feu grillé ou un excès de vitesse vu par une patrouille déclenche une poursuite ; 5 niveaux de recherche (plus de voitures, plus rapides, barrages) ; quand tu es à pied, les voitures s’arrêtent à 5 m et des policiers descendent te poursuivre ; un policier t’arrête si tu restes immobile 3 s, bouge pour te dégager
- Chutes : le pilote est éjecté dans la direction du choc, il faut revenir à pied relever la trottinette
- 5 garages avec vitrine, atelier ouvert et bornes de recharge : boutique, atelier, repos ; batterie à gérer
- Ville détaillée : commissariat, commerces à enseigne, maisons avec jardin et allée, parcs arborés avec bassin
- Progression enregistrée automatiquement (`localStorage`)

## Commandes

| Touche | Action |
|---|---|
| Z S Q D (ou flèches) | Accélérer, freiner / reculer, tourner |
| Maj | Wheelie (accélérer pour monter jusqu’à 75°, freiner pour redescendre) ; courir quand on est à pied |
| Espace | Frein arrière : drift en virage, à tenir à l’accélérateur |
| E | Garage |
| T | Téléphone |
| C / M / Tab | Caméra / carte (onglet Courses) / commandes du téléphone |
| Clic + glisser | Tourner la caméra autour de la trottinette (vue 3e personne) |
| Échap | Pause |

## Lancer en local

Aucune installation : ouvrez `index.html` dans un navigateur, ou servez le dossier `public/web/` :

```bash
python -m http.server 8000
```

puis http://localhost:8000/loisirs/livraison-trottinette/

## Structure

- `index.html`, `style.css`
- `js/main.js` : le jeu
- `js/scooters.js` : les modèles 3D des trottinettes
- `js/ville.js` : garages, commissariat, arbres, sols, ciel, voitures de police et policiers

## À savoir

Fan game non officiel : les caractéristiques des trottinettes KUKIRIN sont ajustées pour le jeu.

## Technologies

HTML, CSS et JavaScript ; rendu 3D avec [Three.js](https://threejs.org/) r186 (chargé depuis un CDN par `assets/three-compat.js`). Sans étape de build.

---

Fait partie de [Mes Projets](https://yoannservices.github.io/) · [Portfolio](https://yoannservices.github.io/portfolio/) · par [@yoannservices](https://github.com/yoannservices)

## Fiche technique

- **Menus (2026-12-22)** : pause = Continuer, Recommencer (course annulée, retour au garage), Réglages, Écran titre ; applications du téléphone en petits liens. Titre = Jouer, Réglages, Quitter (retour à l'index du site, `data-quit` ou `window.quitterJeu()`) ; « Nouvelle partie » en deux clics. Règle commune : `Loisirs\prive\REGLES-WEB.md`, « Menus ».
- **Objets de décor** (2026-12-22) : kit commun `assets/props-kit.js`, plus de cube nu : bancs, conteneurs, têtes de lampadaires, feux tricolores.

Résumé de ce que fait le code, tenu à jour à chaque modification : le lire suffit pour vérifier une information sans relire tout le jeu.

- **Code** : `js/scooters.js` (trottinettes), `js/ville.js` (décor et police), puis `js/main.js` (le jeu), scripts classiques, + `assets/building-kit.js` et `props-kit.js`, chargés par `three-compat.js`.
- **DA** : application de coursier sobre. Accueil = titre, trois lignes (solde, livraisons, distance totale si la sauvegarde en a), Jouer ; fond = ville 3D. Téléphone noir mat (overlays `#ovStart`, `#ovPhone`) : onglets Commandes, Messages, Courses, Compte, Atelier, Réglages. Vert désaturé réservé à l’action principale et aux sélections. HUD : chips sombres (solde, batterie, pause, étoiles) et bandeau de course `#bikePhone`, masqué sans course. Bilans = tickets de caisse (`.ticket`). Polices : Barlow et IBM Plex Mono. Fichiers : `index.html`, `style.css`, `js/main.js`.
- **Trottinette du joueur** (`rebuildPlayer`) : `createScooterModels(THREE, RK).build(id, couleur, améliorations)` de `js/scooters.js`, modèles 3D faits en code, sans `.glb` (VEH-01). Reconstruite à chaque achat d'amélioration ou changement de trottinette (0,1 à 0,5 s). Repère : avant = +Z, sol y = 0 ; toutes les attaches sont calculées depuis les cotes de `DESIGNS`. Coût mesuré (Intel UHD 620, 716 × 780) : 1,4 ms par image pour la G2 d'origine, 3,5 ms pour la G6 au maximum ; image complète mesurée en 1.1.0, qualité non notée : 13,8 ms (G2) à 15,4 ms (G6 au maximum).
- **Vitesse** : le monde tourne en m/s, environ trois fois plus vite que le compteur. `indicatedKmh()` est la seule conversion en km/h : compteur, défis, limites des quartiers et police (excès dès que le compteur dépasse le panneau), mode secours. Ne jamais écrire `spd*3.6` pour une règle du jeu. Les défis de vitesse hors de portée des trottinettes possédées ne sont pas proposés.
- **Compteur** : écran du modèle (`drawScreen`), redessiné quand la vitesse, la batterie ou l'alerte change, 12 fois par seconde au plus. L'alerte de l'écran niveau 3 s'allume avec une patrouille à moins de 90 m ou pendant une poursuite.
- **Chute** (`fall`, `stepCrash`) : mur au-dessus de 10 m/s, véhicule au-dessus de 9 m/s d'écart ; en dessous, simple rebond. Élan plafonné à 13 m/s (pilote) et 10 m/s (trottinette) pour qu'ils restent proches. `layDown` calcule l'angle et la hauteur au sol de chaque modèle. Les véhicules poussent la trottinette au lieu de la recouvrir, et les voitures civiles s'arrêtent pour un joueur à pied.
- **Poursuite** (`COPS.lvl`, `chaseSetup`, `chaseStep`) : pointe des voitures = (31 m/s + 60 % de ce que la trottinette du joueur a en plus) × `pace` du niveau (0,7 à 1), au moins `v` ; une voiture sur deux a 12 % de plus. Elles accélèrent comme la trottinette, freinent avant un carrefour où elles tournent, et leur vitesse de rapprochement baisse près du joueur pour ne pas le percuter. Pilote automatique, 60 s, sans barrage : semées 28 fois sur 48 au niveau 1, 14 sur 48 au niveau 2, jamais aux niveaux 3 à 5.
- **Police à pied** : `onFoot()` = joueur tombé, ou remonté depuis moins de 3 s et encore lent. Les unités en chasse s'arrêtent à `FOOT_GAP` = 5 m de carrosserie (`holdStep`), reculent si le joueur approche, et le blindé ne tire pas. Les voitures d'un barrage ne bougent pas. Les policiers attendent à 2 m tant que le joueur est au sol.
- **Hélicoptère de police** (`makeHeli` puis `realHeli`) : `mh6-little-bird.glb` (42manako, CC-BY) sans ses disques de rotor plats (nœuds `helicopter.001` et `.002`), `fitGLB(9.9, 0)`, patins à y = −1. Rotors procéduraux animés gardés : mât au sommet du modèle, rotor de queue à (z min + 0,35).
- **Décor** (`createVille(THREE, RK)` de `js/ville.js`, 2026-12-25) : sols en tuiles jointives à y = 0 (`tile`, le dernier rectangle gagne), marquages à y = 0,03 ; arbres et buissons en `InstancedMesh` par bloc (`trees`), silhouette légère au-delà de 120 m (`THREE.LOD`) ; ciel avec nuages (`sky`). `bake` réunit toutes les matières unies d'un modèle en un ou deux maillages : à garder, sinon le nombre d'appels de dessin triple.
- **Garages** (`garage(nom)`) : 26 × 14 m, façade à 22 m de l'axe de la route ; murs solides dans `userData.boxes` (repère local). Touche E active depuis la route et depuis le parvis (`nearGarage`).
- **Commissariat** (`station`) : bloc `STATION` (x 550, z 200), destination du téléphone, trois voitures garées.
- **Véhicules de police** (`policeBody`) : voiture = `npc/car-wagon.glb`, fourgon = `npc/veh-postvan.glb`, repeints en blanc dans le jeu, livrée POLICE projetée sur la carrosserie, rampe lumineuse posée sur le toit. `buildCar` et `buildVan` ne servent que pendant le chargement. Policier : `officer(peau)`, genoux et coudes articulés.
- **Matières des bâtiments** : tout en `MeshLambertMaterial` ; les vitres ont un reflet de ciel calculé dans leur shader (`onBeforeCompile`), 5 à 7 ms de moins que l'`envMap`.
- **Fluidité** (Intel UHD 620, 1920 × 1080 sans réduction de résolution, neuf vues, mesures bruitées) : 14 à 34 ms par image en Basse, 23 à 43 ms en Moyenne, 23 à 47 ms en Haute, soit environ 10 à 20 % de plus qu'en 1.1.0. Les 60 images par seconde ne sont pas tenues en pleine résolution ; `assets/perf.js` baisse la résolution tout seul. La qualité enregistrée dans le navigateur (`site.quality.v2`) change tout : la noter avec chaque mesure.
- **PNJ** : voitures `assets/models/npc/*.glb`.
- **Caméras (C)** : `GAME.cam` 0 = troisième personne, 1 = vue pilote (œil calé sur l'écran du modèle).
- **Sauvegarde** : `kukicity.v1`.

## Crédits des modèles 3D

Véhicules réels sous licence CC-BY (Sketchfab) : auteurs et licences dans `assets/models/CREDITS.md`.


## Interface (2026-12-11)
Thème sombre et calme (bloc daté à la fin de la feuille de style).
