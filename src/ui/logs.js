/**
 * ===========================================
 * CONTRÔLEUR DES LOGS (Central, Éphémère)
 * ===========================================
 */

import { DOMUtils } from '../utils/dom-utils.js';
import { AnimationUtils } from '../utils/animation-utils.js';

export class LogsController {
  constructor(stateManager) {
    this.state = stateManager;
    this.logBuffer = [];
    
    this.elements = {
      middleLog: DOMUtils.$('#middle-log'),
      ephemLog: DOMUtils.$('#ephem-log')
    };
    
    this.config = {
      maxMiddleLines: 30,
      maxEphemLines: 80,
      purgeQuietPeriod: 600 // ms après purge avant d'accepter de nouveaux logs
    };
    
    this.lastPurgeTime = null;
  }

  /**
   * === LOG CENTRAL (MIDDLE) ===
   */
  addVital(text) {
    // Respecte la fenêtre de calme après purge
    if (this.isInQuietPeriod()) return;

    const logPanel = this.elements.middleLog;
    if (!logPanel) return;

    const fullText = `[${new Date().toISOString()}] ${text}`;
    
    // Crée l'élément de ligne
    const line = DOMUtils.createLogLine(fullText);
    DOMUtils.appendToElement(logPanel, line);

    // Buffer logique pour persistance
    this.logBuffer.push(fullText);

    // Limite les éléments affichés
    DOMUtils.limitChildElements(logPanel, this.config.maxMiddleLines);
    
    // Limite le buffer logique
    if (this.logBuffer.length > this.config.maxMiddleLines) {
      this.logBuffer = this.logBuffer.slice(-this.config.maxMiddleLines);
    }

    // Auto-scroll vers le bas
    DOMUtils.scrollToBottom(logPanel);
  }

  /**
   * === LOG ÉPHÉMÈRE ===
   */
  addEphemeral(text) {
    if (this.isInQuietPeriod()) return;

    const logPanel = this.elements.ephemLog;
    if (!logPanel) return;

    const line = DOMUtils.createElement('div', 'ephem-line', text);
    DOMUtils.appendToElement(logPanel, line);

    // Limite et auto-scroll
    DOMUtils.limitChildElements(logPanel, this.config.maxEphemLines);
    DOMUtils.scrollToBottom(logPanel);
  }

  /**
   * === PURGE SÉLECTIVE ===
   */
  purgeOldLogs(maxKeep = 14) {
    if (this.state.isPaused()) return false;

    const logPanel = this.elements.middleLog;
    if (!logPanel) return false;

    // Étape 1: Supprime les lignes inutiles (comme "présent (Up)")
    this.removeNoiseLines(logPanel);

    // Étape 2: Purge standard
    DOMUtils.removeOldestElements(logPanel, maxKeep);

    // Étape 3: Animation visuelle
    this.animatePurge();

    // Étape 4: Log de l'action
    this.addVital('🧹 Purge sélective (L1)');
    this.addEphemeral('🧹 Purge sélective (L1)');

    // Étape 5: Mémorise le moment de purge
    this.lastPurgeTime = Date.now();

    return true;
  }

  removeNoiseLines(logPanel) {
    const noisePatterns = [
      /présent \(Up\)/i,
      /heartbeat/i,
      // Ajouter d'autres patterns si nécessaire
    ];

    DOMUtils.$$(logPanel, 'div').forEach(line => {
      const text = line.textContent || '';
      if (noisePatterns.some(pattern => pattern.test(text))) {
        line.remove();
      }
    });
  }

  animatePurge() {
    AnimationUtils.animatePurge('#middle-log', 700);
  }

  /**
   * === GESTION DE LA PÉRIODE DE CALME ===
   */
  isInQuietPeriod() {
    return this.lastPurgeTime && 
           Date.now() - this.lastPurgeTime < this.config.purgeQuietPeriod;
  }

  /**
   * === PURGE AUTOMATIQUE ===
   */
  startAutoPurge(intervalMs = 12000) {
    console.log('🔄 AutoPurge activée chaque', intervalMs / 1000, 's');
    
    this.autoPurgeInterval = setInterval(() => {
      if (!this.state.isPaused()) {
        this.purgeOldLogs();
      }
    }, intervalMs);
  }

