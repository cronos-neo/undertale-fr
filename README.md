<div align="center">

<img src="apps/web/static/assets/images/readme_heart.webp" alt="Undertale FR" width="76" height="76">

# Undertale FR — La Trilogie en Français

**Patcheur bureau multiplateforme, portail web et atelier collaboratif pour jouer à *Undertale*, *Undertale Yellow* et *Undertale Red & Yellow* en français sur Windows, Linux et Steam Deck.**

<p>
  <a href="https://undertale-fr.cronos.build">
    <img src="https://img.shields.io/badge/Site%20Officiel-undertale--fr.cronos.build-111118?style=for-the-badge&logo=googlechrome&logoColor=white" alt="Site officiel">
  </a>
  <a href="https://github.com/cronos-neo/undertale-fr/releases/latest">
    <img src="https://img.shields.io/github/v/release/cronos-neo/undertale-fr?style=for-the-badge&label=Patcheur&color=e03c4e&logo=github&logoColor=white" alt="Dernière version">
  </a>
  <a href="https://undertale-fr.cronos.build/telechargement">
    <img src="https://img.shields.io/badge/Windows-10%20%2F%2011-0078D6?style=for-the-badge&logo=windows11&logoColor=white" alt="Windows">
  </a>
  <a href="https://undertale-fr.cronos.build/telechargement">
    <img src="https://img.shields.io/badge/Linux%20%26%20Steam%20Deck-AppImage-FCC624?style=for-the-badge&logo=linux&logoColor=black" alt="Linux & Steam Deck">
  </a>
  <a href="https://discord.gg/gtVB9WVuWA">
    <img src="https://img.shields.io/badge/Discord-Rejoindre-5865F2?style=for-the-badge&logo=discord&logoColor=white" alt="Discord">
  </a>
</p>

</div>

---

## Les jeux inclus

<table>
  <tr>
    <td width="33%" align="center">
      <a href="https://undertale-fr.cronos.build/telechargement">
        <img src="apps/patcher/assets/capsule_ut.webp" alt="Jaquette Undertale" width="170">
      </a>
      <br><strong>Undertale</strong><br>
      <sub>Traduction communautaire non officielle (équipe Undertale FR) · Steam v1.08</sub><br>
      <sub><a href="https://github.com/cronos-neo/undertale-fr/releases/latest">Installer via le Patcheur</a></sub>
    </td>
    <td width="33%" align="center">
      <a href="https://undertale-fr.cronos.build/undertale-yellow">
        <img src="apps/patcher/assets/capsule_uty.webp" alt="Jaquette Undertale Yellow" width="170">
      </a>
      <br><strong>Undertale Yellow</strong><br>
      <sub>Traduction française intégrale · Arvix &amp; Team UTY FR</sub><br>
      <sub><a href="https://undertale-fr.cronos.build/undertale-yellow">Fiche du jeu</a> · <a href="https://undertale-fr.cronos.build/telechargement">Télécharger</a></sub>
    </td>
    <td width="33%" align="center">
      <a href="https://undertale-fr.cronos.build/undertale-red-yellow">
        <img src="apps/patcher/assets/capsule_ry.webp" alt="Jaquette Undertale Red & Yellow" width="170">
      </a>
      <br><strong>Undertale Red &amp; Yellow</strong><br>
      <sub>Traduction intégrale, sprites &amp; musiques FR · v2.1.4</sub><br>
      <sub><a href="https://undertale-fr.cronos.build/undertale-red-yellow">Fiche du jeu</a> · <a href="https://undertale-fr.cronos.build/telechargement">Télécharger</a></sub>
    </td>
  </tr>
</table>

---

## Installation rapide (Patcheur `v1.0.0`)

