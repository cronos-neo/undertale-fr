<script lang="ts">
    interface Props {
        spriteUrl?: string | null;
        text?: string;
        isYellow?: boolean;
        isRed?: boolean;
        label?: string;
        bubbleSprite?: string | null;
    }

    let {
        spriteUrl = null,
        text = "",
        isYellow = false,
        isRed = false,
        label = "",
        bubbleSprite = null,
    }: Props = $props();

    function fmt(rawText: string) {
        if (!rawText) return "";
        let s = rawText;

        s = s.replace(/"\s*\+\s*string\([^)]+\)\s*\+\s*"/g, "[V]");
        s = s.replace(/"\s*\+\s*[a-zA-Z0-9_.\[\]()]+\s*\+\s*"/g, "[V]");
        s = s.replace(/"\s*\+\s*string\([^)]+\)/g, "[V]");
        s = s.replace(/"\s*\+\s*[a-zA-Z0-9_.\[\]()]+/g, "[V]");

        s = s.replace(/&/g, "\n");
        s = s.replace(/\\\[[A-Za-z0-9_]+\]/g, "");
        s = s.replace(/\\[A-Za-z]\w?/g, ""); // Catch all \A, \E, \J, \B, \F tags
        s = s.replace(/\\[0-9]\*?/g, ""); // Catch \5* etc.
        s = s.replace(/\\z\d?/g, "");
        s = s.replace(/\\TS?/g, "");
        s = s.replace(/\\S\d?/g, "");
        s = s.replace(/\\W/g, "");
        s = s.replace(/\^\d+/g, "");
        s = s.replace(/\\\^[0-9]?/g, "");
        s = s.replace(/\\\^/g, "");
        s = s.replace(/\\R\d*/g, "");
        s = s.replace(/\\M[0-9]?/g, "");
        s = s.replace(/\\C\d/g, "");
        s = s.replace(/\\\*/g, "*");
        s = s.replace(/\/%+/g, "");
        s = s.replace(/\/\^+/g, "");
        s = s.replace(/%%+$/, "");
        s = s.replace(/\//g, "");
        return s.trim();
    }

    let formattedText = $derived(fmt(text));
    
    // Auto-detect dialogue box (black background/white border) if text starts with '*'
    let effectiveBubbleSprite = $derived(
        (text && /^[\\/]*[a-zA-Z0-9]*\*/.test(text.trim())) ? null : bubbleSprite
    );

    let bubbleClass = $derived(
        effectiveBubbleSprite ? `speech-bubble ${effectiveBubbleSprite.replace(/\.(png|webp)$/, "")}` : "",
    );

    let isChara = $derived(
        spriteUrl?.toLowerCase().includes("chara") ||
            (effectiveBubbleSprite && effectiveBubbleSprite.toLowerCase().includes("chara")),
    );
    let isClover = $derived(
        spriteUrl?.toLowerCase().includes("clover") ||
            (effectiveBubbleSprite && effectiveBubbleSprite.toLowerCase().includes("clover")),
    );

    let isRedFinal = $derived(isRed || isChara);
    let isYellowFinal = $derived(isYellow || isClover);
</script>

<div class="flex flex-col items-center min-w-[450px] max-w-[800px]">
    {#if label}
        <div class="text-[0.7rem] text-[#666] uppercase tracking-[1px] mb-2 font-semibold" >
            {label}
        </div>
    {/if}

    <div class="ut-box w-[576px] h-[150px] {effectiveBubbleSprite ? 'bg-transparent' : 'bg-black'} border-[6px] border-white flex shadow-[0_0_0_1px_#000] overflow-visible p-0 relative box-content {bubbleClass}" >
        {#if spriteUrl}
            <div class="absolute left-2.5 top-2.5 w-[104px] h-[104px] bg-cover bg-no-repeat bg-[0_0] z-10 rendering-pixelated" style="background-image: url('{spriteUrl}'); image-rendering: pixelated;" ></div>
        {/if}

        <div
            class="ut-box-text absolute top-[30px] z-20"
            class:left-[140px]={spriteUrl}
            class:w-[430px]={spriteUrl}
            class:left-[25px]={!spriteUrl && !effectiveBubbleSprite}
            class:w-[calc(100%-50px)]={!spriteUrl && !effectiveBubbleSprite}
            class:left-[55px]={!spriteUrl && effectiveBubbleSprite}
            class:w-[calc(100%-90px)]={!spriteUrl && effectiveBubbleSprite}
        >
            <div
                class="pixel-font text-[24px] leading-[34px] tracking-[0.5px] whitespace-pre-wrap break-normal select-none"
                style="font-family: 'Determination', monospace !important;"
                class:text-[#ffff00]={isYellowFinal}
                class:text-[#ff0000]={isRedFinal}
                class:text-white={!isYellowFinal && !isRedFinal}
            >
                {formattedText}
            </div>
        </div>
    </div>
</div>
