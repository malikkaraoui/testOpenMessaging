/**
 * ===========================================
 * UTILITAIRES D'ANIMATIONS ET EFFETS VISUELS
 * ===========================================
 */

import { DOMUtils } from './dom-utils.js';

export class AnimationUtils {
  // Couleurs des halos par utilisateur
  static HALO_CLASSES = {
    malik: 'halo-malik',
    laura: 'halo-laura',
    anais: 'halo-anais'
  };

  static BADGE_STATES = {
    connected: 'connected',
    sync: 'sync',
    disconnected: 'disconnected',
    executing: 'executing'
  };

  /**
   * Ajoute un halo coloré à un nœud
   */
  static addHalo(nodeId, sender = 'malik') {
    const element = DOMUtils.$(`#${nodeId}`);
    if (!element) return;

    // Supprime tous les halos existants
    Object.values(AnimationUtils.HALO_CLASSES).forEach(className => {
      element.classList.remove(className);
    });

    // Ajoute le nouveau halo
    const haloClass = AnimationUtils.HALO_CLASSES[sender] || AnimationUtils.HALO_CLASSES.malik;
    element.classList.add(haloClass);
  }

  /**
   * Supprime tous les halos d'un nœud
   */
  static removeAllHalos(nodeId) {
    const element = DOMUtils.$(`#${nodeId}`);
    if (!element) return;

    Object.values(AnimationUtils.HALO_CLASSES).forEach(className => {
      element.classList.remove(className);
    });
  }

  /**
   * Déplace un halo d'un nœud à un autre
   */
  static moveHalo(fromNodeId, toNodeId, sender = 'malik') {
    if (fromNodeId) {
      AnimationUtils.removeAllHalos(fromNodeId);
    }
    if (toNodeId) {
      AnimationUtils.addHalo(toNodeId, sender);
    }
  }

  /**
   * Animation de clignotement pour destination
   */
  static blinkDestination(nodeId, duration = 900) {
    const element = DOMUtils.$(`#${nodeId}`);
    if (!element) return;

    element.classList.add('blink-dest');
    setTimeout(() => {
      element.classList.remove('blink-dest');
    }, duration);
  }

  /**
   * Change l'état du badge d'un nœud
   */
  static setBadgeState(nodeId, state) {
    const badgeElement = DOMUtils.$(`#badge-${nodeId}`);
    if (!badgeElement) return;

    // Reset classes
    badgeElement.className = 'badge';
    
    // Ajoute la nouvelle classe d'état
    if (AnimationUtils.BADGE_STATES[state]) {
      badgeElement.classList.add(AnimationUtils.BADGE_STATES[state]);
    }
  }

  /**
   * Animation de purge pour les panneaux de logs
   */
  static animatePurge(elementId, duration = 700) {
    const element = DOMUtils.$(elementId);
    if (!element) return;

    element.style.transition = `transform ${duration/1000}s ease, opacity ${duration/1000}s ease`;
    element.style.transform = 'scaleY(0.95)';
    element.style.opacity = '0.8';

    setTimeout(() => {
      element.style.transform = 'scaleY(1)';
      element.style.opacity = '1';
    }, duration);
  }

  /**
   * Effet de fade pour les éléments éphémères
   */
  static fadeOut(element, duration = 350, onComplete = null) {
    if (!element) return;

    element.classList.add('ephem-fade');
    
    if (onComplete) {
      setTimeout(onComplete, duration);
    }
  }

  /**
   * Utilitaire pour créer des transitions fluides
   */
  static createTransition(element, properties, duration = 300, easing = 'ease') {
    if (!element) return;

    const transitionValue = Object.keys(properties)
      .map(prop => `${prop} ${duration}ms ${easing}`)
      .join(', ');
    
    element.style.transition = transitionValue;
    
    // Applique les propriétés
    Object.assign(element.style, properties);
  }

  /**
   * Animation de pulsation pour éléments actifs
   */
  static pulse(element, duration = 1000) {
    if (!element) return;

    element.style.animation = `pulse ${duration}ms infinite alternate`;
  }

  /**
   * Arrête toutes les animations sur un élément
   */
  static stopAnimations(element) {
    if (!element) return;

    element.style.animation = 'none';
    element.style.transition = 'none';
  }
}