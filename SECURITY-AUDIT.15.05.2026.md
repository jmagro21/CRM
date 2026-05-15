# Rapport d'Audit de Sécurité — CRM Heimdall-Security

**Date de l'audit :** 15 mai 2026  
**Périmètre :** Application CRM complète (Next.js 15, Prisma, PostgreSQL, Docker)  
**Statut :** Toutes les vulnérabilités corrigées ✅

---

## Résumé Exécutif

L'audit a porté sur l'ensemble du code source de l'application : routes API, composants front-end, configuration d'authentification, infrastructure Docker et scripts d'initialisation. **10 vulnérabilités** ont été identifiées et corrigées, couvrant des niveaux de criticité allant de **Critique** à **Faible**.

| Criticité | Nombre | Statut |
|---|---|---|
| 🔴 Critique | 2 | ✅ Corrigées |
| 🟠 Haute | 4 | ✅ Corrigées |
| 🟡 Moyenne | 3 | ✅ Corrigées |
| 🔵 Faible | 1 | ✅ Corrigée |

---

## Vulnérabilités et Corrections

---

### [SEC-01] — 🔴 CRITIQUE — Cookie JWT accessible via JavaScript (XSS)

**OWASP :** A07:2021 – Identification and Authentication Failures  
**Fichier concerné :** `src/components/LoginForm.tsx`

#### Description

Le token JWT était défini via `document.cookie` côté client, sans le flag `httpOnly`. Tout script JavaScript exécuté dans la page (y compris via une injection XSS) pouvait lire et exfiltrer ce token, permettant une usurpation de session complète.

```javascript
// AVANT — VULNÉRABLE
document.cookie = `token=${data.token}; path=/; max-age=604800`;
```

De plus, le token JWT était renvoyé dans le corps de la réponse HTTP (`{ token: "eyJ..." }`), exposant sa valeur à tout code JavaScript.

#### Correction

Le token est désormais défini **exclusivement côté serveur** via `response.cookies.set()` de Next.js avec les flags de sécurité appropriés. Un endpoint `/api/auth/logout` a été créé pour effacer le cookie côté serveur (un cookie `httpOnly` ne peut pas être supprimé par JavaScript).

```typescript
// APRÈS — CORRIGÉ (src/app/api/auth/login/route.ts)
response.cookies.set('token', token, {
  httpOnly: true,                                        // inaccessible à JS
  secure: process.env.NODE_ENV === 'production',         // HTTPS uniquement en prod
  sameSite: 'strict',                                    // protection CSRF
  maxAge: 60 * 60 * 24 * 7,                             // 7 jours
  path: '/',
});
```

**Fichiers modifiés :**
- `src/components/LoginForm.tsx` — suppression de `document.cookie`
- `src/app/api/auth/login/route.ts` — cookie httpOnly côté serveur
- `src/app/api/auth/logout/route.ts` — nouveau endpoint de déconnexion
- `src/components/Sidebar.tsx` — déconnexion via appel API

---

### [SEC-02] — 🔴 CRITIQUE — Secret JWT hardcodé en fallback

**OWASP :** A02:2021 – Cryptographic Failures  
**Fichier concerné :** `src/lib/auth.ts`

#### Description

Le secret utilisé pour signer les JWT avait `'dev-secret'` comme valeur par défaut si la variable d'environnement n'était pas définie. Ce secret étant public dans le code source, n'importe qui pouvait forger des tokens JWT valides et accéder à l'application avec le rôle de son choix, y compris `admin`.

```typescript
// AVANT — VULNÉRABLE
const JWT_SECRET = process.env.NEXTAUTH_SECRET || 'dev-secret';
```

#### Correction

Le fallback prévisible est supprimé. En **production**, l'absence de secret provoque une erreur fatale au démarrage. En **développement**, un secret aléatoire est généré à chaque démarrage (les sessions sont invalides au redémarrage, ce qui est acceptable).

```typescript
// APRÈS — CORRIGÉ (src/lib/auth.ts)
import crypto from 'crypto';

function resolveJwtSecret(): string {
  const secret = process.env.NEXTAUTH_SECRET || process.env.JWT_SECRET;
  if (!secret) {
    if (process.env.NODE_ENV === 'production') {
      throw new Error('[CRM] NEXTAUTH_SECRET must be set in production');
    }
    console.warn('[CRM] WARNING: No JWT secret configured. Using ephemeral random secret (dev only).');
    return crypto.randomBytes(32).toString('hex');
  }
  return secret;
}

const JWT_SECRET = resolveJwtSecret();
```

