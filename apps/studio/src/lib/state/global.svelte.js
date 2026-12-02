export const globalState = $state({
    user: /** @type {{ name: string, username?: string, role: string } | null} */ (null),
    currentFile: '',
    currentFileData: /** @type {any[] | null} */ (null),
    currentRoom: '',
    files: /** @type {any[]} */ ([]),
    zones: /** @type {any[]} */ ([]),
    stats: /** @type {any} */ (undefined),
    blocks: /** @type {any[]} */ ([]),
    // Editor State
    activeBubbleId: '',
    activeTranslationItem: /** @type {any} */ (null),
    editorContent: '',
    editorPreviewSprite: /** @type {string | null} */ (null),
    editorContextEnglish: '',
    editorContextPrev: '',
    editorContextNext: '',
    editorLineIndex: /** @type {number | undefined} */ (undefined),
    editorFilename: '',
    // UI State
    isSidebarCollapsed: false,
    isPropertiesCollapsed: true,
    isEditorModalOpen: false,
    sidebarDisplayMode: 'all', // 'zones_only', 'files_only', 'all'
    editorDisplayMode: 'all', // 'all' (whole file), 'single' (only active block)
    collapsedZones: /** @type {Record<string, boolean>} */ ({}),
    collapsedFiles: /** @type {Record<string, boolean>} */ ({}),
    // Filters
    searchQuery: '',
    activeFilter: 'all', // all, french, overflow
    heroRoomFilter: 'all',
    heroFileFilter: 'all',
    // Context Menu State
    contextMenu: {
        x: 0,
        y: 0,
        bubbleId: '',
        block: null,
        bubbleIndex: -1,
        isOpen: false
    }
});
