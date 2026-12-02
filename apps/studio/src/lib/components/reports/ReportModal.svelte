<script lang="ts">
    import { base } from "$app/paths";

    let {
        modalOpen,
        selectedItem,
        viewType,
        isAdmin,
        closeModal,
        resolveReport,
        approveSuggestion,
        rejectSuggestion
    }: {
        modalOpen: boolean;
        selectedItem: any;
        viewType: "report" | "suggestion" | null;
        isAdmin: boolean;
        closeModal: () => void;
        resolveReport: (id: string) => void;
        approveSuggestion: (id: number) => void;
        rejectSuggestion: (id: number) => void;
    } = $props();

    function formatCleanUt(raw: string): string {
        if (!raw) return "";
        return raw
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
            .trim();
    }
</script>

{#if modalOpen && selectedItem}
    <!-- svelte-ignore a11y_click_events_have_key_events -->
    <!-- svelte-ignore a11y_no_static_element_interactions -->
    <div
        class="fixed inset-0 bg-black/90 z-[10000] flex justify-center items-center p-4 select-none"
        onclick={(e) => { if (e.target === e.currentTarget) closeModal(); }}
    >
        <div class="bg-black border-2 border-white w-full max-w-[760px] max-h-[85vh] flex flex-col shadow-[0_0_40px_rgba(0,0,0,1)] text-white overflow-hidden">
            <!-- Modal Header -->
            <div class="flex justify-between items-center bg-[#0d0d0d] border-b-2 border-white px-5 py-3">
                <div class="flex items-center gap-2">
                    <span class="text-[#ff1111] text-base">❤</span>
                    <h3 class="font-pixel text-[0.95rem] uppercase tracking-[1.5px] m-0 text-white">
                        {viewType === "report" ? "Détails du Signalement" : "Détails de la Suggestion"}
                    </h3>
                </div>
                <button type="button" class="bg-transparent text-white border border-white px-3 py-1 font-pixel text-[11px] hover:bg-white hover:text-black transition-colors cursor-pointer" onclick={closeModal} >
                    [ FERMER ]
                </button>
            </div>

            <!-- Modal Body -->
            <div class="p-6 overflow-y-auto custom-scrollbar flex flex-col gap-4 text-sm">
                {#if viewType === "report"}
                    <div class="flex flex-col gap-3">
                        <div class="flex flex-wrap items-center justify-between gap-2 p-3 bg-[#0c0d14] border border-[#222]">
                            <div class="font-mono text-sm text-accent">
                                {selectedItem.file}
                                {#if selectedItem.lineNumber}
                                    <span class="text-white ml-2">Ligne {selectedItem.lineNumber}</span>
                                {/if}
                            </div>
                            <span class="px-2.5 py-1 text-xs font-pixel uppercase rounded {selectedItem.status === 'open' ? 'bg-[#2b1212] text-[#ff6666] border border-[#ff4d4d]/40' : 'bg-[#0f2618] text-[#2ecc71] border border-[#2ecc71]/40'}">
                                {selectedItem.status === 'open' ? 'OUVERT' : 'RÉSOLU'}
                            </span>
                        </div>

                        {#if selectedItem.description}
                            <div class="flex flex-col gap-1">
                                <span class="text-[11px] font-pixel text-[#888] uppercase tracking-wider">Description :</span>
                                <div class="bg-[#111] border border-[#222] p-3 text-white font-pixel text-sm leading-relaxed">
                                    {selectedItem.description}
                                </div>
                            </div>
                        {/if}

                        {#if selectedItem.dialogueText}
                            <div class="flex flex-col gap-1">
                                <span class="text-[11px] font-pixel text-[#888] uppercase tracking-wider">Dialogue Capturé :</span>
                                <div class="bg-black border-2 border-white p-3 font-pixel text-base text-white leading-relaxed">
                                    {formatCleanUt(selectedItem.dialogueText)}
                                </div>
                                <div class="font-mono text-xs text-[#666] bg-[#0c0d12] p-2 border border-[#222] truncate">
                                    <span class="text-accent/60">GML:</span> {selectedItem.dialogueText}
                                </div>
                            </div>
                        {/if}
                    </div>
                {:else if viewType === "suggestion"}
                    {@const oldText = selectedItem.oldContent || selectedItem.originalContent || ""}
                    {@const newText = selectedItem.newContent || selectedItem.content || ""}
                    {@const lineNum = (selectedItem.lineIndex !== undefined && selectedItem.lineIndex !== null)
                        ? (selectedItem.lineIndex + 1)
                        : (selectedItem.lineNumber || (selectedItem.bubbleIndex !== undefined && selectedItem.bubbleIndex !== null ? selectedItem.bubbleIndex + 1 : "?"))}

                    <div class="flex flex-col gap-4">
                        <div class="flex items-center justify-between p-3 bg-[#0c0d14] border border-[#222]">
                            <div class="font-mono text-sm text-accent">
                                {selectedItem.filename} <span class="text-white ml-2">Ligne {lineNum}</span>
                            </div>
                            <div class="text-xs text-[#888] font-pixel">
                                Proposé par : <span class="text-white">{selectedItem.suggestedBy || "Contributeur"}</span>
                            </div>
                        </div>

                        <div class="grid grid-cols-1 md:grid-cols-2 gap-3">
                            <div class="bg-[#150a0a] border border-[#521d1d] p-3 flex flex-col gap-1.5">
                                <span class="text-[10px] font-pixel text-[#ff6666] uppercase tracking-wider">Actuel (Avant)</span>
                                <div class="font-pixel text-sm text-[#ddd] leading-relaxed">
                                    {formatCleanUt(oldText)}
                                </div>
                            </div>
                            <div class="bg-[#0a150e] border border-[#1d522c] p-3 flex flex-col gap-1.5">
                                <span class="text-[10px] font-pixel text-[#52b788] uppercase tracking-wider">Proposition (Après)</span>
                                <div class="font-pixel text-sm text-white font-bold leading-relaxed">
                                    {formatCleanUt(newText)}
                                </div>
                            </div>
                        </div>
                    </div>
                {/if}
            </div>

            <!-- Modal Footer with Actions -->
            <div class="p-4 bg-[#0d0d0d] border-t-2 border-[#222] flex flex-wrap items-center justify-between gap-3">
                <a
                    href={`${base}/translate?file=${encodeURIComponent(selectedItem.file || selectedItem.filename || '')}&line=${selectedItem.lineNumber ?? selectedItem.lineIndex ?? 0}`}
                    class="bg-[#181924] hover:bg-white hover:text-black text-white border border-[#444] px-4 py-2 font-pixel text-xs rounded transition-colors cursor-pointer flex items-center gap-2 no-underline"
                >
                    <i class="fa-solid fa-pen-to-square text-accent"></i>
                    <span>OUVRIR DANS L'ÉDITEUR</span>
                </a>

                <div class="flex items-center gap-2.5">
                    {#if isAdmin}
                        {#if viewType === "report" && selectedItem.status === "open"}
                            <button
                                type="button"
                                class="bg-[#0f2416] hover:bg-[#2ecc71] hover:text-black text-[#2ecc71] border border-[#2ecc71]/60 px-5 py-2 font-pixel text-xs font-bold rounded transition-colors cursor-pointer flex items-center gap-2"
                                onclick={() => resolveReport(selectedItem.id)}
                            >
                                <i class="fa-solid fa-check"></i>
                                <span>MARQUER COMME RÉSOLU</span>
                            </button>
                        {/if}

                        {#if viewType === "suggestion"}
                            <button
                                type="button"
                                class="bg-[#1f0f0f] hover:bg-[#ff3333] hover:text-black text-[#ff6666] border border-[#ff3333]/50 px-4 py-2 font-pixel text-xs rounded transition-colors cursor-pointer"
                                onclick={() => rejectSuggestion(selectedItem.id)}
                            >
                                Rejeter
                            </button>
                            <button
                                type="button"
                                class="bg-[#0f2416] hover:bg-[#2ecc71] hover:text-black text-[#2ecc71] border border-[#2ecc71]/60 px-5 py-2 font-pixel text-xs font-bold rounded transition-colors cursor-pointer"
                                onclick={() => approveSuggestion(selectedItem.id)}
                            >
                                Approuver la Suggestion
                            </button>
                        {/if}
                    {/if}
                    <button type="button" class="bg-transparent hover:bg-white hover:text-black text-white border border-white px-4 py-2 font-pixel text-xs rounded transition-colors cursor-pointer" onclick={closeModal} >
                        Fermer
                    </button>
                </div>
            </div>
        </div>
    </div>
{/if}
