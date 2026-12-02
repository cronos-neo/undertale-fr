<script lang="ts">
    import { toastState } from "$lib/state/toast.svelte";
    import { fly } from "svelte/transition";
</script>

{#if toastState.visible}
    <div
        in:fly={{ y: -50, duration: 300 }}
        out:fly={{ y: -50, duration: 300 }}
        class="fixed top-6 left-1/2 -translate-x-1/2 z-9999 px-8 py-4 rounded-xl shadow-[0_15px_50px_rgba(0,0,0,0.8)] border border-[#ffffff15] flex items-center gap-4 bg-[#0a0a0a]"
        class:text-[#4CAF50]={toastState.type === 'success'}
        class:text-[#ff4d4d]={toastState.type === 'error'}
        class:text-[#4da6ff]={toastState.type === 'info'}
    >
        {#if toastState.type === 'success'}
            <i class="fa-solid fa-circle-check text-xl"></i>
        {:else if toastState.type === 'error'}
            <i class="fa-solid fa-circle-xmark text-xl"></i>
        {:else}
            <i class="fa-solid fa-circle-info text-xl"></i>
        {/if}
        <span class="font-pixel text-[0.8rem] tracking-widest uppercase opacity-90">
            {toastState.message}
        </span>
    </div>
{/if}
