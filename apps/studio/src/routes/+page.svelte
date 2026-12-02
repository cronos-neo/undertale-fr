<script lang="ts">
    import { onMount } from "svelte";
    import { base } from "$app/paths";
    import Sidebar from "$lib/components/Sidebar.svelte";
    import Stage from "$lib/components/Stage.svelte";
    import Hero from "$lib/components/Hero.svelte";
    import ResultGrid from "$lib/components/ResultGrid.svelte";
    import EditorModal from "$lib/components/EditorModal.svelte";
    import ContextMenu from "$lib/components/ContextMenu.svelte";
    import ProfileModal from "$lib/components/ProfileModal.svelte";
    import { globalState } from "$lib/state/global.svelte";

    let isProfileModalOpen = $state(false);
    let currentUser = $derived(globalState.user?.name || "");

    import { page } from "$app/stores";
    import { goto } from "$app/navigation";
    import { fetchWithAuth } from "$lib/services/api";

    function closeEditorModal() {
        globalState.isEditorModalOpen = false;
    }

    onMount(async () => {
        try {
            // Read query parameters to initialize state
            const urlParams = $page.url.searchParams;
            if (urlParams.has("room"))
                globalState.heroRoomFilter = urlParams.get("room") || "all";
            if (urlParams.has("file"))
                globalState.heroFileFilter = urlParams.get("file") || "all";
            if (urlParams.has("filter"))
                globalState.activeFilter = urlParams.get("filter") || "all";
            if (urlParams.has("q"))
                globalState.searchQuery = urlParams.get("q") || "";

            // Pre-fetch all blocks for global search
            const res = await fetchWithAuth("/api/data");
            const data = await res.json();
            globalState.blocks = data.blocks || [];
        } catch (e) {
            console.error("Failed to load blocks for global search", e);
        }
    });

    // Passively update URL when globalState Search/Filters change
    $effect(() => {
        let q = new URLSearchParams();
        if (globalState.heroRoomFilter !== "all")
            q.set("room", globalState.heroRoomFilter);
        if (globalState.heroFileFilter !== "all")
            q.set("file", globalState.heroFileFilter);
        if (globalState.activeFilter !== "all")
            q.set("filter", globalState.activeFilter);
        if (globalState.searchQuery.trim() !== "")
            q.set("q", globalState.searchQuery);

        const newUrl = `${base}/?${q.toString()}`;
        // Only update if it actually changed to prevent infinite loops / history spam
        if (newUrl !== `${base}/?${$page.url.searchParams.toString()}`) {
            goto(newUrl, {
                replaceState: true,
                noScroll: true,
                keepFocus: true,
            });
        }
    });

    function handleGridSelect(block: any, bubbleIndex: number) {
        globalState.currentFile = block.filename;
        globalState.activeBubbleId = `${block.id}-bub-${bubbleIndex}`;
    }
</script>

<div class="flex flex-row w-full h-full relative">
    <Sidebar />
    <Stage>
        <Hero />
        <ResultGrid onselect={handleGridSelect} />
    </Stage>
    <EditorModal isOpen={globalState.isEditorModalOpen} onClose={closeEditorModal} />
    <ContextMenu />

    {#if currentUser}
        <!-- Top Right User Profile Widget -->
        <div class="absolute top-4 right-6 flex items-center gap-2 z-50">
            <!-- svelte-ignore a11y_click_events_have_key_events -->
            <!-- svelte-ignore a11y_no_static_element_interactions -->
            <div
                class="flex items-center gap-3 bg-[rgba(10,10,15,0.8)] backdrop-blur-md border border-[rgba(255,255,255,0.1)] p-2 pr-4 rounded-full cursor-pointer hover:bg-[rgba(20,20,30,0.9)] hover:border-accent hover:shadow-[0_0_15px_rgba(255,255,0,0.15)] transition-all group"
                onclick={() => (isProfileModalOpen = true)}
            >
                <div class="w-10 h-10 rounded-full overflow-hidden border-2 border-transparent group-hover:border-accent transition-colors bg-[#111]" >
                    <img
                        src={`${base}/avatars/${currentUser.toLowerCase()}.webp`}
                        onerror={(e) => {
                            if (e.currentTarget instanceof HTMLImageElement) {
                                e.currentTarget.src = `${base}/avatars/ico.webp`;
                            }
                        }}
                        alt={currentUser}
                        class="w-full h-full object-cover"
                    />
                </div>
                <div class="flex flex-col">
                    <span class="text-[0.65rem] text-[#888] tracking-[1px] uppercase font-bold leading-none mb-1" >Traducteur</span
                    >
                    <span class="text-[0.85rem] text-white font-bold tracking-[1px] leading-none group-hover:text-accent transition-colors" >{currentUser}</span
                    >
                </div>
            </div>

            <!-- Logout Button -->
            <button
                class="w-10 h-10 flex items-center justify-center rounded-full bg-[rgba(10,10,15,0.8)] backdrop-blur-md border border-[rgba(255,255,255,0.1)] text-[#888] hover:text-[#ff4d4d] hover:border-[#ff4d4d] hover:bg-[rgba(20,20,30,0.9)] transition-colors shadow-sm"
                onclick={() => {
                    localStorage.removeItem("user");
                    window.location.href = "/login";
                }}
                title="Se déconnecter"
                aria-label="Se déconnecter"
            >
                <i class="fa-solid fa-power-off"></i>
            </button>
        </div>
    {/if}

    <ProfileModal
        isOpen={isProfileModalOpen}
        onClose={() => (isProfileModalOpen = false)}
        {currentUser}
    />
</div>
