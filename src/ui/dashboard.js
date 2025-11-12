/**
 * ===========================================
 * CONTRÔLEUR DASHBOARD ET CONTRÔLES
 * ===========================================
 */

import { DOMUtils } from '../utils/dom-utils.js';

export class Dashboard {
  constructor(stateManager) {
    this.state = stateManager;
    this.elements = this.findElements();
  }

  findElements() {
    return {
      toggleBtn: DOMUtils.$('#toggleBtn'),
      speedSelect: DOMUtils.$('#speedSelect'),
      extraCount: DOMUtils.$('#extraCount'),
      validateBtn: DOMUtils.$('button[onclick="validateParticipants()"]'),
      msgCount: DOMUtils.$('#msgCount'),
      chrono: DOMUtils.$('#chrono')
    };
  }

  /**
   * === GESTION DU BOUTON PAUSE/PLAY ===
   */
  updateToggleButton() {
    if (this.elements.toggleBtn) {
      const isPaused = this.state.isPaused();
      this.elements.toggleBtn.textContent = isPaused ? '▶' : '⏸';
      this.elements.toggleBtn.title = isPaused ? 'Reprendre' : 'Pause';
    }
  }

  /**
   * === GESTION DU SÉLECTEUR DE VITESSE ===
   */
  updateSpeedSelector(speedFactor) {
    if (this.elements.speedSelect) {
      this.elements.speedSelect.value = speedFactor.toString();
    }
  }

  /**
   * === COMPTEUR DE MESSAGES ===
   */
  updateMessageCounter() {
    const delivered = this.state.getState('totalDelivered');
    const sent = this.state.getState('totalSent');
    
    if (this.elements.msgCount) {
      this.elements.msgCount.textContent = `${delivered} / ${sent}`;
    }
  }

  /**
   * === GESTION DU SÉLECTEUR DE PARTICIPANTS ===
   */
  getSelectedParticipantCount() {
    if (this.elements.extraCount) {
      return parseInt(this.elements.extraCount.value, 10) || 0;
    }
    return 0;
  }

  resetParticipantSelector() {
    if (this.elements.extraCount) {
      this.elements.extraCount.value = '0';
    }
  }

  /**
   * === INDICATEURS VISUELS ===
   */
  showProcessingIndicator(show = true) {
    const indicator = DOMUtils.$('#processing-indicator') || this.createProcessingIndicator();
    
    if (show) {
      indicator.style.display = 'block';
      indicator.textContent = '⚡ Traitement en cours...';
    } else {
      indicator.style.display = 'none';
    }
  }

  createProcessingIndicator() {
    const indicator = DOMUtils.createElement('div', 'processing-indicator');
    indicator.id = 'processing-indicator';
    indicator.style.cssText = `
      position: fixed;
      top: 50%;
      left: 50%;
      transform: translate(-50%, -50%);
      background: var(--bg-panel);
      border: 1px solid var(--accent);
      border-radius: var(--border-radius);
      padding: 12px 20px;
      color: var(--txt-main);
      font-size: 0.9rem;
      z-index: 1000;
      display: none;
    `;
    
    document.body.appendChild(indicator);
    return indicator;
  }

  /**
   * === RACCOURCIS CLAVIER ===
   */
  setupKeyboardShortcuts() {
    document.addEventListener('keydown', (event) => {
      // Évite les raccourcis si on tape dans un input
      if (event.target.tagName === 'INPUT' || event.target.tagName === 'SELECT') {
        return;
      }

      switch (event.code) {
        case 'Space':
          event.preventDefault();
          this.state.togglePause();
          break;
          
        case 'KeyR':
          if (event.ctrlKey || event.metaKey) {
            event.preventDefault();
            this.resetSimulation();
          }
          break;
          
        case 'Digit1':
        case 'Digit2':
        case 'Digit3':
        case 'Digit4':
        case 'Digit5':
          event.preventDefault();
          this.setSpeedPreset(parseInt(event.code.slice(-1)));
          break;
      }
    });
  }

  setSpeedPreset(preset) {
    const speeds = {
      1: 0.25,  // x4 plus rapide
      2: 0.5,   // x2 plus rapide
      3: 1,     // Normal
      4: 2,     // x2 plus lent
      5: 4      // x4 plus lent
    };

    if (speeds[preset]) {
      this.state.setSpeed(speeds[preset]);
      this.updateSpeedSelector(speeds[preset]);
    }
  }

  resetSimulation() {
    if (confirm('Voulez-vous vraiment remettre à zéro la simulation ?')) {
      this.state.reset();
      this.updateMessageCounter();
      this.showProcessingIndicator(true);
      
      setTimeout(() => {
        this.showProcessingIndicator(false);
      }, 1000);
    }
  }

  /**
   * === SAUVEGARDE/CHARGEMENT D'ÉTAT ===
   */
  exportConfiguration() {
    const config = {
      speedFactor: this.state.getState('speedFactor'),
      participantCount: this.getSelectedParticipantCount(),
      timestamp: Date.now()
    };

    const blob = new Blob([JSON.stringify(config, null, 2)], {
      type: 'application/json'
    });
    
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `demo-config-${Date.now()}.json`;
    a.click();
    
    URL.revokeObjectURL(url);
  }

  importConfiguration(file) {
    const reader = new FileReader();
    
    reader.onload = (e) => {
      try {
        const config = JSON.parse(e.target.result);
        
        if (config.speedFactor) {
          this.state.setSpeed(config.speedFactor);
          this.updateSpeedSelector(config.speedFactor);
        }
        
        if (typeof config.participantCount === 'number') {
          this.elements.extraCount.value = config.participantCount.toString();
        }
        
        console.log('Configuration importée:', config);
      } catch (error) {
        console.error('Erreur lors de l\'import:', error);
      }
    };
    
    reader.readAsText(file);
  }
}