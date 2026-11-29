# MIXTAPE A-B — v0.4.12

Station de mixage de 2 à 8 playlists YouTube, par DSF.

Version en ligne : https://double-playlist-dsf.earweare.chatgpt.site

## Fonctionnalités

- 2 à 8 lecteurs A–H ajoutés/retirés avec +/−, avec titres et vignettes.
- Lecture, pause, navigation, volume et vitesse par platine.
- Volume et transport généraux.
- Crossfader commun entre groupes X/Y ; affectation X, Y ou Indépendant par lecteur.
- Fondu automatique en millisecondes ou LFO : sinus, triangle, dent de scie, aléatoire lissé.
- LFO réglable de 0,005 à 10 Hz (cycle de 200 à 0,1 s), profondeur et centre.
- Un geste manuel sur le crossfader, Centrer ou un fondu X/Y désactive le LFO.
- Boucles de passage avec repères d’entrée et de sortie.
- Enregistrement et rappel de mixtapes nommées dans le navigateur.

## Lancer en local

Aucune installation de dépendances ni compilation nécessaire. Avec Python 3, depuis la racine du dépôt :

```sh
python3 -m http.server 8000 --directory dist
```

Ouvrir http://localhost:8000. Une connexion Internet est nécessaire pour YouTube. Pour publier, servir le contenu du dossier `dist/` sur un hébergement HTTPS.

## Organisation

Les fichiers HTML, CSS, JavaScript et les images sont dans `dist/`. Les réglages et les mixtapes sont stockés dans le localStorage du navigateur : ils ne sont pas transférés avec le code et restent propres au navigateur et à l’adresse du site.

L’enregistrement d’une mixtape sauvegarde ses réglages, pas un fichier audio. La lecture dépend des autorisations d’intégration des vidéos et du navigateur. Les boucles YouTube ne garantissent pas une jonction sans interruption. Le BPM/TAP et la synchronisation du fondu au tempo sont des pistes discutées, non implémentées dans cette version.

Source importée depuis la version publiée 15, commit `b88f8c7fa2c10cf0a4ffe4840980c924d161638b`.

DSF©2026

## Erreur YouTube 153

Les deux lecteurs définissent `referrerpolicy="strict-origin-when-cross-origin"` avant leur chargement et transmettent l’origine réelle de la page à l’API. Cette configuration est conservée au changement de playlist et au rappel d’une mixtape.

Ne pas ouvrir `dist/index.html` directement en `file://` : utiliser le serveur local décrit ci-dessus ou le site HTTPS. Si l’erreur 153 persiste sur le site, ouvrir son adresse directement dans un onglet et vérifier si une extension ou une politique de confidentialité supprime le référent. Le paramètre `origin` ne remplace pas l’en-tête HTTP `Referer`.

Les modifications du dépôt ne mettent pas automatiquement à jour la version sur chatgpt.site : celle-ci doit être republiée séparément.

## Choisir une playlist dans A ou B

Chaque platine intègre son propre sélecteur entre `@multiplelayer` et `@dsf-xr5tv`, une recherche et une liste de playlists publiques. Cliquer une playlist la charge sur cette platine sans lancer automatiquement la lecture et sans modifier l’autre. Le champ de lien manuel reste disponible.

Configuration initiale : créer une clé dans Google Cloud, activer **YouTube Data API v3**, puis saisir la clé dans **Accès YouTube** sur une platine. La même clé sert aux deux catalogues et reste dans le localStorage de ce navigateur ; elle n’est pas incluse dans les mixtapes ni dans le dépôt. Restreindre la clé à YouTube Data API v3 et aux référents utilisés (par exemple `http://localhost:8000/*`). Les playlists privées et les playlists simplement enregistrées depuis une autre chaîne ne sont pas listées. Toutes les pages du catalogue sont chargées ; ↻ permet son actualisation.

## Versions

La version est affichée en haut de l’application, dans le titre de l’onglet et en pied de page. Chaque livraison incrémentera le numéro : 0.2.1 pour une correction, 0.3.0 pour le prochain ensemble de fonctionnalités. Les liens JavaScript/CSS portent le numéro de version pour éviter de réutiliser les anciens fichiers en cache.

### 0.2.0 — 29 novembre 2026
- Sélection de chaîne et de playlist directement dans A et B.
- Recherche, pagination et actualisation du catalogue public (clé YouTube Data API v3 à configurer une fois).
- Politique de référent explicite et diagnostic de l’erreur 153.
- Numéro de version visible.

Pour mettre à jour une copie clonée avec GitHub Desktop : sélectionner MIXTAPE-A-B, la branche main, puis Fetch origin et Pull origin. Relancer le serveur local si nécessaire, et recharger la page.

