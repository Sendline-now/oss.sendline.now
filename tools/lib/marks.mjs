// The library marks are a seven-sided patch, the shape of Sendline's first mark, in the library's colour, with the
// library's glyph knocked out in a dark ink of the same hue, the way sendline.now pairs a section colour with its ink.
// The wordmarks keep that first logo's lettering: one stroke of 7, square caps, round joins, a 42-unit advance and a
// 6–48 cap height, with the two-part rule underneath. Sendline's own logo is the brand kit's, in brand/sendline/.

export const patch = 'M60 6 L105 24 L114 72 L84 110 H36 L6 72 L15 24 Z';
export const rim = 'M60 15 L96 30 L103 69 L79 100 H41 L17 69 L24 30 Z';

export const letters = {
  A: 'M4 48 L17 6 L30 48 M8.5 34 H25.5',
  B: 'M4 27 H19 C27 27 28 6 18 6 H4 V48 H19 C31 48 31 27 19 27',
  C: 'M30 6 H12 C4 6 2 14 2 27 C2 40 4 48 12 48 H30',
  D: 'M4 6 V48 H16 C28 48 32 40 32 27 C32 14 28 6 16 6 Z',
  E: 'M30 6 H4 V48 H30 M4 27 H25',
  G: 'M30 6 H12 C4 6 2 14 2 27 C2 40 4 48 12 48 H30 V28 H18',
  H: 'M4 6 V48 M30 6 V48 M4 27 H30',
  I: 'M4 6 H30 M17 6 V48 M4 48 H30',
  K: 'M4 6 V48 M30 6 L8 27 M15 21 L30 48',
  L: 'M4 6 V48 H30',
  M: 'M4 48 V6 L17 30 L30 6 V48',
  N: 'M4 48 V6 L30 48 V6',
  O: 'M12 6 H22 C30 6 32 14 32 27 C32 40 30 48 22 48 H12 C4 48 2 40 2 27 C2 14 4 6 12 6 Z',
  P: 'M4 48 V6 H18 C27 6 30 11 30 17 C30 23 27 28 18 28 H4',
  R: 'M4 48 V6 H18 C27 6 30 11 30 17 C30 23 27 28 18 28 H4 M18 28 L30 48',
  S: 'M30 6 H10 C3 6 3 26 10 26 H24 C31 26 31 48 24 48 H4',
  T: 'M4 6 H30 M17 6 V48',
  U: 'M4 6 V34 C4 44 8 48 14 48 H20 C26 48 30 44 30 34 V6',
  4: 'M23 48 V6 L4 34 H31',
};

export const marks = {
  mongo4s: {
    word: 'MONGO4S',
    colour: '#5bbf7a',
    ink: '#061a0b',
    glyph: [
      'M40 40 a20 9 0 1 0 40 0 a20 9 0 1 0 -40 0',
      'M40 40 V76 a20 9 0 0 0 40 0 V40',
      'M40 58 a20 9 0 0 0 40 0',
    ],
    small: ['M38 38 a22 10 0 1 0 44 0 a22 10 0 1 0 -44 0', 'M38 38 V78 a22 10 0 0 0 44 0 V38'],
    smallStroke: 13,
  },
  logging4s: {
    word: 'LOGGING4S',
    colour: '#e5b54a',
    ink: '#1f1500',
    glyph: ['M34 45 L48 59 L34 73', 'M58 45 H86', 'M58 59 H80', 'M58 73 H70'],
    small: ['M28 42 L46 60 L28 78', 'M60 46 H92', 'M60 74 H80'],
    smallStroke: 14,
  },
  metrics4s: {
    word: 'METRICS4S',
    colour: '#52b6ea',
    ink: '#021a29',
    glyph: ['M43 82 V66', 'M60 82 V50', 'M77 82 V34'],
    small: ['M38 86 V66', 'M60 86 V48', 'M82 86 V30'],
    smallStroke: 15,
  },
  oauth4s: {
    word: 'OAUTH4S',
    colour: '#a892f0',
    ink: '#110a2e',
    glyph: ['M32 58 a12 12 0 1 0 24 0 a12 12 0 1 0 -24 0', 'M56 58 H88', 'M72 58 V74', 'M88 58 V68'],
    small: ['M26 58 a15 15 0 1 0 30 0 a15 15 0 1 0 -30 0', 'M56 58 H92 V78'],
    smallStroke: 14,
  },
  clickhouse4s: {
    word: 'CLICKHOUSE4S',
    colour: '#ffcb38',
    ink: '#241906',
    glyph: ['M36 54 V74', 'M52 38 V84', 'M68 48 V84', 'M84 40 V66', 'M84 81 V81'],
    small: ['M36 50 V74', 'M60 34 V88', 'M84 44 V74'],
    smallStroke: 15,
  },
  surreal4s: {
    word: 'SURREAL4S',
    colour: '#f27fa5',
    ink: '#2b0714',
    glyph: [
      'M34 70 a7.5 7.5 0 1 0 15 0 a7.5 7.5 0 1 0 -15 0',
      'M52.5 42 a7.5 7.5 0 1 0 15 0 a7.5 7.5 0 1 0 -15 0',
      'M71 70 a7.5 7.5 0 1 0 15 0 a7.5 7.5 0 1 0 -15 0',
      'M46 63 L55.5 49',
      'M64.5 49 L74 63',
    ],
    small: [
      'M28 74 a8 8 0 1 0 16 0 a8 8 0 1 0 -16 0',
      'M52 38 a8 8 0 1 0 16 0 a8 8 0 1 0 -16 0',
      'M76 74 a8 8 0 1 0 16 0 a8 8 0 1 0 -16 0',
      'M41 66 L55 46',
      'M65 46 L79 66',
    ],
    smallStroke: 11,
  },
  opensearch4s: {
    word: 'OPENSEARCH4S',
    colour: '#43cdbd',
    ink: '#03211d',
    glyph: ['M35 53 a18 18 0 1 0 36 0 a18 18 0 1 0 -36 0', 'M66 66 L81 81'],
    small: ['M28 52 a22 22 0 1 0 44 0 a22 22 0 1 0 -44 0', 'M67 69 L88 90'],
    smallStroke: 14,
  },
  errand4s: {
    word: 'ERRAND4S',
    colour: '#b7d653',
    ink: '#171f04',
    glyph: ['M35 41 H58', 'M35 77 H58', 'M35 59 H87', 'M75 46 L88 59 L75 72'],
    small: ['M28 36 H54', 'M28 60 H90', 'M28 84 H54', 'M72 40 L92 60 L72 80'],
    smallStroke: 14,
  },
  testkit4s: {
    word: 'TESTKIT4S',
    colour: '#d68bea',
    ink: '#230a2b',
    glyph: ['M45 36 H75', 'M51 36 V52 L37 80 H83 L69 52 V36', 'M60 67 V67'],
    small: ['M42 32 H78', 'M51 32 V50 L31 86 H89 L69 50 V32'],
    smallStroke: 13,
  },
  limits4s: {
    word: 'LIMITS4S',
    colour: '#f4856b',
    ink: '#2b0c05',
    glyph: ['M34 71 a26 26 0 0 1 52 0', 'M60 71 L73 52'],
    small: ['M28 74 a32 32 0 0 1 64 0', 'M60 74 L78 50'],
    smallStroke: 14,
  },
  bridge4s: {
    word: 'BRIDGE4S',
    colour: '#b4bec9',
    ink: '#0d141b',
    stroke: 7,
    glyph: ['M28 71 H92', 'M45 35 V85', 'M75 35 V85', 'M45 38 C50 63 70 63 75 38', 'M45 38 C42 54 37 64 28 71', 'M75 38 C78 54 83 64 92 71'],
    small: ['M22 78 H98', 'M42 30 V94', 'M78 30 V94', 'M42 34 C48 66 72 66 78 34'],
    smallStroke: 11,
  },
};

