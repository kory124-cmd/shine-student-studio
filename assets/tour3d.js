(() => {
  'use strict';

  const THREE_CDN = 'https://cdn.jsdelivr.net/npm/three@0.170.0/build/three.module.js';

  const R_INNER = 5.2;
  const R_OUTER = 10.2;

  function polar(angleDeg, radius) {
    const rad = (angleDeg * Math.PI) / 180;
    return [Math.cos(rad) * radius, Math.sin(rad) * radius];
  }

  function makeRadialStop(def) {
    const [cx, cz] = polar(def.angleDeg, (R_INNER + R_OUTER) * 0.5);
    const [px, pz] = polar(def.angleDeg, R_INNER - 2.15);
    const [lx, lz] = polar(def.angleDeg, R_INNER + 2.5);
    return {
      ...def,
      center: [cx, cz],
      pos: [px, 1.8, pz],
      look: [lx, 1.35, lz]
    };
  }

  // Only SHINE Center 301호 interior concept (no guessed 3rd-floor corridor layout).
  const STOPS = [
    {
      id: 'corridor',
      name: '301호 · 중앙 컨트롤 홀',
      badge: '샤인센터 301호 내부 개념',
      summary: '중앙 컨트롤 데스크를 둘러싼 6개 시뮬레이션실입니다. 방을 클릭하면 바로 실습을 시작할 수 있습니다.',
      pos: [0, 1.85, 4.9],
      look: [0, 1.35, -1.6],
      roomKey: null
    },
    makeRadialStop({
      id: 'adult',
      name: '일반 병실',
      badge: '301호 · 성인 시뮬레이터 매니',
      summary: '고성능 성인 시뮬레이터 ‘매니’가 배치된 병실입니다. 활력징후(손위생·요골맥박), 경구투약, 위관영양, 산소요법 전 확인을 연습합니다.',
      roomKey: 'adult',
      angleDeg: -190,
      accent: 0x1f7069,
      floor: 0xdccbb2,
      sign: '일반 병실 · 매니'
    }),
    makeRadialStop({
      id: 'prep',
      name: '간호준비실',
      badge: '301호 · 2학년 투약 준비',
      summary: '가상 처방과 준비 라벨을 5 Rights 기준으로 비교합니다.',
      roomKey: 'prep',
      angleDeg: -150,
      accent: 0x26746c,
      floor: 0xdfcfb7,
      sign: '간호준비실'
    }),
    makeRadialStop({
      id: 'child',
      name: '어린이 병실',
      badge: '301호 · 아동 시뮬레이터 할',
      summary: '아동 시뮬레이터 ‘할’이 배치된 공간입니다. 연령별 활력징후와 아동·보호자 눈높이 설명을 연습합니다.',
      roomKey: 'child',
      angleDeg: -110,
      accent: 0x2e7d75,
      floor: 0xe2d4be,
      sign: '어린이 병실 · 할'
    }),
    makeRadialStop({
      id: 'family',
      name: '가족 분만실',
      badge: '301호 · 분만 시뮬레이터 노엘',
      summary: '전신형 분만 시뮬레이터 ‘노엘’이 배치된 공간입니다. 산모 중심 소통과 가족 참여 분만 간호를 연습합니다.',
      roomKey: 'family',
      angleDeg: -70,
      accent: 0x3b787c,
      floor: 0xe3d5c0,
      sign: '가족 분만실 · 노엘'
    }),
    makeRadialStop({
      id: 'surgery',
      name: '수술실',
      badge: '301호 · 성인 시뮬레이터 매니',
      summary: '수술 침상 위 성인 시뮬레이터 ‘매니’를 기준으로 수술 전 기록 대조와 팀 소통을 연습합니다.',
      roomKey: 'surgery',
      angleDeg: -30,
      accent: 0x2a5f72,
      floor: 0xd6e1e4,
      sign: '수술실 · 매니'
    }),
    makeRadialStop({
      id: 'icu',
      name: '중환자실',
      badge: '301호 · 성인 시뮬레이터 매니',
      summary: '성인 중환자 시뮬레이터 ‘매니’의 상태 변화 관찰과 팀 보고를 연습합니다.',
      roomKey: 'icu',
      angleDeg: 10,
      accent: 0x214f66,
      floor: 0xd7dfe4,
      sign: '중환자실 · 매니'
    })
  ];

  const OVERVIEW_CAM = { pos: [0, 15.5, 15.5], look: [0, 0.5, -1.2] };

  function makeWoodTexture(THREE, base = '#d8c5a8', plank = '#c6b090', repeatX = 6, repeatY = 6) {
    const canvas = document.createElement('canvas');
    canvas.width = 256;
    canvas.height = 256;
    const ctx = canvas.getContext('2d');
    ctx.fillStyle = base;
    ctx.fillRect(0, 0, 256, 256);
    for (let y = 0; y < 256; y += 32) {
      ctx.fillStyle = y % 64 === 0 ? base : plank;
      ctx.globalAlpha = 0.24;
      ctx.fillRect(0, y, 256, 30);
      ctx.globalAlpha = 1;
      ctx.fillStyle = 'rgba(110, 84, 56, 0.2)';
      ctx.fillRect(0, y + 30, 256, 2);
      const seam = ((y * 7) % 192) + 24;
      ctx.fillRect(seam, y, 2, 32);
    }
    const texture = new THREE.CanvasTexture(canvas);
    texture.wrapS = THREE.RepeatWrapping;
    texture.wrapT = THREE.RepeatWrapping;
    texture.repeat.set(repeatX, repeatY);
    texture.colorSpace = THREE.SRGBColorSpace;
    return texture;
  }

  function makeVerticalPanelTexture(THREE) {
    const canvas = document.createElement('canvas');
    canvas.width = 256;
    canvas.height = 256;
    const ctx = canvas.getContext('2d');
    ctx.fillStyle = '#c4ab87';
    ctx.fillRect(0, 0, 256, 256);
    for (let x = 0; x < 256; x += 64) {
      ctx.fillStyle = x % 128 === 0 ? '#cab28f' : '#bea37e';
      ctx.fillRect(x, 0, 62, 256);
      ctx.fillStyle = 'rgba(72, 54, 34, 0.28)';
      ctx.fillRect(x + 62, 0, 2, 256);
    }
    const tex = new THREE.CanvasTexture(canvas);
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.ClampToEdgeWrapping;
    tex.repeat.set(3, 1);
    tex.colorSpace = THREE.SRGBColorSpace;
    return tex;
  }

  function makeBannerTexture(THREE) {
    const canvas = document.createElement('canvas');
    canvas.width = 256;
    canvas.height = 512;
    const ctx = canvas.getContext('2d');
    ctx.fillStyle = '#f5f1ea';
    ctx.fillRect(0, 0, 256, 512);
    ctx.fillStyle = '#0f2342';
    ctx.fillRect(0, 0, 256, 128);
    ctx.fillStyle = '#ffffff';
    ctx.font = '700 24px Pretendard, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('SHINE Center', 128, 72);
    ctx.fillStyle = '#0f2342';
    ctx.font = '600 18px Pretendard, sans-serif';
    ctx.fillText('서울대학교 간호대학', 128, 210);
    ctx.font = '800 34px Pretendard, sans-serif';
    ctx.fillText('샤인센터', 128, 258);
    ctx.fillStyle = '#52627a';
    ctx.font = '500 13px Pretendard, sans-serif';
    ctx.fillText('본관(12동) 301호', 128, 298);
    const tex = new THREE.CanvasTexture(canvas);
    tex.colorSpace = THREE.SRGBColorSpace;
    return tex;
  }

  function makeSignTexture(THREE, title, accentHex) {
    const canvas = document.createElement('canvas');
    canvas.width = 512;
    canvas.height = 112;
    const ctx = canvas.getContext('2d');
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.fillStyle = '#' + accentHex.toString(16).padStart(6, '0');
    ctx.fillRect(0, 0, canvas.width, 16);
    ctx.strokeStyle = '#cbd8dc';
    ctx.lineWidth = 6;
    ctx.strokeRect(3, 3, canvas.width - 6, canvas.height - 6);
    ctx.fillStyle = '#142c3b';
    ctx.font = '700 40px Pretendard, "Apple SD Gothic Neo", "Noto Sans KR", sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(title, canvas.width / 2, 66);
    const texture = new THREE.CanvasTexture(canvas);
    texture.colorSpace = THREE.SRGBColorSpace;
    return texture;
  }

  function makeSimulatorTagTexture(THREE, name, subtitle, accentHex) {
    const canvas = document.createElement('canvas');
    canvas.width = 420;
    canvas.height = 128;
    const ctx = canvas.getContext('2d');
    const accent = '#' + accentHex.toString(16).padStart(6, '0');
    ctx.clearRect(0, 0, canvas.width, canvas.height);

    // Rounded badge background
    const r = 24;
    const x = 10;
    const y = 10;
    const w = canvas.width - 20;
    const h = canvas.height - 20;
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.lineTo(x + w - r, y);
    ctx.quadraticCurveTo(x + w, y, x + w, y + r);
    ctx.lineTo(x + w, y + h - r);
    ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
    ctx.lineTo(x + r, y + h);
    ctx.quadraticCurveTo(x, y + h, x, y + h - r);
    ctx.lineTo(x, y + r);
    ctx.quadraticCurveTo(x, y, x + r, y);
    ctx.closePath();
    ctx.fillStyle = 'rgba(15, 35, 66, 0.92)';
    ctx.fill();
    ctx.lineWidth = 5;
    ctx.strokeStyle = accent;
    ctx.stroke();

    // Accent dot
    ctx.beginPath();
    ctx.arc(48, 52, 11, 0, Math.PI * 2);
    ctx.fillStyle = accent;
    ctx.fill();

    ctx.fillStyle = '#ffffff';
    ctx.font = '800 38px Pretendard, "Apple SD Gothic Neo", "Noto Sans KR", sans-serif';
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillText(name, 74, 52);

    ctx.fillStyle = '#cbdcf7';
    ctx.font = '600 22px Pretendard, "Apple SD Gothic Neo", "Noto Sans KR", sans-serif';
    ctx.fillText(subtitle, 74, 92);

    const texture = new THREE.CanvasTexture(canvas);
    texture.colorSpace = THREE.SRGBColorSpace;
    return texture;
  }

  function createTour3D({
    stage,
    statusEl,
    cardBadgeEl,
    cardTitleEl,
    cardDescEl,
    cardActionsEl,
    pillsEl,
    viewOverviewBtn,
    viewWalkBtn,
    rooms,
    cases,
    onOpenCase
  }) {
    let THREE = null;
    let renderer = null;
    let scene = null;
    let camera = null;
    let rafId = 0;
    let active = false;
    let initialized = false;
    let loading = false;
    let failed = false;
    let viewMode = 'walk';
    let currentStop = STOPS[0];
    let hoverRoomId = null;

    const reducedMotion = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false;
    const camPos = { x: STOPS[0].pos[0], y: STOPS[0].pos[1], z: STOPS[0].pos[2] };
    const camLook = { x: STOPS[0].look[0], y: STOPS[0].look[1], z: STOPS[0].look[2] };
    const targetPos = { ...camPos };
    const targetLook = { ...camLook };
    let yawOffset = 0;
    let pitchOffset = 0;
    let orbitYaw = 0;
    let orbitPitch = 0.72;
    let orbitDist = 21;

    const keys = new Set();
    const pickables = [];
    const roomHighlights = new Map();

    function renderPills() {
      if (!pillsEl) return;
      pillsEl.replaceChildren(...STOPS.map(stop => {
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'tour-pill';
        btn.dataset.tourStop = stop.id;
        btn.setAttribute('aria-pressed', String(currentStop.id === stop.id));
        btn.textContent = stop.id === 'corridor' ? '중앙 홀' : stop.name;
        btn.addEventListener('click', () => goToStop(stop.id, viewMode));
        return btn;
      }));
    }

    function updateRoomCard(stop) {
      currentStop = stop;
      cardBadgeEl.textContent = stop.badge;
      cardTitleEl.textContent = stop.name;
      cardDescEl.textContent = stop.summary;
      renderPills();
      cardActionsEl.replaceChildren();

      if (stop.roomKey && rooms[stop.roomKey]) {
        const roomData = rooms[stop.roomKey];
        const grade2Cases = roomData.cases.filter(caseKey => cases[caseKey]?.grade === 2);
        if (!grade2Cases.length) {
          const note = document.createElement('p');
          note.className = 'small muted';
          note.style.margin = '0';
          note.textContent = '3·4학년 실습 사례는 추후 업데이트될 예정입니다.';
          const btn = document.createElement('button');
          btn.type = 'button';
          btn.className = 'btn';
          btn.textContent = '2학년 일반 병실 보기 →';
          btn.addEventListener('click', () => goToStop('adult', 'walk'));
          cardActionsEl.append(note, btn);
          return;
        }
        grade2Cases.forEach((caseKey, index) => {
          const item = cases[caseKey];
          if (!item) return;
          const btn = document.createElement('button');
          btn.type = 'button';
          btn.className = 'tour-case-btn' + (index === 0 ? ' is-primary' : '');
          btn.dataset.tourCase = caseKey;
          const strong = document.createElement('strong');
          strong.textContent = item.title;
          const arrow = document.createElement('span');
          arrow.className = 'arrow';
          arrow.setAttribute('aria-hidden', 'true');
          arrow.textContent = '→';
          btn.append(strong, arrow);
          btn.addEventListener('click', () => onOpenCase(caseKey, stop.roomKey));
          cardActionsEl.append(btn);
        });
      } else {
        const quickBtn = document.createElement('button');
        quickBtn.type = 'button';
        quickBtn.className = 'btn primary';
        quickBtn.textContent = '일반 병실 보기 →';
        quickBtn.addEventListener('click', () => goToStop('adult', 'walk'));
        cardActionsEl.append(quickBtn);
      }
    }

    function setViewMode(mode) {
      viewMode = mode;
      viewOverviewBtn?.setAttribute('aria-pressed', String(mode === 'overview'));
      viewWalkBtn?.setAttribute('aria-pressed', String(mode === 'walk'));
      yawOffset = 0;
      pitchOffset = 0;
      if (mode === 'overview') {
        orbitYaw = 0;
        orbitPitch = 0.72;
        orbitDist = 21;
        applyOrbitTarget();
      } else {
        targetPos.x = currentStop.pos[0];
        targetPos.y = currentStop.pos[1];
        targetPos.z = currentStop.pos[2];
        targetLook.x = currentStop.look[0];
        targetLook.y = currentStop.look[1];
        targetLook.z = currentStop.look[2];
      }
      if (reducedMotion) snapCamera();
    }

    function applyOrbitTarget() {
      targetLook.x = 0;
      targetLook.y = 0.5;
      targetLook.z = -1.2;
      targetPos.x = Math.sin(orbitYaw) * Math.cos(orbitPitch) * orbitDist;
      targetPos.y = Math.max(4.5, Math.sin(orbitPitch) * orbitDist);
      targetPos.z = -1.2 + Math.cos(orbitYaw) * Math.cos(orbitPitch) * orbitDist;
    }

    function snapCamera() {
      camPos.x = targetPos.x;
      camPos.y = targetPos.y;
      camPos.z = targetPos.z;
      camLook.x = targetLook.x;
      camLook.y = targetLook.y;
      camLook.z = targetLook.z;
    }

    function goToStop(stopId, nextMode = 'walk') {
      const found = STOPS.find(s => s.id === stopId) ?? STOPS[0];
      updateRoomCard(found);
      setViewMode(nextMode);
      updateHighlights();
    }

    function updateHighlights() {
      for (const [id, mesh] of roomHighlights.entries()) {
        const selected = id === currentStop.id;
        const hovered = id === hoverRoomId;
        mesh.material.opacity = selected ? 0.3 : hovered ? 0.16 : 0.0;
      }
    }

    function addSimulatorMannequin(group, x, z, {
      name,
      subtitle,
      accent = 0x1d4ed8,
      gownColor = 0x8bc6bc,
      hairColor = 0x4b3b2e,
      scale = 1,
      baseY = 0.66,
      seated = true,
      maternity = false
    }) {
      const sim = new THREE.Group();
      sim.position.set(x, baseY, z);
      // Face toward the central hall (-z in room local coordinates)
      sim.rotation.y = Math.PI;

      const skinMat = new THREE.MeshStandardMaterial({ color: 0xeac7ab, roughness: 0.72 });
      const gownMat = new THREE.MeshStandardMaterial({ color: gownColor, roughness: 0.8 });
      const hairMat = new THREE.MeshStandardMaterial({ color: hairColor, roughness: 0.85 });

      // Pillow behind back/head
      const pillow = new THREE.Mesh(
        new THREE.BoxGeometry(0.68 * scale, 0.16 * scale, 0.34 * scale),
        new THREE.MeshStandardMaterial({ color: 0xf7fafc, roughness: 0.9 })
      );
      pillow.position.set(0, 0.12 * scale, -0.58 * scale);
      pillow.rotation.x = seated ? 0.55 : 0.15;
      sim.add(pillow);

      // Seated / semi-Fowler's upper body
      const upper = new THREE.Group();
      upper.position.set(0, 0.08 * scale, -0.22 * scale);
      upper.rotation.x = seated ? -0.42 : -1.35;

      const torso = new THREE.Mesh(
        new THREE.CylinderGeometry(0.18 * scale, 0.21 * scale, 0.52 * scale, 12),
        gownMat
      );
      torso.position.set(0, 0.28 * scale, 0);
      torso.castShadow = true;
      upper.add(torso);

      if (maternity) {
        const belly = new THREE.Mesh(
          new THREE.SphereGeometry(0.19 * scale, 14, 12),
          gownMat
        );
        belly.position.set(0, 0.14 * scale, 0.12 * scale);
        upper.add(belly);
      }

      // Neck & sculpted mannequin head
      const neck = new THREE.Mesh(
        new THREE.CylinderGeometry(0.06 * scale, 0.07 * scale, 0.11 * scale, 10),
        skinMat
      );
      neck.position.set(0, 0.57 * scale, 0);
      upper.add(neck);

      const head = new THREE.Mesh(
        new THREE.SphereGeometry(0.145 * scale, 16, 14),
        skinMat
      );
      head.position.set(0, 0.72 * scale, 0.01 * scale);
      head.castShadow = true;
      upper.add(head);

      const hairCap = new THREE.Mesh(
        new THREE.SphereGeometry(0.15 * scale, 16, 12, 0, Math.PI * 2, 0, Math.PI * 0.58),
        hairMat
      );
      hairCap.position.set(0, 0.74 * scale, -0.015 * scale);
      hairCap.rotation.x = -0.22;
      upper.add(hairCap);

      // Arms resting naturally on lap/mattress
      for (const side of [-1, 1]) {
        const arm = new THREE.Mesh(
          new THREE.CylinderGeometry(0.052 * scale, 0.048 * scale, 0.44 * scale, 10),
          skinMat
        );
        arm.position.set(side * 0.24 * scale, 0.24 * scale, 0.06 * scale);
        arm.rotation.z = side * 0.18;
        arm.rotation.x = 0.45;
        upper.add(arm);

        const sleeve = new THREE.Mesh(
          new THREE.CylinderGeometry(0.064 * scale, 0.062 * scale, 0.18 * scale, 10),
          gownMat
        );
        sleeve.position.set(side * 0.23 * scale, 0.39 * scale, 0.01 * scale);
        sleeve.rotation.z = side * 0.22;
        upper.add(sleeve);
      }

      sim.add(upper);

      // Subtle floating 3D nameplate sprite facing the viewer
      if (name) {
        const tagTex = makeSimulatorTagTexture(THREE, name, subtitle || '시뮬레이터', accent);
        const sprite = new THREE.Sprite(
          new THREE.SpriteMaterial({ map: tagTex, transparent: true, depthTest: false })
        );
        sprite.scale.set(1.55, 0.47, 1);
        sprite.position.set(0, seated ? 1.24 : 0.96, -0.22 * scale);
        sprite.renderOrder = 10;
        sim.add(sprite);
      }

      group.add(sim);
    }

    function addBed(group, x, z, blanketColor = 0xa8cbb8, scale = 1) {
      const bed = new THREE.Group();
      bed.position.set(x, 0, z);
      bed.rotation.y = Math.PI;
      const frame = new THREE.Mesh(
        new THREE.BoxGeometry(1.06 * scale, 0.3, 1.98 * scale),
        new THREE.MeshStandardMaterial({ color: 0xe3e8ea, roughness: 0.65 })
      );
      frame.position.set(0, 0.33, 0);
      frame.castShadow = true;
      bed.add(frame);
      const mattress = new THREE.Mesh(
        new THREE.BoxGeometry(0.98 * scale, 0.2, 1.88 * scale),
        new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.85 })
      );
      mattress.position.set(0, 0.56, 0);
      bed.add(mattress);
      const blanket = new THREE.Mesh(
        new THREE.BoxGeometry(1.01 * scale, 0.12, 1.18 * scale),
        new THREE.MeshStandardMaterial({ color: blanketColor, roughness: 0.85 })
      );
      blanket.position.set(0, 0.63, 0.28 * scale);
      bed.add(blanket);
      const head = new THREE.Mesh(
        new THREE.BoxGeometry(1.1 * scale, 0.82, 0.09),
        new THREE.MeshStandardMaterial({ color: 0xbfd0c8, roughness: 0.55 })
      );
      head.position.set(0, 0.5, -0.96 * scale);
      bed.add(head);
      group.add(bed);
    }

    function addMonitor(group, x, z) {
      const pole = new THREE.Mesh(
        new THREE.CylinderGeometry(0.035, 0.05, 1.25, 10),
        new THREE.MeshStandardMaterial({ color: 0x5c6d75, roughness: 0.45 })
      );
      pole.position.set(x, 0.62, z);
      group.add(pole);
      const screen = new THREE.Mesh(
        new THREE.BoxGeometry(0.5, 0.35, 0.07),
        new THREE.MeshStandardMaterial({ color: 0x163844, emissive: 0x1f766d, emissiveIntensity: 0.5 })
      );
      screen.position.set(x, 1.26, z);
      group.add(screen);
    }

    function addRadialProps(group, stop) {
      const rMid = (R_INNER + R_OUTER) * 0.5;
      if (stop.id === 'adult') {
        addBed(group, -0.35, rMid + 0.25, 0xc3d9cd, 1);
        addSimulatorMannequin(group, -0.35, rMid + 0.25, {
          name: '매니',
          subtitle: '고성능 성인 시뮬레이터',
          accent: 0x38bdf8,
          gownColor: 0x7ebcb2,
          hairColor: 0x524134,
          scale: 1,
          seated: true
        });
        // Realistic headwall console + gas ports + dual monitors + wall TV + IV pole + sink
        const headwall = new THREE.Mesh(
          new THREE.BoxGeometry(2.5, 1.38, 0.18),
          new THREE.MeshStandardMaterial({ color: 0xe7eae9, roughness: 0.55 })
        );
        headwall.position.set(-0.35, 1.2, 9.35);
        group.add(headwall);
        const rail = new THREE.Mesh(
          new THREE.BoxGeometry(2.35, 0.14, 0.04),
          new THREE.MeshStandardMaterial({ color: 0x9aa6b2, metalness: 0.3, roughness: 0.4 })
        );
        rail.position.set(-0.35, 1.48, 9.25);
        group.add(rail);
        const tv = new THREE.Mesh(
          new THREE.BoxGeometry(1.18, 0.64, 0.08),
          new THREE.MeshStandardMaterial({ color: 0x111827, emissive: 0x1e3a5f, emissiveIntensity: 0.45 })
        );
        tv.position.set(-0.35, 2.08, 9.24);
        group.add(tv);
        addMonitor(group, 0.95, rMid + 0.55);
        // IV pole with infusion pump
        const ivPole = new THREE.Mesh(
          new THREE.CylinderGeometry(0.025, 0.035, 1.9, 10),
          new THREE.MeshStandardMaterial({ color: 0xadb7c2, metalness: 0.6, roughness: 0.3 })
        );
        ivPole.position.set(0.55, 0.95, rMid + 0.95);
        group.add(ivPole);
        const pump = new THREE.Mesh(
          new THREE.BoxGeometry(0.24, 0.18, 0.16),
          new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.4 })
        );
        pump.position.set(0.55, 1.25, rMid + 0.95);
        group.add(pump);
        // Compact handwashing sink on right wall
        const sink = new THREE.Mesh(
          new THREE.BoxGeometry(0.75, 0.84, 0.52),
          new THREE.MeshStandardMaterial({ color: 0xf4f6f8, roughness: 0.45 })
        );
        sink.position.set(1.55, 0.42, rMid + 1.0);
        group.add(sink);
      } else if (stop.id === 'prep') {
        const counter = new THREE.Mesh(
          new THREE.BoxGeometry(3.0, 0.88, 0.7),
          new THREE.MeshStandardMaterial({ color: 0xf0f2ef, roughness: 0.55 })
        );
        counter.position.set(0, 0.44, rMid + 1.0);
        group.add(counter);
        const tray = new THREE.Mesh(
          new THREE.BoxGeometry(0.62, 0.05, 0.42),
          new THREE.MeshStandardMaterial({ color: 0xd1d9e0, metalness: 0.5, roughness: 0.3 })
        );
        tray.position.set(-0.4, 0.91, rMid + 1.0);
        group.add(tray);
      } else if (stop.id === 'child') {
        addBed(group, -0.25, rMid + 0.2, 0x76b8ad, 0.84);
        addSimulatorMannequin(group, -0.25, rMid + 0.2, {
          name: '할',
          subtitle: '아동 환자 시뮬레이터',
          accent: 0x60a5fa,
          gownColor: 0x8cc3ea,
          hairColor: 0x3b2f28,
          scale: 0.72,
          seated: true
        });
      } else if (stop.id === 'family') {
        addBed(group, -0.4, rMid + 0.2, 0x89aba8, 0.96);
        addSimulatorMannequin(group, -0.4, rMid + 0.2, {
          name: '노엘',
          subtitle: '전신형 분만 시뮬레이터',
          accent: 0xf472b6,
          gownColor: 0xd8a8b7,
          hairColor: 0x2f2523,
          scale: 0.94,
          seated: true,
          maternity: true
        });
      } else if (stop.id === 'surgery') {
        const table = new THREE.Mesh(
          new THREE.BoxGeometry(0.84, 0.76, 1.95),
          new THREE.MeshStandardMaterial({ color: 0x3b6c7a, roughness: 0.45 })
        );
        table.position.set(0, 0.4, rMid + 0.1);
        group.add(table);
        addSimulatorMannequin(group, 0, rMid + 0.1, {
          name: '매니',
          subtitle: '수술 성인 시뮬레이터',
          accent: 0x2dd4bf,
          gownColor: 0x3c8a90,
          hairColor: 0x4b3b2e,
          scale: 0.95,
          baseY: 0.79,
          seated: false
        });
        const lamp = new THREE.Mesh(
          new THREE.CylinderGeometry(0.52, 0.52, 0.12, 18),
          new THREE.MeshStandardMaterial({ color: 0xffffff, emissive: 0xdff7f4, emissiveIntensity: 0.7 })
        );
        lamp.position.set(0, 2.42, rMid + 0.1);
        group.add(lamp);
      } else if (stop.id === 'icu') {
        addBed(group, -0.35, rMid + 0.2, 0x45748c, 1);
        addSimulatorMannequin(group, -0.35, rMid + 0.2, {
          name: '매니',
          subtitle: '성인 중환자 시뮬레이터',
          accent: 0x38bdf8,
          gownColor: 0x6f9ec0,
          hairColor: 0x4b3b2e,
          scale: 1,
          seated: true
        });
        addMonitor(group, 0.98, rMid + 0.75);
      }
    }

    function buildScene() {
      scene = new THREE.Scene();
      scene.background = new THREE.Color(0xeef2f7);

      camera = new THREE.PerspectiveCamera(46, Math.max(1, stage.clientWidth) / Math.max(1, stage.clientHeight), 0.1, 90);
      scene.add(new THREE.HemisphereLight(0xffffff, 0xcabca6, 1.05));
      const sun = new THREE.DirectionalLight(0xfffaf0, 0.85);
      sun.position.set(10, 20, 12);
      sun.castShadow = true;
      sun.shadow.mapSize.set(1024, 1024);
      scene.add(sun);
      const hubGlow = new THREE.PointLight(0xfff6e8, 0.8, 18);
      hubGlow.position.set(0, 2.8, 0);
      scene.add(hubGlow);

      const woodFloorTex = makeWoodTexture(THREE, '#d4c0a1', '#c3ac8a', 8, 8);
      const woodWallMat = new THREE.MeshStandardMaterial({ color: 0xd0b692, roughness: 0.72 });
      const oakDeskMat = new THREE.MeshStandardMaterial({
        map: makeVerticalPanelTexture(THREE),
        roughness: 0.6
      });
      const metalMat = new THREE.MeshStandardMaterial({ color: 0xb0b8c1, metalness: 0.65, roughness: 0.28 });
      const glassMat = new THREE.MeshStandardMaterial({
        color: 0x22303c,
        transparent: true,
        opacity: 0.36,
        roughness: 0.16,
        metalness: 0.15
      });

      const base = new THREE.Mesh(
        new THREE.CylinderGeometry(R_OUTER + 0.45, R_OUTER + 0.55, 0.3, 48),
        new THREE.MeshStandardMaterial({ color: 0xd5dedf, roughness: 0.9 })
      );
      base.position.y = -0.16;
      base.receiveShadow = true;
      scene.add(base);

      const hubFloor = new THREE.Mesh(
        new THREE.CircleGeometry(R_INNER + 0.12, 48),
        new THREE.MeshStandardMaterial({ map: woodFloorTex, roughness: 0.8 })
      );
      hubFloor.rotation.x = -Math.PI / 2;
      hubFloor.position.y = 0.015;
      hubFloor.receiveShadow = true;
      scene.add(hubFloor);

      // Central octagonal wood control desk with recessed dark kickplate (matching real SHINE 301호)
      const kick = new THREE.Mesh(
        new THREE.CylinderGeometry(1.88, 1.88, 0.14, 8),
        new THREE.MeshStandardMaterial({ color: 0x262d36, roughness: 0.8 })
      );
      kick.position.y = 0.07;
      scene.add(kick);
      const deskBody = new THREE.Mesh(new THREE.CylinderGeometry(1.98, 1.98, 0.92, 8), oakDeskMat);
      deskBody.position.y = 0.6;
      deskBody.castShadow = true;
      scene.add(deskBody);
      const deskTop = new THREE.Mesh(
        new THREE.CylinderGeometry(2.08, 2.08, 0.08, 8),
        new THREE.MeshStandardMaterial({ color: 0xf1ece3, roughness: 0.42 })
      );
      deskTop.position.y = 1.09;
      scene.add(deskTop);
      const deskInner = new THREE.Mesh(
        new THREE.CylinderGeometry(1.48, 1.48, 0.04, 8),
        new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.65 })
      );
      deskInner.position.y = 1.12;
      scene.add(deskInner);

      // Standing SHINE Center roll-up banner near entrance left
      const banner = new THREE.Mesh(
        new THREE.PlaneGeometry(0.86, 1.78),
        new THREE.MeshBasicMaterial({ map: makeBannerTexture(THREE), side: THREE.DoubleSide })
      );
      banner.position.set(-2.55, 0.92, 4.35);
      banner.rotation.y = 0.35;
      scene.add(banner);

      for (let i = 0; i < 6; i += 1) {
        const a = ((i * 42 - 195) * Math.PI) / 180;
        const mon = new THREE.Mesh(
          new THREE.BoxGeometry(0.44, 0.26, 0.05),
          new THREE.MeshStandardMaterial({ color: 0x1a262c, emissive: 0x226862, emissiveIntensity: 0.45 })
        );
        mon.position.set(Math.cos(a) * 1.4, 1.24, Math.sin(a) * 1.4);
        mon.rotation.y = -a + Math.PI / 2;
        scene.add(mon);
      }

      // Circular ceiling light ring
      const haloRing = new THREE.Mesh(
        new THREE.RingGeometry(4.2, 4.95, 48),
        new THREE.MeshStandardMaterial({ color: 0xf4f6f5, side: THREE.DoubleSide, roughness: 0.7 })
      );
      haloRing.rotation.x = Math.PI / 2;
      haloRing.position.y = 3.0;
      scene.add(haloRing);

      const ledMat = new THREE.MeshBasicMaterial({ color: 0xffffff });
      for (let i = 0; i < 12; i += 1) {
        const a = (i / 12) * Math.PI * 2;
        const led = new THREE.Mesh(new THREE.CircleGeometry(0.14, 12), ledMat);
        led.rotation.x = Math.PI / 2;
        led.position.set(Math.cos(a) * 4.58, 2.97, Math.sin(a) * 4.58);
        scene.add(led);
      }

      // Brushed metal entrance arch on South side
      const portalZ = R_INNER - 0.05;
      const portalHeader = new THREE.Mesh(new THREE.BoxGeometry(4.4, 0.4, 0.3), metalMat);
      portalHeader.position.set(0, 2.6, portalZ);
      scene.add(portalHeader);
      for (const px of [-2.05, 2.05]) {
        const pillar = new THREE.Mesh(new THREE.BoxGeometry(0.24, 2.75, 0.3), metalMat);
        pillar.position.set(px, 1.375, portalZ);
        scene.add(pillar);
      }

      const wedgeRad = (40 * Math.PI) / 180;
      for (const stop of STOPS) {
        if (!stop.roomKey) continue;
        const aRad = (stop.angleDeg * Math.PI) / 180;
        const roomGroup = new THREE.Group();
        roomGroup.rotation.y = Math.atan2(Math.cos(aRad), Math.sin(aRad));

        const sectorShape = new THREE.Shape();
        const half = wedgeRad * 0.49;
        sectorShape.absarc(0, 0, R_OUTER - 0.08, -half, half, false);
        sectorShape.absarc(0, 0, R_INNER + 0.04, half, -half, true);
        sectorShape.closePath();
        const floorGeo = new THREE.ShapeGeometry(sectorShape, 10);
        floorGeo.rotateX(Math.PI / 2);
        floorGeo.rotateY(Math.PI / 2);
        const floorMesh = new THREE.Mesh(
          floorGeo,
          new THREE.MeshStandardMaterial({ color: stop.floor, roughness: 0.85, side: THREE.DoubleSide })
        );
        floorMesh.position.y = 0.02;
        floorMesh.receiveShadow = true;
        floorMesh.userData = { stopId: stop.id };
        roomGroup.add(floorMesh);
        pickables.push(floorMesh);

        const hlMesh = new THREE.Mesh(
          floorGeo.clone(),
          new THREE.MeshBasicMaterial({ color: stop.accent, transparent: true, opacity: 0.0, side: THREE.DoubleSide })
        );
        hlMesh.position.y = 0.032;
        roomGroup.add(hlMesh);
        roomHighlights.set(stop.id, hlMesh);

        const wallLen = R_OUTER - R_INNER;
        for (const dir of [-1, 1]) {
          const wallHolder = new THREE.Group();
          wallHolder.rotation.y = dir * (wedgeRad * 0.5);
          const partWall = new THREE.Mesh(new THREE.BoxGeometry(0.14, 2.5, wallLen), woodWallMat);
          partWall.position.set(0, 1.25, R_INNER + wallLen * 0.5);
          wallHolder.add(partWall);
          roomGroup.add(wallHolder);
        }

        const outerChord = 2 * R_OUTER * Math.sin(wedgeRad * 0.5) + 0.16;
        const outerWall = new THREE.Mesh(new THREE.BoxGeometry(outerChord, 2.6, 0.18), woodWallMat);
        outerWall.position.set(0, 1.3, R_OUTER * Math.cos(wedgeRad * 0.5));
        roomGroup.add(outerWall);

        const innerZ = R_INNER * Math.cos(wedgeRad * 0.5);
        const innerChord = 2 * R_INNER * Math.sin(wedgeRad * 0.5);
        const wingW = Math.max(0.32, (innerChord - 1.3) * 0.5);
        for (const dir of [-1, 1]) {
          const pane = new THREE.Mesh(new THREE.BoxGeometry(wingW, 2.2, 0.08), glassMat);
          pane.position.set(dir * (0.65 + wingW * 0.5), 1.1, innerZ);
          pane.userData = { stopId: stop.id };
          roomGroup.add(pane);
          pickables.push(pane);
          const mullion = new THREE.Mesh(new THREE.BoxGeometry(0.06, 2.26, 0.1), metalMat);
          mullion.position.set(dir * 0.65, 1.13, innerZ);
          roomGroup.add(mullion);
        }

        const header = new THREE.Mesh(
          new THREE.BoxGeometry(innerChord - 0.06, 0.26, 0.14),
          new THREE.MeshStandardMaterial({ color: stop.accent, roughness: 0.5 })
        );
        header.position.set(0, 2.34, innerZ);
        header.userData = { stopId: stop.id };
        roomGroup.add(header);
        pickables.push(header);

        const signTex = makeSignTexture(THREE, stop.sign, stop.accent);
        const signMat = new THREE.MeshBasicMaterial({ map: signTex });
        const signW = Math.min(innerChord - 0.2, 3.0);
        const signFront = new THREE.Mesh(new THREE.PlaneGeometry(signW, 0.64), signMat);
        signFront.position.set(0, 2.64, innerZ - 0.1);
        signFront.rotation.y = Math.PI;
        signFront.userData = { stopId: stop.id };
        roomGroup.add(signFront);
        pickables.push(signFront);

        const signBack = new THREE.Mesh(new THREE.PlaneGeometry(signW, 0.64), signMat);
        signBack.position.set(0, 2.64, innerZ + 0.1);
        roomGroup.add(signBack);

        addRadialProps(roomGroup, stop);
        scene.add(roomGroup);
      }

      updateHighlights();
    }

    function bindInput(canvas) {
      const raycaster = new THREE.Raycaster();
      const pointer = new THREE.Vector2();
      let dragging = false;
      let moved = false;
      let startX = 0;
      let startY = 0;

      const setPointer = event => {
        const rect = canvas.getBoundingClientRect();
        pointer.x = ((event.clientX - rect.left) / rect.width) * 2 - 1;
        pointer.y = -((event.clientY - rect.top) / rect.height) * 2 + 1;
      };

      canvas.addEventListener('pointerdown', event => {
        dragging = true;
        moved = false;
        startX = event.clientX;
        startY = event.clientY;
        canvas.setPointerCapture?.(event.pointerId);
      });

      canvas.addEventListener('pointermove', event => {
        setPointer(event);
        if (dragging) {
          const dx = event.clientX - startX;
          const dy = event.clientY - startY;
          if (Math.hypot(dx, dy) > 4) moved = true;
          startX = event.clientX;
          startY = event.clientY;
          if (viewMode === 'overview') {
            orbitYaw -= dx * 0.006;
            orbitPitch = Math.max(0.32, Math.min(1.28, orbitPitch + dy * 0.005));
            applyOrbitTarget();
          } else {
            yawOffset -= dx * 0.0045;
            pitchOffset = Math.max(-0.4, Math.min(0.4, pitchOffset - dy * 0.0035));
          }
          return;
        }
        raycaster.setFromCamera(pointer, camera);
        const hit = raycaster.intersectObjects(pickables, false)[0];
        const nextHover = hit?.object.userData.stopId ?? null;
        if (nextHover !== hoverRoomId) {
          hoverRoomId = nextHover;
          canvas.style.cursor = nextHover ? 'pointer' : 'grab';
          updateHighlights();
        }
      });

      canvas.addEventListener('pointerup', event => {
        if (!dragging) return;
        dragging = false;
        if (moved) return;
        setPointer(event);
        raycaster.setFromCamera(pointer, camera);
        const hit = raycaster.intersectObjects(pickables, false)[0];
        if (hit?.object.userData.stopId) goToStop(hit.object.userData.stopId, 'walk');
      });

      canvas.addEventListener('wheel', event => {
        if (viewMode !== 'overview') return;
        event.preventDefault();
        orbitDist = Math.max(12, Math.min(30, orbitDist + event.deltaY * 0.015));
        applyOrbitTarget();
      }, { passive: false });

      canvas.addEventListener('keydown', event => {
        if (['ArrowLeft', 'ArrowRight', 'KeyA', 'KeyD'].includes(event.code)) {
          keys.add(event.code);
          if (viewMode !== 'walk') setViewMode('walk');
          event.preventDefault();
        }
      });
      canvas.addEventListener('keyup', event => keys.delete(event.code));
      canvas.addEventListener('blur', () => keys.clear());
    }

    function animate() {
      if (!active || !renderer) return;
      rafId = requestAnimationFrame(animate);
      if (viewMode === 'walk') {
        if (keys.has('ArrowLeft') || keys.has('KeyA')) yawOffset += 0.03;
        if (keys.has('ArrowRight') || keys.has('KeyD')) yawOffset -= 0.03;
      }
      const ease = reducedMotion ? 1 : 0.1;
      camPos.x += (targetPos.x - camPos.x) * ease;
      camPos.y += (targetPos.y - camPos.y) * ease;
      camPos.z += (targetPos.z - camPos.z) * ease;
      camLook.x += (targetLook.x - camLook.x) * ease;
      camLook.y += (targetLook.y - camLook.y) * ease;
      camLook.z += (targetLook.z - camLook.z) * ease;

      camera.position.set(camPos.x, camPos.y, camPos.z);
      if (viewMode === 'walk') {
        const dx = camLook.x - camPos.x;
        const dz = camLook.z - camPos.z;
        const dist = Math.max(1, Math.hypot(dx, dz));
        const angle = Math.atan2(dx, dz) + yawOffset;
        camera.lookAt(
          camPos.x + Math.sin(angle) * dist,
          Math.max(0.5, Math.min(3.0, camLook.y + pitchOffset * 3)),
          camPos.z + Math.cos(angle) * dist
        );
      } else {
        camera.lookAt(camLook.x, camLook.y, camLook.z);
      }
      renderer.render(scene, camera);
    }

    function resize() {
      if (!renderer || !camera) return;
      const w = stage.clientWidth;
      const h = stage.clientHeight;
      if (w < 2 || h < 2) return;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h, false);
      if (active) renderer.render(scene, camera);
    }

    async function ensureLoaded() {
      if (initialized || loading || failed) return;
      loading = true;
      if (statusEl) statusEl.textContent = '301호 내부 3D 개념 공간을 불러오는 중…';
      try {
        THREE = await import(THREE_CDN);
        renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'low-power' });
        renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
        renderer.toneMapping = THREE.ACESFilmicToneMapping;
        renderer.toneMappingExposure = 1.08;
        renderer.shadowMap.enabled = true;
        renderer.shadowMap.type = THREE.PCFSoftShadowMap;
        renderer.domElement.className = 'tour-canvas';
        renderer.domElement.tabIndex = 0;
        renderer.domElement.setAttribute('aria-label', '301호 샤인센터 원형 내부 개념 공간 3D 화면.');
        stage.replaceChildren(renderer.domElement);
        buildScene();
        bindInput(renderer.domElement);
        resize();
        window.addEventListener('resize', resize);
        if (typeof ResizeObserver === 'function') {
          new ResizeObserver(() => resize()).observe(stage);
        }
        initialized = true;
        if (statusEl) statusEl.textContent = '드래그로 둘러보거나 방을 클릭하세요.';
        if (active) rafId = requestAnimationFrame(animate);
      } catch {
        failed = true;
        if (statusEl) statusEl.textContent = '3D를 불러오지 못했습니다. 위 버튼으로 바로 입장할 수 있습니다.';
      } finally {
        loading = false;
      }
    }

    function setActive(nextActive) {
      active = nextActive;
      if (active) {
        if (!initialized && !failed) ensureLoaded();
        else if (initialized && !failed) {
          resize();
          if (!rafId) rafId = requestAnimationFrame(animate);
        }
      } else {
        cancelAnimationFrame(rafId);
        rafId = 0;
      }
    }

    renderPills();
    updateRoomCard(currentStop);
    viewOverviewBtn?.addEventListener('click', () => setViewMode('overview'));
    viewWalkBtn?.addEventListener('click', () => setViewMode('walk'));

    return { setActive, goToStop, setViewMode };
  }

  window.ShineTour3D = { create: createTour3D };
})();
