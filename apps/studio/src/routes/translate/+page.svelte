<script lang="ts">
    import { onMount } from "svelte";
    import TranslateSidebar from "$lib/components/TranslateSidebar.svelte";
    import TranslateEditor from "$lib/components/TranslateEditor.svelte";
    import ContextMenu from "$lib/components/ContextMenu.svelte";
    import { globalState } from "$lib/state/global.svelte";
    import { api, fetchWithAuth } from "$lib/services/api";

    onMount(async () => {
        try {
            if (!globalState.blocks || globalState.blocks.length === 0) {
                const res = await fetchWithAuth("/api/data");
                const data = await res.json();
                globalState.blocks = data.blocks;
            }

            if (!globalState.stats) {
                const statsData = await api.getFiles();
                if (statsData && statsData.files) {
                    globalState.stats = statsData;
                    globalState.files = statsData.files;
                }
            }

            // Check URL query parameters for deep linking
            if (typeof window !== "undefined") {
                const params = new URLSearchParams(window.location.search);
                const fileParam = params.get("file");
                const lineParam = params.get("line");
                const bubbleIdxParam = params.get("bubble");
                const bubbleIdParam = params.get("id");

                if (fileParam && globalState.blocks) {
                    const block = globalState.blocks.find(
                        (b: any) =>
                            b.filename === fileParam ||
                            b.filename.replace(/\.gml$/i, "") ===
                                fileParam.replace(/\.gml$/i, ""),
                    );
                    if (block && block.bubbles && block.bubbles.length > 0) {
                        let idx = 0;
                        if (lineParam !== null) {
                            const targetLine = parseInt(lineParam, 10);
                            if (!isNaN(targetLine)) {
                                const byLine = block.bubbles.findIndex((b: any) => b.lineIndex === targetLine);
                                if (byLine !== -1) idx = byLine;
                            }
                        } else if (bubbleIdxParam !== null) {
                            const parsed = parseInt(bubbleIdxParam, 10);
                            if (!isNaN(parsed)) {
                                const byLine = block.bubbles.findIndex((b: any) => b.lineIndex === parsed);
                                if (byLine !== -1) idx = byLine;
                                else if (parsed >= 0 && parsed < block.bubbles.length) idx = parsed;
                            }
                        } else if (bubbleIdParam) {
                            const foundIdx = block.bubbles.findIndex(
                                (_: any, i: number) =>
                                    `${block.id}-bub-${i}` === bubbleIdParam,
                            );
                            if (foundIdx !== -1) idx = foundIdx;
                        }
                        globalState.activeTranslationItem = {
                            block,
                            bubbleIndex: idx,
                            bubble: block.bubbles[idx],
                        };
                    }
                }
            }
        } catch (e) {
            console.error("Failed to load blocks for translate tool", e);
        }
    });
</script>

<div class="flex flex-row w-full h-screen bg-[#050505] text-[#ccc] overflow-hidden" >
    <TranslateSidebar />
    <TranslateEditor />
    <ContextMenu />
</div>
