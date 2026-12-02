<script lang="ts">
    import { base } from "$app/paths";
    import { globalState } from "$lib/state/global.svelte";
    import UtBox from "$lib/components/UtBox.svelte";
    import { cleanGML } from "$lib/utils";

    let { onselect }: { onselect: (block: any, bubbleIndex: number) => void } = $props();

    let filteredBlocks = $derived.by(() => {
        if (!globalState.blocks || globalState.blocks.length === 0) return [];

        let query = globalState.searchQuery.toLowerCase();
        let filter = globalState.activeFilter; // "all", "french", "overflow", "untranslated"

        let results: {
            block: any;
            bubbleIndex: number;
            originalContent: string;
            matchText: string;
        }[] = [];

        for (const b of globalState.blocks) {
            if (
                globalState.heroRoomFilter !== "all" &&
                b.room !== globalState.heroRoomFilter
            )
                continue;
            if (
                globalState.heroFileFilter !== "all" &&
                b.filename !== globalState.heroFileFilter
            )
                continue;

            for (let i = 0; i < b.bubbles.length; i++) {
                const bub = b.bubbles[i];
                let textToSearch =
                    (bub.content || "") + " " + (bub.englishContent || "");
                textToSearch = textToSearch.toLowerCase();

                let matchesQuery = query === "" || textToSearch.includes(query);
                if (!matchesQuery) continue;

                // Apply Filters
                let keep = true;
                if (filter === "french") {
                    // Translated means it has french content that isn't exactly like english
                    let hasFr = bub.content && bub.content.trim().length > 0;
                    let isSameAsEn =
                        bub.content?.trim() === bub.englishContent?.trim();
                    let isManuallyValidated = bub.validated === true;
                    if (
                        !isManuallyValidated && (
                        !hasFr ||
                        (isSameAsEn && bub.englishContent?.trim().length > 3)
                        )
                    )
                        keep = false;
                } else if (filter === "overflow") {
                    let splits = bub.content
                        ? bub.content.split("&").length
                        : 0;
                    if (splits <= 4 && !bub.hasOverflow) keep = false;
                } else if (filter === "untranslated") {
                    if (bub.validated === true) {
                        keep = false;
                    } else if (bub.englishContent) {
                        const frClean = cleanGML(bub.content || "");
                        const enClean = cleanGML(bub.englishContent || "");
                        const hasLetters = /[a-zA-Z\u00C0-\u024F]/.test(enClean);
                        if (!hasLetters) {
                            keep = false;
                        } else if (!frClean || frClean.toLowerCase() === enClean.toLowerCase()) {
                            keep = true;
                        } else {
                            keep = false;
                        }
                    } else {
                        keep = false;
                    }
                }

                if (keep) {
                    results.push({
                        block: b,
                        bubbleIndex: i,
                        originalContent: bub.content || "",
                        matchText: textToSearch,
                    });
                }
            }
        }

        // Limit results to 200 for performance while allowing long browsing sessions
        return results.slice(0, 200);
    });
    let pageSize = 24;
    let currentPage = $state(1);
    let totalPages = $derived(Math.max(1, Math.ceil(filteredBlocks.length / pageSize)));
    let paginatedBlocks = $derived(filteredBlocks.slice((currentPage - 1) * pageSize, currentPage * pageSize));

    $effect(() => {
        let _ = globalState.searchQuery + globalState.activeFilter + globalState.heroRoomFilter + globalState.heroFileFilter;
        currentPage = 1;
    });
</script>

