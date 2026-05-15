# CRM — Heimdall-Security

Application CRM complète construite avec Next.js 15, Prisma ORM, PostgreSQL et Tailwind CSS. Déploiement entièrement conteneurisé via Docker.

---

## Fonctionnalités

| Module | Description |
|---|---|
| **Tableau de bord** | Statistiques globales en temps réel |
| **Contacts** | Gestion complète : source, tags, notes, activités, comptes-rendus |
| **Entreprises** | Fiche entreprise avec contacts/deals associés |
| **Pipeline** | Kanban drag & drop des opportunités commerciales |
| **Tâches** | Suivi avec priorités, sous-tâches, assignation |
| **Comptes-rendus de visite** | Rapports structurés : objectifs, besoins client, prochaines étapes, ressenti |
| **Activités** | Timeline d'activités (note, appel, e-mail, réunion) par contact/deal |
| **Rapports** | Graphiques pipeline, tâches, contacts/mois, export CSV |
| **Équipe** | Hiérarchie utilisateurs (admin/manager/user), organigramme |
| **Recherche globale** | Recherche unifiée contacts/entreprises/deals/tâches |
| **Auth LDAP/AD** | Authentification Active Directory avec provisionnement automatique |

---

## Prérequis

- **Docker** ≥ 24 et **Docker Compose** v2
- Ports **3000** (application) et **5433** (PostgreSQL, côté hôte) disponibles
- Linux / macOS / Windows avec WSL2

---

## Installation rapide

### 1. Récupérer le projet

```bash
git clone <url-du-repo>
cd crm
```

### 2. Créer le fichier de configuration

```bash
cp .env.example .env
```

Éditer `.env` et renseigner **au minimum** :

```bash
# Mot de passe PostgreSQL
POSTGRES_PASSWORD=MonMotDePasseSécurisé

# Secrets JWT (générer avec : openssl rand -base64 32)
NEXTAUTH_SECRET=<secret_généré>
JWT_SECRET=<secret_généré>

# URL publique de l'application
NEXTAUTH_URL=http://localhost:3000
```

### 3. Générer les secrets

```bash
openssl rand -base64 32   # copier la sortie dans NEXTAUTH_SECRET
openssl rand -base64 32   # copier la sortie dans JWT_SECRET
```

### 4. Lancer l'application

```bash
sudo docker compose up -d --build
```

Le démarrage effectue automatiquement :
- Construction de l'image Next.js
- Lancement de PostgreSQL
- Application des migrations Prisma (`prisma db push`)
- Création du compte admin par défaut

### 5. Accéder à l'application

```
http://localhost:3000
```

**Compte administrateur par défaut :**

| Champ | Valeur |
|---|---|
| Email | `admin@crm.local` |
| Mot de passe | `Admin1234!` |

> ⚠️ Changer ce mot de passe immédiatement après la première connexion.

---

## Variables d'environnement

### Base de données

| Variable | Description | Défaut |
|---|---|---|
| `POSTGRES_DB` | Nom de la base | `crm_db` |
| `POSTGRES_USER` | Utilisateur PostgreSQL | `crm_user` |
| `POSTGRES_PASSWORD` | Mot de passe PostgreSQL | *(à définir)* |
| `POSTGRES_PORT` | Port interne conteneur | `5432` |
| `DATABASE_URL` | URL complète (dev local) | auto-calculé |

### Application

| Variable | Description | Défaut |
|---|---|---|
| `APP_PORT` | Port exposé sur l'hôte | `3000` |
| `NODE_ENV` | Environnement | `production` |
| `NEXTAUTH_SECRET` | Secret sessions NextAuth | *(à définir)* |
| `JWT_SECRET` | Secret tokens JWT | *(à définir)* |
| `NEXTAUTH_URL` | URL publique de l'app | `http://localhost:3000` |

### Authentification Active Directory / LDAP *(optionnel)*

Laisser `LDAP_URL` vide pour désactiver l'authentification LDAP (auth locale uniquement).

