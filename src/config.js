const MAX_MEMORIES = 3;

export const DEFAULT_CONFIG = {
  title: 'MERRY CHRISTMAS',
  recipient: 'HIỀN',
  year: '2026',
  audioSrc: '',
  memories: [
    {
      id: 1,
      title: 'Kỷ niệm 1 — Mùa đông bên nhau',
      date: '2026',
      caption: 'Chỗ này sẽ đặt tấm ảnh kỷ niệm thứ nhất của hai đứa kèm một đoạn ghi chú ngắn gọn, ấm áp.',
      imageSrc: '',
      ornamentColor: '#d93848',
      treeHeightRatio: 0.72,
      treeAngleRad: 0.35
    },
    {
      id: 2,
      title: 'Kỷ niệm 2 — Chuyến đi đáng nhớ',
      date: '2026',
      caption: 'Chỗ này dành cho tấm ảnh thứ hai — một khoảnh khắc vui vẻ hoặc ngố tàu nhất năm nay.',
      imageSrc: '',
      ornamentColor: '#ffd27d',
      treeHeightRatio: 0.48,
      treeAngleRad: 2.45
    },
    {
      id: 3,
      title: 'Kỷ niệm 3 — Điều nhỏ xíu bình yên',
      date: '2026',
      caption: 'Chỗ này dành cho tấm ảnh thứ ba trước khi bước sang đêm Giáng Sinh thật trọn vẹn.',
      imageSrc: '',
      ornamentColor: '#3ad195',
      treeHeightRatio: 0.25,
      treeAngleRad: 4.55
    }
  ],
  letter: {
    title: 'Giáng Sinh An Lành, Cún Iu!',
    paragraphs: [
      'Cảm ơn "nàng thơ Logistics" đã đồng hành cùng chàng trai IT thêm một mùa Giáng Sinh nữa.',
      'Năm nay không cuộn trang dọc nữa mà gói gọn cả bầu trời tuyết, ánh đèn và 3 kỷ niệm nhỏ của tụi mình lên cây thông này.',
      'Chúc em một mùa Giáng Sinh thật ấm áp, luôn khỏe mạnh, cười thật nhiều và tiếp tục nắm tay anh đi qua nhiều mùa Noel nữa nhé!'
    ],
    signature: 'Mạnh'
  }
};

function cleanStr(val, fallback) {
  return typeof val === 'string' && val.trim() !== '' ? val.trim() : fallback;
}

/**
 * Normalizes untrusted config JSON and enforces the 3-memory cap.
 */
export function normalizeGiftConfig(raw) {
  const src = raw && typeof raw === 'object' ? raw : {};
  const rawMemories = Array.isArray(src.memories) && src.memories.length > 0
    ? src.memories.slice(0, MAX_MEMORIES)
    : DEFAULT_CONFIG.memories;

  const memories = rawMemories.map((item, idx) => {
    const fallback = DEFAULT_CONFIG.memories[idx % DEFAULT_CONFIG.memories.length];
    const m = item && typeof item === 'object' ? item : {};
    return {
      id: m.id ?? idx + 1,
      title: cleanStr(m.title, fallback.title),
      date: cleanStr(m.date, fallback.date),
      caption: cleanStr(m.caption, fallback.caption),
      imageSrc: typeof m.imageSrc === 'string' ? m.imageSrc.trim() : '',
      ornamentColor: cleanStr(m.ornamentColor, fallback.ornamentColor),
      treeHeightRatio: typeof m.treeHeightRatio === 'number' ? m.treeHeightRatio : fallback.treeHeightRatio,
      treeAngleRad: typeof m.treeAngleRad === 'number' ? m.treeAngleRad : fallback.treeAngleRad
    };
  });

  const rawLetter = src.letter && typeof src.letter === 'object' ? src.letter : {};
  const paragraphs = Array.isArray(rawLetter.paragraphs) && rawLetter.paragraphs.length > 0
    ? rawLetter.paragraphs.map((p) => String(p))
    : DEFAULT_CONFIG.letter.paragraphs;

  return {
    title: cleanStr(src.title, DEFAULT_CONFIG.title),
    recipient: cleanStr(src.recipient, DEFAULT_CONFIG.recipient),
    year: cleanStr(src.year, DEFAULT_CONFIG.year),
    audioSrc: typeof src.audioSrc === 'string' ? src.audioSrc.trim() : '',
    memories,
    letter: {
      title: cleanStr(rawLetter.title, DEFAULT_CONFIG.letter.title),
      paragraphs,
      signature: cleanStr(rawLetter.signature, DEFAULT_CONFIG.letter.signature)
    }
  };
}

/**
 * Loads config JSON from a static path with safe fallback to DEFAULT_CONFIG.
 */
export async function loadGiftConfig(url = './config.json') {
  try {
    const res = await fetch(url, { cache: 'no-store' });
    if (!res.ok) return normalizeGiftConfig(null);
    return normalizeGiftConfig(await res.json());
  } catch {
    return normalizeGiftConfig(null);
  }
}
