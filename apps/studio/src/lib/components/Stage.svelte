<script lang="ts">
    import { globalState } from "$lib/state/global.svelte";
    import { api } from "$lib/services/api";
    import BubbleRow from "$lib/components/BubbleRow.svelte";
    import { cleanGML } from "$lib/utils";

    let { children }: { children?: import("svelte").Snippet } = $props();

    let fileData: any = $state(null);
    let isLoading = $state(false);

    let derivedBlocks = $derived(Array.isArray(fileData) ? fileData : []);

    let filteredBlocks = $derived.by(() => {
        if (globalState.editorDisplayMode === 'single') {
            if (globalState.activeTranslationItem) {
                const activeBlockId = globalState.activeTranslationItem.block.id;
                return derivedBlocks.filter((b: any) => b.id === activeBlockId);
            }
            return derivedBlocks.slice(0, 1);
        }
        return derivedBlocks;
    });

    import { tick } from "svelte";

    // Watch for currentFile changes and load data
    $effect(() => {
        if (globalState.currentFile) {
            loadFile(globalState.currentFile);
        } else {
            fileData = null;
            globalState.currentFileData = null;
        }
    });

    // Handle reliable scroll synchronization
    $effect(() => {
        if (globalState.activeBubbleId && !isLoading && fileData) {
            tick().then(() => {
                const el = document.getElementById(globalState.activeBubbleId);
                if (el) {
                    el.scrollIntoView({ behavior: "smooth", block: "center" });
                    // Optional: highlight effect
                }
            });
        }
    });

    async function loadFile(filename: string) {
        isLoading = true;
        try {
            fileData = await api.getFile(filename);
            globalState.currentFileData = fileData;
        } catch (e) {
            console.error("Failed to load file data", e);
            globalState.currentFileData = null;
        } finally {
            isLoading = false;
        }
    }

    function handleSelectBubble(id: string, block: any, bubble: any) {
        globalState.activeBubbleId = id;

        // Auto-populate the editor content from the selected bubble
        if (bubble) {
            globalState.editorContent = bubble.content || "";
        } else {
            globalState.editorContent = "";
        }
    }
</script>

<div
    class="flex-1 overflow-y-auto overflow-x-hidden flex flex-col items-center custom-scrollbar p-10 bg-[linear-gradient(rgba(255,255,255,0.02)_1px,transparent_1px),linear-gradient(90deg,rgba(255,255,255,0.02)_1px,transparent_1px)] bg-size-[40px_40px]"
>
    <!-- Content Area -->
    <div class="w-full max-w-[1200px] flex flex-col items-center">
        <!-- Show Hero only if no file is selected -->
        {#if !globalState.currentFile && children}
            {@render children()}
        {/if}

        {#if isLoading}
            <div class="text-[#ffff00] font-pixel text-xl mt-20 animate-pulse"> CHARGEMENT... </div>
        {/if}

        {#if fileData && !isLoading}
            <div class="w-full flex flex-col items-center animate-[fadeIn_0.5s_ease-out]" >
                <!-- File View Header -->
                <div class="w-full bg-black border-4 border-white p-4 mb-6 flex flex-col md:flex-row items-start md:items-center justify-between gap-4 font-pixel shadow-[0_4px_0_0_#fff]">
                    <div class="flex flex-col gap-1">
                        <div class="flex items-center gap-3">
                            <button
                                onclick={() => {
                                    globalState.currentFile = "";
                                    window.history.replaceState({}, "", "/");
                                }}
                                class="bg-black text-white hover:bg-white hover:text-black border-2 border-white px-3 py-1 font-pixel text-xs transition-colors cursor-pointer flex items-center gap-1.5"
                                title="Revenir au tableau de bord"
                            >
                                <i class="fa-solid fa-arrow-left"></i> RETOUR TABLEAU DE BORD
                            </button>
                            <span class="text-xs text-[#888] uppercase tracking-wider">Fichier</span>
                        </div>
                        <h2 class="text-base text-[#ffff00] font-pixel m-0 break-all">
                            {globalState.currentFile}
                        </h2>
                    </div>
                    <div class="flex items-center gap-3 self-end md:self-auto">
                        <a
                            href={`/translate?file=${globalState.currentFile}`}
                            class="bg-[#111] hover:bg-[#ffff00] text-white hover:text-black border-2 border-white hover:border-[#ffff00] px-3 py-1.5 font-pixel text-xs transition-colors flex items-center gap-2 no-underline"
                            title="Ouvrir dans l'outil de traduction complet"
                        >
                            <i class="fa-solid fa-pen-to-square"></i> OUTIL TRADUCTION
                        </a>
                        <button
                            onclick={() => {
                                globalState.currentFile = "";
                                window.history.replaceState({}, "", "/");
                            }}
                            class="bg-black hover:bg-[#ff4d4d] text-white hover:text-white border-2 border-white hover:border-[#ff4d4d] px-3 py-1.5 font-pixel text-xs transition-colors cursor-pointer"
                            title="Fermer ce fichier"
                        >
                            <i class="fa-solid fa-xmark"></i>
                        </button>
                    </div>
                </div>

                {#each filteredBlocks as block (block.id)}
                    <!-- svelte-ignore a11y_click_events_have_key_events -->
                    <!-- svelte-ignore a11y_no_static_element_interactions -->
                    <div
                        class="bg-[#111] border-2 border-[#2a2a2a] rounded-[8px] p-6 mb-6 shadow-md transition-all duration-300 hover:border-[#444] cursor-pointer"
                        onmousedown={(e) => {
                            // Only trigger copy logic on middle click
                            if (e.button === 1) {
                                e.preventDefault();
                                const allFr = block.bubbles
                                    .map((b: any) => b.content)
                                    .join("\n");
                                if (allFr.trim()) {
                                    navigator.clipboard.writeText(allFr);
                                }
                            }
                        }}
                    >
                        <div class="flex mb-5 pb-3 border-b border-[#2a2a2a] gap-2 items-center" >
                            <div class="text-[0.65rem] font-bold text-[#888] tracking-[1px] font-pixel" >
                                {block.room.toUpperCase()}
                            </div>
                        </div>

                        <div class="flex flex-col gap-5 mt-4">
                            {#each block.bubbles as bubble, idx}
                                {@const id = `${block.id}-bub-${idx}`}
                                {@const isTagOnly =
                                    cleanGML(bubble.englishContent || "") ===
                                    ""}
                                <div class="w-full">
                                    <BubbleRow
                                        {id}
                                        data={bubble}
                                        {block}
                                        bubbleIndex={idx}
                                        isSelected={globalState.activeBubbleId ===
                                            id}
                                        onSelect={(selId: string) =>
                                            (globalState.activeBubbleId =
                                                selId)}
                                        {isTagOnly}
                                    />
                                </div>
                            {/each}
                        </div>
                    </div>
                {/each}
            </div>
        {/if}
    </div>
</div>
