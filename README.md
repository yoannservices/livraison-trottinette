# Livraison à trottinette

Version : 1.0.0 (2026-12-25)

Jeu 3D de trottinette électrique en ville : livraisons, quêtes et garage.

**▶ Démo en ligne : [https://yoannservices.github.io/livraison-trottinette/](https://yoannservices.github.io/livraison-trottinette/)**

## Fonctionnalités

- Ville ouverte : livraisons de colis, pièces à ramasser, quêtes
- Téléphone en jeu : livraisons, carte, trottinettes
- Police : un feu grillé ou un excès de vitesse vu par une patrouille déclenche une poursuite ; 5 niveaux de recherche (plus de voitures, plus rapides, barrages) ; un policier peut descendre de sa voiture et t’arrêter si tu restes immobile 3 s
- Chutes : le pilote est éjecté dans la direction du choc, il faut revenir à pied relever la trottinette
- Garage : boutique, atelier, repos ; batterie à gérer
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
npx --yes http-server . -p 5180 -c-1 -o
```

puis http://localhost:5180/loisirs/livraison-trottinette/

## Structure

- `index.html`, `style.css`
- `js/main.js` : le jeu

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

- **Code** : un seul fichier `js/main.js` (script classique) + `assets/building-kit.js`, chargés par `three-compat.js`.
- **DA** : application de coursier sobre. Accueil = titre, trois lignes (solde, livraisons, distance totale si la sauvegarde en a), Jouer ; fond = ville 3D. Téléphone noir mat (overlays `#ovStart`, `#ovPhone`) : onglets Commandes, Messages, Courses, Compte, Atelier, Réglages. Vert désaturé réservé à l’action principale et aux sélections. HUD : chips sombres (solde, batterie, pause, étoiles) et bandeau de course `#bikePhone`, masqué sans course. Bilans = tickets de caisse (`.ticket`). Polices : Barlow et IBM Plex Mono. Fichiers : `index.html`, `style.css`, `js/main.js`.
- **Trottinette du joueur** (`rebuildPlayer`) : le modèle procédural est purgé (pilote et compteur gardés) et remplacé par un vrai modèle :
  - toutes sauf la G6 : `tier-scooter.glb` (Niilo Poutanen, CC-BY), `fitGLB(1.3, π)`, échelle k = (front − rear) / 0,97 pour poser ses roues (z = +0,49 / −0,48) sur les cotes de `SCOOTER_DESIGNS` ;
  - G6 : `kukirin-g25.glb` (Kukirin G25 Pro, photogrammétrie d'un bloc, 8,9 Mo, chargé seulement quand la G6 est choisie), `fitGLB(1.3, 0)`, essieux mesurés aux points de contact au sol (y < 0,015, |x| < 0,06).
- **Compteur** (`seatDisplay`) : posé sur le haut du guidon du vrai modèle (point le plus haut près de l'axe, z moyen des points à moins de 3 cm), échelle 0,55.
- **Hélicoptère de police** (`makeHeli` puis `realHeli`) : `mh6-little-bird.glb` (42manako, CC-BY) sans ses disques de rotor plats (nœuds `helicopter.001` et `.002`), `fitGLB(9.9, 0)`, patins à y = −1. Rotors procéduraux animés gardés : mât au sommet du modèle, rotor de queue à (z min + 0,35).
- **PNJ** : voitures `assets/models/npc/*.glb`.
- **Caméras (C)** : `GAME.cam` 0 = troisième personne, 1 = vue pilote.
- **Sauvegarde** : `kukicity.v1`.

## Crédits des modèles 3D

Véhicules réels sous licence CC-BY (Sketchfab) : auteurs et licences dans `assets/models/CREDITS.md`.


## Interface (2026-12-11)
Thème sombre et calme (bloc daté à la fin de la feuille de style).
