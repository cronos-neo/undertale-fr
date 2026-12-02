<script lang="ts">
    import { onMount, tick } from "svelte";
    import { base } from "$app/paths";
    import { api, fetchWithAuth } from "$lib/services/api";

    let {
        isOpen = false,
        onClose = () => {},
        currentUser: initUser = ""
    }: {
        isOpen?: boolean;
        onClose?: () => void;
        currentUser?: string;
    } = $props();

    let currentUser = $state(initUser);

    $effect(() => {
        currentUser = initUser;
    });

    let stats = $state({ global: 0, daily: {} });
    let isLoading = $state(true);

    // Derived values
    let dailyArray = $derived(Object.entries(stats.daily || {}).sort(
        (a, b) => new Date(b[0]).getTime() - new Date(a[0]).getTime(),
    ));
    let latestDayObj = $derived(dailyArray.length > 0 ? dailyArray[0] : null);

    // Achievements
    const achievements = [
        {
            id: "first_blood",
            threshold: 1,
            name: "Premier Sang",
            desc: "Traduisez votre première ligne",
            icon: "fa-droplet",
        },
        {
            id: "novice",
            threshold: 100,
            name: "Novice",
            desc: "Traduisez 100 lignes",
            icon: "fa-star",
        },
        {
            id: "apprentice",
            threshold: 500,
            name: "Apprenti",
            desc: "Traduisez 500 lignes",
            icon: "fa-scroll",
        },
        {
            id: "expert",
            threshold: 1000,
            name: "Expert",
            desc: "Traduisez 1000 lignes",
            icon: "fa-book-journal-whills",
        },
        {
            id: "master",
            threshold: 5000,
            name: "Maître Traducteur",
            desc: "Traduisez 5000 lignes",
            icon: "fa-crown",
        },
        {
            id: "legend",
            threshold: 10000,
            name: "Légende Viva",
            desc: "Traduisez 10 000 lignes",
            icon: "fa-dragon",
        },
    ];

    let unlockedAchievements = $derived(achievements.filter(
        (a) => stats.global >= a.threshold,
    ));
    let nextAchievement = $derived(achievements.find((a) => stats.global < a.threshold));

    // Watcher to load stats when opened
    $effect(() => {
        if (isOpen && currentUser) {
            loadStats();
        }
    });

    async function loadStats() {
        isLoading = true;
        try {
            const res = await fetchWithAuth(`/api/user-stats/${currentUser}`);
            if (res.ok) {
                stats = await res.json();
            }
        } catch (e) {
            console.error("Failed to fetch user stats", e);
        } finally {
            isLoading = false;
        }
    }

    function handleBackdropClick(e: MouseEvent) {
        if (e.target === e.currentTarget) {
            onClose();
        }
    }
</script>

