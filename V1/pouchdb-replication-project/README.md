# PouchDB Replication Project

This small project demonstrates using an embedded PouchDB database and replicating to a remote CouchDB server.

Prerequisites
- Node.js (14+)
- npm
- A running CouchDB instance (for replication target)

Installation

Open a PowerShell terminal and run:

```powershell
cd 'c:\Users\ANGE DALLY\Desktop\Dev\MobileApp\pouchdb-replication-project'
npm install
```


Running the replication test

By default the local database created by the test is named `vitala-db2025`.

Set the `REMOTE_COUCHDB_URL` environment variable to point to your CouchDB database (including credentials), for example:

```powershell
$env:REMOTE_COUCHDB_URL = 'http://admin:password@127.0.0.1:5984/test_remote'
npm run test:replication
```

What the test does
- Creates a local PouchDB database named `test_local_db`.
- Inserts a small test document.
- Runs a one-shot replication to the remote CouchDB URL and logs replication events.

Notes
- For React Native / Expo apps you may need a platform-specific adapter (e.g. `pouchdb-adapter-asyncstorage`) and possibly to use the Bare workflow.
- Secure your credentials and prefer using environment variables or secrets managers in CI.
# PouchDB Replication Project

## Description
Ce projet utilise PouchDB pour gérer une base de données embarquée avec des fonctionnalités de réplication. Il permet de synchroniser les données entre plusieurs instances de la base de données, facilitant ainsi la gestion des données hors ligne et la collaboration.

## Structure du Projet
Le projet est organisé comme suit :

```
pouchdb-replication-project
├── src
│   ├── index.ts              # Point d'entrée de l'application
│   ├── db
│   │   ├── client.ts         # Gestion de la connexion à la base de données
│   │   └── adapters.ts       # Adaptateurs pour interagir avec la base de données
│   ├── replication
│   │   ├── replicator.ts     # Logique de réplication des données
│   │   └── strategies.ts     # Stratégies de réplication
│   ├── api
│   │   └── server.ts         # Configuration du serveur API
│   └── types
│       └── index.ts          # Interfaces et types utilisés dans le projet
├── package.json               # Configuration npm
├── tsconfig.json              # Configuration TypeScript
├── .env.example               # Exemple de configuration d'environnement
└── README.md                  # Documentation du projet
```

## Installation
Pour installer les dépendances du projet, exécutez la commande suivante :

```
npm install
```

## Configuration
Avant d'exécuter l'application, vous devez configurer les variables d'environnement. Copiez le fichier `.env.example` en `.env` et modifiez les valeurs selon vos besoins.

## Exécution
Pour démarrer l'application, utilisez la commande suivante :

```
npm start
```

Cela lancera le serveur API et initialisera la base de données embarquée.

## Fonctionnalités
- **Base de données embarquée** : Utilisation de PouchDB pour stocker les données localement.
- **Réplication** : Synchronisation des données entre plusieurs instances de la base de données.
- **API** : Un serveur API pour interagir avec la base de données et gérer la réplication.

## Contribuer
Les contributions sont les bienvenues ! Veuillez soumettre une demande de tirage pour toute amélioration ou correction.

## License
Ce projet est sous licence MIT. Veuillez consulter le fichier LICENSE pour plus de détails.