**Fichiers modifiés :** `src/lib/auth.ts`

---

### [SEC-03] — 🟠 HAUTE — Absence de protection contre le brute force (login)

**OWASP :** A07:2021 – Identification and Authentication Failures  
**Fichier concerné :** `src/app/api/auth/login/route.ts`

#### Description

L'endpoint `/api/auth/login` n'avait aucune limite de tentatives. Un attaquant pouvait tester des milliers de combinaisons email/mot de passe sans aucune restriction.

#### Correction

Un module de rate limiting en mémoire (`src/lib/rate-limit.ts`) a été créé et intégré à l'endpoint de login. La limite est de **10 tentatives par IP sur 15 minutes**. Le compteur est réinitialisé après un login réussi.

```typescript
// APRÈS — CORRIGÉ (src/app/api/auth/login/route.ts)
const ip = request.headers.get('x-forwarded-for')?.split(',')[0]?.trim() || 'unknown';

if (!checkRateLimit(`login:${ip}`, 10, 15 * 60 * 1000)) {
  return NextResponse.json(
    { error: 'Trop de tentatives. Réessayez dans 15 minutes.' },
    { status: 429 }
  );
}
```

**Fichiers créés :** `src/lib/rate-limit.ts`  
**Fichiers modifiés :** `src/app/api/auth/login/route.ts`

> **Note :** Ce rate limiter est en mémoire et efficace pour une instance unique (configuration Docker actuelle). Pour une architecture multi-instances, utiliser Redis (ex: `@upstash/ratelimit`).

---

### [SEC-04] — 🟠 HAUTE — 4 routes API GET sans authentification

**OWASP :** A01:2021 – Broken Access Control  
**Fichiers concernés :** API contacts, companies, deals, tasks

#### Description

Les routes `GET /api/contacts`, `GET /api/companies`, `GET /api/deals` et `GET /api/tasks` ne vérifiaient pas si le requérant était authentifié. N'importe qui pouvant accéder au réseau pouvait récupérer l'intégralité de la base de données clients sans s'authentifier.

```typescript
// AVANT — VULNÉRABLE (exemple contacts)
export async function GET() {
  const contacts = await prisma.contact.findMany(/* ... */);
  return NextResponse.json(contacts); // pas de vérification d'identité !
}
```

#### Correction

La vérification du token JWT a été ajoutée à chaque route GET concernée, identique aux autres routes de l'application.

```typescript
// APRÈS — CORRIGÉ
export async function GET() {
  const cookieStore = await cookies();
  const token = cookieStore.get('token')?.value;
  if (!token || !verifyToken(token)) {
    return NextResponse.json({ error: 'Non autorisé' }, { status: 401 });
  }
  // ...
}
```

**Fichiers modifiés :**
- `src/app/api/contacts/route.ts`
- `src/app/api/companies/route.ts`
- `src/app/api/deals/route.ts`
- `src/app/api/tasks/route.ts`

---

### [SEC-05] — 🟠 HAUTE — Identifiants admin affichés en clair dans l'interface de login

**OWASP :** A07:2021 – Identification and Authentication Failures  
**Fichier concerné :** `src/components/LoginForm.tsx`

#### Description

La page de connexion affichait en clair les identifiants du compte administrateur par défaut, visibles par quiconque accédait à la page de login.

```tsx
{/* AVANT — VULNÉRABLE */}
<div className="text-sm text-gray-500 text-center mt-4">
  <p>Compte par défaut :</p>
  <p>admin@crm.local / Admin1234!</p>
</div>
```

#### Correction

Cette section a été entièrement supprimée du rendu HTML.

**Fichiers modifiés :** `src/components/LoginForm.tsx`

---

### [SEC-06] — 🟠 HAUTE — Validation insuffisante des inputs sur le login

**OWASP :** A03:2021 – Injection  
**Fichier concerné :** `src/app/api/auth/login/route.ts`

#### Description

