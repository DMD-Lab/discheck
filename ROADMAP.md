# Discheck — Roadmap

## v1.0 ✅

### Recherche & Discographie
- Recherche d'artiste en temps réel (Deezer API)
- Discographie complète triée par date décroissante — albums, EPs, singles
- Filtres par type de sortie (Tout / Albums / EP / Singles)
- Timeline par année avec indicateurs de progression
- Panel slide-in pour explorer les titres d'une sortie
- Cocher un titre comme écouté (ou tout cocher d'un coup)
- Notation par titre de 1 à 5 avec couleurs sémantiques
- Note d'album = moyenne automatique des titres notés
- Barre de progression par sortie dans la discographie
- Page "Mes artistes" avec progression globale par artiste

### Dashboard — Onglet Accueil
- Bannière de bienvenue avec stats globales (artistes, albums, tracks, note moyenne)
- Classement des artistes les mieux notés (minimum 5 tracks notées)
- Classement des albums préférés
- Tracks favorites (notées 5/5)
- Activité récente (dernières écoutes tracks et albums)

### Dashboard — Onglet Collection
- Vue globale de la collection (progression totale)
- Exploration par artiste avec niveau de complétion
- Activité récente (tracks et albums, avec panel "voir plus")
- Collection par décennie (répartition des écoutes par période)
- Collection par genre (via MusicBrainz)

### Dashboard — Onglet Profil
- Concentration d'écoute (répartition entre artistes)
- Genres musicaux (données MusicBrainz CC BY 4.0)
- Type d'auditeur (profil selon habitudes d'écoute)
- Profondeur d'exploration (% de discographie exploré par artiste)
- Critique (distribution des notes)
- Écart de notes (écart entre note track et note album)
- Décennies favorites

### Compte & Auth
- Inscription (email + pseudo), connexion, déconnexion
- Mot de passe oublié avec email de réinitialisation
- Template email personnalisé (thème dark Discheck)

### App & Technique
- Thème sombre/clair (dark par défaut)
- Transitions de pages fluides (View Transitions API)
- Skeleton loaders sur toutes les pages
- Landing page de présentation
- Page mentions légales (RGPD, attribution Deezer + MusicBrainz)
- Pages 404 et erreur personnalisées
- Paramètres utilisateur (thème, version, mentions DMD Lab)

---

## v1.2 ✅

### Recherche & Discographie
- Pagination complète de la discographie (tous les albums récupérés, pas seulement les 100 premiers)
- Correction de la déduplication par titre (suppression du filtre qui masquait des albums légitimes)

### Lecture & Notation
- Écoute d'un extrait 30s par titre (Deezer preview)

### Dashboard
- Tooltips d'aide sur toutes les sections du dashboard (Collection, Profil)
- Correction de la section Concentration d'écoute (seuil minimum 4 artistes)
- Correction de la card "Autres genres" (masquée si aucun genre supplémentaire)
- Correction de la hauteur des sections Collection (hauteur uniforme entre sections)
- Correction des écarts de notes avec des tracks sans notation

### App & Technique
- Correction du calendrier de date d'écoute sur Brave/Chromium (navigation entre mois)

---

## v1.3 ✅

### Recherche & Discographie
- Barre de recherche dans la discographie par titre de sortie (desktop inline, mobile via icône)
- Pagination Deezer complète (boucle sur le champ `next` pour dépasser la limite des 100 premiers résultats)
- Correction de la déduplication (clé `record_type + titre` — évite la fusion entre un album et un single homonymes)
- Correction des incohérences de comptage (barre de recherche et page "Mes artistes" affichent désormais le nombre réel depuis le cache, non le `nb_album` brut Deezer)

### Dashboard
- Correction du crash "Top albums" (panel "voir plus") quand la note d'album est nulle

---

## v1.4 ✅

### Mes artistes
- Artistes triés par date de dernière écoute (le plus récent en premier)

### Recherche & Discographie
- Badge coloré sur la note d'une sortie (couleur sémantique selon la valeur)
- Skeleton sur les pochettes d'albums pendant le chargement
- Image de l'artiste chargée en priorité (preload LCP)

### Lecture & Notation
- Raccourci "date de sortie" dans le calendrier d'écoute (icône CalendarClock)
- Correction des couleurs de notes (4 → lime, 5 → vert vif)

### Dashboard
- Activité récente limitée aux 100 dernières tracks et albums
- Correction du gradient MarqueeText dans les panels (Profondeur, Écart, Activité récente)
- Correction de l'espacement "Top Artistes" avec peu d'artistes (badge "1" collé au séparateur)
- Correction de la hauteur "Collection globale" quand le delta de période est indisponible
- Mise à jour des tooltips et libellés des panels d'activité

---

## v1.5 ✅

### Mes artistes
- Tri alphabétique (remplace le tri par dernière écoute, plus stable et prévisible)
- Plafond de favoris augmenté de 5 à 10 artistes
- Correction du scroll de la sidebar (n'apparaît que si la liste dépasse réellement l'espace disponible)

