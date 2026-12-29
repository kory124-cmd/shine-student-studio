(() => {
  'use strict';
  const el = id => document.getElementById(id);
  const screens = [...document.querySelectorAll('[data-screen]')];
  const tools = [...document.querySelectorAll('[data-tool]')];
  const spots = [...document.querySelectorAll('[data-act]')];

  const { rooms, cases, fundamentalPath, facilityNotes, gradeUpdates } = window.NursingSimulationData;
  const { adultVitalViews } = window.NursingWardViews;
  const characterStage = window.ShineCharacterStage ?? null;
  const studyHelpers = window.ShineStudyHelpers;
  const bridgeData = window.ShineBridgeData ?? { units: [], upcomingUnits: [], roadmapStages: [], roadmapYears: [] };
  if (window.ShineDiseaseCompare && bridgeData.units?.length && !bridgeData.compareTables) {
    window.ShineDiseaseCompare.enrichBridgeData(bridgeData);
  }
  const bridgeStorageKey = 'shine.bridge.v1';
  const historyStorageKey = 'shine.history.v1';
  const debriefSeatStorageKey = 'shine.debriefSeat.v1';
  const debriefSeats = {
    window: {
      badge: '창가 자리 착석',
      reviewLine: '우드 블라인드 창가 자리입니다. 햇살 아래 천천히 행동 기록을 되짚고 Plus-Delta 노트를 적어 보세요.',
      historyLine: '창가 세미나 책상에 앉아 지난 실습 기록철을 펼쳐 복습하거나 새 실습을 시작해 보세요.'
    },
    center: {
      badge: '앞줄 중앙 착석',
      reviewLine: '전면 스크린이 한눈에 들어오는 앞줄 중앙 자리입니다. 목표 확인과 오른쪽 태블릿 기록을 나란히 비교해 보세요.',
      historyLine: '책상 위 기록철에서 마친 실습을 꺼내 다시 보거나, 새 실습을 바로 시작할 수 있습니다.'
    },
    discussion: {
      badge: '토론 좌석 착석',
      reviewLine: '진행자 샤인이와 마주 보는 토론 좌석입니다. 다음 대면 실습에서 보완할 Delta 한 가지를 구체적으로 정해 보세요.',
      historyLine: '동료와 토론하듯 지난 실습의 임상 판단과 손감각 포인트를 다시 확인해 보세요.'
    }
  };
  let debriefSeat = 'center';
  let binderTab = 'practice';
  let bridgeUnitId = bridgeData.units[0]?.id ?? null;
  let bridgeViewMode = 'roadmap';
  let studyStep = 'note';
  let studyBlankMode = false;
  let studySearchQuery = '';
  let clueScope = 'unit';
  let clueDeck = [];
  let clueIdx = 0;
  let clueRevealed = false;
  let clueDeckKey = '';
  let bridgeState = { ratings: {}, myStage: 'y2', lastView: 'roadmap', lastUnitId: null, lastTopicId: null, completedCases: [] };
  let bridgeTrack = 'all';
  let bridgeTopicId = bridgeData.units[0]?.topics[0]?.id ?? null;
  let bridgeSelection = {};
  let bridgeRevealed = new Set();
  let selectedRoadmapCourseId = null;
  let briefOrigin = { screen: 'home' };
  let currentScreen = 'bridge';
  let syncingHash = false;
  const bridgeCaseMap = {
    vital: { unitId: 'starter-samples', topicId: 'sample-vital-bp' },
    oxygen: { unitId: 'starter-samples', topicId: 'sample-o2-device' }
  };
  const getActiveBridgeUnit = () => bridgeData.units.find(u => u.id === bridgeUnitId) ?? bridgeData.units[0] ?? null;
  const getAllBridgeTopics = () => bridgeData.units.flatMap(u => u.topics);
  const findBridgeTopicEntry = topicId => {
    for (const unit of bridgeData.units) {
      const topic = unit.topics.find(t => t.id === topicId);
      if (topic) return { unit, topic };
    }
    return null;
  };
  const getRoadmapStages = () => bridgeData.roadmapStages ?? [];
  const getRoadmapYears = () => bridgeData.roadmapYears ?? [];
  const findRoadmapStage = stageId => getRoadmapStages().find(s => s.id === stageId) ?? getRoadmapStages()[1] ?? getRoadmapStages()[0] ?? null;
  const findRoadmapCourse = courseId => {
    for (const yearBlock of getRoadmapYears()) {
      for (const sem of yearBlock.semesters) {
        const found = sem.courses.find(c => c.id === courseId);
        if (found) return { yearBlock, sem, course: found };
      }
    }
    return null;
  };

  let grade = 2;
  let room = 'adult';
  let scenarioKey = 'vital';
  let attempt = null;
  let tour3d = null;
  let tourTouchedByUser = false;
  let activeReview = null;
  let sessionMode = 'practice';
  const history = [];
  const completedCases = new Set();
  let stream = null;
  let tracker = null;
  let cameraTicket = 0;
  let startupTimer = 0;
  let frameRequest = 0;
  let lastFrameTime = -1;
  let lastDetection = -Infinity;
  let holdingFrom = null;
  let hoveredTarget = null;
  let pulseHoldFrom = null;
  let pulseComplete = false;
  let pulseSmoothed = null;
  let practiceSurface = 'equipment';
  let practiceMode = 'equipment';
  let hygieneMotion = null;
  let homeCamStream = null;
  let homeCamTracker = null;
  let homeCamTicket = 0;
  let homeCamTimer = 0;
  let homeCamFrame = 0;
  let homeCamLastTime = -1;
  let homeCamLastDetect = -Infinity;
  const pulseStepOrder = ['waiting', 'align', 'holding', 'complete'];
  const pulseHeadlines = {
    loading: '카메라를 준비하는 중입니다',
    waiting: '손을 보여 주세요',
    align: '두 손끝을 손목에 맞추세요',
    holding: '잠시 유지하세요',
    complete: '가상 맥박을 확인했습니다'
  };
  const hygieneSteps = [
    ['손바닥', '양손 손바닥을 맞대고 문지르세요.'],
    ['손등', '한 손바닥으로 반대편 손등을 덮고, 손가락을 맞물려 문지르세요. 양쪽을 번갈아 연습하세요.'],
    ['손가락 사이', '손바닥을 마주 대고 손가락을 깍지 낀 상태로 문지르세요.'],
    ['손가락 등', '손가락을 구부려 맞물린 뒤 반대편 손바닥에 대고 문지르세요.'],
    ['엄지', '한쪽 엄지를 반대편 손으로 감싸 돌려 문지르세요. 양쪽을 번갈아 연습하세요.'],
    ['손끝', '한 손의 손끝을 모아 반대편 손바닥에서 돌려 문지르세요. 양쪽을 번갈아 연습하세요.']
  ];
  const targets = [...document.querySelectorAll('[data-target]')];
  const video = el('camera-video');
  const dot = el('camera-dot');
  const cameraOn = el('camera-on');
  const cameraOff = el('camera-off');
  const pulseArea = el('pulse-area');
  const pulseHand = el('pulse-hand');
  const pulsePaint = pulseHand.getContext('2d');
  const pulseBanner = el('pulse-banner');
  const pulseHeadline = el('pulse-headline');
  const pulseDetail = el('pulse-detail');
  const pulseMeter = el('pulse-meter');
  const pulseMeterFill = el('pulse-meter-fill');
  const pulseReadout = el('pulse-readout');
  const pulseStepItems = [...el('pulse-steps').children];
  const pulseZone = { x: .39, y: .67, radiusX: .085, radiusY: .075 };
  const visionBase = 'https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.32';
  const modelPath = 'https://storage.googleapis.com/mediapipe-models/hand_landmarker/hand_landmarker/float16/1/hand_landmarker.task';

  function setRouteHash(hashValue) {
    if (syncingHash || !hashValue) return;
    const normalized = hashValue.startsWith('#') ? hashValue : '#' + hashValue;
    if (window.location.hash === normalized) return;
    try {
      window.history.pushState(null, '', normalized);
    } catch {
      window.location.hash = normalized;
    }
  }

  function show(screen, label, focus = true, routeHash = null) {
    currentScreen = screen;
    if (screen !== 'session' && !cameraOff.disabled) stopCamera();
    if (screen !== 'home' && homeCamStream) stopHomeCamera();
    for (const section of screens) section.hidden = section.id !== 'screen-' + screen;
    if (screen !== 'home') {
      tour3d?.setActive(false);
    } else {
      if (!tourTouchedByUser) setTourOpen(window.innerWidth > 760, false);
      tour3d?.setActive(!el('tour-section').hidden);
      showGrade(grade);
    }
    document.querySelectorAll('[data-nav]').forEach(button => {
      const current = button.dataset.nav === screen
        || (button.dataset.nav === 'home' && ['room', 'brief', 'session'].includes(screen))
        || (button.dataset.nav === 'history' && screen === 'review');
      if (current) button.setAttribute('aria-current', 'page');
      else button.removeAttribute('aria-current');
    });
    if (el('location')) el('location').textContent = label;
    if (screen === 'history' || screen === 'review') resetStudyCopyButtons();
    if (routeHash) setRouteHash(routeHash);
    if (focus) el('screen-' + screen).querySelector('h1').focus({ preventScroll: true });
    if (focus) window.scrollTo(0, 0);
  }

  function listButton(title, detail, action, done = false) {
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'list-button';
    const label = document.createElement('span');
    const strong = document.createElement('strong');
    strong.textContent = title;
    if (done) {
      const badge = document.createElement('span');
      badge.className = 'list-done-badge';
      badge.textContent = '완료 ✓';
      strong.append(badge);
    }
    label.append(strong);
    if (detail) {
      const secondary = document.createElement('small');
      secondary.textContent = detail;
      label.append(secondary);
    }
    const arrow = document.createElement('span');
    arrow.className = 'arrow';
    arrow.setAttribute('aria-hidden', 'true');
    arrow.textContent = '→';
    button.append(label, arrow);
    button.addEventListener('click', action);
    return button;
  }

  function fillRecord(node, rows) {
    node.replaceChildren(...rows.map(([name, value]) => {
      const row = document.createElement('div');
      const label = document.createElement('dt');
      const content = document.createElement('dd');
      label.textContent = name;
      content.textContent = value;
      row.append(label, content);
      return row;
    }));
  }

  function renderCoursePath(pathItems, introText, openAllReady = false) {
    const note = document.createElement('p');
    note.className = 'small muted course-intro-note';
    note.textContent = introText;
    const allKeys = pathItems.flatMap(g => g.keys);
    const doneTotal = allKeys.filter(k => completedCases.has(k)).length;
    const progressPill = el('lab-progress-pill');
    if (progressPill) {
      progressPill.hidden = !allKeys.length;
      progressPill.textContent = doneTotal + ' / ' + allKeys.length + ' 완료';
      progressPill.dataset.done = String(allKeys.length > 0 && doneTotal === allKeys.length);
    }
    const roomToneMap = {
      adult: 'shine',
      prep: 'shine',
      fund: 'fund',
      skills: 'skills'
    };
    const groups = pathItems.map((group, index) => {
      if (!group.keys.length) {
        const pending = document.createElement('p');
        pending.className = 'course-pending';
        const title = document.createElement('strong');
        title.textContent = group.name;
        const badge = document.createElement('span');
        badge.textContent = '준비 중';
        pending.append(title, badge);
        return pending;
      }
      const section = document.createElement('details');
      section.className = 'course-group';
      section.open = openAllReady || index === 0;
      const doneInGroup = group.keys.filter(k => completedCases.has(k)).length;
      if (doneInGroup === group.keys.length) section.dataset.complete = 'true';
      const heading = document.createElement('summary');
      const copy = document.createElement('span');
      copy.className = 'course-summary-copy';
      copy.textContent = group.name;
      if (group.description) {
        const desc = document.createElement('small');
        desc.textContent = group.description;
        copy.append(desc);
      }
      const meta = document.createElement('span');
      meta.className = 'course-meta';
      meta.textContent = doneInGroup > 0
        ? doneInGroup + '/' + group.keys.length + ' 완료'
        : group.keys.length + '개 사례';
      heading.append(copy, meta);
      const list = document.createElement('div');
      list.className = 'choice-list';
      list.append(...group.keys.map(key => {
        const item = cases[key];
        const btn = listButton(item.title, rooms[item.room].name, () => openBrief(key, item.room), completedCases.has(key));
        btn.classList.add('is-case-tile');
        btn.dataset.roomTone = roomToneMap[item.room] || 'shine';
        return btn;
      }));
      section.append(heading, list);
      return section;
    });
    const grid = document.createElement('div');
    grid.className = 'course-grid-2col';
    grid.append(...groups);
    el('grade-cases').replaceChildren(note, grid);
  }

  function renderComingSoon(target, info, ctaLabel = '2학년 기본간호학 실습 보기 →', ctaAction = () => { show('home', '본관 3층 / 3층 실습실', true, '#lab'); showGrade(2); }, bridgeCta = false) {
    const box = document.createElement('div');
    box.className = 'coming-soon-box';
    const head = document.createElement('div');
    head.className = 'coming-soon-head';
    const avatar = document.createElement('img');
    avatar.className = 'mate-avatar is-sm';
    avatar.src = './assets/mascot.svg';
    avatar.width = 44;
    avatar.height = 44;
    avatar.alt = '';
    const titleWrap = document.createElement('div');
    const eyebrow = document.createElement('span');
    eyebrow.className = 'eyebrow';
    eyebrow.textContent = '샤인이 안내 · 추후 업데이트 예정';
    const title = document.createElement('h2');
    title.textContent = info.title;
    titleWrap.append(eyebrow, title);
    head.append(avatar, titleWrap);
    const body = document.createElement('p');
    body.textContent = info.body;
    box.append(head, body);
    if (info.topics?.length) {
      const tags = document.createElement('div');
      tags.className = 'coming-soon-tags';
      info.topics.forEach(text => {
        const chip = document.createElement('span');
        chip.textContent = text;
        tags.append(chip);
      });
      box.append(tags);
    }
    const actions = document.createElement('div');
    actions.className = 'screen-actions';
    if (bridgeCta) {
      const bridgeBtn = document.createElement('button');
      bridgeBtn.type = 'button';
      bridgeBtn.className = 'btn primary';
      bridgeBtn.textContent = '3-1 개념 정리 · 로드맵 열기 →';
      bridgeBtn.addEventListener('click', () => openBridge({ view: 'study' }));
      actions.append(bridgeBtn);
    }
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = bridgeCta ? 'btn' : 'btn primary';
    btn.textContent = ctaLabel;
    btn.addEventListener('click', ctaAction);
    actions.append(btn);
    box.append(actions);
    target.replaceChildren(box);
  }

  function showGrade(value) {
    grade = value;
    [...el('grade-switch').children].forEach((button, index) => button.setAttribute('aria-pressed', String(index + 2 === grade)));
    if (grade === 2) {
      renderCoursePath(fundamentalPath, '2학년 1학기 기본간호학 학습 순서입니다. 원하는 주제를 바로 눌러 예습해 보세요.', true);
      return;
    }
    const info = gradeUpdates[grade];
    if (info) {
      const progressPill = el('lab-progress-pill');
      if (progressPill) progressPill.hidden = true;
      renderComingSoon(el('grade-cases'), info, '2학년 기본간호학 실습 보기 →', () => showGrade(2), true);
    }
  }

  function renderFacilityNote(container, noteData) {
    if (!container) return;
    if (!noteData) {
      container.hidden = true;
      container.replaceChildren();
      return;
    }
    container.hidden = false;
    const title = document.createElement('strong');
    title.textContent = noteData.title;
    const body = document.createElement('p');
    body.textContent = noteData.body;
    container.replaceChildren(title, body);
  }

  function showRoom(key) {
    room = key;
    const selected = rooms[key];
    el('room-category').textContent = selected.category ?? '샤인센터 · 본관 301호';
    el('room-title').textContent = selected.name;
    el('room-use').textContent = selected.label;
    el('room-description').textContent = selected.intro;
    el('room-hero').classList.toggle('adult', key === 'adult');
    const noteKey = ['fund', 'skills'].includes(key) ? key : 'shine';
    renderFacilityNote(el('room-official-info'), facilityNotes[noteKey]);
    const roomGrade2Cases = selected.cases.filter(caseKey => cases[caseKey]?.grade === 2);
    if (!roomGrade2Cases.length) {
      const targetGrade = cases[selected.cases[0]]?.grade ?? 3;
      renderComingSoon(el('room-cases'), {
        title: selected.name + ' · ' + targetGrade + '학년 실습 추후 업데이트 예정',
        body: '이 공간의 시뮬레이션 사례는 ' + targetGrade + '학년 과정 확장 시 순차적으로 열릴 예정입니다. 지금은 2학년 기본간호학(301호 일반 병실·간호준비실, 305호 기본간호학실습실, 308호 Skills Lab)을 자유롭게 연습해 보세요.',
        topics: [targetGrade + '학년 예정', selected.label]
      }, '3층 실습실 목차로 이동 →', () => { grade = 2; show('home', '본관 3층 / 3층 실습실', true, '#lab'); }, true);
    } else {
      el('room-cases').replaceChildren(...roomGrade2Cases.map(caseKey => {
        const item = cases[caseKey];
        return listButton(item.title, item.grade + '학년', () => openBrief(caseKey, key), completedCases.has(caseKey));
      }));
    }
    show('room', '공간 / ' + selected.name, true, '#room/' + key);
  }

  function hasVitalViews(value) {
    return value?.room === 'adult' && value.scenarioKey === 'vital';
  }

  function getActiveRoomViews(value = attempt) {
    if (!value) return adultVitalViews;
    return window.NursingWardViews?.getCaseViews?.(value.scenarioKey) ?? adultVitalViews;
  }

  function renderRoomViewTabs(views) {
    const tabBar = el('vital-view-tabs');
    if (!tabBar) return;
    tabBar.replaceChildren(...views.map(view => {
      const tab = document.createElement('button');
      tab.type = 'button';
      tab.className = 'btn';
      tab.dataset.view = view.id;
      tab.textContent = view.title;
      tab.setAttribute('aria-pressed', 'false');
      tab.addEventListener('click', () => showVitalView(view.id));
      return tab;
    }));
  }

  function updateRoleplayCharacter(mood, cueKeyOrText = 'open', nurseText = null) {
    if (!characterStage) return;
    const item = cases[scenarioKey];
    const profile = characterStage.getProfile(scenarioKey, item);
    const activeMood = characterStage.moodMeta[mood] ? mood : profile.initialMood;
    const meta = characterStage.moodMeta[activeMood];
    const moodEl = el('patient-mood');
    if (moodEl) {
      moodEl.textContent = meta.label;
      moodEl.dataset.tone = meta.tone;
    }
    const card = el('roleplay-card');
    if (card) {
      card.dataset.mood = activeMood;
      card.dataset.widescreen = 'false';
    }
    const cueEl = el('roleplay-cue');
    if (cueEl) {
      cueEl.textContent = profile.cues[cueKeyOrText] ?? cueKeyOrText ?? profile.cues.open;
    }
    const replyBox = el('nurse-reply');
    const replyText = el('nurse-reply-text');
    if (replyBox && replyText) {
      if (nurseText) {
        replyText.textContent = nurseText;
        replyBox.hidden = false;
      } else if (nurseText === '') {
        replyText.textContent = '';
        replyBox.hidden = true;
      }
    }
  }

  function openBrief(key, physicalRoom, origin = null) {
    if (origin) {
      briefOrigin = origin;
    } else if (currentScreen === 'bridge') {
      briefOrigin = { screen: 'bridge', view: bridgeViewMode, unitId: bridgeUnitId, topicId: bridgeTopicId, step: studyStep };
    } else if (currentScreen === 'room') {
      briefOrigin = { screen: 'room', roomKey: physicalRoom };
    } else {
      briefOrigin = { screen: 'home', grade };
    }
    scenarioKey = key;
    room = physicalRoom;
    const item = cases[key];
    el('brief-room').textContent = rooms[room].name + ' · ' + item.grade + '학년';
    el('brief-title').textContent = item.title;
    el('brief-meta').textContent = hasVitalViews({ room, scenarioKey })
      ? '예상 소요 약 3~5분 · 대면 실습 전 절차·임상 원리 예습 · 카메라 선택 사용'
      : '예상 소요 약 2~3분 · 대면 실습 전 절차·임상 원리 예습 · 화면 조작 완주';
    el('brief-note').textContent = item.note;
    const simLabel = key === 'child' ? '아동 시뮬레이터' : key === 'family' ? '분만 시뮬레이터' : '성인 시뮬레이터';
    el('brief-role').textContent = item.staff ? '실습 동료 · 대상자 인계' : '가상 대상자 · ' + simLabel;
    const briefPortrait = el('brief-character-portrait');
    if (briefPortrait) {
      const roomThumb = room === 'fund' ? './assets/rooms/fund-bedside.webp'
        : room === 'skills' ? './assets/rooms/skills-bench.webp'
        : room === 'prep' ? './assets/rooms/prep-counter.webp'
        : './assets/rooms/adult-bedside.webp';
      const img = document.createElement('img');
      img.src = roomThumb;
      img.alt = '';
      img.className = 'brief-model-photo';
      briefPortrait.replaceChildren(img);
    }
    fillRecord(el('brief-person'), [['이름', item.patient], ['연령', item.age], ['실습 상황', item.request]]);
    const goals = ['처치·투약 전 손소독제 손위생 확인', '차트에서 대상자와 실습 상황 확인', item.staff ? '팀과 상황 대조' : '대상자 확인과 대화', '상황에 맞는 대응 선택'];
    if (item.activity) goals.splice(3, 0, item.activity.goal);
    if (hasVitalViews({ room, scenarioKey })) goals.splice(0, goals.length,
      '입구에서 손위생 확인 및 준비',
      '환자 확인과 설명, 측정 전 환자 상태 확인',
      '측정 장비와 이전 기록 확인',
      '가상 활력징후 측정 및 기록');
    el('brief-goals').replaceChildren(...goals.map(goal => {
      const li = document.createElement('li');
      li.textContent = goal;
      return li;
    }));
    const knowledgeWrap = el('brief-knowledge-wrap');
    if (item.knowledge?.length) {
      knowledgeWrap.hidden = false;
      el('brief-knowledge-tags').replaceChildren(...item.knowledge.map(entry => {
        const chip = document.createElement('span');
        chip.className = 'knowledge-chip';
        chip.textContent = entry.topic;
        return chip;
      }));
    } else {
      knowledgeWrap.hidden = true;
    }
    show('brief', rooms[room].name + ' / 입장 전 인계', true, '#brief/' + key + '/' + physicalRoom);
  }

  function enter(initialMode = 'practice') {
    sessionMode = initialMode === 'selfcheck' ? 'selfcheck' : 'practice';
    const item = cases[scenarioKey];
    attempt = {
      room, scenarioKey, started: performance.now(), log: [], selected: [],
      chart: false, confirmed: false, handled: false, practice: false,
      view: null, hygiene: false, hygieneStepsDone: [], hygieneMotionSeen: false, measured: false, measurementSaved: false,
      activityDone: false, activityChecked: new Set(), activityFeedback: '', activityTone: '', painScore: null,
      decisionStage: 0, vitalDraft: { bp: '', pulse: '', resp: '', judgment: '' }, vitalNote: '', modeUsed: sessionMode
    };
    const pilot = hasVitalViews(attempt);
    el('practice').hidden = true;
    practiceMode = 'equipment';
    el('decisions').hidden = true;
    el('dialogue-rationale').hidden = true;
    el('dialogue-rationale').textContent = '';
    el('show-decisions').setAttribute('aria-expanded','false');
    el('check-id').disabled = false;
    el('show-decisions').disabled = false;
    el('view-room').hidden = true;
    el('roleplay-card').dataset.widescreen = 'false';
    el('vital-room').hidden = false;
    const roomPrefix = room === 'fund' ? '305호' : room === 'skills' ? '308호' : '301호';
    el('vital-room-heading').textContent = roomPrefix + ' · ' + rooms[room].name;
    const roomViews = getActiveRoomViews(attempt);
    renderRoomViewTabs(roomViews);
    el('case-title').textContent = item.title;
    el('case-room').textContent = rooms[room].name + ' · ' + item.grade + '학년';
    el('ward-label').textContent = rooms[room].name;
    el('dialogue-speaker').textContent = item.staff ? '실습 동료' : '성인 시뮬레이터 · ' + item.patient;
    el('patient-line').textContent = item.open;
    const initialProfile = characterStage?.getProfile(scenarioKey, item);
    updateRoleplayCharacter(initialProfile?.initialMood ?? 'question', 'open', '');
    el('spot-talk').textContent = item.staff ? '동료와 대화' : '환자와 대화';
    const practiceSpot = document.querySelector('[data-act="practice"]');
    if (practiceSpot) {
      const hasAnatomy = Boolean(anatomyGuides[scenarioKey]);
      practiceSpot.hidden = !hasAnatomy;
      practiceSpot.textContent = hasAnatomy ? '모형 확인' : '준비대';
    }
    el('check-id').textContent = pilot ? '손목띠 확인' : item.staff ? '대상자·상황 대조' : '대상자 확인';
    el('practice-progress').textContent = '';
    stopCamera();
    drawTargets();
    renderCaseActivity();
    writeDecisions(item);
    record(sessionMode === 'selfcheck' ? '공간에 입장함 (자가점검 모드)' : '공간에 입장함');
    showVitalView(roomViews[0].id, false);
    showTool('log', false);
    applySessionMode(sessionMode, false);
    renderSessionProgress();
    show('session', rooms[room].name + ' / 실습 진행');
  }

  function applySessionMode(mode, logChange = true) {
    sessionMode = mode;
    const isSelfCheck = mode === 'selfcheck';
    el('mode-practice').setAttribute('aria-pressed', String(!isSelfCheck));
    el('mode-selfcheck').setAttribute('aria-pressed', String(isSelfCheck));
    el('session-progress').hidden = isSelfCheck;
    el('selfcheck-note').hidden = !isSelfCheck;
    if (el('pulse-hint')) {
      el('pulse-hint').checked = !isSelfCheck;
      pulseArea.dataset.hint = String(!isSelfCheck);
    }
    if (attempt) {
      attempt.modeUsed = mode;
      if (logChange) record(isSelfCheck ? '자가점검 모드로 전환함' : '연습 모드로 전환함');
    }
  }

  function getSessionSteps(state) {
    if (!state) return [];
    const selected = cases[state.scenarioKey];
    if (hasVitalViews(state)) {
      return [
        ['손위생', state.hygiene],
        ['차트', state.chart],
        ['손목띠', state.confirmed],
        ['장비', state.practice],
        ['대응', state.handled],
        ['측정·기록', state.measurementSaved]
      ];
    }
    const steps = [
      ['손위생', state.hygiene],
      ['차트', state.chart],
      [selected.staff ? '상황 대조' : '대상자 확인', state.confirmed]
    ];
    if (selected.activity) steps.push(['핵심 점검', state.activityDone]);
    steps.push(['대응 선택', state.handled]);
    return steps;
  }

  function renderSessionProgress() {
    const list = el('session-progress');
    if (!list || !attempt) return;
    const steps = getSessionSteps(attempt);
    let currentMarked = false;
    list.replaceChildren(...steps.map(([label, done], index) => {
      const li = document.createElement('li');
      const state = done ? 'done' : !currentMarked ? (currentMarked = true, 'current') : 'pending';
      li.dataset.state = state;
      li.textContent = (done ? '✓ ' : (index + 1) + '. ') + label;
      return li;
    }));
    const allDone = steps.every(([, done]) => done);
    el('finish').classList.toggle('primary', allDone);
    el('finish').textContent = allDone ? '실습 완료 · 디브리핑 →' : '실습 종료 · 디브리핑 →';
  }

  function showVitalView(id, focus = true) {
    const views = getActiveRoomViews(attempt);
    const current = views.find(view => view.id === id) || views[0];
    if (!attempt || !current || attempt.view === current.id) return;
    if (!el('practice').hidden) closePractice(false);
    attempt.view = current.id;
    const image = el('vital-view-image');
    image.src = current.image;
    image.alt = current.alt;
    el('vital-view-title').textContent = current.title;
    el('vital-view-note').textContent = current.note;

    const tabs = Array.from(el('vital-view-tabs').children);
    tabs.forEach(tab => tab.setAttribute('aria-pressed', String(tab.dataset.view === current.id)));
    el('vital-view-hotspots').replaceChildren(...current.points.map((point, index) => vitalButton(point, index, true)));
    el('vital-view-actions').replaceChildren(
      ...current.points.map((point, index) => vitalButton(point, index, false)),
      ...(current.actions ?? []).map(action => vitalButton(action, null, false))
    );
    updateVitalEquipment();
    syncQuickHygieneButtons();
    record(current.title + ' 시점을 확인함');
    if (focus) tabs.find(tab => tab.dataset.view === current.id)?.focus({ preventScroll: true });
  }

  function syncQuickHygieneButtons() {
    if (!attempt || hasVitalViews(attempt)) return;
    el('vital-room').querySelectorAll('[data-vital-point="quick-hygiene"]').forEach(btn => {
      const isHotspot = btn.classList.contains('vital-hotspot');
      btn.dataset.state = attempt.hygiene ? 'done' : 'ready';
      if (!isHotspot) {
        btn.textContent = attempt.hygiene ? '✓ 손소독제 손위생 완료' : '손소독제 손위생 확인';
      }
      btn.setAttribute('aria-label', attempt.hygiene ? '손소독제 손위생 확인 완료' : '손소독제 손위생 확인');
    });
  }

  function performQuickHygiene() {
    if (!attempt) return;
    if (!attempt.hygiene) {
      attempt.hygiene = true;
      record('손소독제 손위생 수행을 확인함');
    }
    syncQuickHygieneButtons();
    el('vital-view-note').textContent = '손소독제 손위생을 확인했습니다. 대상자 확인과 핵심 안전 점검을 이어가세요.';
  }

  function vitalButton(point, index, marker) {
    const button = document.createElement('button');
    button.type = 'button';
    button.className = marker ? 'vital-hotspot' : 'vital-action';
    button.dataset.vitalPoint = point.id;
    button.title = point.label;
    if (marker) {
      button.style.setProperty('--point-x', point.x + '%');
      button.style.setProperty('--point-y', point.y + '%');
    }
    const label = index === null ? point.label : (index + 1) + '. ' + point.label;
    button.textContent = marker ? String(index + 1) : label;
    button.setAttribute('aria-label', label);
    button.addEventListener('click', () => handleVitalAction(point));
    return button;
  }

  function handleVitalAction(point) {
    switch (point.action) {
      case 'view': showVitalView(point.view); break;
      case 'hygiene': openPractice('hygiene'); break;
      case 'quick-hygiene': performQuickHygiene(); break;
      case 'talk': talkToPatient(); break;
      case 'practice': openPractice(); break;
      case 'anatomy': openPractice('equipment'); break;
      case 'activity': {
        const act = el('case-activity');
        if (act && !act.hidden) {
          act.scrollIntoView({ behavior: 'smooth', block: 'center' });
          act.querySelector('button')?.focus({ preventScroll: true });
        }
        break;
      }
      case 'equipment': pickVitalEquipment(point.target); break;
      case 'chart':
      case 'identity':
      case 'monitor':
        showTool(point.action);
        focusTool();
        break;
    }
  }

  function focusTool() {
    const title = el('tool-title');
    title.tabIndex = -1;
    title.focus();
  }

  function pickVitalEquipment(index) {
    const next = attempt.selected.length;
    if (index === next) {
      completeTarget(index, '병실 장면');
    } else if (index < next) {
      el('vital-view-note').textContent = cases.vital.targets[index] + ' 확인을 마쳤어요.';
    } else {
      el('vital-view-note').textContent = '먼저 ‘' + cases.vital.targets[next] + '’부터 확인하세요.';
    }
  }

  function updateVitalEquipment() {
    if (!hasVitalViews(attempt) || attempt.view !== 'equipment') return;
    const current = adultVitalViews.find(view => view.id === 'equipment');
    const count = attempt.selected.length;
    current.points.forEach((point, index) => {
      const state = index < count ? 'done' : index === count ? 'ready' : 'pending';
      const description = { done: '확인함', ready: '다음 선택', pending: '대기' }[state];
      el('vital-room').querySelectorAll('[data-vital-point="' + point.id + '"]').forEach(button => {
        button.dataset.state = state;
        button.setAttribute('aria-label', (index + 1) + '. ' + point.label + ' · ' + description);
      });
    });
    el('vital-view-note').textContent = count === targets.length
      ? '장비 확인을 마쳤어요. 침상 옆으로 돌아가세요.'
      : count + '/' + targets.length + ' 확인 · 다음 선택: ' + cases.vital.targets[count];
  }

  function clock(ms) {
    const seconds = Math.floor(ms / 1000);
    return String(Math.floor(seconds / 60)).padStart(2, '0') + ':' + String(seconds % 60).padStart(2, '0');
  }

  function renderLog(list, events) {
    list.replaceChildren(...events.map(event => {
      const li = document.createElement('li');
      const time = document.createElement('time');
      time.textContent = event.time;
      const label = document.createElement('span');
      label.textContent = event.label;
      li.append(time, label);
      return li;
    }));
  }

  function record(label) {
    attempt.log.push({ label, time: clock(performance.now() - attempt.started) });
    const live = el('live-log');
    if (live) renderLog(live, attempt.log);
    renderSessionProgress();
  }

  function buildKnowledgeCards(entries) {
    return entries.map(entry => {
      const card = document.createElement('article');
      card.className = 'knowledge-item';
      const title = document.createElement('strong');
      title.textContent = entry.topic;
      const summary = document.createElement('p');
      summary.textContent = entry.summary;
      card.append(title, summary);
      return card;
    });
  }

  function showTool(kind, track = true) {
    const item = cases[scenarioKey];
    tools.forEach(button => button.setAttribute('aria-pressed', String(button.dataset.tool === kind)));
    const content = el('tool-content');
    if (kind === 'knowledge') {
      el('tool-title').textContent = '왜 이 확인이 필요한가 · 임상 원리';
      if (item.knowledge?.length) {
        const list = document.createElement('div');
        list.className = 'knowledge-list';
        list.append(...buildKnowledgeCards(item.knowledge));
        const foot = document.createElement('p');
        foot.className = 'small muted knowledge-foot';
        foot.textContent = '각 확인 단계가 실제 환자 안전과 생리·병태 변화에 왜 중요한지 정리한 핵심 원리입니다.';
        content.replaceChildren(list, foot);
      } else {
        const empty = document.createElement('p');
        empty.className = 'small muted';
        empty.textContent = '이 사례의 핵심 임상 원리는 준비 중입니다.';
        content.replaceChildren(empty);
      }
      return;
    }
    if (kind === 'log') {
      el('tool-title').textContent = '행동 기록';
      const list = document.createElement('ol');
      list.id = 'live-log';
      list.className = 'timeline';
      content.replaceChildren(list);
      renderLog(list, attempt.log);
      return;
    }
    if (kind === 'identity') {
      showVitalIdentity(item, content);
      return;
    }
    const dl = document.createElement('dl');
    dl.className = 'record';
    if (kind === 'chart') {
      el('tool-title').textContent = '가상 환자 차트';
      if (track && !attempt.chart) record('차트에서 대상자와 실습 요청을 확인함');
      if (track) { attempt.chart = true; renderSessionProgress(); }
      const rows = [['대상자', item.patient + ' · ' + item.age], ['가상 실습 요청', item.request], ['인계', item.note]];
      if (hasVitalViews(attempt)) rows.splice(1, 0, ['실습 번호', item.pilot.trainingId]);
      fillRecord(dl, rows);
    } else {
      el('tool-title').textContent = '모니터 기록';
      if (track && !attempt.monitor) record('모니터에서 이전 기록을 확인함');
      if (track) { attempt.monitor = true; renderSessionProgress(); }
      const rows = [['가상 이전 기록', item.record ?? '이 사례에는 별도의 수치가 입력돼 있지 않습니다.'], ['현재 반응', el('patient-line').textContent]];
      if (hasVitalViews(attempt) && attempt.measured) {
        rows.push(...item.pilot.measurement.map(([name, value]) => ['새 가상 측정 · ' + name, value]));
      }
      fillRecord(dl, rows);
    }
    content.replaceChildren(dl);
    if (kind === 'monitor' && hasVitalViews(attempt)) showVitalMeasurement(content);
  }

  function showVitalIdentity(item, content) {
    el('tool-title').textContent = '손목띠와 차트 대조';
    const record = document.createElement('dl');
    record.className = 'record';
    const patient = item.patient + ' · ' + item.pilot.trainingId;
    fillRecord(record, [['가상 환자 손목띠', patient], ['차트의 대상자 정보', patient]]);
    const confirm = panelButton(attempt.confirmed ? '대상자 확인 완료' : '두 항목이 일치함을 확인', () => {
      markIdentity(false);
      showTool('identity', false);
      focusTool();
    });
    confirm.disabled = attempt.confirmed;
    content.replaceChildren(record, confirm);
  }

  function panelButton(label, action) {
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'btn primary panel-action';
    button.textContent = label;
    button.addEventListener('click', action);
    return button;
  }

  function showVitalMeasurement(content) {
    const missing = [];
    if (!attempt.hygiene) missing.push('입구에서 손위생 확인');
    if (!attempt.chart) missing.push('환자 차트 열기');
    if (!attempt.confirmed) missing.push('손목띠 대조');
    if (!attempt.practice) missing.push('장비대 물품 확인');
    if (!attempt.handled) missing.push('환자의 말에 대응');

    if (missing.length) {
      const note = document.createElement('p');
      note.className = 'small muted panel-action';
      note.textContent = sessionMode === 'selfcheck'
        ? '사전 확인 절차를 모두 마친 뒤 측정을 진행할 수 있습니다.'
        : '가상 측정 전: ' + missing.join(' · ');
      content.append(note);
    }

    if (!attempt.measured) {
      const button = panelButton('가상 활력징후 측정', () => {
        attempt.measured = true;
        record('가상 활력징후를 측정함');
        showTool('monitor', false);
        focusTool();
      });
      button.disabled = missing.length > 0;
      content.append(button);
      return;
    }

    if (attempt.measurementSaved) {
      const doneBtn = panelButton('가상 기록 완료', () => {});
      doneBtn.disabled = true;
      content.append(doneBtn);
      return;
    }

    const pilot = cases.vital.pilot;
    const form = document.createElement('div');
    form.className = 'vital-form';
    const head = document.createElement('div');
    head.className = 'vital-form-head';
    const title = document.createElement('strong');
    title.textContent = '측정값 직접 기록 · 변화 판단';
    const fillBtn = document.createElement('button');
    fillBtn.type = 'button';
    fillBtn.className = 'btn text';
    fillBtn.id = 'vital-autofill';
    fillBtn.textContent = '모니터 수치 채우기';
    fillBtn.addEventListener('click', () => {
      attempt.vitalDraft.bp = pilot.expectedInput.bp;
      attempt.vitalDraft.pulse = pilot.expectedInput.pulse;
      attempt.vitalDraft.resp = pilot.expectedInput.resp;
      attempt.vitalNote = '';
      showTool('monitor', false);
    });
    head.append(title, fillBtn);

    const inputs = document.createElement('div');
    inputs.className = 'vital-inputs';
    const fields = [
      ['bp', '혈압 (mmHg)', '126/78'],
      ['pulse', '맥박 (회/분)', '82'],
      ['resp', '호흡 (회/분)', '16']
    ];
    fields.forEach(([key, labelText, placeholder]) => {
      const label = document.createElement('label');
      label.textContent = labelText;
      const input = document.createElement('input');
      input.type = 'text';
      input.id = 'vital-input-' + key;
      input.placeholder = placeholder;
      input.value = attempt.vitalDraft[key];
      input.addEventListener('input', () => { attempt.vitalDraft[key] = input.value; });
      label.append(input);
      inputs.append(label);
    });

    const judgeWrap = document.createElement('div');
    judgeWrap.className = 'vital-judge';
    const judgeTitle = document.createElement('p');
    judgeTitle.className = 'vital-judge-title';
    judgeTitle.textContent = '입원 시 기록(124/76 · 78회/분 · 16회/분)과 비교한 판단';
    const judgeOptions = document.createElement('div');
    judgeOptions.className = 'vital-judge-options';
    pilot.judgments.forEach(opt => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'vital-judge-btn';
      btn.dataset.vitalJudge = opt.id;
      btn.setAttribute('aria-pressed', String(attempt.vitalDraft.judgment === opt.id));
      btn.textContent = opt.label;
      btn.addEventListener('click', () => {
        attempt.vitalDraft.judgment = opt.id;
        attempt.vitalNote = opt.id === pilot.expectedInput.judgment
          ? ''
          : '이전 기록(124/76, 78회/분, 16회/분)과 큰 차이가 없으므로 안정 범위 내 변화인지 다시 비교해 보세요.';
        showTool('monitor', false);
      });
      judgeOptions.append(btn);
    });
    judgeWrap.append(judgeTitle, judgeOptions);

    const noteEl = document.createElement('p');
    noteEl.className = 'vital-form-note';
    noteEl.id = 'vital-form-note';
    noteEl.setAttribute('role', 'status');
    noteEl.textContent = attempt.vitalNote;

    const saveBtn = panelButton('이 값을 기록하기', () => {
      const norm = v => String(v || '').replace(/\s+/g, '');
      const exp = pilot.expectedInput;
      const okValues = norm(attempt.vitalDraft.bp) === exp.bp &&
        norm(attempt.vitalDraft.pulse) === exp.pulse &&
        norm(attempt.vitalDraft.resp) === exp.resp;
      if (!okValues) {
        attempt.vitalNote = '모니터에 표시된 수치(혈압 126/78, 맥박 82, 호흡 16)와 한 번 더 대조해 입력해 보세요.';
        showTool('monitor', false);
        return;
      }
      if (attempt.vitalDraft.judgment !== exp.judgment) {
        attempt.vitalNote = '입원 시 기록과 비교한 변화 판단을 선택해 주세요.';
        showTool('monitor', false);
        return;
      }
      attempt.measurementSaved = true;
      attempt.vitalNote = '';
      const values = pilot.measurement.map(([key, value]) => key + ' ' + value).join(' · ');
      record('가상 활력징후 기록: ' + values + ' (직접 입력·안정 범위 판단)');
      updateRoleplayCharacter('relieved', '가상 활력징후 측정과 기록을 마쳐 매니 님이 안심하고 쉬고 있습니다.', null, true);
      showTool('monitor', false);
      focusTool();
    });

    form.append(head, inputs, judgeWrap, noteEl, saveBtn);
    content.append(form);
  }

  function writeDecisions(item) {
    const stages = hasVitalViews(attempt) ? item.pilot?.stages : item.stages;
    if (stages?.length) {
      const stage = stages[Math.min(attempt.decisionStage, stages.length - 1)];
      el('dialogue-step').hidden = false;
      el('dialogue-step').textContent = '임상 판단 ' + (Math.min(attempt.decisionStage, stages.length - 1) + 1) + ' / ' + stages.length;
      el('decisions').replaceChildren(...stage.options.map(opt =>
        listButton(opt.text, '', () => choose(opt.text, opt.good, opt.rationale))
      ));
      return;
    }
    el('dialogue-step').hidden = true;
    const options = [item.good, item.weak];
    if (['oral', 'child', 'icu', 'access'].includes(scenarioKey)) options.reverse();
    el('decisions').replaceChildren(...options.map(text => listButton(text, '', () => choose(text, text === item.good))));
  }

  function choose(text, appropriate, rationale = '') {
    if (attempt.handled) return;
    const item = cases[scenarioKey];
    const stages = hasVitalViews(attempt) ? item.pilot?.stages : item.stages;
    record('대응 선택: ' + text);

    if (stages?.length) {
      const stage = stages[attempt.decisionStage];
      if (!appropriate) {
        el('patient-line').textContent = item.caution;
        el('dialogue-rationale').textContent = rationale || item.feedback;
        el('dialogue-rationale').hidden = false;
        updateRoleplayCharacter('concerned', 'wrong', text, true);
        syncMonitor();
        return;
      }
      el('dialogue-rationale').hidden = true;
      el('dialogue-rationale').textContent = '';
      if (attempt.decisionStage < stages.length - 1) {
        attempt.decisionStage += 1;
        const nextStage = stages[attempt.decisionStage];
        el('patient-line').textContent = stage.response + ' ' + nextStage.open;
        updateRoleplayCharacter('attentive', 'progress', text, true);
        writeDecisions(item);
        el('decisions').hidden = false;
        el('show-decisions').setAttribute('aria-expanded', 'true');
        el('decisions').querySelector('button')?.focus();
        syncMonitor();
        return;
      }
      el('patient-line').textContent = stage.response;
      attempt.handled = true;
      updateRoleplayCharacter('relieved', 'done', text, true);
      el('dialogue-step').textContent = '임상 판단 완료 (' + stages.length + '/' + stages.length + ')';
      renderSessionProgress();
      el('decisions').hidden = true;
      el('show-decisions').setAttribute('aria-expanded', 'false');
      el('show-decisions').disabled = true;
      el('patient-line').tabIndex = -1;
      el('patient-line').focus();
      syncMonitor();
      return;
    }

    el('patient-line').textContent = appropriate ? item.response : item.caution;
    if (!appropriate) {
      el('dialogue-rationale').textContent = item.feedback;
      el('dialogue-rationale').hidden = false;
      updateRoleplayCharacter('concerned', 'wrong', text, true);
    } else {
      el('dialogue-rationale').hidden = true;
      attempt.handled = true;
      updateRoleplayCharacter('relieved', 'done', text, true);
      renderSessionProgress();
      el('decisions').hidden = true;
      el('show-decisions').setAttribute('aria-expanded', 'false');
      el('show-decisions').disabled = true;
      el('finish').focus();
    }
    syncMonitor();
  }

  function syncMonitor() {
    if (document.querySelector('[data-tool="monitor"][aria-pressed="true"]')) showTool('monitor', false);
  }

  function markIdentity(moveFocus = true) {
    if (attempt.confirmed) return;
    const item = cases[scenarioKey];
    attempt.confirmed = true;
    const action = hasVitalViews(attempt)
      ? '가상 손목띠와 차트의 이름·실습 번호를 대조함'
      : item.staff ? '대상자와 상황을 동료와 대조함' : '이름과 가상 대상자 카드를 대조함';
    record(action);
    el('check-id').disabled = true;
    el('patient-line').textContent = item.staff ? '대상자 카드에서 ' + item.patient + ' 님을 확인했습니다.' : '네, ' + item.patient + '입니다. ' + (attempt.handled ? item.response : item.open);
    updateRoleplayCharacter(
      attempt.handled ? 'relieved' : 'attentive',
      'identified',
      item.staff ? '대상자 카드와 처방 상황을 먼저 대조해 보겠습니다.' : '안녕하세요, 학생간호사입니다. 먼저 성함과 손목띠(대상자 카드)를 확인하겠습니다.',
      true
    );
    if (moveFocus) (attempt.handled ? el('finish') : el('show-decisions')).focus();
    syncMonitor();
  }

  function drawTargets() {
    const item = cases[scenarioKey];
    const count = attempt.selected.length;
    targets.forEach((button, index) => {
      const done = index < count;
      button.textContent = (done ? '✓ ' : '') + item.targets[index];
      button.disabled = index !== count;
      button.classList.toggle('active', index === count);
      button.classList.toggle('done', done);
    });
    if (cameraOff.disabled) cameraOn.disabled = practiceSurface === 'equipment' && count === targets.length;
    el('practice-progress').textContent = count === targets.length ? '준비대 확인 완료' : count + '/3 확인 · 다음 표식: ' + item.targets[count];
    updateVitalEquipment();
  }

  function completeTarget(index, mode, keyboard = false) {
    if (!attempt || (el('practice').hidden && mode !== '병실 장면') || index !== attempt.selected.length || index >= targets.length) return;
    attempt.selected.push(mode);
    holdingFrom = null;
    dot.classList.remove('holding');
    record('준비대: ' + cases[scenarioKey].targets[index] + ' 선택 (' + mode + ')');
    drawTargets();
    if (keyboard && targets[index + 1]) targets[index + 1].focus();
    if (attempt.selected.length === targets.length) {
      attempt.practice = true;
      renderSessionProgress();
      if (!cameraOff.disabled) stopCamera('준비대 확인을 마쳐 카메라를 껐습니다.');
      if (keyboard) el('hide-practice').focus();
      syncMonitor();
    }
  }

  function stopCamera(message = '카메라 꺼짐. 화면 조작으로 바로 연습할 수 있습니다.') {
    cameraTicket += 1;
    clearTimeout(startupTimer);
    cancelAnimationFrame(frameRequest);
    stream?.getTracks().forEach(track => track.stop());
    stream = null;
    video.pause();
    video.srcObject = null;
    video.hidden = true;
    tracker?.close();
    tracker = null;
    dot.hidden = true;
    dot.classList.remove('holding');
    lastFrameTime = -1;
    lastDetection = -Infinity;
    resetPointerHold();
    hygieneMotion = null;
    cameraOn.disabled = (practiceMode === 'hygiene' ? attempt?.hygiene : practiceSurface === 'equipment' && attempt?.practice) === true;
    cameraOff.disabled = true;
    cameraOff.hidden = true;
    cameraOn.hidden = false;
    syncPulseSurface();
    announceCamera(message);
  }

  function announceCamera(message) {
    if (el('camera-status').textContent !== message) el('camera-status').textContent = message;
  }

  function resetPointerHold() {
    holdingFrom = null;
    hoveredTarget = null;
    dot.classList.remove('holding');
    dot.style.removeProperty('--hold-progress');
  }

  function isPulseSurface() {
    return practiceMode === 'equipment' && practiceSurface === 'anatomy' && scenarioKey === 'vital';
  }

  function resetPulseHold() {
    pulseHoldFrom = null;
    delete pulseArea.dataset.active;
    pulseArea.style.removeProperty('--pulse-progress');
    pulseMeter.hidden = true;
    pulseMeterFill.style.setProperty('--pulse-progress', '0%');
  }

  function setPulsePhase(phase, detail, progress = 0) {
    const headline = pulseHeadlines[phase] ?? '';
    pulseBanner.dataset.state = phase;
    pulseHeadline.textContent = headline;
    pulseDetail.textContent = detail;
    const currentIndex = pulseStepOrder.indexOf(phase);
    pulseStepItems.forEach((item, index) => {
      item.dataset.state = currentIndex < 0 ? 'pending'
        : index < currentIndex ? 'done'
        : index === currentIndex ? 'current' : 'pending';
    });
    const holding = phase === 'holding';
    pulseMeter.hidden = !holding;
    const pct = Math.max(0, Math.min(100, progress)) + '%';
    pulseMeterFill.style.setProperty('--pulse-progress', pct);
    if (holding) pulseArea.style.setProperty('--pulse-progress', pct);
    else pulseArea.style.removeProperty('--pulse-progress');
    announceCamera(detail ? headline + ' · ' + detail : headline);
  }

  function syncPulseSurface() {
    const active = isPulseSurface() && !cameraOff.disabled;
    el('anatomy-points').hidden = active;
    el('pulse-controls').hidden = !active;
    el('pulse-retry').hidden = !pulseComplete;
    pulseBanner.hidden = !active;
    el('anatomy-note').hidden = active;
    el('camera-status').classList.toggle('sr-only', active);
    pulseHand.hidden = !active;
    pulseArea.hidden = !active;
    pulseArea.style.left = pulseZone.x * 100 + '%';
    pulseArea.style.top = pulseZone.y * 100 + '%';
    pulseArea.style.width = pulseZone.radiusX * 200 + '%';
    pulseArea.style.height = pulseZone.radiusY * 200 + '%';
    pulseArea.dataset.hint = String(el('pulse-hint').checked);
    pulseArea.dataset.complete = String(pulseComplete);
    const pulseValue = cases.vital.pilot.measurement.find(([name]) => name === '맥박')?.[1];
    pulseReadout.textContent = pulseValue ? '가상 맥박 · ' + pulseValue : '가상 맥박';
    pulseReadout.hidden = !(active && pulseComplete);
    pulseSmoothed = null;
    resetPulseHold();
    pulsePaint.clearRect(0, 0, pulseHand.width, pulseHand.height);
    if (active) {
      if (pulseComplete) {
        setPulsePhase('complete', '화면에서 두 손끝의 위치와 모양을 확인했습니다. 위치 안내를 끄고 다시 연습할 수 있습니다.');
      } else if (tracker) {
        setPulsePhase('waiting', '검지와 중지가 모두 보이도록 한 손을 카메라에 보여 주세요.');
      }
    } else if (isPulseSurface() && !active) {
      el('anatomy-note').textContent = '카메라를 켜 손동작을 연습하거나 표식을 눌러 부위를 확인하세요.';
    }
  }

  function smoothPulseHand(hand) {
    const alpha = .6;
    if (!pulseSmoothed || pulseSmoothed.length !== hand.length) {
      pulseSmoothed = hand.map(({ x, y }) => ({ x, y }));
      return pulseSmoothed;
    }
    for (let i = 0; i < hand.length; i += 1) {
      pulseSmoothed[i] = {
        x: pulseSmoothed[i].x + (hand[i].x - pulseSmoothed[i].x) * alpha,
        y: pulseSmoothed[i].y + (hand[i].y - pulseSmoothed[i].y) * alpha
      };
    }
    return pulseSmoothed;
  }

  function drawPulse(hand, now) {
    const { width, height } = pulseHand;
    pulsePaint.clearRect(0, 0, width, height);
    if (!hand) {
      pulseSmoothed = null;
      resetPulseHold();
      if (!pulseComplete) setPulsePhase('waiting', '검지와 중지가 모두 보이도록 한 손을 카메라에 보여 주세요.');
      return;
    }

    const points = smoothPulseHand(hand);
    const aspect = video.videoWidth && video.videoHeight ? video.videoWidth / video.videoHeight : 4 / 3;
    const distance = (a, b) => Math.hypot((a.x - b.x) * aspect, a.y - b.y);
    const fingers = [[5, 6, 7, 8], [9, 10, 11, 12]];
    const isExtended = ([base, pip, dip, tip]) =>
      distance(points[tip], points[0]) > 1.08 * distance(points[pip], points[0]) &&
      distance(points[tip], points[base]) > 1.28 * distance(points[pip], points[base]) &&
      distance(points[tip], points[base]) > distance(points[dip], points[base]);
    const extended = fingers.map(isExtended);
    const tips = [points[8], points[12]];
    const baseGap = distance(points[5], points[9]);
    const tipGap = distance(...tips);
    const closeEnough = baseGap > .007 && tipGap <= baseGap * 2.3;
    const paired = extended[0] && extended[1] && closeEnough;
    const zoneScale = pulseHoldFrom !== null ? 1.15 : 1;
    const inZone = paired && tips.every(({ x, y }) =>
      Math.hypot((1 - x - pulseZone.x) / (pulseZone.radiusX * zoneScale), (y - pulseZone.y) / (pulseZone.radiusY * zoneScale)) <= 1);

    // The preview is mirrored. Use the same coordinates to draw and check each fingertip.
    const toCanvas = point => [(1 - point.x) * width, point.y * height];
    pulsePaint.lineCap = 'round';
    pulsePaint.lineJoin = 'round';
    pulsePaint.beginPath();
    [[0, 5], [0, 9], [5, 9]].forEach(([from, to]) => {
      const [fx, fy] = toCanvas(points[from]);
      const [tx, ty] = toCanvas(points[to]);
      pulsePaint.moveTo(fx, fy);
      pulsePaint.lineTo(tx, ty);
    });
    pulsePaint.lineWidth = 4;
    pulsePaint.strokeStyle = 'rgba(21, 92, 80, 0.25)';
    pulsePaint.stroke();

    fingers.forEach((finger, fingerIndex) => {
      const ready = pulseComplete || (extended[fingerIndex] && (closeEnough || !extended[1 - fingerIndex]));
      const stroke = inZone && !pulseComplete ? '#b8760b' : ready ? '#155c50' : '#9b6b2f';
      pulsePaint.beginPath();
      finger.forEach((index, joint) => {
        const [x, y] = toCanvas(points[index]);
        if (joint === 0) pulsePaint.moveTo(x, y);
        else pulsePaint.lineTo(x, y);
      });
      pulsePaint.lineWidth = 12;
      pulsePaint.strokeStyle = '#fff';
      pulsePaint.stroke();
      pulsePaint.lineWidth = 7;
      pulsePaint.strokeStyle = stroke;
      pulsePaint.stroke();

      const [tipX, tipY] = toCanvas(points[finger[3]]);
      pulsePaint.beginPath();
      pulsePaint.arc(tipX, tipY, 6, 0, Math.PI * 2);
      pulsePaint.fillStyle = stroke;
      pulsePaint.fill();
      pulsePaint.lineWidth = 2.5;
      pulsePaint.strokeStyle = '#fff';
      pulsePaint.stroke();
    });
    if (pulseComplete) return;

    if (!inZone) {
      resetPulseHold();
      const detail = !extended[0] || !extended[1]
        ? '검지와 중지를 모두 펴고 가까이 붙여 손목에 맞추세요.'
        : !closeEnough
          ? '검지와 중지를 가까이 붙여 손목에 맞추세요.'
          : '두 손끝이 인식됐습니다. 엄지 쪽 손목 위치에 맞추세요.';
      setPulsePhase('align', detail);
      return;
    }
    pulseHoldFrom ??= now;
    const progress = Math.min(100, (now - pulseHoldFrom) / 6.5);
    pulseArea.dataset.active = 'true';
    setPulsePhase('holding', '두 손끝이 손목에 닿았습니다. 맥박이 표시될 때까지 유지하세요.', progress);
    if (now - pulseHoldFrom < 650) return;
    pulseComplete = true;
    resetPulseHold();
    pulseArea.dataset.complete = 'true';
    pulseReadout.hidden = false;
    el('pulse-retry').hidden = false;
    setPulsePhase('complete', '화면에서 두 손끝의 위치와 모양을 확인했습니다. 위치 안내를 끄고 다시 연습할 수 있습니다.');
    if (!attempt.pulseGesture) {
      attempt.pulseGesture = true;
      record('요골맥박 위치 연습: 검지와 중지 (카메라)');
    }
  }

  function drawHand(point, now) {
    if (!point) {
      dot.hidden = true;
      resetPointerHold();
      announceCamera('카메라 켜짐. 검지 끝을 화면에 보여 주세요.');
      return;
    }
    const x = Math.max(0, Math.min(1, 1 - point.x));
    const y = Math.max(0, Math.min(1, point.y));
    dot.style.left = x * 100 + '%';
    dot.style.top = y * 100 + '%';
    dot.hidden = false;
    const surface = el('practice-stage').getBoundingClientRect();
    const px = surface.left + x * surface.width;
    const py = surface.top + y * surface.height;
    const available = [targets[attempt.selected.length]].filter(Boolean);
    const target = available.find(button => {
      const bounds = button.getBoundingClientRect();
      return px >= bounds.left && px <= bounds.right && py >= bounds.top && py <= bounds.bottom;
    });
    if (!target) {
      resetPointerHold();
      if (available.length) announceCamera('손끝을 강조된 표식으로 옮기세요.');
      return;
    }
    if (target !== hoveredTarget) {
      resetPointerHold();
      hoveredTarget = target;
      holdingFrom = now;
    }
    const progress = Math.min(100, (now - holdingFrom) / 7.5);
    dot.classList.add('holding');
    dot.style.setProperty('--hold-progress', progress + '%');
    announceCamera('선택 중입니다. 진행 원이 찰 때까지 유지하세요.');
    if (progress < 100) return;
    resetPointerHold();
    completeTarget(attempt.selected.length, '카메라');
  }

  function renderHygieneStep() {
    const index = attempt.hygieneStepsDone.length;
    const done = index === hygieneSteps.length;
    const button = el('hygiene-fallback');
    el('hygiene-step-number').textContent = done ? '6 / 6' : (index + 1) + ' / ' + hygieneSteps.length;
    el('hygiene-step-title').textContent = done ? '손위생 연습 완료' : hygieneSteps[index][0];
    el('hygiene-step-detail').textContent = done ? '실제 손소독제를 사용했다면 손이 마를 때까지 기다립니다.' : hygieneSteps[index][1];
    button.textContent = index === hygieneSteps.length - 1 ? '연습 마치기' : '다음 동작';
    button.hidden = done;
  }

  function advanceHygiene() {
    if (practiceMode !== 'hygiene' || el('practice').hidden || attempt.hygiene) return;
    const name = hygieneSteps[attempt.hygieneStepsDone.length][0];
    const input = attempt.hygieneMotionSeen ? '카메라 움직임 감지' : '직접 확인';
    attempt.hygieneStepsDone.push(input);
    record('손위생: ' + name + ' (' + input + ')');
    hygieneMotion = null;
    attempt.hygieneMotionSeen = false;
    if (attempt.hygieneStepsDone.length === hygieneSteps.length) {
      attempt.hygiene = true;
      renderSessionProgress();
      stopCamera('손위생 연습을 기록했습니다.');
      el('practice-progress').textContent = '손위생 확인 완료 · 6동작';
      syncMonitor();
      const nextView = getActiveRoomViews(attempt).some(v => v.id === 'bedside') ? 'bedside' : getActiveRoomViews(attempt)[0]?.id;
      if (nextView) showVitalView(nextView);
      el('vital-view-note').textContent = '손위생 6동작을 기록했습니다. 환자에게 말을 걸거나 손목띠를 확인하세요.';
    } else if (!cameraOff.disabled) {
      announceCamera('새 동작을 연습하세요. 카메라는 양손 움직임을 확인합니다.');
    } else {
      announceCamera('동작을 연습한 뒤 다음으로 넘어가세요.');
    }
    renderHygieneStep();
  }

  function drawHygiene(hands, now) {
    if (attempt.hygieneMotionSeen) return;
    if (hands.length !== 2) {
      hygieneMotion = null;
      announceCamera(hands.length === 1 ? '한 손이 보입니다. 다른 손도 화면 안에 보여 주세요.' : '양손을 화면 안에 보여 주세요.');
      return;
    }
    const [left, right] = hands;
    const span = hand => Math.hypot(hand[5].x - hand[17].x, hand[5].y - hand[17].y);
    const size = (span(left) + span(right)) / 2;
    const dx = Math.abs(left[9].x - right[9].x);
    const dy = Math.abs(left[9].y - right[9].y);
    if (size < 0.035 || Math.hypot(dx, dy) > 2.1 * size) {
      hygieneMotion = null;
      announceCamera(size < 0.035 ? '양손을 카메라에 조금 더 가까이 가져오세요.' : '양손을 가까이 모아 문지르는 동작을 해 보세요.');
      return;
    }

    hygieneMotion ??= { start: now, x: dx, y: dy, moves: 0, lastMove: now };
    const state = hygieneMotion;
    if (Math.hypot(dx - state.x, dy - state.y) >= size * 0.12) {
      state.x = dx;
      state.y = dy;
      state.moves += 1;
      state.lastMove = now;
    }
    if (now - state.lastMove > 1000) {
      hygieneMotion = null;
      announceCamera('양손을 모은 상태에서 서로 움직여 주세요.');
      return;
    }
    announceCamera('양손 인식 중 · 문지르는 동작을 이어 가세요.');
    if (state.moves >= 4 && now - state.start >= 1000) {
      attempt.hygieneMotionSeen = true;
      announceCamera('움직임을 확인했습니다. 동작을 마치면 다음으로 넘어가세요.');
    }
  }

  function cameraFrame(now, ticket) {
    if (ticket !== cameraTicket || !tracker) return;
    if (isPulseSurface() && now - lastDetection > 500) {
      pulseSmoothed = null;
      resetPulseHold();
      pulsePaint.clearRect(0, 0, pulseHand.width, pulseHand.height);
    }
    if (video.readyState >= 2 && video.currentTime !== lastFrameTime && now - lastDetection >= 65) {
      if (now - lastDetection > 250) {
        resetPointerHold();
        if (now - lastDetection > 1000) hygieneMotion = null;
      }
      lastDetection = now;
      lastFrameTime = video.currentTime;
      try {
        const hands = tracker.detectForVideo(video, now).landmarks;
        if (practiceMode === 'hygiene') drawHygiene(hands, now);
        else if (isPulseSurface()) drawPulse(hands[0], now);
        else drawHand(hands[0]?.[8], now);
      } catch {
        stopCamera('손 인식을 계속할 수 없습니다. 다시 시도하거나 화면을 조작하세요.');
        return;
      }
    }
    if (ticket === cameraTicket) frameRequest = requestAnimationFrame(time => cameraFrame(time, ticket));
  }

  async function startCamera() {
    if (!window.isSecureContext || !navigator.mediaDevices?.getUserMedia) {
      announceCamera('이 화면은 카메라 권한을 지원하지 않습니다. HTTPS 또는 localhost에서 열거나 화면을 조작하세요.');
      return;
    }
    const hygiene = practiceMode === 'hygiene';
    const ticket = ++cameraTicket;
    if (isPulseSurface()) pulseComplete = false;
    cameraOn.disabled = true;
    cameraOn.hidden = true;
    cameraOff.disabled = false;
    cameraOff.hidden = false;
    syncPulseSurface();
    if (isPulseSurface()) setPulsePhase('loading', '카메라 권한 요청을 확인해 주세요.');
    else announceCamera('카메라 권한 요청을 확인해 주세요.');
    try {
      const media = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: 'user', width: { ideal: 640 }, height: { ideal: 480 } },
        audio: false
      });
      if (ticket !== cameraTicket) {
        media.getTracks().forEach(track => track.stop());
        return;
      }
      stream = media;
      for (const track of media.getVideoTracks()) {
        track.addEventListener('ended', () => {
          if (ticket === cameraTicket) stopCamera('카메라 연결이 종료됐습니다. 화면 조작으로 계속할 수 있습니다.');
        }, { once: true });
      }
      video.srcObject = stream;
      video.hidden = false;
      if (isPulseSurface()) setPulsePhase('loading', '손 인식 모델을 불러오는 중입니다.');
      else announceCamera('손 인식 모델을 불러오는 중입니다.');
      startupTimer = setTimeout(() => {
        if (ticket === cameraTicket) stopCamera('손 인식 모델을 불러오지 못했습니다. 화면 조작으로 계속할 수 있습니다.');
      }, 25000);
      await video.play();
      if (ticket !== cameraTicket) return;
      const { HandLandmarker, FilesetResolver } = await import(visionBase);
      if (ticket !== cameraTicket) return;
      const assets = await FilesetResolver.forVisionTasks(visionBase + '/wasm');
      if (ticket !== cameraTicket) return;
      const next = await HandLandmarker.createFromOptions(assets, {
        baseOptions: { modelAssetPath: modelPath, delegate: 'CPU' },
        runningMode: 'VIDEO', numHands: hygiene ? 2 : 1
      });
      if (ticket !== cameraTicket) {
        next.close();
        return;
      }
      tracker = next;
      clearTimeout(startupTimer);
      if (isPulseSurface()) setPulsePhase('waiting', '검지와 중지가 모두 보이도록 한 손을 카메라에 보여 주세요.');
      else announceCamera(hygiene ? '카메라 켜짐. 양손을 화면 안에 보여 주세요.' : '카메라 켜짐. 검지 끝을 화면에 보여 주세요.');
      frameRequest = requestAnimationFrame(time => cameraFrame(time, ticket));
    } catch (error) {
      if (ticket !== cameraTicket) return;
      const reason = stream ? '손 인식 모델을 시작하지 못했습니다. 인터넷 연결을 확인해 주세요.'
        : error?.name === 'NotAllowedError' ? '카메라 권한이 거부됐습니다. Chrome에서 권한을 허용하거나 화면을 조작하세요.'
        : error?.name === 'NotFoundError' ? '연결된 카메라가 없습니다. 화면 조작으로 연습하세요.'
        : '카메라를 열 수 없습니다. 다른 앱에서 사용 중인지 확인해 주세요.';
      stopCamera(reason);
    }
  }

  const anatomyGuides = {
    vital: {
      title: '팔 모형 · 요골동맥과 상완동맥',
      image: 'arm',
      alt: '손바닥이 보이는 팔에서 엄지 쪽 손목과 팔꿈치 안쪽을 표시한 개념 모형',
      points: [
        { label: '요골동맥', x: pulseZone.x * 100, y: pulseZone.y * 100, detail: '엄지 쪽 손목의 맥박 확인 부위입니다.' },
        { label: '상완동맥', x: 54, y: 39, detail: '팔꿈치 접히는 부분의 안쪽에서 혈압 측정에 쓰이는 동맥입니다.' }
      ]
    },
    im: {
      title: '근육주사 · 둔부 외측 모형',
      image: 'hip',
      alt: '옆에서 본 골반과 허벅지 윗부분에서 장골능, 대전자와 둔부 외측 부위를 나타낸 개념 모형',
      points: [
        { label: '장골능 (위쪽 경계)', x: 47, y: 27, detail: '골반 위쪽 가장자리(장골능)는 둔부 외측 영역의 위쪽 기준 개념입니다.' },
        { label: '둔부 외측', x: 49, y: 41, detail: '복측 둔부가 있는 골반 옆쪽을 표시했습니다. 정확한 술기 지점과 주사 각도·깊이는 학교 모형에서 해부학적 지표와 함께 확인합니다.' },
        { label: '대전자 부근', x: 41, y: 58, detail: '허벅지 바깥쪽 뼈 돌출부(대전자)는 둔부 외측 위치를 잡는 아래쪽 기준 개념입니다.' }
      ]
    },
    iv: {
      title: '정맥투약 · 기존 정맥로가 있는 팔 모형',
      image: 'iv',
      alt: '아래팔에 고정 드레싱, 기존 정맥주사관과 수액 라인이 부착된 가상 팔 모형',
      points: [
        { label: '고정 드레싱·피부', x: 19, y: 50, detail: '투약 전 드레싱 들뜸, 습기, 주변 피부의 발적·부종 여부를 먼저 살핍니다.' },
        { label: '기존 정맥로', x: 44, y: 65, detail: '이 사례에서 이미 확보된 가상 정맥로입니다. 압통·열감·침윤 징후가 있으면 투약을 보류하고 보고합니다. 새 주사관의 삽입 위치를 나타내지 않습니다.' },
        { label: '수액 라인 연결', x: 64, y: 43, detail: '라인의 꺾임, 분리, 누출 여부를 함께 확인합니다.' }
      ]
    },
    access: {
      title: '정맥주사관 삽입 · 연습용 팔 모형',
      image: 'iv',
      alt: '연습 기구가 부착된 가상 팔 모형',
      points: [
        { label: '팔 모형 확인', x: 46, y: 59, detail: '정맥주사관을 연습하는 팔 모형입니다. 표시된 장치는 모형의 예시이며, 실제 삽입 위치를 평가하지 않습니다.' }
      ]
    }
  };

  function renderAnatomy(mode) {
    const model = mode === 'equipment' ? anatomyGuides[scenarioKey] : null;
    el('anatomy-guide').hidden = !model;
    if (!model) return;

    el('anatomy-title').textContent = model.title;
    const image = el('anatomy-image');
    image.src = './assets/anatomy/' + model.image + '.svg';
    image.alt = model.alt;
    const points = el('anatomy-points');
    const note = el('anatomy-note');
    note.textContent = '모형 위의 표식을 눌러 부위를 확인하세요.';
    points.replaceChildren(...model.points.map(({label,x,y,detail}) => {
      const button = document.createElement('button');
      button.type = 'button';
      button.className = 'anatomy-point';
      button.textContent = label;
      button.style.left = x + '%';
      button.style.top = y + '%';
      button.dataset.detail = detail;
      button.dataset.confirmed = String(attempt.anatomySeen?.has(label) ?? false);
      button.setAttribute('aria-pressed', 'false');
      button.addEventListener('click', () => confirmAnatomy(button, '화면 조작'));
      return button;
    }));
  }

  function confirmAnatomy(button, input) {
    const label = button.textContent;
    [...el('anatomy-points').children].forEach(point => point.setAttribute('aria-pressed', String(point === button)));
    el('anatomy-note').textContent = button.dataset.detail;
    button.dataset.confirmed = 'true';
    attempt.anatomySeen ??= new Set();
    if (!attempt.anatomySeen.has(label)) {
      attempt.anatomySeen.add(label);
      record('모형 부위 확인: ' + label + ' (' + input + ')');
    }
    syncAnatomyActivity();
  }

  function syncAnatomyActivity() {
    const activity = cases[scenarioKey]?.activity;
    const guide = anatomyGuides[scenarioKey];
    if (!attempt || !activity || activity.kind !== 'checklist' || !guide) return;
    const modelItem = activity.items.find(item => item.requiresAnatomy);
    if (!modelItem) return;
    const seen = attempt.anatomySeen?.size ?? 0;
    if (seen >= guide.points.length && !attempt.activityChecked.has(modelItem.id)) {
      attempt.activityChecked.add(modelItem.id);
      record('활동 점검: ' + modelItem.label + ' 완료');
      attempt.activityFeedback = modelItem.label + '을 마쳤습니다.';
      attempt.activityTone = 'ok';
      if (attempt.activityChecked.size === activity.items.length) attempt.activityDone = true;
    }
    renderCaseActivity();
  }

  function renderCaseActivity(restoreSelector = '') {
    const section = el('case-activity');
    const activity = attempt ? cases[scenarioKey]?.activity : null;
    section.hidden = !activity;
    if (!activity) return;

    el('activity-title').textContent = activity.title;
    el('activity-intro').textContent = activity.intro;
    const badge = el('activity-badge');
    const body = el('activity-body');
    const feedback = el('activity-feedback');

    if (activity.kind === 'rights') {
      badge.textContent = attempt.activityDone ? '불일치 확인 완료' : '5 Rights 대조';
      badge.dataset.done = String(attempt.activityDone);
      const head = document.createElement('div');
      head.className = 'rights-head';
      head.setAttribute('aria-hidden', 'true');
      ['확인 항목', '가상 처방', '준비 라벨'].forEach(text => {
        const span = document.createElement('span');
        span.textContent = text;
        head.append(span);
      });
      const list = document.createElement('div');
      list.className = 'rights-list';
      list.append(head, ...activity.rows.map(row => {
        const button = document.createElement('button');
        button.type = 'button';
        button.className = 'rights-row';
        button.dataset.rightsKey = row.key;
        const checked = attempt.activityChecked.has(row.key);
        const isMismatch = row.key === activity.mismatchKey;
        if (checked) button.dataset.state = isMismatch ? 'mismatch' : 'matched';
        const label = document.createElement('span');
        label.className = 'rights-label';
        label.textContent = row.label;
        const orderCell = document.createElement('span');
        orderCell.className = 'rights-cell';
        const orderCap = document.createElement('small');
        orderCap.textContent = '가상 처방';
        orderCell.append(orderCap, row.order);
        const prepCell = document.createElement('span');
        prepCell.className = 'rights-cell';
        const prepCap = document.createElement('small');
        prepCap.textContent = '준비 라벨';
        prepCell.append(prepCap, row.prepared);
        button.append(label, orderCell, prepCell);
        button.addEventListener('click', () => {
          attempt.activityChecked.add(row.key);
          if (isMismatch) {
            if (!attempt.activityDone) {
              attempt.activityDone = true;
              record('5 Rights 대조: ' + row.label + ' 불일치 확인');
            }
            attempt.activityFeedback = activity.foundFeedback;
            attempt.activityTone = 'ok';
          } else {
            attempt.activityFeedback = row.label + ' · ' + activity.matchFeedback;
            attempt.activityTone = 'warn';
          }
          renderCaseActivity('[data-rights-key="' + row.key + '"]');
        });
        return button;
      }));
      body.replaceChildren(list);
    } else if (activity.kind === 'bed-safety') {
      const doneCount = attempt.activityChecked.size;
      const total = activity.spots.length;
      badge.textContent = doneCount === total ? '4/4 점검 완료' : doneCount + '/' + total + ' 확인';
      badge.dataset.done = String(doneCount === total);
      const diagram = document.createElement('div');
      diagram.className = 'bed-diagram';
      diagram.setAttribute('aria-label', '교육용 침상 안전 개념도');
      const caption = document.createElement('span');
      caption.className = 'bed-diagram-caption';
      caption.textContent = '교육용 침상 안전 개념도';
      const frame = document.createElement('span');
      frame.className = 'bed-frame';
      frame.setAttribute('aria-hidden', 'true');
      const pillow = document.createElement('span');
      pillow.className = 'bed-pillow';
      pillow.setAttribute('aria-hidden', 'true');
      const railTop = document.createElement('span');
      railTop.className = 'bed-rail-top';
      railTop.setAttribute('aria-hidden', 'true');
      const railBottom = document.createElement('span');
      railBottom.className = 'bed-rail-bottom';
      railBottom.setAttribute('aria-hidden', 'true');
      diagram.append(caption, frame, pillow, railTop, railBottom);
      activity.spots.forEach(spot => {
        const done = attempt.activityChecked.has(spot.id);
        const button = document.createElement('button');
        button.type = 'button';
        button.className = 'bed-spot';
        button.dataset.bedSpot = spot.id;
        button.dataset.done = String(done);
        button.style.setProperty('--spot-x', spot.x + '%');
        button.style.setProperty('--spot-y', spot.y + '%');
        button.textContent = (done ? '✓ ' : '') + spot.label;
        button.addEventListener('click', () => {
          if (!attempt.activityChecked.has(spot.id)) {
            attempt.activityChecked.add(spot.id);
            record('침상 안전 점검: ' + spot.label + ' 확인');
          }
          attempt.activityDone = attempt.activityChecked.size === total;
          attempt.activityFeedback = spot.label + ' · ' + spot.detail;
          attempt.activityTone = attempt.activityDone ? 'ok' : '';
          renderCaseActivity('[data-bed-spot="' + spot.id + '"]');
        });
        diagram.append(button);
      });
      body.replaceChildren(diagram);
    } else if (activity.kind === 'checklist') {
      const doneCount = attempt.activityChecked.size;
      const total = activity.items.length;
      const guide = anatomyGuides[scenarioKey];
      const seenCount = attempt.anatomySeen?.size ?? 0;
      badge.textContent = doneCount === total ? total + '/' + total + ' 확인 완료' : doneCount + '/' + total + ' 확인';
      badge.dataset.done = String(doneCount === total);
      const list = document.createElement('div');
      list.className = 'check-list';
      activity.items.forEach(item => {
        const done = attempt.activityChecked.has(item.id);
        const button = document.createElement('button');
        button.type = 'button';
        button.className = 'check-item';
        button.dataset.checkItem = item.id;
        button.dataset.done = String(done);
        const copy = document.createElement('span');
        const strong = document.createElement('strong');
        strong.textContent = item.label;
        const small = document.createElement('small');
        small.textContent = item.requiresAnatomy && guide && !done
          ? item.detail + ' (' + seenCount + '/' + guide.points.length + ' 확인)'
          : item.detail;
        copy.append(strong, small);
        const state = document.createElement('span');
        state.className = 'check-state';
        state.textContent = done ? '확인함' : item.requiresAnatomy ? '모형 열기' : '확인하기';
        button.append(copy, state);
        button.addEventListener('click', () => {
          if (item.requiresAnatomy) {
            openPractice();
            el('anatomy-guide').scrollIntoView({ behavior: 'smooth', block: 'nearest' });
            return;
          }
          if (!attempt.activityChecked.has(item.id)) {
            attempt.activityChecked.add(item.id);
            record('활동 점검: ' + item.label);
            if (item.id === 'nut-pos') updateRoleplayCharacter(attempt.handled ? 'relieved' : 'attentive', 'progress', null, true);
          }
          attempt.activityDone = attempt.activityChecked.size === total;
          attempt.activityFeedback = item.detail;
          attempt.activityTone = attempt.activityDone ? 'ok' : '';
          renderCaseActivity('[data-check-item="' + item.id + '"]');
        });
        list.append(button);
      });
      const actions = document.createElement('div');
      actions.className = 'activity-actions';
      if (activity.openModelLabel) {
        const openModel = document.createElement('button');
        openModel.type = 'button';
        openModel.className = 'btn';
        openModel.dataset.openModel = 'true';
        openModel.textContent = activity.openModelLabel;
        openModel.addEventListener('click', () => openPractice());
        actions.append(openModel);
      }
      body.replaceChildren(list, actions);
    } else if (activity.kind === 'pain-nrs') {
      const checksDone = activity.checks.filter(item => attempt.activityChecked.has(item.id)).length;
      const scoreMatched = attempt.painScore === activity.expectedScore;
      const totalSteps = activity.checks.length + 1;
      const currentDone = checksDone + (scoreMatched ? 1 : 0);
      attempt.activityDone = currentDone === totalSteps;
      badge.textContent = attempt.activityDone ? '사정·기록 완료' : currentDone + '/' + totalSteps + ' 확인';
      badge.dataset.done = String(attempt.activityDone);

      const list = document.createElement('div');
      list.className = 'check-list';
      activity.checks.forEach(item => {
        const done = attempt.activityChecked.has(item.id);
        const button = document.createElement('button');
        button.type = 'button';
        button.className = 'check-item';
        button.dataset.checkItem = item.id;
        button.dataset.done = String(done);
        const copy = document.createElement('span');
        const strong = document.createElement('strong');
        strong.textContent = item.label;
        const small = document.createElement('small');
        small.textContent = done ? item.detail : '클릭해 환자에게 확인하세요.';
        copy.append(strong, small);
        const state = document.createElement('span');
        state.className = 'check-state';
        state.textContent = done ? '확인함' : '질문하기';
        button.append(copy, state);
        button.addEventListener('click', () => {
          if (!attempt.activityChecked.has(item.id)) {
            attempt.activityChecked.add(item.id);
            record('통증·안위 사정: ' + item.label);
          }
          attempt.activityFeedback = item.detail;
          attempt.activityTone = '';
          renderCaseActivity('[data-check-item="' + item.id + '"]');
        });
        list.append(button);
      });

      const nrsBox = document.createElement('div');
      nrsBox.className = 'nrs-box';
      const nrsTitle = document.createElement('p');
      nrsTitle.className = 'nrs-title';
      nrsTitle.textContent = '숫자 통증 척도 (NRS) 기록 · 환자가 말한 강도를 선택하세요 (0 없음 ~ 10 매우 심함)';
      const nrsScale = document.createElement('div');
      nrsScale.className = 'nrs-scale';
      nrsScale.setAttribute('role', 'group');
      nrsScale.setAttribute('aria-label', '숫자 통증 척도 0에서 10 선택');
      for (let score = 0; score <= 10; score += 1) {
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'nrs-btn';
        btn.dataset.nrsScore = String(score);
        btn.setAttribute('aria-pressed', String(attempt.painScore === score));
        btn.textContent = String(score);
        btn.addEventListener('click', () => {
          attempt.painScore = score;
          if (score === activity.expectedScore) {
            if (!attempt.activityChecked.has('nrs-recorded')) {
              attempt.activityChecked.add('nrs-recorded');
              record('통증 사정 기록: NRS ' + score + '/10 (중등도 통증)');
            }
            attempt.activityFeedback = 'NRS ' + score + '/10(중등도 통증)을 기록했습니다. 위 사정 항목과 함께 안위 중재 대응을 선택하세요.';
            attempt.activityTone = 'ok';
          } else {
            attempt.activityFeedback = '선택한 점수(' + score + '점)가 환자의 호소와 다릅니다. 통증 강도 질문을 확인한 뒤 일치하는 NRS 점수를 선택하세요.';
            attempt.activityTone = 'warn';
          }
          renderCaseActivity('[data-nrs-score="' + score + '"]');
        });
        nrsScale.append(btn);
      }
      nrsBox.append(nrsTitle, nrsScale);
      body.replaceChildren(list, nrsBox);
    }

    feedback.textContent = attempt.activityFeedback;
    if (attempt.activityTone) feedback.dataset.tone = attempt.activityTone;
    else delete feedback.dataset.tone;
    if (restoreSelector) body.querySelector(restoreSelector)?.focus({ preventScroll: true });
    renderSessionProgress();
  }

  function stopHomeCamera(message = '카메라 꺼짐. 필요할 때 다시 켜서 손 인식을 확인할 수 있습니다.') {
    homeCamTicket += 1;
    clearTimeout(homeCamTimer);
    cancelAnimationFrame(homeCamFrame);
    homeCamStream?.getTracks().forEach(track => track.stop());
    homeCamStream = null;
    const hv = el('home-cam-video');
    if (hv) {
      hv.pause();
      hv.srcObject = null;
    }
    homeCamTracker?.close();
    homeCamTracker = null;
    homeCamLastTime = -1;
    homeCamLastDetect = -Infinity;
    const hc = el('home-cam-canvas');
    if (hc) hc.getContext('2d')?.clearRect(0, 0, hc.width, hc.height);
    if (el('home-cam-stage')) el('home-cam-stage').hidden = true;
    if (el('home-cam-on')) el('home-cam-on').disabled = false;
    if (el('home-cam-off')) el('home-cam-off').disabled = true;
    if (el('home-cam-status')) {
      el('home-cam-status').textContent = message;
      delete el('home-cam-status').dataset.state;
    }
  }

  function homeCameraLoop(now, ticket) {
    if (ticket !== homeCamTicket || !homeCamTracker) return;
    const hv = el('home-cam-video');
    const hc = el('home-cam-canvas');
    const ctx = hc?.getContext('2d');
    if (hv && hv.readyState >= 2 && hv.currentTime !== homeCamLastTime && now - homeCamLastDetect >= 70) {
      homeCamLastDetect = now;
      homeCamLastTime = hv.currentTime;
      try {
        const hands = homeCamTracker.detectForVideo(hv, now).landmarks || [];
        if (ctx && hc) {
          ctx.clearRect(0, 0, hc.width, hc.height);
          hands.forEach(hand => {
            hand.forEach((pt, idx) => {
              const x = (1 - pt.x) * hc.width;
              const y = pt.y * hc.height;
              const highlight = idx === 8 || idx === 12;
              ctx.beginPath();
              ctx.arc(x, y, highlight ? 6 : 3, 0, Math.PI * 2);
              ctx.fillStyle = highlight ? '#1d4ed8' : 'rgba(15, 35, 66, 0.55)';
              ctx.fill();
              if (highlight) {
                ctx.lineWidth = 2;
                ctx.strokeStyle = '#ffffff';
                ctx.stroke();
              }
            });
          });
        }
        const status = el('home-cam-status');
        if (hands.length >= 2) {
          status.dataset.state = 'ok';
          status.textContent = '손 인식 확인됨 ✓ · 양손이 정상 감지되었습니다. 손위생과 요골맥박 연습을 바로 진행할 수 있습니다.';
        } else if (hands.length === 1) {
          status.dataset.state = 'ok';
          status.textContent = '손 인식 확인됨 ✓ · 검지·중지(파란 점)가 정상 감지되었습니다. 확인을 마쳤다면 카메라를 끄고 실습을 시작하세요.';
        } else {
          delete status.dataset.state;
          status.textContent = '카메라 켜짐 · 한 손 또는 양손을 카메라에 보여 주세요.';
        }
      } catch {
        stopHomeCamera('손 인식을 계속할 수 없습니다. 카메라 없이 화면 조작으로 실습을 진행할 수 있습니다.');
        return;
      }
    }
    if (ticket === homeCamTicket) homeCamFrame = requestAnimationFrame(t => homeCameraLoop(t, ticket));
  }

  async function startHomeCamera() {
    if (!window.isSecureContext || !navigator.mediaDevices?.getUserMedia) {
      el('home-cam-status').textContent = '이 환경에서는 카메라 권한을 지원하지 않습니다. HTTPS 또는 localhost에서 열거나 화면 조작으로 진행하세요.';
      return;
    }
    const ticket = ++homeCamTicket;
    el('home-cam-on').disabled = true;
    el('home-cam-off').disabled = false;
    el('home-cam-status').textContent = '카메라 권한 요청을 확인해 주세요.';
    delete el('home-cam-status').dataset.state;
    try {
      const media = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: 'user', width: { ideal: 640 }, height: { ideal: 480 } },
        audio: false
      });
      if (ticket !== homeCamTicket) {
        media.getTracks().forEach(track => track.stop());
        return;
      }
      homeCamStream = media;
      for (const track of media.getVideoTracks()) {
        track.addEventListener('ended', () => {
          if (ticket === homeCamTicket) stopHomeCamera('카메라 연결이 종료됐습니다.');
        }, { once: true });
      }
      const hv = el('home-cam-video');
      hv.srcObject = homeCamStream;
      el('home-cam-stage').hidden = false;
      el('home-cam-status').textContent = '손 인식 모델을 불러오는 중입니다...';
      homeCamTimer = setTimeout(() => {
        if (ticket === homeCamTicket) stopHomeCamera('손 인식 모델을 불러오지 못했습니다. 화면 조작으로 실습할 수 있습니다.');
      }, 25000);
      await hv.play();
      if (ticket !== homeCamTicket) return;
      const { HandLandmarker, FilesetResolver } = await import(visionBase);
      if (ticket !== homeCamTicket) return;
      const assets = await FilesetResolver.forVisionTasks(visionBase + '/wasm');
      if (ticket !== homeCamTicket) return;
      const next = await HandLandmarker.createFromOptions(assets, {
        baseOptions: { modelAssetPath: modelPath, delegate: 'CPU' },
        runningMode: 'VIDEO', numHands: 2
      });
      if (ticket !== homeCamTicket) {
        next.close();
        return;
      }
      homeCamTracker = next;
      clearTimeout(homeCamTimer);
      el('home-cam-status').textContent = '카메라 켜짐 · 한 손 또는 양손을 카메라에 보여 주세요.';
      homeCamFrame = requestAnimationFrame(t => homeCameraLoop(t, ticket));
    } catch (error) {
      if (ticket !== homeCamTicket) return;
      const reason = homeCamStream ? '손 인식 모델을 시작하지 못했습니다. 인터넷 연결을 확인해 주세요.'
        : error?.name === 'NotAllowedError' ? '카메라 권한이 거부됐습니다. 화면 조작만으로 모든 실습을 진행할 수 있습니다.'
        : error?.name === 'NotFoundError' ? '연결된 카메라가 없습니다. 화면 조작만으로 모든 실습을 진행할 수 있습니다.'
        : '카메라를 열 수 없습니다. 다른 앱에서 사용 중인지 확인해 주세요.';
      stopHomeCamera(reason);
    }
  }

  function showPracticeSurface(surface) {
    practiceSurface = surface;
    const anatomy = surface === 'anatomy';
    el('practice').dataset.surface = surface;
    const pulse = practiceMode === 'equipment' && scenarioKey === 'vital';
    const isVital = scenarioKey === 'vital';
    el('practice-surfaces').hidden = !pulse;
    el('practice-camera-bar').hidden = !isVital;
    el('practice-stage').hidden = !isVital;
    el('camera-status').hidden = !isVital;
    el('practice-anatomy').setAttribute('aria-pressed', String(anatomy));
    el('practice-equipment').setAttribute('aria-pressed', String(!anatomy));
    if (pulse) el('anatomy-guide').hidden = !anatomy;
    targets.forEach(target => { target.hidden = !isVital || anatomy || practiceMode === 'hygiene'; });
    el('practice-progress').hidden = !isVital || anatomy;
    if (cameraOff.disabled && pulse) cameraOn.disabled = !anatomy && attempt.practice;
    if (!anatomy && pulse && attempt.practice && !cameraOff.disabled) {
      stopCamera('준비대 물품 확인을 마쳐 카메라를 껐습니다.');
    }
    dot.hidden = true;
    resetPointerHold();
    syncPulseSurface();
    if (pulse) {
      el('practice-instructions').textContent = anatomy
        ? '손가락 두 개로 가상 팔의 요골맥박 위치를 연습해 보세요.'
        : '준비 물품을 순서대로 누르거나 검지로 선택하세요.';
      el('practice-limit').textContent = anatomy
        ? '영상은 브라우저에서만 처리됩니다. 웹캠은 화면상 손가락 위치와 모양을 확인합니다. 실제 맥박과 촉진 압력은 실습 모형에서 확인하세요.'
        : '영상은 브라우저에서만 처리됩니다. 화면에서 표식을 고르고, 실제 술기는 학교 모형으로 연습하세요.';
    }
  }

  function openPractice(mode = 'equipment') {
    if (!cameraOff.disabled) stopCamera();
    practiceMode = mode;
    pulseComplete = false;
    renderAnatomy(mode);
    const hygiene = mode === 'hygiene';
    const isVital = scenarioKey === 'vital';
    el('practice').hidden = false;
    targets.forEach(target => { target.hidden = !isVital || hygiene; });
    el('hygiene-guide').hidden = !hygiene;
    el('practice-title').textContent = hygiene ? '입구 · 손위생 손동작 연습'
      : isVital ? '준비대 · 손동작 연습' : '해부학 개념 모형 확인';
    el('practice-instructions').textContent = hygiene
      ? '손소독제를 손에 덜어 사용하는 상황을 가정합니다. 카메라 없이도 안내를 보고 연습할 수 있어요.'
      : isVital ? '검지 끝으로 표식을 가리켜 잠시 유지하거나, 클릭·터치·키보드로 고르세요.'
      : '모형 위의 표식을 눌러 투약·처치 전 확인할 부위를 점검하세요.';
    el('practice-limit').textContent = hygiene
      ? '영상은 브라우저에서만 처리됩니다. 카메라는 움직임을 감지하며, 동작 종류·정확도·소독 여부는 판정하지 않습니다.'
      : isVital ? '영상은 브라우저에서만 처리됩니다. 화면에서 표식을 고르고, 실제 술기는 학교 모형으로 연습하세요.'
      : '모형은 위치 확인용 개념도입니다. 실제 삽입 각도·압력·무균 술기는 308호 Skills Lab 모형에서 지도자와 연습하세요.';
    showPracticeSurface(!hygiene && (isVital || Boolean(anatomyGuides[scenarioKey])) ? 'anatomy' : 'equipment');
    stopCamera();
    if (hygiene) {
      renderHygieneStep();
      el('practice-progress').textContent = attempt.hygiene ? '손위생 확인 완료 · 6동작' : '';
    } else if (isVital) {
      if (!attempt.openedPrep) record('준비대 열기');
      attempt.openedPrep = true;
      drawTargets();
    } else {
      if (!attempt.openedPrep) record('해부 모형 확인 열기');
      attempt.openedPrep = true;
    }
    el('practice-title').focus();
  }

  function closePractice(moveFocus = true) {
    if (!cameraOff.disabled) stopCamera();
    el('practice').hidden = true;
    if (!moveFocus) return;
    const trigger = practiceMode === 'hygiene' ? '[data-vital-point="entry-hygiene"]'
      : hasVitalViews(attempt) ? '[data-vital-point="hand-practice"]' : '[data-act="practice"]';
    document.querySelector(trigger)?.focus();
  }

  function loadHistory() {
    try {
      const raw = window.localStorage.getItem(historyStorageKey);
      const parsed = raw ? JSON.parse(raw) : null;
      if (Array.isArray(parsed)) {
        history.splice(0, history.length, ...parsed.filter(item => item && cases[item.scenarioKey] && rooms[item.room]).slice(0, 5));
      }
    } catch {
      // Ignore storage restrictions.
    }
  }

  function saveHistory() {
    try {
      const compact = history.slice(0, 5).map(item => ({
        room: item.room,
        scenarioKey: item.scenarioKey,
        elapsed: item.elapsed ?? '00:00',
        modeUsed: item.modeUsed ?? 'practice',
        chart: Boolean(item.chart),
        confirmed: Boolean(item.confirmed),
        handled: Boolean(item.handled),
        practice: Boolean(item.practice),
        hygiene: Boolean(item.hygiene),
        monitor: Boolean(item.monitor),
        measurementSaved: Boolean(item.measurementSaved),
        activityDone: Boolean(item.activityDone),
        reflectionPlus: String(item.reflectionPlus ?? ''),
        reflectionDelta: String(item.reflectionDelta ?? ''),
        log: Array.isArray(item.log) ? item.log.slice(0, 40) : []
      }));
      window.localStorage.setItem(historyStorageKey, JSON.stringify(compact));
    } catch {
      // Ignore storage restrictions.
    }
  }

  function end() {
    record('실습을 종료함');
    const result = { ...attempt, elapsed: clock(performance.now() - attempt.started), log: [...attempt.log] };
    completedCases.add(result.scenarioKey);
    bridgeState.completedCases = [...completedCases];
    saveBridgeState();
    history.unshift(result);
    if (history.length > 5) history.length = 5;
    saveHistory();
    review(result);
  }

  function computeReviewChecks(result) {
    const selected = cases[result.scenarioKey];
    const checks = [
      ['차트에서 환자와 상황 확인', result.chart, '실습 전 차트에서 대상자 정보와 요청을 먼저 확인하세요.'],
      [selected.staff ? '대상자와 상황 대조' : '대상자 확인', result.confirmed, '이름과 식별 번호를 대상자·손목띠와 대조하면 오류를 예방할 수 있습니다.'],
      ['상황에 맞는 대응 확인', result.handled, selected.feedback]
    ];
    if (hasVitalViews(result)) {
      checks.unshift(['손위생 확인', result.hygiene, '입구에서 손위생 6동작을 마친 뒤 환자 접촉으로 이어가세요.']);
      checks.splice(3, 0, ['준비대 표식 선택', result.practice, '준비대에서 필요한 물품과 모형을 순서대로 점검하세요.']);
      checks.push(
        ['이전 모니터 기록 확인', result.monitor, '새 수치와 비교할 수 있도록 이전 활력징후 기록을 먼저 확인하세요.'],
        ['새 가상 활력징후 기록', result.measurementSaved, '모든 사전 확인 후 모니터에서 가상 측정값을 기록하세요.']
      );
    } else {
      checks.unshift(['손소독제 손위생 확인', result.hygiene, '대상자 접촉·투약·처치 전 손소독제로 손위생을 먼저 수행하세요.']);
      if (selected.activity) {
        checks.splice(3, 0, [selected.activity.goal, result.activityDone, selected.activity.intro]);
      }
    }
    return checks;
  }

  function buildDebriefMarkdown(result) {
    return studyHelpers.buildDebriefMarkdown(result, { rooms, cases, checks: computeReviewChecks(result) });
  }

  function buildWeakNotesMarkdown(weakTopics) {
    return studyHelpers.buildWeakNotesMarkdown(weakTopics, id => getBridgeRatingLabel(bridgeState.ratings[id]));
  }

  function downloadMarkdownFile(filename, text) {
    studyHelpers.downloadMarkdownFile(filename, text);
  }

  function review(result) {
    activeReview = result;
    const selected = cases[result.scenarioKey];
    room = result.room;
    scenarioKey = result.scenarioKey;
    renderLog(el('review-log'), result.log);
    el('review-case').textContent = rooms[room].name + ' · ' + selected.title;
    const checks = computeReviewChecks(result);
    const doneCount = checks.filter(([, done]) => done).length;
    const modeLabel = result.modeUsed === 'selfcheck' ? '자가점검 모드' : '연습 모드';
    el('review-summary').textContent = '실습 목표 ' + doneCount + ' / ' + checks.length + ' 확인 · ' + modeLabel + ' · 소요 시간 ' + (result.elapsed ?? '00:00');
    el('review-checks').replaceChildren(...checks.map(([name, done, tip]) => {
      const li = document.createElement('li');
      const copy = document.createElement('div');
      copy.className = 'review-item-copy';
      copy.textContent = name;
      if (!done && tip) {
        const small = document.createElement('small');
        small.textContent = tip;
        copy.append(small);
      }
      const status = document.createElement('span');
      status.className = 'review-status' + (done ? ' is-done' : '');
      status.textContent = done ? '확인함' : '다음 연습';
      li.append(copy, status);
      return li;
    }));
    const handsOn = selected.handsOn;
    const handsOnCard = el('review-handson');
    if (handsOn?.tips?.length) {
      handsOnCard.hidden = false;
      el('handson-place').textContent = '샤인이 체크 · ' + handsOn.place;
      el('handson-list').replaceChildren(...handsOn.tips.map(tip => {
        const li = document.createElement('li');
        li.textContent = tip;
        return li;
      }));
    } else {
      handsOnCard.hidden = true;
    }
    const knowledgeCard = el('review-knowledge');
    if (selected.knowledge?.length) {
      knowledgeCard.hidden = false;
      el('review-knowledge-list').replaceChildren(...buildKnowledgeCards(selected.knowledge));
    } else {
      knowledgeCard.hidden = true;
    }
    const reviewBridgeRow = el('review-bridge-row');
    if (reviewBridgeRow) {
      const mapped = bridgeCaseMap[result.scenarioKey];
      reviewBridgeRow.hidden = !(mapped && findBridgeTopicEntry(mapped.topicId));
    }
    el('reflection-prompt').textContent = selected.feedback;
    el('reflection-plus').value = result.reflectionPlus ?? '';
    el('reflection-delta').value = result.reflectionDelta ?? '';
    const saveNote = el('reflection-save-status');
    if (saveNote) {
      saveNote.textContent = (result.reflectionPlus || result.reflectionDelta)
        ? '저장된 성찰 메모를 불러왔습니다. 수정하면 자동 저장됩니다.'
        : '입력한 성찰은 디브리핑 기록철에 자동 저장됩니다.';
    }
    el('copy-debrief').textContent = '이 실습 요약 복사';
    show('review', '서울대 간호대학 / 디브리핑');
  }

  function renderDebriefBinder() {
    const weakEntries = [];
    for (const unit of bridgeData.units) {
      for (const topic of unit.topics) {
        const rate = bridgeState.ratings[topic.id];
        if (rate === 'fuzzy' || rate === 'review') weakEntries.push({ unit, topic, rate });
      }
    }
    const showPractice = binderTab !== 'notes';
    el('binder-tab-practice')?.setAttribute('aria-selected', String(showPractice));
    el('binder-tab-notes')?.setAttribute('aria-selected', String(!showPractice));
    if (el('binder-practice-count')) el('binder-practice-count').textContent = String(history.length);
    if (el('binder-notes-count')) el('binder-notes-count').textContent = String(weakEntries.length);
    if (el('binder-pane-practice')) el('binder-pane-practice').hidden = !showPractice;
    if (el('binder-pane-notes')) el('binder-pane-notes').hidden = showPractice;

    const clearBtn = el('history-clear');
    if (clearBtn) {
      clearBtn.hidden = !showPractice || history.length === 0;
      if (typeof clearHistoryConfirm === 'function') clearHistoryConfirm();
    }

    // Export actions tailored to what is visibly shown in the active tab
    const exportWrap = el('binder-export-actions');
    if (exportWrap) {
      const actionBtns = [];
      if (showPractice && history.length > 0) {
        const copyAll = document.createElement('button');
        copyAll.type = 'button';
        copyAll.className = 'btn';
        copyAll.id = 'binder-copy-practice';
        copyAll.textContent = '실습 기록 복사 (' + history.length + ')';
        copyAll.addEventListener('click', async () => {
          const md = history.map(r => buildDebriefMarkdown(r)).join('\n\n---\n\n');
          try {
            await navigator.clipboard.writeText(md);
            copyAll.textContent = '복사됨 ✓';
          } catch {
            copyAll.textContent = '복사 불가';
          }
        });
        const dlBtn = document.createElement('button');
        dlBtn.type = 'button';
        dlBtn.className = 'btn';
        dlBtn.id = 'binder-download-practice';
        dlBtn.textContent = '.md 저장';
        dlBtn.addEventListener('click', () => {
          const md = history.map(r => buildDebriefMarkdown(r)).join('\n\n---\n\n');
          downloadMarkdownFile('shine-practice-debrief.md', md);
        });
        actionBtns.push(copyAll, dlBtn);
      } else if (!showPractice && weakEntries.length > 0) {
        const copyWeak = document.createElement('button');
        copyWeak.type = 'button';
        copyWeak.className = 'btn';
        copyWeak.id = 'binder-copy-notes';
        copyWeak.textContent = '오답노트 복사 (' + weakEntries.length + ')';
        copyWeak.addEventListener('click', async () => {
          const md = buildWeakNotesMarkdown(weakEntries.map(e => e.topic));
          try {
            await navigator.clipboard.writeText(md);
            copyWeak.textContent = '복사됨 ✓';
          } catch {
            copyWeak.textContent = '복사 불가';
          }
        });
        const dlBtn = document.createElement('button');
        dlBtn.type = 'button';
        dlBtn.className = 'btn';
        dlBtn.id = 'binder-download-notes';
        dlBtn.textContent = '.md 저장';
        dlBtn.addEventListener('click', () => {
          const md = buildWeakNotesMarkdown(weakEntries.map(e => e.topic));
          downloadMarkdownFile('shine-weak-notes.md', md);
        });
        actionBtns.push(copyWeak, dlBtn);
      }
      exportWrap.replaceChildren(...actionBtns);
    }

    // Tab 1: Practice records with inline goal score + Plus/Delta preview
    el('history-empty-wrap').hidden = history.length > 0;
    el('history-list').replaceChildren(...history.map(result => {
      const checks = computeReviewChecks(result);
      const doneCount = checks.filter(([, done]) => done).length;
      const modeLabel = result.modeUsed === 'selfcheck' ? '자가점검' : '연습';
      const plus = String(result.reflectionPlus ?? '').trim();
      const delta = String(result.reflectionDelta ?? '').trim();

      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'list-button binder-record-card';
      const copy = document.createElement('div');
      copy.className = 'binder-record-copy';

      const top = document.createElement('div');
      top.className = 'binder-record-top';
      const titleEl = document.createElement('strong');
      titleEl.textContent = cases[result.scenarioKey].title;
      const scorePill = document.createElement('span');
      scorePill.className = 'binder-score-pill';
      scorePill.dataset.full = String(doneCount === checks.length);
      scorePill.textContent = doneCount + '/' + checks.length + ' 확인';
      top.append(titleEl, scorePill);

      const meta = document.createElement('small');
      meta.textContent = rooms[result.room].name + ' · ' + modeLabel + ' · ' + result.log.length + '개 행동 · ' + (result.elapsed ?? '00:00');
      copy.append(top, meta);

      if (plus || delta) {
        const preview = document.createElement('div');
        preview.className = 'binder-reflection-preview';
        if (plus) {
          const p = document.createElement('span');
          p.innerHTML = '<b>Plus</b> ';
          p.append(document.createTextNode(plus));
          preview.append(p);
        }
        if (delta) {
          const d = document.createElement('span');
          d.innerHTML = '<b>Delta</b> ';
          d.append(document.createTextNode(delta));
          preview.append(d);
        }
        copy.append(preview);
      }

      const arrow = document.createElement('span');
      arrow.className = 'arrow';
      arrow.setAttribute('aria-hidden', 'true');
      arrow.textContent = '→';
      btn.append(copy, arrow);
      btn.addEventListener('click', () => review(result));
      return btn;
    }));

    // Tab 2: Marked weak study diseases (fuzzy / review)
    const weakEmpty = el('weak-notes-empty');
    const weakList = el('weak-notes-list');
    if (weakEmpty) weakEmpty.hidden = weakEntries.length > 0;
    if (weakList) {
      weakList.replaceChildren(...weakEntries.map(({ unit, topic, rate }) => {
        const card = document.createElement('article');
        card.className = 'weak-note-card';
        card.dataset.weakTopic = topic.id;

        const head = document.createElement('div');
        head.className = 'weak-note-head';
        const badge = document.createElement('span');
        badge.className = 'bridge-state-pill';
        badge.dataset.state = rate;
        badge.textContent = getBridgeRatingLabel(rate);
        const unitTag = document.createElement('span');
        unitTag.className = 'weak-note-unit';
        unitTag.textContent = unit.shortTitle;
        head.append(badge, unitTag);

        const title = document.createElement('h3');
        title.textContent = topic.title;
        const takeaway = document.createElement('p');
        takeaway.className = 'weak-note-takeaway';
        takeaway.textContent = topic.takeaway;
        const tip = document.createElement('p');
        tip.className = 'weak-note-tip';
        const tipStrong = document.createElement('strong');
        tipStrong.textContent = '단골 실수 · ';
        tip.append(tipStrong, document.createTextNode(topic.mistakeTip));

        const actions = document.createElement('div');
        actions.className = 'weak-note-actions';
        const openBtn = document.createElement('button');
        openBtn.type = 'button';
        openBtn.className = 'btn';
        openBtn.textContent = '5단 정리 노트 열기 →';
        openBtn.addEventListener('click', () => {
          openBridge({ view: 'study', unitId: unit.id, topicId: topic.id, step: 'note' });
        });
        const doneBtn = document.createElement('button');
        doneBtn.type = 'button';
        doneBtn.className = 'btn text';
        doneBtn.textContent = '이해함으로 완료 ✓';
        doneBtn.addEventListener('click', () => {
          bridgeState.ratings[topic.id] = 'known';
          saveBridgeState();
          updateHomeBridgeProgress();
          renderDebriefBinder();
        });
        actions.append(openBtn, doneBtn);

        card.append(head, title, takeaway, tip, actions);
        return card;
      }));
    }
  }

  function showHistory(debriefRoom = false) {
    const title = el('screen-history').querySelector('h1');
    title.textContent = '디브리핑';
    renderDebriefBinder();
    show('history', '서울대 간호대학 / 디브리핑', true, '#history');
  }

  function talkToPatient() {
    if (!attempt.talked) record(cases[scenarioKey].staff ? '동료에게 상황을 물음' : '환자의 말을 들음');
    attempt.talked = true;
    if (el('check-id').disabled && el('show-decisions').disabled) el('finish').focus();
    else (el('check-id').disabled ? el('show-decisions') : el('check-id')).focus();
  }

  renderRoomViewTabs(adultVitalViews);

  const goHome = () => openBridge({ view: 'roadmap' });
  const goLab = () => show('home', '본관 3층 / 3층 실습실', true, '#lab');
  for (const key of ['adult', 'child', 'family', 'prep', 'surgery', 'icu']) {
    const item = rooms[key];
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'room-tile';
    const small = document.createElement('small');
    small.textContent = item.hint;
    button.append(item.name, small);
    button.addEventListener('click', () => showRoom(key));
    el('room-grid').append(button);
  }
  for (const value of [2, 3, 4]) {
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'btn';
    button.textContent = value + '학년';
    button.addEventListener('click', () => showGrade(value));
    el('grade-switch').append(button);
  }
  showGrade(2);
  renderFacilityNote(el('shine-facility-note'), facilityNotes.shine);
  if (window.ShineTour3D && el('tour-stage')) {
    tour3d = window.ShineTour3D.create({
      stage: el('tour-stage'),
      statusEl: el('tour-status'),
      cardBadgeEl: el('tour-card-badge'),
      cardTitleEl: el('tour-card-title'),
      cardDescEl: el('tour-card-desc'),
      cardActionsEl: el('tour-card-actions'),
      pillsEl: el('tour-pills'),
      viewOverviewBtn: el('tour-view-overview'),
      viewWalkBtn: el('tour-view-walk'),
      rooms,
      cases,
      onOpenCase: (caseKey, roomKey) => openBrief(caseKey, roomKey)
    });
  }

  function setTourOpen(open, manual = true) {
    if (manual) tourTouchedByUser = true;
    el('tour-section').hidden = !open;
    el('toggle-tour-3d').setAttribute('aria-expanded', String(open));
    el('toggle-tour-3d').textContent = open ? '3D 접기' : '301호 3D 보기';
    if (open) {
      el('shine-rooms-panel').hidden = true;
    }
    tour3d?.setActive(open && !el('screen-home').hidden);
  }
  if (window.innerWidth <= 760) setTourOpen(false, false);

  function loadBridgeState() {
    try {
      const raw = window.localStorage.getItem(bridgeStorageKey);
      const parsed = raw ? JSON.parse(raw) : null;
      if (parsed && typeof parsed === 'object') {
        const ratings = parsed.ratings && typeof parsed.ratings === 'object' ? { ...parsed.ratings } : {};
        const validStage = getRoadmapStages().some(s => s.id === parsed.myStage) ? parsed.myStage : 'y2';
        const lastView = parsed.lastView === 'study' ? 'study' : 'roadmap';
        const lastUnitId = bridgeData.units.some(u => u.id === parsed.lastUnitId) ? parsed.lastUnitId : null;
        const lastTopicId = getAllBridgeTopics().some(t => t.id === parsed.lastTopicId) ? parsed.lastTopicId : null;
        const savedCompleted = Array.isArray(parsed.completedCases) ? parsed.completedCases.filter(k => Boolean(cases[k])) : [];
        savedCompleted.forEach(k => completedCases.add(k));
        bridgeState = { ratings, myStage: validStage, lastView, lastUnitId, lastTopicId, completedCases: savedCompleted };
        if (lastUnitId) bridgeUnitId = lastUnitId;
        if (lastTopicId) bridgeTopicId = lastTopicId;
        bridgeViewMode = lastView;
        return;
      }
    } catch {
      // Ignore storage restrictions in private browsing.
    }
    bridgeState = { ratings: {}, myStage: 'y2', lastView: 'roadmap', lastUnitId: null, lastTopicId: null, completedCases: [] };
  }

  function pulseGuideAvatar(imgId) {
    const img = el(imgId);
    if (!img) return;
    img.classList.remove('is-hop');
    void img.offsetWidth;
    img.classList.add('is-hop');
  }

  function runGuideAction(action) {
    if (!action) return;
    if (action.type === 'case') {
      openBrief(action.key, action.room);
      return;
    }
    if (action.type === 'curriculum') {
      grade = action.grade ?? 2;
      show('home', '본관 3층 / 3층 실습실', true, '#lab');
      el('lab-curriculum-section')?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
      return;
    }
    if (action.type === 'unit') {
      openBridge({ view: 'study', unitId: action.unitId, step: 'note' });
    }
  }

  function setMyStage(stageId, animate = true) {
    if (!getRoadmapStages().some(s => s.id === stageId)) return;
    bridgeState.myStage = stageId;
    selectedRoadmapCourseId = null;
    saveBridgeState();
    renderHomeGuide();
    renderRoadmap();
    if (animate) {
      pulseGuideAvatar('home-block-avatar');
      pulseGuideAvatar('roadmap-block-avatar');
    }
  }

  function renderHomeGuide() {
    const stages = getRoadmapStages();
    const picker = el('home-stage-picker');
    const stage = findRoadmapStage(bridgeState.myStage);
    if (!picker || !stage) return;
    picker.replaceChildren(...stages.map(item => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'stage-pill';
      btn.dataset.homeStage = item.id;
      btn.setAttribute('aria-pressed', String(item.id === stage.id));
      btn.textContent = item.term ?? item.label;
      btn.addEventListener('click', () => setMyStage(item.id));
      return btn;
    }));
    const titleEl = el('home-guide-title');
    const speechEl = el('home-guide-speech');
    if (titleEl) titleEl.textContent = stage.label + ' · ' + stage.sub;
    if (speechEl) speechEl.textContent = stage.homeGreeting;
    const isUpper = stage.year >= 3;
    const featuredBtn = el('featured');
    const bridgeBtn = el('open-bridge-home');
    if (featuredBtn && bridgeBtn) {
      featuredBtn.classList.toggle('primary', !isUpper);
      bridgeBtn.classList.toggle('primary', isUpper);
    }
    el('campus-node-library')?.classList.toggle('is-focus', stage.year === 1 || stage.year === 2);
    el('campus-node-nursing')?.classList.toggle('is-focus', stage.year === 2);
    el('campus-node-hospital')?.classList.toggle('is-focus', isUpper);
  }

  function renderRoadmap() {
    const stages = getRoadmapStages();
    const years = getRoadmapYears();
    const grid = el('roadmap-grid');
    const picker = el('roadmap-stage-picker');
    if (!grid || !stages.length || !years.length) return;
    const currentStage = findRoadmapStage(bridgeState.myStage);
    if (picker) {
      picker.replaceChildren(...stages.map(item => {
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'stage-pill';
        btn.dataset.roadmapStage = item.id;
        btn.setAttribute('aria-pressed', String(item.id === currentStage.id));
        btn.textContent = item.label;
        btn.addEventListener('click', () => setMyStage(item.id));
        return btn;
      }));
    }

    const picked = selectedRoadmapCourseId ? findRoadmapCourse(selectedRoadmapCourseId) : null;
    const prereqIds = new Set(picked?.course.prereqs ?? []);
    const nextIds = new Set(picked?.course.leadsTo ?? []);

    if (picked) {
      for (const yearBlock of years) {
        for (const sem of yearBlock.semesters) {
          for (const c of sem.courses) {
            if (c.prereqs?.includes(picked.course.id)) nextIds.add(c.id);
            if (c.leadsTo?.includes(picked.course.id)) prereqIds.add(c.id);
          }
        }
      }
    }

    const badgeEl = el('roadmap-guide-badge');
    const speechEl = el('roadmap-guide-speech');
    const linksEl = el('roadmap-guide-links');
    const actionsEl = el('roadmap-guide-actions');
    if (picked) {
      badgeEl.textContent = '샤인이 안내 · ' + picked.sem.label + ' · ' + picked.course.name;
      speechEl.textContent = picked.course.guide;
      const buildLinkRow = (kind, label, ids) => {
        const items = [...ids].map(id => findRoadmapCourse(id)).filter(Boolean);
        if (!items.length) return null;
        const row = document.createElement('div');
        row.className = 'guide-link-row';
        const tag = document.createElement('span');
        tag.className = 'guide-link-label is-' + kind;
        tag.textContent = label;
        const chips = document.createElement('div');
        chips.className = 'guide-link-chips';
        for (const item of items) {
          const chip = document.createElement('button');
          chip.type = 'button';
          chip.className = 'guide-link-chip is-' + kind;
          const semTag = document.createElement('span');
          semTag.className = 'guide-link-sem';
          semTag.textContent = item.sem.label;
          const nameText = document.createElement('span');
          nameText.textContent = item.course.name;
          chip.append(semTag, nameText);
          chip.title = `${item.sem.label} ${item.course.name} 보기`;
          chip.addEventListener('click', () => {
            selectedRoadmapCourseId = item.course.id;
            if (item.course.unitId) {
              bridgeUnitId = item.course.unitId;
              bridgeTrack = 'all';
              bridgeTopicId = getActiveBridgeUnit()?.topics[0]?.id ?? null;
            }
            renderBridge();
            pulseGuideAvatar('roadmap-block-avatar');
          });
          chips.appendChild(chip);
        }
        row.append(tag, chips);
        return row;
      };
      const linkRows = [
        buildLinkRow('prereq', '← 선수 과목', prereqIds),
        buildLinkRow('next', '후속 연결 →', nextIds)
      ].filter(Boolean);
      linksEl.hidden = !linkRows.length;
      linksEl.replaceChildren(...linkRows);
      const btns = [];
      if (picked.course.action) {
        const b = document.createElement('button');
        b.type = 'button';
        b.className = 'btn primary';
        b.textContent = picked.course.action.label;
        b.addEventListener('click', () => runGuideAction(picked.course.action));
        btns.push(b);
      } else if (picked.course.unitId) {
        const targetUnit = bridgeData.units.find(u => u.id === picked.course.unitId);
        if (targetUnit) {
          const b = document.createElement('button');
          b.type = 'button';
          b.className = 'btn primary';
          b.textContent = targetUnit.shortTitle + ' 정리 열기 →';
          b.addEventListener('click', () => runGuideAction({ type: 'unit', unitId: targetUnit.id }));
          btns.push(b);
        }
      }
      actionsEl.replaceChildren(...btns);
    } else if (currentStage) {
      badgeEl.textContent = '샤인이 안내 · 현재 위치: ' + currentStage.label + ' (' + currentStage.sub + ')';
      speechEl.textContent = currentStage.speech;
      linksEl.hidden = true;
      linksEl.replaceChildren();
      const btns = [];
      if (currentStage.action) {
        const b1 = document.createElement('button');
        b1.type = 'button';
        b1.className = 'btn primary';
        b1.textContent = currentStage.action.label;
        b1.addEventListener('click', () => runGuideAction(currentStage.action));
        btns.push(b1);
      }
      if (currentStage.secondaryAction) {
        const b2 = document.createElement('button');
        b2.type = 'button';
        b2.className = 'btn';
        b2.textContent = currentStage.secondaryAction.label;
        b2.addEventListener('click', () => runGuideAction(currentStage.secondaryAction));
        btns.push(b2);
      }
      actionsEl.replaceChildren(...btns);
    }

    grid.replaceChildren(...years.map(yearBlock => {
      const isCurrentYear = currentStage?.year === yearBlock.year;
      const col = document.createElement('div');
      col.className = 'roadmap-col';
      col.dataset.current = String(isCurrentYear);
      const head = document.createElement('button');
      head.type = 'button';
      head.className = 'roadmap-col-head';
      head.dataset.roadmapCol = yearBlock.stageId;
      const topRow = document.createElement('div');
      topRow.className = 'roadmap-col-top';
      const title = document.createElement('strong');
      title.textContent = yearBlock.label;
      const badge = document.createElement('span');
      badge.className = 'roadmap-status';
      badge.dataset.status = yearBlock.status;
      badge.textContent = isCurrentYear ? (currentStage.term ? currentStage.term + ' 현재' : '현재 위치') : yearBlock.badge;
      topRow.append(title, badge);
      const sub = document.createElement('small');
      sub.textContent = yearBlock.sub;
      head.append(topRow, sub);
      head.addEventListener('click', () => setMyStage(yearBlock.stageId));

      const semWrap = document.createElement('div');
      semWrap.className = 'roadmap-semesters';
      yearBlock.semesters.forEach(sem => {
        const semBox = document.createElement('div');
        semBox.className = 'roadmap-sem';
        semBox.dataset.semId = sem.id;
        semBox.dataset.active = String(currentStage?.term === sem.id);
        const semHead = document.createElement('div');
        semHead.className = 'roadmap-sem-label';
        semHead.textContent = sem.label + ' 학기';
        const list = document.createElement('div');
        list.className = 'roadmap-courses';
        sem.courses.forEach(course => {
          const pill = document.createElement('button');
          pill.type = 'button';
          pill.className = 'roadmap-course';
          pill.dataset.courseId = course.id;
          let state = 'default';
          if (picked?.course.id === course.id) state = 'selected';
          else if (prereqIds.has(course.id)) state = 'prereq';
          else if (nextIds.has(course.id)) state = 'next';
          pill.dataset.state = state;
          pill.setAttribute('aria-pressed', String(state === 'selected'));
          const nameSpan = document.createElement('span');
          nameSpan.textContent = course.name;
          pill.append(nameSpan);
          if (course.availability) {
            const availDot = document.createElement('span');
            availDot.className = 'course-avail-dot';
            availDot.dataset.avail = course.availability;
            availDot.title = course.availability === 'practice' ? '기본간호학 가상실습 연결' : '개념 정리 노트 준비됨';
            pill.append(availDot);
          }
          pill.addEventListener('click', () => {
            selectedRoadmapCourseId = selectedRoadmapCourseId === course.id ? null : course.id;
            if (course.unitId && selectedRoadmapCourseId) {
              bridgeUnitId = course.unitId;
              bridgeTrack = 'all';
              bridgeTopicId = getActiveBridgeUnit()?.topics[0]?.id ?? null;
            }
            renderBridge();
            pulseGuideAvatar('roadmap-block-avatar');
            if (selectedRoadmapCourseId && window.innerWidth <= 920) {
              const guideBox = el('roadmap-guide-box');
              if (guideBox) {
                const rect = guideBox.getBoundingClientRect();
                if (rect.top < 78 || rect.bottom > window.innerHeight) {
                  guideBox.scrollIntoView({ behavior: 'smooth', block: 'start' });
                }
              }
            }
          });
          list.append(pill);
        });
        semBox.append(semHead, list);
        semWrap.append(semBox);
      });
      col.append(head, semWrap);
      return col;
    }));
  }

  function saveBridgeState() {
    try {
      window.localStorage.setItem(bridgeStorageKey, JSON.stringify(bridgeState));
    } catch {
      // Ignore storage restrictions in private browsing.
    }
  }

  function getBridgeRatingLabel(state) {
    if (state === 'known') return '이해함';
    if (state === 'fuzzy') return '애매함';
    if (state === 'review') return '다시 보기';
    return '미확인';
  }

  function getBridgeFilteredTopics() {
    const activeUnit = getActiveBridgeUnit();
    if (!activeUnit) return [];
    return activeUnit.topics.filter(topic => {
      const rating = bridgeState.ratings[topic.id];
      return bridgeTrack === 'all'
        ? true
        : bridgeTrack === 'weak'
          ? (rating === 'fuzzy' || rating === 'review')
          : topic.track === bridgeTrack;
    });
  }

  function updateHomeBridgeProgress() {
    const allTopics = getAllBridgeTopics();
    const known = allTopics.filter(t => bridgeState.ratings[t.id] === 'known').length;
    const stat = el('home-bridge-progress');
    if (stat) stat.textContent = known + ' / ' + allTopics.length + ' 정리 완료';
    const tabCount = el('bridge-tab-count');
    if (tabCount) tabCount.textContent = known + ' / ' + allTopics.length;
    const resumeBtn = el('home-resume-btn');
    if (resumeBtn) {
      const savedTopic = bridgeState.lastTopicId ? allTopics.find(t => t.id === bridgeState.lastTopicId) : null;
      if (savedTopic && bridgeViewMode === 'roadmap') {
        resumeBtn.hidden = false;
        resumeBtn.textContent = '이어서 보기: ' + savedTopic.title + ' →';
      } else {
        resumeBtn.hidden = true;
      }
    }
  }

  function renderStudyNoteBody(block, content, keywords, blankEnabled) {
    studyHelpers.renderStudyNoteBody(block, content, keywords, blankEnabled);
  }

  const studyUnitAccent = {
    'starter-samples': 'teal',
    'basic-science': 'blue',
    'clinical-major': 'indigo',
    'senior-integrated': 'amber'
  };

  function searchBridgeTopics(rawQuery) {
    return studyHelpers.searchTopics(bridgeData.units, rawQuery);
  }

  function renderStudySearch() {
    const query = studySearchQuery.trim();
    const deskInput = el('study-search-input');
    const mobInput = el('mobile-search-input');
    if (deskInput && deskInput.value !== studySearchQuery) deskInput.value = studySearchQuery;
    if (mobInput && mobInput.value !== studySearchQuery) mobInput.value = studySearchQuery;

    const deskClear = el('study-search-clear');
    const mobClear = el('mobile-search-clear');
    if (deskClear) deskClear.hidden = !query;
    if (mobClear) mobClear.hidden = !query;

    const deskResults = el('study-search-results');
    const mobResults = el('mobile-search-results');
    const treeEl = el('bridge-pack-tabs');

    if (!query) {
      if (deskResults) { deskResults.hidden = true; deskResults.replaceChildren(); }
      if (mobResults) { mobResults.hidden = true; mobResults.replaceChildren(); }
      if (treeEl) treeEl.hidden = false;
      return;
    }

    const matches = searchBridgeTopics(query);
    if (treeEl) treeEl.hidden = true;

    const buildList = (container, isMobile) => {
      if (!container) return;
      container.hidden = false;
      const head = document.createElement('div');
      head.className = 'study-search-meta';
      head.textContent = matches.length ? '검색 결과 ' + matches.length + '개 질환' : '일치하는 질환·증상이 없습니다';
      if (!matches.length) {
        const empty = document.createElement('p');
        empty.className = 'study-search-empty';
        empty.textContent = '내가 등록한 노트의 제목, 핵심 용어, 약물, 증상으로 검색해 보세요.';
        container.replaceChildren(head, empty);
        return;
      }
      const items = matches.map(match => {
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'study-search-item';
        btn.dataset.searchTopic = match.topic.id;
        btn.dataset.tone = studyUnitAccent[match.unit.id] || 'blue';
        btn.setAttribute('aria-current', match.topic.id === bridgeTopicId ? 'true' : 'false');
        const dotNode = document.createElement('span');
        dotNode.className = 'study-unit-dot';
        dotNode.setAttribute('aria-hidden', 'true');
        const copy = document.createElement('span');
        copy.className = 'study-search-copy';
        const title = document.createElement('strong');
        title.textContent = match.topic.title;
        const sub = document.createElement('small');
        sub.textContent = match.hint;
        copy.append(title, sub);
        btn.append(dotNode, copy);
        btn.addEventListener('click', () => {
          bridgeUnitId = match.unit.id;
          bridgeTrack = 'all';
          bridgeTopicId = match.topic.id;
          studyStep = 'note';
          if (isMobile) studySearchQuery = '';
          renderBridge();
        });
        return btn;
      });
      container.replaceChildren(head, ...items);
    };

    buildList(deskResults, false);
    buildList(mobResults, true);
  }

  function renderStudyCompare(topic) {
    const card = el('study-compare-card');
    if (!card) return;
    const tableData = topic?.compareId ? bridgeData.compareTables?.[topic.compareId] : null;
    if (!tableData) {
      card.hidden = true;
      return;
    }
    card.hidden = false;
    el('study-compare-title').textContent = tableData.title;

    const jumpsEl = el('study-compare-jumps');
    const counterparts = (tableData.linkedTopicIds || [])
      .filter(id => id !== topic.id)
      .map(id => findBridgeTopicEntry(id))
      .filter(Boolean);
    jumpsEl.replaceChildren(...counterparts.map(entry => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'study-compare-jump';
      btn.dataset.compareJump = entry.topic.id;
      const shortName = entry.topic.title.split('(')[0].trim();
      btn.textContent = shortName + ' 노트 보기 →';
      btn.addEventListener('click', () => {
        bridgeUnitId = entry.unit.id;
        bridgeTrack = 'all';
        bridgeTopicId = entry.topic.id;
        studyStep = 'note';
        renderBridge();
      });
      return btn;
    }));

    const tableEl = el('study-compare-table');
    studyHelpers.renderCompareTableDom(tableEl, tableData);
  }

  function buildClueDeck(forceShuffle = false) {
    const activeUnit = getActiveBridgeUnit();
    const key = clueScope + ':' + (clueScope === 'unit' ? (activeUnit?.id || '') : 'all');
    if (forceShuffle || clueDeckKey !== key || !clueDeck.length) {
      const sourceUnits = clueScope === 'all' ? bridgeData.units : (activeUnit ? [activeUnit] : []);
      const nextDeck = [];
      sourceUnits.forEach(unit => {
        unit.topics.forEach(topic => {
          if (topic.clues?.length) {
            nextDeck.push({ unitId: unit.id, unitShortTitle: unit.shortTitle, topic });
          }
        });
      });
      if (forceShuffle) {
        for (let i = nextDeck.length - 1; i > 0; i -= 1) {
          const j = Math.floor(Math.random() * (i + 1));
          [nextDeck[i], nextDeck[j]] = [nextDeck[j], nextDeck[i]];
        }
      }
      clueDeck = nextDeck;
      clueDeckKey = key;
      clueIdx = 0;
      clueRevealed = false;
    }
    if (clueIdx >= clueDeck.length) clueIdx = Math.max(0, clueDeck.length - 1);
  }

  function renderClueFlashcard() {
    buildClueDeck(false);
    const totalAll = getAllBridgeTopics().length;
    el('clue-scope-unit')?.setAttribute('aria-pressed', String(clueScope === 'unit'));
    const allBtn = el('clue-scope-all');
    if (allBtn) {
      allBtn.setAttribute('aria-pressed', String(clueScope === 'all'));
      allBtn.textContent = '전체 (' + totalAll + ')';
    }
    if (!clueDeck.length) return;
    const entry = clueDeck[clueIdx];
    el('clue-counter').textContent = '카드 ' + (clueIdx + 1) + ' / ' + clueDeck.length;
    el('clue-unit-pill').textContent = entry.unitShortTitle;
    el('clue-list').replaceChildren(...entry.topic.clues.map((clue, idx) => {
      const li = document.createElement('li');
      const num = document.createElement('span');
      num.className = 'clue-num';
      num.textContent = '단서 ' + (idx + 1);
      const txt = document.createElement('span');
      txt.textContent = clue;
      li.append(num, txt);
      return li;
    }));
    el('clue-reveal-bar').hidden = clueRevealed;
    el('clue-answer-box').hidden = !clueRevealed;
    el('clue-answer-title').textContent = entry.topic.title;
    el('clue-answer-takeaway').textContent = entry.topic.takeaway;

    const curRate = bridgeState.ratings[entry.topic.id] || 'unseen';
    el('clue-rate-known')?.setAttribute('aria-pressed', String(curRate === 'known'));
    el('clue-rate-review')?.setAttribute('aria-pressed', String(curRate === 'review'));
    el('clue-prev').disabled = clueIdx <= 0;
    el('clue-next').disabled = clueIdx >= clueDeck.length - 1;
  }

  function renderBridge() {
    const showRoadmap = bridgeViewMode === 'roadmap';
    el('roadmap-section').hidden = !showRoadmap;
    el('study-panel').hidden = showRoadmap;
    el('bridge-tab-roadmap').setAttribute('aria-selected', String(showRoadmap));
    el('bridge-tab-study').setAttribute('aria-selected', String(!showRoadmap));
    if (el('bridge-view-hint')) {
      el('bridge-view-hint').textContent = showRoadmap
        ? '관악(1·2학년) ↔ 연건(3·4학년) · 2029년 관악 통합 이전 예정'
        : '질환·기전·증상·치료·간호 정리 노트 → 임상 문항 확인';
    }

    renderRoadmap();
    const activeUnit = getActiveBridgeUnit();
    if (!activeUnit) return;

    const unitTabs = el('bridge-pack-tabs');
    const filtersEl = el('bridge-track-filters');
    const indexEl = el('bridge-index-list');
    const unitAccent = {
      'starter-samples': 'teal',
      'basic-science': 'blue',
      'clinical-major': 'indigo',
      'senior-integrated': 'amber'
    };
    if (unitTabs) {
      const treeNodes = bridgeData.units.map(unit => {
        const isSelected = unit.id === activeUnit.id;
        const knownInUnit = unit.topics.filter(t => bridgeState.ratings[t.id] === 'known').length;
        const pct = unit.topics.length ? Math.round((knownInUnit / unit.topics.length) * 100) : 0;
        const group = document.createElement('div');
        group.className = 'study-tree-group';
        group.dataset.open = String(isSelected);
        group.dataset.tone = unitAccent[unit.id] || 'blue';

        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'bridge-pack-tab study-tree-trigger';
        btn.dataset.bridgeUnit = unit.id;
        btn.setAttribute('role', 'tab');
        btn.setAttribute('aria-selected', String(isSelected));
        btn.setAttribute('aria-expanded', String(isSelected));

        const dot = document.createElement('span');
        dot.className = 'study-unit-dot';
        dot.setAttribute('aria-hidden', 'true');

        const copy = document.createElement('span');
        copy.className = 'study-tree-copy';
        const label = document.createElement('strong');
        label.textContent = unit.shortTitle;
        const miniTrack = document.createElement('span');
        miniTrack.className = 'study-mini-track';
        miniTrack.setAttribute('aria-hidden', 'true');
        const miniFill = document.createElement('span');
        miniFill.style.width = pct + '%';
        miniTrack.append(miniFill);
        copy.append(label, miniTrack);

        const right = document.createElement('span');
        right.className = 'study-tree-meta';
        const count = document.createElement('small');
        count.textContent = knownInUnit + '/' + unit.topics.length;
        const chev = document.createElement('span');
        chev.className = 'study-tree-chev';
        chev.setAttribute('aria-hidden', 'true');
        chev.textContent = isSelected ? '▾' : '▸';
        right.append(count, chev);

        btn.append(dot, copy, right);
        btn.addEventListener('click', () => {
          bridgeUnitId = unit.id;
          bridgeTrack = 'all';
          studyStep = 'note';
          bridgeTopicId = unit.topics[0]?.id ?? null;
          resetStudyCopyButtons();
          renderBridge();
        });
        group.append(btn);

        if (isSelected && filtersEl && indexEl) {
          const bodyWrap = document.createElement('div');
          bodyWrap.className = 'study-tree-body';
          bodyWrap.append(filtersEl, indexEl);
          group.append(bodyWrap);
        }
        return group;
      });
      unitTabs.replaceChildren(...treeNodes);
    }

    const allTopics = activeUnit.topics;
    const total = allTopics.length;
    const knownCount = allTopics.filter(t => bridgeState.ratings[t.id] === 'known').length;
    const weakCount = allTopics.filter(t => ['fuzzy', 'review'].includes(bridgeState.ratings[t.id])).length;
    const unseenCount = total - knownCount - weakCount;

    el('bridge-pack-semester').textContent = activeUnit.semester;
    el('bridge-pack-title').textContent = activeUnit.title;
    if (el('bridge-pack-summary')) el('bridge-pack-summary').textContent = activeUnit.summary;
    el('bridge-pack-syllabus').textContent = activeUnit.syllabusNote;
    el('bridge-progress-text').textContent = knownCount + ' / ' + total + ' 이해함';
    el('bridge-progress-detail').textContent = '다시 볼 주제 ' + weakCount + '개 · 미확인 ' + unseenCount + '개';
    el('bridge-progress-fill').style.width = (total ? Math.round((knownCount / total) * 100) : 0) + '%';
    updateHomeBridgeProgress();

    const trackOptions = [
      { id: 'all', label: '전체 (' + total + ')' },
      ...activeUnit.tracks.filter(t => t.id !== 'all').map(t => ({
        id: t.id,
        label: t.label + ' (' + allTopics.filter(item => item.track === t.id).length + ')'
      })),
      { id: 'weak', label: '다시 볼 주제 (' + weakCount + ')' }
    ];
    el('bridge-track-filters').replaceChildren(...trackOptions.map(opt => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'btn bridge-filter-btn';
      btn.dataset.bridgeTrack = opt.id;
      btn.textContent = opt.label;
      btn.setAttribute('aria-pressed', String(bridgeTrack === opt.id));
      btn.addEventListener('click', () => {
        bridgeTrack = opt.id;
        renderBridge();
      });
      return btn;
    }));

    const filtered = getBridgeFilteredTopics();
    el('bridge-index-count').textContent = filtered.length + '개 주제';
    const mobileSelect = el('mobile-topic-select');
    if (!filtered.length) {
      el('bridge-card-empty').hidden = false;
      el('bridge-card-active').hidden = true;
      el('bridge-index-list').replaceChildren();
      if (mobileSelect) mobileSelect.replaceChildren();
    } else {
      el('bridge-card-empty').hidden = true;
      el('bridge-card-active').hidden = false;
      let idx = filtered.findIndex(t => t.id === bridgeTopicId);
      if (idx < 0) {
        idx = 0;
        bridgeTopicId = filtered[0].id;
      }
      const topic = filtered[idx];
      if (!showRoadmap && byocReady) {
        bridgeState.lastView = 'study';
        bridgeState.lastUnitId = activeUnit.id;
        bridgeState.lastTopicId = topic.id;
        saveBridgeState();
        updateHomeBridgeProgress();
        if (currentScreen === 'bridge') setRouteHash('#study/' + activeUnit.id + '/' + topic.id);
      } else if (showRoadmap && byocReady && currentScreen === 'bridge') {
        bridgeState.lastView = 'roadmap';
        saveBridgeState();
        setRouteHash('#roadmap');
      }
      if (mobileSelect) {
        mobileSelect.replaceChildren(...bridgeData.units.map(unit => {
          const og = document.createElement('optgroup');
          og.label = unit.shortTitle;
          unit.topics.forEach((item, itemIdx) => {
            const opt = document.createElement('option');
            opt.value = unit.id + '::' + item.id;
            opt.textContent = (itemIdx + 1) + '. ' + item.title + ' (' + getBridgeRatingLabel(bridgeState.ratings[item.id]) + ')';
            if (unit.id === activeUnit.id && item.id === topic.id) opt.selected = true;
            og.append(opt);
          });
          return og;
        }));
      }
      const rating = bridgeState.ratings[topic.id] ?? 'unseen';
      el('bridge-card-track').textContent = topic.trackLabel;
      const statePill = el('bridge-card-state');
      statePill.textContent = getBridgeRatingLabel(rating);
      statePill.dataset.state = rating;
      el('bridge-card-counter').textContent = '주제 ' + (idx + 1) + ' / ' + filtered.length;
      el('bridge-card-title').textContent = topic.title;
      if (el('bridge-card-foundations')) {
        el('bridge-card-foundations').replaceChildren(...topic.foundations.map(axis => {
          const chip = document.createElement('span');
          chip.className = 'bridge-axis-chip';
          chip.textContent = axis;
          return chip;
        }));
      }
      el('bridge-card-next').textContent = '연결 · ' + topic.nextLink;

      const isNoteStep = studyStep === 'note';
      const isCheckStep = studyStep === 'check';
      const isClueStep = studyStep === 'clue';
      el('study-step-note').setAttribute('aria-selected', String(isNoteStep));
      el('study-step-check').setAttribute('aria-selected', String(isCheckStep));
      el('study-step-clue')?.setAttribute('aria-selected', String(isClueStep));
      el('study-note-view').hidden = !isNoteStep;
      el('study-check-view').hidden = !isCheckStep;
      if (el('study-clue-view')) el('study-clue-view').hidden = !isClueStep;

      const cardMetaEl = document.querySelector('#bridge-card-active .bridge-card-meta');
      const cardFootEl = document.querySelector('#bridge-card-active .bridge-card-foot');
      if (cardMetaEl) cardMetaEl.hidden = isClueStep;
      el('bridge-card-title').hidden = isClueStep;
      el('bridge-card-next').hidden = isClueStep;
      el('bridge-rate-box').hidden = isClueStep;
      if (cardFootEl) cardFootEl.hidden = isClueStep;

      const blankBtn = el('study-blank-toggle');
      blankBtn.hidden = !isNoteStep;
      blankBtn.setAttribute('aria-pressed', String(studyBlankMode));
      blankBtn.textContent = studyBlankMode ? '핵심 용어 모두 보기' : '핵심 용어 가리기';

      const noteSections = [
        ['1. 정상 구조 · 생리', topic.studyNote.normal, 'normal'],
        ['2. 질환 · 병태 기전', topic.studyNote.mechanism, 'mechanism'],
        ['3. 주요 증상 · 사정 단서', topic.studyNote.assessment, 'assessment'],
        ['4. 치료 · 주요 약물 및 주의', topic.studyNote.treatment, 'treatment'],
        ['5. 핵심 간호중재 · 안전 포인트', topic.studyNote.nursing, 'nursing']
      ];
      el('study-note-grid').replaceChildren(...noteSections.map(([heading, content, key]) => {
        const block = document.createElement('div');
        block.className = 'study-note-block';
        block.dataset.section = key;
        const h4 = document.createElement('h4');
        h4.textContent = heading;
        block.append(h4);
        renderStudyNoteBody(block, content, topic.keywords, studyBlankMode);
        return block;
      }));
      renderStudyCompare(topic);
      el('study-mistake-text').textContent = topic.mistakeTip;
      if (isClueStep) renderClueFlashcard();

      el('bridge-card-prompt').textContent = topic.prompt;
      const body = el('bridge-card-body');
      body.replaceChildren();
      if (topic.kind === 'quiz') {
        const pickedIdx = bridgeSelection[topic.id];
        const list = document.createElement('div');
        list.className = 'bridge-options';
        topic.options.forEach((option, optionIndex) => {
          const btn = document.createElement('button');
          btn.type = 'button';
          btn.className = 'bridge-option';
          btn.dataset.bridgeOption = String(optionIndex);
          if (pickedIdx === optionIndex) {
            btn.dataset.result = option.correct ? 'correct' : 'wrong';
            btn.setAttribute('aria-pressed', 'true');
          } else {
            btn.setAttribute('aria-pressed', 'false');
          }
          btn.textContent = option.text;
          btn.addEventListener('click', () => {
            bridgeSelection[topic.id] = optionIndex;
            renderBridge();
          });
          list.append(btn);
        });
        body.append(list);
        if (typeof pickedIdx === 'number' && topic.options[pickedIdx]) {
          const chosen = topic.options[pickedIdx];
          const feedback = document.createElement('div');
          feedback.className = 'bridge-feedback';
          feedback.dataset.tone = chosen.correct ? 'ok' : 'warn';
          const lead = document.createElement('strong');
          lead.textContent = chosen.correct ? '정답입니다 · 통합 임상 근거' : '다시 확인해 보세요 · 임상 근거';
          const text = document.createElement('p');
          text.textContent = chosen.rationale;
          feedback.append(lead, text);
          body.append(feedback);
          if (chosen.correct) {
            const takeaway = document.createElement('div');
            takeaway.className = 'bridge-takeaway';
            const tag = document.createElement('span');
            tag.className = 'eyebrow';
            tag.textContent = '핵심 1줄 정리';
            const summary = document.createElement('p');
            summary.textContent = topic.takeaway;
            takeaway.append(tag, summary);
            body.append(takeaway);
          }
        }
      } else {
        const revealed = bridgeRevealed.has(topic.id);
        const toggleBtn = document.createElement('button');
        toggleBtn.type = 'button';
        toggleBtn.className = revealed ? 'btn' : 'btn primary';
        toggleBtn.id = 'bridge-reveal-btn';
        toggleBtn.textContent = revealed ? '핵심 원리 숨기기' : '머릿속으로 떠올린 뒤 핵심 원리 확인하기';
        toggleBtn.addEventListener('click', () => {
          if (bridgeRevealed.has(topic.id)) bridgeRevealed.delete(topic.id);
          else bridgeRevealed.add(topic.id);
          renderBridge();
        });
        body.append(toggleBtn);
        if (revealed) {
          const takeaway = document.createElement('div');
          takeaway.className = 'bridge-takeaway';
          const tag = document.createElement('span');
          tag.className = 'eyebrow';
          tag.textContent = '1줄 핵심 인출';
          const summary = document.createElement('p');
          summary.textContent = topic.takeaway;
          takeaway.append(tag, summary);
          body.append(takeaway);
          if (topic.points?.length) {
            const ul = document.createElement('ul');
            ul.className = 'bridge-points';
            topic.points.forEach(item => {
              const li = document.createElement('li');
              const strong = document.createElement('strong');
              strong.textContent = item.axis;
              const span = document.createElement('span');
              span.textContent = item.text;
              li.append(strong, span);
              ul.append(li);
            });
            body.append(ul);
          }
        }
      }

      document.querySelectorAll('[data-bridge-rate]').forEach(btn => {
        const active = btn.dataset.bridgeRate === rating;
        btn.setAttribute('aria-pressed', String(active));
      });
      el('bridge-prev').disabled = idx === 0;
      el('bridge-next').disabled = idx >= filtered.length - 1;
      const shineBtn = el('bridge-open-shine');
      if (topic.shineCase) {
        shineBtn.hidden = false;
        shineBtn.textContent = topic.shineCase.label + ' →';
      } else {
        shineBtn.hidden = true;
      }

      el('bridge-index-list').replaceChildren(...filtered.map((item, itemIdx) => {
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'bridge-index-item';
        btn.dataset.topicId = item.id;
        btn.setAttribute('aria-current', item.id === topic.id ? 'true' : 'false');
        const dotNode = document.createElement('span');
        dotNode.className = 'bridge-dot';
        dotNode.dataset.state = bridgeState.ratings[item.id] ?? 'unseen';
        const copy = document.createElement('span');
        copy.className = 'bridge-index-copy';
        const titleNode = document.createElement('strong');
        titleNode.textContent = (itemIdx + 1) + '. ' + item.title;
        copy.append(titleNode);
        btn.append(dotNode, copy);
        btn.addEventListener('click', () => {
          bridgeTopicId = item.id;
          studyStep = 'note';
          renderBridge();
        });
        return btn;
      }));
    }

    el('bridge-upcoming-list').replaceChildren(...bridgeData.upcomingUnits.map(item => {
      const box = document.createElement('div');
      box.className = 'bridge-upcoming-item';
      const strong = document.createElement('strong');
      strong.textContent = item.title;
      const meta = document.createElement('small');
      meta.className = 'bridge-upcoming-meta';
      meta.textContent = item.meta;
      const p = document.createElement('p');
      p.textContent = item.detail;
      box.append(strong, meta, p);
      return box;
    }));
    renderStudySearch();
    resetStudyCopyButtons();
    byocController?.syncEmptyAndCardState();
  }

  function openBridge({ view = null, unitId = null, track = 'all', topicId = null, step = 'note', focus = true } = {}) {
    bridgeViewMode = view ? (view === 'study' ? 'study' : 'roadmap') : (bridgeState.lastView === 'study' ? 'study' : 'roadmap');
    if (unitId && bridgeData.units.some(u => u.id === unitId)) bridgeUnitId = unitId;
    else if (bridgeState.lastUnitId && bridgeData.units.some(u => u.id === bridgeState.lastUnitId)) bridgeUnitId = bridgeState.lastUnitId;
    bridgeTrack = track;
    studyStep = ['check', 'clue'].includes(step) ? step : 'note';
    if (topicId) bridgeTopicId = topicId;
    else if (!unitId && bridgeState.lastTopicId && getActiveBridgeUnit()?.topics.some(t => t.id === bridgeState.lastTopicId)) bridgeTopicId = bridgeState.lastTopicId;
    else bridgeTopicId = getActiveBridgeUnit()?.topics[0]?.id ?? null;
    const hash = bridgeViewMode === 'study' && bridgeUnitId && bridgeTopicId
      ? '#study/' + bridgeUnitId + '/' + bridgeTopicId
      : '#roadmap';
    show('bridge', '서울대 간호대학 / 로드맵', focus, hash);
    renderBridge();
  }

  function applyHashRoute(overrideHash = null) {
    const raw = (overrideHash !== null ? overrideHash : (window.location.hash || '')).replace(/^#/, '');
    if (!raw || raw === 'roadmap') {
      openBridge({ view: 'roadmap', focus: false });
      return;
    }
    const parts = raw.split('/').map(seg => {
      try {
        return decodeURIComponent(seg);
      } catch {
        return seg;
      }
    });
    syncingHash = true;
    try {
      if (parts[0] === 'home' || parts[0] === 'lab' || parts[0] === 'curriculum') {
        const g = Number(parts[1]);
        if ([2, 3, 4].includes(g)) grade = g;
        show('home', '본관 3층 / 3층 실습실', false);
      } else if (parts[0] === 'room' && rooms[parts[1]]) {
        showRoom(parts[1]);
      } else if (parts[0] === 'brief' && cases[parts[1]]) {
        const targetRoom = rooms[parts[2]] ? parts[2] : cases[parts[1]].room;
        openBrief(parts[1], targetRoom, { screen: 'home' });
      } else if (parts[0] === 'study') {
        const uId = bridgeData.units.some(u => u.id === parts[1]) ? parts[1] : bridgeUnitId;
        const tId = getAllBridgeTopics().some(t => t.id === parts[2]) ? parts[2] : null;
        openBridge({ view: 'study', unitId: uId, topicId: tId, focus: false });
      } else if (parts[0] === 'history') {
        showHistory(true);
      }
    } finally {
      syncingHash = false;
    }
  }

  function applyDebriefSeat(seatId, save = true) {
    const valid = debriefSeats[seatId] ? seatId : 'center';
    debriefSeat = valid;
    const info = debriefSeats[valid];
    ['review-room-env', 'history-room-env'].forEach(id => {
      const node = el(id);
      if (node) node.dataset.seat = valid;
    });
    if (el('review-seat-badge')) el('review-seat-badge').textContent = info.badge + ' ↻';
    if (el('history-seat-badge')) el('history-seat-badge').textContent = info.badge + ' ↻';
    if (el('review-seat-line')) el('review-seat-line').textContent = info.reviewLine;
    if (el('history-seat-line')) el('history-seat-line').textContent = info.historyLine;
    document.querySelectorAll('[data-debrief-seat]').forEach(btn => {
      btn.setAttribute('aria-pressed', String(btn.dataset.debriefSeat === valid));
    });
    if (typeof renderStudentAvatarSurfaces === 'function') renderStudentAvatarSurfaces();
    if (save) {
      try { window.localStorage.setItem(debriefSeatStorageKey, valid); } catch { /* ignore */ }
    }
  }

  function loadDebriefSeat() {
    try {
      const saved = window.localStorage.getItem(debriefSeatStorageKey);
      if (saved && debriefSeats[saved]) debriefSeat = saved;
    } catch { /* ignore */ }
    applyDebriefSeat(debriefSeat, false);
  }

  const avatarBuilder = window.ShineAvatarBuilder;
  let studentAvatar = avatarBuilder ? avatarBuilder.load() : null;
  let avatarDraft = studentAvatar ? { ...studentAvatar } : null;
  let hasCustomAvatar = false;
  try {
    hasCustomAvatar = Boolean(window.localStorage.getItem('shine.avatar.v1'));
  } catch { /* ignore */ }

  function renderStudentAvatarSurfaces() {
    if (!avatarBuilder || !studentAvatar) return;
    const svg = avatarBuilder.renderSvg(studentAvatar);
    const headerThumb = el('header-avatar-thumb');
    if (headerThumb) headerThumb.innerHTML = svg;
    const headerName = el('header-avatar-name');
    if (headerName) headerName.textContent = hasCustomAvatar ? studentAvatar.nickname : '내 캐릭터';
    const replyAvatar = el('nurse-reply-avatar');
    if (replyAvatar) replyAvatar.innerHTML = svg;
    const replyTag = el('nurse-reply-tag');
    if (replyTag) replyTag.textContent = '나 · ' + studentAvatar.nickname;
    document.querySelectorAll('[data-student-avatar]').forEach(node => {
      node.innerHTML = svg;
    });
    const seatInfo = debriefSeats[debriefSeat] || debriefSeats.center;
    document.querySelectorAll('[data-debrief-me-label]').forEach(node => {
      node.textContent = studentAvatar.nickname + ' · ' + seatInfo.badge;
    });
    document.querySelectorAll('[data-debrief-me-name]').forEach(node => {
      node.textContent = '나 · ' + studentAvatar.nickname;
    });
  }

  function renderAvatarModal() {
    if (!avatarBuilder || !avatarDraft) return;
    const frame = el('avatar-preview-frame');
    if (frame) frame.innerHTML = avatarBuilder.renderSvg(avatarDraft, 'is-preview');
    const nameEl = el('avatar-preview-name');
    if (nameEl) nameEl.textContent = avatarDraft.nickname || avatarBuilder.DEFAULTS.nickname;
    const stageEl = el('avatar-preview-stage');
    if (stageEl) {
      const stage = bridgeData?.roadmapStages?.find(s => s.id === bridgeState.myStage);
      stageEl.textContent = stage ? stage.label : '2학년';
    }
    const tagsEl = el('avatar-preview-tags');
    if (tagsEl) {
      const findLabel = (key, id) => avatarBuilder.OPTIONS[key].find(o => o.id === id)?.label || '';
      const chips = [
        findLabel('outfit', avatarDraft.outfit),
        findLabel('prop', avatarDraft.prop),
        avatarDraft.glasses !== 'none' ? findLabel('glasses', avatarDraft.glasses) : ''
      ].filter(v => v && v !== '없음');
      tagsEl.replaceChildren(...chips.map(text => {
        const span = document.createElement('span');
        span.textContent = text;
        return span;
      }));
    }
    const input = el('avatar-nickname-input');
    if (input && input.value !== avatarDraft.nickname) {
      input.value = avatarDraft.nickname;
    }

    const groups = [
      { key: 'hairStyle', title: '헤어스타일', kind: 'pill' },
      { key: 'hairColor', title: '머리 색', kind: 'swatch' },
      { key: 'skin', title: '피부 톤', kind: 'swatch' },
      { key: 'expression', title: '표정', kind: 'pill' },
      { key: 'outfit', title: '복장', kind: 'pill' },
      { key: 'glasses', title: '안경', kind: 'pill' },
      { key: 'prop', title: '소품', kind: 'pill' },
      { key: 'badgeColor', title: '명찰 컬러', kind: 'swatch' }
    ];
    const grid = el('avatar-controls-grid');
    if (grid) {
      grid.replaceChildren(...groups.map(group => {
        const wrap = document.createElement('div');
        wrap.className = 'avatar-opt-group';
        const title = document.createElement('span');
        title.className = 'avatar-opt-title';
        title.textContent = group.title;
        const row = document.createElement('div');
        row.className = group.kind === 'swatch' ? 'avatar-swatch-row' : 'avatar-pill-row';
        avatarBuilder.OPTIONS[group.key].forEach(opt => {
          const btn = document.createElement('button');
          btn.type = 'button';
          btn.dataset.avatarKey = group.key;
          btn.dataset.avatarVal = opt.id;
          const active = avatarDraft[group.key] === opt.id;
          btn.setAttribute('aria-pressed', String(active));
          if (group.kind === 'swatch') {
            btn.className = 'avatar-swatch';
            btn.style.setProperty('--swatch-color', opt.id);
            btn.title = opt.label;
            btn.setAttribute('aria-label', group.title + ' ' + opt.label);
          } else {
            btn.className = 'avatar-pill';
            btn.textContent = opt.label;
          }
          btn.addEventListener('click', () => {
            avatarDraft = avatarBuilder.normalize({ ...avatarDraft, [group.key]: opt.id });
            renderAvatarModal();
          });
          row.append(btn);
        });
        wrap.append(title, row);
        return wrap;
      }));
    }
  }

  function openAvatarModal() {
    if (!avatarBuilder) return;
    const modal = el('avatar-modal');
    if (!modal) return;
    avatarDraft = { ...studentAvatar };
    modal.hidden = false;
    document.body.classList.add('is-modal-open');
    renderAvatarModal();
    el('avatar-nickname-input')?.focus();
  }

  function closeAvatarModal() {
    const modal = el('avatar-modal');
    if (!modal) return;
    modal.hidden = true;
    document.body.classList.remove('is-modal-open');
  }

  let byocController = null;
  let byocReady = !window.ShineLocalDB;
  const initialBootHash = window.location.hash || '';
  loadBridgeState();
  loadHistory();
  loadDebriefSeat();
  renderStudentAvatarSurfaces();
  updateHomeBridgeProgress();
  renderHomeGuide();

  if (window.ShineByocUI) {
    byocController = window.ShineByocUI.init({
      bridgeData,
      getActiveUnit: getActiveBridgeUnit,
      getActiveTopic: () => getAllBridgeTopics().find(t => t.id === bridgeTopicId) || null,
      getBridgeTrack: () => bridgeTrack,
      onLibraryChanged: ({ unitId, topicId } = {}) => {
        if (unitId && bridgeData.units.some(u => u.id === unitId)) bridgeUnitId = unitId;
        bridgeTrack = 'all';
        studyStep = 'note';
        clueDeckKey = '';
        bridgeTopicId = topicId || getActiveBridgeUnit()?.topics[0]?.id || null;
        bridgeViewMode = 'study';
        updateHomeBridgeProgress();
        renderBridge();
      },
      onFullBackupRestored: () => {
        loadBridgeState();
        loadHistory();
        loadDebriefSeat();
        if (avatarBuilder) studentAvatar = avatarBuilder.load();
        renderStudentAvatarSurfaces();
        clueDeckKey = '';
        bridgeUnitId = bridgeData.units[0]?.id || null;
        bridgeTopicId = getActiveBridgeUnit()?.topics[0]?.id || null;
        updateHomeBridgeProgress();
        renderBridge();
      }
    });
  }

  if (window.ShineLocalDB) {
    window.ShineLocalDB.load().then(doc => {
      window.ShineLocalDB.applyToBridgeData(bridgeData, doc);
      byocReady = true;
      loadBridgeState();
      if (!bridgeData.units.some(u => u.id === bridgeUnitId)) {
        bridgeUnitId = bridgeData.units[0]?.id ?? null;
      }
      if (!getAllBridgeTopics().some(t => t.id === bridgeTopicId)) {
        bridgeTopicId = getActiveBridgeUnit()?.topics[0]?.id ?? null;
      }
      if (currentScreen === 'bridge' && initialBootHash.startsWith('#study/')) {
        applyHashRoute(initialBootHash);
      } else {
        updateHomeBridgeProgress();
        renderBridge();
      }
    });
  }

  el('open-avatar-modal')?.addEventListener('click', openAvatarModal);
  document.querySelectorAll('[data-open-avatar]').forEach(btn => btn.addEventListener('click', openAvatarModal));
  el('avatar-close-btn')?.addEventListener('click', closeAvatarModal);
  el('avatar-cancel-btn')?.addEventListener('click', closeAvatarModal);
  el('avatar-modal')?.addEventListener('click', event => {
    if (event.target === el('avatar-modal')) closeAvatarModal();
  });
  document.addEventListener('keydown', event => {
    if (event.key === 'Escape' && el('avatar-modal') && !el('avatar-modal').hidden) closeAvatarModal();
  });
  el('avatar-nickname-input')?.addEventListener('input', event => {
    if (!avatarBuilder || !avatarDraft) return;
    const raw = event.target.value.slice(0, 10);
    avatarDraft.nickname = raw.trim() || avatarBuilder.DEFAULTS.nickname;
    const nameEl = el('avatar-preview-name');
    if (nameEl) nameEl.textContent = avatarDraft.nickname;
  });
  el('avatar-random-btn')?.addEventListener('click', () => {
    if (!avatarBuilder) return;
    const typed = el('avatar-nickname-input')?.value?.trim();
    avatarDraft = avatarBuilder.randomize(typed || avatarDraft?.nickname);
    renderAvatarModal();
  });
  el('avatar-reset-btn')?.addEventListener('click', () => {
    if (!avatarBuilder) return;
    avatarDraft = { ...avatarBuilder.DEFAULTS };
    const input = el('avatar-nickname-input');
    if (input) input.value = avatarDraft.nickname;
    renderAvatarModal();
  });
  el('avatar-save-btn')?.addEventListener('click', () => {
    if (!avatarBuilder || !avatarDraft) return;
    const typed = el('avatar-nickname-input')?.value;
    studentAvatar = avatarBuilder.save({ ...avatarDraft, nickname: typed });
    hasCustomAvatar = true;
    renderStudentAvatarSurfaces();
    closeAvatarModal();
  });

  const seatCycleOrder = ['center', 'window', 'discussion'];
  document.querySelectorAll('[data-cycle-seat]').forEach(btn => {
    btn.addEventListener('click', () => {
      const nextIdx = (seatCycleOrder.indexOf(debriefSeat) + 1) % seatCycleOrder.length;
      applyDebriefSeat(seatCycleOrder[nextIdx]);
    });
  });
  document.querySelectorAll('[data-debrief-seat]').forEach(btn => {
    btn.addEventListener('click', () => applyDebriefSeat(btn.dataset.debriefSeat));
  });

  let historyClearTimer = 0;
  let historyClearPending = false;
  function clearHistoryConfirm() {
    historyClearPending = false;
    window.clearTimeout(historyClearTimer);
    const btn = el('history-clear');
    if (btn) {
      btn.textContent = '실습 기록 비우기';
      btn.dataset.confirm = 'false';
    }
  }
  el('history-clear')?.addEventListener('click', () => {
    const btn = el('history-clear');
    if (!historyClearPending) {
      historyClearPending = true;
      if (btn) {
        btn.textContent = '한 번 더 눌러 비우기';
        btn.dataset.confirm = 'true';
      }
      window.clearTimeout(historyClearTimer);
      historyClearTimer = window.setTimeout(clearHistoryConfirm, 4500);
      return;
    }
    clearHistoryConfirm();
    history.length = 0;
    try { window.localStorage.removeItem(historyStorageKey); } catch { /* ignore */ }
    showHistory(true);
  });
  el('review-back-history')?.addEventListener('click', () => showHistory(true));
  el('binder-tab-practice')?.addEventListener('click', () => {
    binderTab = 'practice';
    renderDebriefBinder();
  });
  el('binder-tab-notes')?.addEventListener('click', () => {
    binderTab = 'notes';
    renderDebriefBinder();
  });
  el('binder-go-study')?.addEventListener('click', () => openBridge({ view: 'study', step: 'note' }));
  const persistReflection = () => {
    if (!activeReview) return;
    activeReview.reflectionPlus = el('reflection-plus').value;
    activeReview.reflectionDelta = el('reflection-delta').value;
    saveHistory();
    const saveNote = el('reflection-save-status');
    if (saveNote) saveNote.textContent = '디브리핑 기록철에 자동 저장됨 ✓';
  };
  el('reflection-plus')?.addEventListener('input', persistReflection);
  el('reflection-delta')?.addEventListener('input', persistReflection);

  el('brand-home').addEventListener('click', goHome);
  document.querySelector('[data-nav="home"]').addEventListener('click', goLab);
  document.querySelector('[data-nav="bridge"]')?.addEventListener('click', () => openBridge());
  document.querySelector('[data-nav="history"]').addEventListener('click', () => showHistory(true));
  el('home-resume-btn')?.addEventListener('click', () => {
    openBridge({ view: 'study', unitId: bridgeState.lastUnitId, topicId: bridgeState.lastTopicId, step: 'note' });
  });
  el('mobile-topic-select')?.addEventListener('change', event => {
    const raw = event.target.value;
    if (!raw) return;
    if (raw.includes('::')) {
      const [uId, tId] = raw.split('::');
      if (uId && uId !== bridgeUnitId) {
        bridgeUnitId = uId;
        bridgeTrack = 'all';
      }
      bridgeTopicId = tId;
    } else {
      bridgeTopicId = raw;
    }
    studyStep = 'note';
    renderBridge();
  });
  window.addEventListener('hashchange', () => applyHashRoute());
  window.addEventListener('popstate', () => applyHashRoute());
  if (window.location.hash) {
    applyHashRoute();
  } else {
    syncingHash = true;
    openBridge({ view: 'roadmap', focus: false });
    syncingHash = false;
  }
  el('bridge-tab-roadmap')?.addEventListener('click', () => {
    bridgeViewMode = 'roadmap';
    renderBridge();
  });
  el('bridge-tab-study')?.addEventListener('click', () => {
    bridgeViewMode = 'study';
    renderBridge();
  });
  el('study-back-roadmap')?.addEventListener('click', () => {
    bridgeViewMode = 'roadmap';
    renderBridge();
  });
  el('study-step-note')?.addEventListener('click', () => {
    studyStep = 'note';
    renderBridge();
  });
  el('study-step-check')?.addEventListener('click', () => {
    studyStep = 'check';
    renderBridge();
  });
  el('study-step-clue')?.addEventListener('click', () => {
    studyStep = 'clue';
    renderBridge();
  });
  const handleSearchInput = value => {
    studySearchQuery = value;
    renderStudySearch();
    resetStudyCopyButtons();
    byocController?.syncEmptyAndCardState();
  };
  el('study-search-input')?.addEventListener('input', event => handleSearchInput(event.target.value));
  el('mobile-search-input')?.addEventListener('input', event => handleSearchInput(event.target.value));
  el('study-search-clear')?.addEventListener('click', () => {
    studySearchQuery = '';
    renderStudySearch();
    el('study-search-input')?.focus();
  });
  el('mobile-search-clear')?.addEventListener('click', () => {
    studySearchQuery = '';
    renderStudySearch();
    el('mobile-search-input')?.focus();
  });
  el('clue-scope-unit')?.addEventListener('click', () => {
    clueScope = 'unit';
    renderClueFlashcard();
  });
  el('clue-scope-all')?.addEventListener('click', () => {
    clueScope = 'all';
    renderClueFlashcard();
  });
  el('clue-shuffle')?.addEventListener('click', () => {
    buildClueDeck(true);
    renderClueFlashcard();
  });
  el('clue-reveal-btn')?.addEventListener('click', () => {
    clueRevealed = true;
    renderClueFlashcard();
  });
  el('clue-rate-known')?.addEventListener('click', () => {
    const entry = clueDeck[clueIdx];
    if (!entry) return;
    bridgeState.ratings[entry.topic.id] = 'known';
    saveBridgeState();
    resetStudyCopyButtons();
    renderBridge();
  });
  el('clue-rate-review')?.addEventListener('click', () => {
    const entry = clueDeck[clueIdx];
    if (!entry) return;
    bridgeState.ratings[entry.topic.id] = 'review';
    saveBridgeState();
    resetStudyCopyButtons();
    renderBridge();
  });
  el('clue-open-note')?.addEventListener('click', () => {
    const entry = clueDeck[clueIdx];
    if (!entry) return;
    bridgeUnitId = entry.unitId;
    bridgeTrack = 'all';
    bridgeTopicId = entry.topic.id;
    studyStep = 'note';
    renderBridge();
  });
  el('clue-prev')?.addEventListener('click', () => {
    if (clueIdx > 0) {
      clueIdx -= 1;
      clueRevealed = false;
      renderClueFlashcard();
    }
  });
  el('clue-next')?.addEventListener('click', () => {
    if (clueIdx < clueDeck.length - 1) {
      clueIdx += 1;
      clueRevealed = false;
      renderClueFlashcard();
    }
  });
  el('study-go-check')?.addEventListener('click', () => {
    studyStep = 'check';
    renderBridge();
  });
  el('study-back-note')?.addEventListener('click', () => {
    studyStep = 'note';
    renderBridge();
  });
  el('study-blank-toggle')?.addEventListener('click', () => {
    studyBlankMode = !studyBlankMode;
    renderBridge();
  });
  el('review-open-bridge')?.addEventListener('click', () => {
    const target = activeReview ? bridgeCaseMap[activeReview.scenarioKey] : null;
    openBridge(target ? { view: 'study', unitId: target.unitId, track: 'all', topicId: target.topicId, step: 'note' } : { view: 'study' });
  });
  el('bridge-show-all')?.addEventListener('click', () => {
    bridgeTrack = 'all';
    renderBridge();
  });
  document.querySelectorAll('[data-bridge-rate]').forEach(btn => btn.addEventListener('click', () => {
    if (!bridgeTopicId) return;
    const rate = btn.dataset.bridgeRate;
    if (bridgeState.ratings[bridgeTopicId] === rate) delete bridgeState.ratings[bridgeTopicId];
    else bridgeState.ratings[bridgeTopicId] = rate;
    saveBridgeState();
    resetStudyCopyButtons();
    renderBridge();
  }));
  el('bridge-prev')?.addEventListener('click', () => {
    const filtered = getBridgeFilteredTopics();
    const idx = filtered.findIndex(t => t.id === bridgeTopicId);
    if (idx > 0) {
      bridgeTopicId = filtered[idx - 1].id;
      studyStep = 'note';
      renderBridge();
    }
  });
  el('bridge-next')?.addEventListener('click', () => {
    const filtered = getBridgeFilteredTopics();
    const idx = filtered.findIndex(t => t.id === bridgeTopicId);
    if (idx >= 0 && idx < filtered.length - 1) {
      bridgeTopicId = filtered[idx + 1].id;
      studyStep = 'note';
      renderBridge();
    }
  });
  el('bridge-open-shine')?.addEventListener('click', () => {
    const topic = getAllBridgeTopics().find(t => t.id === bridgeTopicId);
    if (topic?.shineCase) openBrief(topic.shineCase.key, topic.shineCase.room);
  });
  el('mobile-tree-toggle')?.addEventListener('click', () => {
    const card = document.querySelector('.study-sidebar-card');
    if (!card) return;
    const nextOpen = card.dataset.mobileOpen !== 'true';
    card.dataset.mobileOpen = String(nextOpen);
    const btn = el('mobile-tree-toggle');
    if (btn) {
      btn.setAttribute('aria-expanded', String(nextOpen));
      btn.textContent = nextOpen ? '목차 접기 ▴' : '목차 펼치기 ▾';
    }
  });
  document.addEventListener('keydown', event => {
    if (currentScreen !== 'bridge' || bridgeViewMode !== 'study') return;
    if (document.body.classList.contains('is-modal-open')) return;
    if (el('bridge-card-active')?.hidden) return;
    if (event.ctrlKey || event.metaKey || event.altKey) return;
    const active = document.activeElement;
    const tag = active?.tagName || '';
    if (['INPUT', 'TEXTAREA', 'SELECT'].includes(tag) || active?.isContentEditable) return;

    if (event.key === 'ArrowLeft') {
      event.preventDefault();
      const prevBtn = studyStep === 'clue' ? el('clue-prev') : el('bridge-prev');
      if (prevBtn && !prevBtn.disabled) prevBtn.click();
      return;
    }
    if (event.key === 'ArrowRight') {
      event.preventDefault();
      const nextBtn = studyStep === 'clue' ? el('clue-next') : el('bridge-next');
      if (nextBtn && !nextBtn.disabled) nextBtn.click();
      return;
    }
    if (event.code === 'Space' || event.key === ' ') {
      if (['A', 'SUMMARY'].includes(tag) || active?.classList?.contains('bridge-option')) return;
      event.preventDefault();
      if (studyStep === 'note') {
        el('study-blank-toggle')?.click();
      } else if (studyStep === 'clue') {
        if (!clueRevealed) el('clue-reveal-btn')?.click();
        else {
          clueRevealed = false;
          renderClueFlashcard();
        }
      } else if (studyStep === 'check') {
        const revBtn = el('bridge-reveal-btn');
        if (revBtn && !revBtn.hidden) revBtn.click();
      }
      return;
    }
    if (event.key === '1' || event.key === '2' || event.key === '3') {
      const rateMap = { '1': 'known', '2': 'fuzzy', '3': 'review' };
      const rate = rateMap[event.key];
      event.preventDefault();
      if (studyStep === 'clue') {
        const entry = clueDeck[clueIdx];
        if (!entry) return;
        if (bridgeState.ratings[entry.topic.id] === rate) delete bridgeState.ratings[entry.topic.id];
        else bridgeState.ratings[entry.topic.id] = rate;
        saveBridgeState();
        resetStudyCopyButtons();
        renderBridge();
      } else {
        document.querySelector('[data-bridge-rate="' + rate + '"]')?.click();
      }
    }
  });
  function resetStudyCopyButtons() {
    const allTopics = getAllBridgeTopics();
    const weakCount = allTopics.filter(t => ['fuzzy', 'review'].includes(bridgeState.ratings[t.id])).length;
    const activeUnit = getActiveBridgeUnit();
    const unitCount = activeUnit?.topics?.length ?? allTopics.length;
    const label = weakCount > 0
      ? '다시 볼 주제 복사 (' + weakCount + ')'
      : '정리 노트 복사 (' + unitCount + ')';
    const titleText = weakCount > 0
      ? '애매함·다시 보기로 표시한 ' + weakCount + '개 질환 정리 노트를 마크다운으로 복사합니다.'
      : (activeUnit?.shortTitle ?? '현재 단원') + ' ' + unitCount + '개 질환 정리 노트를 마크다운으로 복사합니다.';
    document.querySelectorAll('[data-copy-study-notes]').forEach(btn => {
      btn.textContent = label;
      btn.title = titleText;
    });
  }
  document.querySelectorAll('[data-copy-study-notes]').forEach(btn => btn.addEventListener('click', async () => {
    const allTopics = getAllBridgeTopics();
    if (!allTopics.length) return;
    const weakTopics = allTopics.filter(t => ['fuzzy', 'review'].includes(bridgeState.ratings[t.id]));
    const activeUnit = getActiveBridgeUnit();
    const targetTopics = weakTopics.length ? weakTopics : (activeUnit?.topics ?? allTopics);
    const header = weakTopics.length
      ? '# [SHINE 간호 스튜디오 · 개념 정리 노트] 다시 볼 주제 요약 (' + weakTopics.length + '개)'
      : '# [SHINE 간호 스튜디오 · 개념 정리 노트] ' + (activeUnit?.title ?? '3-1 핵심 개념 정리') + ' (' + targetTopics.length + '개)';
    const lines = [header, ''];
    targetTopics.forEach((topic, i) => {
      const status = getBridgeRatingLabel(bridgeState.ratings[topic.id]);
      lines.push('## ' + (i + 1) + '. ' + topic.title + ' (' + status + ')');
      lines.push('- 3-1 연결: ' + topic.nextLink);
      lines.push('- 정상 구조·생리: ' + topic.studyNote.normal);
      lines.push('- 질환·병태 기전: ' + topic.studyNote.mechanism);
      lines.push('- 주요 증상·사정: ' + topic.studyNote.assessment);
      lines.push('- 치료·약물: ' + topic.studyNote.treatment);
      lines.push('- 핵심 간호중재: ' + topic.studyNote.nursing);
      lines.push('- 단골 실수 체크: ' + topic.mistakeTip);
      lines.push('');
    });
    try {
      await navigator.clipboard.writeText(lines.join('\n'));
      btn.textContent = weakTopics.length ? '취약 노트 복사됨 ✓' : '정리 노트 복사됨 ✓';
    } catch {
      btn.textContent = '복사 불가';
    }
  }));
  let resetConfirmTimer = 0;
  let resetConfirmPending = false;
  function clearResetConfirm() {
    resetConfirmPending = false;
    window.clearTimeout(resetConfirmTimer);
    const btn = el('bridge-reset');
    if (btn) {
      btn.textContent = '진도 초기화';
      btn.dataset.confirm = 'false';
    }
  }
  el('bridge-reset')?.addEventListener('click', () => {
    const btn = el('bridge-reset');
    if (!resetConfirmPending) {
      resetConfirmPending = true;
      if (btn) {
        btn.textContent = '한 번 더 눌러 초기화';
        btn.dataset.confirm = 'true';
      }
      window.clearTimeout(resetConfirmTimer);
      resetConfirmTimer = window.setTimeout(clearResetConfirm, 4500);
      return;
    }
    clearResetConfirm();
    bridgeState = { ratings: {}, myStage: bridgeState.myStage ?? 'y2', lastView: 'roadmap', lastUnitId: null, lastTopicId: null, completedCases: bridgeState.completedCases ?? [] };
    bridgeSelection = {};
    bridgeRevealed = new Set();
    bridgeTrack = 'all';
    studyStep = 'note';
    studyBlankMode = false;
    studySearchQuery = '';
    clueScope = 'unit';
    clueDeck = [];
    clueIdx = 0;
    clueRevealed = false;
    clueDeckKey = '';
    bridgeUnitId = bridgeData.units[0]?.id ?? null;
    bridgeTopicId = getActiveBridgeUnit()?.topics[0]?.id ?? null;
    resetStudyCopyButtons();
    renderBridge();
    bridgeState.lastView = 'roadmap';
    bridgeState.lastUnitId = null;
    bridgeState.lastTopicId = null;
    saveBridgeState();
    updateHomeBridgeProgress();
  });
  document.querySelectorAll('[data-go-home]').forEach(button => button.addEventListener('click', goHome));
  el('open-shine-room').addEventListener('click', () => {
    const nextOpen = el('shine-rooms-panel').hidden;
    el('shine-rooms-panel').hidden = !nextOpen;
    if (nextOpen) {
      if (!el('tour-section').hidden) setTourOpen(false);
      el('shine-rooms-panel').scrollIntoView({ behavior: 'smooth', block: 'nearest' });
    }
  });
  el('close-shine-rooms').addEventListener('click', () => { el('shine-rooms-panel').hidden = true; });
  el('room-back').addEventListener('click', () => {
    const fromShine = !['fund', 'skills'].includes(room);
    goLab();
    if (fromShine) {
      el('shine-rooms-panel').hidden = false;
      el('shine-rooms-panel').scrollIntoView({ behavior: 'smooth', block: 'nearest' });
    }
  });
  el('toggle-tour-3d').addEventListener('click', () => setTourOpen(el('tour-section').hidden));
  el('close-tour-3d').addEventListener('click', () => setTourOpen(false));
  el('fund-room').addEventListener('click', () => showRoom('fund'));
  el('skills-room-2d').addEventListener('click', () => showRoom('skills'));
  el('debrief-room').addEventListener('click', () => showHistory(true));
  el('history-start').addEventListener('click', () => openBrief('vital', 'adult'));
  el('copy-debrief').addEventListener('click', async () => {
    if (!activeReview) return;
    const text = buildDebriefMarkdown(activeReview);
    try {
      await navigator.clipboard.writeText(text);
      el('copy-debrief').textContent = '복사됨 ✓';
    } catch {
      el('copy-debrief').textContent = '복사 불가';
    }
  });
  el('download-debrief')?.addEventListener('click', () => {
    if (!activeReview) return;
    downloadMarkdownFile('shine-debrief-' + activeReview.scenarioKey + '.md', buildDebriefMarkdown(activeReview));
  });
  el('print-debrief').addEventListener('click', () => window.print());
  el('mode-practice').addEventListener('click', () => applySessionMode('practice'));
  el('mode-selfcheck').addEventListener('click', () => applySessionMode('selfcheck'));
  el('featured').addEventListener('click', () => openBrief('vital', 'adult'));
  el('toggle-camera-check')?.addEventListener('click', () => {
    const nextOpen = el('camera-check-section').hidden;
    el('camera-check-section').hidden = !nextOpen;
    el('toggle-camera-check').setAttribute('aria-expanded', String(nextOpen));
    if (!nextOpen) stopHomeCamera('카메라 켜기를 눌러 손 인식을 확인하거나, 카메라 없이 화면 조작만으로 바로 실습할 수 있습니다.');
    else el('camera-check-section').scrollIntoView({ behavior: 'smooth', block: 'nearest' });
  });
  el('close-camera-check')?.addEventListener('click', () => {
    el('camera-check-section').hidden = true;
    el('toggle-camera-check').setAttribute('aria-expanded', 'false');
    stopHomeCamera('카메라 켜기를 눌러 손 인식을 확인하거나, 카메라 없이 화면 조작만으로 바로 실습할 수 있습니다.');
  });
  el('home-cam-on')?.addEventListener('click', startHomeCamera);
  el('home-cam-off')?.addEventListener('click', () => stopHomeCamera());
  el('back-room').addEventListener('click', () => {
    if (briefOrigin?.screen === 'bridge') {
      openBridge({ view: briefOrigin.view ?? 'study', unitId: briefOrigin.unitId, topicId: briefOrigin.topicId, step: briefOrigin.step ?? 'note' });
    } else if (briefOrigin?.screen === 'room') {
      showRoom(briefOrigin.roomKey ?? room);
    } else {
      grade = briefOrigin?.grade ?? grade;
      goLab();
    }
  });
  el('enter-room').addEventListener('click', () => enter('practice'));
  el('enter-selfcheck').addEventListener('click', () => enter('selfcheck'));
  el('finish').addEventListener('click', end);
  el('retry').addEventListener('click', () => openBrief(scenarioKey, room));
  el('retry-selfcheck').addEventListener('click', () => enter('selfcheck'));
  el('check-id').addEventListener('click', () => {
    if (hasVitalViews(attempt)) {
      showVitalView('bedside', false);
      showTool('identity');
      focusTool();
    } else {
      markIdentity();
    }
  });
  el('show-decisions').addEventListener('click', () => {
    el('decisions').hidden = !el('decisions').hidden;
    el('show-decisions').setAttribute('aria-expanded', String(!el('decisions').hidden));
    if (!el('decisions').hidden) el('decisions').querySelector('button').focus();
  });
  spots.forEach(button => button.addEventListener('click', () => {
    const action = button.dataset.act;
    if (action === 'practice') openPractice();
    else if (action === 'talk') talkToPatient();
    else showTool(action);
  }));
  tools.forEach(button => button.addEventListener('click', () => showTool(button.dataset.tool)));
  targets.forEach((button, index) => button.addEventListener('click', event => completeTarget(index, '화면 조작', event.detail === 0)));
  el('hide-practice').addEventListener('click', () => closePractice());
  el('hygiene-fallback').addEventListener('click', advanceHygiene);
  el('practice-anatomy').addEventListener('click', () => showPracticeSurface('anatomy'));
  el('practice-equipment').addEventListener('click', () => showPracticeSurface('equipment'));
  el('pulse-hint').addEventListener('change', () => {
    pulseArea.dataset.hint = String(el('pulse-hint').checked);
  });
  el('pulse-retry').addEventListener('click', () => {
    pulseComplete = false;
    syncPulseSurface();
    if (tracker) setPulsePhase('align', '두 손끝을 손목에 다시 맞추세요.');
    el('practice-title').focus();
  });
  cameraOn.addEventListener('click', startCamera);
  cameraOff.addEventListener('click', () => stopCamera());
  document.addEventListener('visibilitychange', () => {
    if (document.hidden && !cameraOff.disabled) stopCamera('탭이 가려져 카메라를 껐습니다.');
    if (document.hidden && homeCamStream) stopHomeCamera('탭이 가려져 카메라를 껐습니다.');
    tour3d?.setActive(!document.hidden && !el('screen-home').hidden && !el('tour-section').hidden);
  });
  window.addEventListener('pagehide', () => {
    if (!cameraOff.disabled) stopCamera();
    if (homeCamStream) stopHomeCamera();
  });
})();
