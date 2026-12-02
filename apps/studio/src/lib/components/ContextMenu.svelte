<script lang="ts">
    import { base } from "$app/paths";
    import { globalState } from "$lib/state/global.svelte";
    import { fade } from "svelte/transition";
    import { api } from "$lib/services/api";
    import { showToast } from "$lib/state/toast.svelte";

    const isGuest = $derived(globalState.user?.role !== "admin");

    function closeMenu() {
        globalState.contextMenu.isOpen = false;
    }

    // Close when clicking outside
    function handleOutsideClick() {
        if (globalState.contextMenu.isOpen) {
            closeMenu();
        }
    }

    function openEditor() {
        const { block, bubbleIndex, bubbleId } = globalState.contextMenu;
        if (!block) return;

        const bub = (block as any).bubbles[bubbleIndex];
        if (!bub) return;

        // Populate editor state with current bubble data
        globalState.activeBubbleId = bubbleId;
        globalState.editorContent = bub.content || "";
        globalState.editorContextEnglish = bub.englishContent || "";

        // Sprite
        const sprite = bub.sprite ? `${base}/sprites/${bub.sprite}` : null;
        globalState.editorPreviewSprite = sprite;

        // Context: previous and next bubbles
        const bubbles = (block as any).bubbles;
        const prevBub = bubbleIndex > 0 ? bubbles[bubbleIndex - 1] : null;
        const nextBub =
            bubbleIndex < bubbles.length - 1 ? bubbles[bubbleIndex + 1] : null;
        globalState.editorContextPrev = prevBub?.content || "";
        globalState.editorContextNext = nextBub?.content || "";

        // Store line index and filename for save
        globalState.editorLineIndex = bub.lineIndex;
        globalState.editorFilename =
            (block as any).filename || globalState.currentFile;

        globalState.isEditorModalOpen = true;
        closeMenu();
    }

    function getBubble() {
        const { block, bubbleIndex } = globalState.contextMenu;
        if (!block || bubbleIndex === -1) return null;
        return (block as any).bubbles[bubbleIndex];
    }

    function copyRaw() {
        const bub = getBubble();
        if (bub) {
            const raw = (bub.content || "")
                .replace(/\\[A-Za-z]\d?/g, "")
                .replace(/\//g, "")
                .replace(/&/g, " ")
                .trim();
            navigator.clipboard.writeText(raw);
        }
        closeMenu();
    }

    function copyMarkup() {
        const bub = getBubble();
        if (bub) {
            navigator.clipboard.writeText(bub.content || "");
        }
        closeMenu();
    }

    function addTag(tag: string) {
        const bub = getBubble();
        if (bub) {
            // Append tag to the end, just as a placeholder action
            // In a real scenario, this would trigger an API save.
            bub.content = (bub.content || "") + tag;
        }
        closeMenu();
    }

    async function markForce() {
        const bub = getBubble();
        const block = globalState.contextMenu.block as any;
        if (bub && block) {
            try {
                await api.setValidation(block.filename, bub.lineIndex, true);
                bub.validated = true;
                showToast("Traduction marquée validée !");
                
                // Force reactivity in Svelte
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
            } catch (e) {
                console.error(e);
                showToast("Erreur lors de la validation", "error");
            }
        }
        closeMenu();
    }

    async function markRestore() {
        const bub = getBubble();
        const block = globalState.contextMenu.block as any;
        if (bub && block) {
            try {
                await api.setValidation(block.filename, bub.lineIndex, false);
                bub.validated = false;
                showToast("Statut de validation restauré.");
                
                // Force reactivity in Svelte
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
            } catch (e) {
                console.error(e);
                showToast("Erreur lors de la restauration", "error");
            }
        }
        closeMenu();
    }
</script>

<svelte:window on:click={handleOutsideClick} on:scroll={handleOutsideClick} />

{#if globalState.contextMenu.isOpen}
    <!-- svelte-ignore a11y_click_events_have_key_events -->
    <!-- svelte-ignore a11y_no_static_element_interactions -->
    <div
        class="fixed bg-[#111] border-2 border-[#333] rounded-none shadow-[4px_4px_0_rgba(0,0,0,0.5)] z-9999 min-w-[220px] flex flex-col pt-1 pb-1 font-pixel"
        style="left: {globalState.contextMenu.x}px; top: {globalState
            .contextMenu.y}px;"
        in:fade={{ duration: 100 }}
        out:fade={{ duration: 100 }}
        onclick={(e) => e.stopPropagation()}
    >
        <button class="flex items-center gap-3 px-4 py-2 bg-transparent border-none text-left text-[#ccc] cursor-pointer hover:bg-accent hover:text-black transition-colors rounded-none" onclick={copyRaw} >
            <i class="fa-solid fa-copy text-[12px]"></i>
            <span class="text-[0.65rem] uppercase">Copier texte brut</span>
        </button>
        <button class="flex items-center gap-3 px-4 py-2 bg-transparent border-none text-left text-[#ccc] cursor-pointer hover:bg-accent hover:text-black transition-colors rounded-none" onclick={copyMarkup} >
            <i class="fa-solid fa-code text-[12px]"></i>
            <span class="text-[0.65rem] uppercase">Copier avec balisage</span>
        </button>

        <div class="h-[2px] bg-[#333] my-1 mx-2"></div>

        <button class="flex items-center gap-3 px-4 py-2 bg-transparent border-none text-left text-[#ccc] cursor-pointer hover:bg-accent hover:text-black transition-colors rounded-none" onclick={openEditor} >
            <i class="fa-solid fa-pen text-[12px]"></i>
            <span class="text-[0.65rem] uppercase">Ouvrir l'éditeur</span>
        </button>

        <div class="h-[2px] bg-[#333] my-1 mx-2"></div>
        <div class="px-3 py-1 text-[0.6rem] text-[#666] uppercase tracking-wider font-bold" > Ajouter un Tag </div>

        <button class="flex items-center gap-3 px-4 py-2 bg-transparent border-none text-left text-[#ccc] cursor-pointer hover:bg-[#ff9800] hover:text-black transition-colors rounded-none" onclick={() => addTag("\\Y")} >
            <i class="fa-solid fa-triangle-exclamation text-[12px] text-[#ff9800] group-hover:text-black" ></i>
            <span class="text-[0.65rem] uppercase">Débordement</span>
        </button>
        <button class="flex items-center gap-3 px-4 py-2 bg-transparent border-none text-left text-[#ccc] cursor-pointer hover:bg-[#2196F3] hover:text-black transition-colors rounded-none" onclick={() => addTag("\\B")} >
            <i class="fa-solid fa-text-width text-[12px] text-[#2196F3]"></i>
            <span class="text-[0.65rem] uppercase">Formatage</span>
        </button>
        <button class="flex items-center gap-3 px-4 py-2 bg-transparent border-none text-left text-[#ccc] cursor-pointer hover:bg-[#9C27B0] hover:text-black transition-colors rounded-none" onclick={() => addTag("\\P")} >
            <i class="fa-solid fa-language text-[12px] text-[#9C27B0]"></i>
            <span class="text-[0.65rem] uppercase">Traduction</span>
        </button>

        {#if !isGuest}
            <div class="h-[2px] bg-[#333] my-1 mx-2"></div>
            <div class="px-3 py-1 text-[0.6rem] text-[#666] uppercase tracking-wider font-bold" > Validation </div>

            <button class="flex items-center gap-3 px-4 py-2 bg-transparent border-none text-left text-[#4CAF50] cursor-pointer hover:bg-[#4CAF50] hover:text-black transition-colors rounded-none" onclick={markForce} >
                <i class="fa-solid fa-circle-check text-[12px]"></i>
                <span class="text-[0.65rem] uppercase font-bold" >Marquer validé</span
                >
            </button>
            <button class="flex items-center gap-3 px-4 py-2 bg-transparent border-none text-left text-[#f44336] cursor-pointer hover:bg-[#f44336] hover:text-black transition-colors rounded-none" onclick={markRestore} >
                <i class="fa-solid fa-rotate-left text-[12px]"></i>
                <span class="text-[0.65rem] uppercase">Restaurer Statut</span>
            </button>
        {/if}
    </div>
{/if}
