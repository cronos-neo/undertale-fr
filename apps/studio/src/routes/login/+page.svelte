<script lang="ts">
    import { onMount, tick } from "svelte";
    import { base } from "$app/paths";
    import { globalState } from "$lib/state/global.svelte";

    let selectedUser = $state("");
    let password = $state("");
    let errorMsg = $state("");
    let isConnected = $derived(Boolean(globalState.user && globalState.user.role === "admin"));
    let currentUser = $derived(globalState.user?.name || "");
    let passwordInputRef: HTMLInputElement | null = $state(null);
    let showPassword = $state(false);

    const users = [
        {
            id: "Cronos",
            name: "Cronos",
            avatar: `${base}/avatars/cronos.webp`,
            color: "#f00", // Red Soul
        },
        {
            id: "Anhtna",
            name: "Anhtna",
            avatar: `${base}/avatars/anhtna.webp`,
            color: "#ff0", // Yellow Soul
        },
    ];

    onMount(() => {
        if (globalState.user?.role === "admin" && globalState.user?.name) {
            selectedUser = globalState.user.name;
        }
    });

    async function selectAvatar(userId: string) {
        selectedUser = userId;
        errorMsg = "";
        password = "";
        await tick();
        passwordInputRef?.focus();
    }

    async function handleLogin() {
        if (!selectedUser) {
            errorMsg = "SÉLECTIONNEZ UN PROFIL";
            return;
        }

        try {
            const res = await fetch(`${base}/api/login`, {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                credentials: "same-origin",
                body: JSON.stringify({ username: selectedUser, password }),
            });

            const result = await res.json();

            if (result.success) {
                localStorage.setItem("user", JSON.stringify(result.user));
                errorMsg = "";
                window.location.href = `${base}/`;
            } else {
                errorMsg = result.error || "ACCÈS REFUSÉ.";
                password = "";
            }
        } catch (e) {
            errorMsg = "ERREUR DE CONNEXION.";
            password = "";
        }
    }

    async function handleGuestLogin() {
        try {
            const res = await fetch(`${base}/api/login`, {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                credentials: "same-origin",
                body: JSON.stringify({ mode: "guest" }),
            });
            const result = await res.json();
            if (result.success) {
                localStorage.setItem("user", JSON.stringify(result.user));
                window.location.href = `${base}/`;
            } else {
                errorMsg = result.error || "CONNEXION INVITÉ IMPOSSIBLE.";
            }
        } catch {
            errorMsg = "ERREUR DE CONNEXION.";
        }
    }

    async function handleLogout() {
        await fetch(`${base}/api/logout`, { method: "POST", credentials: "same-origin" });
        localStorage.removeItem("user");
        selectedUser = "";
        password = "";
        globalState.user = null;
        currentUser = "";
    }
</script>

<svelte:head>
    <title>S'AUTHENTIFIER - Studio UTy</title>
</svelte:head>