export const advance = 42;
export const markGap = 150;

export const wordWidth = (word) => (word.length - 1) * advance + 32;
export const lockupWidth = (word) => markGap + wordWidth(word) + 6;

// The patch can be drawn the other way round — the library's colour as the glyph on a patch of its ink — for a mark
// that has to sit on a plate of the library's own colour.
export const markBody = (mark, { inverted = false } = {}) => {
  const fill = inverted ? mark.ink : mark.colour;
  const line = inverted ? mark.colour : mark.ink;

  return `<path fill="${fill}" d="${patch}"/>
    <path fill="none" stroke="${line}" stroke-width="4" opacity="0.85" d="${rim}"/>
    <g fill="none" stroke="${line}" stroke-width="${mark.stroke ?? 10}" stroke-linecap="round" stroke-linejoin="round">
${mark.glyph.map((d) => `      <path d="${d}"/>`).join('\n')}
    </g>`;
};

export const smallBody = (mark) => `<path fill="${mark.colour}" d="${patch}"/>
    <g fill="none" stroke="${mark.ink}" stroke-width="${mark.smallStroke}" stroke-linecap="round" stroke-linejoin="round">
${mark.small.map((d) => `      <path d="${d}"/>`).join('\n')}
    </g>`;

// The rule breaks where the name meets the shared 4S.
export const wordBody = (word, letterInk, ruleColour, x, y, { id } = {}) => {
  const split = word.length - 2;
  const nameEnd = (split - 1) * advance + 32;
  const suffixStart = split * advance + 4;
  const gap = (nameEnd + suffixStart) / 2;
  const glyphs = [...word].map((letter, i) => `    <path transform="translate(${i * advance})" d="${letters[letter]}"/>`).join('\n');
  const rules = `
    <path stroke="${ruleColour}" stroke-width="5" d="M4 66 H${gap - 3}"/>
    <path stroke="${ruleColour}" stroke-width="5" d="M${gap + 3} 66 H${(word.length - 1) * advance + 30}"/>`;

  return `<g ${id ? `id="${id}" ` : ''}aria-label="${word}" transform="translate(${x} ${y})"
     fill="none" stroke="${letterInk}" stroke-width="7" stroke-linecap="square" stroke-linejoin="round">
${glyphs}${rules}
  </g>`;
};

export const inlineSvg = (body, { label, className = 'mark', viewBox = '0 0 120 120' } = {}) =>
  `<svg class="${className}" viewBox="${viewBox}" ${label ? `role="img" aria-label="${label}"` : 'aria-hidden="true"'}>${body}</svg>`;
