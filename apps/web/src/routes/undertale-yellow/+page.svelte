<script lang="ts"> import GamePage from '$lib/components/GamePage.svelte'; </script>

<svelte:head>
  <title>Undertale Yellow FR • Téléchargement &amp; Installation</title>
  <meta name="description" content="Téléchargez Undertale Yellow traduit intégralement en français pour Windows, Linux et Steam Deck." />
</svelte:head>

<GamePage
  gameKey="uty"
  title="Undertale"
  accentWord="Yellow"
  accentClass="yellow"
  breadcrumb="Undertale Yellow [Français]"
  bannerSrc="/assets/images/banniere_UTY.webp"
  bannerAlt="Bannière Undertale Yellow"
  synopsis="Incarnez Clover, la sixième âme humaine tombée dans l'Outremonde bien avant l'arrivée de Frisk. Développée pendant sept années par la Team UTY, cette préquelle propose une aventure complète avec 135 musiques originales, de nouvelles régions et une écriture fidèle à l'univers d'Undertale."
  bylineHtml='<span class="byline-author">Par <strong>Team UTY</strong></span><span class="byline-separator">·</span><span class="byline-release">Version 1.1</span><span class="byline-separator">·</span><span class="byline-lang">Traduction française complète</span>'
  winZip="/downloads/Undertale.Yellow.v1_1PatchFr.zip"
  winSize="235 Mo"
  linZip="/downloads/Undertale.Yellow.v1_1PatchFr.zip"
  linSize="235 Mo"
  saveLinux="~/.config/Undertale_Yellow"
  saveWin="%localappdata%/Undertale_Yellow"
  modalTitle="Guide d'Installation : Undertale Yellow"
/>
