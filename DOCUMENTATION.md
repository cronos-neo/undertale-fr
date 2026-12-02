# Documentation Technique — Undertale FR

Guide de compilation, structure et déploiement du monorepo.

## 1. Prérequis & Configuration

Copiez [`.env.example`](.env.example) vers `.env` à la racine du dépôt et renseignez vos variables d'environnement locales (URLs, déploiement SSH, secrets du Studio).

```text
undertale-fr/
├── .env.example                 # Modèle de configuration globale
├── apps/
│   ├── patcher/                 # Patcheur Rust multiplateforme
│   ├── web/                     # Site vitrine SvelteKit SSG + TypeScript
│   └── studio/                  # Studio de traduction SvelteKit + SQLite
├── patches/                     # Annuaire, manifestes par jeu et versions.json
└── scripts/                     # build-web.sh, build-patcher.sh, deploy.sh
```

## 2. Patcheur (`apps/patcher/`)

Le patcheur compile un exécutable portable sans dépendance GPU (`softbuffer`) et embarque `xdelta3` en C pour appliquer tous les patchs différentiels directement en mémoire/fichier.

```bash
./scripts/build-patcher.sh
```

Sur Windows / Linux en CI ([`.github/workflows/release.yml`](.github/workflows/release.yml)), chaque tag `v*` compile automatiquement les binaires et publie la release GitHub.

## 3. Site Vitrine (`apps/web/`)

Génère un site 100 % statique dans `apps/web/build/` (SSG via `@sveltejs/adapter-static`), avec synchronisation automatique de `patches/versions.json` vers `static/downloads/versions.json`.

```bash
./scripts/build-web.sh
```

## 4. Studio de Traduction (`apps/studio/`)

Interface interne servie sous `/studio/` derrière reverse proxy Nginx (`adapter-node`, port `3000`, base SQLite + fichiers de dialogues montés via `DATA_ROOT`).

```bash
cd apps/studio
./node_modules/.bin/svelte-check --tsconfig ./jsconfig.json
./node_modules/.bin/vite build
```

## 5. Déploiement

```bash
./scripts/deploy.sh
```
