/**
 * ===========================================
 * L1 ENGINE - VERSION OPTIMISÉE ET MODULAIRE
 * ===========================================
 */

export class L1Engine {
  constructor() {
    this.listeners = new Map();
    this.logBuffer = [];
    this.initializeGlobalState();
  }

  /**
   * === INITIALISATION ===
   */
  initializeGlobalState() {
    // Assure que les variables globales existent
    if (!window.l1LogBuffer) window.l1LogBuffer = [];
    if (typeof window.chainHeight !== "number") window.chainHeight = 0;
    if (typeof window.stIndex !== "number") window.stIndex = 0;
    if (!window.pendingBackups) window.pendingBackups = {};
  }

  /**
   * === SYSTÈME D'ÉVÉNEMENTS ===
   */
  on(event, callback) {
    if (!this.listeners.has(event)) {
      this.listeners.set(event, new Set());
    }
    this.listeners.get(event).add(callback);
    return () => this.off(event, callback); // Retourne une fonction de cleanup
  }

  off(event, callback) {
    if (this.listeners.has(event)) {
      this.listeners.get(event).delete(callback);
    }
  }

  emit(event, data) {
    if (this.listeners.has(event)) {
      this.listeners.get(event).forEach(callback => {
        try {
          callback(data);
        } catch (error) {
          console.error(`Erreur dans le listener ${event}:`, error);
        }
      });
    }
  }

  /**
   * === ÉVÉNEMENTS L1 DE BASE ===
   */
  l1Ack(message) {
    this.emit("ack", message);
    this.logToBuffer(`ACK: ${message}`);
  }

  l1Info(message) {
    this.emit("info", message);
    this.logToBuffer(`INFO: ${message}`);
  }

  l1Join(name) {
    this.emit("join", name);
    this.logToBuffer(`JOIN: ${name}`);
  }

  l1Error(message) {
    this.emit("error", message);
    this.logToBuffer(`ERROR: ${message}`);
    console.error("L1 Error:", message);
  }

  l1Warning(message) {
    this.emit("warning", message);
    this.logToBuffer(`WARNING: ${message}`);
  }

  /**
   * === GESTION DU BUFFER DE LOGS ===
   */
  logToBuffer(message) {
    const timestampedMessage = `[${new Date().toISOString()}] ${message}`;
    this.logBuffer.push(timestampedMessage);
    
    // Garde seulement les 100 dernières entrées
    if (this.logBuffer.length > 100) {
      this.logBuffer = this.logBuffer.slice(-100);
    }
  }

  getLogBuffer() {
    return [...this.logBuffer]; // Retourne une copie
  }

  clearLogBuffer() {
    this.logBuffer = [];
  }

  /**
   * === GESTION DES INDICES ===
   */
  bumpST() {
    window.stIndex = (window.stIndex + 1) & 0xffff;
    this.emit('stIndexChanged', window.stIndex);
  }

  incrementChainHeight() {
    window.chainHeight += 1;
    this.emit('chainHeightChanged', window.chainHeight);
  }

  getChainHeight() {
    return window.chainHeight;
  }

  getSTIndex() {
    return window.stIndex;
  }

  /**
   * === GESTION DES TICKETS ===
   */
  createTicket({ sender, receiver, id }) {
    // Génère un ID unique si non fourni
    const ticketId = id || this.generateTicketId(sender, receiver);
    
    // Évite les doublons
    if (window.pendingBackups[ticketId]) {
      this.l1Warning(`Ticket ${ticketId} existe déjà`);
      return ticketId;
    }

    // Crée le ticket
    this.incrementChainHeight();
    this.bumpST();
    window.pendingBackups[ticketId] = { 
      sender, 
      receiver, 
      createdAt: Date.now(),
      status: 'pending'
    };

    this.l1Info(`📦 Ticket créé (L1) : ${sender} → ${receiver} (${ticketId})`);
    this.emit('ticketCreated', { id: ticketId, sender, receiver });
    
    // Mise à jour UI si disponible
    this.tryUpdateUI();

    return ticketId;
  }

  generateTicketId(sender, receiver) {
    const timestamp = Date.now().toString(36);
    const random = Math.floor(Math.random() * 1e6).toString(36);
    return `${sender}-${receiver}-${timestamp}-${random}`;
  }

  finalizeTicket(ticketId) {
    if (!window.pendingBackups) window.pendingBackups = {};

    // Recherche tolérante (ID exact ou partial match)
    const foundKey = this.findTicketKey(ticketId);

    if (foundKey) {
      const ticket = window.pendingBackups[foundKey];
      ticket.status = 'finalized';
      ticket.finalizedAt = Date.now();
      
      delete window.pendingBackups[foundKey];

      this.l1Ack(`✅ Finalité confirmée pour ${ticketId}`);
      this.emit('ticketFinalized', { id: ticketId, ticket });
      
      // Notifications UI
      this.tryUpdateUI();
      this.tryEphemAdd(`📩 Ticket ${ticketId} livré avec succès`);
    } else {
      this.l1Warning(`Ticket ${ticketId} introuvable pour finalisation`);
    }

    return ticketId;
  }