{#if isOpen}
    <!-- svelte-ignore a11y_click_events_have_key_events -->
    <!-- svelte-ignore a11y_no_static_element_interactions -->
    <div class="fixed inset-0 bg-[#000]/80 z-[10000] flex justify-center items-center backdrop-blur-sm p-4 animate-[fadeIn_0.3s_ease]" onclick={handleBackdropClick} >
        <div class="bg-[rgba(15,15,18,0.9)] border border-[#2a2a2a] rounded-2xl p-0 w-full max-w-[500px] shadow-[0_20px_50px_rgba(0,0,0,0.8)] relative overflow-hidden flex flex-col h-[85vh] max-h-[700px]" >
            <!-- Header Banner -->
            <div class="h-[120px] w-full absolute top-0 left-0 pointer-events-none border-b border-[#222]" >
                <img
                    src={`${base}/sprites/baniere.avif`}
                    alt="Banner"
                    class="w-full h-full object-cover opacity-60"
                />
                <div class="absolute inset-0 bg-gradient-to-t from-[rgba(15,15,18,1)] to-transparent" ></div>
            </div>

            <!-- Header Content -->
            <div class="px-8 pt-8 pb-4 relative z-10 flex flex-col items-center" >
                <button
                    class="absolute top-4 right-4 w-8 h-8 flex items-center justify-center rounded-full bg-black/50 border border-[#333] text-[#aaa] hover:text-white hover:border-accent hover:bg-accent/10 transition-colors"
                    onclick={onClose}
                    aria-label="Fermer le profil"
                >
                    <i class="fa-solid fa-xmark"></i>
                </button>

                <div class="w-24 h-24 rounded-full border-4 border-accent shadow-[0_0_20px_rgba(255,255,0,0.15)] overflow-hidden mb-3 bg-[#111]" >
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

                <h2 class="text-2xl font-bold tracking-widest text-white m-0 drop-shadow-md" >
                    {currentUser.toUpperCase()}
                </h2>
                <div class="text-[#888] text-xs tracking-[2px] mt-1 bg-black/50 px-3 py-1 rounded-full border border-[#222]" > TRADUCTEUR OFFICIEL </div>
            </div>

            <div class="flex-1 overflow-y-auto custom-scrollbar px-8 pb-8 relative z-10" >
                {#if isLoading}
                    <div class="flex flex-col items-center justify-center py-12 gap-4" >
                        <i class="fa-solid fa-spinner fa-spin text-4xl text-accent" ></i>
                        <span class="text-[#888]" >Chargement des statistiques...</span
                        >
                    </div>
                {:else}
                    <!-- Global Stats Widget -->
                    <div class="bg-black/50 border border-[#222] rounded-xl p-5 mb-6 shadow-inner relative overflow-hidden group" >
                        <div class="absolute inset-0 bg-gradient-to-tr from-accent/5 to-transparent opacity-0 group-hover:opacity-100 transition-opacity" ></div>
                        <div class="flex justify-between items-center">
                            <div>
                                <div class="text-[#888] text-xs font-bold tracking-[1px] mb-1" > TOTAL LIGNES </div>
                                <div class="text-4xl font-black text-accent drop-shadow-sm" >
                                    {stats.global.toLocaleString()}
                                </div>
                            </div>
                            <div class="w-12 h-12 rounded-full bg-accent/10 flex items-center justify-center text-accent text-2xl border border-accent/20" >
                                <i class="fa-solid fa-earth-europe"></i>
                            </div>
                        </div>
                    </div>

                    <!-- Daily Activity -->
                    <div class="mb-6">
                        <div class="text-[#666] text-[0.65rem] font-bold tracking-[2px] mb-3 flex items-center gap-2" >
                            <i class="fa-solid fa-calendar-day"></i> ACTIVITÉ RÉCENTE
                        </div>
                        <div class="flex flex-col gap-2">
                            {#if dailyArray.length === 0}
                                <div class="text-[#555] text-sm bg-black/30 p-3 rounded-lg border border-[#1a1a1a] text-center" >
                                    Aucune ligne traduite.
                                </div>
                            {:else}
                                {#each dailyArray.slice(0, 3) as [date, count], i}
                                    <div class="flex items-center justify-between p-3 rounded-lg border {i === 0 ? 'bg-accent/10 border-accent/30 text-white' : 'bg-black/40 border-[#222] text-[#aaa]'}" >
                                        <div class="flex items-center gap-3">
                                            {#if i === 0}
                                                <i class="fa-solid fa-fire text-[#ff6b6b] text-lg" ></i>
                                            {:else}
                                                <i class="fa-solid fa-calendar text-[#555]" ></i>
                                            {/if}
                                            <span class="text-sm font-medium" >{new Date(
                                                    date,
                                                ).toLocaleDateString("fr-FR", {
                                                    weekday: "short",
                                                    day: "numeric",
                                                    month: "short",
                                                })}</span
                                            >
                                        </div>
                                        <div class="font-bold {i === 0 ? 'text-accent' : ''}" >
                                            +{count}
                                        </div>
                                    </div>
                                {/each}
                            {/if}
                        </div>
                    </div>

                    <!-- Achievements -->
                    <div>
                        <div class="text-[#666] text-[0.65rem] font-bold tracking-[2px] mb-3 flex items-center justify-between" >
                            <div class="flex items-center gap-2">
                                <i class="fa-solid fa-trophy"></i> SUCCÈS ({unlockedAchievements.length}/{achievements.length})
                            </div>
                        </div>

                        <div class="grid grid-cols-1 gap-3">
                            {#each achievements as ach (ach.id)}
                                {@const isUnlocked =
                                    stats.global >= ach.threshold}
                                {@const isNext =
                                    nextAchievement &&
                                    nextAchievement.id === ach.id}

                                <div class="flex items-center gap-4 p-3 rounded-xl border {isUnlocked ? 'bg-black/80 border-[#333]' : isNext ? 'bg-black/40 border-[#222] opacity-70' : 'bg-black/20 border-[#111] opacity-40'}" >
                                    <div class="w-10 h-10 rounded-full flex shrink-0 items-center justify-center border {isUnlocked ? 'bg-accent/20 border-accent text-accent shadow-[0_0_10px_rgba(255,255,0,0.2)]' : 'bg-[#111] border-[#333] text-[#555]'}" >
                                        <i class="fa-solid {ach.icon} {isUnlocked ? 'drop-shadow-sm' : ''}" ></i>
                                    </div>
                                    <div class="flex-1 min-w-0">
                                        <div class="text-sm font-bold {isUnlocked ? 'text-white' : 'text-[#888]'} truncate" >
                                            {ach.name}
                                        </div>
                                        <div class="text-xs text-[#666] truncate" >
                                            {ach.desc}
                                        </div>
                                    </div>
                                    {#if isUnlocked}
                                        <div class="text-accent text-sm">
                                            <i class="fa-solid fa-check"></i>
                                        </div>
                                    {:else if isNext}
                                        <div class="text-[#555] text-xs font-mono" >
                                            {stats.global}/{ach.threshold}
                                        </div>
                                    {/if}
                                </div>
                            {/each}
                        </div>
                    </div>
                {/if}
            </div>

            <div class="px-6 py-3 border-t border-[#222] bg-black/40 flex justify-end shrink-0">
                <button
                    type="button"
                    onclick={() => api.logout()}
                    class="px-4 py-2 text-xs font-bold uppercase tracking-wider rounded border border-[#ff4d4d]/40 text-[#ff6666] bg-[#1a0d0d] hover:bg-[#ff4d4d] hover:text-black transition-colors cursor-pointer flex items-center gap-2"
                >
                    <i class="fa-solid fa-right-from-bracket"></i>
                    Se déconnecter
                </button>
            </div>
        </div>
    </div>
{/if}

<style>
    @keyframes fadeIn {
        from {
            opacity: 0;
            transform: scale(0.98);
        }
        to {
            opacity: 1;
            transform: scale(1);
        }
    }
</style>
