/**
 * ===========================================
 * GESTIONNAIRE RÉSEAU ET SIMULATION
 * ===========================================
 */

import { TimeUtils } from '../utils/time-utils.js';
import { AnimationUtils } from '../utils/animation-utils.js';

export class NetworkManager {
  constructor(stateManager, uiController) {
    this.state = stateManager;
    this.ui = uiController;
    
    // Configuration
    this.extraCounter = 100;
    this.extraNamesPool = [
      "Léo", "Sofia", "Kai", "Iris", "Nina", "Hugo", "Amir", "Lina", 
      "Eli", "Noa", "Sami", "Lara", "Yanis", "Mila", "Zoé", "Adam", 
      "Nora", "Luan", "Aya", "Eden", "Maya", "Owen", "Jade", "Luca", 
      "Eliott", "Noah", "Léna", "Sara", "Tom", "Nils", "Inès", "Yara", 
      "Paul", "Chloé", "Yohan"
    ];
    
    this.zzBuffer = [];
    this.lastKevinOnline = null;
  }

  /**
   * === UTILITAIRES DE ROUTAGE ===
   */
  pickRelays(from, to, maxRelays = 2) {
    const allNodes = this.state.getOnlineNodes();
    const candidates = allNodes.filter(nodeId => 
      nodeId !== from && nodeId !== to
    );

    // Mélange l'array (Fisher-Yates)
    for (let i = candidates.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [candidates[i], candidates[j]] = [candidates[j], candidates[i]];
    }

    const relayCount = Math.min(
      1 + Math.floor(Math.random() * maxRelays), 
      candidates.length
    );
    
    return candidates.slice(0, relayCount);
  }

  generateMessageId(prefix = 'msg', from = '', to = '') {
    const random = Math.floor(Math.random() * 100000);
    return `${prefix}-${from}-${to}-${random}`;
  }

  /**
   * === GESTION DES PARTICIPANTS DYNAMIQUES ===
   */
  generateUniqueName() {
    let attempts = 0;
    const registry = this.state.getState('nodeRegistry');
    
    while (attempts < 200) {
      const baseName = this.extraNamesPool[
        Math.floor(Math.random() * this.extraNamesPool.length)
      ];
      
      if (!registry[baseName]) {
        return baseName;
      }
      attempts++;
    }
    
    // Fallback
    this.extraCounter++;
    return `U${this.extraCounter}`;
  }

  addParticipants(count) {
    const added = [];
    
    for (let i = 0; i < count; i++) {
      const name = this.generateUniqueName();
      this.extraCounter++;
      
      const nodeData = {
        id: `u#${this.extraCounter}`,
        role: 'user',
        online: true
      };
      
      this.state.addNode(name, nodeData);
      this.startAutoTraffic(name);
      added.push(name);
      
      if (window.L1) {
        window.L1.l1Join(`${name} rejoint (nouveau)`);
      }
    }
    
    return added;
  }

  removeExtraParticipants() {
    const coreNodes = ['malik', 'laura', 'anais', 'xx', 'yy', 'zz', 'kevin'];
    const registry = this.state.getState('nodeRegistry');
    const removed = [];
    
    Object.keys(registry).forEach(nodeId => {
      if (!coreNodes.includes(nodeId)) {
        this.state.removeNode(nodeId);
        removed.push(nodeId);
      }
    });
    
    return removed;
  }

  /**
   * === SIMULATION DU TRAFFIC AUTOMATIQUE ===
   */
  startAutoTraffic(senderId) {
    const intervalCallback = () => {
      if (this.state.isPaused()) return;
      
      const sender = this.state.getNodeById(senderId);
      if (!sender || !sender.online) return;
      
      const onlineNodes = this.state.getOnlineNodes();
      const receivers = onlineNodes.filter(nodeId => nodeId !== senderId);
      
      if (receivers.length === 0) return;
      
      const receiverId = receivers[Math.floor(Math.random() * receivers.length)];
      const messageId = this.generateMessageId('auto', senderId, receiverId);
      const hops = this.pickRelays(senderId, receiverId);
      
      this.ui?.ephemAdd?.(`✈︎ ${messageId} ${senderId} → ${receiverId} (auto)`);
      
      this.sendChain({
        id: messageId,
        from: senderId,
        hops,
        to: receiverId,
        sender: senderId
      });
    };
    
    this.state.setAutoTimer(senderId, intervalCallback, 2000);
  }

