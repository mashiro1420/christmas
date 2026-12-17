const LIGHTING_RATE_PER_SEC = 0.44;

/**
 * Creates the pure state machine controlling the light-up ceremony and viewed memories.
 */
export function createGiftState() {
  return {
    phase: 'unlit',
    lightProgress: 0,
    viewedMemories: new Set(),
    activeMemoryIdx: 0,
    audioPlaying: false,

    startLighting(reducedMotion = false) {
      if (this.phase !== 'unlit') return false;
      if (reducedMotion) {
        this.lightProgress = 1;
        this.phase = 'lit';
        return true;
      }
      this.lightProgress = 0;
      this.phase = 'lighting';
      return true;
    },

    advanceLighting(dt) {
      if (this.phase !== 'lighting') return false;
      this.lightProgress = Math.min(1, this.lightProgress + dt * LIGHTING_RATE_PER_SEC);
      if (this.lightProgress >= 1) {
        this.phase = 'lit';
        return true;
      }
      return false;
    },

    markMemoryViewed(idx) {
      this.activeMemoryIdx = idx;
      this.viewedMemories.add(idx);
    },

    allMemoriesViewed(totalCount) {
      return this.viewedMemories.size >= totalCount;
    },

    reset() {
      this.phase = 'unlit';
      this.lightProgress = 0;
    }
  };
}
