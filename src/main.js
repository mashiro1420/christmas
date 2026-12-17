import { loadGiftConfig } from './config.js';
import { createGiftState } from './state.js';
import { initUI } from './ui.js';
import { mountChristmasScene } from './scene.js';

async function bootstrap() {
  const canvas = document.getElementById('scene-canvas');
  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const config = await loadGiftConfig('./config.json');
  const state = createGiftState();

  let sceneApi = null;

  function handleLightUp() {
    if (!state.startLighting(reducedMotion)) return;
    sceneApi?.triggerBurst();
    if (config.audioSrc && !state.audioPlaying) {
      ui.setAudioPlaying(true);
    }
    ui.syncHud();
  }

  function handleReplay() {
    state.reset();
    ui.syncHud();
  }

  const ui = initUI({
    config,
    state,
    onRequestLightUp: handleLightUp,
    onRequestReplay: handleReplay
  });

  try {
    sceneApi = mountChristmasScene({
      canvas,
      config,
      state,
      reducedMotion,
      isModalOpen: ui.isModalOpen,
      onStarClick: handleLightUp,
      onMemoryClick: (idx) => ui.openMemoryModal(idx),
      onPhaseChange: () => ui.syncHud()
    });
  } catch (err) {
    const warn = document.createElement('div');
    warn.className = 'fallback-banner';
    warn.textContent = 'Không khởi tạo được cảnh 3D WebGL. Hãy kiểm tra kết nối mạng hoặc thử trình duyệt khác.';
    document.body.appendChild(warn);
    console.error(err);
  }
}

bootstrap();
