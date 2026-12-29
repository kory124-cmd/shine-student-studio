(() => {
  'use strict';

  const STORAGE_KEY = 'shine.avatar.v1';

  const DEFAULTS = {
    version: 1,
    nickname: '학생간호사',
    hairStyle: 'bob',
    hairColor: '#24242b',
    skin: '#f6d2b6',
    expression: 'smile',
    outfit: 'coat',
    glasses: 'none',
    prop: 'stethoscope',
    badgeColor: '#1d4ed8'
  };

  const OPTIONS = {
    hairStyle: [
      { id: 'short', label: '숏컷' },
      { id: 'two-block', label: '투블럭' },
      { id: 'bob', label: '단발' },
      { id: 'medium', label: '중단발' },
      { id: 'long', label: '긴 생머리' },
      { id: 'bun', label: '로우번' }
    ],
    hairColor: [
      { id: '#24242b', label: '흑발' },
      { id: '#4a3228', label: '다크브라운' },
      { id: '#7a4f34', label: '초코브라운' },
      { id: '#525b6c', label: '애쉬그레이' },
      { id: '#1c2f4f', label: '딥네이비' }
    ],
    skin: [
      { id: '#fde8d7', label: '밝은 톤' },
      { id: '#f6d2b6', label: '자연 톤' },
      { id: '#e5b894', label: '따뜻한 톤' },
      { id: '#cc9a74', label: '건강한 톤' }
    ],
    expression: [
      { id: 'smile', label: '환한 미소' },
      { id: 'calm', label: '차분' },
      { id: 'focus', label: '집중' },
      { id: 'warm', label: '다정' }
    ],
    outfit: [
      { id: 'coat', label: '실습 가운' },
      { id: 'navy-scrub', label: '네이비 스크럽' },
      { id: 'mint-scrub', label: '민트 스크럽' },
      { id: 'campus', label: '관악 캐주얼' }
    ],
    glasses: [
      { id: 'none', label: '없음' },
      { id: 'round', label: '둥근테' },
      { id: 'square', label: '사각테' }
    ],
    prop: [
      { id: 'stethoscope', label: '청진기' },
      { id: 'clipboard', label: '차트 보드' },
      { id: 'tumbler', label: '텀블러' },
      { id: 'none', label: '없음' }
    ],
    badgeColor: [
      { id: '#1d4ed8', label: 'SNU 블루' },
      { id: '#0f6b63', label: '클리니컬 민트' },
      { id: '#4338ca', label: '인디고' },
      { id: '#b45309', label: '앰버' }
    ]
  };

  function validOption(key, value) {
    return OPTIONS[key].some(item => item.id === value) ? value : DEFAULTS[key];
  }

  function sanitizeNickname(raw) {
    const clean = String(raw ?? '').replace(/\s+/g, ' ').trim().slice(0, 10);
    return clean || DEFAULTS.nickname;
  }

  function normalize(raw) {
    const src = raw && typeof raw === 'object' ? raw : {};
    return {
      version: 1,
      nickname: sanitizeNickname(src.nickname),
      hairStyle: validOption('hairStyle', src.hairStyle),
      hairColor: validOption('hairColor', src.hairColor),
      skin: validOption('skin', src.skin),
      expression: validOption('expression', src.expression),
      outfit: validOption('outfit', src.outfit),
      glasses: validOption('glasses', src.glasses),
      prop: validOption('prop', src.prop),
      badgeColor: validOption('badgeColor', src.badgeColor)
    };
  }

  function load() {
    try {
      const saved = JSON.parse(localStorage.getItem(STORAGE_KEY) || 'null');
      return normalize(saved);
    } catch {
      return { ...DEFAULTS };
    }
  }

  function save(config) {
    const clean = normalize(config);
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(clean));
    } catch {
      // Ignore storage failures in restricted contexts.
    }
    return clean;
  }

  function randomize(currentNickname) {
    const pick = key => OPTIONS[key][Math.floor(Math.random() * OPTIONS[key].length)].id;
    return normalize({
      nickname: currentNickname || DEFAULTS.nickname,
      hairStyle: pick('hairStyle'),
      hairColor: pick('hairColor'),
      skin: pick('skin'),
      expression: pick('expression'),
      outfit: pick('outfit'),
      glasses: pick('glasses'),
      prop: pick('prop'),
      badgeColor: pick('badgeColor')
    });
  }

  function hairBackSvg(style, color) {
    if (style === 'long') {
      return `<path d="M29 52 Q27 98 31 124 L89 124 Q93 98 91 52 Z" fill="${color}" stroke="#16283f" stroke-width="2" stroke-linejoin="round"/>`;
    }
    if (style === 'medium') {
      return `<path d="M31 52 Q28 84 35 100 L85 100 Q92 84 89 52 Z" fill="${color}" stroke="#16283f" stroke-width="2" stroke-linejoin="round"/>`;
    }
    if (style === 'bob') {
      return `<path d="M32 50 Q30 76 38 86 L82 86 Q90 76 88 50 Z" fill="${color}" stroke="#16283f" stroke-width="2" stroke-linejoin="round"/>`;
    }
    if (style === 'bun') {
      return `
        <circle cx="88" cy="70" r="13" fill="${color}" stroke="#16283f" stroke-width="2"/>
        <path d="M77 65 Q85 60 93 67" fill="none" stroke="rgba(255,255,255,0.22)" stroke-width="2" stroke-linecap="round"/>
      `;
    }
    return '';
  }

  function hairFrontSvg(style, color) {
    if (style === 'short') {
      return `<path d="M36 53 C35 30 47 21 60 21 C73 21 85 30 84 53 C81 42 74 37 64 38 C55 39 46 37 36 53 Z" fill="${color}" stroke="#16283f" stroke-width="2" stroke-linejoin="round"/>`;
    }
    if (style === 'two-block') {
      return `
        <path d="M35 55 C33 29 46 19 61 19 C76 19 87 30 85 55 C81 44 74 38 66 41 C58 44 48 39 35 55 Z" fill="${color}" stroke="#16283f" stroke-width="2" stroke-linejoin="round"/>
        <path d="M49 34 Q57 42 63 35" fill="none" stroke="#16283f" stroke-width="1.6" stroke-linecap="round"/>
      `;
    }
    if (style === 'bob' || style === 'medium') {
      return `
        <path d="M34 56 C33 29 45 20 60 20 C75 20 87 29 86 56 C82 43 75 37 65 37 C54 37 45 41 34 56 Z" fill="${color}" stroke="#16283f" stroke-width="2" stroke-linejoin="round"/>
      `;
    }
    if (style === 'long') {
      return `
        <path d="M33 60 C32 29 45 19 60 19 C75 19 88 29 87 60 C82 43 73 36 60 36 C47 36 38 43 33 60 Z" fill="${color}" stroke="#16283f" stroke-width="2" stroke-linejoin="round"/>
      `;
    }
    // bun
    return `
      <path d="M35 54 C34 29 46 21 60 21 C74 21 86 29 85 54 C80 42 72 36 60 36 C48 36 40 42 35 54 Z" fill="${color}" stroke="#16283f" stroke-width="2" stroke-linejoin="round"/>
    `;
  }

  function faceSvg(expression) {
    if (expression === 'calm') {
      return `
        <path d="M44 50 Q49 48 53 50" fill="none" stroke="#16283f" stroke-width="2" stroke-linecap="round"/>
        <path d="M67 50 Q71 48 76 50" fill="none" stroke="#16283f" stroke-width="2" stroke-linecap="round"/>
        <circle cx="49" cy="57" r="2.7" fill="#16283f"/>
        <circle cx="71" cy="57" r="2.7" fill="#16283f"/>
        <circle cx="48" cy="56" r="0.9" fill="#fff"/>
        <circle cx="70" cy="56" r="0.9" fill="#fff"/>
        <path d="M54 68 Q60 71 66 68" fill="none" stroke="#16283f" stroke-width="2.1" stroke-linecap="round"/>
      `;
    }
    if (expression === 'focus') {
      return `
        <path d="M44 49 L53 51" fill="none" stroke="#16283f" stroke-width="2.2" stroke-linecap="round"/>
        <path d="M76 49 L67 51" fill="none" stroke="#16283f" stroke-width="2.2" stroke-linecap="round"/>
        <circle cx="49" cy="57" r="2.8" fill="#16283f"/>
        <circle cx="71" cy="57" r="2.8" fill="#16283f"/>
        <circle cx="48" cy="56" r="0.9" fill="#fff"/>
        <circle cx="70" cy="56" r="0.9" fill="#fff"/>
        <path d="M55 69 L65 69" fill="none" stroke="#16283f" stroke-width="2.1" stroke-linecap="round"/>
      `;
    }
    if (expression === 'warm') {
      return `
        <path d="M44 50 Q49 47 54 50" fill="none" stroke="#16283f" stroke-width="1.9" stroke-linecap="round"/>
        <path d="M66 50 Q71 47 76 50" fill="none" stroke="#16283f" stroke-width="1.9" stroke-linecap="round"/>
        <path d="M45 58 Q49 53 53 58" fill="none" stroke="#16283f" stroke-width="2.3" stroke-linecap="round"/>
        <path d="M67 58 Q71 53 75 58" fill="none" stroke="#16283f" stroke-width="2.3" stroke-linecap="round"/>
        <ellipse cx="42" cy="63" rx="4.2" ry="2.2" fill="#f4978e" opacity="0.5"/>
        <ellipse cx="78" cy="63" rx="4.2" ry="2.2" fill="#f4978e" opacity="0.5"/>
        <path d="M53 67 Q60 73 67 67" fill="none" stroke="#16283f" stroke-width="2.2" stroke-linecap="round"/>
      `;
    }
    // smile
    return `
      <path d="M44 49 Q49 47 54 49" fill="none" stroke="#16283f" stroke-width="2" stroke-linecap="round"/>
      <path d="M66 49 Q71 47 76 49" fill="none" stroke="#16283f" stroke-width="2" stroke-linecap="round"/>
      <circle cx="49" cy="57" r="2.9" fill="#16283f"/>
      <circle cx="71" cy="57" r="2.9" fill="#16283f"/>
      <circle cx="48" cy="55.9" r="1" fill="#fff"/>
      <circle cx="70" cy="55.9" r="1" fill="#fff"/>
      <ellipse cx="42" cy="63" rx="3.8" ry="2" fill="#f4978e" opacity="0.42"/>
      <ellipse cx="78" cy="63" rx="3.8" ry="2" fill="#f4978e" opacity="0.42"/>
      <path d="M53 67 Q60 74 67 67" fill="none" stroke="#16283f" stroke-width="2.3" stroke-linecap="round"/>
    `;
  }

  function glassesSvg(glasses) {
    if (glasses === 'round') {
      return `
        <g fill="rgba(255,255,255,0.22)" stroke="#243854" stroke-width="1.9">
          <circle cx="49" cy="57" r="7.5"/>
          <circle cx="71" cy="57" r="7.5"/>
          <path d="M56.5 57 L63.5 57" fill="none"/>
          <path d="M38 56 L41.5 56.5M78.5 56.5 L82 56" fill="none"/>
        </g>
      `;
    }
    if (glasses === 'square') {
      return `
        <g fill="rgba(255,255,255,0.22)" stroke="#1e293b" stroke-width="1.9">
          <rect x="41" y="51" width="15.5" height="11.5" rx="3"/>
          <rect x="63.5" y="51" width="15.5" height="11.5" rx="3"/>
          <path d="M56.5 56 L63.5 56" fill="none"/>
          <path d="M38 55.5 L41 55.5M79 55.5 L82 55.5" fill="none"/>
        </g>
      `;
    }
    return '';
  }

  function outfitSvg(outfit, badgeColor) {
    if (outfit === 'navy-scrub') {
      return `
        <path d="M22 128 C23 99 35 88 60 88 C85 88 97 99 98 128 Z" fill="#17335c" stroke="#16283f" stroke-width="2.2"/>
        <path d="M48 88 L60 104 L72 88" fill="#0f2342" stroke="#16283f" stroke-width="1.8" stroke-linejoin="round"/>
        <rect x="70" y="104" width="15" height="11" rx="2.5" fill="#fff" stroke="#16283f" stroke-width="1.4"/>
        <rect x="70" y="104" width="15" height="3.8" rx="1.5" fill="${badgeColor}"/>
      `;
    }
    if (outfit === 'mint-scrub') {
      return `
        <path d="M22 128 C23 99 35 88 60 88 C85 88 97 99 98 128 Z" fill="#1c7a70" stroke="#16283f" stroke-width="2.2"/>
        <path d="M48 88 L60 104 L72 88" fill="#135d55" stroke="#16283f" stroke-width="1.8" stroke-linejoin="round"/>
        <rect x="70" y="104" width="15" height="11" rx="2.5" fill="#fff" stroke="#16283f" stroke-width="1.4"/>
        <rect x="70" y="104" width="15" height="3.8" rx="1.5" fill="${badgeColor}"/>
      `;
    }
    if (outfit === 'campus') {
      return `
        <path d="M22 128 C23 99 35 88 60 88 C85 88 97 99 98 128 Z" fill="#2c446c" stroke="#16283f" stroke-width="2.2"/>
        <path d="M49 88 Q60 98 71 88" fill="none" stroke="#dbe7f9" stroke-width="3.2" stroke-linecap="round"/>
        <rect x="52" y="103" width="16" height="6" rx="3" fill="#dbe7f9" opacity="0.85"/>
        <path d="M55 88 L60 108 L65 88" fill="none" stroke="${badgeColor}" stroke-width="2"/>
      `;
    }
    // coat (실습 흰 가운 + 네이비 이너)
    return `
      <path d="M22 128 C23 99 35 88 60 88 C85 88 97 99 98 128 Z" fill="#ffffff" stroke="#16283f" stroke-width="2.2"/>
      <path d="M49 88 L60 112 L71 88 Z" fill="#17335c"/>
      <path d="M49 88 L42 103 L55 112 M71 88 L78 103 L65 112" fill="#f1f5fb" stroke="#16283f" stroke-width="1.7" stroke-linejoin="round"/>
      <rect x="71" y="106" width="15" height="10.5" rx="2.5" fill="#fff" stroke="#16283f" stroke-width="1.4"/>
      <rect x="71" y="106" width="15" height="3.6" rx="1.4" fill="${badgeColor}"/>
    `;
  }

  function propSvg(prop) {
    if (prop === 'stethoscope') {
      return `
        <path d="M44 90 C42 106 46 116 53 116 C60 116 64 106 62 90" fill="none" stroke="#243854" stroke-width="3" stroke-linecap="round"/>
        <path d="M53 116 L53 121" stroke="#243854" stroke-width="2.6" stroke-linecap="round"/>
        <circle cx="53" cy="122" r="4.5" fill="#94a3b8" stroke="#16283f" stroke-width="1.6"/>
        <circle cx="53" cy="122" r="1.8" fill="#eef4fc"/>
      `;
    }
    if (prop === 'clipboard') {
      return `
        <g transform="translate(15 95) rotate(-7)">
          <rect x="0" y="4" width="24" height="30" rx="4" fill="#c79b68" stroke="#16283f" stroke-width="1.7"/>
          <rect x="3" y="8" width="18" height="23" rx="2" fill="#fff"/>
          <rect x="7" y="1" width="10" height="5" rx="2" fill="#64748b" stroke="#16283f" stroke-width="1.3"/>
          <path d="M6 14 H18 M6 19 H15 M6 24 H17" stroke="#93b4f5" stroke-width="1.7" stroke-linecap="round"/>
        </g>
      `;
    }
    if (prop === 'tumbler') {
      return `
        <g transform="translate(86 98) rotate(5)">
          <path d="M2 6 L18 6 L16 28 L4 28 Z" fill="#0f2342" stroke="#16283f" stroke-width="1.7" stroke-linejoin="round"/>
          <rect x="1" y="3" width="18" height="4" rx="2" fill="#e2e8f0" stroke="#16283f" stroke-width="1.4"/>
          <rect x="4" y="13" width="12" height="6" rx="1.5" fill="#dbeafe" opacity="0.85"/>
        </g>
      `;
    }
    return '';
  }

  function renderSvg(rawConfig, sizeClass = '') {
    const cfg = normalize(rawConfig);
    const bgMap = {
      coat: '#eef4ff',
      'navy-scrub': '#e9f0fb',
      'mint-scrub': '#e6f6f2',
      campus: '#f2f4fb'
    };
    const bg = bgMap[cfg.outfit] || '#eef4ff';
    return `
      <svg class="student-avatar-svg ${sizeClass}" viewBox="0 0 120 128" role="img" aria-label="${cfg.nickname} 캐릭터">
        <rect width="120" height="128" fill="${bg}"/>
        <circle cx="96" cy="24" r="18" fill="#ffffff" opacity="0.55"/>
        <circle cx="22" cy="108" r="24" fill="#ffffff" opacity="0.4"/>
        ${hairBackSvg(cfg.hairStyle, cfg.hairColor)}
        ${outfitSvg(cfg.outfit, cfg.badgeColor)}
        <rect x="52" y="76" width="16" height="15" rx="6" fill="${cfg.skin}" stroke="#16283f" stroke-width="1.9"/>
        <circle cx="37" cy="59" r="5" fill="${cfg.skin}" stroke="#16283f" stroke-width="1.9"/>
        <circle cx="83" cy="59" r="5" fill="${cfg.skin}" stroke="#16283f" stroke-width="1.9"/>
        <rect x="38" y="31" width="44" height="50" rx="21" fill="${cfg.skin}" stroke="#16283f" stroke-width="2.1"/>
        ${faceSvg(cfg.expression)}
        ${glassesSvg(cfg.glasses)}
        ${hairFrontSvg(cfg.hairStyle, cfg.hairColor)}
        ${propSvg(cfg.prop)}
      </svg>
    `;
  }

  window.ShineAvatarBuilder = {
    DEFAULTS,
    OPTIONS,
    load,
    save,
    normalize,
    randomize,
    renderSvg
  };
})();