<div class="w-full h-full bg-black text-white flex flex-col items-center justify-center p-5 pixel-font relative overflow-hidden" >
    <!-- Background Grid -->
    <div class="absolute inset-0 bg-[linear-gradient(rgba(255,255,255,0.02)_1px,transparent_1px),linear-gradient(90deg,rgba(255,255,255,0.02)_1px,transparent_1px)] bg-[size:50px_50px] pointer-events-none" ></div>

    <div class="w-full max-w-[600px] z-10 flex flex-col items-center">
        <!-- Logo Header -->
        <h1 class="text-[4rem] text-accent mb-16 tracking-tighter text-center font-bold drop-shadow-[4px_4px_0px_rgba(0,0,0,1)]" style="letter-spacing: -2px;" >
            STUDIO UTy
        </h1>

        {#if isConnected}
            <div class="bg-black border-[3px] border-white w-full p-12 flex flex-col items-center relative" >
                <div class="absolute -top-6 left-1/2 -translate-x-1/2 bg-black px-4 text-accent text-lg" > [ SESSION ACTIVE ] </div>

                <div class="w-32 h-32 border-4 border-white mb-8 overflow-hidden bg-black" >
                    <img src={users.find((u) => u.name === currentUser) ?.avatar || ""} alt={currentUser} class="w-full h-full object-cover" />
                </div>

                <div class="text-[2rem] text-white font-bold mb-10 text-center uppercase" >
                    SALUT, <span class="text-accent">{currentUser}</span>
                </div>

                <div class="flex flex-col gap-4 w-full max-w-[300px]">
                    <a
                        href={`${base}/`}
                        class="bg-white text-black py-4 px-8 text-center cursor-pointer hover:bg-accent transition-colors font-bold uppercase tracking-widest text-lg"
                    >
                        CONTINUER
                    </a>
                    <button class="border-2 border-[#444] text-[#666] py-3 px-8 cursor-pointer hover:text-white hover:border-white transition-all uppercase tracking-widest text-sm" onclick={handleLogout} >
                        DÉCONNEXION
                    </button>
                </div>
            </div>
        {:else}
            <div class="bg-black border-[3px] border-white w-full p-8 relative flex flex-col items-center" >
                <div class="absolute -top-4 left-8 bg-black px-4 text-white text-xs tracking-[4px]" > AUTHENTIFICATION </div>

                <div class="text-center text-[#888] text-[0.7rem] tracking-[2px] mb-10 w-full" > CHOISISSEZ VOTRE IDENTITÉ </div>

                <!-- Avatar Selection -->
                <div class="flex flex-row justify-center gap-12 mb-12 w-full">
                    {#each users as user}
                        <!-- svelte-ignore a11y_click_events_have_key_events -->
                        <!-- svelte-ignore a11y_no_static_element_interactions -->
                        <div class="flex flex-col items-center gap-4 cursor-pointer group" onclick={() => selectAvatar(user.id)} >
                            <div
                                class="w-[120px] h-[120px] border-[3px] transition-all duration-100 flex items-center justify-center p-1 bg-black
                                {selectedUser === user.id
                                    ? 'scale-105 shadow-[0_0_20px_rgba(255,255,0,0.3)]'
                                    : 'border-[#333] hover:border-white opacity-60 hover:opacity-100'}"
                                style="border-color: {selectedUser === user.id
                                    ? user.color
                                    : '#333'}"
                            >
                                <img src={user.avatar} alt={user.name} class="w-full h-full object-cover" />
                            </div>
                            <span class="text-[0.9rem] tracking-[2px] uppercase transition-colors" style="color: {selectedUser === user.id ? user.color : '#555'}" >
                                {user.name}
                            </span>
                        </div>
                    {/each}
                </div>

                <!-- INPUT SECTION -->
                <div class="w-full max-w-[350px] transition-all duration-300 {selectedUser ? 'opacity-100 scale-100' : 'opacity-20 scale-95 pointer-events-none'}" >
                    <div class="flex flex-col gap-3">
                        <div class="flex justify-between items-end px-1">
                            <span class="text-[0.6rem] text-[#666] uppercase tracking-[2px]" >MOT DE PASSE</span
                            >
                            {#if selectedUser}
                                <span class="text-[0.6rem] uppercase font-bold" style="color: {users.find( (u) => u.id === selectedUser, )?.color}" >
                                    {selectedUser} SELECTIONNE
                                </span>
                            {/if}
                        </div>
                        <div class="relative">
                            <input
                                bind:this={passwordInputRef}
                                type={showPassword ? "text" : "password"}
                                bind:value={password}
                                placeholder="************"
                                class="bg-black border-2 border-[#333] text-white py-4 pl-5 pr-12 outline-none focus:border-white transition-all w-full tracking-[4px]"
                                onkeydown={(e) =>
                                    e.key === "Enter" && handleLogin()}
                            />
                            <!-- Password Eye Icon -->
                            <!-- svelte-ignore a11y_click_events_have_key_events -->
                            <!-- svelte-ignore a11y_no_static_element_interactions -->
                            <div class="absolute right-4 top-1/2 -translate-y-1/2 cursor-pointer text-[#444] hover:text-white transition-colors" onclick={() => (showPassword = !showPassword)} >
                                <i class="fa-solid {showPassword ? 'fa-eye-slash' : 'fa-eye'}" ></i>
                            </div>
                        </div>
                    </div>

                    {#if errorMsg}
                        <div class="text-[#f00] text-[0.7rem] text-center mt-6 p-2 border border-[#f00] animate-[pulse_1s_infinite]" >
                            * {errorMsg} *
                        </div>
                    {/if}

                    <button
                        class="mt-8 bg-white text-black py-4 px-6 cursor-pointer hover:bg-accent transition-all w-full font-bold text-lg uppercase tracking-[3px] disabled:opacity-50 disabled:cursor-not-allowed"
                        onclick={handleLogin}
                        disabled={!selectedUser || !password}
                    >
                        S'AUTHENTIFIER
                    </button>
                </div>

                <!-- GUEST MODE BUTTON -->
                <div class="mt-8 pt-6 border-t border-[#222] w-full max-w-[350px] flex flex-col items-center">
                    <button
                        type="button"
                        class="w-full py-3 px-4 bg-transparent border-2 border-[#333] hover:border-[#ff0] text-[#888] hover:text-[#ff0] transition-all font-pixel text-xs tracking-[2px] uppercase flex items-center justify-center gap-2 cursor-pointer group"
                        onclick={handleGuestLogin}
                    >
                        <i class="fa-solid fa-eye text-xs text-[#555] group-hover:text-[#ff0] transition-colors"></i>
                        <span>MODE INVITÉ (CONSULTATION)</span>
                    </button>
                    <span class="text-[0.6rem] text-[#555] tracking-wider mt-2 uppercase">Accès libre en lecture seule</span>
                </div>
            </div>
        {/if}
    </div>

    <!-- Decorative Corner Accents -->
    <div class="absolute top-8 left-8 w-16 h-16 border-t-2 border-l-2 border-[#222]" ></div>
    <div class="absolute top-8 right-8 w-16 h-16 border-t-2 border-r-2 border-[#222]" ></div>
    <div class="absolute bottom-8 left-8 w-16 h-16 border-b-2 border-l-2 border-[#222]" ></div>
    <div class="absolute bottom-8 right-8 w-16 h-16 border-b-2 border-r-2 border-[#222]" ></div>
</div>

<style>
    :global(.pixel-font) {
        image-rendering: pixelated;
    }

    input::placeholder {
        letter-spacing: normal;
        text-align: center;
    }
</style>
