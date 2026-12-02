<script lang="ts">
    import { base } from "$app/paths";
    import { globalState } from "$lib/state/global.svelte";
    import { slide } from "svelte/transition";

    let searchTimer: ReturnType<typeof setTimeout> | null = null;
    function handleSearchInput(e: Event) {
        const val = (e.currentTarget as HTMLInputElement).value;
        if (searchTimer) clearTimeout(searchTimer);
        searchTimer = setTimeout(() => {
            globalState.searchQuery = val;
        }, 150);
    }

    let isFilesExpanded = $state(false);
    let isZonePopupOpen = $state(false);
    let isFilePopupOpen = $state(false);

    let zoneSearch = $state("");
    let fileSearch = $state("");
    let fileSortOption = $state("default"); // "default", "name_asc", "percent_asc", "percent_desc", "missing_desc"

    function toggleFiles() {
        isFilesExpanded = !isFilesExpanded;
    }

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

    let filteredZones = $derived(
        rawZones.filter((z: string) =>
            z.toLowerCase().includes(zoneSearch.toLowerCase()),
        ),
    );
    let filteredFiles = $derived(
        rawFiles.filter((f: string) =>
            f.toLowerCase().includes(fileSearch.toLowerCase()),
        ),
    );

    let sortedFiles = $derived.by(() => {
        const files = [...(globalState.stats?.files || [])];
        
        // Separate incomplete and 100% completed files
        const incomplete = files.filter((f: any) => f.percent < 100);
        const completed = files.filter((f: any) => f.percent === 100);

        const sortFn = (a: any, b: any) => {
            if (fileSortOption === "name_asc") {
                return a.filename.localeCompare(b.filename);
            }
            if (fileSortOption === "percent_asc") {
                return a.percent - b.percent;
            }
            if (fileSortOption === "percent_desc") {
                return b.percent - a.percent;
            }
            if (fileSortOption === "missing_desc") {
                const missingA = a.lines - a.translatedLines;
                const missingB = b.lines - b.translatedLines;
                return missingB - missingA;
            }
            // default sorted by total blocks on backend (which is 'total')
            return b.total - a.total;
        };

        incomplete.sort(sortFn);
        completed.sort(sortFn);

        // Combine them: incomplete first, completed at the bottom
        return [...incomplete, ...completed];
    });
</script>