| Variable | Description | Exemple |
|---|---|---|
| `LDAP_URL` | URL du contrôleur de domaine | `ldap://dc.exemple.com` |
| `LDAP_BASE_DN` | Base de recherche | `DC=exemple,DC=com` |
| `LDAP_BIND_DN` | Compte de service | `CN=svc-crm,OU=Services,DC=exemple,DC=com` |
| `LDAP_BIND_PASSWORD` | Mot de passe du compte de service | |
| `LDAP_USER_FILTER` | Filtre de recherche utilisateur | `(sAMAccountName={{username}})` |
| `LDAP_TLS_REJECT_UNAUTHORIZED` | Valider les certificats TLS | `true` |
| `LDAP_DEFAULT_ROLE` | Rôle des nouveaux comptes AD | `user` |

> Pour LDAPS (TLS), utiliser `ldaps://dc.exemple.com` et mettre `LDAP_TLS_REJECT_UNAUTHORIZED=false` si votre PKI interne utilise un certificat auto-signé.

---

## Commandes Docker utiles

```bash
# Démarrer (sans rebuild)
sudo docker compose up -d

# Démarrer avec rebuild de l'image
sudo docker compose up -d --build

# Arrêter les conteneurs
sudo docker compose down

# Arrêter et supprimer les volumes (⚠️ efface la base de données)
sudo docker compose down -v

# Voir les logs en direct
sudo docker compose logs -f app
sudo docker compose logs -f postgres

# Accéder au shell de l'application
sudo docker compose exec app sh

# Accéder à la base de données PostgreSQL
sudo docker compose exec postgres psql -U crm_user -d crm_db

# Réinitialiser le schéma Prisma manuellement
sudo docker compose exec app npx prisma db push

# Recréer le compte admin
sudo docker compose exec app node scripts/seed-admin.js
```

---

## Déploiement en production

### Reverse proxy Nginx (recommandé)

Exemple de configuration Nginx pour exposer le CRM sur `https://crm.entreprise.com` :

```nginx
server {
    listen 80;
    server_name crm.entreprise.com;
    return 301 https://$host$request_uri;
}

server {
    listen 443 ssl;
    server_name crm.entreprise.com;

    ssl_certificate     /etc/letsencrypt/live/crm.entreprise.com/fullchain.pem;
    ssl_certificate_key /etc/letsencrypt/live/crm.entreprise.com/privkey.pem;

    location / {
        proxy_pass         http://localhost:3000;
        proxy_http_version 1.1;
        proxy_set_header   Upgrade $http_upgrade;
        proxy_set_header   Connection 'upgrade';
        proxy_set_header   Host $host;
        proxy_set_header   X-Real-IP $remote_addr;
        proxy_set_header   X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header   X-Forwarded-Proto $scheme;
        proxy_cache_bypass $http_upgrade;
    }
}
```

Penser à mettre à jour `NEXTAUTH_URL=https://crm.entreprise.com` dans le `.env`.

### Checklist sécurité production

- [ ] Secrets `NEXTAUTH_SECRET` et `JWT_SECRET` générés aléatoirement (≥ 32 octets)
- [ ] `POSTGRES_PASSWORD` fort et unique
- [ ] Mot de passe `admin@crm.local` changé à la première connexion
- [ ] `NEXTAUTH_URL` correspond à l'URL publique réelle (HTTPS)
- [ ] Port PostgreSQL (5433) non exposé publiquement (firewall)
- [ ] Reverse proxy HTTPS en place
- [ ] Sauvegardes automatiques de la base de données configurées

### Backup PostgreSQL

```bash
# Sauvegarder
sudo docker compose exec postgres pg_dump -U crm_user crm_db > backup_$(date +%Y%m%d).sql

# Restaurer
cat backup_20260515.sql | sudo docker compose exec -T postgres psql -U crm_user -d crm_db
```

---

## Rôles utilisateurs