L'endpoint de login n'effectuait aucune vérification de type ou de longueur sur les paramètres `email` et `password`. Un attaquant pouvait envoyer des données arbitrairement longues (tentative de DoS, overflow) ou de mauvais types (tentative d'injection de type).

#### Correction

Des validations de type et de longueur maximale ont été ajoutées avant tout traitement.

```typescript
// APRÈS — CORRIGÉ
if (
  !email || !password ||
  typeof email !== 'string' || typeof password !== 'string' ||
  email.length > 254 || password.length > 256
) {
  return NextResponse.json({ error: 'Identifiants incorrects' }, { status: 401 });
}
```

Les longueurs limites correspondent aux RFC (254 chars pour un email RFC 5321, limite raisonnable pour un mot de passe).

**Fichiers modifiés :** `src/app/api/auth/login/route.ts`

---

### [SEC-07] — 🟡 MOYENNE — Absence d'endpoint de déconnexion côté serveur

**OWASP :** A07:2021 – Identification and Authentication Failures  
**Fichier concerné :** `src/components/Sidebar.tsx`

#### Description

La déconnexion était implémentée uniquement côté client via `document.cookie = 'token=; max-age=0'`. Avec un cookie `httpOnly` (correction SEC-01), cette méthode n'a aucun effet. Sans endpoint serveur, il était impossible d'invalider la session de manière fiable.

#### Correction

Création de l'endpoint `POST /api/auth/logout` qui efface le cookie `httpOnly` côté serveur, et modification du bouton de déconnexion pour appeler cet endpoint.

```typescript
// src/app/api/auth/logout/route.ts
export async function POST() {
  const response = NextResponse.json({ success: true });
  response.cookies.set('token', '', {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'strict',
    maxAge: 0,  // supprime le cookie
    path: '/',
  });
  return response;
}
```

**Fichiers créés :** `src/app/api/auth/logout/route.ts`  
**Fichiers modifiés :** `src/components/Sidebar.tsx`

---

### [SEC-08] — 🟡 MOYENNE — Mot de passe admin affiché en clair dans les logs

**OWASP :** A09:2021 – Security Logging and Monitoring Failures  
**Fichier concerné :** `scripts/seed-admin.js`

#### Description

Le script de seed affichait le mot de passe en clair dans les logs Docker, ce qui le rendait visible dans tout système de collecte de logs (Datadog, ELK, CloudWatch, etc.).

```javascript
// AVANT — VULNÉRABLE
console.log('Admin created:', email, '/', password); // "admin@crm.local / Admin1234!"
```

#### Correction

Le mot de passe n'est plus affiché dans les logs.

```javascript
// APRÈS — CORRIGÉ
console.log('Admin created:', email, '(password set, check .env or documentation)');
```

**Fichiers modifiés :** `scripts/seed-admin.js`

---

### [SEC-09] — 🟡 MOYENNE — Validation du rôle LDAP non contrôlée

**OWASP :** A01:2021 – Broken Access Control  
**Fichier concerné :** `src/app/api/auth/login/route.ts`

#### Description

Lors du provisionnement d'un utilisateur LDAP, le rôle était directement issu de la variable `LDAP_DEFAULT_ROLE` sans validation. Une valeur arbitraire dans cette variable pouvait créer un utilisateur avec un rôle invalide ou permettre d'escalader vers `admin` si la variable était compromise.

#### Correction

Le rôle LDAP est validé contre une liste explicite de valeurs autorisées avant insertion en base.

```typescript
// APRÈS — CORRIGÉ
const ALLOWED_ROLES = ['user', 'manager', 'admin'] as const;
const defaultRole = getLdapDefaultRole();
const safeRole = ALLOWED_ROLES.includes(defaultRole as typeof ALLOWED_ROLES[number])
  ? (defaultRole as typeof ALLOWED_ROLES[number])
  : 'user'; // fallback sécurisé
```

**Fichiers modifiés :** `src/app/api/auth/login/route.ts`

---

### [SEC-10] — 🔵 FAIBLE — Absence de headers HTTP de sécurité

**OWASP :** A05:2021 – Security Misconfiguration  
**Fichier concerné :** `next.config.js`

#### Description

L'application ne définissait aucun header HTTP de sécurité, laissant le navigateur dans une configuration permissive par défaut (clickjacking possible, sniffing de type MIME, fuites de référent, etc.).

#### Correction

Les headers de sécurité standard ont été ajoutés à `next.config.js` et s'appliquent à toutes les routes.

| Header | Valeur | Protection |
|---|---|---|
| `X-Frame-Options` | `DENY` | Clickjacking |
| `X-Content-Type-Options` | `nosniff` | MIME sniffing |
| `Referrer-Policy` | `strict-origin-when-cross-origin` | Fuite d'URL |
| `Permissions-Policy` | `camera=(), microphone=(), geolocation=()` | APIs sensibles |
| `Content-Security-Policy` | `default-src 'self'; frame-ancestors 'none'; ...` | XSS, injection |
| `X-DNS-Prefetch-Control` | `off` | Fuite DNS |

**Fichiers modifiés :** `next.config.js`

---

## Analyse de la Surface d'Attaque Résiduelle

### Points forts de l'architecture

- **Prisma ORM** : Protège nativement contre les injections SQL (requêtes paramétrées).
- **bcrypt (facteur 12)** : Hachage robuste des mots de passe, résistant aux attaques par dictionnaire.
- **JWT RS256 en production** : Tokens vérifiables cryptographiquement.
- **Injection LDAP** : La fonction `escapeLdapFilter()` dans `src/lib/ldap.ts` échappe correctement les caractères spéciaux.
- **Anti auto-suppression** : La route `DELETE /api/users/[id]` empêche un admin de supprimer son propre compte.
- **Anti-hiérarchie circulaire** : La route `PUT /api/users/[id]` refuse qu'un utilisateur se désigne comme son propre manager.
- **Ownership check** : Les comptes-rendus de visite et activités vérifient que seul le créateur (ou un admin) peut modifier/supprimer.

### Risques résiduels acceptés

| Risque | Niveau | Justification |
|---|---|---|
| Rate limiter en mémoire (non distribué) | Faible | Architecture mono-instance Docker ; acceptable |
| Pas d'invalidation de token JWT côté serveur | Faible | Nécessiterait un store Redis de tokens révoqués ; expiration 7j |
| HTTPS non forcé par l'application | Faible | Délégué au reverse proxy (Nginx/Traefik) — voir README |
| Pas d'audit log des actions sensibles | Faible | Recommandé pour une future itération |

---

## Recommandations pour une Production Renforcée

1. **Mettre en place HTTPS** via un reverse proxy (Nginx + Let's Encrypt). Voir le README.
2. **Utiliser un gestionnaire de secrets** (Vault, AWS Secrets Manager) plutôt que des fichiers `.env`.
3. **Configurer des backups automatiques** de PostgreSQL (voir commandes dans README).
4. **Ajouter un audit log** des actions sensibles (connexions, modifications de rôles, suppressions).
5. **Passer à un rate limiter Redis** (`@upstash/ratelimit`) si l'application est scalée horizontalement.
6. **Activer les alertes de sécurité** sur le dépôt Git (Dependabot, GitHub Security Advisories).
7. **Changer le mot de passe admin par défaut** immédiatement après le premier déploiement.

---

## Fichiers Modifiés par cet Audit

| Fichier | Type | Modification |
|---|---|---|
| `src/lib/auth.ts` | Modifié | Suppression du secret hardcodé, secret aléatoire en dev |
| `src/lib/rate-limit.ts` | **Créé** | Module de rate limiting en mémoire |
| `src/app/api/auth/login/route.ts` | Modifié | Cookie httpOnly, rate limiting, validation inputs, rôle LDAP |
| `src/app/api/auth/logout/route.ts` | **Créé** | Endpoint de déconnexion sécurisé |
| `src/components/LoginForm.tsx` | Modifié | Suppression `document.cookie`, suppression hints de credentials |
| `src/components/Sidebar.tsx` | Modifié | Logout via API (httpOnly cookie) |
| `src/app/api/contacts/route.ts` | Modifié | Authentification ajoutée au GET |
| `src/app/api/companies/route.ts` | Modifié | Authentification ajoutée au GET |
| `src/app/api/deals/route.ts` | Modifié | Authentification ajoutée au GET |
| `src/app/api/tasks/route.ts` | Modifié | Authentification ajoutée au GET |
| `scripts/seed-admin.js` | Modifié | Suppression du mot de passe dans les logs |
| `next.config.js` | Modifié | Headers HTTP de sécurité |

---

*Rapport généré le 15 mai 2026 — CRM Heimdall-Security*