<div class="flex flex-col items-center justify-start h-full w-full bg-transparent text-white p-5 animate-[fadeIn_0.5s_ease-out]" >
    <div class="w-full max-w-[900px] flex flex-col gap-[25px]">
        <!-- STATS PANEL -->
        {#if globalState.stats}
            <div class="flex flex-col gap-6 w-full">
                <!-- Unified Top Row: Stats & Restant -->
                <div class="flex flex-col md:flex-row w-full bg-black border-4 border-white p-6 gap-6 justify-between items-center text-center rounded-none pixel-font" >
                    <div class="flex-1 flex flex-col items-center justify-center" >
                        <div class="text-[0.9rem] text-[#aaa] tracking-[2px] mb-3 uppercase flex items-center gap-2 font-pixel" >
                            <i class="fa-solid fa-comment-dots text-white"></i> Dialogues
                        </div>
                        <div class="text-[2.2rem] md:text-[2.5rem] font-bold text-white my-2 font-pixel tracking-wider">
                            {globalState.stats.translatedDialogues}
                            <span class="text-[#555] text-[0.6em] mx-1">/</span>
                            <span class="text-[#ccc] text-[0.8em]" >{globalState.stats.totalDialogues}</span
                            >
                        </div>
                        <div class="text-[0.75rem] text-[#ffff00] tracking-[1px] uppercase mt-2 font-pixel" > Traduites </div>
                    </div>

                    <div class="hidden md:block w-[4px] self-stretch bg-white mx-2" ></div>

                    <div class="flex-1 flex flex-col items-center justify-center" >
                        <div class="text-[0.9rem] text-[#aaa] tracking-[2px] mb-3 uppercase flex items-center gap-2 font-pixel" >
                            <i class="fa-solid fa-align-left text-white"></i> Bulles
                        </div>
                        <div class="text-[2.2rem] md:text-[2.5rem] font-bold text-white my-2 font-pixel tracking-wider">
                            {globalState.stats.translatedLines}
                            <span class="text-[#555] text-[0.6em] mx-1">/</span>
                            <span class="text-[#ccc] text-[0.8em]" >{globalState.stats.totalLines}</span
                            >
                        </div>
                        <div class="text-[0.75rem] text-[#ffff00] tracking-[1px] uppercase mt-2 font-pixel" > Traduites </div>
                    </div>

                    <div class="hidden md:block w-[4px] self-stretch bg-white mx-2" ></div>

                    <!-- svelte-ignore a11y_click_events_have_key_events -->
                    <!-- svelte-ignore a11y_no_static_element_interactions -->
                    <div
                        class="flex-1 flex flex-col items-center justify-center cursor-pointer no-underline group px-4 py-2 hover:bg-[#220000] border-2 border-transparent hover:border-[#ff4d4d] transition-all"
                        onclick={() => {
                            globalState.activeFilter = "untranslated";
                            globalState.heroRoomFilter = "all";
                            globalState.heroFileFilter = "all";
                            globalState.searchQuery = "";
                            const el = document.getElementById("search-filters-anchor");
                            if (el) el.scrollIntoView({ behavior: "smooth" });
                        }}
                        title="Cliquer pour afficher tous les dialogues restants"
                    >
                        <div class="text-[0.9rem] text-[#ff6b6b] tracking-[2px] mb-3 uppercase flex items-center gap-2 font-pixel" >
                            <i class="fa-solid fa-triangle-exclamation text-[#ff4d4d]" ></i> Restant
                        </div>
                        <div class="text-[2.4rem] md:text-[2.7rem] font-bold text-[#ff4d4d] my-2 group-hover:text-white transition-colors font-pixel tracking-wider" >
                            {globalState.stats.untranslatedLines}
                        </div>
                        <div class="text-[0.75rem] text-[#ffa3a3] tracking-[1px] uppercase mt-2 flex items-center justify-center gap-2 font-pixel" >
                            Voir la liste <i class="fa-solid fa-arrow-down" ></i>
                        </div>
                        <a
                            href={`${base}/translate`}
                            onclick={(e) => e.stopPropagation()}
                            class="mt-2 text-[0.7rem] bg-[#ff4d4d] hover:bg-white text-black font-pixel px-2.5 py-1 rounded-none transition-colors no-underline uppercase tracking-wider flex items-center gap-1.5"
                            title="Ouvrir l'outil de traduction complet"
                        >
                            <i class="fa-solid fa-pen-to-square"></i> Outil de Traduction →
                        </a>
                    </div>
                </div>

                <!-- Middle Row: HP Bar (PV) -->
                <div class="flex items-center justify-start bg-black border-4 border-white p-[20px_30px] gap-6 flex-wrap rounded-none pixel-font" >
                    <span class="text-[1.2rem] text-white tracking-wider font-pixel" >LV 1</span
                    >
                    <div class="flex-1 flex items-center gap-[12px]">
                        <span class="text-[1.1rem] font-bold text-white tracking-wider font-pixel mt-0.5">PV</span>
                        <div class="flex-1 h-[28px] bg-[#800000] relative rounded-none border-none" >
                            <div class="h-full bg-[#ffff00]" style="width: {globalState.stats .percentComplete}%" ></div>
                        </div>
                    </div>
                    <span class="text-[1.2rem] text-white tracking-wider font-pixel">
                        {globalState.stats.percentComplete} / 100
                    </span>
                </div>

                <!-- Bottom Row: File Details (Accordion) -->
                <div class="flex flex-col bg-black border-4 border-white rounded-none shadow-none transition-all duration-300 pixel-font" >
                    <!-- svelte-ignore a11y_click_events_have_key_events -->
                    <!-- svelte-ignore a11y_no_static_element_interactions -->
                    <div class="flex justify-between items-center p-[15px_20px] cursor-pointer hover:bg-[#111] transition-colors" onclick={toggleFiles} >
                        <span class="text-[1rem] uppercase tracking-wider flex items-center gap-3" >
                            <i class="fa-solid fa-folder-open text-[#aaa]"></i> Details
                            par fichier
                        </span>
                        <i class="fa-solid {isFilesExpanded ? 'fa-chevron-up' : 'fa-chevron-down'} text-white" ></i>
                    </div>
                    {#if isFilesExpanded}
                        <div class="p-3 border-t-4 border-white bg-[#111] flex items-center justify-between gap-4 text-[0.8rem] select-none">
                            <span class="text-[#888] uppercase tracking-wider font-bold">Trier par:</span>
                            <select bind:value={fileSortOption} class="bg-black border-2 border-white text-white p-1 font-pixel text-[0.75rem] outline-none cursor-pointer focus:border-accent" >
                                <option value="default">Défaut (Taille)</option>
                                <option value="name_asc">Nom (A-Z)</option>
                                <option value="percent_asc">Progression (Croissant)</option>
                                <option value="percent_desc">Progression (Décroissant)</option>
                                <option value="missing_desc">Dialogues manquants</option>
                            </select>
                        </div>
                        <div
                            class="flex flex-col max-h-[300px] overflow-y-auto custom-scrollbar p-0 bg-black border-t-2 border-white"
                            transition:slide={{ duration: 200 }}
                        >
                            {#each sortedFiles as file}
                                <!-- svelte-ignore a11y_click_events_have_key_events -->
                                <!-- svelte-ignore a11y_no_static_element_interactions -->
                                <div
                                    class="flex items-center justify-between p-[12px_20px] hover:bg-[#222] cursor-pointer text-[#ccc] hover:text-white transition-colors border-b-2 border-[#333]"
                                    onclick={() => {
                                        globalState.activeFilter = "all";
                                        globalState.heroRoomFilter = "all";
                                        globalState.heroFileFilter = "all";
                                        globalState.currentFile = file.filename;
                                        globalState.searchQuery = "";
                                    }}
                                    title="Cliquer pour afficher les dialogues de ce fichier"
                                >
                                    <div class="flex-2 text-[0.9rem] overflow-hidden text-ellipsis whitespace-nowrap" >
                                        <i class="fa-solid fa-file-code text-[#666] mr-2" ></i>{file.filename}
                                    </div>
                                    <div class="flex-3 flex items-center gap-4">
                                        <div class="flex-1 h-[14px] bg-[#800000] rounded-none overflow-hidden" >
                                            <div class="h-full {file.percent === 100 ? 'bg-[#4CAF50]' : 'bg-[#ffff00]'}" style="width: {file.percent}%" ></div>
                                        </div>
                                        <div class="w-[50px] text-right text-[0.9rem] {file.percent === 100 ? 'text-[#4CAF50]' : 'text-[#ffff00]'}" >
                                            {file.percent}%
                                        </div>
                                        <a
                                            href={`${base}/translate?file=${file.filename}`}
                                            onclick={(e) => e.stopPropagation()}
                                            class="text-[#888] hover:text-accent p-1 transition-colors no-underline"
                                            title="Ouvrir dans l'outil de traduction"
                                        >
                                            <i class="fa-solid fa-pen-to-square"></i>
                                        </a>
                                    </div>
                                </div>
                            {/each}
                        </div>
                    {/if}
                </div>
            </div>
        {/if}

        <!-- SEARCH BAR AND FILTERS -->
        <div class="flex flex-col items-center gap-6 mt-4 mb-[30px] pixel-font w-full" >
            <div class="w-full max-w-[500px] relative border-4 border-white bg-black" >
                <span class="absolute left-5 top-1/2 -translate-y-1/2 text-white pointer-events-none text-[20px]" >
                    <i class="fa-solid fa-magnifying-glass"></i>
                </span>
                <input
                    type="text"
                    class="w-full bg-transparent border-none text-white py-4 pr-5 pl-14 text-[1.1rem] outline-none placeholder-[#888]"
                    placeholder="* Rechercher un dialogue..."
                    value={globalState.searchQuery}
                    oninput={handleSearchInput}
                />
            </div>

            <div class="flex flex-wrap justify-center gap-3 max-w-[800px]">
                <button
                    class="px-[16px] py-[10px] text-[1rem] cursor-pointer transition-colors duration-200 border-3 flex items-center gap-2 select-none {globalState.activeFilter ===
                    'all'
                        ? 'bg-white text-black border-white'
                        : 'bg-black text-white border-white hover:bg-[#222]'}"
                    onclick={() => (globalState.activeFilter = "all")}
                >
                    <i class="fa-solid fa-border-all"></i> Tout
                </button>
                <button
                    class="px-[16px] py-[10px] text-[1rem] cursor-pointer transition-colors duration-200 border-[3px] flex items-center gap-2 select-none {globalState.activeFilter ===
                    'french'
                        ? 'bg-white text-black border-white'
                        : 'bg-black text-white border-white hover:bg-[#222]'}"
                    onclick={() => (globalState.activeFilter = "french")}
                >
                    <i class="fa-solid fa-circle-check"></i> Traduit
                </button>
                <button
                    class="px-[16px] py-[10px] text-[1rem] cursor-pointer transition-colors duration-200 border-[3px] flex items-center gap-2 select-none {globalState.activeFilter ===
                    'untranslated'
                        ? 'bg-[#ff4d4d] text-white border-[#ff4d4d]'
                        : 'bg-black text-[#ff6b6b] border-[#ff4d4d] hover:bg-[#220000]'}"
                    onclick={() => (globalState.activeFilter = "untranslated")}
                >
                    <i class="fa-solid fa-triangle-exclamation"></i> À Traduire ({globalState.stats?.untranslatedLines || 0})
                </button>
                <button
                    class="px-[16px] py-[10px] text-[1rem] cursor-pointer transition-colors duration-200 border-[3px] flex items-center gap-2 select-none {globalState.activeFilter ===
                    'overflow'
                        ? 'bg-white text-black border-white'
                        : 'bg-black text-white border-white hover:bg-[#222]'}"
                    onclick={() => (globalState.activeFilter = "overflow")}
                >
                    <i class="fa-solid fa-triangle-exclamation {globalState.activeFilter === 'overflow' ? 'text-black' : 'text-[#ff4d4d]'}" ></i> Débordement
                </button>
                <button
                    class="px-[16px] py-[10px] text-[1rem] cursor-pointer transition-colors duration-200 border-[3px] flex items-center gap-2 select-none {globalState.heroRoomFilter !==
                    'all'
                        ? 'bg-white text-black border-white'
                        : 'bg-black text-white border-white hover:bg-[#222]'}"
                    onclick={() => (isZonePopupOpen = true)}
                >
                    <i class="fa-solid fa-location-dot"></i>
                    {globalState.heroRoomFilter !== "all"
                        ? globalState.heroRoomFilter
                              .replace("room_", "")
                              .toUpperCase()
                        : "Zone"}
                </button>
                <button
                    class="px-[16px] py-[10px] text-[1rem] cursor-pointer transition-colors duration-200 border-[3px] flex items-center gap-2 select-none {globalState.heroFileFilter !==
                    'all'
                        ? 'bg-white text-black border-white'
                        : 'bg-black text-white border-white hover:bg-[#222]'}"
                    onclick={() => (isFilePopupOpen = true)}
                >
                    <i class="fa-solid fa-file-lines"></i>
                    {globalState.heroFileFilter !== "all"
                        ? globalState.heroFileFilter.substring(0, 15) + "..."
                        : "Fichier"}
                </button>
            </div>
        </div>
    </div>

    <!-- ZONE POPUP MODAL -->
    {#if isZonePopupOpen}
        <!-- svelte-ignore a11y_click_events_have_key_events -->
        <!-- svelte-ignore a11y_no_static_element_interactions -->
        <div class="fixed inset-0 bg-black/80 z-100 flex items-center justify-center backdrop-blur-sm p-5" onclick={() => (isZonePopupOpen = false)} >
            <div class="bg-[#111] border border-[#333] w-full max-w-[500px] h-[60vh] flex flex-col rounded-[8px] overflow-hidden shadow-2xl" onclick={(e) => e.stopPropagation()} >
                <div class="flex justify-between items-center p-4 border-b border-[#222] bg-[#1a1a1a]" >
                    <div class="flex items-center gap-2 text-white font-pixel text-[0.9rem]" >
                        <i class="fa-solid fa-location-dot text-accent"></i> Sélectionner
                        une zone
                    </div>
                    <button class="text-[#888] hover:text-white bg-transparent border-none cursor-pointer" onclick={() => (isZonePopupOpen = false)} aria-label="Fermer" title="Fermer" >
                        <i class="fa-solid fa-xmark text-lg"></i>
                    </button>
                </div>
                <div class="p-3 border-b border-[#222]">
                    <input type="text" bind:value={zoneSearch} placeholder="Rechercher une zone..." class="w-full bg-[#050505] border border-[#333] text-white p-2 rounded outline-none font-pixel text-[0.8rem] focus:border-accent" />
                </div>
                <div class="flex-1 overflow-y-auto custom-scrollbar p-2 flex flex-col gap-1" >
                    <!-- svelte-ignore a11y_click_events_have_key_events -->
                    <!-- svelte-ignore a11y_no_static_element_interactions -->
                    <div
                        class="p-3 cursor-pointer rounded transition-colors font-pixel text-[0.85rem] {globalState.heroRoomFilter ===
                        'all'
                            ? 'bg-accent/20 text-accent border border-accent/30'
                            : 'text-[#aaa] hover:bg-[#222] hover:text-white'}"
                        onclick={() => {
                            globalState.heroRoomFilter = "all";
                            isZonePopupOpen = false;
                        }}
                    >
                        Toutes les zones
                    </div>
                    {#each filteredZones as zone}
                        <!-- svelte-ignore a11y_click_events_have_key_events -->
                        <!-- svelte-ignore a11y_no_static_element_interactions -->
                        <div
                            class="p-3 cursor-pointer rounded transition-colors font-pixel text-[0.85rem] uppercase {globalState.heroRoomFilter ===
                            zone
                                ? 'bg-accent/20 text-accent border border-accent/30'
                                : 'text-[#aaa] hover:bg-[#222] hover:text-white'}"
                            onclick={() => {
                                globalState.heroRoomFilter = zone;
                                isZonePopupOpen = false;
                            }}
                        >
                            {zone.replace("room_", "")}
                        </div>
                    {/each}
                </div>
            </div>
        </div>
    {/if}

    <!-- FILE POPUP MODAL -->
    {#if isFilePopupOpen}
        <!-- svelte-ignore a11y_click_events_have_key_events -->
        <!-- svelte-ignore a11y_no_static_element_interactions -->
        <div class="fixed inset-0 bg-black/80 z-[100] flex items-center justify-center backdrop-blur-sm p-5" onclick={() => (isFilePopupOpen = false)} >
            <div class="bg-[#111] border border-[#333] w-full max-w-[500px] h-[60vh] flex flex-col rounded-[8px] overflow-hidden shadow-2xl" onclick={(e) => e.stopPropagation()} >
                <div class="flex justify-between items-center p-4 border-b border-[#222] bg-[#1a1a1a]" >
                    <div class="flex items-center gap-2 text-white font-pixel text-[0.9rem]" >
                        <i class="fa-solid fa-file-lines text-[#4CAF50]"></i> Sélectionner
                        un fichier
                    </div>
                    <button class="text-[#888] hover:text-white bg-transparent border-none cursor-pointer" onclick={() => (isFilePopupOpen = false)} aria-label="Fermer" title="Fermer" >
                        <i class="fa-solid fa-xmark text-lg"></i>
                    </button>
                </div>
                <div class="p-3 border-b border-[#222]">
                    <input type="text" bind:value={fileSearch} placeholder="Rechercher un fichier..." class="w-full bg-[#050505] border border-[#333] text-white p-2 rounded outline-none font-pixel text-[0.8rem] focus:border-[#4CAF50]" />
                </div>
                <div class="flex-1 overflow-y-auto custom-scrollbar p-2 flex flex-col gap-1" >
                    <!-- svelte-ignore a11y_click_events_have_key_events -->
                    <!-- svelte-ignore a11y_no_static_element_interactions -->
                    <div
                        class="p-3 cursor-pointer rounded transition-colors font-pixel text-[0.85rem] {globalState.heroFileFilter ===
                        'all'
                            ? 'bg-[#4CAF50]/20 text-[#4CAF50] border border-[#4CAF50]/30'
                            : 'text-[#aaa] hover:bg-[#222] hover:text-white'}"
                        onclick={() => {
                            globalState.heroFileFilter = "all";
                            isFilePopupOpen = false;
                        }}
                    >
                        Tous les fichiers
                    </div>
                    {#each filteredFiles as file}
                        <!-- svelte-ignore a11y_click_events_have_key_events -->
                        <!-- svelte-ignore a11y_no_static_element_interactions -->
                        <div
                            class="p-3 cursor-pointer rounded transition-colors font-pixel text-[0.85rem] {globalState.heroFileFilter ===
                            file
                                ? 'bg-[#4CAF50]/20 text-[#4CAF50] border border-[#4CAF50]/30'
                                : 'text-[#aaa] hover:bg-[#222] hover:text-white'}"
                            onclick={() => {
                                globalState.heroFileFilter = file;
                                isFilePopupOpen = false;
                            }}
                        >
                            {file}
                        </div>
                    {/each}
                </div>
            </div>
        </div>
    {/if}
</div>

<style>
    .font-pixel {
        font-family: inherit;
    }
</style>
