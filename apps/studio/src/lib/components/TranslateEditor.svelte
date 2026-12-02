<script lang="ts">
    import { tick } from "svelte";
    import { base } from "$app/paths";
    import { globalState } from "$lib/state/global.svelte";
    import { api } from "$lib/services/api";
    import { showToast } from "$lib/state/toast.svelte";
    import UtBox from "$lib/components/UtBox.svelte";
    import {
        TAG_DICTIONARY,
        QUICK_TAGS,
        getTagDetails,
        parseUtTokens,
        type TagInfo,
    } from "$lib/utils/utTags";

    let editorContent = $state("");
    let isGuest = $derived(globalState.user?.role !== "admin");
    let isTagGuideOpen = $state(false);
    let activeTooltip = $state<{ tag: TagInfo; x: number; y: number } | null>(null);

    function showTooltip(tagStr: string, event: MouseEvent) {
        const target = event.currentTarget as HTMLElement;
        const rect = target.getBoundingClientRect();
        activeTooltip = {
            tag: getTagDetails(tagStr),
            x: rect.left + rect.width / 2,
            y: rect.top - 8
        };
    }

    function hideTooltip() {
        activeTooltip = null;
    }

    function insertTag(tag: string) {
        const textarea = document.getElementById("trans-text") as HTMLTextAreaElement | null;
        if (!textarea) {
            editorContent += tag;
            return;
        }
        const start = textarea.selectionStart;
        const end = textarea.selectionEnd;
        editorContent = editorContent.substring(0, start) + tag + editorContent.substring(end);
        tick().then(() => {
            textarea.focus();
            textarea.setSelectionRange(start + tag.length, start + tag.length);
        });
    }

    let detectedOriginalTags = $derived.by(() => {
        if (!globalState.activeTranslationItem) return [];
        const en = globalState.activeTranslationItem.bubble.englishContent || "";
        const matches = en.match(/\\[A-Za-z0-9]+|\^[0-9]+|\/%%|\/%|%%|&|\//g) || [];
        return Array.from(new Set(matches));
    });

    let textareaEl = $state<HTMLTextAreaElement | null>(null);
    let backdropEl = $state<HTMLDivElement | null>(null);
    let hasSelection = $state(false);

    function checkSelection() {
        if (!textareaEl) {
            hasSelection = false;
            return;
        }
        hasSelection = textareaEl.selectionStart !== textareaEl.selectionEnd;
    }

    function syncScroll() {
        if (textareaEl && backdropEl) {
            backdropEl.scrollTop = textareaEl.scrollTop;
            backdropEl.scrollLeft = textareaEl.scrollLeft;
        }
    }

    let renderedTokens = $derived(parseUtTokens(editorContent + (editorContent.endsWith('\n') ? ' ' : '')));

    $effect(() => {
        if (globalState.activeTranslationItem) {
            editorContent =
                globalState.activeTranslationItem.bubble.content || "";
        }
    });

    async function save() {
        if (!globalState.activeTranslationItem) return;
        if (isGuest) {
            showToast("Mode Invité : modifications désactivées (lecture seule).", "error");
            return;
        }
        const item = globalState.activeTranslationItem;
        try {
            await api.saveTranslation(
                item.block.filename,
                item.bubble.lineIndex,
                editorContent,
            );

            // Re-update our local state
            item.bubble.content = editorContent;

            // Force Svelte reactivity
            if (globalState.blocks) {
                globalState.blocks = [...globalState.blocks];
            }
            if (globalState.currentFileData) {
                globalState.currentFileData = [...globalState.currentFileData];
            }

            // Refresh global files/stats
            const data = await api.getFiles();
            if (data && data.files) {
                globalState.stats = data;
                globalState.files = data.files;
            }

            // Advance to next item? Handled by user click mostly, but we can clear selection.
            showToast("Sauvegarde réussie !");

            // Find next item conceptually
            // globalState.activeTranslationItem = nextItem;
        } catch (e) {
            console.error(e);
            showToast("Erreur lors de la sauvegarde.", "error");
        }
    }

    function goPrev() {
        if (!globalState.activeTranslationItem) return;
        const { block, bubbleIndex } = globalState.activeTranslationItem;
        if (bubbleIndex > 0) {
            globalState.activeTranslationItem = {
                block,
                bubbleIndex: bubbleIndex - 1,
                bubble: block.bubbles[bubbleIndex - 1],
            };
        }
    }

    function goNext() {
        if (!globalState.activeTranslationItem) return;
        const { block, bubbleIndex } = globalState.activeTranslationItem;
        if (bubbleIndex < block.bubbles.length - 1) {
            globalState.activeTranslationItem = {
                block,
                bubbleIndex: bubbleIndex + 1,
                bubble: block.bubbles[bubbleIndex + 1],
            };
        }
    }

    function handleKeydown(e: KeyboardEvent) {
        if (!globalState.activeTranslationItem) return;

        if (e.ctrlKey && e.key === "s") {
            e.preventDefault();
            save();
        }

        if (e.ctrlKey && e.key === "Enter") {
            e.preventDefault();
            save().then(() => {
                goNext();
            });
        }

        if (
            document.activeElement?.tagName !== "TEXTAREA" &&
            document.activeElement?.tagName !== "INPUT"
        ) {
            if (e.key === "ArrowRight") {
                e.preventDefault();
                goNext();
            }
            if (e.key === "ArrowLeft") {
                e.preventDefault();
                goPrev();
            }
        }
    }

    let stats = $derived.by(() => {
        const s = globalState.stats;
        if (!s) {
            return { total: 0, translated: 0, percent: 0, fileCount: 0, remaining: 0 };
        }
        return {
            total: s.totalLines || 0,
            translated: s.translatedLines || 0,
            remaining: s.untranslatedLines || 0,
            percent: s.percentComplete || 0,
            fileCount: (s.files || []).length,
        };
    });

    let isEnglishBubble = $derived.by(() => {
        if (!globalState.activeTranslationItem) return false;
        const bub = globalState.activeTranslationItem.bubble;
        return !!(bub.bubbleSprite && !(/^[\\/]*[a-zA-Z0-9]*\*/.test((bub.englishContent || "").trim())));
    });

    let isFrenchBubble = $derived.by(() => {
        if (!globalState.activeTranslationItem) return false;
        const bub = globalState.activeTranslationItem.bubble;
        return !!(bub.bubbleSprite && !(/^[\\/]*[a-zA-Z0-9]*\*/.test(editorContent.trim())));
    });
</script>

<svelte:window onkeydown={handleKeydown} />

<div class="flex-1 overflow-y-auto cronos-grid-bg p-0 flex flex-col custom-scrollbar relative" >
    {#if !globalState.activeTranslationItem}
        <!-- DASHBOARD (Empty State) -->
        <div class="flex flex-col items-center justify-center min-h-full w-full p-8 animate-[fadeIn_0.5s_ease-out] relative" >
            <div class="flex flex-col items-center max-w-[840px] w-full z-10">
                <div class="flex items-center gap-4 mb-2">
                    <h1 class="text-accent font-pixel text-4xl sm:text-5xl m-0 tracking-[4px] uppercase font-bold drop-shadow-[0_0_15px_rgba(255,255,0,0.25)]" >
                        STUDIO UTY
                    </h1>
                </div>
                <h2 class="text-[#777] text-[0.75rem] mb-8 uppercase tracking-[4px] font-pixel" >
                    Statistiques Globales
                </h2>

                <div class="cronos-card p-8 sm:p-10 w-full shadow-[0_20px_50px_rgba(0,0,0,0.7)] relative" >
                    <div>
                        <!-- PROGRESS BAR -->
                        <div class="mb-8 w-full">
                            <div class="flex justify-between items-center text-[0.72rem] text-[#888] font-bold font-pixel tracking-wider uppercase mb-3 px-1" >
                                <span class="flex items-center gap-2" ><i class="fa-solid fa-bars-progress text-accent/70" ></i> Progression Globale</span
                                >
                                <span class="text-accent text-[0.88rem] font-pixel bg-[rgba(255,255,0,0.08)] px-3 py-1 rounded border border-accent/30 shadow-[0_0_10px_rgba(255,255,0,0.1)]" >{stats.percent}%</span
                                >
                            </div>
                            <div class="w-full h-[10px] bg-[#0c0d12] rounded-full overflow-hidden mb-3 ring-1 ring-[#222433] shadow-[inset_0_2px_5px_rgba(0,0,0,0.7)]" >
                                <div class="h-full bg-accent rounded-full shadow-[0_0_15px_rgba(255,255,0,0.7)] transition-all duration-1000 ease-out" style="width: {stats.percent}%" ></div>
                            </div>
                            <div class="flex justify-between text-[0.68rem] font-pixel text-[#666]" >
                                <span>TOTAL DES BULLES: {stats.total}</span>
                                <span class="text-[#888]">{stats.translated} Traduites</span>
                            </div>
                        </div>

                        <!-- CARDS -->
                        <div class="grid grid-cols-1 md:grid-cols-3 gap-4">
                            <div class="bg-[#0e0f16] rounded-xl p-5 relative overflow-hidden group hover:-translate-y-1 transition-all border border-[#1f212e] hover:border-accent/60 hover:shadow-[0_8px_25px_rgba(255,255,0,0.08)]" >
                                <div class="absolute -right-3 -top-3 text-[60px] opacity-[0.03] text-white group-hover:scale-110 transition-all duration-500" >
                                    <i class="fa-solid fa-check-circle"></i>
                                </div>
                                <div class="text-[0.62rem] text-[#777] font-bold tracking-[1.5px] font-pixel mb-2 uppercase flex items-center gap-2" >
                                    <div class="w-2 h-2 rounded-full bg-[#4CAF50] shadow-[0_0_6px_#4CAF50]" ></div>
                                    Bulles Traduites
                                </div>
                                <div class="text-[2.2rem] font-pixel text-white leading-none mb-1.5" >
                                    {stats.translated}
                                </div>
                                <div class="text-[0.6rem] text-[#555] font-pixel uppercase tracking-wide" > Dans tout le jeu </div>
                            </div>

                            <div class="bg-[#0e0f16] rounded-xl p-5 relative overflow-hidden group hover:-translate-y-1 transition-all border border-[#1f212e] hover:border-[#666]" >
                                <div class="absolute -right-3 -top-3 text-[60px] opacity-[0.03] text-white group-hover:scale-110 transition-all duration-500" >
                                    <i class="fa-solid fa-file-code"></i>
                                </div>
                                <div class="text-[0.62rem] text-[#777] font-bold tracking-[1.5px] font-pixel mb-2 uppercase flex items-center gap-2" >
                                    <div class="w-2 h-2 rounded-full bg-[#888]" ></div>
                                    Fichiers GML
                                </div>
                                <div class="text-[2.2rem] font-pixel text-white leading-none mb-1.5" >
                                    {stats.fileCount}
                                </div>
                                <div class="text-[0.6rem] text-[#555] font-pixel uppercase tracking-wide" > Total parcouru </div>
                            </div>

                            <div class="bg-[#0e0f16] rounded-xl p-5 relative overflow-hidden group hover:-translate-y-1 transition-all border border-[#1f212e] hover:border-[#ff4d4d] hover:shadow-[0_8px_25px_rgba(255,77,77,0.12)]" >
                                <div class="absolute -right-2 -top-2 text-[60px] opacity-[0.04] text-[#ff4d4d] group-hover:scale-110 transition-all duration-500" >
                                    <i class="fa-solid fa-triangle-exclamation" ></i>
                                </div>
                                <div class="text-[0.62rem] text-[#ff6666] font-bold tracking-[1.5px] font-pixel mb-2 uppercase flex items-center gap-2" >
                                    <div class="w-2 h-2 rounded-full bg-[#ff4d4d] shadow-[0_0_6px_#ff4d4d]" ></div>
                                    Reste à Faire
                                </div>
                                <div class="text-[2.2rem] font-pixel text-[#ff4d4d] leading-none drop-shadow-[0_0_10px_rgba(255,77,77,0.25)] mb-1.5" >
                                    {stats.remaining}
                                </div>
                                <div class="text-[0.6rem] text-[#555] font-pixel uppercase tracking-wide" > Bulles manquantes </div>
                            </div>
                        </div>
                    </div>
                </div>
            </div>
        </div>
    {:else}
        <!-- EDITOR STATE -->
        {@const item = globalState.activeTranslationItem}
        {@const block = item.block}
        {@const hasMultipleBubbles = block.bubbles && block.bubbles.length > 1}

        <div class="flex flex-1 w-full h-full bg-[#08080c] overflow-hidden">
            <!-- CONTEXT SIDEBAR (Left) - Only when conversation has multiple bubbles -->
            {#if hasMultipleBubbles}
                <div class="w-[260px] bg-[#0c0d12] border-r border-[#1a1b23] flex flex-col overflow-y-auto p-3.5 gap-3 shadow-[5px_0_20px_rgba(0,0,0,0.4)] z-10 custom-scrollbar shrink-0" >
                    <div class="text-[0.68rem] uppercase text-[#777] tracking-[1.5px] font-pixel font-bold pb-2 border-b border-[#1f202b] flex items-center justify-between" >
                        <span>CONVERSATION</span>
                        <span class="text-accent font-mono text-[11px]">{block.bubbles.length} bulles</span>
                    </div>

                    <div class="flex flex-col gap-2">
                        {#each block.bubbles as ctxBub, i}
                            {@const isCurrent = i === item.bubbleIndex}
                            {@const hasContent =
                                ctxBub.content && ctxBub.content.trim().length > 0}
                            {@const fr = hasContent
                                ? ctxBub.content.trim().toLowerCase()
                                : ""}
                            {@const en = ctxBub.englishContent
                                ? ctxBub.englishContent.trim().toLowerCase()
                                : ""}
                            {@const isEffectiveTranslation =
                                ctxBub.validated || (hasContent &&
                                (!ctxBub.englishContent ||
                                    fr !== en ||
                                    fr.length <= 1))}
                            {@const isOrphan = !ctxBub.englishContent}
                            {@const dotClass =
                                isEffectiveTranslation || (isOrphan && hasContent)
                                    ? "bg-[#4CAF50] shadow-[0_0_8px_#4CAF50]"
                                    : "bg-[#ff5555] shadow-[0_0_8px_#ff5555]"}

                            <!-- svelte-ignore a11y_click_events_have_key_events -->
                                     <div
                                class="bg-[#12131a] border {isCurrent
                                    ? 'border-accent bg-[rgba(255,255,0,0.04)] shadow-[0_0_10px_rgba(255,255,0,0.08)]'
                                    : 'border-[#1f202b]'} 
                                        p-2.5 rounded-md flex flex-col gap-2 cursor-pointer transition-all hover:bg-[#181a24] hover:translate-x-[2px] opacity-{isCurrent
                                    ? '100'
                                    : '75'} relative overflow-hidden"
                                onclick={() => {
                                    globalState.activeTranslationItem = {
                                        block,
                                        bubbleIndex: i,
                                        bubble: block.bubbles[i],
                                    };
                                }}
                            >
                                {#if isCurrent}
                                    <div class="absolute left-0 top-0 bottom-0 w-[3px] bg-accent" ></div>
                                {/if}

                                <div class="flex items-center justify-between gap-2 w-full">
                                    <span class="text-[10px] text-[#777] font-pixel tracking-wider">#{i + 1}</span>
                                    {#if ctxBub.validated}
                                        <span class="bg-[#0d1b12] border border-[#2d6a4f] text-[#52b788] px-1.5 py-0.5 rounded text-[9px] font-pixel tracking-wider flex items-center gap-1 shadow-sm" title="Validé manuellement" >
                                            <i class="fa-solid fa-check text-[8px]"></i>
                                            VALIDÉ
                                        </span>
                                    {:else if isEffectiveTranslation}
                                        <span class="bg-[#121622] border border-[#2d3a56] text-[#6fa8dc] px-1.5 py-0.5 rounded text-[9px] font-pixel tracking-wider flex items-center gap-1" >
                                            TRADUIT
                                        </span>
                                    {:else}
                                        <span class="bg-[#1f1212] border border-[#562d2d] text-[#e06666] px-1.5 py-0.5 rounded text-[9px] font-pixel tracking-wider flex items-center gap-1" >
                                            À FAIRE
                                        </span>
                                    {/if}
                                </div>

                                <div class="flex gap-2.5 items-center w-full min-w-0">
                                    {#if ctxBub.sprite && ctxBub.sprite !== "null" && ctxBub.sprite !== "undefined"}
                                        <div
                                            class="w-[32px] h-[32px] shrink-0 rounded bg-black border border-[#262835]"
                                            style="background-image: url('{base}/sprites/{ctxBub.sprite}'); background-size: 200%; background-position: 0 0; image-rendering: pixelated;"
                                        ></div>
                                    {/if}

                                    <div class="flex flex-col gap-0.5 justify-center min-w-0 flex-1" >
                                    <div class="text-[13px] leading-[1.3] text-[#eee] font-pixel truncate" >
                                        {ctxBub.content
                                            ? ctxBub.content
                                                  .replace(/\\E./g, "")
                                                  .replace(/\\F./g, "")
                                                  .replace(/\\T./g, "")
                                                  .replace(/\^./g, "")
                                                  .replace(/\/%%/g, "")
                                                  .replace(/\/%/g, "")
                                                  .replace(/\\/g, "")
                                                  .replace(/&/g, " ")
                                                  .replace(/\//g, "")
                                            : "- Vide -"}
                                    </div>
                                    {#if ctxBub.englishContent}
                                        <div class="text-[10px] text-[#666] leading-[1.3] font-pixel truncate" >
                                            {ctxBub.englishContent
                                                .replace(/\\E./g, "")
                                                .replace(/\\F./g, "")
                                                .replace(/\\T./g, "")
                                                .replace(/\^./g, "")
                                                .replace(/\/%%/g, "")
                                                .replace(/\/%/g, "")
                                                .replace(/\\/g, "")
                                                .replace(/&/g, " ")
                                                .replace(/\//g, "")}
                                        </div>
                                    {:else}
                                        <div class="text-[10px] text-[#555] leading-[1.3] font-pixel italic" > (Pas de ref) </div>
                                    {/if}
                                </div>
                            </div>
                        </div>
                    {/each}
                    </div>
                </div>
            {/if}

            <!-- EDITOR AREA (Center / Right) -->
            <div class="flex-1 cronos-grid-bg p-8 flex flex-col items-center overflow-y-auto custom-scrollbar relative" >
                <!-- HEADER INFOS -->
                <div class="w-full max-w-[960px] flex items-center justify-between mb-6 pb-3 border-b border-[#20222c]" >
                    <div class="flex items-center gap-4 text-[0.85rem]">
                        <div class="flex items-center gap-2">
                            <span class="text-[#777] font-bold uppercase tracking-wider text-[0.68rem] font-pixel" >Fichier:</span
                            >
                            <span class="text-accent font-pixel text-[0.82rem] bg-[#12131c] px-3 py-1.5 rounded border border-[#2a2c3a] uppercase tracking-wide" >
                                {block.filename}
                            </span>
                        </div>
                        <span class="text-[#333]">|</span>
                        <div class="text-[#777] font-pixel text-[0.75rem]">
                            Bulle: <span class="text-white font-mono bg-[#12131c] px-2 py-0.5 rounded border border-[#2a2c3a]" >{item.bubbleIndex + 1}/{block.bubbles.length}</span
                            >
                        </div>
                    </div>
                    <!-- svelte-ignore a11y_click_events_have_key_events -->
                    <!-- svelte-ignore a11y_no_static_element_interactions -->
                    <div
                        class="flex items-center gap-1 ml-auto text-[#666] cursor-pointer hover:text-white transition-colors p-2 bg-[#14151e] rounded-md hover:bg-[#252838] border border-[#252838]"
                        onclick={() =>
                            (globalState.activeTranslationItem = null)}
                        title="Fermer l'éditeur (Esc)"
                    >
                        <i class="fa-solid fa-xmark text-lg"></i>
                    </div>
                </div>

                <div class="w-full max-w-[960px] flex flex-col gap-8 pb-[100px]" >
                    <!-- ENGLISH ORIGINAL -->
                    <div class="flex flex-col w-full m-0 p-0 animate-[fadeIn_0.3s_ease-out]" >
                        <div class="text-[0.78rem] uppercase text-[#777] mb-2 flex justify-between font-bold font-pixel tracking-[1px]" >
                            <span>ANGLAIS (VO)</span>
                            {#if !item.bubble.englishContent}
                                <span class="text-[#ff5555] text-[10px]" >MISSING REF</span
                                >
                            {/if}
                        </div>
                        <div class="flex flex-col relative w-fit max-w-full">
                            <div
                                class="bg-black text-white px-3 py-1 text-[14px] w-fit z-10 ml-4 uppercase tracking-[1px] font-pixel"
                                class:border-2={!isEnglishBubble}
                                class:border-white={!isEnglishBubble}
                                class:border-b-0={!isEnglishBubble}
                                class:bg-black={!isEnglishBubble}
                                class:bg-transparent={isEnglishBubble}
                            >
                                {block.monsterName || "MONSTER"}
                            </div>
                            <!-- svelte-ignore node_invalid_placement_ssr -->
                            <!-- svelte-ignore a11y_no_static_element_interactions -->
                            <div
                                class="origin-top-left scale-100 flex cursor-context-menu"
                                class:shadow-[0_10px_30px_rgba(0,0,0,0.5)]={!isEnglishBubble}
                                oncontextmenu={(e) => {
                                    e.preventDefault();
                                    globalState.contextMenu = {
                                        x: e.pageX,
                                        y: e.pageY,
                                        bubbleId: `${block.id}-bub-${item.bubbleIndex}`,
                                        block: block,
                                        bubbleIndex: item.bubbleIndex,
                                        isOpen: true,
                                    };
                                }}
                            >
                                <UtBox
                                    label=""
                                    spriteUrl={item.bubble.sprite &&
                                    item.bubble.sprite !== "null" &&
                                    item.bubble.sprite !== "undefined"
                                        ? `${base}/sprites/${item.bubble.sprite}`
                                        : ""}
                                    text={item.bubble.englishContent !== undefined && item.bubble.englishContent !== null
                                        ? (item.bubble.englishContent || "(Ligne vide en VO)")
                                        : "\\R⚠ REFERENCE ANGLAISE MANQUANTE\nCe fichier n'existe probablement pas dans le dossier VO."}
                                    bubbleSprite={item.bubble.bubbleSprite}
                                />
                            </div>
                        </div>
                    </div>

                    <!-- FRENCH TRANSLATION -->
                    <div class="flex flex-col w-full m-0 p-0 animate-[fadeIn_0.4s_ease-out]" >
                        <div class="text-[0.78rem] uppercase text-accent mb-2 flex justify-between font-bold font-pixel tracking-[1px]" >
                            <span>FRANÇAIS (Traduction VF)</span>
                        </div>
                        <div class="flex flex-col relative w-fit max-w-full mb-3" >
                            <div
                                class="bg-black text-white px-3 py-1 text-[14px] w-fit z-10 ml-4 uppercase tracking-[1px] font-pixel"
                                class:border-2={!isFrenchBubble}
                                class:border-accent={!isFrenchBubble}
                                class:border-b-0={!isFrenchBubble}
                                class:shadow-[0_-2px_10px_rgba(255,255,0,0.1)]={!isFrenchBubble}
                                class:bg-black={!isFrenchBubble}
                                class:bg-transparent={isFrenchBubble}
                            >
                                {block.monsterName || "MONSTER"}
                            </div>
                            <!-- svelte-ignore node_invalid_placement_ssr -->
                            <!-- svelte-ignore a11y_no_static_element_interactions -->
                            <div
                                class="origin-top-left scale-100 flex relative cursor-context-menu"
                                class:ring-2={!isFrenchBubble}
                                class:ring-accent={!isFrenchBubble}
                                class:shadow-[0_5px_20px_rgba(255,255,0,0.12)]={!isFrenchBubble}
                                class:bg-black={!isFrenchBubble}
                                class:bg-transparent={isFrenchBubble}
                                oncontextmenu={(e) => {
                                    e.preventDefault();
                                    globalState.contextMenu = {
                                        x: e.pageX,
                                        y: e.pageY,
                                        bubbleId: `${block.id}-bub-${item.bubbleIndex}`,
                                        block: block,
                                        bubbleIndex: item.bubbleIndex,
                                        isOpen: true,
                                    };
                                }}
                            >
                                {#if !isFrenchBubble}
                                    <div class="absolute inset-0 bg-accent/5 pointer-events-none z-0" ></div>
                                {/if}
                                <UtBox
                                    label=""
                                    spriteUrl={item.bubble.sprite &&
                                    item.bubble.sprite !== "null" &&
                                    item.bubble.sprite !== "undefined"
                                        ? `${base}/sprites/${item.bubble.sprite}`
                                        : ""}
                                    text={editorContent}
                                    isYellow={item.bubble.typer === "5" ||
                                        item.bubble.typer === 5 ||
                                        editorContent.includes("\\Y")}
                                    isRed={editorContent.includes("\\R")}
                                    bubbleSprite={item.bubble.bubbleSprite}
                                />
                            </div>
                        </div>

                        <!-- SOBER HEADER WITH GUIDE BUTTON & CONTEXTUAL TAGS ON SELECTION -->
                        <div class="flex items-center justify-between gap-2 px-3 py-2 bg-[#0d0e14] border border-[#252838] border-b-0 rounded-t-lg mt-3">
                            <div class="flex items-center gap-2">
                                {#if hasSelection}
                                    <div class="flex items-center gap-1 animate-[fadeIn_0.15s_ease-out]">
                                        <span class="text-[10px] text-accent uppercase font-pixel tracking-wider mr-1">Balises :</span>
                                        {#each QUICK_TAGS.slice(0, 9) as qt}
                                            <button
                                                type="button"
                                                class="px-1.5 py-0.5 bg-[#181a24] hover:bg-accent hover:text-black text-[#ccc] border border-[#31354a] rounded text-[11px] font-mono cursor-pointer transition-colors"
                                                onclick={() => insertTag(qt.tag)}
                                                title="Insérer {qt.label}"
                                            >
                                                {qt.tag}
                                            </button>
                                        {/each}
                                    </div>
                                {:else}
                                    <span class="text-[11px] text-[#666] font-pixel">Zone de saisie (VF)</span>
                                {/if}
                            </div>
                            <button
                                type="button"
                                class="px-2.5 py-1 bg-[#14151f] hover:bg-white hover:text-black text-[#aaa] border border-[#333] hover:border-white rounded text-[10px] font-pixel tracking-wider cursor-pointer transition-all flex items-center gap-1.5 shrink-0"
                                onclick={() => (isTagGuideOpen = true)}
                            >
                                <i class="fa-solid fa-circle-info text-accent"></i>
                                <span>GUIDE DES BALISES</span>
                            </button>
                        </div>

                        <!-- TEXTAREA WITH INLINE INTERACTIVE TAG BADGES -->
                        <div class="relative w-full min-h-[160px] bg-[#0c0d14] border-2 border-[#252838] focus-within:border-accent rounded-b-lg overflow-hidden transition-all flex flex-col shadow-[inset_0_2px_15px_rgba(0,0,0,0.8)] mt-0" >
                            <!-- Synchronized Backdrop for Tag Tokens -->
                            <div
                                bind:this={backdropEl}
                                class="absolute inset-0 p-5 font-pixel text-[22px] leading-[34px] tracking-[0.5px] whitespace-pre-wrap break-words overflow-y-auto pointer-events-none custom-scrollbar select-none z-10"
                                style="font-family: 'Determination', monospace !important; tab-size: 4;"
                            >
                                {#each renderedTokens as token}
                                    {#if token.isTag}
                                        <span
                                            class="pointer-events-auto cursor-help underline decoration-2 font-bold inline transition-all"
                                            style="color: {token.color}; background-color: {token.bg}; text-decoration-color: {token.color}; box-shadow: 0 0 0 1px {token.border};"
                                            onmouseenter={(e) => showTooltip(token.tagStr || token.text, e)}
                                            onmouseleave={hideTooltip}
                                            onclick={() => textareaEl?.focus()}
                                        >{token.text}</span>
                                    {:else}
                                        <span class="text-white">{token.text}</span>
                                    {/if}
                                {/each}
                            </div>

                            <!-- Native Accessible Textarea (transparent text, visible caret) -->
                            <textarea
                                id="trans-text"
                                bind:this={textareaEl}
                                class="relative w-full min-h-[160px] bg-transparent text-transparent caret-accent p-5 font-pixel text-[22px] leading-[34px] tracking-[0.5px] resize-none border-none outline-none custom-scrollbar z-20 whitespace-pre-wrap break-words"
                                style="font-family: 'Determination', monospace !important; tab-size: 4; -webkit-text-fill-color: transparent;"
                                spellcheck="false"
                                bind:value={editorContent}
                                onscroll={syncScroll}
                                oninput={syncScroll}
                                onselect={checkSelection}
                                onkeyup={checkSelection}
                                onmouseup={checkSelection}
                                onblur={() => setTimeout(() => { hasSelection = false; }, 200)}
                                placeholder="Écrivez la traduction ici..."
                            ></textarea>
                        </div>
                    </div>
                </div>
            </div>
        </div>

        <!-- FLOATING ACTIONS -->
        <div class="absolute bottom-8 right-10 flex gap-3 bg-[#1e1e1e] p-3 rounded-xl shadow-[0_10px_40px_rgba(0,0,0,0.6)] border border-[#333] z-50" >
            <button
                class="bg-[#333] text-white border-none h-[40px] px-4 rounded-md cursor-pointer flex items-center gap-2 font-bold text-[0.85rem] transition-all hover:bg-[#444] hover:-translate-y-[2px] disabled:opacity-50 disabled:cursor-not-allowed disabled:hover:translate-y-0"
                onclick={goPrev}
                title="Précédent (Flèche Gauche)"
                disabled={item.bubbleIndex === 0}
            >
                <i class="fa-solid fa-arrow-left"></i>
            </button>
            <button
                class="bg-[#333] text-white border-none h-[40px] px-4 rounded-md cursor-pointer flex items-center gap-2 font-bold text-[0.85rem] transition-all hover:bg-[#444] hover:-translate-y-[2px]"
                onclick={() => {
                    editorContent = item.bubble.englishContent || editorContent;
                }}
                title="Copier l'anglais"
            >
                <i class="fa-solid fa-copy"></i>
            </button>
            <button
                class="bg-accent text-black border-none h-[40px] px-6 rounded-md cursor-pointer flex items-center gap-2 font-bold text-[0.85rem] transition-all hover:bg-[#ffee00] hover:-translate-y-[2px] disabled:opacity-40 disabled:cursor-not-allowed disabled:hover:translate-y-0"
                onclick={save}
                title={isGuest ? "Mode invité (lecture seule)" : "Sauvegarder (Ctrl+S)"}
                disabled={isGuest}
            >
                <i class="fa-solid fa-save"></i>
                <span>{isGuest ? "Lecture Seule" : "Sauvegarder"}</span>
            </button>
            <button
                class="bg-[#333] text-white border-none h-[40px] px-4 rounded-md cursor-pointer flex items-center gap-2 font-bold text-[0.85rem] transition-all hover:bg-[#444] hover:-translate-y-[2px] disabled:opacity-50 disabled:cursor-not-allowed disabled:hover:translate-y-0"
                onclick={goNext}
                title="Suivant (Ctrl+Entrée)"
                disabled={item.bubbleIndex === block.bubbles.length - 1}
            >
                <i class="fa-solid fa-arrow-right"></i>
            </button>
        </div>
    {/if}

    <!-- CUSTOM UNDERTALE HOVER TOOLTIP -->
    {#if activeTooltip}
        <div
            class="fixed z-[9999] pointer-events-none -translate-x-1/2 -translate-y-full mb-3 bg-[#0d0d12] border-2 border-accent text-white px-3.5 py-2.5 rounded shadow-[0_8px_30px_rgba(0,0,0,0.9)] max-w-[290px] flex flex-col gap-1 text-left animate-[fadeIn_0.15s_ease-out]"
            style="left: {activeTooltip.x}px; top: {activeTooltip.y}px;"
        >
            <div class="flex items-center justify-between gap-2 border-b border-[#2a2a35] pb-1">
                <span class="font-mono text-accent font-bold text-[13px]">{activeTooltip.tag.tag}</span>
                <span class="text-[9px] uppercase font-pixel tracking-wider px-1.5 py-0.5 rounded bg-[#1e1e28] text-[#aaa]">
                    {activeTooltip.tag.category}
                </span>
            </div>
            <div class="font-pixel text-[12px] text-[#fff] font-bold mt-0.5">
                {activeTooltip.tag.label}
            </div>
            <div class="text-[11px] text-[#bbb] leading-tight">
                {activeTooltip.tag.desc}
            </div>
            {#if activeTooltip.tag.example}
                <div class="mt-1 pt-1 border-t border-[#1a1a24] text-[10px] text-[#888] font-mono flex items-center gap-1 overflow-hidden text-ellipsis whitespace-nowrap">
                    <span class="text-accent/80 font-bold">Ex:</span> {activeTooltip.tag.example}
                </div>
            {/if}
            <!-- Downward arrow pointing to badge -->
            <div class="absolute left-1/2 -bottom-[6px] -translate-x-1/2 w-0 h-0 border-l-[6px] border-l-transparent border-r-[6px] border-r-transparent border-t-[6px] border-t-accent"></div>
        </div>
    {/if}

    <!-- GUIDE DES BALISES MODAL (SOBRE & SANS SACCADE) -->
    {#if isTagGuideOpen}
        <!-- svelte-ignore a11y_click_events_have_key_events -->
        <!-- svelte-ignore a11y_no_static_element_interactions -->
        <div
            class="fixed inset-0 bg-black/90 z-[10000] flex justify-center items-center p-4 select-none"
            onclick={(e) => { if (e.target === e.currentTarget) isTagGuideOpen = false; }}
        >
            <div class="bg-black border-2 border-white w-full max-w-[820px] max-h-[85vh] flex flex-col shadow-[0_0_30px_rgba(0,0,0,1)] text-white overflow-hidden">
                <!-- Header -->
                <div class="flex justify-between items-center bg-[#0d0d0d] border-b-2 border-white px-5 py-3">
                    <div class="flex items-center gap-2">
                        <span class="text-accent text-lg">♥</span>
                        <h3 class="font-pixel text-[0.95rem] uppercase tracking-[1.5px] m-0 text-white">Guide des Balises Undertale</h3>
                    </div>
                    <button type="button" class="bg-transparent text-white border border-white px-3 py-1 font-pixel text-[11px] hover:bg-white hover:text-black transition-colors cursor-pointer" onclick={() => (isTagGuideOpen = false)} >
                        [ FERMER ]
                    </button>
                </div>

                <!-- Body -->
                <div class="p-5 overflow-y-auto custom-scrollbar flex flex-col gap-4 text-[13px]">
                    <div class="bg-[#111] border border-[#333] p-3 text-[#bbb] text-xs font-pixel leading-relaxed">
                        Ces balises contrôlent les portraits, le rythme et les couleurs du moteur d'Undertale. Cliquez sur une balise pour l'insérer directement dans la traduction.
                    </div>

                    <!-- Grille des balises par catégorie -->
                    <div class="grid grid-cols-1 md:grid-cols-2 gap-3">
                        {#each Object.entries(TAG_DICTIONARY) as [tagKey, info]}
                            <!-- svelte-ignore a11y_click_events_have_key_events -->
                            <!-- svelte-ignore a11y_no_static_element_interactions -->
                            <div
                                class="bg-[#0c0d12] border border-[#2a2c3a] hover:border-accent p-2.5 flex flex-col gap-1 cursor-pointer transition-colors hover:bg-[#151620]"
                                onclick={() => {
                                    insertTag(info.tag);
                                    isTagGuideOpen = false;
                                }}
                            >
                                <div class="flex items-center justify-between">
                                    <span class="font-mono text-accent font-bold text-[13px] bg-black px-2 py-0.5 border border-[#333] rounded-sm">{info.tag}</span>
                                    <span class="text-[9px] uppercase font-pixel tracking-wider px-1.5 py-0.5 bg-[#1a1b24] text-[#888]">{info.category}</span>
                                </div>
                                <div class="font-pixel text-[11px] text-white font-bold mt-0.5">
                                    {info.label}
                                </div>
                                <div class="text-[11px] text-[#999] leading-snug">
                                    {info.desc}
                                </div>
                                {#if info.example}
                                    <div class="text-[10px] text-[#666] font-mono mt-0.5 bg-black px-1.5 py-0.5 rounded-sm truncate">
                                        Ex: <span class="text-[#ccc]">{info.example}</span>
                                    </div>
                                {/if}
                            </div>
                        {/each}
                    </div>
                </div>

                <!-- Footer -->
                <div class="p-3 bg-[#0d0d0d] border-t-2 border-[#222] flex justify-end">
                    <button type="button" class="bg-accent text-black font-pixel text-xs px-5 py-1.5 uppercase font-bold tracking-wider hover:bg-white transition-colors cursor-pointer" onclick={() => (isTagGuideOpen = false)} >
                        Compris
                    </button>
                </div>
            </div>
        </div>
    {/if}
</div>

