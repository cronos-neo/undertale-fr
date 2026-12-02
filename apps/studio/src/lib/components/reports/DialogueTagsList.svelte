<script lang="ts">
    import { base } from "$app/paths";
    import UtBox from "$lib/components/UtBox.svelte";

    let { taggedDialogues }: { taggedDialogues: any[] } = $props();

    let selectedTagFilter = $state("all");
    let searchQuery = $state("");

    function extractTags(text: string): string[] {
        if (!text) return [];
        const matches = text.match(/\\{1,2}[A-Za-z0-9_*]+|\^\d+|&|\/%+|\/|%%+/g) || [];
        return Array.from(new Set(matches));
    }

    let allUniqueTags = $derived.by(() => {
        const set = new Set<string>();
        taggedDialogues.forEach((d) => {
            const tags = extractTags(d.dialogueText || "");
            tags.forEach((t) => set.add(t));
        });
        return Array.from(set).sort();
    });

    let filteredDialogues = $derived.by(() => {
        return taggedDialogues.filter((d) => {
            const text = (d.dialogueText || "").toLowerCase();
            const file = (d.file || "").toLowerCase();
            const q = searchQuery.toLowerCase().trim();

            if (q && !text.includes(q) && !file.includes(q)) {
                return false;
            }

            if (selectedTagFilter !== "all") {
                const tags = extractTags(d.dialogueText || "");
                if (!tags.includes(selectedTagFilter)) return false;
            }

            return true;
        });
    });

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

