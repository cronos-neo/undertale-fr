<script lang="ts">
	import "../app.css";
	import { globalState } from "$lib/state/global.svelte";
	import { browser } from "$app/environment";
	import { base } from "$app/paths";
	import { page } from "$app/stores";
	import { goto } from "$app/navigation";
	import Toast from "$lib/components/Toast.svelte";

	let { data, children } = $props();

	$effect(() => {
		globalState.user = data?.user || null;
		if (!browser) return;

		if (data?.user) {
			localStorage.setItem("user", JSON.stringify(data.user));
		} else {
			localStorage.removeItem("user");
			if (!$page.url.pathname.startsWith(`${base}/login`)) {
				goto(`${base}/login`);
			}
		}
	});
</script>

<div class="flex h-screen w-full bg-[#0d0d0d] text-white overflow-hidden relative font-inter text-sm antialiased selection:bg-[#333] selection:text-white" >
	{@render children()}
	<Toast />
</div>
