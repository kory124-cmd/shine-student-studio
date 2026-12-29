(() => {
  'use strict';

  const DB_NAME = 'shine.student.byoc.v1';
  const STORE_NAME = 'workspace';
  const DOC_KEY = 'custom_library';
  const FALLBACK_KEY = 'shine.student.byoc.fallback.v1';

  const EMPTY_DOC = {
    version: 1,
    customUnits: [],
    customTopics: [],
    customCompares: {},
    deletedSampleIds: [],
    updatedAt: 0
  };

  let currentDoc = cloneJson(EMPTY_DOC);
  let dbPromise = null;

  function cloneJson(obj) {
    return JSON.parse(JSON.stringify(obj));
  }

  function normalizeDoc(raw) {
    if (!raw || typeof raw !== 'object') return cloneJson(EMPTY_DOC);
    return {
      version: 1,
      customUnits: Array.isArray(raw.customUnits) ? raw.customUnits.filter(u => u && u.id && u.shortTitle) : [],
      customTopics: Array.isArray(raw.customTopics) ? raw.customTopics.filter(t => t && t.id && t.title) : [],
      customCompares: raw.customCompares && typeof raw.customCompares === 'object' ? { ...raw.customCompares } : {},
      deletedSampleIds: Array.isArray(raw.deletedSampleIds) ? [...new Set(raw.deletedSampleIds.map(String))] : [],
      updatedAt: Number(raw.updatedAt) || Date.now()
    };
  }

  function openDb() {
    if (dbPromise) return dbPromise;
    dbPromise = new Promise((resolve, reject) => {
      if (!window.indexedDB) {
        reject(new Error('IndexedDB unavailable'));
        return;
      }
      const req = window.indexedDB.open(DB_NAME, 1);
      req.onupgradeneeded = () => {
        const db = req.result;
        if (!db.objectStoreNames.contains(STORE_NAME)) {
          db.createObjectStore(STORE_NAME);
        }
      };
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => reject(req.error || new Error('IndexedDB open failed'));
    });
    return dbPromise;
  }

  async function load() {
    try {
      const db = await openDb();
      const loaded = await new Promise((resolve, reject) => {
        const tx = db.transaction(STORE_NAME, 'readonly');
        const store = tx.objectStore(STORE_NAME);
        const getReq = store.get(DOC_KEY);
        getReq.onsuccess = () => resolve(getReq.result || null);
        getReq.onerror = () => reject(getReq.error);
      });
      if (loaded) {
        currentDoc = normalizeDoc(loaded);
        return currentDoc;
      }
    } catch {
      // Fallback to localStorage below.
    }
    try {
      const raw = window.localStorage.getItem(FALLBACK_KEY);
      if (raw) currentDoc = normalizeDoc(JSON.parse(raw));
    } catch {
      currentDoc = cloneJson(EMPTY_DOC);
    }
    return currentDoc;
  }

  async function save(nextDoc = currentDoc) {
    currentDoc = normalizeDoc({ ...nextDoc, updatedAt: Date.now() });
    try {
      window.localStorage.setItem(FALLBACK_KEY, JSON.stringify(currentDoc));
    } catch {
      // Ignore storage quota restrictions on fallback mirror.
    }
    try {
      const db = await openDb();
      await new Promise((resolve, reject) => {
        const tx = db.transaction(STORE_NAME, 'readwrite');
        const store = tx.objectStore(STORE_NAME);
        const putReq = store.put(currentDoc, DOC_KEY);
        putReq.onsuccess = () => resolve();
        putReq.onerror = () => reject(putReq.error);
      });
    } catch {
      // Fallback mirror already attempted.
    }
    return currentDoc;
  }

  function slugifyId(prefix, text) {
    const base = String(text || '')
      .trim()
      .toLowerCase()
      .replace(/[^a-z0-9가-힣]+/g, '-')
      .replace(/^-+|-+$/g, '')
      .slice(0, 36);
    return prefix + '-' + (base || Date.now().toString(36));
  }

  function ensureUnitForTopic(bridgeData, doc, item) {
    const requestedId = String(item.unitId || '').trim();
    const requestedName = String(item.unitName || '').trim();
    const baseUnits = bridgeData._templateUnits || bridgeData.units || [];

    if (requestedId) {
      const inBase = baseUnits.find(u => u.id === requestedId);
      if (inBase) return inBase.id;
      const inCustom = doc.customUnits.find(u => u.id === requestedId);
      if (inCustom) return inCustom.id;
    }

    if (requestedName) {
      const matchBase = baseUnits.find(u => u.shortTitle === requestedName || u.title === requestedName);
      if (matchBase) return matchBase.id;
      const matchCustom = doc.customUnits.find(u => u.shortTitle === requestedName || u.title === requestedName);
      if (matchCustom) return matchCustom.id;
      const newUnitId = slugifyId('unit', requestedName);
      doc.customUnits.push({
        id: newUnitId,
        shortTitle: requestedName,
        semester: '내 커스텀 단원 · 직접 정리',
        title: requestedName + ' 개념 정리',
        summary: '직접 업로드·작성한 정리 노트를 모아 학습하는 단원입니다.',
        syllabusNote: '질환 검색, 핵심 용어 빈칸 가리기, vs 감별 비교표, 단서 플래시카드가 자동 연동됩니다.'
      });
      return newUnitId;
    }

    return 'clinical-major';
  }

  function applyToBridgeData(bridgeData, doc = currentDoc) {
    if (!bridgeData) return bridgeData;
    if (!bridgeData._templateUnits) {
      bridgeData._templateUnits = cloneJson(bridgeData.units || []);
      bridgeData._templateCompares = cloneJson(bridgeData.compareTables || {});
    }

    const deletedSet = new Set(doc.deletedSampleIds || []);
    const rebuiltUnits = cloneJson(bridgeData._templateUnits).map(unit => ({
      ...unit,
      topics: (unit.topics || []).filter(t => !deletedSet.has(t.id))
    }));

    (doc.customUnits || []).forEach(cUnit => {
      if (!rebuiltUnits.some(u => u.id === cUnit.id)) {
        rebuiltUnits.push({
          ...cloneJson(cUnit),
          tracks: [{ id: 'all', label: '전체' }],
          topics: []
        });
      }
    });

    (doc.customTopics || []).forEach(rawTopic => {
      const topic = cloneJson(rawTopic);
      topic.isCustom = true;
      const targetUnit = rebuiltUnits.find(u => u.id === topic.unitId) || rebuiltUnits.find(u => u.id === 'clinical-major') || rebuiltUnits[0];
      if (!targetUnit) return;
      const existingIdx = targetUnit.topics.findIndex(t => t.id === topic.id);
      if (existingIdx >= 0) targetUnit.topics[existingIdx] = topic;
      else targetUnit.topics.push(topic);
    });

    rebuiltUnits.forEach(unit => {
      const trackMap = new Map();
      unit.topics.forEach(t => {
        const trId = t.track || 'custom';
        const trLabel = t.trackLabel || '내 정리';
        if (!trackMap.has(trId)) trackMap.set(trId, trLabel);
      });
      unit.tracks = [
        { id: 'all', label: '전체' },
        ...[...trackMap.entries()].map(([id, label]) => ({ id, label }))
      ];
    });

    bridgeData.units = rebuiltUnits;
    bridgeData.compareTables = {
      ...cloneJson(bridgeData._templateCompares),
      ...cloneJson(doc.customCompares || {})
    };
    return bridgeData;
  }

  function upsertTopics(bridgeData, incomingItems, duplicateMode = 'overwrite') {
    const doc = cloneJson(currentDoc);
    let added = 0;
    let updated = 0;
    let firstUnitId = null;
    let firstTopicId = null;

    (incomingItems || []).forEach(entry => {
      const unitId = ensureUnitForTopic(bridgeData, doc, entry);
      const cleanTitle = String(entry.title || '').trim();
      if (!cleanTitle) return;

      const existingIdx = doc.customTopics.findIndex(t =>
        (entry.id && t.id === entry.id) ||
        (duplicateMode === 'overwrite' && t.unitId === unitId && t.title.toLowerCase() === cleanTitle.toLowerCase())
      );

      const topicId = existingIdx >= 0
        ? doc.customTopics[existingIdx].id
        : (entry.id && !doc.customTopics.some(t => t.id === entry.id)
          ? entry.id
          : slugifyId('note', cleanTitle) + '-' + Math.random().toString(36).slice(2, 6));

      let compareId = entry.compareId || null;
      if (entry.compareTable && entry.compareTable.columns?.length && entry.compareTable.rows?.length) {
        compareId = compareId || ('cmp-' + topicId);
        doc.customCompares[compareId] = {
          title: entry.compareTable.title || (cleanTitle + ' 감별 비교'),
          columns: entry.compareTable.columns,
          linkedTopicIds: [topicId],
          rows: entry.compareTable.rows
        };
      }

      const trackLabel = String(entry.trackLabel || entry.track || '내 정리').trim() || '내 정리';
      const trackId = slugifyId('tr', trackLabel);

      const topicObj = {
        id: topicId,
        unitId,
        isCustom: true,
        track: trackId,
        trackLabel,
        kind: entry.options?.length >= 2 ? 'quiz' : 'recall',
        title: cleanTitle,
        compareId,
        foundations: entry.foundations?.length ? entry.foundations : ['내 정리'],
        nextLink: String(entry.nextLink || '내 전공 정리 노트').trim(),
        clues: Array.isArray(entry.clues) && entry.clues.length ? entry.clues : [cleanTitle + ' 핵심 기전·사정·간호 포인트를 떠올려 보세요.'],
        studyNote: {
          normal: String(entry.studyNote?.normal || '정상 구조·생리 메모를 추가해 보세요.').trim(),
          mechanism: String(entry.studyNote?.mechanism || '병태 기전 메모를 추가해 보세요.').trim(),
          assessment: String(entry.studyNote?.assessment || '주요 증상·사정 단서를 추가해 보세요.').trim(),
          treatment: String(entry.studyNote?.treatment || '치료·약물 포인트를 추가해 보세요.').trim(),
          nursing: String(entry.studyNote?.nursing || '핵심 간호중재를 추가해 보세요.').trim()
        },
        keywords: Array.isArray(entry.keywords) ? entry.keywords.filter(Boolean) : [],
        mistakeTip: String(entry.mistakeTip || '헷갈리기 쉬운 감별 포인트나 투약 금기를 한 줄로 적어 두세요.').trim(),
        prompt: String(entry.prompt || (cleanTitle + '의 핵심 병태 기전, 대표 증상, 우선 간호중재를 스스로 인출해 보세요.')).trim(),
        takeaway: String(entry.takeaway || (cleanTitle + ' 핵심 요약을 확인하고 빈칸 가리기로 재점검하세요.')).trim(),
        options: entry.options?.length >= 2 ? entry.options : undefined,
        points: Array.isArray(entry.points) && entry.points.length ? entry.points : undefined,
        updatedAt: Date.now()
      };

      if (existingIdx >= 0) {
        doc.customTopics[existingIdx] = topicObj;
        updated += 1;
      } else {
        doc.customTopics.push(topicObj);
        added += 1;
      }

      if (!firstTopicId) {
        firstUnitId = unitId;
        firstTopicId = topicId;
      }
    });

    currentDoc = normalizeDoc({ ...doc, updatedAt: Date.now() });
    applyToBridgeData(bridgeData, currentDoc);
    const savedPromise = save(currentDoc);
    return { added, updated, firstUnitId, firstTopicId, savedPromise };
  }

  function deleteTopic(bridgeData, topicId) {
    const doc = cloneJson(currentDoc);
    const isTemplateSample = (bridgeData._templateUnits || []).some(u => (u.topics || []).some(t => t.id === topicId));
    if (isTemplateSample) {
      if (!doc.deletedSampleIds.includes(topicId)) doc.deletedSampleIds.push(topicId);
    }
    const target = doc.customTopics.find(t => t.id === topicId);
    if (target?.compareId && doc.customCompares[target.compareId]) {
      delete doc.customCompares[target.compareId];
    }
    doc.customTopics = doc.customTopics.filter(t => t.id !== topicId);
    currentDoc = normalizeDoc({ ...doc, updatedAt: Date.now() });
    applyToBridgeData(bridgeData, currentDoc);
    return save(currentDoc);
  }

  function restoreSamples(bridgeData) {
    const doc = cloneJson(currentDoc);
    doc.deletedSampleIds = [];
    currentDoc = normalizeDoc({ ...doc, updatedAt: Date.now() });
    applyToBridgeData(bridgeData, currentDoc);
    return save(currentDoc);
  }

  function exportFullBackup() {
    const readLs = key => {
      try {
        const raw = window.localStorage.getItem(key);
        return raw ? JSON.parse(raw) : null;
      } catch {
        return null;
      }
    };
    return {
      format: 'shine-student-backup-v1',
      exportedAt: new Date().toISOString(),
      library: cloneJson(currentDoc),
      bridgeState: readLs('shine.bridge.v1'),
      history: readLs('shine.history.v1'),
      avatar: readLs('shine.avatar.v1'),
      debriefSeat: window.localStorage.getItem('shine.debriefSeat.v1') || 'center'
    };
  }

  async function importFullBackup(bridgeData, payload) {
    if (!payload || typeof payload !== 'object' || payload.format !== 'shine-student-backup-v1') {
      throw new Error('유효한 SHINE 백업(.json) 파일이 아닙니다.');
    }
    await save(normalizeDoc(payload.library));
    try {
      if (payload.bridgeState) window.localStorage.setItem('shine.bridge.v1', JSON.stringify(payload.bridgeState));
      if (Array.isArray(payload.history)) window.localStorage.setItem('shine.history.v1', JSON.stringify(payload.history));
      if (payload.avatar) window.localStorage.setItem('shine.avatar.v1', JSON.stringify(payload.avatar));
      if (payload.debriefSeat) window.localStorage.setItem('shine.debriefSeat.v1', String(payload.debriefSeat));
    } catch {
      // Ignore restricted storage errors.
    }
    applyToBridgeData(bridgeData, currentDoc);
    return currentDoc;
  }

  window.ShineLocalDB = Object.freeze({
    load,
    save,
    getDoc: () => cloneJson(currentDoc),
    applyToBridgeData,
    upsertTopics,
    deleteTopic,
    restoreSamples,
    exportFullBackup,
    importFullBackup
  });
})();
