<script lang="ts">
    import { fetchWithAuth } from "$lib/services/api";

    let {
        showViewer,
        viewerTitle,
        viewerLines,
        historyList,
        loadingViewer,
        closeViewer,
        markAsExported
    }: {
        showViewer: boolean;
        viewerTitle: string;
        viewerLines: string[];
        historyList: any[];
        loadingViewer: boolean;
        closeViewer: () => void;
        markAsExported: (name: string) => void;
    } = $props();

    type GMLToken = { text: string; type: string };

    function tokenizeGML(text: string): GMLToken[] {
        if (!text) return [{ text: " ", type: "plain" }];
        const tokens: GMLToken[] = [];
        if (text.includes("//")) {
            const parts = text.split("//");
            // Highlight part before comment if exists
            if (parts[0]) tokens.push(...parseSubGML(parts[0]));
            // Everything after first // is comment
            tokens.push({
                text: "//" + parts.slice(1).join("//"),
                type: "comment",
            });
            return tokens;
        }
        return parseSubGML(text);
    }

    function parseSubGML(text: string): GMLToken[] {
        const tokens: GMLToken[] = [];
        const regex =
            /("(?:[^"\\]|\\.)*"|'(?:[^'\\]|\\.)*')|(\b(?:if|else|while|for|return|var|global|switch|case|break|default|function)\b)|(\b[A-Za-z_][A-Za-z0-9_]*\b)|(\d+\.?\d*)|([^\w\s"']+)|(\s+)/g;
        let match;
        while ((match = regex.exec(text)) !== null) {
            const val = match[0];
            let type = "plain";
            if (val.startsWith('"')) type = "string";
            else if (
                [
                    "if",
                    "else",
                    "while",
                    "for",
                    "return",
                    "var",
                    "global",
                    "switch",
                    "case",
                    "break",
                    "default",
                    "function",
                ].includes(val)
            )
                type = "keyword";
            else if (
                [
                    "draw_text",
                    "draw_sprite",
                    "instance_create",
                    "show_message",
                ].includes(val)
            )
                type = "builtin";
            else if (/^\d+$/.test(val)) type = "number";
            tokens.push({ text: val, type });
        }
        return tokens;
    }

    function formatText(text: string): string {
        if (!text) return '<span class="diff-empty">(vide)</span>';
        return text
            .replace(/&/g, "&amp;")
            .replace(/</g, "&lt;")
            .replace(/>/g, "&gt;")
            .replace(/"/g, "&quot;")
            .replace(/'/g, "&#39;")
            .replace(/&amp;/g, '<span style="color:#555">¶</span><br>');
    }

    function copyCode() {
        if (
            typeof window !== "undefined" &&
            (window as any).currentFileContent
        ) {
            navigator.clipboard.writeText((window as any).currentFileContent);
            markAsExported(viewerTitle);
        }
    }

    function copyFilename() {
        navigator.clipboard.writeText(viewerTitle);
    }
</script>

<div class="fixed inset-0 bg-black/85 backdrop-blur-sm z-50 flex items-center justify-center transition-opacity {showViewer ? 'opacity-100 pointer-events-auto' : 'opacity-0 pointer-events-none'}" id="viewer-modal" >
    <!-- svelte-ignore a11y_click_events_have_key_events -->
    <!-- svelte-ignore a11y_no_static_element_interactions -->
    <div class="w-[95%] max-w-[1400px] h-[85vh] bg-[#111] border border-[#333] rounded-2xl flex flex-col overflow-hidden shadow-2xl" onclick={(e) => e.stopPropagation()} >
        <div class="flex justify-between items-center p-4 bg-[#1a1a1a] border-b border-[#333]" >
            <div class="flex items-center gap-3">
                <h3 class="text-white font-bold text-sm tracking-wide m-0">
                    {viewerTitle}
                </h3>
                <button class="text-[#666] hover:text-white transition-colors" onclick={() => copyFilename()} title="Copier le nom" >
                    <i class="fa-regular fa-copy"></i>
                </button>
            </div>
            <div class="flex gap-4">
                <button class="text-[#888] hover:text-accent transition-colors flex items-center gap-2 text-sm font-bold uppercase tracking-widest" onclick={() => copyCode()} title="Copier le code" aria-label="Copier le code" >
                    <i class="fa-solid fa-code"></i> Copier
                </button>
                <button class="text-[#888] hover:text-[#ff4d4d] transition-colors ml-4" onclick={() => closeViewer()} aria-label="Fermer la vue de code" >
                    <i class="fa-solid fa-xmark text-xl"></i>
                </button>
            </div>
        </div>

        <div class="flex flex-1 overflow-hidden">
            <div class="flex-1 overflow-auto bg-[#0a0a0a] relative border-r border-[#333] custom-scrollbar" >
                {#if loadingViewer}
                    <div class="p-8 text-[#888] flex items-center justify-center gap-3 font-pixel text-sm">
                        <i class="fa-solid fa-circle-notch fa-spin text-accent text-lg"></i>
                        Chargement du code...
                    </div>
                {:else}
                    <div class="flex font-mono text-xs leading-[20px] min-w-full">
                        <!-- Line Numbers Gutter -->
                        <div class="select-none text-right px-4 py-4 text-[#555] border-r border-[#222] bg-[#07070a] shrink-0 font-mono">
                            {#each viewerLines as _, i}
                                <div>{i + 1}</div>
                            {/each}
                        </div>
                        <!-- Single Pre/Code Block -->
                        <pre class="m-0 p-4 font-mono text-xs leading-[20px] text-[#d4d4d4] flex-1 overflow-x-auto whitespace-pre bg-[#0a0a0e]"><code id="modal-code">{viewerLines.join("\n")}</code></pre>
                    </div>
                {/if}
            </div>

            <div class="w-[350px] bg-[#151515] flex flex-col">
                <h4 class="p-4 text-xs font-bold text-[#888] uppercase tracking-widest border-b border-[#333] mb-0 bg-[#1a1a1a]" >
                    Historique des modifications
                </h4>
                <div class="flex-1 overflow-y-auto custom-scrollbar">
                    {#if historyList.length === 0 && !loadingViewer}
                        <div class="p-6 text-center text-[#666] text-sm">
                            Aucune modification enregistrée.<br />Le fichier
                            correspond à la VO.
                        </div>
                    {/if}
                    {#each historyList as h}
                        <div class="p-4 border-b border-[#222] transition-colors hover:bg-[#1a1a1a]" >
                            <div class="flex justify-between items-center text-xs text-[#666] mb-2" >
                                <span class="font-bold text-accent uppercase tracking-wider" >{h.modifiedBy}</span
                                >
                                <span class="text-[10px]" >{new Date(
                                        h.timestamp,
                                    ).toLocaleString()}</span
                                >
                            </div>
                            <div class="text-xs text-[#888] mb-3 pb-2 border-b border-[#333]" >
                                {h.modifications.length} modifications
                            </div>

                            <div class="bg-black border border-[#222] rounded-lg p-3" >
                                {#each h.modifications as mod}
                                    <div class="flex items-start gap-2 mb-3 last:mb-0 font-mono text-[10px]" >
                                        <span class="text-[#555] shrink-0 pt-1" >L{mod.lineIndex + 1}</span
                                        >
                                        <div class="bg-[#ff4d4d]/10 border border-[#ff4d4d]/30 text-[#ffb3b3] p-1.5 rounded flex-1 break-all" >
                                            {@html formatText(mod.oldContent)}
                                        </div>
                                        <i class="fa-solid fa-arrow-right text-[#555] pt-1.5" ></i>
                                        <div class="bg-[#4CAF50]/10 border border-[#4CAF50]/30 text-[#b3ffb3] p-1.5 rounded flex-1 break-all" >
                                            {@html formatText(mod.newContent)}
                                        </div>
                                    </div>
                                {/each}
                            </div>
                        </div>
                    {/each}
                </div>
            </div>
        </div>
    </div>
</div>

<style>
    .gml-keyword {
        color: #569cd6;
        font-weight: bold;
    }
    .gml-builtin {
        color: #4ec9b0;
    }
    .gml-string {
        color: #ce9178;
    }
    .gml-number {
        color: #b5cea8;
    }
    .gml-comment {
        color: #6a9955;
        font-style: italic;
    }
    .gml-plain {
        color: #d4d4d4;
    }

    .line-num {
        user-select: none;
    }

    .code-table tr:hover .line-num {
        color: #888;
    }
</style>
