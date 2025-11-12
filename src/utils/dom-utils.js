/**
 * ===========================================
 * UTILITAIRES DOM ET INTERFACE
 * ===========================================
 */

export class DOMUtils {
  static $(selector) {
    return document.querySelector(selector);
  }

  static $$(selector) {
    return document.querySelectorAll(selector);
  }

  static createElement(tag, className = '', textContent = '') {
    const element = document.createElement(tag);
    if (className) element.className = className;
    if (textContent) element.textContent = textContent;
    return element;
  }

  static createLogLine(text, className = 'cell-log-line') {
    return DOMUtils.createElement('div', className, text);
  }

  static clearElement(element) {
    if (element) {
      element.replaceChildren();
    }
  }

  static appendToElement(parent, child) {
    if (parent && child) {
      parent.appendChild(child);
    }
  }

  static prependToElement(parent, child) {
    if (parent && child) {
      parent.insertBefore(child, parent.firstChild);
    }
  }

  static limitChildElements(parent, maxCount) {
    if (!parent) return;
    
    while (parent.childElementCount > maxCount) {
      parent.removeChild(parent.lastChild);
    }
  }

  static removeOldestElements(parent, keepCount) {
    if (!parent) return;
    
    const children = Array.from(parent.children);
    const totalCount = children.length;
    
    if (totalCount > keepCount) {
      const toRemove = children.slice(0, totalCount - keepCount);
      toRemove.forEach(el => el.remove());
    }
  }

  static updateTextContent(selector, text) {
    const element = DOMUtils.$(selector);
    if (element) element.textContent = text;
  }

  static toggleClass(element, className, condition) {
    if (element) {
      if (condition) {
        element.classList.add(className);
      } else {
        element.classList.remove(className);
      }
    }
  }

  static setAttributes(element, attributes) {
    if (element && attributes) {
      Object.entries(attributes).forEach(([key, value]) => {
        element.setAttribute(key, value);
      });
    }
  }

  static scrollToBottom(element) {
    if (element) {
      element.scrollTop = element.scrollHeight;
    }
  }
}

/**
 * ===========================================
 * GESTIONNAIRE DE LOGS MODULAIRE
 * ===========================================
 */
export class LogManager {
  constructor(containerId, maxLines = 3) {
    this.container = DOMUtils.$(containerId);
    this.maxLines = maxLines;
  }

  add(message, prepend = false) {
    if (!this.container) return;

    const line = DOMUtils.createLogLine(message);
    
    if (prepend) {
      DOMUtils.prependToElement(this.container, line);
    } else {
      DOMUtils.appendToElement(this.container, line);
    }

    DOMUtils.limitChildElements(this.container, this.maxLines);
  }

  clear() {
    DOMUtils.clearElement(this.container);
  }

  setMaxLines(maxLines) {
    this.maxLines = maxLines;
    DOMUtils.limitChildElements(this.container, this.maxLines);
  }
}