  /**
   * === LOGIQUE D'ENVOI DE MESSAGES ===
   */
  async sendChain({ id: messageId, from, hops, to, sender }) {
    this.state.incrementSent();
    this.ui?.updateCounter?.();
    
    // Liaison avec le moteur L1
    if (window.L1?.createTicket) {
      window.L1.createTicket({ 
        sender: from, 
        receiver: to, 
        id: messageId 
      });
    }
    
    const fullRoute = [from, ...hops, to].join(' → ');
    this.ui?.ephemAdd?.(`✈︎ ${messageId} ${fullRoute} (départ)`);
    
    // Animation de départ
    AnimationUtils.moveHalo(null, from, sender);
    AnimationUtils.setBadgeState(from, 'executing');
    this.ui?.log?.(from, `📤 Envoi ${messageId} → ${to}`);
    
    await TimeUtils.createDelay(280, this.state.getSpeedFactor(), () => this.state.isPaused());
    
    // Routage à travers les relais
    let previousNode = from;
    for (const hop of hops) {
      await this.relayMessage(previousNode, hop, messageId, sender);
      previousNode = hop;
    }
    
    // Relais final vers destination
    await this.relayMessage(previousNode, to, messageId, sender);
    
    // Livraison finale
    const participants = [from, ...hops];
    await this.deliverMessage(to, messageId, participants, sender, previousNode);
    
    if (window.L1) {
      window.L1.l1Info(`Bloc ajouté : ${messageId}`);
    }
    
    await TimeUtils.createDelay(240, this.state.getSpeedFactor(), () => this.state.isPaused());
  }

  async relayMessage(fromNodeId, toNodeId, messageId, sender) {
    AnimationUtils.moveHalo(fromNodeId, toNodeId, sender);
    AnimationUtils.setBadgeState(toNodeId, 'executing');
    
    this.ui?.log?.(toNodeId, `📥 ${messageId} ← ${fromNodeId}`);
    this.ui?.ephemAdd?.(`✈︎ ${messageId} ${fromNodeId} → ${toNodeId} (relay)`);
    
    await TimeUtils.createDelay(260, this.state.getSpeedFactor(), () => this.state.isPaused());
    
    AnimationUtils.setBadgeState(toNodeId, 'connected');
  }

  async deliverMessage(destId, messageId, participantsToPurge, sender, prevNode) {
    AnimationUtils.moveHalo(prevNode, destId, sender);
    AnimationUtils.setBadgeState(destId, 'executing');
    
    this.ui?.log?.(destId, `📩 ${messageId} reçu !`);
    this.ui?.log?.(destId, `💾 Sauvegarde locale`);
    this.ui?.ephemAdd?.(`📩 ${messageId} livré à ${destId}`);
    
    if (window.L1) {
      window.L1.l1Ack(`${destId} confirme réception ${messageId}`);
      window.L1.finalizeTicket?.(messageId);
    }
    
    // Mise à jour des compteurs blockchain
    this.state.incrementChainHeight();
    this.state.bumpSTIndex();
    
    await TimeUtils.createDelay(900, this.state.getSpeedFactor(), () => this.state.isPaused());
    
    // Animation finale
    AnimationUtils.removeAllHalos(destId);
    AnimationUtils.blinkDestination(destId);
    AnimationUtils.setBadgeState(destId, 'connected');
    
    this.state.incrementDelivered();
    this.ui?.updateCounter?.();
    
    // Purge des logs participants
    if (participantsToPurge) {
      participantsToPurge.forEach(nodeId => {
        this.ui?.clearLog?.(nodeId);
      });
    }
    
    await TimeUtils.createDelay(120, this.state.getSpeedFactor(), () => this.state.isPaused());
  }

  /**
   * === GESTION SPÉCIALE DE KEVIN (cycles on/off) ===
   */
  isKevinOnlineForRound(round) {
    return ((round - 1) % 6) < 3;
  }

