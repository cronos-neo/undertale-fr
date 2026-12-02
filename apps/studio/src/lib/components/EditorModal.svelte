<script lang="ts">
    import { fade } from "svelte/transition";
    import { globalState } from "$lib/state/global.svelte";
    import { api } from "$lib/services/api";
    import { showToast } from "$lib/state/toast.svelte";
    import Modal from "./Modal.svelte";
    import UtBox from "./UtBox.svelte";

    let {
        isOpen = false,
        onClose = () => {},
    }: { isOpen?: boolean; onClose?: () => void } = $props();

    async function save() {
        const filename = globalState.editorFilename || globalState.currentFile;
        const lineIndex = globalState.editorLineIndex;
        if (!filename || lineIndex === undefined) {
            showToast("Erreur : fichier ou ligne introuvable.", "error");
            return;
        }
        try {
            await api.saveTranslation(
                filename,
                lineIndex,
                globalState.editorContent,
            );

            // Update in memory
            if (globalState.blocks) {
                for (const b of globalState.blocks) {
                    if (b.filename === filename) {
                        const bub = b.bubbles.find((x: any) => x.lineIndex === lineIndex);
                        if (bub) {
                            bub.content = globalState.editorContent;
                            break;
                        }
                    }
                }
                globalState.blocks = [...globalState.blocks];
            }
            if (globalState.currentFileData) {
                for (const b of globalState.currentFileData) {
                    if (b.filename === filename) {
                        const bub = b.bubbles.find((x: any) => x.lineIndex === lineIndex);
                        if (bub) {
                            bub.content = globalState.editorContent;
                            break;
                        }
                    }
                }
                globalState.currentFileData = [...globalState.currentFileData];
            }

            // Refresh global files/stats
            const data = await api.getFiles();
            if (data && data.files) {
                globalState.stats = data;
                globalState.files = data.files;
            }

            showToast("Sauvegarde réussie !");
            if (onClose) onClose();
        } catch (e) {
            console.error(e);
            showToast("Erreur lors de la sauvegarde.", "error");
        }
    }

    // Command/Ctrl+S to save
    function handleKeydown(e: KeyboardEvent) {
        if ((e.ctrlKey || e.metaKey) && e.key === "s") {
            e.preventDefault();
            save();
        }
    }
</script>

<svelte:window onkeydown={handleKeydown} />

<Modal {isOpen} {onClose} hideHeader={true} noScroll={true} isWide={true}>
    <div class="flex flex-col h-full bg-black overflow-hidden border border-[#222] rounded-[20px]">
        
        <!-- HEADER METADATA -->
        <div class="flex items-center justify-between px-6 py-4 border-b border-[#222] bg-[#050505] shrink-0 pr-20">
            <div class="flex items-center gap-4">
                <span class="text-[#888] font-mono text-xs opacity-80">
                    <i class="fa-solid fa-file-code mr-2 opacity-50"></i>
                    {globalState.editorFilename || globalState.currentFile || "..."}
                </span>
                <span class="text-[#555] text-xs font-mono px-2 py-0.5 border border-[#333] bg-[#111] rounded">
                    LIGNE {globalState.editorLineIndex ?? "?"}
                </span>
            </div>
            
            <div class="flex items-center gap-6">
                <span class="text-[#555] text-xs font-mono">
                    {globalState.editorContent?.length || 0} / 500
                </span>
                <button class="px-5 py-2 rounded text-xs font-bold bg-white text-black hover:bg-[#ccc] active:scale-95 transition-all uppercase tracking-wider cursor-pointer" onclick={save} >
                    Sauvegarder
                </button>
            </div>
        </div>

        <!-- MAIN WORKSPACE -->
        <div class="grid grid-cols-1 xl:grid-cols-2 gap-px bg-[#222] flex-1 min-h-0 overflow-hidden">
            
            <!-- LEFT COLUMN: EDITOR (VF) -->
            <div class="flex flex-col bg-black p-8 gap-6 overflow-y-auto custom-scrollbar">
                
                <h3 class="text-[#aaa] font-semibold m-0 text-xs tracking-widest uppercase flex items-center gap-2">
                    <i class="fa-solid fa-language opacity-50"></i> Traduction (FR)
                </h3>

                <!-- Preview -->
                <div class="flex flex-col gap-2 shrink-0">
                    <div class="bg-[#0a0a0a] p-6 rounded-lg border border-[#222] shadow-[inset_0_2px_10px_rgba(0,0,0,0.5)]">
                        <div class="flex justify-center">
                            <UtBox label="" spriteUrl={globalState.editorPreviewSprite} text={globalState.editorContent || "..."} isYellow={false} isRed={false} />
                        </div>
                    </div>
                </div>

                <!-- Textarea -->
                <div class="flex flex-col gap-2 flex-1 min-h-[250px]">
                    <textarea
                        id="editor-text"
                        class="w-full flex-1 h-full bg-[#0a0a0a] text-white p-5 font-mono text-sm border border-[#222] rounded-lg focus:border-[#555] outline-none transition-colors resize-none shadow-[inset_0_2px_10px_rgba(0,0,0,0.5)] leading-relaxed custom-scrollbar placeholder:text-[#333]"
                        bind:value={globalState.editorContent}
                        placeholder="Traduisez ici..."
                    ></textarea>
                </div>
            </div>

            <!-- RIGHT COLUMN: CONTEXT (VO) -->
            <div class="flex flex-col bg-black p-8 gap-6 overflow-y-auto custom-scrollbar">
                
                <h3 class="text-[#aaa] font-semibold m-0 text-xs tracking-widest uppercase flex items-center gap-2">
                    <i class="fa-solid fa-align-left opacity-50"></i> Original (EN)
                </h3>

                <!-- Current Source -->
                <div class="flex flex-col gap-2 shrink-0">
                    <div class="bg-[#0a0a0a] p-6 rounded-lg border border-[#222] shadow-[inset_0_2px_10px_rgba(0,0,0,0.5)]">
                        <div class="flex justify-center">
                            <UtBox label="" spriteUrl={globalState.editorPreviewSprite} text={globalState.editorContextEnglish} isYellow={false} isRed={false} />
                        </div>
                    </div>
                </div>

                <!-- Context Stack -->
                {#if globalState.editorContextPrev || globalState.editorContextNext}
                    <div class="flex flex-col gap-6 pt-4 border-t border-[#222] shrink-0">
                        {#if globalState.editorContextPrev}
                            <div class="flex flex-col gap-2 opacity-30 hover:opacity-100 transition-opacity duration-300">
                                <span class="text-[0.6rem] text-[#666] uppercase tracking-widest">Contexte Précédent</span>
                                <div class="flex justify-center transform scale-[0.85] origin-top">
                                    <UtBox label="" text={globalState.editorContextPrev} isYellow={false} isRed={false} />
                                </div>
                            </div>
                        {/if}

                        {#if globalState.editorContextNext}
                            <div class="flex flex-col gap-2 opacity-30 hover:opacity-100 transition-opacity duration-300 mt-2">
                                <span class="text-[0.6rem] text-[#666] uppercase tracking-widest">Contexte Suivant</span>
                                <div class="flex justify-center transform scale-[0.85] origin-top">
                                    <UtBox label="" text={globalState.editorContextNext} isYellow={false} isRed={false} />
                                </div>
                            </div>
                        {/if}
                    </div>
                {/if}

            </div>
        </div>
    </div>
</Modal>
