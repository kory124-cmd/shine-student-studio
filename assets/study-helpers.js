(() => {
  'use strict';

  function appendStudyTextWithBlanks(container, text, keywords, blankEnabled) {
    const sorted = [...(keywords ?? [])].filter(Boolean).sort((a, b) => b.length - a.length);
    const tokens = [...sorted.map(k => k.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')), '→'];
    const regex = new RegExp('(' + tokens.join('|') + ')', 'g');
    const parts = String(text ?? '').split(regex);
    parts.forEach(part => {
      if (!part) return;
      if (part === '→') {
        const arrow = document.createElement('span');
        arrow.className = 'study-arrow';
        arrow.textContent = '→';
        container.append(arrow);
      } else if (sorted.includes(part)) {
        if (blankEnabled) {
          const blankBtn = document.createElement('button');
          blankBtn.type = 'button';
          blankBtn.className = 'blank-term';
          blankBtn.dataset.revealed = 'false';
          blankBtn.textContent = part;
          blankBtn.setAttribute('aria-label', '가려진 핵심 용어 보기');
          blankBtn.addEventListener('click', () => {
            const next = blankBtn.dataset.revealed !== 'true';
            blankBtn.dataset.revealed = String(next);
          });
          container.append(blankBtn);
        } else {
          const mark = document.createElement('mark');
          mark.className = 'study-kw';
          mark.textContent = part;
          container.append(mark);
        }
      } else {
        container.append(document.createTextNode(part));
      }
    });
  }

  function renderStudyNoteBody(block, content, keywords, blankEnabled) {
    const segments = String(content ?? '')
      .split(/\s+\/\s+/)
      .map(s => s.trim())
      .filter(Boolean);
    if (segments.length <= 1) {
      const p = document.createElement('p');
      p.className = 'study-note-prose';
      appendStudyTextWithBlanks(p, segments[0] ?? '', keywords, blankEnabled);
      block.append(p);
      return;
    }
    const ul = document.createElement('ul');
    ul.className = 'study-note-bullets';
    segments.forEach(seg => {
      const li = document.createElement('li');
      const colonIdx = seg.indexOf(': ');
      if (colonIdx > 0 && colonIdx <= 18 && !/[()→]/.test(seg.slice(0, colonIdx))) {
        const lead = document.createElement('strong');
        lead.className = 'study-lead-label';
        lead.textContent = seg.slice(0, colonIdx);
        li.append(lead);
        appendStudyTextWithBlanks(li, seg.slice(colonIdx + 2), keywords, blankEnabled);
      } else {
        appendStudyTextWithBlanks(li, seg, keywords, blankEnabled);
      }
      ul.append(li);
    });
    block.append(ul);
  }

  function searchTopics(units, rawQuery) {
    const q = String(rawQuery || '').trim().toLowerCase();
    if (!q || !Array.isArray(units)) return [];
    const results = [];
    for (const unit of units) {
      for (const topic of unit.topics || []) {
        let score = 0;
        let hint = '';
        if (topic.title.toLowerCase().includes(q)) {
          score = 4;
          hint = unit.shortTitle;
        } else if ((topic.keywords || []).some(k => k.toLowerCase().includes(q))) {
          score = 3;
          const kw = topic.keywords.find(k => k.toLowerCase().includes(q));
          hint = '핵심어 · ' + kw;
        } else if ((topic.clues || []).some(c => c.toLowerCase().includes(q))) {
          score = 2;
          const clue = topic.clues.find(c => c.toLowerCase().includes(q));
          hint = clue.length > 42 ? clue.slice(0, 42) + '…' : clue;
        } else {
          const noteFields = [
            ['생리', topic.studyNote?.normal],
            ['기전', topic.studyNote?.mechanism],
            ['증상·사정', topic.studyNote?.assessment],
            ['치료·약물', topic.studyNote?.treatment],
            ['간호중재', topic.studyNote?.nursing],
            ['실수 체크', topic.mistakeTip],
            ['요약', topic.takeaway],
            ['연계', topic.nextLink]
          ];
          const hit = noteFields.find(([, val]) => String(val || '').toLowerCase().includes(q));
          if (hit) {
            score = 1;
            hint = hit[0] + ' 일치 · ' + unit.shortTitle;
          }
        }
        if (score > 0) results.push({ unit, topic, score, hint });
      }
    }
    results.sort((a, b) => b.score - a.score);
    return results;
  }

  function renderCompareTableDom(tableEl, tableData) {
    if (!tableEl || !tableData) return;
    const thead = document.createElement('thead');
    const headRow = document.createElement('tr');
    (tableData.columns || []).forEach(col => {
      const th = document.createElement('th');
      th.scope = 'col';
      th.textContent = col;
      headRow.append(th);
    });
    thead.append(headRow);

    const tbody = document.createElement('tbody');
    (tableData.rows || []).forEach(row => {
      const tr = document.createElement('tr');
      row.forEach((cell, cellIdx) => {
        const node = document.createElement(cellIdx === 0 ? 'th' : 'td');
        if (cellIdx === 0) node.scope = 'row';
        node.textContent = cell;
        tr.append(node);
      });
      tbody.append(tr);
    });
    tableEl.replaceChildren(thead, tbody);
  }

  function buildDebriefMarkdown(result, { rooms, cases, checks }) {
    if (!result) return '';
    const selected = cases[result.scenarioKey];
    const doneCount = checks.filter(([, done]) => done).length;
    const modeLabel = result.modeUsed === 'selfcheck' ? '자가점검 모드' : '연습 모드';
    const lines = [
      '# [SHINE 간호 스튜디오 · 실습 디브리핑]',
      '- 사례: ' + rooms[result.room].name + ' · ' + selected.title,
      '- 요약: 실습 목표 ' + doneCount + ' / ' + checks.length + ' 확인 · ' + modeLabel + ' · 소요 시간 ' + (result.elapsed ?? '00:00'),
      '',
      '## 행동 기록',
      ...(result.log || []).map(item => '- ' + item.time + ' ' + item.label)
    ];
    const plus = String(result.reflectionPlus ?? '').trim();
    const delta = String(result.reflectionDelta ?? '').trim();
    if (plus) lines.push('', '## Plus (이번에 잘한 점)', plus);
    if (delta) lines.push('', '## Delta (다음 대면 실습에서 보완할 점)', delta);
    if (selected.handsOn?.tips?.length) {
      lines.push('', '## 다음 대면 실습 손으로 확인할 포인트 (' + selected.handsOn.place + ')', ...selected.handsOn.tips.map(tip => '- ' + tip));
    }
    if (selected.knowledge?.length) {
      lines.push('', '## 사례 핵심 임상 원리', ...selected.knowledge.map(entry => '- ' + entry.topic + ': ' + entry.summary));
    }
    return lines.join('\n');
  }

  function buildWeakNotesMarkdown(weakTopics, getRatingLabel) {
    const lines = [
      '# [SHINE 간호 스튜디오 · 다시 볼 개념 오답노트] (' + weakTopics.length + '개 질환)',
      ''
    ];
    weakTopics.forEach((topic, i) => {
      const status = getRatingLabel(topic.id);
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
    return lines.join('\n');
  }

  function downloadMarkdownFile(filename, text) {
    const blob = new Blob([text], { type: 'text/markdown;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    document.body.append(a);
    a.click();
    a.remove();
    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
  }

  window.ShineStudyHelpers = Object.freeze({
    appendStudyTextWithBlanks,
    renderStudyNoteBody,
    searchTopics,
    renderCompareTableDom,
    buildDebriefMarkdown,
    buildWeakNotesMarkdown,
    downloadMarkdownFile
  });
})();
