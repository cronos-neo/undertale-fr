<script lang="ts">
    import { fade, fly } from "svelte/transition";
    import { quintOut } from "svelte/easing";

    import type { Snippet } from "svelte";

    interface Props {
        isOpen?: boolean;
        onClose?: () => void;
        children: Snippet;
        title?: string;
        isWide?: boolean;
        hideHeader?: boolean;
        noScroll?: boolean;
    }

    let {
        isOpen = false,
        onClose = () => {},
        children,
        title = "",
        isWide = false,
        hideHeader = false,
        noScroll = false,
    }: Props = $props();
</script>

{#if isOpen}
    <!-- svelte-ignore a11y_click_events_have_key_events -->
    <!-- svelte-ignore a11y_no_static_element_interactions -->
    <div
        class="fixed inset-0 bg-black/80 z-[1000] flex justify-center items-center backdrop-blur-sm p-4"
        transition:fade={{ duration: 200 }}
        onclick={(e) => {
            if (e.target === e.currentTarget) onClose();
        }}
    >
        <div
            class="bg-[#0b0c12] border-4 border-white rounded-none {isWide
                ? 'w-[95vw] max-w-[1500px]'
                : 'w-full max-w-[850px]'} max-h-[90vh] flex flex-col shadow-[0_0_50px_rgba(0,0,0,0.95)] overflow-hidden scale-100 relative text-white"
            transition:fly={{ y: 15, duration: 300, easing: quintOut }}
        >
            {#if !hideHeader}
                <div class="bg-black border-b-4 border-white p-5 flex justify-between items-center relative" >
                    <div class="flex items-center gap-3">
                        <span class="text-accent text-xl select-none">♥</span>
                        <h2 class="text-white text-base m-0 font-pixel tracking-[2px] uppercase font-bold" >
                            {title}
                        </h2>
                    </div>
                    <button aria-label="Close" class="px-3 py-1 bg-transparent border-2 border-white text-white font-pixel text-xs hover:bg-white hover:text-black transition-colors cursor-pointer" onclick={onClose} >
                        [ ✕ ]
                    </button>
                </div>
            {:else}
                <button
                    aria-label="Close"
                    class="absolute top-4 right-4 z-50 px-3 py-1 bg-black border-2 border-white text-white font-pixel text-xs hover:bg-white hover:text-black transition-colors cursor-pointer shadow-xl"
                    onclick={onClose}
                >
                    [ ✕ ]
                </button>
            {/if}

            <div class="p-5 flex-1 bg-[#0e0f18] {noScroll ? 'overflow-hidden flex flex-col' : 'overflow-y-auto custom-scrollbar'}" >
                {@render children()}
            </div>
        </div>
    </div>
{/if}
