<script lang="ts">
    import { onMount } from "svelte";
    import { base } from "$app/paths";
    import { globalState } from "$lib/state/global.svelte";
    import { fetchWithAuth } from "$lib/services/api";

    let allHistory: any[] = $state([]);
    let currentUser = $state("");
    let canRestore = $derived(globalState.user?.role === "admin");
    let errorMsg = $state("");
    let isLoading = $state(true);

    let confirmModalOpen = $state(false);
    let pendingRestore: any = $state(null);
    let toastMsg = $state("");

    const avatars: Record<string, string> = {
        Cronos: `${base}/avatars/cronos.webp`,
        Anhtna: `${base}/avatars/anhtna.webp`,
    };

    onMount(async () => {
        try {
            const res = await fetchWithAuth("/api/history");
            const data = await res.json();
            allHistory = Array.isArray(data) ? data : [];
        } catch (e: any) {
            errorMsg = e.message;
        } finally {
            isLoading = false;
        }
    });

    let entries = $derived(
        currentUser
            ? allHistory.filter((e) => e.modifiedBy === currentUser)
            : allHistory,
    );

    function selectUser(user: string) {
        currentUser = user;
    }

    function escapeHtml(raw: string): string {
        return raw
            .replace(/&/g, "&amp;")
            .replace(/</g, "&lt;")
            .replace(/>/g, "&gt;")
            .replace(/"/g, "&quot;")
            .replace(/'/g, "&#39;");
    }

    function formatText(text: string) {
        if (!text) return '<span style="color:#444">(vide)</span>';
        const escaped = escapeHtml(text);
        return escaped
            .replace(/&amp;/g, "<br>")
            .replace(/\\E./g, "")
            .replace(/\^./g, "")
            .replace(/\/%%?/g, "")
            .replace(/\//g, "");
    }

    function requestRestore(entry: any, mod: any) {
        pendingRestore = { entry, mod };
        confirmModalOpen = true;
    }

    function closeConfirmModal() {
        confirmModalOpen = false;
        pendingRestore = null;
    }

    async function executeRestore() {
        if (!pendingRestore) return;
        const { entry, mod } = pendingRestore;

        try {
            const saveRes = await fetchWithAuth("/api/save", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({
                    filename: entry.filename,
                    lineIndex: Number(mod.lineIndex),
                    content: mod.oldContent ?? "",
                    source: "restore",
                }),
            });
            if (!saveRes.ok) {
                const err = await saveRes.json().catch(() => ({}));
                throw new Error(err.error || "Restauration échouée");
            }

            showToast("Ligne restaurée !");

            const res = await fetchWithAuth("/api/history");
            const refreshed = await res.json();
            allHistory = Array.isArray(refreshed) ? refreshed : allHistory;
        } catch (e: any) {
            alert("Erreur: " + e.message);
        } finally {
            closeConfirmModal();
        }
    }

    function showToast(msg: string) {
        toastMsg = msg;
        setTimeout(() => (toastMsg = ""), 2500);
    }

    function downloadVF() {
        window.location.href = `${base}/api/files/download-all`;
    }
</script>

<div class="h-full w-full bg-[#050505] overflow-y-auto px-10 py-8 custom-scrollbar relative" style="background-image: radial-gradient(#111 1px, transparent 1px); background-size: 20px 20px;" >
    <!-- Top Bar -->
    <div class="flex justify-between items-center mb-8">
        <a
            href={`${base}/`}
            class="inline-flex items-center gap-2 text-[#555] no-underline text-[0.85rem] transition-colors hover:text-white"
        >
            <i class="fa-solid fa-arrow-left text-[18px]"></i>
            Retour
        </a>
        <button onclick={downloadVF} class="flex items-center gap-2 bg-accent text-black border-none px-5 py-2.5 rounded-[8px] font-semibold cursor-pointer transition-all hover:bg-white hover:-translate-y-px" >
            <i class="fa-solid fa-download"></i>
            Télécharger VF
        </button>
    </div>

    <!-- Header -->
    <div class="flex items-center gap-5 mb-[25px]">
        <i class="fa-solid fa-clock-rotate-left text-[36px] text-accent"></i>
        <h1 class="font-pixel text-[2.2rem] text-accent m-0">Historique</h1>
    </div>

    <!-- Tabs -->
    <div class="flex gap-[5px] mb-[25px] border-b border-[#1a1a1a] pb-[5px]">
        <button
            class="flex items-center gap-2.5 px-5 py-2.5 rounded-t-[6px] transition-all cursor-pointer {currentUser ===
            ''
                ? 'text-accent bg-[#141520] border-b-2 border-b-accent -mb-[6px] font-bold'
                : 'text-[#777] bg-transparent hover:text-white hover:bg-[#151622] border border-transparent'}"
            onclick={() => selectUser("")}
        >
            <i class="fa-solid fa-list text-[18px]"></i>
            Tout
        </button>
        <button
            class="flex items-center gap-2.5 px-5 py-2.5 rounded-t-[6px] transition-all cursor-pointer {currentUser ===
            'Cronos'
                ? 'text-accent bg-[#141520] border-b-2 border-b-accent -mb-[6px] font-bold'
                : 'text-[#777] bg-transparent hover:text-white hover:bg-[#151622] border border-transparent'}"
            onclick={() => selectUser("Cronos")}
        >
            <img
                src={avatars["Cronos"]}
                alt="Cronos"
                class="w-[26px] h-[26px] rounded-full object-cover border-2 {currentUser ===
                'Cronos'
                    ? 'border-accent'
                    : 'border-[#333]'}"
                onerror={(e: any) => (e.currentTarget.style.display = "none")}
            />
            Cronos
        </button>
        <button
            class="flex items-center gap-2.5 px-5 py-2.5 rounded-t-[6px] transition-all cursor-pointer {currentUser ===
            'Anhtna'
                ? 'text-accent bg-[#141520] border-b-2 border-b-accent -mb-[6px] font-bold'
                : 'text-[#777] bg-transparent hover:text-white hover:bg-[#151622] border border-transparent'}"
            onclick={() => selectUser("Anhtna")}
        >
            <img
                src={avatars["Anhtna"]}
                alt="Anhtna"
                class="w-[26px] h-[26px] rounded-full object-cover border-2 {currentUser ===
                'Anhtna'
                    ? 'border-accent'
                    : 'border-[#333]'}"
                onerror={(e: any) => (e.currentTarget.style.display = "none")}
            />
            Anhtna
        </button>
    </div>

    <!-- Entries -->
    <div class="flex flex-col gap-[15px]">
        {#if isLoading}
            <div class="text-center py-20 text-[#333]">
                <i class="fa-solid fa-spinner fa-spin text-[60px]"></i>
                <p class="mt-4">Chargement...</p>
            </div>
        {:else if errorMsg}
            <div class="text-center py-20 text-[#333]">
                <i class="fa-solid fa-circle-exclamation text-[60px]"></i>
                <p class="mt-4">Erreur: {errorMsg}</p>
            </div>
        {:else if entries.length === 0}
            <div class="text-center py-20 text-[#333]">
                <i class="fa-solid fa-inbox text-[60px]"></i>
                <p class="mt-4">Aucune modification</p>
            </div>
        {:else}
            {#each entries as entry}
                {@const date = new Date(entry.timestamp)}
                {@const timeStr = date.toLocaleString("fr-FR", {
                    day: "2-digit",
                    month: "short",
                    hour: "2-digit",
                    minute: "2-digit",
                })}
                {@const authorName = entry.modifiedBy || "Anonyme"}
                {@const avatar = avatars[entry.modifiedBy] || ""}

                <div class="bg-[#0a0a0a] border border-[#1a1a1a] rounded-[12px] overflow-hidden" >
                    <div class="flex justify-between items-center px-5 py-[15px] bg-[rgba(255,255,255,0.01)] border-b border-[#1a1a1a]" >
                        <div class="flex items-center gap-3">
                            {#if avatar}
                                <img src={avatar} alt="Avatar" class="w-[40px] h-[40px] rounded-full object-cover border-2 border-[#333]" />
                            {:else}
                                <div class="w-[40px] h-[40px] rounded-full bg-[#333] flex items-center justify-center text-[18px]" > 👤 </div>
                            {/if}
                            <div>
                                <h4 class="text-[0.95rem] font-semibold text-white m-0 mb-1" >
                                    {authorName}
                                </h4>
                                <span class="text-[0.8rem] text-accent font-mono" >{entry.filename}</span
                                >
                            </div>
                        </div>
                        <span class="text-[0.8rem] text-[#444]">{timeStr}</span>
                    </div>

                    <div class="px-5 py-[15px]">
                        {#each entry.modifications || [] as mod}
                            <div class="bg-[rgba(0,0,0,0.3)] rounded-[8px] mb-[10px] overflow-hidden" >
                                <div class="flex justify-between items-center px-[15px] py-2.5 bg-[rgba(255,255,255,0.02)] border-b border-[#1a1a1a]" >
                                    <span class="text-[0.75rem] text-[#666] font-mono" >Ligne {mod.lineIndex + 1}</span
                                    >
                                    {#if canRestore}
                                        <button
                                            class="flex items-center gap-1 bg-transparent border border-[#333] text-[#666] px-2.5 py-1 rounded-[4px] text-[0.7rem] cursor-pointer transition-colors hover:border-accent hover:text-accent"
                                            onclick={() =>
                                                requestRestore(entry, mod)}
                                        >
                                            <i class="fa-solid fa-clock-rotate-left text-[12px]" ></i>
                                            Restaurer
                                        </button>
                                    {/if}
                                </div>
                                <div class="p-3.5 flex flex-col md:flex-row items-stretch gap-3">
                                    <div class="flex-1 p-3 rounded-md bg-[#12131c] border border-[#232534] flex flex-col gap-1.5" >
                                        <div class="flex items-center justify-between text-[0.65rem] font-pixel text-[#666] tracking-wider uppercase">
                                            <span class="px-1.5 py-0.5 rounded bg-[#1c1d29] text-[#888] font-bold">AVANT</span>
                                        </div>
                                        <div class="font-pixel text-[18px] text-[#999] leading-[26px] break-words whitespace-pre-wrap">
                                            {@html formatText(mod.oldContent)}
                                        </div>
                                    </div>
                                    <div class="hidden md:flex items-center justify-center text-[#444] px-1">
                                        <i class="fa-solid fa-arrow-right text-[14px]"></i>
                                    </div>
                                    <div class="flex-1 p-3 rounded-md bg-[#12131c] border border-[#282a3c] flex flex-col gap-1.5" >
                                        <div class="flex items-center justify-between text-[0.65rem] font-pixel text-[#888] tracking-wider uppercase">
                                            <span class="px-1.5 py-0.5 rounded bg-[#1c221e] text-[#52b788] font-bold border border-[#2d6a4f]/50">APRÈS</span>
                                        </div>
                                        <div class="font-pixel text-[18px] text-white leading-[26px] break-words whitespace-pre-wrap">
                                            {@html formatText(mod.newContent)}
                                        </div>
                                    </div>
                                </div>
                            </div>
                        {/each}
                    </div>
                </div>
            {/each}
        {/if}
    </div>

    <!-- Confirm Modal -->
    {#if confirmModalOpen}
        <div class="fixed inset-0 bg-black/85 z-10000 flex justify-center items-center animate-[fadeIn_0.2s_ease]" >
            <div class="bg-[#12131b] border border-[#252838] rounded-[12px] p-[28px] w-[90%] max-w-[400px] text-center shadow-2xl animate-[modalSlide_0.2s_cubic-bezier(0.16,1,0.3,1)_forwards]" >
                <div class="w-[56px] h-[56px] bg-[#1a1c26] rounded-full flex items-center justify-center mx-auto mb-4 border border-[#2e3146]" >
                    <i class="fa-solid fa-floppy-disk text-[30px] text-accent" ></i>
                </div>
                <h3 class="m-0 mb-2.5 font-inter text-[1.3rem] text-white font-bold" >
                    Restaurer
                </h3>
                <p class="m-0 mb-[25px] text-[#aaa] text-[0.95rem] leading-none" > Voulez-vous vraiment restaurer cette version ? </p>
                <div class="flex justify-center gap-3">
                    <button
                        class="flex items-center gap-2 px-6 py-3 rounded-[8px] bg-[rgba(255,255,255,0.05)] text-[#ccc] border border-[rgba(255,255,255,0.1)] cursor-pointer text-[0.9rem] font-semibold transition-colors hover:bg-[rgba(255,255,255,0.1)] hover:text-white"
                        onclick={closeConfirmModal}
                    >
                        <i class="fa-solid fa-xmark"></i> Annuler
                    </button>
                    <button class="flex items-center gap-2 px-6 py-3 rounded-[8px] bg-accent text-black border-none cursor-pointer text-[0.9rem] font-semibold transition-all hover:opacity-90 hover:-translate-y-px" onclick={executeRestore} >
                        <i class="fa-solid fa-check"></i> Confirmer
                    </button>
                </div>
            </div>
        </div>
    {/if}

    <!-- Toast Notification -->
    {#if toastMsg !== ""}
        <div class="fixed bottom-[30px] left-1/2 -translate-x-1/2 bg-[#222] text-white px-6 py-3 rounded-[8px] z-10000 shadow-lg animate-[fadeIn_0.3s_ease]" >
            {toastMsg}
        </div>
    {/if}
</div>

<style>
    @keyframes fadeIn {
        from {
            opacity: 0;
        }
        to {
            opacity: 1;
        }
    }
    @keyframes modalSlide {
        from {
            transform: scale(0.95);
            opacity: 0;
        }
        to {
            transform: scale(1);
            opacity: 1;
        }
    }
</style>
