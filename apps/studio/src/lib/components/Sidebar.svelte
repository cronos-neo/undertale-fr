<script lang="ts">
    import { onMount } from "svelte";
    import { base } from "$app/paths";
    import { globalState } from "$lib/state/global.svelte";
    import { api } from "$lib/services/api";

    let isCollapsed = $state(false);
    let isAdmin = $derived(globalState.user?.role === "admin");
    let showSettings = $state(false);

    function toggleSidebar() {
        isCollapsed = !isCollapsed;
    }

    function toggleZone(zone: string) {
        if (!globalState.collapsedZones) globalState.collapsedZones = {};
        globalState.collapsedZones[zone] = !globalState.collapsedZones[zone];
    }

    function toggleFile(filename: string) {
        if (!globalState.collapsedFiles) globalState.collapsedFiles = {};
        globalState.collapsedFiles[filename] =
            !globalState.collapsedFiles[filename];
    }

    onMount(async () => {
        try {
            const data = await api.getFiles();
            if (data && data.files) {
                globalState.stats = data;
                globalState.files = data.files;
            }
        } catch (e) {
            console.error("Failed to fetch files", e);
        }
    });

    function selectFile(filename: string) {
        globalState.currentFile = filename;
    }

    let zoneFilter = $state("");

    let filesByZone = $derived.by(() => {
        const q = globalState.searchQuery.toLowerCase();
        return (globalState.files || []).reduce((acc: any, f: any) => {
            const room = f.room || "Inconnu";
            if (zoneFilter && room !== zoneFilter) return acc;
            if (
                q &&
                !f.filename.toLowerCase().includes(q) &&
                !room.toLowerCase().includes(q)
            )
                return acc;
            if (!acc[room]) acc[room] = [];
            acc[room].push(f);
            return acc;
        }, {});
    });
</script>

<div
    class="flex flex-col bg-[#0d0d0d] border-r border-[#1a1a1a] z-10 transition-[width] duration-300 relative h-full shrink-0 overflow-x-hidden"
    class:w-[320px]={!isCollapsed}
    class:w-[60px]={isCollapsed}