<div class="flex flex-col gap-6 w-full">
    <!-- Filter & Search Controls Bar -->
    <div class="bg-[#0c0d14] border-2 border-[#242635] p-4 flex flex-col gap-3">
        <div class="flex flex-wrap items-center justify-between gap-3">
            <div class="flex items-center gap-2">
                <span class="text-accent text-sm">♥</span>
                <span class="font-pixel text-xs text-white uppercase tracking-wider font-bold">Filtrer par balise</span>
                <span class="text-xs text-[#666] font-mono">({filteredDialogues.length} dialogues)</span>
            </div>

            <div class="relative min-w-[240px]">
                <i class="fa-solid fa-magnifying-glass absolute left-3 top-2.5 text-[#555] text-xs"></i>
                <input
                    type="text"
                    bind:value={searchQuery}
                    placeholder="Filtrer texte ou fichier..."
                    class="w-full bg-[#141622] border border-[#333] text-white py-1.5 pl-8 pr-3 text-xs font-pixel rounded outline-none focus:border-accent placeholder:text-[#555]"
                />
            </div>
        </div>

        <!-- Quick Tag Filter Pills -->
        <div class="flex flex-wrap items-center gap-1.5 pt-2 border-t border-[#1f212f]">
            <button
                type="button"
                class="px-2.5 py-1 rounded text-xs font-mono transition-colors cursor-pointer {selectedTagFilter === 'all' ? 'bg-accent text-black font-bold' : 'bg-[#181926] text-[#888] hover:text-white border border-[#2a2c3d]'}"
                onclick={() => (selectedTagFilter = "all")}
            >
                TOUTES LES BALISES ({allUniqueTags.length})
            </button>
            {#each allUniqueTags as tag}
                <button
                    type="button"
                    class="px-2 py-0.5 rounded text-xs font-mono transition-colors cursor-pointer {selectedTagFilter === tag ? 'bg-accent text-black font-bold' : 'bg-[#141520] text-[#aaa] hover:text-white border border-[#262837]'}"
                    onclick={() => (selectedTagFilter = tag)}
                >
                    {tag}
                </button>
            {/each}
        </div>
    </div>

    {#if filteredDialogues.length === 0}
        <div class="bg-[#0b0c12] border-2 border-white/20 p-12 text-center rounded-none flex flex-col items-center gap-3">
            <span class="text-3xl text-[#555]">💬</span>
            <h3 class="text-lg font-pixel text-white uppercase tracking-wider">Aucun dialogue trouvé</h3>
            <p class="text-xs text-[#777] font-pixel">Aucun dialogue ne correspond aux critères de filtre sélectionnés.</p>
        </div>
    {/if}

    <!-- Dialogues Cards List -->
    {#each filteredDialogues as d}
        {@const tags = extractTags(d.dialogueText || "")}
        {@const rawText = d.dialogueText || ""}
        {@const cleanText = formatCleanUt(rawText)}
        {@const isYellow = rawText.includes("\\Y")}
        {@const isRed = rawText.includes("\\R")}
        {@const translateUrl = `/translate?file=${encodeURIComponent(d.file || '')}&bubble=0`}

        <div class="bg-[#090a10] border-2 border-[#262837] hover:border-accent transition-all p-5 flex flex-col gap-4 shadow-[0_4px_20px_rgba(0,0,0,0.6)]">
            <!-- Card Header -->
            <div class="flex flex-wrap items-center justify-between gap-3 border-b border-[#1f212f] pb-3">
                <div class="flex items-center gap-2.5 font-mono text-sm">
                    <span class="text-accent">📁</span>
                    <span class="text-white font-bold tracking-wide">{d.file}</span>
                    <span class="bg-[#181a26] text-accent border border-accent/40 px-2 py-0.5 text-xs rounded">
                        Ligne {d.lineNumber || "?"}
                    </span>
                </div>

                <div class="flex items-center gap-3">
                    <a
                        href={translateUrl}
                        class="bg-[#161722] hover:bg-accent hover:text-black text-accent border border-accent/50 px-3 py-1.5 text-xs font-pixel tracking-wider rounded transition-all flex items-center gap-1.5 no-underline"
                        title="Ouvrir ce dialogue dans l'éditeur de traduction"
                    >
                        <i class="fa-solid fa-pen-to-square"></i>
                        <span>ÉDITER DANS LE STUDIO</span>
                    </a>
                </div>
            </div>

            <!-- Tags List -->
            {#if tags.length > 0}
                <div class="flex flex-wrap items-center gap-1.5">
                    <span class="text-[10px] text-[#666] font-pixel uppercase tracking-wider mr-1">Balises détectées:</span>
                    {#each tags as tag}
                        <button
                            type="button"
                            class="px-2 py-0.5 bg-[#141724] text-accent border border-accent/30 font-mono text-[11px] rounded hover:bg-accent hover:text-black transition-colors cursor-pointer"
                            onclick={() => (selectedTagFilter = tag)}
                            title="Filtrer par la balise {tag}"
                        >
                            {tag}
                        </button>
                    {/each}
                </div>
            {/if}

            <!-- In-game Undertale Dialogue Box Preview (Native 2px white border, no clipped scale) -->
            <div class="bg-black border-2 border-white p-4 flex items-start gap-4">
                {#if d.sprite}
                    <div class="w-[52px] h-[52px] shrink-0 bg-black border border-[#333] bg-center bg-no-repeat bg-contain" style="background-image: url('{base}/sprites/{d.sprite}'); image-rendering: pixelated;" ></div>
                {/if}

                <div
                    class="flex-1 font-pixel text-[17px] leading-[26px] tracking-[0.5px] select-none break-words whitespace-pre-wrap {isYellow ? 'text-[#ffff00]' : isRed ? 'text-[#ff3333]' : 'text-white'}"
                    style="font-family: 'Determination', monospace !important;"
                >
                    {cleanText ? (cleanText.startsWith("*") ? cleanText : `* ${cleanText}`) : "(Vide)"}
                </div>
            </div>

            <!-- Raw GML Code Snippet -->
            <div class="bg-[#06070a] border border-[#1a1c26] p-2.5 font-mono text-xs text-[#888] truncate flex items-center gap-2">
                <span class="text-accent/60 font-bold">GML:</span>
                <span class="text-[#bbb]">{rawText}</span>
            </div>
        </div>
    {/each}
</div>
