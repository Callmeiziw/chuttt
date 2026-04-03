# Chuttt — Messagerie 100% chiffrée

Application de messagerie E2E (end-to-end encrypted) similaire à Signal, construite avec React Native + Expo SDK 54.

## Architecture de sécurité

| Composant | Technologie |
|---|---|
| Chiffrement 1-to-1 | NaCl `box` (X25519 + XSalsa20-Poly1305) |
| Chiffrement groupes | NaCl `secretbox` (clé symétrique par groupe) |
| Chiffrement fichiers | NaCl `secretbox` (clé éphémère par fichier) |
| Stockage clé privée | `expo-secure-store` (Keychain iOS / Keystore Android) |
| Base de données serveur | SQLite via `node:sqlite` (Node.js 22 intégré) |

**Le serveur ne voit que des blobs chiffrés. Il ne peut jamais lire vos messages.**

---

## Prérequis

- **Node.js 22+**
- **Expo CLI** : `npm install -g expo-cli`
- **Application Expo Go** sur votre téléphone (iOS ou Android)

---

## Démarrage

### 1. Configurer le serveur

```bash
cd server

# Copier et éditer la config
cp .env.example .env
# Éditer .env : changer JWT_SECRET par une valeur aléatoire longue

# Démarrer le serveur
npm run dev
```

Le serveur démarre sur `http://localhost:3000`.

### 2. Configurer le client

Éditez `client/src/config.ts` et remplacez l'adresse IP par celle de votre machine :

```typescript
// Trouvez votre IP locale avec : ipconfig (Windows) ou ifconfig (Mac/Linux)
export const API_URL = 'http://VOTRE_IP_LOCALE:3000';
export const SOCKET_URL = 'http://VOTRE_IP_LOCALE:3000';
```

**Important** : Utilisez l'IP locale de votre machine (ex: `192.168.1.42`), pas `localhost`,
car Expo Go tourne sur votre téléphone et ne peut pas accéder à `localhost` de votre PC.

### 3. Démarrer le client

```bash
cd client
npm run start
```

Scannez le QR code avec l'application **Expo Go**.

---

## Structure du projet

```
chuttt_new_version/
├── server/                     # Backend Node.js + TypeScript
│   ├── src/
│   │   ├── config/             # DB + env
│   │   ├── db/                 # Migrations SQLite
│   │   ├── middleware/         # Auth JWT, rate limiter
│   │   ├── routes/             # REST API
│   │   ├── services/           # Business logic
│   │   ├── socket/             # Socket.io handlers
│   │   └── index.ts            # Point d'entrée
│   └── data/                   # DB + uploads (créé automatiquement)
│
└── client/                     # React Native + Expo SDK 54
    ├── app/                    # Expo Router (écrans)
    │   ├── (auth)/             # Login, Register
    │   ├── (tabs)/             # Messages, Groupes, Contacts, Réglages
    │   └── conversation/       # Chats individuels et groupes
    └── src/
        ├── crypto/             # keyManager, messageCrypto, groupCrypto, fileCrypto
        ├── api/                # Appels REST
        ├── socket/             # Socket.io client
        ├── store/              # Zustand (état global)
        ├── hooks/              # useMessages, useGroupMessages, useAutoDestruct, useSocket
        └── components/         # MessageBubble, MessageInput, TimerBadge, etc.
```

---

## Fonctionnalités

- ✅ **Messages 1-to-1** — chiffrés avec NaCl box (X25519)
- ✅ **Groupes** — clé symétrique de groupe, chiffrée individuellement par membre
- ✅ **Fichiers/Photos** — clé éphémère par fichier, jamais stockée séparément
- ✅ **Auto-destruction** — TTL configurable (5s → 7 jours → jamais)
- ✅ **Vérification des clés** — empreintes "safety numbers" pour confirmer l'identité
- ✅ **Indicateurs de frappe** — en temps réel via Socket.io
- ✅ **Rotation de clés de groupe** — les nouveaux membres ne peuvent pas lire l'historique

---

## Sécurité

- La clé privée ne quitte **jamais** l'appareil
- Le serveur stocke uniquement des blobs chiffrés + les clés publiques
- Protection brute-force : `bcrypt` (coût 12) + rate limit (10 tentatives / 15 min)
- HTTPS recommandé en production (ajoutez un reverse proxy nginx/caddy)
