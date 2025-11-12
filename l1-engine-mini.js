// l1-engine-mini.js — version corrigée et stabilisée
export class L1Mini {
  constructor() {
    // === Système d'événements internes ===
    this.listeners = {};

    // === Variables globales réseau ===
    window.l1LogBuffer = window.l1LogBuffer || [];
    if (typeof window.chainHeight !== "number") window.chainHeight = 0;
    if (typeof window.stIndex !== "number") window.stIndex = 0;
    if (!window.pendingBackups || typeof window.pendingBackups !== "object") {
      window.pendingBackups = {};
    }
  }

  // === Gestion des abonnements ===
  on(event, callback) {
    if (!this.listeners[event]) this.listeners[event] = [];
    this.listeners[event].push(callback);
  }

  emit(event, data) {
    if (this.listeners[event]) {
      for (const cb of this.listeners[event]) cb(data);
    }
  }

  // === Événements L1 de base ===
  l1Ack(msg) {
    this.emit("ack", msg);
  }
  l1Info(msg) {
    this.emit("info", msg);
  }
  l1Join(name) {
    this.emit("join", name);
  }

  // === Incrément du ST (compteur hexadécimal) ===
  _bumpST() {
    window.stIndex = (window.stIndex + 1) & 0xffff;
  }

  // === Création d’un ticket dans la L1 ===
  createTicket({ sender, receiver, id }) {
    const rid = String(
      id || `${sender}-${receiver}-${Math.floor(Math.random() * 1e6)}`
    );
    if (window.pendingBackups[rid]) return rid;

    window.chainHeight += 1;
    this._bumpST();
    window.pendingBackups[rid] = { sender, receiver };

    this.l1Info(`📦 Ticket créé (L1) : ${sender} → ${receiver} (${rid})`);
    try {
      updateVitalFixed?.();
    } catch {}

    return rid;
  }

  // === Finalisation d’un ticket ===
  finalizeTicket(rid) {
    if (!window.pendingBackups) window.pendingBackups = {};

    // tolérance sur inversion d'ID
    let foundKey = Object.keys(window.pendingBackups).find(
      (k) => k === rid || k.includes(rid) || rid.includes(k)
    );

    if (foundKey) {
      delete window.pendingBackups[foundKey];
    }

    this.l1Ack(`✅ Finalité confirmée pour ${rid}`);
    try {
      ephemAdd?.(`📩 Ticket ${rid} livré avec succès`);
      updateVitalFixed?.();
    } catch (e) {
      console.warn("⚠️ finalizeTicket : erreur d’émission UI", e);
    }

    return rid;
  }

  // === Purge sélective des tickets et logs ===
  purgeOldTickets(maxKeep = 14) {
    if (typeof paused !== "undefined" && paused) return;

    const logPanel = document.querySelector("#middle-log");
    if (!logPanel) return;

    // 🧹 Étape 1 — Supprimer les lignes inutiles
    logPanel.querySelectorAll("div").forEach((el) => {
      if (el.textContent.includes("présent (Up)")) el.remove();
    });

    // 🧽 Étape 2 — Purge standard
    const logLines = logPanel.querySelectorAll("div");
    const totalLines = logLines.length;
    if (totalLines > maxKeep) {
      const toRemove = Array.from(logLines).slice(0, totalLines - maxKeep);
      toRemove.forEach((el) => el.remove());
    }

    // ✨ Étape 3 — Animation visuelle
    logPanel.style.transition = "transform 0.5s ease, opacity 0.5s ease";
    logPanel.style.transform = "scaleY(0.95)";
    logPanel.style.opacity = "0.8";
    setTimeout(() => {
      logPanel.style.transform = "scaleY(1)";
      logPanel.style.opacity = "1";
    }, 700);

    // 🪶 Étape 4 — Journaliser la purge
    this.l1Info("🧹 Purge sélective (L1)");
    try {
      ephemAdd?.("🧹 Purge sélective (L1)");
    } catch {}

    // ⏱️ Étape 5 — Mémorise le moment de purge
    window._lastPurgeTime = Date.now();

    return true;
  }

  // === Lancement d’une purge automatique ===
  startAutoPurge(intervalMs = 12000) {
    console.log("🔄 AutoPurge activée chaque", intervalMs / 1000, "s");
    setInterval(() => {
      if (typeof paused === "undefined" || !paused) {
        this.purgeOldTickets();
      }
    }, intervalMs);
  }
}