| Rôle | Droits |
|---|---|
| **admin** | Accès complet, gestion des utilisateurs, suppression |
| **manager** | Accès à toutes les données, peut assigner des tâches |
| **user** | Accès aux données, peut créer/modifier ses propres éléments |

---

## Structure du projet

```
crm/
├── prisma/
│   └── schema.prisma          # Schéma de base de données
├── scripts/
│   ├── seed-admin.js          # Création du compte admin
│   └── start.sh               # Entrypoint Docker (db push + seed + server)
├── src/
│   ├── app/
│   │   ├── (auth)/            # Pages authentifiées
│   │   │   ├── contacts/      # Liste + détail + édition
│   │   │   ├── companies/     # Liste + détail + édition
│   │   │   ├── deals/         # Kanban + détail
│   │   │   ├── tasks/         # Liste + détail
│   │   │   ├── visit-reports/ # Comptes-rendus de visite
│   │   │   ├── reports/       # Tableaux de bord & graphiques
│   │   │   └── users/         # Équipe & organigramme
│   │   ├── api/               # Routes API REST
│   │   │   ├── auth/login/
│   │   │   ├── contacts/
│   │   │   ├── companies/
│   │   │   ├── deals/
│   │   │   ├── tasks/
│   │   │   ├── visit-reports/
│   │   │   ├── activities/
│   │   │   ├── tags/
│   │   │   ├── search/
│   │   │   ├── export/
│   │   │   └── reports/
│   │   └── login/             # Page de connexion
│   ├── components/            # Composants React réutilisables
│   └── lib/
│       ├── auth.ts            # JWT helpers
│       ├── prisma.ts          # Client Prisma singleton
│       └── ldap.ts            # Authentification LDAP/AD
├── docker-compose.yml
├── Dockerfile
└── .env.example
```

---

## Stack technique

| Composant | Technologie |
|---|---|
| Framework | Next.js 15 (App Router) |
| Base de données | PostgreSQL 15 |
| ORM | Prisma |
| Auth | JWT (cookies httpOnly) + LDAP/AD optionnel |
| UI | Tailwind CSS + Lucide Icons |
| Graphiques | Recharts |
| Déploiement | Docker + Docker Compose |

---

*Heimdall-Security*


## Fonctionnalités

- **Tableau de bord**: Vue d'ensemble des statistiques et activités récentes
- **Gestion des contacts**: CRUD complet pour les contacts
- **Gestion des entreprises**: CRUD complet pour les entreprises
- **Pipeline de deals**: Tableau Kanban pour suivre les opportunités commerciales
- **Gestion des tâches**: Suivi des tâches avec priorités et statuts
- **Authentification**: Système de connexion sécurisé avec JWT

## 🚀 Déploiement sur Serveur

### Prérequis sur le Serveur
- Docker & Docker Compose installés
- Ports 3000 (app) et 5432 (database) disponibles

### Étapes de Déploiement

1. **Transférer le projet sur le serveur**
```bash
# Via git
git clone <repository-url>
cd crm

# Ou via scp/tar
scp -r crm/ user@server:/path/to/crm
```

2. **Configurer les variables d'environnement**
```bash
cp .env.example .env
nano .env  # Modifier les valeurs
```

Variables à modifier obligatoirement :
```bash
POSTGRES_PASSWORD=votre_mot_de_passe_securise
NEXTAUTH_SECRET=votre_secret_nextauth
JWT_SECRET=votre_secret_jwt
NEXTAUTH_URL=https://votre-domaine.com
```

3. **Générer des secrets sécurisés**
```bash
# Générer NEXTAUTH_SECRET
openssl rand -base64 32

# Générer JWT_SECRET  
openssl rand -base64 32
```

4. **Lancer l'application**
```bash
# Build et démarrage en arrière-plan
docker compose up -d --build

# Vérifier le statut des conteneurs
docker compose ps

# Voir les logs
docker compose logs -f
```

5. **Initialisation de la base de données**
```bash
# Exécuter les migrations Prisma
docker compose exec app npx prisma migrate deploy

# Seeder la base de données (comptes par défaut)
docker compose exec app npm run db:seed
```

