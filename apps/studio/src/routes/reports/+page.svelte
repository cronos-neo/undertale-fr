<script lang="ts">
    import { onMount } from "svelte";
    import { base } from "$app/paths";
    import { globalState } from "$lib/state/global.svelte";
    import { fetchWithAuth } from "$lib/services/api";
    import "./reports.css";

    import ReportList from "$lib/components/reports/ReportList.svelte";
    import SuggestionList from "$lib/components/reports/SuggestionList.svelte";
    import DialogueTagsList from "$lib/components/reports/DialogueTagsList.svelte";
    import ReportModal from "$lib/components/reports/ReportModal.svelte";

    let activeTab: "reports" | "suggestions" | "dialogues" = $state("reports");
    let filter: "all" | "open" | "resolved" = $state("all");
    let search = $state("");

    let reports: any[] = $state([]);
    let suggestions: any[] = $state([]);
    let loading = $state(true);

    let selectedItem: any = $state(null);
    let viewType: "report" | "suggestion" | null = $state(null);
    let modalOpen = $state(false);

    let isAdmin = $derived(globalState.user?.role === "admin");

    let derivedReports = $derived(
        reports.filter((r) => {
            if (filter === "open" && r.status !== "open") return false;
            if (filter === "resolved" && r.status === "open") return false;
            if (search) {
                const s = search.toLowerCase();
                return (
                    (r.description || "").toLowerCase().includes(s) ||
                    (r.file || "").toLowerCase().includes(s) ||
                    (r.reportedBy || "").toLowerCase().includes(s)
                );
            }
            return true;
        }),
    );

    let derivedSuggestions = $derived(
        suggestions.filter((s) => {
            if (!search) return true;
            const q = search.toLowerCase();
            return (
                (s.filename || "").toLowerCase().includes(q) ||
                (s.suggestedBy || "").toLowerCase().includes(q) ||
                (s.newContent || s.content || "").toLowerCase().includes(q) ||
                (s.oldContent || s.originalContent || "").toLowerCase().includes(q)
            );
        }),
    );

    let taggedDialogues = $derived(
        reports.filter((r) => r.tags && r.tags.length > 0),
    );

    onMount(async () => {
        await fetchData();
    });

    async function fetchData() {
        loading = true;
        try {
            const [repRes, sugRes] = await Promise.all([
                fetchWithAuth("/api/reports"),
                fetchWithAuth("/api/suggestions"),
            ]);

            if (repRes.ok) reports = await repRes.json();
            if (sugRes.ok) suggestions = await sugRes.json();

            // Sort by latest first if not already sorted
            reports.sort(
                (a, b) =>
                    new Date(b.timestamp || b.createdAt).getTime() -
                    new Date(a.timestamp || a.createdAt).getTime(),
            );
            suggestions.sort(
                (a, b) =>
                    new Date(b.timestamp || b.createdAt).getTime() -
                    new Date(a.timestamp || a.createdAt).getTime(),
            );
        } catch (e) {
            console.error("Failed to load generic reports/suggestions data", e);
        } finally {
            loading = false;
        }
    }

    function switchTab(tab: any) {
        activeTab = tab;
    }

    function switchFilter(f: any) {
        filter = f;
    }

    // Modal Operations
    function openReportModal(report: any) {
        selectedItem = report;
        viewType = "report";
        modalOpen = true;
    }

    function openSuggestionModal(sug: any) {
        selectedItem = sug;
        viewType = "suggestion";
        modalOpen = true;
    }

    function closeModal() {
        modalOpen = false;
        selectedItem = null;
        viewType = null;
    }

    async function resolveReport(id: string) {
        if (!isAdmin) return;
        try {
            const res = await fetchWithAuth("/api/reports/update", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({
                    id,
                    status: "resolved",
                    resolution: "resolved via web UI",
                }),
            });
            if (res.ok) {
                reports = reports.map((r) =>
                    r.id === id ? { ...r, status: "resolved" } : r,
                );
                closeModal();
            }
        } catch (e) {
            console.error(e);
        }
    }

    async function approveSuggestion(id: number) {
        if (!isAdmin) return;
        try {
            const res = await fetchWithAuth(`/api/suggestions/${id}/approve`, {
                method: "POST",
            });
            if (res.ok) {
                suggestions = suggestions.filter((s) => s.id !== id);
                closeModal();
            }
        } catch (e) {
            console.error(e);
        }
    }

    async function rejectSuggestion(id: number) {
        if (!isAdmin) return;
        try {
            const res = await fetchWithAuth(`/api/suggestions/${id}/reject`, {
                method: "POST",
            });
            if (res.ok) {
                suggestions = suggestions.filter((s) => s.id !== id);
                closeModal();
            }
        } catch (e) {
            console.error(e);
        }
    }
