<script lang="ts">
  import { page } from '$app/state';
  import PixelHeartSvg from './PixelHeartSvg.svelte';

  let mobileOpen = $state(false);

  const navLinks = [
    { href: '/', label: 'Accueil' },
    { href: '/undertale-yellow', label: 'Undertale Yellow' },
    { href: '/undertale-red-yellow', label: 'Red & Yellow' },
    { href: '/telechargement', label: 'Téléchargements' },
    { href: '/credits', label: "L'Équipe" }
  ];

  function isActive(href: string): boolean {
    const p = page.url.pathname.replace(/\.html$/, '') || '/';
    return href === '/' ? p === '/' || p === '/index' : p === href;
  }

  $effect(() => {
    if (typeof document === 'undefined') return;
    document.documentElement.style.overflow = mobileOpen ? 'hidden' : '';
    return () => {
      document.documentElement.style.overflow = '';
    };
  });
</script>

<svelte:window onkeydown={(e) => e.key === 'Escape' && mobileOpen && (mobileOpen = false)} />

<header class="sticky top-0 z-100 h-15 bg-[#0c0c0e]/95 border-b border-[#1e1e26] backdrop-blur-md">
  <div class="relative max-w-[1240px] h-full mx-auto px-4 lg:px-6 flex items-center justify-between gap-3">
    <a href="/" class="flex items-center gap-2.5 select-none shrink-0" onclick={() => (mobileOpen = false)}>
      <PixelHeartSvg size={22} className="pixel-art shrink-0" />
      <span class="text-white text-base sm:text-xl tracking-wider whitespace-nowrap">UNDERTALE FR</span>
    </a>

    <nav
      id="nav-menu"
      class="{mobileOpen ? 'block' : 'hidden'} lg:block absolute lg:static top-full left-0 right-0 bg-[#09090d] lg:bg-transparent border-b-2 lg:border-0 border-[#27272a] p-4 lg:p-0 shadow-2xl lg:shadow-none z-50"
    >
      <ul class="flex flex-col lg:flex-row lg:items-center gap-2 lg:gap-1">
        {#each navLinks as item}
          <li>
            <a
              href={item.href}
              onclick={() => (mobileOpen = false)}
              class="block px-3.5 py-2.5 lg:px-2.5 lg:py-1.5 rounded text-sm lg:text-[0.98rem] whitespace-nowrap transition-colors border lg:border-0 {isActive(item.href)
                ? 'text-white bg-white/10 border-[#27272a]'
                : 'text-[#a0a0ab] bg-[#121218] lg:bg-transparent border-[#27272a] hover:text-white hover:bg-white/5'}"
            >
              {item.label}
            </a>
          </li>
        {/each}
      </ul>
    </nav>

    <div class="flex items-center gap-2.5 shrink-0">
      <a
        href="https://discord.gg/gtVB9WVuWA"
        target="_blank"
        rel="noopener noreferrer"
        class="inline-flex items-center gap-2 px-3 py-1.5 rounded text-sm sm:text-[0.95rem] text-white bg-[#181822] border border-[#282834] hover:bg-[#5865f2] hover:border-[#5865f2] transition-colors whitespace-nowrap"
      >
        <svg width="15" height="15" viewBox="0 0 16 16" fill="currentColor" aria-hidden="true">
          <path d="M13.5 3.2A11.3 11.3 0 0 0 10.7 2.3l-.2.4a9.6 9.6 0 0 1 2.3.9 11.7 11.7 0 0 0-3.6-1.1h-.2a11.7 11.7 0 0 0-3.6 1.1 9.6 9.6 0 0 1 2.3-.9l-.2-.4A11.3 11.3 0 0 0 2.5 3.2C.8 5.7.3 8.2.5 10.6a11.4 11.4 0 0 0 3.5 1.8l.8-1a7.4 7.4 0 0 1-1.3-.6l.3-.2a8.2 8.2 0 0 0 8.4 0l.3.2a7.4 7.4 0 0 1-1.3.6l.8 1a11.4 11.4 0 0 0 3.5-1.8c.3-2.8-.5-5.3-2-7.4zM5.5 8.7c-.6 0-1.1-.6-1.1-1.3s.5-1.3 1.1-1.3 1.1.6 1.1 1.3-.5 1.3-1.1 1.3zm5 0c-.6 0-1.1-.6-1.1-1.3s.5-1.3 1.1-1.3 1.1.6 1.1 1.3-.5 1.3-1.1 1.3z"/>
        </svg>
        <span>Discord</span>
      </a>
      <button
        type="button"
        id="nav-toggle"
        aria-label="Menu principal"
        aria-expanded={mobileOpen}
        onclick={() => (mobileOpen = !mobileOpen)}
        class="lg:hidden flex items-center justify-center bg-zinc-900 border border-zinc-700 hover:bg-zinc-800 rounded px-2.5 py-1.5 text-white cursor-pointer"
      >
        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="square" aria-hidden="true">
          <line x1="3" y1="6" x2="21" y2="6"/><line x1="3" y1="12" x2="21" y2="12"/><line x1="3" y1="18" x2="21" y2="18"/>
        </svg>
      </button>
    </div>
  </div>
</header>