### 0.2.1 — 29 novembre 2026
- Menu déroulant Playlist dans chaque platine, sous le choix de chaîne.
- Choisir une entrée charge directement la playlist sur la platine concernée.
- Recherche conservée pour filtrer le menu ; état explicite sans clé ou en cas d’erreur.

### 0.2.2 — 29 novembre 2026
- Lecture, navigation et boucle regroupées sur une ligne compacte.
- Volume et vitesse restent ensemble en dessous ; retour à deux lignes sur les très petites platines.

### 0.2.3 — 29 novembre 2026
- Le panneau Playlists est escamotable indépendamment dans A et B.
- Replié au premier lancement ; état ouvert/fermé mémorisé par platine dans le navigateur.
- Masquer le panneau conserve la sélection et la lecture.

### 0.3.0 — 29 novembre 2026
- Lecteurs A–H ajoutables avec + et retrait du dernier avec −, deux par ligne.
- Mixeur commun X/Y et affectation indépendante par lecteur.
- LFO du crossfade avec fréquence, profondeur, centre et quatre formes.
- Mixtapes : sauvegarde du nombre de lecteurs, des affectations et du LFO ; compatibilité avec les anciennes mixtapes A/B.
- Vérification navigateur : ajout/retrait, rappel ABCD avec groupes et LFO, reprise manuelle. La lecture simultanée de huit vidéos reste dépendante du navigateur et de YouTube.

### 0.3.1 — 29 novembre 2026
- Interface ajustée à la hauteur de fenêtre, collections défilantes et sélecteurs de playlists superposés.
- Grille adaptée au nombre de lecteurs ; mixeur toujours visible.
- Slider logarithmique du LFO de 0,005 à 10 Hz, valeur numérique éditable.

### 0.3.2 — 29 novembre 2026
- Commandes Lecteurs, + et − intégrées au bandeau du haut ; espace récupéré pour les platines.

### 0.3.3 — 29 novembre 2026
- Quatre tranches verticales par défaut : A+B à gauche (X), C+D à droite (Y).
- Crossfade, volume général, transport et LFO dans une colonne centrale.
- La disposition est mise à jour sans déplacer les iframes, pour préserver la lecture.

### 0.4.0 — 29 novembre 2026
- Collections de vidéos locales par piste (sélection multiple), lecture/pause, navigation, vitesse, position et boucles.
- Audio local via Web Audio : gains lissés, crossfade X/Y et volume général ; deux mesures de crête des sommes X/Y sous le LFO. YouTube n’est pas inclus dans ces mesures.
- Fenêtre de projection séparée : fondu entre les mosaïques X/Y, mosaïque de toutes les sources locales, ou piste unique. Le fondu vidéo suit le crossfade et son LFO. Noir affecte seulement l’image.
- La projection dessine les mêmes éléments vidéo que la régie : aucun second lecteur et aucun doublage audio. Conserver la régie ouverte. Déplacer la fenêtre sur l’écran externe puis cliquer sur Plein écran. Échap pour quitter le plein écran.
- Les vidéos YouTube restent utilisables dans le mix audio mais ne sont pas incluses dans la projection. Une piste locale en pause garde sa dernière image.
- Les fichiers restent dans la session du navigateur, sans téléversement. Les mixtapes conservent leurs noms/réglages ; après rechargement, resélectionner les fichiers dans leur ordre initial. Une source manquante reste en attente, sans substitution par YouTube.
- Formats conseillés : MP4 H.264/AAC ou WebM selon les codecs du navigateur. Sortie plafonnée à 1920×1080. La fluidité dépend du nombre de vidéos, de leur résolution et du matériel.
- Tests : `node tests/local-media.cjs` et vérification de syntaxe des scripts. La projection sur un écran physique et les codecs réels restent à vérifier sur la machine de destination.

- Vitesse et destination X/Y placées sur la ligne de lecture ; boucle et volume sur les lignes suivantes.

### 0.4.1 — 29 novembre 2026
- Un seul bouton Lecture/Pause par piste et pour le transport général, avec icône suivant l’état réel des lecteurs.
- En lecture partielle, le bouton général met les pistes en pause ; un nouveau clic lance toutes les pistes prêtes. Arrêt général conservé.

### 0.4.2 — 29 novembre 2026
- Solo et Mute en haut de chaque piste, pour YouTube et les fichiers locaux. Plusieurs solos se cumulent ; Mute garde la priorité. Ces commandes affectent le son, sans arrêter les lecteurs ni masquer la projection.
- États Solo/Mute mémorisés dans la session et les mixtapes.
- Messages explicites pour les vumètres sans audio local et les sorties vidéo sans source compatible.

