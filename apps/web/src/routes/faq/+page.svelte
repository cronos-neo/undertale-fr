<script lang="ts">
  type Category = 'all' | 'steamdeck' | 'windows' | 'general';

  interface FaqItem {
    id?: string;
    category: Exclude<Category, 'all'>;
    question: string;
    answerHtml: string;
  }

  const ITEMS: FaqItem[] = [
    {
      category: 'steamdeck',
      question: 'Comment lancer et configurer les jeux sur Steam Deck en mode Gaming ?',
      answerHtml: `<p>Sur <strong>Steam Deck</strong>, aucune commande complexe en terminal n'est requise :</p><ol class="list-decimal ml-5 mt-2 space-y-1"><li>Passez en <strong>mode Bureau</strong>.</li><li>Téléchargez l'archive complète ou le Patcheur Linux.</li><li>Extrayez dans <code>/home/deck/Games/</code> et ajoutez l'exécutable en jeu non-Steam.</li><li>Revenez en mode Gaming avec manette prête à l'emploi.</li></ol>`
    },
    {
      id: 'depannage',
      category: 'windows',
      question: 'Pourquoi Windows Defender affiche-t-il une alerte SmartScreen ?',
      answerHtml: `<p>Il s'agit d'un avertissement habituel sous Windows pour les exécutables open-source sans certificat commercial payant. Le code source complet du patcheur est public, compilé sans packeur (UPX) ni sous-processus suspect. Cliquez sur <strong>« Informations complémentaires »</strong> puis <strong>« Exécuter quand même »</strong>.</p>`
    },
    {
      category: 'general',
      question: 'Quelle est la différence entre le Jeu Complet Prêt à Jouer et le Patcheur ?',
      answerHtml: `<p><strong>Le Jeu Complet Prêt à Jouer</strong> s'adresse à ceux qui veulent une archive autonome sans prérequis. <strong>Le Patcheur Automatique</strong> traduit votre installation Steam/DRM-Free existante sans toucher aux sauvegardes.</p>`
    },
    {
      id: 'sauvegardes',
      category: 'general',
      question: 'Où se trouvent mes fichiers de sauvegarde et sont-ils compatibles avec la VO ?',
      answerHtml: `<p>La compatibilité avec vos sauvegardes anglaises est de 100 % :</p><p class="mt-2"><strong>Undertale Yellow</strong> : <code>~/.config/Undertale_Yellow</code> (Linux) · <code>%localappdata%/Undertale_Yellow</code> (Windows)</p><p class="mt-2"><strong>Undertale Red &amp; Yellow</strong> : <code>~/.config/UNDERTALE</code> (Linux) · <code>%localappdata%/UNDERTALE</code> (Windows)</p>`
    },
    {
      category: 'general',
      question: 'Les manettes (Xbox, PlayStation, Switch Pro) sont-elles reconnues ?',
      answerHtml: `<p>Oui. Xbox fonctionne nativement via XInput ; pour DualShock/DualSense et Switch Pro (ou Linux/Deck), lancez le jeu via Steam Input.</p>`
    },
    {
      category: 'general',
      question: 'Comment mettre à jour le jeu lors d’une nouvelle version sans perdre ma progression ?',
      answerHtml: `<p>Vos sauvegardes résident dans un répertoire système indépendant du dossier du jeu. Mettez à jour librement via le patcheur ou une archive récente.</p>`
    },
    {
      category: 'steamdeck',
      question: 'Comment appliquer un patch manuel au format .xdelta ?',
      answerHtml: `<p><code>xdelta3 -d -s data.win uty-fr-v0.5.0.xdelta data_fr.win</code></p>`
    },
    {
      id: 'legal',
      category: 'general',
      question: 'Droits d’auteur et caractère non lucratif du projet',
      answerHtml: `<p>Undertale appartient à <strong>Toby Fox &amp; Temmie Chang</strong>, Undertale Yellow à <strong>Team UTY</strong> et Red &amp; Yellow à <strong>Shinix</strong>. Traductions communautaires gratuites sans but lucratif.</p>`
    }
  ];

  let activeCategory = $state<Category>('all');
  let openMap = $state<Record<number, boolean>>({ 0: true });

  const visibleItems = $derived(ITEMS.filter((it) => activeCategory === 'all' || it.category === activeCategory));
</script>

<svelte:head>
  <title>FAQ • Undertale FR</title>
  <meta name="description" content="Foire Aux Questions : installation Steam Deck, SmartScreen Windows, manettes, sauvegardes et patchs xdelta3." />
</svelte:head>

<main class="relative z-1 max-w-[1240px] mx-auto px-4 sm:px-6 pt-10 pb-20 w-full">
  <nav class="flex items-center gap-2 text-base text-[#6c6c78] mb-6">
    <a href="/" class="text-[#a0a0ab] hover:text-white">Accueil</a><span>/</span><span class="text-white">Foire Aux Questions</span>
  </nav>

  <section class="mb-11">
    <h1 class="text-3xl sm:text-4xl text-white tracking-wide mb-3">Foire Aux Questions &amp; Support</h1>
    <p class="text-base sm:text-lg text-[#a0a0ab] max-w-[760px] leading-relaxed">
      Réponses détaillées aux questions courantes concernant l'installation, Steam Deck, la compatibilité manette et les sauvegardes.
    </p>
  </section>

  <div class="flex items-center gap-2.5 flex-wrap mb-7" role="tablist">
    {#each [['all', '[ Tout ]'], ['steamdeck', '[ Steam Deck & Linux ]'], ['windows', '[ Windows & Sécurité ]'], ['general', '[ Sauvegardes & Manettes ]']] as [cat, label]}
      <button
        type="button"
        class="px-4 py-1.5 rounded text-sm sm:text-base cursor-pointer border transition-colors {activeCategory === cat
          ? 'bg-white text-black border-white font-semibold'
          : 'bg-[#0d0d12] text-[#6c6c78] border-[#282834] hover:text-white hover:border-white/40'}"
        onclick={() => (activeCategory = cat as Category)}
      >
        {label}
      </button>
    {/each}
  </div>

  <div class="flex flex-col gap-3.5 mb-16">
    {#each visibleItems as item}
      {@const realIdx = ITEMS.indexOf(item)}
      {@const isOpen = !!openMap[realIdx]}
      <div
        class="rounded-lg border overflow-hidden transition-colors {isOpen ? 'bg-[#13131c] border-white' : 'bg-[#101015] border-[#282834] hover:border-white'}"
        id={item.id}
      >
        <button
          class="w-full px-5 sm:px-6 py-4.5 flex justify-between items-center text-left gap-4 text-lg font-semibold text-white cursor-pointer"
          type="button"
          aria-expanded={isOpen}
          onclick={() => (openMap[realIdx] = !isOpen)}
        >
          <span><span class="text-sm text-[#6c6c78] mr-3">[0{realIdx + 1}]</span>{item.question}</span>
          <span class="text-xl text-[#a0a0ab] shrink-0">{isOpen ? '−' : '+'}</span>
        </button>
        {#if isOpen}
          <div class="px-5 sm:px-6 pb-5.5 pt-4 border-t border-[#1e1e26] text-base text-[#a0a0ab] leading-relaxed [&_strong]:text-white [&_code]:text-amber-300 [&_code]:bg-black/40 [&_code]:px-1.5 [&_code]:py-0.5 [&_code]:rounded">
            {@html item.answerHtml}
          </div>
        {/if}
      </div>
    {/each}
  </div>
</main>