  async handleKevinState(round) {
    const shouldBeOnline = this.isKevinOnlineForRound(round);
    
    if (this.lastKevinOnline === null) {
      // Première initialisation
      this.lastKevinOnline = shouldBeOnline;
      this.state.setNodeOnline('kevin', shouldBeOnline);
      
      AnimationUtils.setBadgeState('kevin', shouldBeOnline ? 'connected' : 'disconnected');
      
      if (window.L1) {
        window.L1.l1Info(shouldBeOnline ? 'Kevin présent (Up)' : 'Kevin hors-ligne (Down)');
      }
      return;
    }
    
    if (shouldBeOnline !== this.lastKevinOnline) {
      this.state.setNodeOnline('kevin', shouldBeOnline);
      
      if (shouldBeOnline) {
        // Kevin se reconnecte
        AnimationUtils.setBadgeState('kevin', 'sync');
        if (window.L1) window.L1.l1Info('Kevin se resynchronise…');
        
        await TimeUtils.createDelay(400, this.state.getSpeedFactor(), () => this.state.isPaused());
        
        AnimationUtils.setBadgeState('kevin', 'connected');
        if (window.L1) window.L1.l1Join('Kevin');
        
        // Flush des messages en attente
        if (this.zzBuffer.length > 0) {
          if (window.L1) {
            window.L1.l1Info(`Flush ZZ → Kevin : ${this.zzBuffer.length} msg`);
          }
          
          for (const msgId of this.zzBuffer) {
            this.ui?.log?.('kevin', `📩 ${msgId} reçu après reco`);
            await TimeUtils.createDelay(160, this.state.getSpeedFactor(), () => this.state.isPaused());
            this.ui?.ephemAdd?.(`📤 ZZ restitue ${msgId} à Kevin`);
          }
          
          this.zzBuffer = [];
          this.state.setState('offlineBuffers.ZZ', 0);
        }
      } else {
        // Kevin se déconnecte
        AnimationUtils.setBadgeState('kevin', 'disconnected');
        if (window.L1) window.L1.l1Info('Kevin se déconnecte');
      }
      
      this.lastKevinOnline = shouldBeOnline;
    }
  }

  /**
   * === SIMULATION GLOBALE ===
   */
  async startRandomTrafficLoop() {
    const loop = async () => {
      if (this.state.isPaused()) {
        setTimeout(loop, 500);
        return;
      }
      
      const onlineNodes = this.state.getOnlineNodes();
      
      if (onlineNodes.length > 4) {
        const senderId = onlineNodes[Math.floor(Math.random() * onlineNodes.length)];
        let receiverId = senderId;
        let guard = 0;
        
        while (receiverId === senderId && guard < 20) {
          receiverId = onlineNodes[Math.floor(Math.random() * onlineNodes.length)];
          guard++;
        }
        
        const messageId = this.generateMessageId('rnd', senderId, receiverId);
        const route = this.pickRelays(senderId, receiverId);
        
        this.ui?.ephemAdd?.(`✈︎ ${messageId} ${senderId} → ${receiverId} (via ${route.join(' → ') || '—'})`);
        
        await this.sendChain({
          id: messageId,
          from: senderId,
          hops: route,
          to: receiverId,
          sender: senderId
        });
        
        this.ui?.vitalEvent?.(`✅ ${receiverId} a accusé réception de ${messageId}`);
      }
      
      setTimeout(loop, 4000 + Math.random() * 2000);
    };
    
    setTimeout(loop, 3000); // Démarrage initial
  }

  async startScenarioLoop() {
    let round = 1;
    
    const scenarioStep = async () => {
      await this.handleKevinState(round);
      
      const m2l = `m2l-${round}`;
      const l2m = `l2m-${round}`;
      const a2m = `a2m-${round}`;
      
      // Messages en parallèle du scenario de base
      await Promise.all([
        this.sendChain({
          id: m2l, 
          from: 'malik', 
          hops: ['xx', 'yy', 'zz'], 
          to: 'laura', 
          sender: 'malik'
        }),
        
        (async () => {
          await TimeUtils.createDelay(500, this.state.getSpeedFactor(), () => this.state.isPaused());
          await this.sendChain({
            id: l2m, 
            from: 'laura', 
            hops: ['zz', 'yy', 'xx'], 
            to: 'malik', 
            sender: 'laura'
          });
        })(),
        
        (async () => {
          await TimeUtils.createDelay(600, this.state.getSpeedFactor(), () => this.state.isPaused());
          this.ui?.log?.('anais', '📝 Rédige un message…');
          await TimeUtils.createDelay(220, this.state.getSpeedFactor(), () => this.state.isPaused());
          await this.sendChain({
            id: a2m, 
            from: 'anais', 
            hops: ['xx'], 
            to: 'malik', 
            sender: 'anais'
          });
        })()
      ]);
      
      round++;
      setTimeout(scenarioStep, 800);
    };
    
    scenarioStep();
  }
}