### 0.4.3 — 29 novembre 2026
- Master stéréo L/R compact sous le LFO : barres RMS, crêtes mémorisées une seconde, témoin de saturation réinitialisable par Crêtes. Mesure dBFS (pas de true-peak).
- Mode Mix local : somme de toutes les pistes locales X/Y/indépendantes après leurs gains, crossfade, Solo/Mute et master. YouTube exclu.
- Mode Retour audio : autoriser les entrées, puis sélectionner un retour/loopback stéréo recevant la sortie du navigateur. Mesure YouTube et autres sources présentes dans ce retour ; ce n’est pas une capture automatique du son système. Aucun signal capturé n’est renvoyé aux haut-parleurs, enregistré ou envoyé sur le réseau.
- Deux tableaux réutilisés, mise à jour à 20 Hz ; aucune duplication des lecteurs.

### 0.4.4 — 29 novembre 2026
- Son indépendant du crossfade vidéo et du LFO par défaut : volumes, Solo/Mute et master restent actifs.
- Option Lier le son au crossfade mémorisée dans les mixtapes et la session.
- Vumètre et accès aux entrées audio retirés de l’interface.

## v0.4.5 — Commandes de volume

- Les gestes sur les volumes retransmettent le niveau même si la valeur précédente était en cache.
- Réapplication du niveau au démarrage de la lecture YouTube et gestion de son mode muet interne.
- Une erreur de volume sur une piste ne bloque plus les autres.
- Vérification : `node tests/volume.cjs` et `node tests/local-media.cjs` (lecteurs simulés).

## v0.4.6 — Une chaîne de volume commune

Piste × master × crossfade audio optionnel = niveau transmis à YouTube. Le curseur YouTube représente ce résultat, pas un gain supplémentaire. Ses modifications sont reportées sur le volume de piste, dans la limite autorisée par le master. Le master à zéro et les exclusions Solo restent prioritaires. Les réponses asynchrones des lecteurs sont attendues avant de traiter une modification native.

## v0.4.7 — Éviter le muet automatique YouTube

Les niveaux nuls sont transmis par setVolume(0), sans activer le bouton muet YouTube. Son état muet ne modifie plus le Mute mémorisé de la piste. Une action manuelle avec un niveau positif rétablit le son ; le LFO ne touche pas à ce bouton.

La synchronisation inverse depuis le curseur YouTube a été retirée : les volumes de MIXTAPE pilotent seuls le niveau, sans interrogation ni correction périodique du lecteur. Utiliser les sliders MIXTAPE pour le mixage.

## v0.4.8 — Lecture avec son

Lecture individuelle et générale réappliquent le niveau et demandent explicitement la sortie du muet YouTube pour les pistes audibles, sans dépendre de son état mis en cache. Un bouton Activer le son apparaît si YouTube reste muet. Aucun réajustement périodique du volume.

## v0.4.9 — Séparer lecture et volume

La sortie du muet est demandée uniquement par Lecture / Activer le son, avant le réglage du niveau. Les sliders, le LFO et les événements YouTube envoient uniquement setVolume, jamais unMute.

## v0.4.10 — Transmission et retour du lecteur

Les sliders ne réécrivent plus les pistes inchangées. Les commandes YouTube sont regroupées à 20 Hz, avec application immédiate du zéro. Après stabilisation du geste, une vérification unique du drapeau muet réactive le son si le niveau demandé est positif ; aucune boucle de réessai. Le titre du slider affiche le niveau demandé et le niveau renvoyé par YouTube. Les rappels différés sont invalidés lors des changements de source.

## v0.4.11 — Initialisation sonore des lecteurs

Les lecteurs prêts demandent explicitement la sortie du muet YouTube avant le réglage du niveau, sans lancer automatiquement la lecture. Mute, Solo et volume nul restent prioritaires.

## v0.4.12 — Retour au contrôle direct du volume

Retour au app.js de la v0.4.3 (source 0f311bf), avec le calcul direct setVolume des premières versions. Seules la préférence et la formule de liaison audio/vidéo sont réintroduites. Suppression des démutages, vérifications et commandes différées ajoutés de 0.4.5 à 0.4.11. Les autres fonctionnalités restent présentes. Cette restauration doit être validée dans le navigateur affecté.

Au démarrage, Mute et Solo sont désactivés sur toutes les pistes : la session automatique ne rétablit plus de coupures cachées. Le rappel explicite des mixtapes conserve ces états. Le centre du mixeur indique les pistes en SOLO.
