(() => {
  'use strict';

  const moodMeta = {
    anxious: { label: '긴장 · 불편', tone: 'warn' },
    question: { label: '궁금 · 확인 요청', tone: 'info' },
    concerned: { label: '걱정 · 다시 확인 필요', tone: 'alert' },
    attentive: { label: '경청 · 한결 안정', tone: 'calm' },
    relieved: { label: '안심 · 협조적', tone: 'ok' }
  };

  const caseProfiles = {
    vital: {
      role: 'patient',
      initialMood: 'anxious',
      cues: {
        open: '매니 님이 복도에서 방금 걸어와 숨을 고르며 묻습니다.',
        identified: '매니 님이 손목띠를 내밀며 본인 이름과 번호를 확인해 줍니다.',
        progress: '잠깐 숨을 고르자 매니 님의 호흡이 한결 편안해졌습니다.',
        wrong: '매니 님이 조금 불안한 표정으로 다시 한 번 묻습니다.',
        done: '매니 님이 팔을 편안히 내려놓고 미소 지으며 측정을 준비합니다.'
      }
    },
    oral: {
      role: 'patient',
      initialMood: 'question',
      cues: {
        open: '매니 님이 침상에 기대앉아 약컵 안의 알약을 들여다보며 고개를 갸웃합니다.',
        identified: '매니 님이 이름을 말하며 약포를 한 번 더 살펴봅니다.',
        progress: '투약을 잠시 멈추고 확인하자 매니 님의 표정이 누그러집니다.',
        wrong: '매니 님이 약을 집어 들지 못한 채 걱정스럽게 바라봅니다.',
        done: '매니 님이 안도하며 확인 결과를 기다리겠다고 답합니다.'
      }
    },
    bed: {
      role: 'patient',
      initialMood: 'question',
      cues: {
        open: '매니 님이 305호 침상에 누워 호출벨 줄을 살펴보며 묻습니다.',
        identified: '매니 님이 고개를 끄덕이며 입원실 안내에 귀를 기울입니다.',
        progress: '호출벨 사용법을 직접 눌러 보며 안심하는 표정입니다.',
        wrong: '매니 님이 밤에 혼자 움직일 일이 걱정되는 듯 미간을 좁힙니다.',
        done: '매니 님이 손 닿는 호출벨을 확인하고 편안해합니다.'
      }
    },
    prep: {
      role: 'peer',
      initialMood: 'question',
      cues: {
        open: '실습 동료가 간호준비실 라벨과 처방 화면을 번갈아 보며 말을 겁니다.',
        identified: '실습 동료가 대상자 카드를 펼쳐 함께 대조합니다.',
        progress: '동료가 용량 차이를 정확히 짚어내며 고개를 끄덕입니다.',
        wrong: '실습 동료가 아직 불일치가 해결되지 않았다며 망설입니다.',
        done: '실습 동료가 처방 기준에 맞춰 다시 준비하겠다고 답합니다.'
      }
    },
    im: {
      role: 'patient',
      initialMood: 'anxious',
      cues: {
        open: '매니 님이 근육주사 처치 전 긴장한 상태로 질문을 건넵니다.',
        identified: '매니 님이 이름을 확인하며 주사 설명을 기다립니다.',
        progress: '목적을 이해한 매니 님이 이전 주사 부위의 불편감을 알려 줍니다.',
        wrong: '매니 님이 긴장이 풀리지 않은 채 주사를 망설입니다.',
        done: '매니 님이 긴장을 풀고 편안하게 협조합니다.'
      }
    },
    iv: {
      role: 'patient',
      initialMood: 'anxious',
      cues: {
        open: '매니 님이 정맥로가 잡힌 팔을 조심스레 감싸며 불편감을 호소합니다.',
        identified: '매니 님이 아픈 팔 쪽을 보여 주며 확인을 기다립니다.',
        progress: '투약을 즉시 보류하자 매니 님이 한시름 놓은 듯 바라봅니다.',
        wrong: '매니 님이 팔이 여전히 뻐근하다며 걱정스러워합니다.',
        done: '매니 님이 안전한 재확인을 약속받고 안심합니다.'
      }
    },
    access: {
      role: 'peer',
      initialMood: 'question',
      cues: {
        open: '실습 동료가 308호 작업대의 멸균 물품과 팔 모형을 살펴보며 확인을 요청합니다.',
        identified: '실습 동료가 대상자 카드와 준비 목록을 맞춰 봅니다.',
        progress: '동료가 준비 순서를 정리하다 멸균 포장 끝부분을 발견합니다.',
        wrong: '실습 동료가 무균 상태가 걱정된다며 멈칫합니다.',
        done: '실습 동료가 새 멸균 물품으로 교체하며 자신감을 얻습니다.'
      }
    },
    nutrition: {
      role: 'patient',
      initialMood: 'anxious',
      cues: {
        open: '매니 님이 침상에 낮게 누운 상태에서 속이 더부룩하다고 말합니다.',
        identified: '매니 님이 본인 확인에 응하며 불편한 속을 짚습니다.',
        progress: '침상 상체를 30~45° 올리자 매니 님의 호흡이 훨씬 편안해집니다.',
        wrong: '매니 님이 사레가 들릴까 봐 불안해합니다.',
        done: '매니 님이 주입 후 자세 유지까지 기억하겠다며 고개를 끄덕입니다.'
      }
    },
    oxygen: {
      role: 'patient',
      initialMood: 'anxious',
      cues: {
        open: '매니 님이 침대에 기대앉아 귀 뒤 산소 줄을 조심스레 만지며 알립니다.',
        identified: '매니 님이 호흡을 고르며 산소 유량 확인을 기다립니다.',
        progress: '유량과 귀 뒤 피부를 함께 살펴 주자 한결 편안해합니다.',
        wrong: '매니 님이 귀 뒤 압박과 산소 유량이 걱정된다고 다시 말합니다.',
        done: '매니 님이 임의 조절 없이 호출벨을 쓰겠다고 답합니다.'
      }
    },
    pain: {
      role: 'patient',
      initialMood: 'anxious',
      cues: {
        open: '매니 님이 허리 아래쪽을 짚고 밤새 설친 피곤한 상태로 말합니다.',
        identified: '매니 님이 고개를 끄덕이며 통증 부위를 설명할 준비를 합니다.',
        progress: '통증을 자세히 물어보고 베개로 지지해 주자 긴장이 풀립니다.',
        wrong: '매니 님이 아직 허리가 뻐근하다며 힘겨워합니다.',
        done: '매니 님이 재사정 안내를 듣고 한결 편안하게 쉰다고 답합니다.'
      }
    }
  };

  function getProfile(key, item) {
    return caseProfiles[key] ?? {
      role: item?.staff ? 'peer' : 'patient',
      initialMood: 'question',
      cues: {
        open: (item?.staff ? '실습 동료가 ' : (item?.patient ?? '매니') + ' 님이 ') + '상황을 알리며 반응을 기다립니다.',
        identified: '대상자와 상황 확인을 마쳤습니다.',
        progress: '차분한 대응에 한결 안정되었습니다.',
        wrong: '다시 한 번 확인을 요청합니다.',
        done: '설명을 듣고 안심하며 협조합니다.'
      }
    };
  }

  const adultVitalViews = [
    {
      id: 'entry',
      title: '입구',
      note: '환자와 장비 위치를 살핀 뒤 침상 옆이나 장비대로 이동하세요.',
      image: './assets/rooms/adult-entry.webp',
      alt: '입구에서 본 가상 일반 병실. 가운데 침상과 성인 마네킹, 오른쪽에 모니터와 이동식 장비대가 있다.',
      points: [
        { id: 'to-bedside', label: '침상 옆으로 이동', x: 44, y: 39, action: 'view', view: 'bedside' },
        { id: 'to-equipment', label: '장비대로 이동', x: 88, y: 55, action: 'view', view: 'equipment' }
      ],
      actions: [
        { id: 'entry-hygiene', label: '손위생 손동작 연습', action: 'hygiene' },
        { id: 'entry-chart', label: '환자 차트', action: 'chart' }
      ]
    },
    {
      id: 'bedside',
      title: '침상 옆',
      note: '환자의 말을 듣고 손목띠를 대조하세요. 모니터에서 이전 기록과 가상 측정을 확인할 수 있어요.',
      image: './assets/rooms/adult-bedside.webp',
      alt: '침상 옆에서 본 성인 마네킹의 얼굴과 손목띠, 그 옆의 모니터.',
      points: [
        { id: 'patient', label: '환자와 대화', x: 39, y: 24, action: 'talk' },
        { id: 'wristband', label: '손목띠 확인', x: 51, y: 68, action: 'identity' },
        { id: 'monitor', label: '환자 모니터', x: 78, y: 25, action: 'monitor' }
      ],
      actions: [{ id: 'bedside-chart', label: '환자 차트', action: 'chart' }]
    },
    {
      id: 'equipment',
      title: '장비대',
      note: '대상자 카드, 혈압 커프, 기록 카드를 순서대로 확인하세요.',
      image: './assets/rooms/adult-equipment.webp',
      alt: '가상 이동식 장비대의 대상자 카드, 혈압 커프, 기록 카드.',
      points: [
        { id: 'patient-card', label: '대상자 확인 카드', x: 32, y: 36, action: 'equipment', target: 0 },
        { id: 'cuff', label: '혈압 커프', x: 45, y: 24, action: 'equipment', target: 1 },
        { id: 'record-card', label: '기록 카드', x: 64, y: 33, action: 'equipment', target: 2 }
      ],
      actions: [{ id: 'hand-practice', label: '카메라 또는 화면으로 손동작 연습', action: 'practice' }]
    }
  ];

  function buildAdultBedsideViews(activityLabel, equipNote) {
    return [
      {
        id: 'entry',
        title: '병실 입구',
        note: '입구에서 손소독제로 손위생을 먼저 확인한 뒤 침상 옆이나 준비대로 이동하세요.',
        image: './assets/rooms/adult-entry.webp',
        alt: '입구에서 본 301호 일반 병실 모형 전경. 가운데 전동 침대와 성인 시뮬레이터 매니, 오른쪽에 모니터와 이동식 장비대가 있다.',
        points: [
          { id: 'to-bedside', label: '침상 옆으로 이동', x: 44, y: 39, action: 'view', view: 'bedside' },
          { id: 'to-equipment', label: '준비대로 이동', x: 88, y: 55, action: 'view', view: 'equipment' }
        ],
        actions: [
          { id: 'quick-hygiene', label: '손소독제 손위생 확인', action: 'quick-hygiene' },
          { id: 'entry-chart', label: '환자 차트', action: 'chart' }
        ]
      },
      {
        id: 'bedside',
        title: '침상 옆',
        note: '시뮬레이터 손목띠와 차트를 대조하고, 아래 핵심 안전 점검과 환자 대응을 순서대로 진행하세요.',
        image: './assets/rooms/adult-bedside.webp',
        alt: '침상 옆에서 본 성인 시뮬레이터 매니의 상체·손목띠와 환자 모니터.',
        points: [
          { id: 'patient', label: '환자와 대화', x: 39, y: 24, action: 'talk' },
          { id: 'wristband', label: '손목띠 확인', x: 51, y: 68, action: 'identity' },
          { id: 'monitor', label: '환자 모니터', x: 78, y: 25, action: 'monitor' }
        ],
        actions: [
          { id: 'quick-hygiene', label: '손소독제 손위생 확인', action: 'quick-hygiene' },
          { id: 'open-activity', label: activityLabel, action: 'activity' },
          { id: 'bedside-chart', label: '환자 차트', action: 'chart' }
        ]
      },
      {
        id: 'equipment',
        title: '준비대',
        note: equipNote,
        image: './assets/rooms/adult-equipment.webp',
        alt: '이동식 스테인리스 준비대 위의 확인 카드, 기록 차트, 손소독제와 트레이.',
        points: [
          { id: 'prep-chart', label: '처방·대상자 차트', x: 32, y: 36, action: 'chart' },
          { id: 'prep-check', label: activityLabel, x: 64, y: 33, action: 'activity' }
        ],
        actions: [
          { id: 'back-bedside', label: '침상 옆으로 이동', action: 'view', view: 'bedside' },
          { id: 'quick-hygiene', label: '손소독제 손위생 확인', action: 'quick-hygiene' }
        ]
      }
    ];
  }

  function buildFundViews(activityLabel) {
    return [
      {
        id: 'bedside',
        title: '305호 실습 침상',
        note: '305호 기본간호학실습실 침상 모형입니다. 손위생·손목띠 확인과 함께 아래 핵심 사정을 진행하세요.',
        image: './assets/rooms/fund-bedside.webp',
        alt: '305호 기본간호학실습실 다인 병상 전경. 커튼으로 구분된 실습 침대 위에 성인 시뮬레이터 매니와 호출벨, 침상 테이블, 벽면 산소 패널이 배치되어 있다.',
        points: [
          { id: 'patient', label: '환자와 대화', x: 34, y: 56, action: 'talk' },
          { id: 'wristband', label: '손목띠·호출벨 확인', x: 31, y: 67, action: 'identity' },
          { id: 'bed-activity', label: activityLabel, x: 54, y: 62, action: 'activity' }
        ],
        actions: [
          { id: 'quick-hygiene', label: '손소독제 손위생 확인', action: 'quick-hygiene' },
          { id: 'bedside-chart', label: '환자 차트', action: 'chart' }
        ]
      },
      {
        id: 'equipment',
        title: '준비 카트',
        note: '이동식 카트에서 차트와 기록을 대조한 뒤 실습 침상으로 돌아가 안전 점검을 마무리하세요.',
        image: './assets/rooms/adult-equipment.webp',
        alt: '기본간호학실습실 이동식 카트 위의 확인 카드, 기록 차트, 손소독제.',
        points: [
          { id: 'cart-chart', label: '대상자 차트', x: 32, y: 36, action: 'chart' },
          { id: 'cart-check', label: activityLabel, x: 64, y: 33, action: 'activity' }
        ],
        actions: [
          { id: 'quick-hygiene', label: '손소독제 손위생 확인', action: 'quick-hygiene' },
          { id: 'back-bedside', label: '305호 실습 침상으로 이동', action: 'view', view: 'bedside' }
        ]
      }
    ];
  }

  function buildPrepViews() {
    return [
      {
        id: 'equipment',
        title: '301호 투약 준비대',
        note: '301호 간호준비실 투약 카운터입니다. 손소독제로 손위생을 확인한 뒤 처방 차트와 준비 물품을 5 Rights로 대조하세요.',
        image: './assets/rooms/prep-counter.webp',
        alt: '301호 간호준비실 스테인리스 투약 준비 카운터. 손소독제, 약물 트레이, 멸균 포장 주사기, 알코올 솜과 곡반이 정리되어 있다.',
        points: [
          { id: 'quick-hygiene', label: '손소독제 손위생 확인', x: 50, y: 58, action: 'quick-hygiene' },
          { id: 'prep-chart', label: '처방·대상자 차트', x: 49, y: 72, action: 'chart' },
          { id: 'prep-rights', label: '5 Rights 처방·라벨 대조', x: 61, y: 80, action: 'activity' }
        ],
        actions: [
          { id: 'prep-identity', label: '대상자·상황 대조', action: 'identity' },
          { id: 'prep-talk', label: '동료와 대화', action: 'talk' }
        ]
      },
      {
        id: 'entry',
        title: '병실 연계 확인',
        note: '투약 전 불일치를 확인했다면 투약을 보류하고 처방·담당 간호사와 다시 대조합니다.',
        image: './assets/rooms/adult-entry.webp',
        alt: '병실 입구에서 본 일반 병실 전경과 이동식 장비대.',
        points: [
          { id: 'to-equipment', label: '투약 준비대로 이동', x: 88, y: 55, action: 'view', view: 'equipment' },
          { id: 'to-talk', label: '동료와 확인', x: 44, y: 39, action: 'talk' }
        ],
        actions: [{ id: 'entry-chart', label: '환자 차트', action: 'chart' }]
      }
    ];
  }

  function buildSkillsViews(modelLabel, activityLabel, primaryModel = 'arm') {
    const modelCoords = primaryModel === 'hip' ? { x: 73, y: 58 } : { x: 41, y: 61 };
    return [
      {
        id: 'equipment',
        title: '308호 술기 작업대',
        note: '308호 Skills Lab 모형 작업대입니다. 손위생과 처방을 확인하고 해부 모형 지표·사전 점검을 진행하세요.',
        image: './assets/rooms/skills-bench.webp',
        alt: '308호 Skills Lab 실습 작업대. 정맥주사 팔 모형과 수액 라인, 근육주사 둔부 모형, 소독 트레이와 손상성 폐기물 통이 놓여 있다.',
        points: [
          { id: 'skills-model', label: modelLabel, x: modelCoords.x, y: modelCoords.y, action: 'anatomy' },
          { id: 'skills-check', label: activityLabel, x: 60, y: 77, action: 'activity' },
          { id: 'skills-chart', label: '처방·대상자 차트', x: 79, y: 46, action: 'chart' }
        ],
        actions: [
          { id: 'quick-hygiene', label: '손소독제 손위생 확인', action: 'quick-hygiene' },
          { id: 'skills-bedside', label: '대상자 침상 시점', action: 'view', view: 'bedside' }
        ]
      },
      {
        id: 'bedside',
        title: '대상자 침상 시점',
        note: '시뮬레이터(매니) 손목띠와 상태를 확인하고, 술기 모형에서 해부학적 지표를 점검하세요.',
        image: './assets/rooms/fund-bedside.webp',
        alt: '실습 침상에 누운 성인 시뮬레이터 매니와 수액 폴대 시점.',
        points: [
          { id: 'patient', label: '환자·동료와 대화', x: 34, y: 56, action: 'talk' },
          { id: 'wristband', label: '손목띠·대상자 확인', x: 31, y: 67, action: 'identity' },
          { id: 'open-model', label: modelLabel, x: 19, y: 50, action: 'anatomy' }
        ],
        actions: [
          { id: 'quick-hygiene', label: '손소독제 손위생 확인', action: 'quick-hygiene' },
          { id: 'open-activity', label: activityLabel, action: 'activity' },
          { id: 'bedside-chart', label: '환자 차트', action: 'chart' }
        ]
      }
    ];
  }

  const caseViewMap = {
    vital: adultVitalViews,
    oral: buildAdultBedsideViews('5 Rights 처방·약포 대조', '약포 라벨과 처방을 대조하고, 불일치가 있으면 투약을 보류하세요.'),
    nutrition: buildAdultBedsideViews('위관영양 전 안전 점검', '영양액 라벨·온도와 잔류량 확인 절차를 점검한 뒤 침상 옆으로 이동하세요.'),
    oxygen: buildAdultBedsideViews('산소요법 전 안전 점검', '처방 유량, 비강 캐뉼라 상태와 화기 안전을 확인한 뒤 침상 옆으로 이동하세요.'),
    bed: buildFundViews('침상 안전 환경 점검'),
    pain: buildFundViews('통증 사정(NRS)·안위 점검'),
    prep: buildPrepViews(),
    im: buildSkillsViews('둔부 근육주사 모형 열기', '근육주사 전 확인 점검', 'hip'),
    iv: buildSkillsViews('정맥로 팔 모형 열기', '정맥로 부위 사정 점검', 'arm'),
    access: buildSkillsViews('정맥로 팔 모형 열기', '정맥로 삽입 전 확인 점검', 'arm')
  };

  function getCaseViews(scenarioKey) {
    return caseViewMap[scenarioKey] || adultVitalViews;
  }

  window.ShineCharacterStage = Object.freeze({ moodMeta, getProfile });
  window.NursingWardViews = Object.freeze({ adultVitalViews, getCaseViews });
})();
