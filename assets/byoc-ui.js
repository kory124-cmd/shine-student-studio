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