### Accès à l'Application
- **Application**: `http://votre-serveur:3000`
- **Base de données**: Port 5432 (interne au réseau Docker)

### Comptes par Défaut (après seed)
| Rôle | Email | Mot de passe |
|------|-------|--------------|
| Admin | admin@example.com | admin123 |
| User | user@example.com | user123 |

⚠️ **Important**: Changer ces mots de passe après le premier accès !

## 📁 Structure du Projet

```
crm/
├── src/
│   ├── app/              # Routes Next.js (App Router)
│   │   ├── (auth)/      # Pages authentifiées
│   │   │   ├── dashboard/
│   │   │   ├── contacts/
│   │   │   ├── companies/
│   │   │   ├── deals/
│   │   │   └── tasks/
│   │   ├── api/         # API Routes
│   │   │   ├── auth/
│   │   │   ├── contacts/
│   │   │   ├── companies/
│   │   │   ├── deals/
│   │   │   └── tasks/
│   │   └── login/       # Page de connexion
│   ├── components/      # Composants React
│   ├── lib/             # Utilitaires
│   └── db/              # Seed & migrations
├── prisma/
│   └── schema.prisma    # Schéma de la base de données
├── docker-compose.yml   # Configuration Docker
├── Dockerfile           # Image Docker
└── .env.example         # Variables d'environnement
```

## 🔧 Commandes Utiles

```bash
# Redémarrer l'application
docker compose restart

# Arrêter l'application
docker compose down

# Redémarrer avec rebuild complet
docker compose down && docker compose up -d --build

# Accéder au shell de l'application
docker compose exec app sh

# Accéder à la base de données
docker compose exec postgres psql -U crm_user -d crm_db

# Voir les logs en temps réel
docker compose logs -f app
docker compose logs -f postgres

# Vérifier l'état des migrations
docker compose exec app npx prisma migrate status
```

## 🔐 Sécurité en Production

1. **Toujours changer les secrets par défaut**
2. **Utiliser HTTPS** (configurer un reverse proxy comme Nginx ou Traefik)
3. **Changer les mots de passe par défaut** après le premier accès
4. **Configurer les backups** de la base de données
5. **Restreindre l'accès** au port 5432 (ne pas exposer publiquement)

### Exemple de Configuration Nginx (HTTPS)

```nginx
server {
    listen 443 ssl;
    server_name votre-domaine.com;

    ssl_certificate /path/to/cert.pem;
    ssl_certificate_key /path/to/key.pem;

    location / {
        proxy_pass http://localhost:3000;
        proxy_http_version 1.1;
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection 'upgrade';
        proxy_set_header Host $host;
        proxy_cache_bypass $http_upgrade;
    }
}
```

## 📊 Technologies

- **Frontend**: Next.js 15, React 19, TailwindCSS
- **Backend**: Next.js API Routes (Serverless)
- **Base de données**: PostgreSQL 16 avec Prisma ORM
- **Authentification**: JWT (JSON Web Tokens)
- **Déploiement**: Docker & Docker Compose

## 🆘 Dépannage

**Problème: L'application ne démarre pas**
```bash
docker compose logs app
docker compose logs postgres
```

**Problème: Erreur de base de données**
```bash
docker compose exec postgres psql -U crm_user -d crm_db -c "\dt"
docker compose exec app npx prisma migrate status
```

**Problème: Ports déjà utilisés**
Modifier les ports dans `.env`:
```bash
APP_PORT=3001
POSTGRES_PORT=5433
```

**Problème: Erreur de permissions**
```bash
sudo chown -R $USER:$USER /path/to/crm
chmod -R 755 /path/to/crm
```

## 📝 Notes

- Les données sont persistées dans un volume Docker `postgres_data`
- Les migrations Prisma sont appliquées automatiquement au démarrage
- L'application utilise le mode standalone de Next.js pour Docker
- Les logs sont accessibles via `docker compose logs`
