# AssetTrack — Gestion du parc informatique

**Application web MERN de gestion et de suivi des équipements informatiques.**

MongoDB · Express.js · React.js · Node.js

---

## 1. Présentation du projet

**AssetTrack** est une application web destinée à faciliter la gestion d'un parc informatique au sein d'une entreprise ou d'une administration.

Elle permet de centraliser les informations des équipements, de gérer les employés, de suivre les affectations et les retours du matériel, et d'enregistrer les opérations de maintenance.

L'application dispose également d'un tableau de bord présentant des statistiques pour faciliter le suivi et la prise de décision.

## 2. Fonctionnalités principales

- **Authentification :** connexion sécurisée par matricule et mot de passe avec gestion des rôles.
- **Dashboard :** visualisation des indicateurs et statistiques du parc informatique.
- **Équipements :** ajout, modification, suppression, consultation et recherche.
- **Catégories :** organisation des équipements par type.
- **Employés :** gestion des informations des employés.
- **Affectations :** attribution et retour des équipements avec conservation de l'historique.
- **Maintenances :** suivi des interventions et de leurs coûts.
- **Utilisateurs :** gestion des comptes, des rôles et des statuts.

## 3. Captures d'écran

### Authentification

![Login](docs/screenshots/login.png)

### Tableau de bord

![Dashboard](docs/screenshots/dashboard.png)

### Gestion des équipements

![Equipment](docs/screenshots/equipment.png)


### Gestion des employés et catégories

![Categories](docs/screenshots/categories.png)

### Gestion des affectations

![Assignments](docs/screenshots/assignments.png)


![Employees](docs/screenshots/employees.png)


### Gestion des maintenances

![Maintenances](docs/screenshots/maintenances.png)

### Gestion des utilisateurs

![Users](docs/screenshots/users.png)

## 4. Architecture et technologies

Le projet utilise l'architecture **MERN** :

| Technologie | Utilisation |
|---|---|
| MongoDB | Base de données NoSQL |
| Express.js | API REST |
| React.js | Interface utilisateur |
| Node.js | Environnement backend |
| Mongoose | Modélisation des données |
| Axios | Communication avec l'API |
| JWT | Authentification |
| Recharts | Graphiques statistiques |

Le backend est organisé en plusieurs couches : `models`, `routes`, `controllers`, `services` et `middleware`.

## 5. Base de données

La base de données utilisée est `assettrack_db`.

Elle contient cinq collections principales :

- `equipment`
- `categories`
- `employees`
- `maintenances`
- `users`

Le projet utilise des **relations référencées**, notamment entre les équipements et les catégories, ainsi qu'une **relation embarquée** pour conserver l'historique des affectations dans les documents des équipements.

Les données exploitent également des tableaux, des dates et des valeurs numériques.

## 6. Installation et lancement

**Prérequis :** Node.js, npm et MongoDB.

### Cloner le projet

```bash
git clone https://github.com/aminelanouar3/AssetTrack-new.git
cd AssetTrack-new
```

### Backend

```bash
cd server
npm install
```

Créer un fichier `.env` avec la configuration MongoDB et la clé JWT, puis lancer :

```bash
npm run dev
```

### Frontend

Dans un deuxième terminal :

```bash
cd client
npm install
npm run dev
```

Ouvrir ensuite l'adresse locale affichée par Vite dans le navigateur.

## 7. Statistiques MongoDB

AssetTrack utilise les pipelines d'agrégation MongoDB pour produire les statistiques du tableau de bord, notamment la répartition des équipements, les données de maintenance et les coûts associés.

Un script de génération de données est également prévu dans `server/scripts/` pour répondre à l'exigence du volume de documents du mini-projet.

## 8. Conclusion

AssetTrack propose une solution centralisée pour gérer et suivre un parc informatique. Ce projet met en pratique les concepts de MongoDB et le développement d'une application web complète avec la stack MERN.

---

**Mini-projet MERN — Atelier Bases de Données Avancées**  
**Année universitaire : 2026–2027**