/**
 * ===========================================
 * GESTIONNAIRE D'ÉTAT CENTRALISÉ
 * ===========================================
 */

export class StateManager {
  constructor() {
    this.state = {
      // État de l'application
      paused: false,
      speedFactor: 1,
      chronoSeconds: 0,
      
      // Compteurs
      totalSent: 0,
      totalDelivered: 0,
      chainHeight: 0,
      stIndex: 0,
      
      // Registre des nœuds
      nodeRegistry: {
        malik: { id: 'm#01', role: 'sender', online: true },
        laura: { id: 'l#02', role: 'receiver', online: true },
        anais: { id: 'a#03', role: 'sender', online: true },
        xx: { id: 'x#11', role: 'relay', online: true },
        yy: { id: 'y#12', role: 'relay', online: true },
        zz: { id: 'z#13', role: 'relay', online: true },
        kevin: { id: 'k#21', role: 'receiver', online: false }
      },
      
      // Buffers et états réseau
      offlineBuffers: { ZZ: 0, YY: 0 },
      pendingBackups: {},
      
      // Configuration
      config: {
        maxLogLines: 30,
        purgeInterval: 12000,
        defaultRelayCount: 1,
        maxHops: 4,
        ttlWindow: 4000
      }
    };
    
    this.listeners = {};
    this.autoTimers = {};
  }

  /**
   * Système d'événements interne
   */
  on(event, callback) {
    if (!this.listeners[event]) {
      this.listeners[event] = [];
    }
    this.listeners[event].push(callback);
  }

  emit(event, data) {
    if (this.listeners[event]) {
      this.listeners[event].forEach(callback => callback(data));
    }
  }

  /**
   * Getters d'état
   */
  getState(path = null) {
    if (!path) return this.state;
    
    return path.split('.').reduce((obj, key) => obj?.[key], this.state);
  }

  /**
   * Setters d'état avec notification
   */
  setState(path, value) {
    const keys = path.split('.');
    const lastKey = keys.pop();
    const target = keys.reduce((obj, key) => obj[key], this.state);
    
    const oldValue = target[lastKey];
    target[lastKey] = value;
    
    // Émets un événement de changement d'état
    this.emit('stateChange', {
      path,
      oldValue,
      newValue: value
    });
  }

  /**
   * Mise à jour batch de plusieurs propriétés
   */
  updateState(updates) {
    Object.entries(updates).forEach(([path, value]) => {
      this.setState(path, value);
    });
  }

  /**
   * === GESTION DU REGISTRE DES NŒUDS ===
   */
  getOnlineNodes() {
    return Object.keys(this.state.nodeRegistry).filter(
      nodeId => this.state.nodeRegistry[nodeId].online
    );
  }

  getNodeById(nodeId) {
    return this.state.nodeRegistry[nodeId];
  }

  setNodeOnline(nodeId, online) {
    if (this.state.nodeRegistry[nodeId]) {
      this.setState(`nodeRegistry.${nodeId}.online`, online);
    }
  }

  addNode(nodeId, nodeData) {
    this.setState(`nodeRegistry.${nodeId}`, nodeData);
    this.emit('nodeAdded', { nodeId, nodeData });
  }

  removeNode(nodeId) {
    if (this.state.nodeRegistry[nodeId]) {
      const nodeData = this.state.nodeRegistry[nodeId];
      delete this.state.nodeRegistry[nodeId];
      
      // Nettoie les timers associés
      if (this.autoTimers[nodeId]) {
        clearInterval(this.autoTimers[nodeId]);
        delete this.autoTimers[nodeId];
      }
      
      this.emit('nodeRemoved', { nodeId, nodeData });
    }
  }

  /**
   * === GESTION DES COMPTEURS ===
   */
  incrementSent() {
    this.setState('totalSent', this.state.totalSent + 1);
  }

  incrementDelivered() {
    this.setState('totalDelivered', this.state.totalDelivered + 1);
  }

  incrementChainHeight() {
    this.setState('chainHeight', this.state.chainHeight + 1);
  }

  bumpSTIndex() {
    this.setState('stIndex', (this.state.stIndex + 1) & 0xffff);
  }

  /**
   * === GESTION DES TICKETS/BACKUPS ===
   */
  addPendingBackup(ticketId, data) {
    this.setState(`pendingBackups.${ticketId}`, data);
  }

  removePendingBackup(ticketId) {
    if (this.state.pendingBackups[ticketId]) {
      const pendingBackups = { ...this.state.pendingBackups };
      delete pendingBackups[ticketId];
      this.setState('pendingBackups', pendingBackups);
    }
  }

  getPendingBackups() {
    return Object.keys(this.state.pendingBackups);
  }

  /**
   * === CONTRÔLES DE LECTURE/PAUSE ===
   */
  togglePause() {
    this.setState('paused', !this.state.paused);
  }

  setSpeed(speedFactor) {
    this.setState('speedFactor', speedFactor);
  }

  isPaused() {
    return this.state.paused;
  }

  getSpeedFactor() {
    return this.state.speedFactor;
  }

  /**
   * === GESTION DES TIMERS AUTO ===
   */
  setAutoTimer(nodeId, intervalCallback, interval = 2000) {
    if (this.autoTimers[nodeId]) {
      clearInterval(this.autoTimers[nodeId]);
    }
    
    this.autoTimers[nodeId] = setInterval(intervalCallback, interval);
  }

  clearAutoTimer(nodeId) {
    if (this.autoTimers[nodeId]) {
      clearInterval(this.autoTimers[nodeId]);
      delete this.autoTimers[nodeId];
    }
  }

  /**
   * === UTILITAIRES ===
   */
  reset() {
    // Remet les compteurs à zéro mais garde la configuration
    this.updateState({
      totalSent: 0,
      totalDelivered: 0,
      chainHeight: 0,
      stIndex: 0,
      pendingBackups: {},
      offlineBuffers: { ZZ: 0, YY: 0 }
    });
  }

  exportState() {
    return JSON.parse(JSON.stringify(this.state));
  }

  importState(newState) {
    this.state = { ...this.state, ...newState };
    this.emit('stateImported', newState);
  }
}