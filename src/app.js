/**
 * ===========================================
 * APPLICATION PRINCIPALE MODULAIRE
 * ===========================================
 */

// Import des modules core
import { StateManager } from './core/state-manager.js';
import { NetworkManager } from './core/network-manager.js';
import { L1Engine } from './core/l1-engine.js';

// Import des modules UI
import { UIController } from './ui/ui-controller.js';

// Import des utilitaires
import { TimeUtils } from './utils/time-utils.js';

/**
 * Classe principale de l'application
 */
class BlockchainSimulatorApp {
  constructor() {
    this.state = null;
    this.network = null;
    this.ui = null;
    this.l1Engine = null;
    
    this.init();
  }

  async init() {
    try {
      console.log('🚀 Démarrage de la simulation blockchain...');
      
      // Initialisation des composants core
      this.state = new StateManager();
      console.log('✅ StateManager initialisé');
      
      this.l1Engine = new L1Engine();
      console.log('✅ L1Engine initialisé');
      
      // Configuration des liaisons L1
      this.setupL1Bindings();
      
      this.ui = new UIController(this.state, null); // network sera injecté après
      console.log('✅ UIController initialisé');
      
      this.network = new NetworkManager(this.state, this.ui);
      console.log('✅ NetworkManager initialisé');
      
      // Injection de la référence network dans UI
      this.ui.network = this.network;
      
      // Configuration des événements globaux
      this.setupGlobalEvents();
      
      // Démarrage des processus automatiques
      await this.startAutomaticProcesses();
      
      // Exposition globale pour debug/compatibilité
      this.exposeGlobally();
      
      console.log('🎉 Application initialisée avec succès!');
      
      // Notification de démarrage
      this.ui.showNotification('✅ Simulation démarrée', 'success');
      
    } catch (error) {
      console.error('❌ Erreur lors de l\'initialisation:', error);
      this.handleInitError(error);
    }
  }

  /**
   * Configuration des liaisons avec le moteur L1
   */
  setupL1Bindings() {
    // Liaison des événements L1 vers l'UI
    this.l1Engine.on('ack', (msg) => {
      this.ui?.vitalEvent?.(`✅ ${msg}`);
    });
    
    this.l1Engine.on('info', (msg) => {
      this.ui?.vitalEvent?.(`ℹ️ ${msg}`);
    });
    
    this.l1Engine.on('join', (name) => {
      this.ui?.vitalEvent?.(`🟢 ${name} rejoint (sync L1)`);
      this.ui?.ephemAdd?.(`🟢 ${name} rejoint le réseau`);
    });
    
    this.l1Engine.on('error', (msg) => {
      this.ui?.showNotification?.(`Erreur L1: ${msg}`, 'error');
    });
    
    // Démarrage de la purge automatique L1
    this.l1Engine.startAutoPurge(12000);
  }

  /**
   * Configuration des événements globaux
   */
  setupGlobalEvents() {
    // Gestion des erreurs non capturées
    window.addEventListener('error', (event) => {
      console.error('Erreur globale capturée:', event.error);
      this.l1Engine?.l1Error?.(`Erreur JS: ${event.error.message}`);
    });
    
    // Gestion de la fermeture de l'onglet
    window.addEventListener('beforeunload', () => {
      this.cleanup();
    });
    
    // Écoute des changements de focus (pause automatique)
    document.addEventListener('visibilitychange', () => {
      if (document.hidden) {
        this.state?.setState?.('paused', true);
        console.log('⏸ Pause automatique (onglet masqué)');
      }
    });
  }

  /**
   * Démarrage des processus automatiques
   */
  async startAutomaticProcesses() {
    // Délai avant démarrage des simulations
    await TimeUtils.createDelay(1000);
    
    // Démarrage du scénario principal
    this.network.startScenarioLoop();
    console.log('🎬 Scénario principal démarré');
    
    // Démarrage du trafic aléatoire avec délai
    setTimeout(() => {
      this.network.startRandomTrafficLoop();
      console.log('🎲 Trafic aléatoire démarré');
    }, 3000);
  }

