/**
 * ===========================================
 * GESTIONNAIRE DES STATISTIQUES VITALES L1
 * ===========================================
 */

import { DOMUtils } from '../utils/dom-utils.js';

export class VitalStats {
  constructor(stateManager) {
    this.state = stateManager;
    this.elements = this.findElements();
    
    // Démarre la mise à jour automatique
    this.startAutoUpdate();
  }

  findElements() {
    return {
      count: DOMUtils.$('#vital-count'),
      participants: DOMUtils.$('#vital-participants'),
      ids: DOMUtils.$('#vital-ids'),
      status: DOMUtils.$('#vital-status'),
      heartbeat: DOMUtils.$('#vital-heartbeat'),
      relayNote: DOMUtils.$('#vital-relaynote'),
      windows: DOMUtils.$('#vital-windows'),
      undelivered: DOMUtils.$('#vital-undelivered'),
      offline: DOMUtils.$('#vital-offline'),
      stats: DOMUtils.$('#vital-stats'),
      params: DOMUtils.$('#vital-params')
    };
  }

  /**
   * === MISE À JOUR COMPLÈTE ===
   */
  update() {
    this.updateNodeCount();
    this.updateParticipants();
    this.updateNodeIds();
    this.updateNetworkStatus();
    this.updateHeartbeat();
    this.updateUndeliveredMessages();
    this.updateOfflineBuffers();
    this.updateBlockchainStats();
    this.updateGlobalParams();
  }

  /**
   * === COMPTAGE DES NŒUDS ACTIFS ===
   */
  updateNodeCount() {
    const onlineNodes = this.state.getOnlineNodes();
    DOMUtils.updateTextContent('#vital-count', onlineNodes.length);
  }

  /**
   * === LISTE DES PARTICIPANTS ===
   */
  updateParticipants() {
    const onlineNodes = this.state.getOnlineNodes();
    const participantsText = onlineNodes.join(', ') || '—';
    DOMUtils.updateTextContent('#vital-participants', participantsText);
  }

  /**
   * === IDENTIFIANTS DES NŒUDS ===
   */
  updateNodeIds() {
    const onlineNodes = this.state.getOnlineNodes();
    const nodeRegistry = this.state.getState('nodeRegistry');
    
    const idsText = onlineNodes
      .map(nodeId => nodeRegistry[nodeId]?.id || 'N/A')
      .join(', ') || '—';
    
    DOMUtils.updateTextContent('#vital-ids', idsText);
  }

  /**
   * === STATUT RÉSEAU ===
   */
  updateNetworkStatus() {
    const nodeRegistry = this.state.getState('nodeRegistry');
    
    const statusText = Object.keys(nodeRegistry)
      .map(nodeId => {
        const isOnline = nodeRegistry[nodeId].online;
        return `${nodeId}:${isOnline ? 'ON' : 'OFF'}`;
      })
      .join(' | ');
    
    DOMUtils.updateTextContent('#vital-status', statusText);
  }

  /**
   * === HEARTBEAT ===
   */
  updateHeartbeat() {
    const now = new Date().toLocaleTimeString();
    DOMUtils.updateTextContent('#vital-heartbeat', now);
  }

  /**
   * === MESSAGES NON DÉLIVRÉS ===
   */
  updateUndeliveredMessages() {
    const pendingBackups = this.state.getPendingBackups();
    const undeliveredText = pendingBackups.length > 0 
      ? pendingBackups.join(', ') 
      : '—';
    
    DOMUtils.updateTextContent('#vital-undelivered', undeliveredText);
  }

  /**
   * === BUFFERS OFFLINE ===
   */
  updateOfflineBuffers() {
    const offlineBuffers = this.state.getState('offlineBuffers');
    const buffersText = `ZZ(${offlineBuffers.ZZ || 0}), YY(${offlineBuffers.YY || 0})`;
    
    DOMUtils.updateTextContent('#vital-offline', buffersText);
  }

  /**
   * === STATISTIQUES BLOCKCHAIN ===
   */
  updateBlockchainStats() {
    const chainHeight = this.state.getState('chainHeight');
    const stIndex = this.state.getState('stIndex');
    
    const statsText = `Height=${chainHeight} | ST=0x${stIndex.toString(16)}`;
    DOMUtils.updateTextContent('#vital-stats', statsText);
  }

  /**
   * === PARAMÈTRES GLOBAUX ===
   */
  updateGlobalParams() {
    const config = this.state.getState('config');
    const paramsText = `TTL=${config.ttlWindow/1000}s-window | MaxHop=${config.maxHops}`;
    
    DOMUtils.updateTextContent('#vital-params', paramsText);
  }

  /**
   * === NOTES DE RELAIS (données statiques pour la démo) ===
   */
  updateRelayNotes() {
    // Ces données pourraient être calculées dynamiquement
    const relayNotes = 'XX=0.92 YY=0.95 ZZ=0.91';
    DOMUtils.updateTextContent('#vital-relaynote', relayNotes);
  }

  /**
   * === FENÊTRES HORAIRES (données statiques pour la démo) ===
   */
  updateTimeWindows() {
    const windows = 'Malik=24/7 | Kevin=08-22h | Relais=24/7';
    DOMUtils.updateTextContent('#vital-windows', windows);
  }

  /**
   * === DÉMARRAGE DE LA MISE À JOUR AUTOMATIQUE ===
   */
  startAutoUpdate() {
    // Mise à jour initiale
    this.update();
    this.updateRelayNotes();
    this.updateTimeWindows();
    
    // Mise à jour périodique
    this.updateInterval = setInterval(() => {
      this.update();
    }, 1000);
  }

  /**
   * === ARRÊT DE LA MISE À JOUR AUTOMATIQUE ===
   */
  stopAutoUpdate() {
    if (this.updateInterval) {
      clearInterval(this.updateInterval);
      this.updateInterval = null;
    }
  }

  /**
   * === EXPORT DES STATISTIQUES ===
   */
  exportStats() {
    const stats = {
      timestamp: Date.now(),
      nodeCount: this.state.getOnlineNodes().length,
      totalNodes: Object.keys(this.state.getState('nodeRegistry')).length,
      chainHeight: this.state.getState('chainHeight'),
      stIndex: this.state.getState('stIndex'),
      totalSent: this.state.getState('totalSent'),
      totalDelivered: this.state.getState('totalDelivered'),
      pendingBackups: this.state.getPendingBackups().length,
      offlineBuffers: this.state.getState('offlineBuffers')
    };

    return stats;
  }

  /**
   * === FORMATAGE POUR EXPORT ===
   */
  formatStatsForExport() {
    const stats = this.exportStats();
    
    return [
      `=== STATISTIQUES RÉSEAU - ${new Date(stats.timestamp).toISOString()} ===`,
      `Nœuds actifs: ${stats.nodeCount}/${stats.totalNodes}`,
      `Blockchain: Height=${stats.chainHeight}, ST=0x${stats.stIndex.toString(16)}`,
      `Messages: ${stats.totalDelivered}/${stats.totalSent} livrés`,
      `En attente: ${stats.pendingBackups} tickets`,
      `Buffers: ZZ(${stats.offlineBuffers.ZZ}), YY(${stats.offlineBuffers.YY})`
    ].join('\n');
  }

  /**
   * === NETTOYAGE ===
   */
  destroy() {
    this.stopAutoUpdate();
  }
}