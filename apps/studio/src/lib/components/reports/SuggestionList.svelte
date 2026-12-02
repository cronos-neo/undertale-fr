<script lang="ts">
    import { base } from "$app/paths";
    import { cleanGML } from "$lib/utils";

    let {
        suggestions,
        isAdmin,
        openSuggestionModal,
        approveSuggestion,
        rejectSuggestion
    }: {
        suggestions: any[];
        isAdmin: boolean;
        openSuggestionModal: (sug: any) => void;
        approveSuggestion: (id: number) => void;
        rejectSuggestion: (id: number) => void;
    } = $props();

    function formatUtText(raw: string): string {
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

<div class="flex flex-col gap-6 w-full">
    {#if suggestions.length === 0}
        <div class="bg-[#0b0c12] border-2 border-white/20 p-12 text-center rounded-none flex flex-col items-center gap-3">
            <span class="text-3xl text-[#555]">💡</span>
            <h3 class="text-lg font-pixel text-white uppercase tracking-wider">Aucune suggestion en attente</h3>
            <p class="text-xs text-[#777] font-pixel">Toutes les propositions de traduction de la communauté ont été traitées.</p>
        </div>
    {/if}

    {#each suggestions as sug}
        {@const lineNum = (sug.lineIndex !== undefined && sug.lineIndex !== null)
            ? (sug.lineIndex + 1)
            : (sug.lineNumber || (sug.bubbleIndex !== undefined && sug.bubbleIndex !== null ? sug.bubbleIndex + 1 : "?"))}
        {@const oldText = sug.oldContent || sug.originalContent || ""}
        {@const newText = sug.newContent || sug.content || ""}
        {@const cleanOld = formatUtText(oldText)}
        {@const cleanNew = formatUtText(newText)}
        {@const translateUrl = `${base}/translate?file=${encodeURIComponent(sug.filename || sug.file || '')}&bubble=${sug.lineIndex ?? sug.bubbleIndex ?? 0}`}

        <div class="bg-[#090a10] border-2 border-[#2c2e3d] hover:border-accent transition-all p-5 flex flex-col gap-4 shadow-[0_4px_20px_rgba(0,0,0,0.6)]">
            <!-- Header Card -->
            <div class="flex flex-wrap items-center justify-between gap-3 border-b border-[#1f212d] pb-3">
                <div class="flex flex-wrap items-center gap-2.5">
                    <span class="text-[#ff1111] text-sm">❤</span>
                    <span class="font-mono text-sm font-bold text-white tracking-wide">{sug.filename}</span>
                    <span class="bg-[#181a26] text-accent border border-accent/40 px-2 py-0.5 text-xs font-mono rounded">
                        Ligne {lineNum}
                    </span>
                    <span class="text-[11px] text-[#888] font-pixel flex items-center gap-1.5 ml-2">
                        <i class="fa-solid fa-user text-[10px]"></i> {sug.suggestedBy || "Contributeur"}
                    </span>
                    <span class="text-[11px] text-[#555] font-mono">
                        {new Date(sug.timestamp || sug.createdAt).toLocaleDateString("fr-FR", { day: '2-digit', month: '2-digit', year: 'numeric' })}
                    </span>
                </div>

                <div class="flex items-center gap-2">
                    <a
                        href={translateUrl}
                        class="bg-[#161722] hover:bg-accent hover:text-black text-accent border border-accent/50 px-3 py-1.5 text-xs font-pixel tracking-wider rounded transition-all flex items-center gap-1.5 no-underline"
                        title="Ouvrir directement ce dialogue dans l'éditeur de traduction"
                    >
                        <i class="fa-solid fa-pen-to-square"></i>
                        <span>ÉDITER DANS LE STUDIO</span>
                    </a>
                </div>
            </div>

            <!-- Diff Visualisation -->
            <div class="grid grid-cols-1 md:grid-cols-2 gap-4">
                <!-- Old / Current -->
                <div class="bg-[#150a0a] border border-[#521d1d] p-3.5 flex flex-col gap-2 rounded-sm">
                    <div class="flex items-center justify-between text-[11px] font-pixel text-[#ff6666] uppercase tracking-wider border-b border-[#521d1d]/60 pb-1.5">
                        <span class="flex items-center gap-1.5">
                            <i class="fa-solid fa-clock-rotate-left"></i> TRADUCTION ACTUELLE
                        </span>
                        <span class="text-[10px] font-mono opacity-60">AVANT</span>
                    </div>
                    <div class="font-pixel text-[15px] leading-[22px] text-[#ddd] whitespace-pre-wrap select-none p-1" style="font-family: 'Determination', monospace !important;" >
                        {cleanOld ? (cleanOld.startsWith("*") ? cleanOld : `* ${cleanOld}`) : "(Vide)"}
                    </div>
                    <div class="mt-auto pt-2 border-t border-[#3a1515] font-mono text-[11px] text-[#888] truncate" title={oldText}>
                        <span class="text-[#ff6666]/70">GML:</span> {oldText}
                    </div>
                </div>

                <!-- New / Proposed -->
                <div class="bg-[#0a150e] border border-[#1d522c] p-3.5 flex flex-col gap-2 rounded-sm">
                    <div class="flex items-center justify-between text-[11px] font-pixel text-[#52b788] uppercase tracking-wider border-b border-[#1d522c]/60 pb-1.5">
                        <span class="flex items-center gap-1.5">
                            <i class="fa-solid fa-lightbulb"></i> PROPOSITION SUGGÉRÉE
                        </span>
                        <span class="text-[10px] font-mono opacity-60">APRÈS</span>
                    </div>
                    <div class="font-pixel text-[15px] leading-[22px] text-white whitespace-pre-wrap select-none p-1 font-bold" style="font-family: 'Determination', monospace !important;" >
                        {cleanNew ? (cleanNew.startsWith("*") ? cleanNew : `* ${cleanNew}`) : "(Vide)"}
                    </div>
                    <div class="mt-auto pt-2 border-t border-[#153a20] font-mono text-[11px] text-[#888] truncate" title={newText}>
                        <span class="text-[#52b788]/70">GML:</span> {newText}
                    </div>
                </div>
            </div>

            <!-- In-Game Undertale Box Preview -->
            <div class="bg-black border-2 border-white p-3 flex flex-col gap-1">
                <span class="text-[10px] text-[#777] font-pixel uppercase tracking-widest mb-1">Aperçu en jeu de la suggestion :</span>
                <div class="font-pixel text-[18px] leading-[26px] text-white whitespace-pre-wrap select-none" style="font-family: 'Determination', monospace !important;" >
                    {cleanNew ? (cleanNew.startsWith("*") ? cleanNew : `* ${cleanNew}`) : ""}
                </div>
            </div>

            <!-- Admin Actions Bar with Clear Affordance -->
            {#if isAdmin}
                <div class="flex items-center justify-end gap-3 pt-2 border-t border-[#1f212d]">
                    <button
                        type="button"
                        class="bg-[#1f0f0f] hover:bg-[#ff3333] hover:text-black text-[#ff6666] border border-[#ff3333]/50 px-4 py-2 font-pixel text-xs rounded transition-all cursor-pointer flex items-center gap-2"
                        onclick={() => rejectSuggestion(sug.id)}
                    >
                        <i class="fa-solid fa-xmark text-sm"></i>
                        <span>REJETER</span>
                    </button>
                    <button
                        type="button"
                        class="bg-[#0f2416] hover:bg-[#2ecc71] hover:text-black text-[#2ecc71] border border-[#2ecc71]/60 px-5 py-2 font-pixel text-xs font-bold rounded transition-all cursor-pointer flex items-center gap-2 shadow-[0_0_12px_rgba(46,204,113,0.15)]"
                        onclick={() => approveSuggestion(sug.id)}
                    >
                        <i class="fa-solid fa-check text-sm"></i>
                        <span>APPROUVER LA SUGGESTION</span>
                    </button>
                </div>
            {/if}
        </div>
    {/each}
</div>
