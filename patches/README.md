# Annuaire des Patchs

Tous les patchs utilisent le format différentiel **`.xdelta3`** et ciblent les versions **Steam** des jeux (sans toucher aux sauvegardes).

| ID | Jeu | Version | Origine / Équipe | Base requise | Artefact |
| :--- | :--- | :--- | :--- | :--- | :--- |
| `ut-fr` | **Undertale** | `1.8.0` | Traduction communautaire non officielle (**Team Undertale-FR**, récupérée) | Steam v1.08 (`data.win` Win / `assets/game.unx` Linux) | `UT_FR_win_V1.8.zip` · `UT_FR_lin_V1.8.zip` |
| `uty-fr` | **Undertale Yellow** | `0.5.0` | Arvix & Team UTY FR | Undertale Yellow v1.1 ou Pack Complet | `uty-fr-v0.5.0.xdelta` |
| `ry-fr` | **Undertale Red & Yellow** | `2.1.4` | Anthan & Cronos (9 865 répliques FR) | R&Y v2.1.4, Undertale Steam v1.08 ou Pack Complet | `ry-fr-*.xdelta` + `ry-assets.zip` (+ `runner` Linux) |
| `dr-fr` | **DELTARUNE (Ch. 1 & 2)** | `2.0.0` | Team Deltarune FR | Archive de référence | `deltarune-fr-demo.zip` |

## Empreintes SHA-256

- **`ut-fr` (Steam v1.08)**
  - `UT_FR_win_V1.8.zip` : `b76c3b8d90c847bea424c95c1caeb08d25603f56b32ceeeaa1c43d3376130d9` *(inclut `ut-fr-win-v1.8.xdelta` + `mus_ohyes.ogg`)*
  - `UT_FR_lin_V1.8.zip` : `c2700f8d831a8fb30710ff5a8c0a1147ae0d6d1bfb04d03007625701996430e1` *(inclut `ut-fr-linux-v1.8.xdelta` + `mus_ohyes.ogg`)*
  - Cible décodée (`data.win` / `game.unx`) : `4cb9837366083f895fd831be9ed6eced8b7ab7bfbdfd3f310b6e7f6119eddcec`
- **`uty-fr`**
  - `uty-fr-v0.5.0.xdelta` : `c227defe6d78994e3f1b9323a0c462a91906049bbf381930ca6964eeda23dfa3`
- **`ry-fr`**
  - `ry-fr-v2.2.0.xdelta` : `d1d9213945d3538a202028b1adfe9d7aca832a739d05b099686b5ce055d9fdc8`
  - `ry-fr-vanilla-v2.2.0.xdelta` : `12f3c70f5cfd5976a64c576405bbf3a7a9329a460bf78bc2755314381ec848d1`
  - `ry-fr-update-from-old-v2.2.0.xdelta` : `6e0edaf0faf2214676dd0dd59eaa00adbfdd0b194b6d54468483066dcce6da4d`
  - `ry-fr-linux-v2.1.4.xdelta` : `02387e5fdd1a5b53d219c7bbadeaf40603d68181a12452257cb0f1b6b67a97e8`
  - `ry-assets.zip` : `ffb2239f043344a310d42a1bb5589c15c99d42374475526ec63987a0750a5dcd`
- **`dr-fr`**
  - `deltarune-fr-demo.zip` : `cadfed5cef71f90bf5f182b0df1a28c6d04ada55043ca06e34788c042fa6dc7b`
