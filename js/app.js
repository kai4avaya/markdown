import '../lib/js/toastui-editor-all.min.js';

import { ui } from './ui.js';
import { fileSystem } from './fileSystem.js';
import { aiChat } from './aiChat.js';
import { editor } from './editor.js';
import { indexedDBService } from './indexedDB.js';
import { appState } from './state.js';
import { CONFIG } from './config.js';
import { initSearchPanel } from './searchPanel.js';
// In your main.js or a vendor bundle


// Main application class for the AI Textbook Editor
export class App {
    constructor() {
        this.initialized = false;
    }

    // Initialize the application
    async initialize() {
        if (this.initialized) return;

        try {
            console.time('App: Total Initialization');
            // Initialize all modules
            await this.initializeModules();
            console.timeEnd('App: Total Initialization');
            
            // Set up event listeners
            console.time('App: setupEventListeners');
            this.setupEventListeners();
            console.timeEnd('App: setupEventListeners');
            
            // Initialize AI chat
            console.time('App: aiChat.initializeChat');
            aiChat.initializeChat();
            console.timeEnd('App: aiChat.initializeChat');
            
            this.initialized = true;
            console.log('Mark↓ Editor initialized successfully');
        } catch (error) {
            console.error('Failed to initialize application:', error);
        } finally {
            // Always hide loader overlay even if initialization encounters an error
            const loader = document.getElementById('app-loader');
            if (loader) loader.style.display = 'none';
        }
    }

    // Initialize all application modules
    async initializeModules({ skipEditorInit = false } = {}) {
        console.time('App: IndexedDB Initialization');
        await indexedDBService.initialize();
        console.timeEnd('App: IndexedDB Initialization');
        
        if (!skipEditorInit) {
            // Small delay to ensure IndexedDB is fully ready
            console.time('App: IndexedDB Delay');
            await new Promise(resolve => setTimeout(resolve, 100));
            console.timeEnd('App: IndexedDB Delay');
            
            console.time('App: Editor Initialization');
            await editor.initialize();
            console.timeEnd('App: Editor Initialization');
        }
        
        console.time('App: FileSystem Event Listeners');
        fileSystem.initializeEventListeners();
        console.timeEnd('App: FileSystem Event Listeners');
        
        console.time('App: Search Panel Initialization');
        initSearchPanel();
        console.timeEnd('App: Search Panel Initialization');
        
        console.time('App: Load Last Edited File');
        await fileSystem.loadLastEditedFile();
        console.timeEnd('App: Load Last Edited File');
    }

    // Set up global event listeners
    setupEventListeners() {
        // Panel switching event listeners
        document.getElementById('files-tool-btn').addEventListener('click', () => 
            ui.switchPanel(CONFIG.PANELS.FILES)
        );
        
        document.getElementById('search-tool-btn').addEventListener('click', () => 
            ui.switchPanel(CONFIG.PANELS.SEARCH)
        );
        
        document.getElementById('outline-tool-btn').addEventListener('click', () => 
            ui.switchPanel(CONFIG.PANELS.OUTLINE)
        );
        
        document.getElementById('ai-tool-btn').addEventListener('click', () => 
            ui.switchPanel(CONFIG.PANELS.AI)
        );
    }

    // Get application status
    getStatus() {
        return {
            initialized: this.initialized,
            hasEditor: editor.getEditor() !== null,
            hasDirectory: appState.hasDirectory(),
            hasCurrentFile: appState.hasCurrentFile()
        };
    }
}

// Create and export the main application instance
export const app = new App();

// Initialize the app when the DOM is loaded
const startApp = async () => {
    const urlParams = new URLSearchParams(window.location.search);
    const requestedFile = urlParams.get('file');
    if (requestedFile === CONFIG.EDITOR.KAI_PROFILE_FILE) {
        try {
            // Initialize the editor first while keeping the loader visible so there is no blank screen
            await editor.initialize();
        } catch (error) {
            console.error('Failed to initialize editor on profile fast-path:', error);
        } finally {
            const loader = document.getElementById('app-loader');
            if (loader) loader.style.display = 'none';
        }
        // Initialize the rest of the app in the background without re-initializing the editor
        app.initializeModules({ skipEditorInit: true });
        app.setupEventListeners();
        aiChat.initializeChat();
        app.initialized = true;
        console.log('Mark↓ Editor (profile fast-path) initialized successfully');
        return;
    }
    app.initialize();
};

if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', startApp);
} else {
    startApp();
}