  /**
   * Exposition globale pour compatibilité et debug
   */
  exposeGlobally() {
    // Variables compatibilité avec l'ancien code
    window.paused = false;
    window.speedFactor = 1;
    window.totalSent = 0;
    window.totalDelivered = 0;
    window.L1 = this.l1Engine;
    
    // Fonctions globales pour compatibilité
    window.togglePause = () => this.ui.togglePause();
    window.changeSpeed = () => {
      const select = document.querySelector('#speedSelect');
      if (select) {
        this.ui.changeSpeed(parseFloat(select.value));
      }
    };
    window.validateParticipants = () => this.ui.validateParticipants();
    
    // Fonctions utilitaires globales
    window.addMiddleLog = (txt) => this.ui?.vitalEvent?.(txt);
    window.ephemAdd = (text) => this.ui?.ephemAdd?.(text);
    window.updateVitalFixed = () => this.ui?.vitalStats?.update?.();
    
    // Debug
    window.app = this;
    window.debugApp = () => {
      return {
        state: this.state?.exportState?.(),
        l1Stats: this.l1Engine?.getStats?.(),
        uiInfo: this.ui?.getDebugInfo?.()
      };
    };
  }

  /**
   * Gestion des erreurs d'initialisation
   */
  handleInitError(error) {
    document.body.innerHTML = `
      <div style="
        position: fixed; 
        top: 50%; 
        left: 50%; 
        transform: translate(-50%, -50%);
        background: var(--bg-panel, #111827);
        border: 2px solid var(--color-disconnected, #ef4444);
        border-radius: 8px;
        padding: 20px;
        color: var(--txt-main, #e5e7eb);
        text-align: center;
        font-family: system-ui;
        max-width: 500px;
      ">
        <h2 style="color: var(--color-disconnected, #ef4444); margin: 0 0 16px 0;">
          ❌ Erreur d'initialisation
        </h2>
        <p>La simulation n'a pas pu démarrer correctement.</p>
        <details style="margin-top: 16px; text-align: left;">
          <summary style="cursor: pointer; color: var(--accent, #10B981);">
            Détails de l'erreur
          </summary>
          <pre style="
            background: rgba(0,0,0,0.3); 
            padding: 8px; 
            border-radius: 4px; 
            font-size: 12px; 
            overflow: auto;
            margin-top: 8px;
          ">${error.stack || error.message}</pre>
        </details>
        <button 
          onclick="window.location.reload()" 
          style="
            margin-top: 16px; 
            padding: 8px 16px; 
            background: var(--accent, #10B981); 
            border: none; 
            border-radius: 4px; 
            color: white; 
            cursor: pointer;
          "
        >
          🔄 Recharger la page
        </button>
      </div>
    `;
  }

  /**
   * Nettoyage des ressources
   */
  cleanup() {
    console.log('🧹 Nettoyage de l\'application...');
    
    try {
      this.l1Engine?.destroy?.();
      this.ui?.vitalStats?.destroy?.();
      this.ui?.logs?.destroy?.();
      
      // Nettoyage des timers globaux
      Object.values(this.state?.autoTimers || {}).forEach(timer => {
        clearInterval(timer);
      });
      
    } catch (error) {
      console.error('Erreur lors du nettoyage:', error);
    }
  }

  /**
   * Méthodes publiques pour contrôle externe
   */
  pause() {
    this.state?.setState?.('paused', true);
  }

  resume() {
    this.state?.setState?.('paused', false);
  }

  reset() {
    this.state?.reset?.();
    this.l1Engine?.clearLogBuffer?.();
    this.ui?.showNotification?.('🔄 Simulation remise à zéro', 'info');
  }

  exportData() {
    return {
      timestamp: Date.now(),
      state: this.state?.exportState?.(),
      l1Engine: this.l1Engine?.exportState?.(),
      version: '1.0.0-modular'
    };
  }
}

// Initialisation automatique au chargement
document.addEventListener('DOMContentLoaded', () => {
  console.log('🌟 DOM chargé, initialisation de l\'application...');
  window.blockchainApp = new BlockchainSimulatorApp();
});

// Export pour utilisation en module
export default BlockchainSimulatorApp;