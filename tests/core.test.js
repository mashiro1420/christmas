import test from 'node:test';
import assert from 'node:assert/strict';
import { normalizeGiftConfig, DEFAULT_CONFIG } from '../src/config.js';
import { createGiftState } from '../src/state.js';

test('normalizeGiftConfig fills defaults on empty input', () => {
  const cfg = normalizeGiftConfig(null);
  assert.equal(cfg.title, DEFAULT_CONFIG.title);
  assert.equal(cfg.recipient, DEFAULT_CONFIG.recipient);
  assert.equal(cfg.memories.length, 3);
  assert.equal(cfg.audioSrc, '');
});

test('normalizeGiftConfig caps memories at max 3 and trims fields', () => {
  const cfg = normalizeGiftConfig({
    title: '  NOEL 2026  ',
    recipient: '  Cún Iu  ',
    audioSrc: '  assets/audio/song.mp3  ',
    memories: [
      { id: 1, title: '  A ', ornamentColor: '#112233', treeHeightRatio: 0.8 },
      { id: 2, title: 'B' },
      { id: 3, title: 'C' },
      { id: 4, title: 'Should be dropped' }
    ]
  });

  assert.equal(cfg.title, 'NOEL 2026');
  assert.equal(cfg.recipient, 'Cún Iu');
  assert.equal(cfg.audioSrc, 'assets/audio/song.mp3');
  assert.equal(cfg.memories.length, 3);
  assert.equal(cfg.memories[0].title, 'A');
  assert.equal(cfg.memories[0].ornamentColor, '#112233');
  assert.equal(cfg.memories[0].treeHeightRatio, 0.8);
});

test('createGiftState transitions unlit -> lighting -> lit and tracks viewed memories', () => {
  const state = createGiftState();
  assert.equal(state.phase, 'unlit');
  assert.equal(state.lightProgress, 0);

  state.startLighting(false);
  assert.equal(state.phase, 'lighting');

  const completedEarly = state.advanceLighting(1.0);
  assert.equal(completedEarly, false);
  assert.equal(state.phase, 'lighting');
  assert.ok(state.lightProgress > 0 && state.lightProgress < 1);

  const completedNow = state.advanceLighting(2.0);
  assert.equal(completedNow, true);
  assert.equal(state.phase, 'lit');
  assert.equal(state.lightProgress, 1);

  state.markMemoryViewed(0);
  state.markMemoryViewed(2);
  assert.equal(state.allMemoriesViewed(3), false);
  state.markMemoryViewed(1);
  assert.equal(state.allMemoriesViewed(3), true);

  state.reset();
  assert.equal(state.phase, 'unlit');
  assert.equal(state.lightProgress, 0);
  assert.equal(state.viewedMemories.size, 3);
});

test('createGiftState completes instantly when reducedMotion is true', () => {
  const state = createGiftState();
  state.startLighting(true);
  assert.equal(state.phase, 'lit');
  assert.equal(state.lightProgress, 1);
});
