<script lang="ts">
    import { base } from "$app/paths";
    import UtBox from "./UtBox.svelte";
    import { globalState } from "$lib/state/global.svelte";

    let {
        id = "",
        data = null,
        block = null,
        bubbleIndex = -1,
        isSelected = false,
        onSelect = () => {},
        isTagOnly = false, // Added prop
        hideEmptyRows = false, // Added prop
    } = $props();

    function getSpriteUrl(d: any) {
        if (d?.sprite) return `${base}/sprites/${d.sprite}`;
        if (d?.metadata?.sprite_url) {
            const file = d.metadata.sprite_url.split("/").pop();
            return `${base}/sprites/${file}`;
        }
        return null;
    }

    // Derived state for hiding the bubble
    let shouldHideBubble = $derived(
        (hideEmptyRows && isTagOnly) || // Hide if isTagOnly
            (hideEmptyRows &&
                !data?.content?.trim() &&
                !data?.englishContent?.trim()),
    );
</script>

<!-- svelte-ignore a11y_click_events_have_key_events -->
<!-- svelte-ignore a11y_no_static_element_interactions -->
{#if !shouldHideBubble}
    <!-- svelte-ignore a11y_no_static_element_interactions -->
    <!-- svelte-ignore a11y_click_events_have_key_events -->
    <div
        {id}
        class="w-full h-[135px] mb-[20px] xl:mb-[10px] opacity-80 transition-all duration-200 cursor-pointer relative group flex justify-center hover:opacity-100"
        class:!opacity-100={isSelected}
        class:scale-[1.02]={isSelected}
        onclick={() => onSelect(id)}
        oncontextmenu={(e) => {
            e.preventDefault();
            onSelect(id);
            // Dispatch to global state for context menu positioning
            globalState.contextMenu = {
                x: e.pageX,
                y: e.pageY,
                bubbleId: id,
                block: block,
                bubbleIndex: bubbleIndex,
                isOpen: true,
            };
        }}
    >
        {#if data?.validated === true}
            <div class="absolute top-2 left-[5%] z-20 bg-[#0d1810] border border-[#2d6a4f] text-[#52b788] px-2 py-0.5 rounded text-[10px] font-pixel tracking-wider flex items-center gap-1.5 shadow-sm select-none">
                <i class="fa-solid fa-check text-[9px]"></i>
                <span>VALIDÉ</span>
            </div>
        {/if}
        <div class="flex flex-row gap-8 justify-center items-start transform scale-[0.7] xl:scale-[0.75] origin-top w-full pointer-events-none group-hover:pointer-events-auto">
            <!-- Version Française (Gauche) -->
            <UtBox
                label="Traduction (Français)"
                spriteUrl={getSpriteUrl(data)}
            text={data?.content || ""}
            isYellow={data?.metadata?.has_yellow}
            isRed={data?.metadata?.has_red}
            bubbleSprite={data?.bubbleSprite ||
                data?.bubble?.bubbleSprite ||
                data?.metadata?.bubbleSprite}
        />

        <!-- Version Originale (Anglais) (Droite) -->
        <UtBox
            label="Original (Anglais)"
            spriteUrl={getSpriteUrl(data)}
            text={data?.englishContent || ""}
            isYellow={false}
            isRed={false}
            bubbleSprite={data?.bubbleSprite ||
                data?.bubble?.bubbleSprite ||
                data?.metadata?.bubbleSprite}
        />
        </div>
    </div>
{/if}