### Recherche & Discographie
- Correction du pourcentage de progression : une sortie commencée compte désormais dans le calcul (plancher à 1%), même logique entre "Mes artistes" et la discographie
- Widget "tracks écoutés" à la place de "en cours" sur la page discographie
- Skeleton de chargement dans le panel de détail d'une sortie (stats + liste des titres)
- Chargement des pochettes optimisé (variante d'image plus légère + cache serveur allongé), pour limiter l'effet de "vague" sur les grosses discographies

### Lecture & Notation
- Date d'écoute d'un single éditable depuis le widget, liée directement au track principal (fini les incohérences entre le widget et la ligne du titre)

### Dashboard
- Correction des heures d'écoute bloquées à 0 sur Accueil et Collection (calcul basé sur la durée réelle des titres)

---

## v1.6 ✅

### Partage
- Génération d'une image partageable pour une sortie (pochette, note, titres) depuis le panel de détail
- Trois modes : note seule, titres favoris (jusqu'à 5, ordre libre), ou liste complète des titres notés
- Partage natif (Web Share API) ou téléchargement de l'image
- Disponible uniquement pour une sortie entièrement écoutée et notée (note du titre principal pour un single)

---

## v1.7 ✅

### Dashboard
- Migration des stats des onglets Accueil, Profil et Collection vers des fonctions Postgres (RPC), pour lever le plafond de 1000 lignes qui faussait silencieusement les chiffres des comptes avec beaucoup de données
- Correction du classement "Top albums" qui pouvait inclure des sorties sans note attribuée
- Correction du delta "Autres" (Collection par genre) qui pouvait compter des écoutes à genre non résolu

---

## v1.8 ✅

### Recherche & Discographie
- Résultats de recherche triés par nombre de fans, pour faire remonter les artistes populaires sur une requête partielle
- Refonte de la page de recherche : barre de recherche fixe, conteneur de résultats à hauteur dynamique avec défilement interne
- Refonte du header de la page artiste : nom qui ne déborde plus pour les artistes à nom long, widgets de stats homogènes et plus discrets (icône toujours à distance fixe du texte)
- Correction de l'alignement de l'année sur la frise chronologique (décalage avec le repère visuel)
- Skeleton de la page artiste remis en cohérence avec la nouvelle disposition du header et des widgets

### Lecture & Notation
- Note d'un single modifiable directement depuis son widget dédié, comme pour un album ou un EP
- Possibilité de retirer une note (titre, album, EP ou single) en cas d'erreur
- Correction de l'alignement des widgets d'une sortie sur mobile 375px (icône/texte empilés au lieu d'être collés à gauche)

### Divers
- Correction d'un bug d'attribution d'année (MusicBrainz) qui pouvait assigner la mauvaise année à des sorties au titre écrit en caractères non-latins (chinois, coréen…)

---

## v1.8.1 ✅

### Recherche & Discographie
- Filtrage des sorties pas encore officiellement disponibles (albums en pré-sortie chez Deezer, pochette et tracklist incomplètes) — n'apparaissent qu'à leur date de sortie réelle

### App & Technique
- Correction d'un bug de troncature sur la page artiste (plafond de 1000 lignes Supabase) qui pouvait afficher une note sans coche "écouté" sur les comptes avec beaucoup d'historique
- Plafond de 100 entrées sur les classements "voir plus" (Top Albums, Top Artistes, Tracks Favorites), pour prévenir la même classe de bug à l'avenir

---

## v1.9.0 ✅

### Recherche & Discographie
- Correction d'un bug de pagination Deezer qui tronquait certaines sorties (lives, éditions deluxe) à 25 titres
- Correction de l'ordre des titres sur les sorties multi-disques
- Regroupement des titres par disque dans le panel de détail, avec un bouton "tout cocher" dédié à chaque disque

### Lecture & Notation
- Correction : la note d'un album pouvait s'afficher avant que tous les titres soient réellement écoutés

### Dashboard
- Correction des statistiques de complétion qui reposaient sur un champ Deezer inexistant

---

## v1.10.0 ✅

### Recherche & Discographie
- En-tête de disque repensé (icône, nom, nombre de titres) avec animation de validation sur "tout cocher" et bordure de progression sur le panel qui se remplit et scintille une fois la sortie terminée
- Correction du tri chronologique : les sorties d'une même année gardaient parfois un ordre incohérent
- Résultats de recherche d'artiste plus pertinents : le texte tapé prime toujours sur la popularité, y compris pour les noms avec accents

### Lecture & Notation
- La notation d'un titre unique (single à une seule piste) suit désormais le nombre réel de titres plutôt que la catégorie Deezer, pour rester cohérente avec un single à plusieurs titres
- Harmonisation des popups de notation et de date d'écoute (espacement, couleurs) et correction du popup de notation d'album qui ne se fermait pas au clic extérieur

### Mes artistes
- La photo d'un artiste favori se met à jour instantanément dans la barre latérale après une visite de sa page, sans appel réseau supplémentaire
- Les données d'un artiste se rafraîchissent désormais chaque jour comme le reste du cache, au lieu de ne jamais expirer

### App & Technique
- Ajout d'un délai maximal sur les appels à MusicBrainz pour éviter des chargements anormalement longs quand leur service est surchargé

---

## v1.11.0 ✅

### Compte & Paramètres
- Nouvelle page Paramètres : modification du pseudo et du mot de passe, suppression de compte
- Validation en direct des formulaires (connexion, inscription, mot de passe oublié, réinitialisation) avec messages d'erreur clairs, à la place de la validation native du navigateur
- Vérification de la disponibilité du pseudo avant l'inscription

### Dashboard
- Les noms d'artiste sont désormais cliquables dans les sections Accueil, Profil musical et Collection, et renvoient directement vers leur page

### App & Technique
- Icône de flèche animée sur les boutons d'action et de navigation, et effet de soulignement centré au survol des liens et du bouton de suppression de compte
- Correction d'un nom d'artiste vide sur certains albums, causé par une course entre les appels artiste et albums Deezer
- Correction d'un bug de cache : une sortie pas encore officiellement disponible chez Deezer (pré-sortie) pouvait rester bloquée avec des données incomplètes même une fois réellement sortie
- Correction du bouton de déconnexion qui flottait sur la page Paramètres mobile
- Ajout d'un bouton retour sur la page des mentions légales

---

## v1.12.0 ✅

### Mon récap
- Nouvel onglet "Mon récap" : résumé chiffré du mois ou de l'année, artiste du mois, favoris, écoutes et nouvelles découvertes, présentés sous forme de rétrospective
- Mois et années sans aucune écoute non sélectionnables dans le calendrier, pour n'accéder qu'à des périodes avec du contenu
- État dédié quand une période n'a aucune écoute, avec un message adapté selon qu'il s'agit de la période en cours ou d'une période passée
- Favoris et écoutes du mois basés sur la date d'écoute (y compris rétroactive) plutôt que sur la date de notation, pour rester cohérents avec le reste de l'app
- Un album/EP ne compte comme "écouté" dans le récap que lorsqu'il est entièrement coché, pas seulement un ou deux titres

### App & Technique
- Correction du point central du logo Discheck, légèrement désaxé sur l'icône du disque
- Correction d'un débordement de texte sur certains titres/noms d'artiste affichés en miroir
- Correction de la date de sortie corrigée manuellement (MusicBrainz) qui n'était pas prise en compte lors du cochage d'un album ou d'un titre, ni dans le raccourci "date de sortie" du calendrier d'écoute

---

## v1.12.1 ✅

### App & Technique
- La date de sortie corrigée par MusicBrainz utilise désormais le jour et le mois exacts quand ils sont disponibles, pas seulement l'année
- Correction d'un mauvais rapprochement MusicBrainz qui pouvait associer un album à un single ou une compilation du même nom, perdant silencieusement la précision de la date
- Plus de date fabriquée (1er janvier) quand seule l'année est connue : la date Deezer réelle est utilisée en repli

---

## v1.12.2 ✅

### Mon récap
- Correction des singles qui apparaissaient à tort dans les favoris et les écoutes du mois/année, alors que ces sections ne concernent que les albums et EP

---

## v1.12.3 ✅

### Recherche & Discographie
- Un titre présent sur plusieurs sorties d'un même artiste (single repris sur l'album, rééditions, remixes) est désormais reconnu comme un seul titre : cocher, noter ou dater l'une des occurrences synchronise automatiquement toutes les autres
- Correction du compteur "tracks écoutés" sur la page artiste, qui pouvait compter un même titre deux fois s'il existait sur plusieurs sorties

### Dashboard
- Correction du comptage des titres dans les statistiques agrégées (Accueil, Mon récap, Collection, Top Artistes, Tracks favorites), qui pouvait compter un même titre plusieurs fois s'il existait sur plusieurs sorties

### Lecture & Notation
- Masquage de la date d'écoute dans la liste des titres sur les très petits écrans, pour éviter que la ligne ne déborde

---

## v1.12.4 ✅

### Mes artistes
- Correction du total et du nombre de sorties écoutées d'un artiste, qui pouvaient diverger entre "Mes artistes" et sa propre page quand une sortie disparaissait du catalogue Deezer ou changeait d'identifiant

### Dashboard
- Correction similaire sur le pourcentage de "Profondeur d'exploration" par artiste

---

## v2.0 — Idées

- Feed "Nouveautés" : nouvelles sorties des artistes suivis, triées par date
- Badge "New" sur un artiste si nouvelle sortie depuis la dernière visite
- Filtres avancés dans la discographie (par décennie, par note minimale)
- Sélecteur de date personnalisé (thème + dark mode)

---

## v3.0 — Vision

- Profils publics et partage de discographie
- Comparaison de progression avec d'autres utilisateurs
- Recommandations basées sur les notes (artistes similaires bien notés)
- Export de ses données (CSV / JSON)
- Application mobile (iOS / Android)
