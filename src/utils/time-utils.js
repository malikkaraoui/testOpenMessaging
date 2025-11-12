/**
 * ===========================================
 * UTILITAIRES TEMPORELS
 * ===========================================
 */

export class TimeUtils {
  static pad2(n) {
    return String(n).padStart(2, '0');
  }

  static formatTime(seconds) {
    const h = TimeUtils.pad2(Math.floor(seconds / 3600));
    const m = TimeUtils.pad2(Math.floor((seconds % 3600) / 60));
    const s = TimeUtils.pad2(Math.floor(seconds % 60));
    return `${h}:${m}:${s}`;
  }

  static createDelay(ms, speedFactor = 1, pausedCheck = null) {
    return new Promise(resolve => {
      let elapsed = 0;
      
      function step() {
        // Vérifie si on est en pause
        if (pausedCheck && pausedCheck()) {
          setTimeout(step, 100);
          return;
        }
        
        elapsed += 100;
        if (elapsed >= ms * speedFactor) {
          resolve();
        } else {
          setTimeout(step, 100);
        }
      }
      
      step();
    });
  }

  static startChrono(updateCallback, intervalMs = 200) {
    let chronoSeconds = 0;
    let speedFactor = 1;
    let paused = false;

    const interval = setInterval(() => {
      if (!paused) {
        chronoSeconds += (intervalMs / 1000) / speedFactor;
        updateCallback(TimeUtils.formatTime(chronoSeconds));
      }
    }, intervalMs);

    return {
      setSpeed: (factor) => { speedFactor = factor; },
      setPaused: (isPaused) => { paused = isPaused; },
      getSeconds: () => chronoSeconds,
      stop: () => clearInterval(interval)
    };
  }

  static createThrottle(func, delay) {
    let inThrottle;
    return function(...args) {
      if (!inThrottle) {
        func.apply(this, args);
        inThrottle = true;
        setTimeout(() => inThrottle = false, delay);
      }
    };
  }

  static createDebounce(func, delay) {
    let timeoutId;
    return function(...args) {
      clearTimeout(timeoutId);
      timeoutId = setTimeout(() => func.apply(this, args), delay);
    };
  }
}