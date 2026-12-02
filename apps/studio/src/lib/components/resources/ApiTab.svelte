<div class="animate-[fadeIn_0.4s_ease-out]">
    <div class="bg-[rgba(20,20,25,0.6)] backdrop-blur-md border border-[rgba(255,255,255,0.1)] rounded-2xl p-8 shadow-xl" >
        <div class="flex items-center gap-4 mb-6 border-b border-[#333] pb-4">
            <div class="w-10 h-10 bg-accent/20 rounded-lg flex items-center justify-center text-accent" >
                <i class="fa-solid fa-server text-xl"></i>
            </div>
            <h2 class="text-xl font-bold text-white tracking-wide">
                Documentation API
            </h2>
        </div>
        <p class="text-[#888] mb-6">
            L'API Studio UTy vous permet d'interagir programmaticalement avec le
            jeu, de télécharger les traductions ou de vérifier le statut hors de
            l'interface principale.
        </p>
        <div class="flex items-center gap-4 bg-black/50 border border-[#333] p-4 rounded-lg mb-8" >
            <span class="text-[#666] font-bold text-xs uppercase tracking-widest" >Base URL:</span
            >
            <code class="text-accent font-pixel tracking-wider" >https://undertale-fr.cronos.build/studio/api/</code
            >
        </div>

        <h3 class="text-white font-bold text-lg mb-4 border-b border-[#222] pb-2" >
            Endpoints Disponibles
        </h3>
        <div class="grid grid-cols-1 gap-4">
            <div class="bg-black/30 border border-[#222] p-4 rounded-lg">
                <div class="flex items-center gap-3 mb-2">
                    <span class="bg-[#4CAF50]/10 text-[#4CAF50] border border-[#4CAF50]/30 font-bold text-[10px] px-2 py-1 rounded tracking-widest uppercase" >GET</span
                    >
                    <code class="text-white font-mono text-sm">/data</code>
                </div>
                <p class="text-[#888] text-sm leading-relaxed">
                    Retourne les données JSON brutes des blocs et bulles de
                    dialogue avec leurs statistiques globales pour le projet.
                </p>
            </div>
            <div class="bg-black/30 border border-[#222] p-4 rounded-lg">
                <div class="flex items-center gap-3 mb-2">
                    <span class="bg-[#4CAF50]/10 text-[#4CAF50] border border-[#4CAF50]/30 font-bold text-[10px] px-2 py-1 rounded tracking-widest uppercase" >GET</span
                    >
                    <code class="text-white font-mono text-sm">/stats</code>
                </div>
                <p class="text-[#888] text-sm leading-relaxed">
                    Retourne l'objet JSON analytique calculant la progression
                    détaillée et les taux complétion de l'ensemble du projet.
                </p>
            </div>
            <div class="bg-black/30 border border-[#222] p-4 rounded-lg">
                <div class="flex items-center gap-3 mb-2">
                    <span class="bg-[#2196F3]/10 text-[#2196F3] border border-[#2196F3]/30 font-bold text-[10px] px-2 py-1 rounded tracking-widest uppercase" >DL</span
                    >
                    <code class="text-white font-mono text-sm" >/files/download-all</code
                    >
                </div>
                <p class="text-[#888] text-sm leading-relaxed">
                    Démarre le flux de téléchargement direct de tous les
                    fichiers traduits depuis le répertoire `translated_fr` sous forme
                    d'une archive `.zip` compilée en cache.
                </p>
            </div>
        </div>
    </div>
</div>
