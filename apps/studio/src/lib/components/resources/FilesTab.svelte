<script lang="ts">
    import { base } from "$app/paths";
    import { fetchWithAuth } from "$lib/services/api";

    let {
        allFiles = [],
        exportedFiles = [],
        openFile,
        viewFile,
        downloadFile
    }: {
        allFiles?: any[];
        exportedFiles?: string[];
        openFile: (name: string) => void;
        viewFile: (name: string) => void;
        downloadFile: (name: string) => void;
    } = $props();

    let isDownloading = $state(false);

    async function downloadAll() {
        if (isDownloading) return;
        isDownloading = true;
        try {
            const res = await fetchWithAuth(`${base}/api/files/download-all`);

            if (!res.ok) {
                let errorMsg = "Erreur de téléchargement";
                try {
                    const errData = await res.json();
                    errorMsg = errData.error || errData.details || errorMsg;
                } catch (e) {}
                throw new Error(errorMsg);
            }

            const blob = await res.blob();
            const url = URL.createObjectURL(blob);
            const a = document.createElement("a");
            a.href = url;
            a.download = "UTY_FR_MOD_FILES.zip";
            document.body.appendChild(a);
            a.click();
            document.body.removeChild(a);
            URL.revokeObjectURL(url);
        } catch (err: any) {
            alert(`Erreur: ${err.message}`);
            console.error(err);
        } finally {
            isDownloading = false;
        }
    }
</script>

<div class="animate-[fadeIn_0.4s_ease-out]">
    <div class="flex justify-between items-center mb-8">
        <h2 class="text-xl font-bold text-white tracking-wide">
            <i class="fa-solid fa-folder-tree mr-3 text-accent"></i>Explorateur
            de Fichiers GML
        </h2>
        <button
            class="bg-accent/10 text-accent font-pixel py-3 px-6 rounded-lg border border-accent/20 hover:bg-accent hover:text-black transition-all shadow-[0_0_15px_rgba(0,0,0,0.1)] flex items-center gap-3 text-xs tracking-widest uppercase disabled:opacity-50 disabled:cursor-not-allowed"
            onclick={downloadAll}
            disabled={isDownloading}
        >
            {#if isDownloading}
                <i class="fa-solid fa-spinner fa-spin text-lg"></i>
                Création ZIP...
            {:else}
                <i class="fa-solid fa-download text-lg"></i>
                Tout Télécharger (.zip)
            {/if}
        </button>
    </div>

    {#if allFiles.length > 0}
        <div class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {#each allFiles as f}
                {@const percent =
                    f.total > 0
                        ? Math.floor((f.translated / f.total) * 100)
                        : 0}
                {@const isExported = exportedFiles.includes(f.filename)}
                {@const label = f.filename
                    .replace(".gml", "")
                    .replace("gml_Script_", "")
                    .replace("gml_Object_", "")}

                <div class="bg-[rgba(20,20,25,0.8)] backdrop-blur-md border border-[#333] hover:border-[#666] rounded-xl p-6 transition-all hover:-translate-y-1 hover:shadow-xl group flex flex-col" >
                    <div class="flex items-start justify-between mb-4">
                        <div class="font-bold text-white text-lg break-all pr-4 group-hover:text-accent transition-colors flex items-center gap-2" >
                            <i class="fa-regular fa-file-code text-[#666]"></i>
                            {label}
                        </div>
                        {#if isExported}
                            <span class="bg-[#4CAF50]/10 text-[#4CAF50] text-[10px] font-bold px-2 py-1 rounded border border-[#4CAF50]/30 shrink-0 uppercase flex items-center gap-1 tracking-widest" >
                                <i class="fa-solid fa-check"></i> Copié
                            </span>
                        {/if}
                    </div>

                    <div class="flex justify-between items-center text-xs uppercase font-bold tracking-widest text-[#888] mb-3" >
                        <span>{f.room.replace("room_", "")}</span>
                        <span class={percent === 100 ? "text-[#4CAF50]" : "text-white"}>{percent}%</span
                        >
                    </div>

                    <!-- Progress Track -->
                    <div class="w-full h-2 bg-[#111] rounded-full overflow-hidden mb-6 ring-1 ring-black shadow-inner" >
                        <div
                            class="h-full rounded-full transition-all duration-700 ease-out {percent ===
                            100
                                ? 'bg-[#4CAF50] shadow-[0_0_10px_#4CAF50]'
                                : percent < 20
                                  ? 'bg-[#ff4d4d]'
                                  : 'bg-accent shadow-[0_0_10px_rgba(255,255,0,0.5)]'}"
                            style="width: {percent}%"
                        ></div>
                    </div>

                    <div class="flex gap-2 mt-auto">
                        <button
                            class="flex-1 bg-black border border-[#444] text-[#ccc] py-2 px-2 rounded font-bold text-xs uppercase tracking-wider hover:bg-[#222] hover:text-white transition-colors flex items-center justify-center gap-1.5"
                            onclick={() => viewFile(f.filename)}
                        >
                            <i class="fa-solid fa-eye text-xs"></i>
                            Voir
                        </button>
                        <button
                            class="flex-1 bg-accent/10 border border-accent/20 text-accent py-2 px-2 rounded font-bold text-xs uppercase tracking-wider hover:bg-accent hover:text-black transition-colors flex items-center justify-center gap-1.5"
                            onclick={() => openFile(f.filename)}
                        >
                            <i class="fa-solid fa-code text-xs"></i> Éditer
                        </button>
                        <button
                            class="bg-[#151620] border border-[#2a2c3d] text-accent hover:border-accent hover:bg-accent hover:text-black py-2 px-3 rounded font-bold text-xs uppercase tracking-wider transition-all flex items-center justify-center gap-1.5 shrink-0"
                            title="Télécharger {f.filename} (.gml)"
                            onclick={() => downloadFile(f.filename)}
                        >
                            <i class="fa-solid fa-download text-xs"></i>
                            <span>.gml</span>
                        </button>
                    </div>
                </div>
            {/each}
        </div>
    {/if}
</div>