1. Récupérez le patcheur sur [**undertale-fr.cronos.build/telechargement**](https://undertale-fr.cronos.build/telechargement) ou dans [**GitHub Releases**](https://github.com/cronos-neo/undertale-fr/releases/latest) :
   - **Windows 10 / 11** : `Undertale-Trilogy-Patcher.exe` *(~2,6 Mo)*
   - **Linux & Steam Deck** : `Undertale-Trilogy-Patcher.AppImage` *(~2,3 Mo, icône intégrée)* ou `Undertale-Trilogy-Patcher-Linux.tar.gz` *(~1,5 Mo, droits exécutables préservés)*
2. Sélectionnez votre jeu puis appliquez le patch sur votre dossier Steam/DRM-Free ou installez le pack complet autonome (*Undertale Yellow* / *Red & Yellow*).

<table>
  <tr>
    <td align="center">
      <img src="docs/images/patcher-library.webp" alt="Bibliothèque du Patcheur" width="250">
      <br><sub><b>1. Bibliothèque</b></sub>
    </td>
    <td align="center">
      <img src="docs/images/patcher-options.webp" alt="Options d'installation" width="250">
      <br><sub><b>2. Options &amp; dossier</b></sub>
    </td>
    <td align="center">
      <img src="docs/images/patcher-success.webp" alt="Installation terminée" width="250">
      <br><sub><b>3. Jeu prêt</b></sub>
    </td>
  </tr>
</table>

---

## Organisation du dépôt

| Dossier | Rôle | Stack |
| :--- | :--- | :--- |
| [`apps/patcher/`](apps/patcher/) | Patcheur bureau multiplateforme (`xdelta3` intégré, architecture modulaire `engine/`) | <img src="https://img.shields.io/badge/Rust-000000?style=flat-square&logo=rust&logoColor=white" alt="Rust"> <img src="https://img.shields.io/badge/AppImage-FCC624?style=flat-square&logo=linux&logoColor=black" alt="Linux"> |
| [`apps/web/`](apps/web/) | Portail web statique & mini-jeu *L'Ascenseur de Cronos* | <img src="https://img.shields.io/badge/SvelteKit-FF3E00?style=flat-square&logo=svelte&logoColor=white" alt="SvelteKit"> <img src="https://img.shields.io/badge/Tailwind%20v4-06B6D4?style=flat-square&logo=tailwindcss&logoColor=white" alt="Tailwind"> <img src="https://img.shields.io/badge/TypeScript-3178C6?style=flat-square&logo=typescript&logoColor=white" alt="TypeScript"> |
| [`apps/studio/`](apps/studio/) | Atelier collaboratif de traduction, validation Zod & relecture | <img src="https://img.shields.io/badge/SvelteKit-FF3E00?style=flat-square&logo=svelte&logoColor=white" alt="SvelteKit"> <img src="https://img.shields.io/badge/SQLite-003B57?style=flat-square&logo=sqlite&logoColor=white" alt="SQLite"> <img src="https://img.shields.io/badge/Zod-3E67B1?style=flat-square&logo=zod&logoColor=white" alt="Zod"> |
| [`patches/`](patches/) | Registre des patchs, versions et empreintes SHA-256 | <img src="https://img.shields.io/badge/JSON-000000?style=flat-square&logo=json&logoColor=white" alt="JSON"> [`patches/README.md`](patches/README.md) |
| [`scripts/`](scripts/) | Scripts de build AppImage / web & déploiement | <img src="https://img.shields.io/badge/Bash-4EAA25?style=flat-square&logo=gnubash&logoColor=white" alt="Bash"> |

> **Documentation technique** : [`DOCUMENTATION.md`](./DOCUMENTATION.md) · **Catalogue des patchs** : [`patches/README.md`](./patches/README.md) · **Support** : [**FAQ**](https://undertale-fr.cronos.build/faq) · [**Discord**](https://discord.gg/gtVB9WVuWA)

---

## Crédits

- **Undertale** : patch communautaire non officiel récupéré auprès de l'**équipe Undertale FR (2016)**
- **Undertale Yellow FR** : traduit et développé par **Arvix**
- **Undertale Red & Yellow FR** : adaptation française par **Anthan** et **Cronos**
- **Patcheur, Portail Web & Studio** : conçus et maintenus par **Cronos**