  findTicketKey(ticketId) {
    const keys = Object.keys(window.pendingBackups);
    
    // Recherche exacte d'abord
    if (keys.includes(ticketId)) return ticketId;
    
    // Recherche partielle
    return keys.find(key => 
      key.includes(ticketId) || ticketId.includes(key)
    );
  }

  getPendingTickets() {
    return { ...window.pendingBackups }; // Copie défensive
  }

  getPendingTicketCount() {
    return Object.keys(window.pendingBackups).length;
  }

  /**
   * === PURGE AVANCÉE ===
   */
  purgeOldTickets(maxKeep = 14) {
    if (typeof window.paused !== "undefined" && window.paused) {
      return false;
    }

    const logPanel = document.querySelector("#middle-log");
    if (!logPanel) return false;

    // Statistiques pré-purge
    const preStats = this.gatherPurgeStats(logPanel);

    // Étape 1: Nettoyage sélectif
    this.removeNoiseLines(logPanel);

    // Étape 2: Purge standard
    this.limitLogLines(logPanel, maxKeep);

    // Étape 3: Animation
    this.animatePurgeEffect(logPanel);

    // Statistiques post-purge
    const postStats = this.gatherPurgeStats(logPanel);
    
    // Journalisation
    this.logPurgeActivity(preStats, postStats);

    // Mémorisation pour éviter le spam
    window._lastPurgeTime = Date.now();
    this.emit('purgeCompleted', { before: preStats, after: postStats });

    return true;
  }

  removeNoiseLines(logPanel) {
    const noisePatterns = [
      /présent \(Up\)/i,
      /heartbeat/i,
      /ping/i
    ];

    logPanel.querySelectorAll("div").forEach(element => {
      const text = element.textContent || '';
      if (noisePatterns.some(pattern => pattern.test(text))) {
        element.remove();
      }
    });
  }

  limitLogLines(logPanel, maxLines) {
    const logLines = Array.from(logPanel.querySelectorAll("div"));
    const totalLines = logLines.length;
    
    if (totalLines > maxLines) {
      const toRemove = logLines.slice(0, totalLines - maxLines);
      toRemove.forEach(el => el.remove());
    }
  }

  gatherPurgeStats(logPanel) {
    return {
      timestamp: Date.now(),
      totalLines: logPanel.querySelectorAll("div").length,
      logPanelHeight: logPanel.scrollHeight
    };
  }

  animatePurgeEffect(logPanel) {
    const duration = 700;
    
    logPanel.style.transition = `transform ${duration}ms ease, opacity ${duration}ms ease`;
    logPanel.style.transform = "scaleY(0.95)";
    logPanel.style.opacity = "0.8";
    
    setTimeout(() => {
      logPanel.style.transform = "scaleY(1)";
      logPanel.style.opacity = "1";
    }, duration);
  }

  logPurgeActivity(preStats, postStats) {
    const removedLines = preStats.totalLines - postStats.totalLines;
    
    this.l1Info(`🧹 Purge sélective (L1) - ${removedLines} lignes supprimées`);
    this.tryEphemAdd(`🧹 Purge sélective (L1) - ${removedLines} lignes`);
  }

  /**
   * === PURGE AUTOMATIQUE ===
   */
  startAutoPurge(intervalMs = 12000) {
    if (this.autoPurgeInterval) {
      clearInterval(this.autoPurgeInterval);
    }

    console.log(`🔄 AutoPurge L1 activée (${intervalMs / 1000}s)`);
    
    this.autoPurgeInterval = setInterval(() => {
      if (typeof window.paused === "undefined" || !window.paused) {
        this.purgeOldTickets();
      }
    }, intervalMs);

    this.emit('autoPurgeStarted', { interval: intervalMs });
  }

  stopAutoPurge() {
    if (this.autoPurgeInterval) {
      clearInterval(this.autoPurgeInterval);
      this.autoPurgeInterval = null;
      this.emit('autoPurgeStopped');
    }
  }

  /**
   * === UTILITAIRES UI ===
   */
  tryUpdateUI() {
    try {
      if (typeof window.updateVitalFixed === 'function') {
        window.updateVitalFixed();
      }
    } catch {
      // Silencieux - l'UI n'est peut-être pas encore chargée
    }
  }

  tryEphemAdd(message) {
    try {
      if (typeof window.ephemAdd === 'function') {
        window.ephemAdd(message);
      }
    } catch {
      // Silencieux
    }
  }

  /**
   * === MÉTHODES DE DIAGNOSTIC ===
   */
  getStats() {
    return {
      chainHeight: this.getChainHeight(),
      stIndex: this.getSTIndex(),
      pendingTickets: this.getPendingTicketCount(),
      logBufferSize: this.logBuffer.length,
      listeners: Object.fromEntries(
        Array.from(this.listeners.entries()).map(([event, callbacks]) => 
          [event, callbacks.size]
        )
      )
    };
  }

  exportState() {
    return {
      timestamp: Date.now(),
      stats: this.getStats(),
      logBuffer: this.getLogBuffer(),
      pendingTickets: this.getPendingTickets()
    };
  }

  /**
   * === NETTOYAGE ===
   */
  destroy() {
    this.stopAutoPurge();
    this.listeners.clear();
    this.clearLogBuffer();
    this.emit('destroyed');
  }
}

// Export de la classe principale
export { L1Engine as L1Mini }; // Pour compatibilité avec l'ancien nom