<script lang="ts">
    import { onMount } from "svelte";
    import { base } from "$app/paths";
    import { goto } from "$app/navigation";
    import { fetchWithAuth } from "$lib/services/api";
    import GuideTab from "$lib/components/resources/GuideTab.svelte";
    import FilesTab from "$lib/components/resources/FilesTab.svelte";
    import ApiTab from "$lib/components/resources/ApiTab.svelte";
    import CodeViewer from "$lib/components/resources/CodeViewer.svelte";

    let activeTab: string = $state("files");
    let stats: any = $state(null);
    let allFiles: any[] = $state([]);
    let exportedFiles: string[] = $state([]);
    let error: string | null = $state(null);

    let showViewer: boolean = $state(false);
    let viewerTitle: string = $state("");
    let viewerLines: string[] = $state([]);
    let historyList: any[] = $state([]);
    let loadingViewer: boolean = $state(false);

    // Derived states to handle progress safely
    let percentComplete = $derived(
        stats && stats.percentComplete !== undefined
            ? stats.percentComplete
            : 0,
    );
    let totalLines = $derived(
        stats && stats.totalLines
            ? stats.totalLines.toLocaleString("fr-FR")
            : "0",
    );
    let translatedDialogues = $derived(
        stats && stats.translatedDialogues
            ? stats.translatedDialogues.toLocaleString("fr-FR")
            : "0",
    );
    let untranslatedDialogues = $derived(
        stats && stats.untranslatedDialogues
            ? stats.untranslatedDialogues.toLocaleString("fr-FR")
            : "0",
    );
    let totalDialogues = $derived(
        stats && stats.totalDialogues
            ? stats.totalDialogues.toLocaleString("fr-FR")
            : "0",
    );

    onMount(async () => {
        try {
            if (typeof localStorage !== "undefined") {
                exportedFiles = JSON.parse(
                    localStorage.getItem("neo_uty_exported_files") || "[]",
                );
            }
            const res = await fetchWithAuth("/api/stats");
            stats = await res.json();
            if (stats && stats.files) {
                allFiles = stats.files;
            }
        } catch (e: any) {
            error = e.message;
        }
    });

    function switchTab(name: string) {
        activeTab = name;
    }

    function markAsExported(filename: string) {
        if (!exportedFiles.includes(filename)) {
            exportedFiles = [...exportedFiles, filename];
            if (typeof localStorage !== "undefined") {
                localStorage.setItem(
                    "neo_uty_exported_files",
                    JSON.stringify(exportedFiles),
                );
            }
        }
    }

    async function viewFile(name: string) {
        viewerTitle = name;
        showViewer = true;
        viewerLines = ["Chargement..."];
        historyList = [];
        loadingViewer = true;

        try {
            const res = await fetchWithAuth(`/api/files/${name}/raw`);
            const data = await res.json();
            if (data.error) throw new Error(data.error);

            if (typeof window !== "undefined") {
                (window as any).currentFileContent = data.content;
            }

            viewerLines = data.content.split("\n");

            const histRes = await fetchWithAuth("/api/history");
            const histData = await histRes.json();
            historyList = histData.filter(
                (h: any) => h.filename === name || h.filename.includes(name),
            );
        } catch (e: any) {
            viewerLines = [
                `<div style="padding:20px; color:#ff6b6b;">Erreur: ${e.message}</div>`,
            ];
        } finally {
            loadingViewer = false;
        }
    }

    function closeViewer() {
        showViewer = false;
    }

    function openFile(name: string) {
        markAsExported(name);
        goto(`${base}/translate?file=${encodeURIComponent(name)}`);
    }

    async function downloadFile(name: string) {
        try {
            const res = await fetchWithAuth(`/api/files/${name}/raw`);
            const data = await res.json();
            if (data.error) throw new Error(data.error);

            const blob = new Blob([data.content], { type: "text/plain" });
            const url = URL.createObjectURL(blob);
            const a = document.createElement("a");
            a.href = url;
            a.download = name;
            document.body.appendChild(a);
            a.click();
            document.body.removeChild(a);
            URL.revokeObjectURL(url);
        } catch (e: any) {
            alert("Erreur de téléchargement: " + e.message);
        }
    }
</script>

<svelte:head>
    <title>Ressources - Studio UTy</title>
</svelte:head>

<div class="font-inter text-[#ccc] min-h-screen w-full overflow-y-auto custom-scrollbar relative bg-[#050505]" >
    <!-- Background Grid -->
    <div class="fixed inset-0 bg-[linear-gradient(rgba(255,255,255,0.03)_1px,transparent_1px),linear-gradient(90deg,rgba(255,255,255,0.03)_1px,transparent_1px)] bg-size-[40px_40px] pointer-events-none" ></div>

    <div class="relative z-10 max-w-[1200px] mx-auto p-8">
        <header class="flex items-center gap-6 mb-12 border-b border-[#222] pb-6" >
            <a
                href={`${base}/`}
                class="flex items-center gap-2 text-[#888] hover:text-white transition-colors bg-[rgba(255,255,255,0.05)] px-4 py-2 rounded-lg hover:bg-[rgba(255,255,255,0.1)]"
            >
                <i class="fa-solid fa-arrow-left"></i> Retour
            </a>
            <h1 class="font-pixel text-3xl text-white m-0 tracking-widest drop-shadow-[0_0_10px_rgba(255,255,255,0.1)]" >
                RESSOURCES
            </h1>
        </header>

        <nav class="flex flex-wrap gap-4 mb-10">
            <button
                class="px-6 py-3 rounded-lg font-pixel text-xs tracking-widest uppercase transition-all duration-300 border {activeTab ===
                'files'
                    ? 'bg-accent text-black border-accent shadow-[0_0_15px_rgba(255,255,0,0.3)]'
                    : 'bg-[rgba(20,20,25,0.6)] text-[#888] border-[#333] hover:border-[#666] hover:text-white'}"
                onclick={() => switchTab("files")}
            >
                <i class="fa-solid fa-folder-open mr-2"></i> Fichiers
            </button>
            <button
                class="px-6 py-3 rounded-lg font-pixel text-xs tracking-widest uppercase transition-all duration-300 border {activeTab ===
                'api'
                    ? 'bg-accent text-black border-accent shadow-[0_0_15px_rgba(255,255,0,0.3)]'
                    : 'bg-[rgba(20,20,25,0.6)] text-[#888] border-[#333] hover:border-[#666] hover:text-white'}"
                onclick={() => switchTab("api")}
            >
                <i class="fa-solid fa-code mr-2"></i> API
            </button>
        </nav>

        <main class="content">
            {#if activeTab === "files"}
                <FilesTab
                    {allFiles}
                    {exportedFiles}
                    {openFile}
                    {viewFile}
                    {downloadFile}
                />
            {/if}

            {#if activeTab === "api"}
                <ApiTab />
            {/if}
        </main>

        <CodeViewer
            {showViewer}
            {viewerTitle}
            {viewerLines}
            {historyList}
            {loadingViewer}
            {closeViewer}
            {markAsExported}
        />
    </div>
</div>

<style> </style>
