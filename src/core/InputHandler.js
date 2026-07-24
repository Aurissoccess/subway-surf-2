/**
 * InputHandler - Manages Keyboard and Touch (Swipe) events
 */
export class InputHandler {
  constructor() {
    this.listeners = {
      left: [],
      right: [],
      jump: [],
      slide: [],
      pause: [],
      action: []
    };

    this.touchStartX = 0;
    this.touchStartY = 0;
    this.minSwipeDistance = 30; // Threshold in pixels

    this.initKeyboard();
    this.initTouch();
  }

  on(event, callback) {
    if (this.listeners[event]) {
      this.listeners[event].push(callback);
    }
  }

  emit(event) {
    if (this.listeners[event]) {
      this.listeners[event].forEach(cb => cb());
    }
  }

  initKeyboard() {
    window.addEventListener('keydown', (e) => {
      // Prevent default scrolling for arrow keys & space
      if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(e.code)) {
        e.preventDefault();
      }

      switch (e.code) {
        case 'ArrowLeft':
        case 'KeyA':
          this.emit('left');
          break;
        case 'ArrowRight':
        case 'KeyD':
          this.emit('right');
          break;
        case 'ArrowUp':
        case 'KeyW':
        case 'Space':
          this.emit('jump');
          this.emit('action');
          break;
        case 'ArrowDown':
        case 'KeyS':
          this.emit('slide');
          break;
        case 'KeyP':
        case 'Escape':
          this.emit('pause');
          break;
      }
    });
  }

  initTouch() {
    window.addEventListener('touchstart', (e) => {
      if (e.touches.length > 0) {
        this.touchStartX = e.touches[0].clientX;
        this.touchStartY = e.touches[0].clientY;
      }
    }, { passive: true });

    window.addEventListener('touchend', (e) => {
      if (e.changedTouches.length > 0) {
        const deltaX = e.changedTouches[0].clientX - this.touchStartX;
        const deltaY = e.changedTouches[0].clientY - this.touchStartY;

        if (Math.abs(deltaX) > Math.abs(deltaY)) {
          // Horizontal Swipe
          if (Math.abs(deltaX) > this.minSwipeDistance) {
            if (deltaX > 0) {
              this.emit('right');
            } else {
              this.emit('left');
            }
          }
        } else {
          // Vertical Swipe
          if (Math.abs(deltaY) > this.minSwipeDistance) {
            if (deltaY < 0) {
              this.emit('jump');
              this.emit('action');
            } else {
              this.emit('slide');
            }
          }
        }
      }
    }, { passive: true });
  }
}