>
    <div class="p-4 border-b border-[#1a1a1a] bg-[#0a0a0a]">
        <div
            class="font-semibold text-accent mb-[14px] text-base flex items-center gap-[10px]"
            class:flex-col={isCollapsed}
            class:justify-center={isCollapsed}
            class:!gap-[25px]={isCollapsed}
            class:!py-[15px]={isCollapsed}
            class:!px-0={isCollapsed}
            class:!m-0={isCollapsed}
        >
            <button
                aria-label="Toggle Sidebar"
                class="cursor-pointer text-[#666] transition-colors duration-200 p-[5px] rounded hover:text-white hover:bg-[#333] border-none bg-transparent"
                class:!m-0={isCollapsed}
                class:flex={isCollapsed}
                class:justify-center={isCollapsed}
                class:items-center={isCollapsed}
                class:w-[40px]={isCollapsed}
                class:h-[40px]={isCollapsed}
                class:!text-[22px]={isCollapsed}
                onclick={toggleSidebar}
            >
                <i class="fa-solid fa-bars"></i>
            </button>

            {#if !isCollapsed}
                <button
                    onclick={() => {
                        globalState.searchQuery = "";
                        globalState.activeFilter = "all";
                        globalState.heroRoomFilter = "all";
                        globalState.heroFileFilter = "all";
                        globalState.currentFile = "";
                        window.history.replaceState({}, "", "/");
                    }}
                    class="flex-1 text-[0.9rem] text-accent text-left bg-transparent border-none cursor-pointer p-0 font-pixel hover:text-white transition-colors"
                >
                    Studio UTy
                </button>
            {/if}

            <div
                class="flex items-center"
                class:gap-1={!isCollapsed}
                class:flex-col={isCollapsed}
                class:gap-[10px]={isCollapsed}
                class:mt-[15px]={isCollapsed}
            >
                <a
                    href={`${base}/reports`}
                    class="flex items-center justify-center w-[30px] h-[30px] rounded-[6px] text-[#555] no-underline cursor-pointer transition-colors duration-200 bg-transparent border-none text-[18px] hover:text-accent"
                    title="Signalements"
                    style="color:#ff4d4d;"
                    class:w-[40px]={isCollapsed}
                    class:h-[40px]={isCollapsed}
                    class:!m-0={isCollapsed}
                    class:text-[20px]={isCollapsed}
                    ><i class="fa-solid fa-bug"></i></a
                >
                <a
                    href={`${base}/history`}
                    class="flex items-center justify-center w-[30px] h-[30px] rounded-[6px] text-[#555] no-underline cursor-pointer transition-colors duration-200 bg-transparent border-none text-[18px] hover:text-accent"
                    title="Historique"
                    class:w-[40px]={isCollapsed}
                    class:h-[40px]={isCollapsed}
                    class:!m-0={isCollapsed}
                    class:text-[20px]={isCollapsed}
                    ><i class="fa-solid fa-clock-rotate-left"></i></a
                >
                <a
                    href={`${base}/resources`}
                    class="flex items-center justify-center w-[30px] h-[30px] rounded-[6px] text-[#555] no-underline cursor-pointer transition-colors duration-200 bg-transparent border-none text-[18px] hover:text-accent"
                    title="Ressources & Guides"
                    class:w-[40px]={isCollapsed}
                    class:h-[40px]={isCollapsed}
                    class:!m-0={isCollapsed}
                    class:text-[20px]={isCollapsed}
                    ><i class="fa-solid fa-book"></i></a
                >
                <a
                    href={`${base}/api/files/download-all`}
                    download
                    class="flex items-center justify-center w-[30px] h-[30px] rounded-[6px] text-[#555] no-underline cursor-pointer transition-colors duration-200 bg-transparent border-none text-[18px] hover:text-[#4CAF50]"
                    title="Tout Télécharger (.zip)"
                    class:w-[40px]={isCollapsed}
                    class:h-[40px]={isCollapsed}
                    class:!m-0={isCollapsed}
                    class:text-[20px]={isCollapsed}
                    ><i class="fa-solid fa-download"></i></a
                >
                <a
                    href="https://undertale-fr.cronos.build/"
                    class="flex items-center justify-center w-[30px] h-[30px] rounded-[6px] text-[#555] no-underline cursor-pointer transition-colors duration-200 bg-transparent border-none text-[18px] hover:text-accent"
                    target="_blank"
                    rel="noopener noreferrer"
                    aria-label="Site Web"
                    title="Site Web Undertale FR"
                    class:w-[40px]={isCollapsed}
                    class:h-[40px]={isCollapsed}
                    class:!m-0={isCollapsed}
                    class:text-[20px]={isCollapsed}
                    ><i class="fa-solid fa-globe"></i></a
                >
                <!-- svelte-ignore a11y_consider_explicit_label -->
                <button
                    class="flex items-center justify-center w-[30px] h-[30px] rounded-[6px] text-[#555] cursor-pointer transition-colors duration-200 bg-transparent border-none text-[18px] hover:text-accent"
                    title="Paramètres d'affichage"
                    class:w-[40px]={isCollapsed}
                    class:h-[40px]={isCollapsed}
                    class:!m-0={isCollapsed}
                    class:text-[20px]={isCollapsed}
                    class:!text-white={showSettings}
                    onclick={() => (showSettings = !showSettings)}
                    ><i class="fa-solid fa-gear"></i></button
                >
            </div>
        </div>

        {#if !isCollapsed}
            {#if showSettings}
                <div class="bg-[#111] border border-[#222] p-3 rounded-[6px] mb-3 flex flex-col gap-2 font-pixel text-[0.65rem] text-[#aaa]" >
                    <div class="text-accent font-bold uppercase tracking-[1px] mb-1 flex items-center gap-2" >
                        <i class="fa-solid fa-sliders text-accent"></i> Affichage Sidebar
                    </div>
                    <select bind:value={globalState.sidebarDisplayMode} class="bg-[#050505] border border-[#333] text-[#aaa] p-2 rounded outline-none font-pixel text-[0.65rem] w-full focus:border-accent cursor-pointer" >
                        <option value="all">Zones + Fichiers + Textes</option>
                        <option value="files_only">Zones & Fichiers</option>
                        <option value="zones_only">Zones uniquement</option>
                    </select>

                    <div class="text-accent font-bold uppercase tracking-[1px] mt-2 mb-1 flex items-center gap-2" >
                        <i class="fa-solid fa-desktop text-accent"></i> Mode Éditeur
                    </div>
                    <select bind:value={globalState.editorDisplayMode} class="bg-[#050505] border border-[#333] text-[#aaa] p-2 rounded outline-none font-pixel text-[0.65rem] w-full focus:border-accent cursor-pointer" >
                        <option value="all">Fichier entier</option>
                        <option value="single">Un bloc à la fois</option>
                    </select>
                </div>
            {/if}

            <select
                bind:value={zoneFilter}
                class="bg-[#111] border border-[#222] text-[#888] py-[10px] pr-[10px] pl-[10px] w-full rounded-[6px] font-inherit text-[0.85rem] mb-[12px] cursor-pointer focus:outline-none focus:border-[#333]"
            >
                <option value="">Toutes les Zones</option>
                {#each [...new Set((globalState.files || []).map((f) => f.room))]
                    .filter(Boolean)
                    .sort() as zone}
                    <option value={zone}>{zone.toUpperCase()}</option>
                {/each}
            </select>

            <div class="relative">
                <span class="absolute left-[10px] top-1/2 -translate-y-1/2 text-[16px] text-[#444]" ><i class="fa-solid fa-magnifying-glass"></i></span
                >
                <input
                    type="text"
                    placeholder="Rechercher..."
                    bind:value={globalState.searchQuery}
                    class="bg-[#111] border border-[#222] text-[#888] py-[10px] pr-[10px] pl-[34px] w-full rounded-[6px] font-inherit text-[0.85rem] focus:outline-none focus:border-[#333] focus:text-[#ccc]"
                />
            </div>
        {/if}
    </div>

    {#if !isCollapsed}
        <!-- Zones Navigation Section -->
        <div class="flex-1 overflow-y-auto overflow-x-hidden custom-scrollbar">
            <!-- Header toggle -->
            <div class="flex items-center justify-between p-2.5 bg-[#111] border-b border-[#141414]" >
                <div class="flex items-center gap-2">
                    <span class="text-[16px] text-accent" ><i class="fa-solid fa-map-location-dot"></i></span
                    >
                    <span class="text-[0.75rem] font-bold text-[#888] tracking-[1px]" > ZONES & FICHIERS </span>
                </div>
            </div>

            <div class="flex flex-col">
                {#each Object.keys(filesByZone).sort() as zone}
                    {@const files = (filesByZone[zone] as any[]).sort((a, b) =>
                        a.filename.localeCompare(b.filename),
                    )}

                    <!-- Zone Header -->
                    <!-- svelte-ignore a11y_click_events_have_key_events -->
                    <!-- svelte-ignore a11y_no_static_element_interactions -->
                    <div
                        class="px-3 py-2.5 cursor-pointer border-b border-[#141414] text-[0.85rem] font-pixel bg-[#0a0a0a] text-white hover:bg-[#1a1a1a] transition-colors flex items-center justify-between select-none"
                        onclick={() => toggleZone(zone)}
                    >
                        <div class="flex items-center gap-2">
                            <i class="fa-solid {globalState.collapsedZones[zone] ? 'fa-chevron-right' : 'fa-chevron-down'} text-[#666] w-4 text-center"></i>
                            <i class="fa-solid fa-folder-open text-[#666]"></i>
                            <span>{zone.toUpperCase()}</span>
                        </div>
                        <span class="text-[0.6rem] text-[#555] bg-black px-2 py-0.5 rounded-[4px] border border-[#222]" >{files.length}</span
                        >
                    </div>

                    <!-- Files within Zone -->
                    {#if !globalState.collapsedZones[zone] && globalState.sidebarDisplayMode !== "zones_only"}
                        <div class="flex flex-col border-b border-[#111]">
                            {#each files as file}
                                <!-- svelte-ignore a11y_click_events_have_key_events -->
                                <!-- svelte-ignore a11y_no_static_element_interactions -->
                                <div
                                    class="pl-8 pr-3 py-2 cursor-pointer text-[0.8rem] whitespace-nowrap overflow-hidden text-ellipsis text-[#888] transition-all duration-150 relative flex items-center justify-between hover:bg-[#151515] hover:text-[#ccc] select-none"
                                    class:!bg-[#1a1a1a]={globalState.currentFile ===
                                        file.filename}
                                    class:!text-white={globalState.currentFile ===
                                        file.filename}
                                    class:!border-l-2={globalState.currentFile ===
                                        file.filename}
                                    class:!border-l-accent={globalState.currentFile ===
                                        file.filename}
                                    onclick={() => selectFile(file.filename)}
                                >
                                    <div class="flex items-center gap-2 overflow-hidden text-ellipsis min-w-0 flex-1" >
                                        <!-- svelte-ignore a11y_click_events_have_key_events -->
                                        <!-- svelte-ignore a11y_no_static_element_interactions -->
                                        <div
                                            class="p-1 hover:bg-[#333] rounded cursor-pointer text-[#444] hover:text-white shrink-0 w-5 h-5 flex items-center justify-center transition-colors"
                                            onclick={(e) => {
                                                e.stopPropagation();
                                                toggleFile(file.filename);
                                            }}
                                        >
                                            <i class="fa-solid {globalState.collapsedFiles[file.filename] ? 'fa-chevron-right' : 'fa-chevron-down'} text-[10px]"></i>
                                        </div>
                                        <span class="truncate block w-full" >{file.filename}</span
                                        >
                                    </div>
                                    {#if file.percent === 100}
                                        <div class="w-1.5 h-1.5 rounded-full bg-[#4CAF50] shrink-0 shadow-[0_0_5px_#4CAF50] ml-2" ></div>
                                    {:else}
                                        <div class="w-1.5 h-1.5 rounded-full bg-[#f44336] shrink-0 ml-2" ></div>
                                    {/if}
                                </div>

                                <!-- Dialogues Tree View -->
                                {#if !globalState.collapsedFiles[file.filename] && globalState.sidebarDisplayMode === "all"}
                                    {#if globalState.currentFile === file.filename && globalState.currentFileData}
                                        <div class="flex flex-col bg-[#080808] border-l-2 border-[#1a1a1a] ml-4 py-2 text-[0.7rem] text-[#666]" >
                                            {#each globalState.currentFileData as block}
                                                {#each block.bubbles as bubble, idx}
                                                    {@const preview = (
                                                        bubble.englishContent ||
                                                        bubble.content ||
                                                        "Vide"
                                                    )
                                                        .replace(/\\E./g, "")
                                                        .replace(
                                                            /\\[A-Za-z]\w?/g,
                                                            "",
                                                        )
                                                        .replace(
                                                            /\\[0-9]\*?/g,
                                                            "",
                                                        )
                                                        .replace(/&/g, " ")
                                                        .substring(0, 30)}
                                                    <!-- svelte-ignore a11y_click_events_have_key_events -->
                                                    <!-- svelte-ignore a11y_no_static_element_interactions -->
                                                    <div
                                                        class="px-4 py-1.5 hover:bg-[#151515] hover:text-[#aaa] cursor-pointer whitespace-nowrap overflow-hidden text-ellipsis transition-colors"
                                                        onclick={() => {
                                                            const elId = `${block.id}-bub-${idx}`;
                                                            const el =
                                                                document.getElementById(
                                                                    elId,
                                                                );
                                                            if (el)
                                                                el.scrollIntoView(
                                                                    {
                                                                        behavior:
                                                                            "smooth",
                                                                        block: "center",
                                                                    },
                                                                );
                                                            globalState.activeBubbleId =
                                                                elId;
                                                        }}
                                                    >
                                                        <span class="text-[#333] mr-2" >›</span
                                                        >
                                                        {preview}...
                                                    </div>
                                                {/each}
                                            {/each}
                                        </div>
                                    {/if}
                                {/if}
                            {/each}
                        </div>
                    {/if}
                {/each}
            </div>
        </div>

        <!-- Progress Indicator -->
        {#if globalState.stats}
            <div class="p-4 border-t border-[#1a1a1a] bg-[#0d0d0d]">
                <div class="flex justify-between text-[0.7rem] text-[#aaa] font-bold mb-2" >
                    <span>AVANCEMENT GLOBAL</span>
                    <span class="text-accent" >{globalState.stats.percentComplete}%</span
                    >
                </div>
                <div class="w-full bg-[#111] h-[6px] rounded-full overflow-hidden border border-[#222]" >
                    <div class="h-full bg-accent transition-all duration-500" style="width: {globalState.stats.percentComplete}%;" ></div>
                </div>
                <div class="text-[0.65rem] text-[#666] mt-2 flex justify-between" >
                    <span >{globalState.stats.translatedLines} / {globalState
                            .stats.totalLines} bulles</span
                    >
                </div>
            </div>
        {/if}
    {/if}
</div>
