function safeAssetUri(path) {
  if (!path) return '';
  try {
    return encodeURI(decodeURI(path));
  } catch {
    return encodeURI(path);
  }
}

function createPlaceholderSvg(idx, total) {
  const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  svg.setAttribute('viewBox', '0 0 400 300');
  svg.setAttribute('width', '100%');
  svg.setAttribute('height', '100%');

  const rect = document.createElementNS('http://www.w3.org/2000/svg', 'rect');
  rect.setAttribute('width', '400');
  rect.setAttribute('height', '300');
  rect.setAttribute('fill', '#0b1c24');
  svg.appendChild(rect);

  const border = document.createElementNS('http://www.w3.org/2000/svg', 'rect');
  border.setAttribute('x', '18');
  border.setAttribute('y', '18');
  border.setAttribute('width', '364');
  border.setAttribute('height', '264');
  border.setAttribute('rx', '8');
  border.setAttribute('fill', 'none');
  border.setAttribute('stroke', 'rgba(255,210,125,0.45)');
  border.setAttribute('stroke-dasharray', '6 6');
  border.setAttribute('stroke-width', '2');
  svg.appendChild(border);

  const t1 = document.createElementNS('http://www.w3.org/2000/svg', 'text');
  t1.setAttribute('x', '200');
  t1.setAttribute('y', '142');
  t1.setAttribute('text-anchor', 'middle');
  t1.setAttribute('fill', '#ffd27d');
  t1.setAttribute('font-family', 'Playfair Display, serif');
  t1.setAttribute('font-size', '22');
  t1.textContent = `Ảnh kỷ niệm ${idx + 1} / ${total}`;
  svg.appendChild(t1);

  const t2 = document.createElementNS('http://www.w3.org/2000/svg', 'text');
  t2.setAttribute('x', '200');
  t2.setAttribute('y', '174');
  t2.setAttribute('text-anchor', 'middle');
  t2.setAttribute('fill', 'rgba(255,247,230,0.72)');
  t2.setAttribute('font-family', 'Nunito, sans-serif');
  t2.setAttribute('font-size', '14');
  t2.textContent = `Chèn ảnh thật vào config.json → memories[${idx}].imageSrc`;
  svg.appendChild(t2);

  return svg;
}

/**
 * Initializes HUD, audio toggle, Polaroid memory modal, and Christmas letter modal.
 */