  stopAutoPurge() {
    if (this.autoPurgeInterval) {
      clearInterval(this.autoPurgeInterval);
      this.autoPurgeInterval = null;
    }
  }

  /**
   * === RECHERCHE DANS LES LOGS ===
   */
  searchLogs(query) {
    const results = [];
    
    // Recherche dans le buffer logique
    this.logBuffer.forEach((line, index) => {
      if (line.toLowerCase().includes(query.toLowerCase())) {
        results.push({
          index,
          line,
          timestamp: this.extractTimestamp(line)
        });
      }
    });

    return results;
  }

  extractTimestamp(logLine) {
    const timestampMatch = logLine.match(/^\[(.*?)\]/);
    return timestampMatch ? new Date(timestampMatch[1]) : null;
  }

  /**
   * === FILTRAGE PAR TYPE ===
   */
  filterLogsByType(type) {
    const typePatterns = {
      'info': /ℹ️/,
      'ack': /✅/,
      'join': /🟢/,
      'error': /❌|⚠️/,
      'purge': /🧹/
    };

    const pattern = typePatterns[type];
    if (!pattern) return this.logBuffer;

    return this.logBuffer.filter(line => pattern.test(line));
  }

  /**
   * === EXPORT DES LOGS ===
   */
  exportLogs(format = 'txt') {
    const timestamp = new Date().toISOString().replace(/[:.]/g, '-');
    
    let content;
    let filename;
    let mimeType;

    switch (format) {
      case 'json':
        content = JSON.stringify({
          timestamp: new Date().toISOString(),
          logs: this.logBuffer,
          stats: this.generateLogStats()
        }, null, 2);
        filename = `demo-logs-${timestamp}.json`;
        mimeType = 'application/json';
        break;
        
      case 'csv': {
        const csvHeader = 'timestamp,level,message\n';
        const csvLines = this.logBuffer.map(line => {
          const timestamp = this.extractTimestamp(line);
          const message = line.replace(/^\[.*?\]\s*/, '');
          const level = this.detectLogLevel(message);
          return `"${timestamp?.toISOString() || ''}","${level}","${message.replace(/"/g, '""')}"`;
        });
        content = csvHeader + csvLines.join('\n');
        filename = `demo-logs-${timestamp}.csv`;
        mimeType = 'text/csv';
        break;
      }
        
      default: // txt
        content = this.logBuffer.join('\n');
        filename = `demo-logs-${timestamp}.txt`;
        mimeType = 'text/plain';
        break;
    }

    this.downloadFile(content, filename, mimeType);
  }

  detectLogLevel(message) {
    if (message.includes('✅')) return 'ack';
    if (message.includes('ℹ️')) return 'info';
    if (message.includes('🟢')) return 'join';
    if (message.includes('❌') || message.includes('⚠️')) return 'error';
    if (message.includes('🧹')) return 'purge';
    return 'unknown';
  }

  downloadFile(content, filename, mimeType) {
    const blob = new Blob([content], { type: mimeType });
    const url = URL.createObjectURL(blob);
    
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    a.style.display = 'none';
    
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    
    URL.revokeObjectURL(url);
  }

  /**
   * === STATISTIQUES DES LOGS ===
   */
  generateLogStats() {
    const stats = {
      totalLines: this.logBuffer.length,
      byType: {},
      timeRange: {
        start: null,
        end: null
      }
    };

    this.logBuffer.forEach(line => {
      const level = this.detectLogLevel(line);
      stats.byType[level] = (stats.byType[level] || 0) + 1;

      const timestamp = this.extractTimestamp(line);
      if (timestamp) {
        if (!stats.timeRange.start || timestamp < stats.timeRange.start) {
          stats.timeRange.start = timestamp;
        }
        if (!stats.timeRange.end || timestamp > stats.timeRange.end) {
          stats.timeRange.end = timestamp;
        }
      }
    });

    return stats;
  }

  /**
   * === NETTOYAGE ===
   */
  clear() {
    this.logBuffer = [];
    DOMUtils.clearElement(this.elements.middleLog);
    DOMUtils.clearElement(this.elements.ephemLog);
  }

  destroy() {
    this.stopAutoPurge();
    this.clear();
  }
}