</script>

<div class="reports-page-wrapper w-full flex-1">
    <header class="top-header">
        <div class="header-nav-bar" style="margin-bottom: 20px; display: flex; align-items: center; justify-content: space-between;">
            <a href={`${base}/`} class="back-btn">
                <i class="fa-solid fa-arrow-left mr-2"></i> RETOUR AU STUDIO
            </a>
            <div style="display: flex; gap: 15px;">
                <a href={`${base}/translate`} class="back-btn" style="border-color: #ffff00; color: #ffff00;">
                    <i class="fa-solid fa-language mr-2"></i> OUTIL TRADUCTION
                </a>
                <a href={`${base}/history`} class="back-btn" style="border-color: #aaa; color: #aaa;">
                    <i class="fa-solid fa-clock-rotate-left mr-2"></i> HISTORIQUE
                </a>
            </div>
        </div>
        <div class="header-content">
            <div class="header-left-group">
                <div class="flex items-center gap-3">
                    <span class="text-[#ff1111] text-xl">❤</span>
                    <h1 class="text-xl text-accent font-pixel font-bold tracking-wider">CENTRE DE CONTRÔLE</h1>
                </div>
                <div class="tabs">
                    <button class="tab {activeTab === 'reports' ? 'active' : ''}" onclick={() => switchTab("reports")} >
                        <i class="fa-solid fa-bug text-xs"></i>
                        <span>SIGNALEMENTS ({reports.length})</span>
                    </button>
                    <button class="tab {activeTab === 'suggestions' ? 'active' : ''}" onclick={() => switchTab("suggestions")} >
                        <i class="fa-solid fa-lightbulb text-xs"></i>
                        <span>SUGGESTIONS ({suggestions.length})</span>
                    </button>
                    <button class="tab {activeTab === 'dialogues' ? 'active' : ''}" onclick={() => switchTab("dialogues")} >
                        <i class="fa-solid fa-comments text-xs"></i>
                        <span>DIALOGUES ({taggedDialogues.length})</span>
                    </button>
                </div>
            </div>

            <div class="header-controls">
                {#if activeTab === "reports"}
                    <div class="filters-wrapper">
                        <button class="filter-btn {filter === 'all' ? 'active' : ''}" onclick={() => switchFilter("all")}>Tous</button
                        >
                        <button class="filter-btn {filter === 'open' ? 'active' : ''}" onclick={() => switchFilter("open")}>Ouverts</button
                        >
                        <button class="filter-btn {filter === 'resolved' ? 'active' : ''}" onclick={() => switchFilter("resolved")}>Résolus</button
                        >
                    </div>
                {/if}

                <div class="search-box">
                    <i class="fa-solid fa-magnifying-glass text-[#666] text-xs"></i>
                    <input type="text" bind:value={search} placeholder="Rechercher..." />
                </div>
            </div>
        </div>

        <div class="header-stats">
            <div class="stat-pill">
                <span class="stat-val" >{reports.filter((r) => r.status === "open").length}</span
                >
                <span class="stat-lbl">Signalements Ouverts</span>
            </div>
            <div class="stat-pill">
                <span class="stat-val">{suggestions.length}</span>
                <span class="stat-lbl">Suggestions en attente</span>
            </div>
        </div>
    </header>

    <div class="main-content">
        {#if loading}
            <div class="empty-state">
                <i class="fa-solid fa-spinner fa-spin text-2xl text-accent"></i>
                <span>CHARGEMENT...</span>
            </div>
        {:else}
            {#if activeTab === "reports"}
                <ReportList {derivedReports} {openReportModal} />
            {/if}

            {#if activeTab === "suggestions"}
                <SuggestionList
                    suggestions={derivedSuggestions}
                    {isAdmin}
                    {openSuggestionModal}
                    {approveSuggestion}
                    {rejectSuggestion}
                />
            {/if}

            {#if activeTab === "dialogues"}
                <DialogueTagsList {taggedDialogues} />
            {/if}
        {/if}
    </div>
</div>

<ReportModal
    {modalOpen}
    {selectedItem}
    {viewType}
    {isAdmin}
    {closeModal}
    {resolveReport}
    {approveSuggestion}
    {rejectSuggestion}
/>
