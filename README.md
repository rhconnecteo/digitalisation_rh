# Générateur d'attestations collaborateurs

Application composée d'une API FastAPI connectée à PostgreSQL et d'une interface
React. La recherche se fait par matricule ; le PDF présente la fonction active
(s'il existe une ligne sans date de départ) et l'historique des fonctions.

## Pré-requis

- Python 3.10 ou plus récent
- Node.js 20 ou plus récent et npm
- PostgreSQL avec une table `public.collaborateur` et les colonnes
  `matricule`, `nom_prenoms`, `sexe`, `fonction`, `date_depart`,
  `date_debut_fonction` et `statut` pour le type de contrat (par ligne de
  fonction, par exemple `CDI`, `CDD` ou `STAGIAIRE`). `sexe` vaut `M` ou `F`
  et sert à déterminer automatiquement Monsieur ou Madame.

## Démarrer le backend

Dans `backend`, installez les dépendances. Configurez la connexion PostgreSQL
dans `backend/.env` à partir de `.env.example` (`DATABASE_URL` et `CORS_ORIGINS`).
Le fichier `.env` local n'est pas suivi par Git. Le backend accepte également
une variable `DATABASE_URL` définie dans l'environnement, qui est prioritaire.

```powershell
cd backend
py -m venv .venv
.\.venv\Scripts\Activate.ps1
pip install -r requirements.txt
uvicorn main:app --reload --host 127.0.0.1 --port 9001
```

L'API et sa documentation interactive seront disponibles à
`http://localhost:9001` et `http://localhost:9001/docs`.

## Démarrer le frontend

Dans un autre terminal, depuis `frontend` :

```powershell
cd frontend
npm install
$env:VITE_NOM_ENTREPRISE = "Nom de votre entreprise"
npm run dev
```

Le proxy Vite envoie les requêtes `/api` vers le backend. Ouvrez l'adresse
affichée par Vite (port 5173 par défaut). La route API de recherche est
`GET /api/collaborateurs/{matricule}`. Elle lit le champ `statut` de chaque
ligne de `public.collaborateur`. Les colonnes `fonction` et `nom_prenoms`
peuvent être nulles dans la table ; l’API les restitue comme des chaînes vides
pour éviter une erreur de validation ou de génération de document. Les périodes
successives de même fonction et même statut sont regroupées
si elles se suivent sans interruption de plus d'un jour. L'attestation et le
certificat affichent le statut de chaque période; `sexe` (`M`/`F`) fournit
automatiquement la civilité sur les documents.

## Lancer avec Docker

Docker Compose démarre FastAPI sur le port hôte 9001, Vite dans le conteneur
frontend et Nginx Alpine sur le port hôte 9002. Nginx relaie `/api` vers FastAPI
et les autres requêtes vers Vite. Les volumes montent le code source du backend
et du frontend pour activer le rechargement automatique pendant le développement.
Le PostgreSQL déjà installé sur Windows reste utilisé par l'application :

1. Copiez `backend/.env.example` vers `backend/.env`.
2. Dans `backend/.env`, configurez `DATABASE_URL` avec vos identifiants.
   Compose définit `DB_HOST=host.docker.internal` et `DB_PORT=5432` ; le backend
   utilise ces valeurs pour joindre PostgreSQL sur Windows même si l'URL contient
   `localhost`.
3. Depuis le dossier racine du projet, lancez les conteneurs :

```powershell
docker compose up -d
```

Ouvrez ensuite `http://localhost:9002`. L'API est disponible à
`http://localhost:9001/docs`. Pour suivre les journaux : `docker compose logs -f`;
pour arrêter l'application : `docker compose down`.

Le fichier `backend/.env` contient les identifiants de la base ; il est ignoré
par Git et exclu de l'image Docker.

L'interface appelle l'API via le chemin relatif `/api`, relayé par Nginx. Cela
permet d'utiliser le site avec `localhost` ou avec l'adresse IP du serveur sans
CORS côté navigateur. Les modifications des fichiers `.py` sont rechargées par
Uvicorn ; les modifications frontend sont mises à jour par Vite HMR.

Si un ancien conteneur occupe déjà les ports ou utilise l'ancienne configuration,
arrêtez les anciens services une première fois puis démarrez Compose :

```powershell
docker compose down --remove-orphans
docker compose up -d
```

Après modification de `docker-compose.yml` ou de `frontend/nginx.conf`, relancez
`docker compose up -d`. Après modification d'un Dockerfile ou des dépendances,
reconstruisez avec `docker compose up --build -d`. Les changements ordinaires
dans `backend/main.py` ou dans les fichiers `frontend/src/` ne nécessitent pas
de rebuild. Le rechargement du navigateur est automatique ; sinon, utilisez
`Ctrl+Maj+R`.
