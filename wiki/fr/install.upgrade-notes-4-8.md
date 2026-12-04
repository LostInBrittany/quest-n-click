# Notes de mise à jour : 4.8

Ce que la 4.8.0 a changé. Rien à modifier dans un jeu : il se construit, se joue et se sauvegarde comme en 4.7.4.
Chaque ajout est facultatif, et un jeu qui n'en utilise aucun garde son empreinte logique.

La mise à jour elle-même : [Mettre à jour](install.upgrade.md).

<a name="from-4-7-4-to-4-8-0"></a>
<!-- applies: 4.8.0.. -->

## De la 4.7.4 à la 4.8.0 « Portraits »

Rien à changer dans un jeu : il se construit, se joue et se sauvegarde comme en 4.7.4. La 4.8.0 ajoute quatre choses
qu'un jeu peut utiliser, toutes pour un jeu où les choix du joueur se voient : une carte chargée, un avatar composé par
le joueur, un mini-jeu qui travaille avec l'histoire.

**Dans un jeu**, chacun facultatif :

- **Une bulle de choix pour une épingle chargée** : `map.joined: 'bubble'` garde une ville où plusieurs lieux se
  rejoignent en une seule épingle de taille normale, avec un badge qui les compte ; un toucher ouvre une bulle avec une
  ligne par lieu ouvert ([Carte du monde](create.world-map.md#bubble)). La valeur par défaut, `'row'`, garde les visages
  côte à côte comme avant.
- **Le « ! » de la carte où l'on veut** : `newsAt: [dx, dy]`, sur la carte ou sur un lieu, place le marqueur de
  nouveauté à la `pos` du lieu plus ce décalage ([Carte du monde](create.world-map.md#news-at)). Sans lui, il reste où
  il était.
- **Des images empilées à partir de drapeaux** : `stacks` dans `game.ts` nomme des images faites de calques dont les
  noms viennent de drapeaux, et l'id d'une pile va partout où va un id d'image ([Images](create.images.md#stacks)).
  `npm run assets` garde la toile entière d'un calque : dessinez les calques d'une même pile sur des toiles de même
  taille, alignées.
- **Un mini-jeu qui lit et écrit des drapeaux** : `{ minigame, reads, writes }` donne au mini-jeu les valeurs des deux
  listes et pose les drapeaux de `writes` avec lesquels il se termine
  ([Un mini-jeu sur mesure](create.custom-minigame.md#flags), [Mini-jeux intégrés](create.minigames.md)). Le solveur ne joue pas
  de mini-jeu : donnez à ses drapeaux écrits leurs valeurs par défaut avant qu'il se lance, sinon le chemin du solveur
  les prend tels qu'ils étaient.

Les deux premiers sont visuels seulement ; les piles aussi, sauf qu'un drapeau nommé par un calque compte comme lu. Les
drapeaux du mini-jeu sont de la logique : le validateur, le graphe des énigmes et le lint les voient.

**Pour le TypeScript d'un projet**, des ajouts seulement : les types `StackDef` et `MinigameEnd`, `MinigameCtx.flags`,
`MinigameOutcome.flags`, et un troisième argument, facultatif, au `minigame(id, params, io)` du présentateur. Un fichier
de session enregistre les drapeaux d'un mini-jeu à côté de son résultat (`mgf`) ; les sessions de la 4.7.4 se rejouent
comme avant.

**Pour un Studio Server**, rien à configurer : la bibliothèque de connexion passe à `openid-client@6.9.1`
(`oauth4webapi@3.8.9`), dans son verrou versionné.

**Versions supportées** : à partir de la 4.8.0, la 4.7 ne reçoit plus aucun correctif, correctifs de sécurité compris ;
passez à la 4.8. Les durées promises avant la 4.7.0 gardent leurs dates
([Stabilité et support](start.stability.md#versions)).

**Pour les contributeurs**, Biome 2.6.9, Vitest 5.1.2, knip 6.48.0 et fast-check 4.11.0 : lancez `npm ci`. Les 135
exemptions de mutation ont été relues face aux changements depuis la 4.7.0 et reviennent à la 4.9.0, et le plancher de
couverture des branches, au total, monte à 71. [`CHANGELOG.md`](../../CHANGELOG.md) détaille chaque changement.