{#if globalState.blocks && globalState.blocks.length > 0}
    <!-- Container -->
    <div class="grid grid-cols-[repeat(auto-fill,minmax(350px,1fr))] gap-5 w-full max-w-[1200px] mt-10 px-5 mb-6" >
        {#if filteredBlocks.length === 0}
            <div class="col-span-full text-center text-[#666] mt-5 font-pixel"> Aucun résultat pour cette recherche. </div>
        {/if}

        {#each paginatedBlocks as item (item.block.id + "-" + item.bubbleIndex)}
            {@const b = item.block}
            {@const bub = b.bubbles[item.bubbleIndex]}
            {@const isOverflow = (bub.content?.split("&").length || 0) > 4}
            {@const rawText = bub.content || ""}
            {@const cleanText = rawText
                .replace(/"\s*\+\s*string\([^)]+\)\s*\+\s*"/g, "[V]")
                .replace(/"\s*\+\s*[a-zA-Z0-9_.\[\]()]+\s*\+\s*"/g, "[V]")
                .replace(/&/g, "\n")
                .replace(/\\\[[A-Za-z0-9_]+\]/g, "")
                .replace(/\\[A-Za-z]\w?/g, "")
                .replace(/\\[0-9]\*?/g, "")
                .replace(/\\z\d?/g, "")
                .replace(/\\TS?/g, "")
                .replace(/\\S\d?/g, "")
                .replace(/\\W/g, "")
                .replace(/\^\d+/g, "")
                .replace(/\\\^[0-9]?/g, "")
                .replace(/\\R\d*/g, "")
                .replace(/\\M[0-9]?/g, "")
                .replace(/\\C\d/g, "")
                .replace(/\\\*/g, "*")
                .replace(/\/%%+/g, "")
                .replace(/\/\^+/g, "")
                .replace(/%%+$/, "")
                .replace(/\//g, "")
                .trim()}
            {@const isYellow = bub.typer === "5" || bub.typer === 5 || rawText.includes("\\Y")}
            {@const isRed = rawText.includes("\\R")}

            <!-- svelte-ignore a11y_click_events_have_key_events -->
            <!-- svelte-ignore a11y_no_static_element_interactions -->
            <div
                class="bg-black border-2 border-white hover:border-accent hover:shadow-[0_0_16px_rgba(255,204,0,0.25)] transition-all duration-150 p-3.5 flex flex-col justify-between min-h-[110px] cursor-pointer group relative overflow-hidden"
                onclick={() => onselect(b, item.bubbleIndex)}
                oncontextmenu={(e) => {
                    e.preventDefault();
                    onselect(b, item.bubbleIndex);
                    globalState.contextMenu = {
                        x: e.pageX,
                        y: e.pageY,
                        bubbleId: `${b.id}-bub-${item.bubbleIndex}`,
                        block: b,
                        bubbleIndex: item.bubbleIndex,
                        isOpen: true,
                    };
                }}
            >
                <div class="flex items-start gap-3 w-full">
                    {#if bub.sprite}
                        <div
                            class="w-[48px] h-[48px] shrink-0 bg-black border border-[#333]"
                            style="background-image: url('{base}/sprites/{bub.sprite}'); background-size: 200% 100%; background-position: 0 0; background-repeat: no-repeat; image-rendering: pixelated;"
                        ></div>
                    {/if}

                    <div
                        class="flex-1 font-pixel text-[15px] leading-[22px] tracking-[0.5px] select-none break-words whitespace-pre-wrap {isYellow ? 'text-[#ffff00]' : isRed ? 'text-[#ff3333]' : 'text-white'}"
                        style="font-family: 'Determination', monospace !important;"
                    >
                        {cleanText ? (cleanText.startsWith("*") ? cleanText : `* ${cleanText}`) : "(Texte vide)"}
                    </div>
                </div>

                <!-- Subtle footer: room and status pills -->
                <div class="flex items-center justify-between mt-2 pt-1 border-t border-[#1a1a1a] text-[10px] font-pixel text-[#666]">
                    <span class="truncate max-w-[180px] uppercase tracking-wider text-[#555] group-hover:text-[#aaa] transition-colors">
                        {b.room.replace("room_", "")}
                    </span>
                    <div class="flex items-center gap-2">
                        {#if bub.validated === true}
                            <span class="text-[#52b788] text-[9px] font-bold tracking-wider flex items-center gap-1">
                                <i class="fa-solid fa-check text-[8px]"></i> VALIDÉ
                            </span>
                        {/if}
                        {#if isOverflow}
                            <i class="fa-solid fa-triangle-exclamation text-[#ff4d4d] text-[11px]" title="Débordement"></i>
                        {/if}
                    </div>
                </div>
            </div>
        {/each}
    </div>

    <!-- Pagination Controls -->
    {#if totalPages > 1}
        <div class="flex items-center justify-center gap-4 w-full max-w-[1200px] mb-12 pb-10 font-pixel text-xs">
            <button
                class="px-3.5 py-2 bg-[#121216] border border-[#2a2b36] hover:border-accent hover:text-accent disabled:opacity-30 disabled:pointer-events-none rounded transition-colors text-white"
                disabled={currentPage <= 1}
                onclick={() => {
                    currentPage--;
                    window.scrollTo({ top: 300, behavior: 'smooth' });
                }}
            >
                <i class="fa-solid fa-chevron-left mr-1"></i> Précédent
            </button>
            <span class="text-[#888] font-pixel tracking-wider">
                Page <strong class="text-white">{currentPage}</strong> / {totalPages} <span class="text-[#555]">({filteredBlocks.length} cartes)</span>
            </span>
            <button
                class="px-3.5 py-2 bg-[#121216] border border-[#2a2b36] hover:border-accent hover:text-accent disabled:opacity-30 disabled:pointer-events-none rounded transition-colors text-white"
                disabled={currentPage >= totalPages}
                onclick={() => {
                    currentPage++;
                    window.scrollTo({ top: 300, behavior: 'smooth' });
                }}
            >
                Suivant <i class="fa-solid fa-chevron-right ml-1"></i>
            </button>
        </div>
    {/if}
{/if}
