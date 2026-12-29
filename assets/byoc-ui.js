(() => {
  'use strict';

  const el = id => document.getElementById(id);

  function downloadBlob(filename, content, mime = 'text/plain;charset=utf-8') {
    const blob = new Blob([content], { type: mime });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    document.body.append(a);
    a.click();
    a.remove();
    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
  }

  function init(ctx) {
    const {
      bridgeData,
      getActiveUnit,
      getActiveTopic,
      getBridgeTrack,
      onLibraryChanged,
      onFullBackupRestored
    } = ctx;

    const localDb = window.ShineLocalDB;
    const importer = window.ShineNoteImporter;
    if (!localDb || !importer) return;

    let pendingImportPayload = null; // { kind: 'topics', items } | { kind: 'backup', backup }
    let editingTopicId = null;
    let lastFocusedTextarea = null;
    let deleteConfirmPending = false;
    let deleteConfirmTimer = 0;

    function clearDeleteConfirm() {
      deleteConfirmPending = false;
      window.clearTimeout(deleteConfirmTimer);
      const btn = el('byoc-delete-topic');
      if (btn) {
        btn.textContent = '삭제';
        btn.dataset.confirm = 'false';
      }
    }

    function populateUnitSelect(selectEl, preferredUnitId) {
      if (!selectEl) return;
      const units = bridgeData.units || [];
      selectEl.replaceChildren(...units.map(u => {
        const opt = document.createElement('option');
        opt.value = u.id;
        opt.textContent = u.shortTitle;
        if (u.id === preferredUnitId) opt.selected = true;
        return opt;
      }));
    }

    function openImportModal() {
      pendingImportPayload = null;
      const activeUnit = getActiveUnit();
      const defaultUnitId = activeUnit?.id && activeUnit.id !== 'starter-samples' ? activeUnit.id : 'clinical-major';
      populateUnitSelect(el('import-unit-select'), defaultUnitId);
      if (el('import-file-input')) el('import-file-input').value = '';
      if (el('import-paste-textarea')) el('import-paste-textarea').value = '';
      if (el('import-preview-box')) el('import-preview-box').hidden = true;
      if (el('import-confirm-btn')) {
        el('import-confirm-btn').disabled = true;
        el('import-confirm-btn').textContent = '이 기기에 저장하기';
      }
      el('import-modal').hidden = false;
      document.body.classList.add('is-modal-open');
    }

    function closeImportModal() {
      if (!el('import-modal')) return;
      el('import-modal').hidden = true;
      document.body.classList.remove('is-modal-open');
    }

    function showImportPreview(payload) {
      pendingImportPayload = payload;
      const box = el('import-preview-box');
      const summary = el('import-preview-summary');
      const list = el('import-preview-list');
      const confirmBtn = el('import-confirm-btn');
      if (!box || !summary || !list || !confirmBtn) return;

      box.hidden = false;
      if (payload.kind === 'backup') {
        const count = payload.backup?.library?.customTopics?.length ?? 0;
        summary.textContent = '통합 백업(.json) 인식됨 · 내 정리 노트 ' + count + '개 및 진도·캐릭터·디브리핑 설정 복원 가능';
        list.replaceChildren();
        confirmBtn.disabled = false;
        confirmBtn.textContent = '백업 전체 복원하기';
        return;
      }

      const items = payload.items || [];
      if (!items.length) {
        summary.textContent = '인식된 질환·개념 노트가 없습니다. 양식(# 제목 또는 CSV 헤더)을 확인해 주세요.';
        list.replaceChildren();
        confirmBtn.disabled = true;
        confirmBtn.textContent = '이 기기에 저장하기';
        return;
      }

      const kwCount = items.reduce((acc, it) => acc + (it.keywords?.length || 0), 0);
      const cmpCount = items.filter(it => Boolean(it.compareTable)).length;
      summary.textContent = '총 ' + items.length + '개 노트 인식됨 · 빈칸 핵심 용어 ' + kwCount + '개' + (cmpCount ? ' · vs 비교표 ' + cmpCount + '개' : '');
      list.replaceChildren(...items.slice(0, 12).map(it => {
        const li = document.createElement('li');
        li.textContent = it.title + (it.unitName ? ' (' + it.unitName + ')' : '');
        return li;
      }));
      confirmBtn.disabled = false;
      confirmBtn.textContent = items.length + '개 노트 저장하기';
    }

    async function handleFilesSelected(fileList) {
      const files = [...(fileList || [])];
      if (!files.length) return;
      const defaultUnitId = el('import-unit-select')?.value || 'clinical-major';
      const collected = [];

      for (const file of files) {
        const text = await file.text();
        const lower = file.name.toLowerCase();
        if (lower.endsWith('.json')) {
          try {
            const parsed = JSON.parse(text);
            if (parsed && parsed.format === 'shine-student-backup-v1') {
              showImportPreview({ kind: 'backup', backup: parsed });
              return;
            }
            if (Array.isArray(parsed)) {
              collected.push(...parsed);
            }
          } catch {
            // Invalid JSON handled by empty preview below.
          }
        } else if (lower.endsWith('.csv')) {
          collected.push(...importer.parseCsv(text, defaultUnitId));
        } else {
          collected.push(...importer.parseMarkdown(text, defaultUnitId));
        }
      }
      showImportPreview({ kind: 'topics', items: collected });
    }

    function openEditorModal(topicToEdit = null) {
      const activeUnit = getActiveUnit();
      const preferredUnit = topicToEdit
        ? (topicToEdit.unitId || activeUnit?.id || 'clinical-major')
        : (activeUnit?.id && activeUnit.id !== 'starter-samples' ? activeUnit.id : 'clinical-major');

      editingTopicId = topicToEdit && !topicToEdit.isSample ? topicToEdit.id : null;
      populateUnitSelect(el('editor-unit-select'), preferredUnit);
      el('editor-new-unit').value = '';
      el('editor-modal-title').textContent = topicToEdit
        ? (topicToEdit.isSample ? '예시 카드를 내 노트로 복제·수정' : '내 질환 · 개념 노트 편집')
        : '내 질환 · 개념 노트 작성';

      el('editor-track').value = topicToEdit ? (topicToEdit.isSample ? '내 정리' : (topicToEdit.trackLabel || '')) : '';
      el('editor-nextlink').value = topicToEdit?.nextLink || '';
      el('editor-title').value = topicToEdit ? topicToEdit.title.replace(/^\[예시\]\s*/, '') : '';
      el('editor-normal').value = topicToEdit?.studyNote?.normal || '';
      el('editor-mechanism').value = topicToEdit?.studyNote?.mechanism || '';
      el('editor-assessment').value = topicToEdit?.studyNote?.assessment || '';
      el('editor-treatment').value = topicToEdit?.studyNote?.treatment || '';
      el('editor-nursing').value = topicToEdit?.studyNote?.nursing || '';
      el('editor-keywords').value = (topicToEdit?.keywords || []).join(', ');
      el('editor-clues').value = (topicToEdit?.clues || []).join('\n');

      const existingCmp = topicToEdit?.compareId ? bridgeData.compareTables?.[topicToEdit.compareId] : null;
      el('editor-compare').value = existingCmp ? importer.formatCompareTableToMarkdown(existingCmp) : '';
      el('editor-mistake').value = topicToEdit?.mistakeTip || '';
      el('editor-prompt').value = topicToEdit?.prompt || '';
      el('editor-takeaway').value = topicToEdit?.takeaway || '';
      if (el('editor-extra-drawer')) {
        el('editor-extra-drawer').open = Boolean(existingCmp || topicToEdit?.clues?.length);
      }
      if (el('editor-error-msg')) el('editor-error-msg').hidden = true;

      el('editor-modal').hidden = false;
      document.body.classList.add('is-modal-open');
      el('editor-title')?.focus();
    }

    function closeEditorModal() {
      if (!el('editor-modal')) return;
      el('editor-modal').hidden = true;
      document.body.classList.remove('is-modal-open');
    }

    async function saveEditorForm() {
      const titleRaw = el('editor-title')?.value?.trim();
      if (!titleRaw) {
        const err = el('editor-error-msg');
        if (err) {
          err.textContent = '질환·주제 제목을 입력해 주세요.';
          err.hidden = false;
        }
        el('editor-title')?.focus();
        return;
      }

      const kwSet = new Set(
        String(el('editor-keywords')?.value || '')
          .split(/[,;]/)
          .map(s => s.trim())
          .filter(Boolean)
      );

      const studyNote = {
        normal: importer.extractInlineKeywords(el('editor-normal')?.value || '', kwSet),
        mechanism: importer.extractInlineKeywords(el('editor-mechanism')?.value || '', kwSet),
        assessment: importer.extractInlineKeywords(el('editor-assessment')?.value || '', kwSet),
        treatment: importer.extractInlineKeywords(el('editor-treatment')?.value || '', kwSet),
        nursing: importer.extractInlineKeywords(el('editor-nursing')?.value || '', kwSet)
      };

      const cleanTitle = importer.extractInlineKeywords(titleRaw, kwSet);
      const rawClues = String(el('editor-clues')?.value || '')
        .split('\n')
        .map(l => l.replace(/^[-*•]\s*/, '').trim())
        .filter(Boolean)
        .map(l => importer.extractInlineKeywords(l, kwSet));

      const compareText = el('editor-compare')?.value?.trim() || '';
      const compareTable = compareText ? importer.parsePipeTable(compareText, cleanTitle + ' 감별 비교') : null;

      const newUnitName = el('editor-new-unit')?.value?.trim() || '';
      const selectedUnitId = el('editor-unit-select')?.value || 'clinical-major';

      const entry = {
        id: editingTopicId || undefined,
        unitId: newUnitName ? '' : selectedUnitId,
        unitName: newUnitName,
        trackLabel: el('editor-track')?.value?.trim() || '내 정리',
        nextLink: el('editor-nextlink')?.value?.trim() || '내 전공 정리 노트',
        title: cleanTitle,
        studyNote,
        keywords: [...kwSet],
        clues: rawClues.length ? rawClues : importer.buildAutoClues(studyNote, cleanTitle),
        compareTable,
        mistakeTip: importer.extractInlineKeywords(el('editor-mistake')?.value || '', kwSet),
        prompt: importer.extractInlineKeywords(el('editor-prompt')?.value || '', kwSet),
        takeaway: importer.extractInlineKeywords(el('editor-takeaway')?.value || '', kwSet) || studyNote.nursing || studyNote.mechanism
      };

      const result = localDb.upsertTopics(bridgeData, [entry], 'overwrite');
      closeEditorModal();
      onLibraryChanged({ unitId: result.firstUnitId, topicId: result.firstTopicId });
      await result.savedPromise;
    }

    function syncEmptyAndCardState() {
      clearDeleteConfirm();
      const activeUnit = getActiveUnit();
      const track = getBridgeTrack();
      const hasSamplesDeleted = (localDb.getDoc().deletedSampleIds || []).length > 0;
      const isWeakEmpty = track === 'weak' && (activeUnit?.topics?.length || 0) > 0;

      if (el('bridge-empty-title')) {
        el('bridge-empty-title').textContent = isWeakEmpty
          ? '선택한 필터에 해당하는 노트가 없습니다'
          : '이 단원에 아직 등록된 내 정리 노트가 없습니다';
      }
      if (el('bridge-empty-desc')) {
        el('bridge-empty-desc').textContent = isWeakEmpty
          ? '애매함이나 다시 보기로 표시한 카드가 없습니다. 전체 보기로 돌아가 계속 학습할 수 있습니다.'
          : '본인이 정리한 마크다운(.md)·표(.csv) 파일을 업로드하거나 웹에서 직접 첫 질환 카드를 작성해 보세요.';
      }
      if (el('bridge-show-all')) el('bridge-show-all').hidden = !isWeakEmpty;
      if (el('empty-open-import')) el('empty-open-import').hidden = isWeakEmpty;
      if (el('empty-open-editor')) el('empty-open-editor').hidden = isWeakEmpty;
      if (el('empty-restore-samples')) {
        el('empty-restore-samples').hidden = isWeakEmpty || !hasSamplesDeleted;
      }
    }

    // Wire buttons & events
    el('open-import-modal')?.addEventListener('click', openImportModal);
    el('roadmap-open-import')?.addEventListener('click', openImportModal);
    el('empty-open-import')?.addEventListener('click', openImportModal);
    el('import-close-btn')?.addEventListener('click', closeImportModal);
    el('import-cancel-btn')?.addEventListener('click', closeImportModal);
    el('import-modal')?.addEventListener('click', e => { if (e.target === el('import-modal')) closeImportModal(); });

    el('import-file-input')?.addEventListener('change', e => handleFilesSelected(e.target.files));
    const dropzone = el('import-dropzone');
    if (dropzone) {
      dropzone.addEventListener('dragover', e => { e.preventDefault(); dropzone.dataset.drag = 'true'; });
      dropzone.addEventListener('dragleave', () => { dropzone.dataset.drag = 'false'; });
      dropzone.addEventListener('drop', e => {
        e.preventDefault();
        dropzone.dataset.drag = 'false';
        handleFilesSelected(e.dataTransfer?.files);
      });
    }

    el('import-parse-paste-btn')?.addEventListener('click', () => {
      const raw = el('import-paste-textarea')?.value || '';
      const defaultUnitId = el('import-unit-select')?.value || 'clinical-major';
      const items = importer.parseMarkdown(raw, defaultUnitId);
      showImportPreview({ kind: 'topics', items });
    });

    el('import-confirm-btn')?.addEventListener('click', async () => {
      if (!pendingImportPayload) return;
      if (pendingImportPayload.kind === 'backup') {
        await localDb.importFullBackup(bridgeData, pendingImportPayload.backup);
        closeImportModal();
        onFullBackupRestored();
        return;
      }
      const defaultUnitId = el('import-unit-select')?.value || 'clinical-major';
      const dupMode = el('import-dup-mode')?.value || 'overwrite';
      const adjusted = (pendingImportPayload.items || []).map(it => ({
        ...it,
        unitId: it.unitName ? '' : (it.unitId || defaultUnitId)
      }));
      const res = localDb.upsertTopics(bridgeData, adjusted, dupMode);
      closeImportModal();
      onLibraryChanged({ unitId: res.firstUnitId, topicId: res.firstTopicId });
      await res.savedPromise;
    });

    const dlMd = () => downloadBlob('shine-study-template.md', importer.getMarkdownTemplate(), 'text/markdown;charset=utf-8');
    const dlCsv = () => downloadBlob('shine-study-template.csv', importer.getCsvTemplate(), 'text/csv;charset=utf-8');
    el('download-md-template')?.addEventListener('click', dlMd);
    el('modal-dl-md')?.addEventListener('click', dlMd);
    el('modal-dl-csv')?.addEventListener('click', dlCsv);

    const GPT_CONVERT_PROMPT = [
      '너는 「SHINE 간호 스튜디오」 업로드용 마크다운(.md) 변환 도우미다.',
      '내가 첨부하거나 붙여 넣는 본인 정리 노트(줄글·굿노트·노션·이미지 슬라이드)를 아래 SHINE 표준 5단 마크다운 코드블록으로만 변환해 줘.',
      '',
      '[변환 규칙]',
      '1. 입력 자료의 텍스트뿐 아니라 이미지·도표·모식도·화살표 안의 라벨과 수치도 모두 읽어 빠짐없이 반영한다.',
      '2. 근거 없는 사실·수치·약물 용량은 지어내지 말고, 자료에 없는 항목은 "자료에 미기재"로 표시한다.',
      '3. 임상 질환뿐 아니라 생물학·인체구조·생리학 등 기초과학 필기도 억지로 질환명을 붙이지 말고 [1·2학년 기초간호과학] 단원 아래에 개념·구조·기전·응용 포인트 중심으로 자연스럽게 5단 구조화한다.',
      '4. 시험에 나올 핵심 용어 3~6개는 {{핵심용어}}처럼 중괄호 두 개로 감싸 빈칸 가리기가 자동 적용되게 한다.',
      '5. 각 항목의 세부 내용은 슬래시( / ) 또는 불릿(-)으로 짧게 나눈다.',
      '6. 두 개념·질환을 대조할 내용이 있으면 "## vs 감별 비교표"에 마크다운 표로 정리한다.',
      '7. 주제가 여러 개면 각 주제를 --- 프론트매터부터 반복해 하나의 코드블록에 출력한다.',
      '',
      '[출력 양식]',
      '```markdown',
      '---',
      'unit: 1·2학년 기초간호과학 | 3학년 임상전공 (성인·아동·노인·여성) | 4학년 통합 · 소통·정보·지역·정신 | 또는 새 단원명',
      'track: 세부 계통·영역 태그',
      'course: 관련 교과목명',
      'keywords: 핵심용어1, 핵심용어2, 핵심용어3',
      '---',
      '',
      '# 질환 또는 개념 제목',
      '',
      '## 핵심 단서',
      '- 제목을 가리고 떠올릴 수 있는 핵심 단서 1',
      '- 핵심 단서 2',
      '- 핵심 단서 3',
      '',
      '## 1. 정상 구조 · 생리',
      '핵심 내용 ({{핵심용어}} 포함)',
      '',
      '## 2. 질환 · 병태 기전',
      '원인 → 변화 → 결과 흐름 / 세부 포인트',
      '',
      '## 3. 주요 증상 · 사정 단서',
      '대표 증상·특징 / 주요 검사·수치',
      '',
      '## 4. 치료 · 주요 약물 및 주의',
      '핵심 치료·약물 / 부작용·금기 (기초과학은 응용·연결 포인트)',
      '',
      '## 5. 핵심 간호중재 · 안전 포인트',
      '우선 중재·주의사항·환자 교육 (기초과학은 핵심 암기·연결 요약)',
      '',
      '## vs 감별 비교표',
      '| 구분 | 개념 A | 개념 B |',
      '| --- | --- | --- |',
      '| 핵심 특징 | 내용 1 | 내용 2 |',
      '',
      '## 단골 실수 체크',
      '자주 헷갈리는 포인트 1줄',
      '',
      '## 임상 확인 문항',
      'Q: 스스로 점검할 질문',
      'A: 핵심 근거 1줄',
      '```',
      '',
      '이제 아래 내 필기를 위 양식으로 변환해 줘:'
    ].join('\n');

    el('copy-gpt-prompt-btn')?.addEventListener('click', async () => {
      const status = el('gpt-copy-status');
      try {
        await navigator.clipboard.writeText(GPT_CONVERT_PROMPT);
        if (status) status.textContent = '복사됨 ✓';
      } catch {
        if (status) status.textContent = '복사 권한을 확인해 주세요';
      }
      window.setTimeout(() => {
        if (status) status.textContent = '';
      }, 3000);
    });

    el('export-json-backup')?.addEventListener('click', () => {
      const data = localDb.exportFullBackup();
      downloadBlob('shine-student-backup.json', JSON.stringify(data, null, 2), 'application/json;charset=utf-8');
    });

    el('open-editor-modal')?.addEventListener('click', () => openEditorModal(null));
    el('empty-open-editor')?.addEventListener('click', () => openEditorModal(null));
    el('editor-close-btn')?.addEventListener('click', closeEditorModal);
    el('editor-cancel-btn')?.addEventListener('click', closeEditorModal);
    el('editor-modal')?.addEventListener('click', e => { if (e.target === el('editor-modal')) closeEditorModal(); });
    el('editor-save-btn')?.addEventListener('click', saveEditorForm);

    ['editor-normal', 'editor-mechanism', 'editor-assessment', 'editor-treatment', 'editor-nursing'].forEach(id => {
      el(id)?.addEventListener('focus', e => { lastFocusedTextarea = e.target; });
    });

    el('editor-wrap-blank')?.addEventListener('click', () => {
      const ta = lastFocusedTextarea || el('editor-mechanism');
      if (!ta) return;
      const start = ta.selectionStart ?? 0;
      const end = ta.selectionEnd ?? 0;
      if (end > start) {
        const selected = ta.value.slice(start, end).trim();
        if (selected && !selected.startsWith('{{')) {
          ta.value = ta.value.slice(0, start) + '{{' + selected + '}}' + ta.value.slice(end);
        }
      } else {
        ta.value = (ta.value ? ta.value + ' ' : '') + '{{핵심용어}}';
      }
      ta.focus();
    });

    el('editor-insert-table-tpl')?.addEventListener('click', () => {
      const ta = el('editor-compare');
      if (!ta) return;
      if (!ta.value.trim()) {
        ta.value = '| 구분 | 질환 A | 질환 B |\n| --- | --- | --- |\n| 핵심 기전 | 비교 내용 1 | 비교 내용 2 |\n| 대표 증상 | 비교 내용 3 | 비교 내용 4 |';
      }
      ta.focus();
    });

    el('byoc-edit-topic')?.addEventListener('click', () => {
      const topic = getActiveTopic();
      if (topic) openEditorModal(topic);
    });

    el('byoc-delete-topic')?.addEventListener('click', async () => {
      const topic = getActiveTopic();
      if (!topic) return;
      const btn = el('byoc-delete-topic');
      if (!deleteConfirmPending) {
        deleteConfirmPending = true;
        if (btn) {
          btn.textContent = '한 번 더 눌러 삭제';
          btn.dataset.confirm = 'true';
        }
        window.clearTimeout(deleteConfirmTimer);
        deleteConfirmTimer = window.setTimeout(clearDeleteConfirm, 4000);
        return;
      }
      clearDeleteConfirm();
      const curUnitId = getActiveUnit()?.id;
      const saveP = localDb.deleteTopic(bridgeData, topic.id);
      onLibraryChanged({ unitId: curUnitId, topicId: null });
      await saveP;
    });

    el('empty-restore-samples')?.addEventListener('click', async () => {
      const saveP = localDb.restoreSamples(bridgeData);
      onLibraryChanged({ unitId: 'starter-samples', topicId: 'sample-vital-bp' });
      await saveP;
    });

    document.addEventListener('keydown', e => {
      if (e.key === 'Escape') {
        if (el('import-modal') && !el('import-modal').hidden) closeImportModal();
        if (el('editor-modal') && !el('editor-modal').hidden) closeEditorModal();
      }
    });

    return { syncEmptyAndCardState };
  }

  window.ShineByocUI = Object.freeze({ init });
})();
