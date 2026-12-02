<script lang="ts">
    import { base } from "$app/paths";

    let {
        derivedReports,
        openReportModal
    }: {
        derivedReports: any[];
        openReportModal: (report: any) => void;
    } = $props();

    function getTagBadge(t: string) {
        if (t === "Débordement") return { bg: "bg-[#2d1111]", text: "text-[#ff6666]", border: "border-[#ff4d4d]/40" };
        if (t === "Formatage") return { bg: "bg-[#251f10]", text: "text-[#ffcc00]", border: "border-[#ffcc00]/40" };
        if (t === "Traduction") return { bg: "bg-[#111f2d]", text: "text-[#66b3ff]", border: "border-[#66b3ff]/40" };
        return { bg: "bg-[#1c1d28]", text: "text-[#ccc]", border: "border-[#333]" };
    }
</script>

<div class="flex flex-col gap-5 w-full">
    {#if derivedReports.length === 0}
        <div class="bg-[#0b0c12] border-2 border-white/20 p-12 text-center rounded-none flex flex-col items-center gap-3">
            <span class="text-3xl text-[#555]">🐛</span>
            <h3 class="text-lg font-pixel text-white uppercase tracking-wider">Aucun signalement</h3>
            <p class="text-xs text-[#777] font-pixel">Aucun bogue ou problème signalé pour ces critères.</p>
        </div>
    {/if}

    {#each derivedReports as report}
        {@const isOpen = report.status === "open"}
        {@const translateUrl = `${base}/translate?file=${encodeURIComponent(report.file || '')}&line=${report.lineNumber ?? 0}`}

        <!-- svelte-ignore a11y_click_events_have_key_events -->
        <!-- svelte-ignore a11y_no_static_element_interactions -->
        <div
            class="bg-[#090a10] border-2 {isOpen ? 'border-[#383a4d] hover:border-accent' : 'border-[#1a2e20] opacity-80'} transition-all p-5 flex flex-col gap-3.5 shadow-[0_4px_20px_rgba(0,0,0,0.6)] cursor-pointer group"
            onclick={() => openReportModal(report)}
        >
            <div class="flex flex-wrap items-center justify-between gap-3 border-b border-[#1f212f] pb-3">
                <div class="flex items-center gap-3 font-mono text-sm">
                    <span class={isOpen ? "text-[#ff1111]" : "text-[#2ecc71]"}>
                        {isOpen ? "⚠" : "✓"}
                    </span>
                    <span class="text-white font-bold tracking-wide">{report.file}</span>
                    {#if report.lineNumber}
                        <span class="bg-[#181a26] text-accent border border-accent/40 px-2 py-0.5 text-xs rounded">
                            Ligne {report.lineNumber}
                        </span>
                    {/if}
                    <span class="px-2 py-0.5 text-[10px] font-pixel tracking-wider rounded {isOpen ? 'bg-[#291212] text-[#ff6666] border border-[#ff4d4d]/40' : 'bg-[#0f2416] text-[#2ecc71] border border-[#2ecc71]/40'}">
                        {isOpen ? "OUVERT" : "RÉSOLU"}
                    </span>
                </div>

                <div class="flex items-center gap-2" onclick={(e) => e.stopPropagation()}>
                    <a
                        href={translateUrl}
                        class="bg-[#161722] hover:bg-accent hover:text-black text-accent border border-accent/50 px-3 py-1.5 text-xs font-pixel tracking-wider rounded transition-all flex items-center gap-1.5 no-underline"
                        title="Ouvrir dans l'éditeur de traduction"
                    >
                        <i class="fa-solid fa-pen-to-square"></i>
                        <span>ÉDITER</span>
                    </a>
                    <button
                        type="button"
                        class="bg-[#1c1d28] hover:bg-white hover:text-black text-white border border-[#444] hover:border-white px-3 py-1.5 text-xs font-pixel tracking-wider rounded transition-all cursor-pointer flex items-center gap-1.5"
                        onclick={() => openReportModal(report)}
                    >
                        <span>EXAMINER</span>
                        <i class="fa-solid fa-arrow-right text-[10px]"></i>
                    </button>
                </div>
            </div>

            <!-- Tags -->
            {#if report.tags && report.tags.length > 0}
                <div class="flex flex-wrap gap-1.5">
                    {#each report.tags as tag}
                        {@const tb = getTagBadge(tag)}
                        <span class="px-2 py-0.5 text-[10px] font-pixel uppercase tracking-wider rounded border {tb.bg} {tb.text} {tb.border}">
                            {tag}
                        </span>
                    {/each}
                </div>
            {/if}

            <!-- Description / Dialogue snippet -->
            <div class="bg-[#050608] border border-[#1a1b24] p-3 text-sm text-[#ccc] font-pixel leading-relaxed">
                {#if report.description}
                    <div class="mb-1 text-white font-bold">{report.description}</div>
                {/if}
                {#if report.dialogueText}
                    <div class="font-mono text-xs text-[#888] mt-1 pt-1 border-t border-[#1a1b24] truncate">
                        <span class="text-accent/60">Texte:</span> {report.dialogueText}
                    </div>
                {/if}
            </div>

            <!-- Footer date & author -->
            <div class="flex items-center justify-between text-[11px] text-[#666] font-pixel pt-1">
                <span>Signalé par : <span class="text-[#aaa]">{report.reportedBy || "Anonyme"}</span></span>
                <span>{new Date(report.timestamp || report.createdAt).toLocaleDateString("fr-FR", { day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit' })}</span>
            </div>
        </div>
    {/each}
</div>
