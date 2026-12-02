<script lang="ts"> import GamePage from '$lib/components/GamePage.svelte'; </script>

<svelte:head>
  <title>Undertale Red &amp; Yellow FR • Téléchargement &amp; Installation</title>
  <meta name="description" content="Téléchargez Undertale Red &amp; Yellow v2.1.4 traduit intégralement en français pour Windows, Linux et Steam Deck." />
</svelte:head>

<GamePage
  gameKey="ry"
  title="Undertale"
  accentWord="Red & Yellow"
  accentClass="red"
  breadcrumb="Undertale Red & Yellow [Français]"
  bannerSrc="/assets/images/banniere_RY.webp"
  bannerAlt="Bannière Undertale Red &amp; Yellow"
  bannerClass="banner-art-ry"
  synopsis="La suite idéale pour prolonger l'aventure après Undertale Yellow. Développé par Shinix, ce mod de continuité réunit Clover et Chara directement au cœur de l'Undertale original de Toby Fox, enrichi de combats coopératifs hybrides, de dialogues croisés inédits et d'affrontements revisités."
  bylineHtml='<span class="byline-author">Par <strong>Shinix</strong></span><span class="byline-separator">·</span><span class="byline-author">Traduction par <strong class="anthan-glitch-target">Anthan</strong></span><span class="byline-separator">·</span><span class="byline-release">Version 2.1.4</span>'
  winZip="/downloads/Undertale.Red.and.Yellow.v2.1.4.FR.Windows.zip"
  winSize="217 Mo"
  linZip="/downloads/Undertale.Red.and.Yellow.v2.1.4.FR.Linux.zip"
  linSize="268 Mo"
  saveLinux="~/.config/UNDERTALE"
  saveWin="%localappdata%/UNDERTALE"
  modalTitle="Guide d'Installation : Red & Yellow"
/>
