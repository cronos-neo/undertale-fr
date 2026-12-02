<script lang="ts">
    import { onMount } from "svelte";
    import { base } from "$app/paths";
    import { globalState } from "$lib/state/global.svelte";
    import { api } from "$lib/services/api";
    import { showToast } from "$lib/state/toast.svelte";

    let inputSearch = $state("");
    let searchQuery = $state("");
    let roomFilter = $state("all");
    let isCollapsed = $state(false);

    // Custom Undertale Pixel Dropdown state
    let isDropdownOpen = $state(false);
    let dropdownSearch = $state("");
    let dropdownCategory = $state<"all" | "zones" | "files">("all");
    let dropdownContainer: HTMLDivElement | null = null;

    // Right-click context menu state
    let contextMenu = $state<{ x: number; y: number; item: any } | null>(null);

    onMount(() => {
        if (typeof window !== "undefined") {
            const urlParams = new URLSearchParams(window.location.search);
            const f = urlParams.get("file");
            if (f) {
                roomFilter = `file:${f}`;
            }

            function handleWindowClick(e: MouseEvent) {
                if (isDropdownOpen && dropdownContainer && !dropdownContainer.contains(e.target as Node)) {
                    isDropdownOpen = false;
                }
                contextMenu = null;
            }

            function handleKeyDown(e: KeyboardEvent) {
                if (e.key === "Escape") {
                    if (isDropdownOpen) isDropdownOpen = false;
                    if (contextMenu) contextMenu = null;
                }
            }

            window.addEventListener("click", handleWindowClick);
            window.addEventListener("keydown", handleKeyDown);

            return () => {
                window.removeEventListener("click", handleWindowClick);
                window.removeEventListener("keydown", handleKeyDown);
            };
        }
    });

    $effect(() => {
        const t = setTimeout(() => {
            searchQuery = inputSearch;
        }, 300);
        return () => clearTimeout(t);
    });

    function cleanForCompare(text: string) {
        if (!text) return "";
        return text
            .replace(/\\\[[A-Za-z0-9_]+\]/g, "")
            .replace(/\\[A-Za-z0-9_]+/g, "")
            .replace(/\\+/g, "")
            .replace(/\^\d+/g, "")
            .replace(/[%/&]/g, " ")
            .replace(/[*~]/g, " ")
            .replace(/\s+/g, " ")
            .trim()
            .toLowerCase();
    }

    function cleanForDisplay(text: string) {
        if (!text) return "";
        return text
            .replace(/\\\[[A-Za-z0-9_]+\]/g, "")
            .replace(/\\[A-Za-z0-9_]+/g, "")
            .replace(/\\+/g, "")
            .replace(/\^\d+/g, "")
            .replace(/\/%%?/g, "")
            .replace(/[/&%]/g, " ")
            .replace(/[*~#]/g, " ")
            .replace(/\s+/g, " ")
            .trim();
    }

    let untranslatedItems = $derived.by(() => {
        if (!globalState.blocks) return [];
        let items: any[] = [];
        for (const b of globalState.blocks) {
            if (
                roomFilter !== "all" &&
                !roomFilter.startsWith("file:") &&
                b.room !== roomFilter
            )
                continue;
            if (
                roomFilter.startsWith("file:") &&
                b.filename !== roomFilter.substring(5)
            )
                continue;

            b.bubbles.forEach((bub: any, idx: number) => {
                if (bub.validated === true) return; // Skip if manually validated

                if (bub.englishContent) {
                    const frClean = cleanForCompare(bub.content);
                    const enClean = cleanForCompare(bub.englishContent);
                    // A line needs translation ONLY if English has actual words/letters
                    const hasLetters = /[a-zA-Z\u00C0-\u024F]/.test(enClean);

                    if (hasLetters) {
                        if (!frClean || frClean === enClean) {
                            items.push({ block: b, bubbleIndex: idx, bubble: bub });
                        }
                    }
                }
            });
        }
        return items;
    });

    let filteredItems = $derived.by(() => {
        if (!searchQuery) return untranslatedItems;
        const q = searchQuery.toLowerCase();
        return untranslatedItems.filter((item) => {
            const raw = (
                item.bubble.englishContent ||
                item.bubble.content ||
                ""
            ).toLowerCase();
            const clean = cleanForDisplay(raw).toLowerCase();
            return raw.includes(q) || clean.includes(q);
        });
    });

    function handleContextMenu(e: MouseEvent, item: any) {
        e.preventDefault();
        e.stopPropagation();
        contextMenu = {
            x: Math.min(e.clientX, (typeof window !== "undefined" ? window.innerWidth : 1000) - 260),
            y: Math.min(e.clientY, (typeof window !== "undefined" ? window.innerHeight : 800) - 80),
            item
        };
    }

    async function markAsValidated(item: any) {
        if (!item) return;
        try {
            await api.setValidation(item.block.filename, item.bubble.lineIndex, true);
            item.bubble.validated = true;
            showToast("Bulle validée et marquée comme traduite !", "success");
        } catch (err: any) {
            showToast(err.message || "Erreur de validation", "error");
        } finally {
            contextMenu = null;
        }
    }

    let displayedItems = $derived(filteredItems.slice(0, 500));

    let rawZones = $derived(
        [
            ...new Set((globalState.blocks || []).map((b: any) => b.room)),
        ].sort() as string[],
    );
    let rawFiles = $derived(
        [
            ...new Set((globalState.blocks || []).map((b: any) => b.filename)),
        ].sort() as string[],
    );

    let activeFilterLabel = $derived.by(() => {
        if (roomFilter === "all") return "[ TOUTES LES ZONES ]";
        if (roomFilter.startsWith("file:")) return roomFilter.substring(5);
        return roomFilter.replace("room_", "").toUpperCase();
    });

    let filteredDropdownZones = $derived.by(() => {
        const q = dropdownSearch.toLowerCase().trim();
        if (!q) return rawZones;
        return rawZones.filter((z) => z.toLowerCase().includes(q));
    });

    let filteredDropdownFiles = $derived.by(() => {
        const q = dropdownSearch.toLowerCase().trim();
        if (!q) return rawFiles;
        return rawFiles.filter((f) => f.toLowerCase().includes(q));
    });

    function selectFilter(filterVal: string) {
        roomFilter = filterVal;
        isDropdownOpen = false;
        dropdownSearch = "";
        if (typeof window !== "undefined") {
            const url = new URL(window.location.href);
            if (filterVal.startsWith("file:")) {
                url.searchParams.set("file", filterVal.substring(5));
            } else {
                url.searchParams.delete("file");
            }
            window.history.replaceState({}, "", url.toString());
        }
    }

    function selectItem(item: any) {
        globalState.activeTranslationItem = item;
    }
</script>

<div class="flex h-screen bg-[#111] overflow-hidden transition-all duration-300 {isCollapsed ? 'w-[60px]' : 'w-[320px]'} border-r border-[#222] shrink-0 relative z-20" >
    <!-- Collapsed View (Icons Only) -->
    <div class="w-full flex flex-col items-center py-5 gap-6" class:hidden={!isCollapsed} >
        <button class="text-[#888] hover:text-white transition-colors cursor-pointer bg-transparent border-none p-0" onclick={() => (isCollapsed = false)} title="Agrandir la liste" >
            <i class="fa-solid fa-bars text-xl"></i>
        </button>
        <a
            href={`${base}/`}
            title="Accueil"
            class="text-[#888] hover:text-white transition-colors mt-4"
        >
            <i class="fa-solid fa-house text-xl"></i>
        </a>
        <a
            href={`${base}/history`}
            title="Historique"
            class="text-[#888] hover:text-white transition-colors"
        >
            <i class="fa-solid fa-clock-rotate-left text-xl"></i>
        </a>
        <a
            href={`${base}/resources`}
            title="Ressources & Guides"
            class="text-[#888] hover:text-white transition-colors"
        >
            <i class="fa-solid fa-book text-xl"></i>
        </a>
        <a
            href={`${base}/api/files/download-all`}
            download
            data-sveltekit-reload
            title="Tout Télécharger (.zip)"
            class="text-[#888] hover:text-[#4CAF50] transition-colors mt-auto"
        >
            <i class="fa-solid fa-download text-xl"></i>
        </a>
    </div>

    <!-- Expanded Dialogue List Panel -->
    <div class="w-full h-full flex flex-col" class:hidden={isCollapsed}>
        <!-- Global Nav Bar & Minimize Header -->
        <div class="p-[10px_15px] border-b border-[#222] bg-[#0a0a0a] flex items-center justify-between" >
            <div class="flex items-center gap-3">
                <a
                    href={`${base}/`}
                    class="text-white hover:text-accent bg-[#1a1a1a] hover:bg-[#252525] px-2.5 py-1 rounded border border-[#333] transition-colors text-[0.75rem] font-pixel flex items-center gap-1.5 no-underline"
                    title="Retour à l'accueil"
                >
                    <i class="fa-solid fa-arrow-left"></i> ACCUEIL
                </a>
                <a
                    href={`${base}/history`}
                    title="Historique"
                    class="text-[#666] hover:text-white transition-colors text-[14px]"
                >
                    <i class="fa-solid fa-clock-rotate-left"></i>
                </a>
                <a
                    href={`${base}/reports`}
                    title="Signalements"
                    class="text-[#666] hover:text-[#ff4d4d] transition-colors text-[14px]"
                >
                    <i class="fa-solid fa-bug"></i>
                </a>
                <a
                    href={`${base}/resources`}
                    title="Ressources"
                    class="text-[#666] hover:text-white transition-colors text-[14px]"
                >
                    <i class="fa-solid fa-book"></i>
                </a>
                <a
                    href={`${base}/api/files/download-all`}
                    download
                    data-sveltekit-reload
                    title="Tout Télécharger (.zip)"
                    class="text-[#666] hover:text-[#4CAF50] transition-colors text-[14px]"
                >
                    <i class="fa-solid fa-download"></i>
                </a>
            </div>
            <button class="text-[#666] hover:text-white transition-colors cursor-pointer bg-transparent border-none p-0 text-[16px]" onclick={() => (isCollapsed = true)} title="Minimiser la barre" >
                <i class="fa-solid fa-chevron-left"></i>
            </button>
        </div>

        <!-- Header -->
        <div class="p-[15px] border-b border-[#222] bg-[#151515] flex flex-col gap-4" >
            <!-- Custom Undertale Pixel Dropdown -->
            <div class="relative w-full" bind:this={dropdownContainer}>
                <!-- Dropdown Trigger Button -->
                <button
                    type="button"
                    class="w-full bg-black border-2 {isDropdownOpen ? 'border-accent shadow-[0_0_12px_rgba(255,255,0,0.3)]' : 'border-white hover:border-accent'} text-white p-2 flex items-center justify-between text-left transition-all font-pixel cursor-pointer select-none group"
                    onclick={() => (isDropdownOpen = !isDropdownOpen)}
                >
                    <div class="flex items-center gap-2 overflow-hidden mr-1 min-w-0">
                        <span class="text-[#ff1111] text-[16px] group-hover:scale-125 transition-transform shrink-0 drop-shadow-[0_0_6px_rgba(255,0,0,0.8)]">❤</span>
                        <span class="text-[0.7rem] sm:text-[0.75rem] font-bold tracking-tight sm:tracking-normal truncate text-white group-hover:text-accent">
                            {activeFilterLabel}
                        </span>
                    </div>
                    <i class="fa-solid fa-chevron-down text-[#aaa] text-xs transition-transform duration-200 shrink-0 {isDropdownOpen ? 'rotate-180 text-accent' : ''}"></i>
                </button>

                <!-- Dropdown Menu Overlay -->
                {#if isDropdownOpen}
                    <div class="absolute left-0 right-0 top-[calc(100%+4px)] bg-[#0c0c0f] border-2 border-white shadow-[0_10px_35px_rgba(0,0,0,0.95)] z-50 flex flex-col font-pixel overflow-hidden animate-[fadeIn_0.15s_ease-out]" >
                        <!-- Category Tabs -->
                        <div class="flex border-b border-[#2a2a35] bg-[#14141a] text-[0.65rem]">
                            <button
                                type="button"
                                class="flex-1 py-1.5 px-2 text-center border-r border-[#2a2a35] transition-colors cursor-pointer {dropdownCategory === 'all' ? 'bg-accent text-black font-bold' : 'text-[#888] hover:text-white'}"
                                onclick={() => (dropdownCategory = "all")}
                            >
                                TOUT
                            </button>
                            <button
                                type="button"
                                class="flex-1 py-1.5 px-2 text-center border-r border-[#2a2a35] transition-colors cursor-pointer {dropdownCategory === 'zones' ? 'bg-accent text-black font-bold' : 'text-[#888] hover:text-white'}"
                                onclick={() => (dropdownCategory = "zones")}
                            >
                                ZONES ({rawZones.length})
                            </button>
                            <button
                                type="button"
                                class="flex-1 py-1.5 px-2 text-center transition-colors cursor-pointer {dropdownCategory === 'files' ? 'bg-accent text-black font-bold' : 'text-[#888] hover:text-white'}"
                                onclick={() => (dropdownCategory = "files")}
                            >
                                FICHIERS ({rawFiles.length})
                            </button>
                        </div>

                        <!-- Dropdown Search Box -->
                        <div class="p-2 border-b border-[#222] bg-[#08080a] relative">
                            <i class="fa-solid fa-magnifying-glass absolute left-4 top-[15px] text-[#666] text-[11px]"></i>
                            <input
                                type="text"
                                bind:value={dropdownSearch}
                                placeholder="Filtrer zones / fichiers..."
                                class="w-full bg-[#18181f] border border-[#333] text-white py-1.5 pr-2 pl-7 rounded text-[0.72rem] font-pixel outline-none focus:border-accent placeholder:text-[#555]"
                            />
                        </div>

                        <!-- Options List -->
                        <div class="max-h-[260px] overflow-y-auto custom-scrollbar flex flex-col text-[0.75rem]">
                            <!-- All option -->
                            {#if dropdownCategory === "all" || (!dropdownSearch && dropdownCategory === "zones")}
                                <button
                                    type="button"
                                    class="w-full text-left p-2.5 border-b border-[#1a1a24] hover:bg-[#1a1a24] transition-colors flex items-center justify-between cursor-pointer group {roomFilter === 'all' ? 'bg-[#181825] text-accent' : 'text-white'}"
                                    onclick={() => selectFilter("all")}
                                >
                                    <div class="flex items-center gap-2">
                                        <span class="text-[#ff0000] text-xs opacity-{roomFilter === 'all' ? '100' : '0'} group-hover:opacity-100 transition-opacity">❤</span>
                                        <span class="tracking-wider">[ TOUTES LES ZONES ]</span>
                                    </div>
                                    <span class="text-[0.6rem] text-[#666] font-mono tracking-normal">GLOBAL</span>
                                </button>
                            {/if}

                            <!-- Zones List -->
                            {#if dropdownCategory === "all" || dropdownCategory === "zones"}
                                {#if dropdownCategory === "all"}
                                    <div class="px-2.5 py-1 bg-[#121218] text-[0.62rem] text-[#888] font-bold uppercase tracking-wider border-b border-[#1c1c28]">
                                        ─── ZONES ───
                                    </div>
                                {/if}
                                {#each filteredDropdownZones as zone}
                                    {@const isCurrent = roomFilter === zone}
                                    <button
                                        type="button"
                                        class="w-full text-left p-2 border-b border-[#161620] hover:bg-[#1c1c28] transition-colors flex items-center justify-between cursor-pointer group {isCurrent ? 'bg-[#181825] text-accent' : 'text-[#ddd]'}"
                                        onclick={() => selectFilter(zone)}
                                    >
                                        <div class="flex items-center gap-2 truncate">
                                            <span class="text-[#ff0000] text-xs opacity-{isCurrent ? '100' : '0'} group-hover:opacity-100 transition-opacity">❤</span>
                                            <span class="tracking-wider truncate">{zone.replace("room_", "").toUpperCase()}</span>
                                        </div>
                                        <span class="text-[0.6rem] text-[#555] font-mono shrink-0 ml-2">ZONE</span>
                                    </button>
                                {/each}
                            {/if}

                            <!-- Files List -->
                            {#if dropdownCategory === "all" || dropdownCategory === "files"}
                                {#if dropdownCategory === "all"}
                                    <div class="px-2.5 py-1 bg-[#121218] text-[0.62rem] text-[#888] font-bold uppercase tracking-wider border-b border-[#1c1c28]">
                                        ─── FICHIERS ───
                                    </div>
                                {/if}
                                {#each filteredDropdownFiles as file}
                                    {@const isCurrent = roomFilter === `file:${file}`}
                                    <button
                                        type="button"
                                        class="w-full text-left p-2 border-b border-[#161620] hover:bg-[#1c1c28] transition-colors flex items-center justify-between cursor-pointer group {isCurrent ? 'bg-[#181825] text-accent' : 'text-[#bbb]'}"
                                        onclick={() => selectFilter(`file:${file}`)}
                                        title={file}
                                    >
                                        <div class="flex items-center gap-2 truncate">
                                            <span class="text-[#ff0000] text-xs opacity-{isCurrent ? '100' : '0'} group-hover:opacity-100 transition-opacity">❤</span>
                                            <span class="font-mono text-[0.7rem] truncate">{file}</span>
                                        </div>
                                        <span class="text-[0.55rem] text-[#444] font-mono shrink-0 ml-2">GML</span>
                                    </button>
                                {/each}
                            {/if}

                            {#if (dropdownCategory === "zones" && filteredDropdownZones.length === 0) || (dropdownCategory === "files" && filteredDropdownFiles.length === 0)}
                                <div class="p-4 text-center text-[#666] text-xs font-pixel"> Aucun résultat </div>
                            {/if}
                        </div>
                    </div>
                {/if}
            </div>

            <div class="bg-black border-2 border-[#333] p-3 flex justify-between items-center font-pixel" >
                <div class="flex flex-col">
                    <span class="text-[0.65rem] text-[#888] font-bold uppercase tracking-[1px] mb-1" >PROGRESSION</span
                    >
                    <div class="flex items-center gap-2">
                        <span class="text-[1.3rem] text-[#ff0] leading-none" >{filteredItems.length}</span
                        >
                        <span class="text-[0.7rem] text-[#888] uppercase" >RESTANTS</span
                        >
                    </div>
                </div>
                <div class="border border-[#ff0]/40 bg-[#111] px-2.5 py-1 text-xs text-[#ff0] font-mono tracking-wider shadow-[0_0_8px_rgba(255,255,0,0.15)]" >
                    [{filteredItems.length}]
                </div>
            </div>
        </div>

        <!-- Search -->
        <div class="p-[10px] border-b border-[#222] bg-[#0d0d0d] relative shadow-[0_5px_10px_rgba(0,0,0,0.3)] z-10" >
            <i class="fa-solid fa-magnifying-glass absolute left-[22px] top-[21px] text-[#555] text-[13px]" ></i>
            <input
                type="text"
                bind:value={inputSearch}
                placeholder="Recherche & filtre..."
                class="w-full bg-[#181818] border border-[#333] text-white py-2.5 pr-3 pl-9 rounded-[6px] text-[0.85rem] outline-none focus:border-accent focus:bg-[#222] transition-all block placeholder:text-[#555]"
            />
        </div>

        <!-- List Content -->
        <div class="flex-1 overflow-y-auto custom-scrollbar">
            {#if !globalState.blocks}
                <div class="flex flex-col items-center justify-center p-5 text-[#888] gap-3" >
                    <i class="fa-solid fa-spinner fa-spin text-2xl"></i>
                    <div class="text-[0.8rem] font-pixel">CHARGEMENT...</div>
                </div>
            {:else if displayedItems.length === 0}
                <div class="p-5 text-center text-[#666] text-[0.85rem] font-pixel" > Aucun dialogue trouvé. </div>
            {:else}
                {#each displayedItems as item}
                    {@const isSelected =
                        globalState.activeTranslationItem === item}
                    {@const rawText =
                        item.bubble.englishContent ||
                        item.bubble.content ||
                        ""}
                    {@const preview = cleanForDisplay(rawText).substring(0, 65)}
                    <!-- svelte-ignore a11y_click_events_have_key_events -->
                    <!-- svelte-ignore a11y_no_static_element_interactions -->
                    <div
                        class="p-[12px_15px] border-b border-[#20212c] cursor-pointer transition-colors {isSelected
                            ? 'bg-[#1e1f2b] border-l-[3px] border-l-accent'
                            : 'hover:bg-[#151620]'}"
                        onclick={() => selectItem(item)}
                        oncontextmenu={(e) => handleContextMenu(e, item)}
                        title="Clic gauche: éditer • Clic droit: valider"
                    >
                        <div class="text-[0.65rem] text-[#777] font-bold tracking-[1px] mb-[4px] uppercase flex items-center justify-between" >
                            <span class="flex items-center gap-1.5">
                                <span>{item.block.room.replace("room_", "").toUpperCase()}</span>
                                {#if item.bubble.validated === true}
                                    <span class="px-1 py-0.2 rounded bg-[#0d1810] border border-[#2d6a4f] text-[#52b788] text-[8px] font-pixel tracking-wider font-bold">VALIDÉ</span>
                                {/if}
                            </span>
                            <span class="text-[#555] font-mono text-[0.6rem] truncate max-w-[130px]" title={item.block.filename}>{item.block.filename}</span>
                        </div>
                        <div class="text-[0.82rem] text-[#ccc] leading-[1.4] font-pixel" >
                            {preview ? preview + (rawText.length > 65 ? "..." : "") : "(Texte vide)"}
                        </div>
                    </div>
                {/each}
            {/if}
        </div>
    </div>

    <!-- Right-click Context Menu -->
    {#if contextMenu}
        <!-- svelte-ignore a11y_click_events_have_key_events -->
        <!-- svelte-ignore a11y_no_static_element_interactions -->
        <div
            class="fixed z-[9999] bg-[#0c0d14] border-2 border-accent p-1 rounded-lg shadow-[0_10px_35px_rgba(0,0,0,0.95)] flex flex-col font-pixel animate-[fadeIn_0.1s_ease-out]"
            style="left: {contextMenu.x}px; top: {contextMenu.y}px;"
            onclick={(e) => e.stopPropagation()}
        >
            <button
                type="button"
                class="flex items-center gap-2.5 px-3 py-2 text-[0.7rem] text-white hover:text-black hover:bg-accent rounded transition-all cursor-pointer text-left border-none bg-transparent group select-none whitespace-nowrap"
                onclick={() => markAsValidated(contextMenu?.item)}
            >
                <span class="text-[#ff1111] group-hover:text-black text-xs drop-shadow-[0_0_4px_#ff0000]">❤</span>
                <span>Marquer comme traduit (Valider)</span>
            </button>
        </div>
    {/if}
</div>
