# tggff_off Craft — tggff_off édition

Jeu de blocs pour Android, en français, tactile et compatible manette.

## Télécharger l'APK
1. Onglet **Actions** : attends que « APK Android » soit vert (environ 10 à 20 minutes).
2. Onglet **Code**, rubrique **Releases** : télécharge `tggff_off-Craft.apk`.
3. Ouvre le fichier sur ton téléphone et autorise l'installation.

Chaque modification envoyée sur `main` fabrique un nouvel APK.

## Modifier
| Quoi | Où |
|---|---|
| Menus (accueil, jouer, création, pause) | `src/tggff/` |
| Couleurs et boutons | `src/tggff/theme.css` |
| Traductions | `src/tggff/fr.json` |
| Logo, icône, fond | `scripts/tggff/makeArt.py` |
| Application Android | `android/` |

## Crédits et limites
- Basé sur [minecraft-web-client](https://github.com/zardoy/minecraft-web-client) de zardoy (licence MIT, voir `LICENSE`).
- Projet non officiel, non affilié à Mojang ni Microsoft. Les textures et sons du jeu d'origine appartiennent à Mojang : usage personnel uniquement, pas de publication sur un magasin d'applications.
- `android/app/sideload.keystore` est une clé de signature publique, seulement pour installer l'APK à la main.
