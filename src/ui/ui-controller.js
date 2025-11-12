/**
 * ===========================================
 * CONTRÔLEUR UI PRINCIPAL
 * ===========================================
 */

import { DOMUtils, LogManager } from '../utils/dom-utils.js';
import { TimeUtils } from '../utils/time-utils.js';
import { Dashboard } from './dashboard.js';
import { VitalStats } from './vital-stats.js';
import { LogsController } from './logs.js';

export class UIController {
  constructor(stateManager, networkManager) {
    this.state = stateManager;
    this.network = networkManager;
    
    // Composants UI
    this.dashboard = new Dashboard(stateManager);
    this.vitalStats = new VitalStats(stateManager);
    this.logs = new LogsController(stateManager);
    
    // Gestionnaires de logs spécifiques
    this.nodeLogManagers = {};
    this.chronoController = null;
    
    this.init();
  }

  init() {
    this.setupNodeLogManagers();
    this.setupEventListeners();
    this.startChrono();
    
    // Écoute les changements d'état
    this.state.on('stateChange', (event) => {
      this.handleStateChange(event);
    });
  }

  setupNodeLogManagers() {
    const nodeIds = ['malik', 'laura', 'anais', 'xx', 'yy', 'zz', 'kevin'];
    
    nodeIds.forEach(nodeId => {
      this.nodeLogManagers[nodeId] = new LogManager(`#log-${nodeId}`, 3);
    });
  }

  setupEventListeners() {
    // Bouton pause/play
    const toggleBtn = DOMUtils.$('#toggleBtn');
    if (toggleBtn) {
      toggleBtn.addEventListener('click', () => this.togglePause());
    }

    // Sélecteur de vitesse
    const speedSelect = DOMUtils.$('#speedSelect');
    if (speedSelect) {
      speedSelect.addEventListener('change', (e) => {
        const speed = parseFloat(e.target.value);
        this.changeSpeed(speed);
      });
    }

    // Validation participants
    const validateBtn = DOMUtils.$('#validateParticipantsBtn');
    if (validateBtn) {
      validateBtn.addEventListener('click', () => this.validateParticipants());
    }
  }

  handleStateChange(event) {
    const { path, newValue } = event;
    
    switch (path) {
      case 'paused':
        this.updatePauseButton(newValue);
        if (this.chronoController) {
          this.chronoController.setPaused(newValue);
        }
        break;
        
      case 'speedFactor':
        if (this.chronoController) {
          this.chronoController.setSpeed(newValue);
        }
        break;
        
      case 'totalSent':
      case 'totalDelivered':
        this.updateCounter();
        break;
        
      default:
        // Mise à jour des stats vitales pour tout autre changement
        this.vitalStats.update();
        break;
    }
  }

  /**
   * === CONTRÔLES DE LECTURE ===
   */
  togglePause() {
    this.state.togglePause();
  }

  updatePauseButton(isPaused) {
    const btn = DOMUtils.$('#toggleBtn');
    if (btn) {
      btn.textContent = isPaused ? '▶' : '⏸';
    }
  }

  changeSpeed(speedFactor) {
    this.state.setSpeed(speedFactor);
  }

  /**
   * === CHRONOMÈTRE ===
   */
  startChrono() {
    const chronoElement = DOMUtils.$('#chrono');
    if (!chronoElement) return;

    this.chronoController = TimeUtils.startChrono(
      (formattedTime) => {
        chronoElement.textContent = formattedTime;
      },
      200
    );
    
    // Synchro avec l'état
    this.chronoController.setPaused(this.state.isPaused());
    this.chronoController.setSpeed(this.state.getSpeedFactor());
  }

  /**
   * === COMPTEURS ===
   */
  updateCounter() {
    const delivered = this.state.getState('totalDelivered');
    const sent = this.state.getState('totalSent');
    
    DOMUtils.updateTextContent('#msgCount', `${delivered} / ${sent}`);
  }

  /**
   * === LOGS DES NŒUDS ===
   */
  log(nodeId, message) {
    if (this.nodeLogManagers[nodeId]) {
      this.nodeLogManagers[nodeId].add(message, true); // prepend
    }
  }

  clearLog(nodeId) {
    if (this.nodeLogManagers[nodeId]) {
      this.nodeLogManagers[nodeId].clear();
    }
  }

  /**
   * === LOGS CENTRAUX ===
   */
  ephemAdd(text) {
    this.logs.addEphemeral(text);
  }

  vitalEvent(message) {
    this.logs.addVital(message);
  }

  /**
   * === GESTION DES PARTICIPANTS ===
   */
  validateParticipants() {
    const extraCountSelect = DOMUtils.$('#extraCount');
    if (!extraCountSelect) return;

    const requestedCount = parseInt(extraCountSelect.value, 10) || 0;
    
    // Supprime les participants supplémentaires existants
    this.network.removeExtraParticipants();
    
    // Ajoute les nouveaux
    if (requestedCount > 0) {
      const added = this.network.addParticipants(requestedCount);
      console.log(`Participants ajoutés: ${added.join(', ')}`);
    }
    
    this.vitalStats.update();
  }

  /**
   * === MÉTHODES UTILITAIRES ===
   */
  showNotification(message, type = 'info', duration = 3000) {
    // Crée une notification temporaire
    const notification = DOMUtils.createElement('div', 
      `notification notification-${type}`, 
      message
    );
    
    notification.style.cssText = `
      position: fixed;
      top: 100px;
      right: 20px;
      background: var(--bg-panel);
      border: 1px solid var(--border-color);
      border-radius: var(--border-radius);
      padding: 12px 16px;
      color: var(--txt-main);
      z-index: 1000;
      opacity: 0;
      transform: translateX(100%);
      transition: all 0.3s ease;
    `;
    
    document.body.appendChild(notification);
    
    // Animation d'entrée
    setTimeout(() => {
      notification.style.opacity = '1';
      notification.style.transform = 'translateX(0)';
    }, 10);
    
    // Suppression automatique
    setTimeout(() => {
      notification.style.opacity = '0';
      notification.style.transform = 'translateX(100%)';
      setTimeout(() => {
        if (notification.parentNode) {
          notification.parentNode.removeChild(notification);
        }
      }, 300);
    }, duration);
  }

  /**
   * === DEBUGGING ===
   */
  getDebugInfo() {
    return {
      state: this.state.exportState(),
      nodeLogManagers: Object.keys(this.nodeLogManagers),
      chronoActive: !!this.chronoController
    };
  }
}