export function initUI({ config, state, onRequestLightUp, onRequestReplay }) {
  document.getElementById('page-title').textContent = config.title;
  document.getElementById('page-subtitle').textContent =
    `TO ${config.recipient} · MERRY CHRISTMAS ${config.year}`;

  const hintTextEl = document.getElementById('hint-text');
  const lightBtn = document.getElementById('light-btn');
  const memoryPillsWrap = document.getElementById('memory-pills');
  const memoryPillBtns = Array.from(document.querySelectorAll('.memory-pill'));
  const letterBtn = document.getElementById('letter-btn');
  const replayBtn = document.getElementById('replay-btn');
  const audioBtn = document.getElementById('audio-btn');
  const iconOff = document.getElementById('audio-icon-off');
  const iconOn = document.getElementById('audio-icon-on');
  const bgMusicEl = document.getElementById('bg-music');

  const memoryDialog = document.getElementById('memory-dialog');
  const letterDialog = document.getElementById('letter-dialog');

  if (config.audioSrc) {
    bgMusicEl.src = safeAssetUri(config.audioSrc);
    audioBtn.setAttribute('title', 'Bật/Tắt nhạc');
    audioBtn.setAttribute('aria-label', 'Bật nhạc Giáng Sinh');
  }

  let hintResetTimer = null;
  let unlockAttached = false;

  function syncAudioButton(playing) {
    audioBtn.classList.toggle('is-muted', !playing);
    audioBtn.setAttribute('aria-label', playing ? 'Tắt nhạc Giáng Sinh' : 'Bật nhạc Giáng Sinh');
    iconOff.classList.toggle('is-hidden', playing);
    iconOn.classList.toggle('is-hidden', !playing);
  }

  function clearUnlockListeners() {
    if (!unlockAttached) return;
    unlockAttached = false;
    window.removeEventListener('pointerdown', unlockOnGesture, { capture: true });
    window.removeEventListener('keydown', unlockOnGesture, { capture: true });
  }

  function unlockOnGesture(e) {
    if (e.target instanceof Node && audioBtn.contains(e.target)) return;
    clearUnlockListeners();
    setAudioPlaying(true);
  }

  function attachUnlockListeners() {
    if (unlockAttached) return;
    unlockAttached = true;
    window.addEventListener('pointerdown', unlockOnGesture, { capture: true });
    window.addEventListener('keydown', unlockOnGesture, { capture: true });
  }

  function syncHud() {
    const total = config.memories.length;
    if (!hintResetTimer) {
      if (state.phase === 'unlit') {
        hintTextEl.textContent = 'Chạm ngôi sao hoặc bấm nút bên dưới để thắp sáng cây thông';
      } else if (state.phase === 'lighting') {
        hintTextEl.textContent = 'Đang thắp sáng dải ánh sáng lên đỉnh cây...';
      } else {
        const viewedCount = state.viewedMemories.size;
        hintTextEl.textContent = viewedCount < total
          ? `Kéo để xoay cây · Chạm ${total} quả châu để mở kỷ niệm (${viewedCount}/${total})`
          : 'Đã mở hết kỷ niệm · Bạn có thể mở thư Giáng Sinh rồi đó!';
      }
    }

    if (state.phase === 'unlit') {
      lightBtn.classList.remove('is-hidden');
      memoryPillsWrap.classList.add('is-hidden');
      letterBtn.classList.add('is-hidden');
      replayBtn.classList.add('is-hidden');
    } else if (state.phase === 'lighting') {
      lightBtn.classList.add('is-hidden');
    } else {
      lightBtn.classList.add('is-hidden');
      memoryPillsWrap.classList.remove('is-hidden');
      letterBtn.classList.remove('is-hidden');
      replayBtn.classList.remove('is-hidden');

      const ready = state.allMemoriesViewed(total);
      letterBtn.classList.toggle('is-subtle', !ready);
      letterBtn.classList.toggle('is-ready', ready);
    }

    memoryPillBtns.forEach((btn, idx) => {
      btn.classList.toggle('is-hidden', idx >= total);
      btn.classList.toggle('is-viewed', state.viewedMemories.has(idx));
      btn.classList.toggle('is-active', memoryDialog.open && state.activeMemoryIdx === idx);
    });
  }

  function showTemporaryHint(msg) {
    hintTextEl.textContent = msg;
    if (hintResetTimer) clearTimeout(hintResetTimer);
    hintResetTimer = setTimeout(() => {
      hintResetTimer = null;
      syncHud();
    }, 2600);
  }

  function setAudioPlaying(shouldPlay) {
    if (!config.audioSrc) {
      state.audioPlaying = false;
      syncAudioButton(false);
      return;
    }
    if (!shouldPlay) {
      clearUnlockListeners();
      state.audioPlaying = false;
      syncAudioButton(false);
      bgMusicEl.pause();
      return;
    }

    Promise.resolve(bgMusicEl.play())
      .then(() => {
        clearUnlockListeners();
        state.audioPlaying = true;
        syncAudioButton(true);
      })
      .catch(() => {
        state.audioPlaying = false;
        syncAudioButton(false);
        attachUnlockListeners();
      });
  }

  function renderMemoryModal(idx) {
    const total = config.memories.length;
    const mem = config.memories[idx];
    if (!mem) return;

    state.markMemoryViewed(idx);
    const mediaBox = document.getElementById('memory-media');
    mediaBox.innerHTML = '';
    if (mem.imageSrc) {
      const img = document.createElement('img');
      img.src = safeAssetUri(mem.imageSrc);
      img.alt = mem.title;
      mediaBox.appendChild(img);
    } else {
      mediaBox.appendChild(createPlaceholderSvg(idx, total));
    }

    document.getElementById('memory-title').textContent = mem.title;
    document.getElementById('memory-date').textContent = mem.date;
    document.getElementById('memory-desc').textContent = mem.caption;
    document.getElementById('memory-counter').textContent = `${idx + 1} / ${total}`;
    syncHud();
  }

  function openMemoryModal(idx) {
    renderMemoryModal(idx);
    if (!memoryDialog.open) memoryDialog.showModal();
    syncHud();
  }

  function openLetterModal() {
    document.getElementById('letter-title').textContent = config.letter.title;
    const bodyEl = document.getElementById('letter-body');
    bodyEl.innerHTML = '';
    config.letter.paragraphs.forEach((text) => {
      const p = document.createElement('p');
      p.textContent = text;
      bodyEl.appendChild(p);
    });
    document.getElementById('letter-sign').textContent = config.letter.signature;
    if (!letterDialog.open) letterDialog.showModal();
  }

  lightBtn.addEventListener('click', onRequestLightUp);
  replayBtn.addEventListener('click', onRequestReplay);
  letterBtn.addEventListener('click', openLetterModal);
  audioBtn.addEventListener('click', () => {
    if (!config.audioSrc) {
      showTemporaryHint('Chưa gắn file nhạc MP3 (sẽ thêm sau trong config.json)');
      return;
    }
    clearUnlockListeners();
    setAudioPlaying(!state.audioPlaying);
  });

  memoryPillBtns.forEach((btn) => {
    btn.addEventListener('click', () => openMemoryModal(Number(btn.dataset.memoryIdx)));
  });

  document.getElementById('memory-close').addEventListener('click', () => {
    memoryDialog.close();
    syncHud();
  });
  document.getElementById('letter-close').addEventListener('click', () => letterDialog.close());

  document.getElementById('memory-prev').addEventListener('click', () => {
    const total = config.memories.length;
    renderMemoryModal((state.activeMemoryIdx - 1 + total) % total);
  });
  document.getElementById('memory-next').addEventListener('click', () => {
    const total = config.memories.length;
    renderMemoryModal((state.activeMemoryIdx + 1) % total);
  });

  [memoryDialog, letterDialog].forEach((dlg) => {
    dlg.addEventListener('click', (e) => {
      if (e.target === dlg) {
        dlg.close();
        syncHud();
      }
    });
  });

  syncHud();
  if (config.audioSrc) {
    setAudioPlaying(true);
  }
  return {
    syncHud,
    openMemoryModal,
    setAudioPlaying,
    isModalOpen: () => memoryDialog.open || letterDialog.open
  };
}
