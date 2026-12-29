(() => {
  'use strict';

  const COURSE_TO_UNIT = {
    'anatomy-1': 'basic-science',
    'anatomy-2': 'basic-science',
    'patho-1': 'basic-science',
    'patho-2': 'basic-science',
    pharm: 'basic-science',
    'fund-nursing': 'basic-science',
    adult1: 'clinical-major',
    adult2: 'clinical-major',
    child: 'clinical-major',
    elder: 'clinical-major',
    women: 'clinical-major',
    mgmt: 'clinical-major',
    psych: 'senior-integrated',
    community: 'senior-integrated',
    comm: 'senior-integrated',
    'health-edu': 'senior-integrated',
    informatics: 'senior-integrated',
    integrated: 'senior-integrated'
  };

  function extractInlineKeywords(text, keywordSet) {
    if (!text) return '';
    let out = String(text);
    // 1. {{핵심용어}} -> extract to keywords & unwrap
    out = out.replace(/\{\{([^{}\n]+)\}\}/g, (_, term) => {
      const clean = term.trim();
      if (clean) keywordSet.add(clean);
      return clean;
    });
    // 2. **강조용어** -> extract short bold terms & unwrap
    out = out.replace(/\*\*([^*\n]{2,28})\*\*/g, (_, term) => {
      const clean = term.trim();
      if (clean) keywordSet.add(clean);
      return clean;
    });
    return out.trim();
  }

  function parsePipeTable(text, fallbackTitle = '') {
    const lines = String(text || '')
      .split('\n')
      .map(l => l.trim())
      .filter(l => l.startsWith('|') && l.endsWith('|'));
    if (lines.length < 2) return null;

    const splitCells = line => line.slice(1, -1).split('|').map(c => c.trim());
    const columns = splitCells(lines[0]);
    if (columns.length < 2) return null;

    const isDivider = cells => cells.every(c => /^:?-{2,}:?$/.test(c) || c === '');
    const startIdx = isDivider(splitCells(lines[1])) ? 2 : 1;
    const rows = [];
    for (let i = startIdx; i < lines.length; i += 1) {
      const cells = splitCells(lines[i]);
      if (isDivider(cells)) continue;
      if (cells.some(Boolean)) {
        while (cells.length < columns.length) cells.push('');
        rows.push(cells.slice(0, columns.length));
      }
    }
    if (!rows.length) return null;
    return { title: fallbackTitle, columns, rows };
  }

  function formatCompareTableToMarkdown(table) {
    if (!table || !Array.isArray(table.columns) || !Array.isArray(table.rows)) return '';
    const head = '| ' + table.columns.join(' | ') + ' |';
    const sep = '| ' + table.columns.map(() => '---').join(' | ') + ' |';
    const body = table.rows.map(r => '| ' + r.join(' | ') + ' |').join('\n');
    return [head, sep, body].join('\n');
  }

  function buildAutoClues(studyNote, title) {
    const pool = [studyNote.mechanism, studyNote.assessment, studyNote.treatment, studyNote.nursing]
      .flatMap(sec => String(sec || '').split(/\s+\/\s+|\n+/))
      .map(s => s.replace(/^[-*•]\s*/, '').trim())
      .filter(s => s.length >= 6 && !s.includes('메모를 추가해 보세요'));
    const picked = pool.slice(0, 3).map(s => (s.length > 74 ? s.slice(0, 74) + '…' : s));
    return picked.length ? picked : [title + '의 병태 기전·대표 증상·핵심 간호중재를 떠올려 보세요.'];
  }

  function classifyHeading(heading) {
    const h = heading.toLowerCase();
    if (/핵심\s*단서|플래시카드|단서/.test(h) && !/증상|사정/.test(h)) return 'clues';
    if (/^1[\.\)]|정상|구조|생리/.test(h)) return 'normal';
    if (/^2[\.\)]|질환|병태|기전|원인/.test(h)) return 'mechanism';
    if (/^3[\.\)]|증상|사정|징후|검사/.test(h)) return 'assessment';
    if (/^4[\.\)]|치료|약물|약리|처치/.test(h)) return 'treatment';
    if (/^5[\.\)]|간호|중재|교육|안전/.test(h)) return 'nursing';
    if (/vs|비교표|감별/.test(h)) return 'compare';
    if (/실수|주의|팁|체크/.test(h)) return 'mistake';
    if (/문항|질문|확인|퀴즈|요약/.test(h)) return 'qa';
    if (/핵심\s*용어|키워드|keyword/.test(h)) return 'keywords';
    return 'extra';
  }

  function splitMarkdownIntoBlocks(rawText) {
    const normalized = String(rawText || '').replace(/^\uFEFF/, '').replace(/\r\n/g, '\n').trim();
    if (!normalized) return [];

    // Support exported weak-notes markdown ("# [SHINE ... 다시 볼 개념 오답노트]" with "## 1. 질환명")
    if (/다시 볼 개념 오답노트|개념 정리 노트\]/.test(normalized.split('\n')[0])) {
      const chunks = normalized.split(/\n(?=##\s+\d+\.\s+)/).slice(1);
      if (chunks.length) return chunks;
    }

    // Split multiple notes when file contains multiple "--- frontmatter + # Title" or multiple top-level "# Title"
    const lines = normalized.split('\n');
    const blocks = [];
    let current = [];
    let inFence = false;
    let seenTitle = false;

    for (let i = 0; i < lines.length; i += 1) {
      const line = lines[i];
      if (/^```/.test(line.trim())) inFence = !inFence;
      if (!inFence && line.trim() === '---' && seenTitle) {
        // Look ahead to see if this starts a new frontmatter block or horizontal rule separator
        let endFm = -1;
        for (let j = i + 1; j < Math.min(lines.length, i + 12); j += 1) {
          if (lines[j].trim() === '---') { endFm = j; break; }
          if (!/^[a-zA-Z가-힣_-]+\s*:/.test(lines[j].trim()) && lines[j].trim() !== '') break;
        }
        if (endFm > i) {
          if (current.join('\n').trim()) blocks.push(current.join('\n').trim());
          current = [line];
          seenTitle = false;
          continue;
        }
      }
      if (!inFence && /^#\s+\S/.test(line) && seenTitle) {
        if (current.join('\n').trim()) blocks.push(current.join('\n').trim());
        current = [line];
        seenTitle = true;
        continue;
      }
      if (!inFence && /^#\s+\S/.test(line)) seenTitle = true;
      current.push(line);
    }
    if (current.join('\n').trim()) blocks.push(current.join('\n').trim());
    return blocks;
  }

  function parseSingleMarkdownBlock(blockText, defaultUnitId = 'clinical-major') {
    let body = blockText.trim();
    const meta = {};

    // Extract optional YAML frontmatter
    if (body.startsWith('---')) {
      const match = body.match(/^---\n([\s\S]*?)\n---\n?/);
      if (match) {
        match[1].split('\n').forEach(line => {
          const cleaned = line.replace(/#.*$/, '').trim();
          const idx = cleaned.indexOf(':');
          if (idx > 0) {
            const k = cleaned.slice(0, idx).trim().toLowerCase();
            const v = cleaned.slice(idx + 1).trim();
            if (v) meta[k] = v;
          }
        });
        body = body.slice(match[0].length).trim();
      }
    }

    const keywordSet = new Set();
    if (meta.keywords) {
      meta.keywords.split(/[,;]/).map(s => s.trim()).filter(Boolean).forEach(k => keywordSet.add(k));
    }

    const lines = body.split('\n');
    let title = meta.title || '';
    const sections = {
      clues: [],
      normal: [],
      mechanism: [],
      assessment: [],
      treatment: [],
      nursing: [],
      compare: [],
      mistake: [],
      qa: [],
      keywords: [],
      extra: []
    };
    let compareHeadingTitle = '';
    let activeKey = 'extra';

    for (const rawLine of lines) {
      const line = rawLine.trimEnd();
      if (!title && /^#{1,2}\s+/.test(line)) {
        title = line.replace(/^#{1,2}\s+/, '').replace(/^\d+\.\s+/, '').replace(/\s*\((이해함|애매함|다시 보기|미확인)\)\s*$/, '').trim();
        continue;
      }
      const hMatch = line.match(/^#{2,4}\s+(.+)$/);
      if (hMatch) {
        const headingText = hMatch[1].trim();
        activeKey = classifyHeading(headingText);
        if (activeKey === 'compare') {
          compareHeadingTitle = headingText.replace(/^vs\s*감별\s*비교표\s*[:·-]?\s*/i, '').trim();
        }
        continue;
      }

      // Support exported bullet-key lines ("- 정상 구조·생리: ...")
      const bulletKey = line.match(/^[-*]\s*(3-1 연결|연계|정상 구조·생리|질환·병태 기전|주요 증상·사정|치료·약물|핵심 간호중재|단골 실수 체크)\s*:\s*(.+)$/);
      if (bulletKey) {
        const label = bulletKey[1];
        const val = bulletKey[2].trim();
        if (label.includes('연결') || label === '연계') meta.next = val;
        else if (label.includes('정상')) sections.normal.push(val);
        else if (label.includes('기전')) sections.mechanism.push(val);
        else if (label.includes('증상')) sections.assessment.push(val);
        else if (label.includes('치료')) sections.treatment.push(val);
        else if (label.includes('간호')) sections.nursing.push(val);
        else if (label.includes('실수')) sections.mistake.push(val);
        continue;
      }

      sections[activeKey].push(line);
    }

    if (!title) {
      const firstNonEmpty = lines.map(l => l.trim()).find(Boolean);
      if (!firstNonEmpty) return null;
      title = firstNonEmpty.replace(/^[-*#]+\s*/, '').slice(0, 60);
    }

    const collapseBullets = arr => {
      const cleaned = arr
        .map(l => l.trim())
        .filter(Boolean)
        .map(l => l.replace(/^[-*•]\s+/, '').trim())
        .filter(Boolean);
      return extractInlineKeywords(cleaned.join(' / '), keywordSet);
    };

    if (sections.keywords.length) {
      sections.keywords.join(',').split(/[,;\n]/).map(s => s.replace(/^[-*•]\s*/, '').trim()).filter(Boolean).forEach(k => keywordSet.add(k));
    }

    const studyNote = {
      normal: collapseBullets(sections.normal),
      mechanism: collapseBullets(sections.mechanism),
      assessment: collapseBullets(sections.assessment),
      treatment: collapseBullets(sections.treatment),
      nursing: collapseBullets(sections.nursing)
    };

    // Forgiving fallback: if student uploaded free-form notes without 5-part headings, place content into mechanism/extra cleanly
    const extraText = collapseBullets(sections.extra.filter(l => !l.trim().startsWith('|')));
    if (extraText) {
      if (!studyNote.mechanism) studyNote.mechanism = extraText;
      else if (!studyNote.nursing) studyNote.nursing = extraText;
      else studyNote.nursing += ' / ' + extraText;
    }

    // Parse optional Markdown pipe table (either in ## vs 감별 비교표 or anywhere in extra)
    const rawCompareText = sections.compare.length ? sections.compare.join('\n') : sections.extra.join('\n');
    const compareTable = parsePipeTable(rawCompareText, compareHeadingTitle || (title + ' 감별 비교'));

    const clues = sections.clues
      .map(l => l.replace(/^[-*•\d\.\)]\s*/, '').trim())
      .filter(Boolean)
      .map(l => extractInlineKeywords(l, keywordSet));

    const mistakeTip = collapseBullets(sections.mistake);

    // Parse Q/A or Quiz options
    let prompt = '';
    let takeaway = '';
    const options = [];
    sections.qa.map(l => l.trim()).filter(Boolean).forEach(line => {
      if (/^(Q|질문|문제)\s*[:：]/i.test(line)) {
        prompt = extractInlineKeywords(line.replace(/^(Q|질문|문제)\s*[:：]\s*/i, ''), keywordSet);
      } else if (/^(A|정답|해설|요약)\s*[:：]/i.test(line)) {
        takeaway = extractInlineKeywords(line.replace(/^(A|정답|해설|요약)\s*[:：]\s*/i, ''), keywordSet);
      } else if (/^-\s*\[([xX ])\]\s*(.+)$/.test(line)) {
        const m = line.match(/^-\s*\[([xX ])\]\s*(.+)$/);
        const correct = m[1].toLowerCase() === 'x';
        const parts = m[2].split(/\s*\|\|\s*/);
        options.push({
          text: parts[0].trim(),
          correct,
          rationale: parts[1]?.trim() || (correct ? '정확한 임상 판단입니다.' : '핵심 기전과 안전 원칙을 다시 확인해 보세요.')
        });
      }
    });
    if (!takeaway) {
      takeaway = studyNote.nursing || studyNote.mechanism || (title + ' 핵심 정리를 완료했습니다.');
    }

    const mappedUnitFromCourse = meta.course ? COURSE_TO_UNIT[meta.course.trim()] : null;
    const isBuiltInUnitId = ['starter-samples', 'basic-science', 'clinical-major', 'senior-integrated'].includes(meta.unit);

    return {
      title: extractInlineKeywords(title, keywordSet),
      unitId: isBuiltInUnitId ? meta.unit : (mappedUnitFromCourse || (meta.unit ? '' : defaultUnitId)),
      unitName: !isBuiltInUnitId && meta.unit ? meta.unit : '',
      trackLabel: meta.track || meta['계통'] || '내 정리',
      nextLink: meta.next || meta.course || '내 전공 정리 노트',
      clues: clues.length ? clues : buildAutoClues(studyNote, title),
      studyNote,
      keywords: [...keywordSet],
      mistakeTip,
      prompt,
      takeaway,
      options: options.length >= 2 ? options : undefined,
      compareTable
    };
  }

  function parseMarkdown(rawText, defaultUnitId = 'clinical-major') {
    return splitMarkdownIntoBlocks(rawText)
      .map(block => parseSingleMarkdownBlock(block, defaultUnitId))
      .filter(Boolean);
  }

  function parseCsvRows(text) {
    const clean = String(text || '').replace(/^\uFEFF/, '').replace(/\r\n/g, '\n');
    const rows = [];
    let row = [];
    let field = '';
    let inQuotes = false;

    for (let i = 0; i < clean.length; i += 1) {
      const ch = clean[i];
      if (inQuotes) {
        if (ch === '"') {
          if (clean[i + 1] === '"') { field += '"'; i += 1; }
          else inQuotes = false;
        } else {
          field += ch;
        }
      } else if (ch === '"') {
        inQuotes = true;
      } else if (ch === ',') {
        row.push(field);
        field = '';
      } else if (ch === '\n') {
        row.push(field);
        if (row.some(c => c.trim() !== '')) rows.push(row);
        row = [];
        field = '';
      } else {
        field += ch;
      }
    }
    row.push(field);
    if (row.some(c => c.trim() !== '')) rows.push(row);
    return rows;
  }

  function parseCsv(rawText, defaultUnitId = 'clinical-major') {
    const rows = parseCsvRows(rawText);
    if (rows.length < 2) return [];
    const header = rows[0].map(h => h.trim().toLowerCase());
    const colIdx = (...names) => header.findIndex(h => names.includes(h));

    const idxUnit = colIdx('unit', '단원', '단원명');
    const idxTrack = colIdx('track', '계통', '분류', '태그');
    const idxTitle = colIdx('title', '제목', '질환', '질환명', '주제');
    const idxCourse = colIdx('course_id', 'course', '연결', '과목');
    const idxClues = colIdx('clues', '단서', '핵심단서');
    const idxNormal = colIdx('normal', '1.생리', '생리', '정상생리');
    const idxMech = colIdx('mechanism', '2.기전', '기전', '병태기전');
    const idxAssess = colIdx('assessment', '3.증상', '증상', '사정');
    const idxTreat = colIdx('treatment', '4.치료', '치료', '약물');
    const idxNurs = colIdx('nursing', '5.간호', '간호', '간호중재');
    const idxKw = colIdx('keywords', '핵심용어', '키워드');
    const idxTip = colIdx('mistake_tip', '실수체크', '주의점');
    const idxQ = colIdx('quiz_q', 'question', '질문');
    const idxA = colIdx('quiz_a', 'answer', '요약', '답안');

    if (idxTitle < 0) return [];

    return rows.slice(1).map(cells => {
      const get = idx => (idx >= 0 && cells[idx] ? cells[idx].trim() : '');
      const title = get(idxTitle);
      if (!title) return null;
      const kwSet = new Set(get(idxKw).split(/[;,]/).map(s => s.trim()).filter(Boolean));
      const studyNote = {
        normal: extractInlineKeywords(get(idxNormal), kwSet),
        mechanism: extractInlineKeywords(get(idxMech), kwSet),
        assessment: extractInlineKeywords(get(idxAssess), kwSet),
        treatment: extractInlineKeywords(get(idxTreat), kwSet),
        nursing: extractInlineKeywords(get(idxNurs), kwSet)
      };
      const rawClues = get(idxClues).split(/\s*\/\s*|\n+/).map(s => s.trim()).filter(Boolean);
      const unitVal = get(idxUnit);
      const isBuiltIn = ['starter-samples', 'basic-science', 'clinical-major', 'senior-integrated'].includes(unitVal);
      return {
        title,
        unitId: isBuiltIn ? unitVal : (unitVal ? '' : defaultUnitId),
        unitName: !isBuiltIn && unitVal ? unitVal : '',
        trackLabel: get(idxTrack) || '내 정리',
        nextLink: get(idxCourse) || '내 전공 정리 노트',
        clues: rawClues.length ? rawClues : buildAutoClues(studyNote, title),
        studyNote,
        keywords: [...kwSet],
        mistakeTip: get(idxTip),
        prompt: get(idxQ),
        takeaway: get(idxA) || studyNote.nursing || studyNote.mechanism
      };
    }).filter(Boolean);
  }

  function getMarkdownTemplate() {
    return [
      '---',
      'unit: 3학년 임상전공 (성인·아동·노인·여성)',
      'track: 심혈관',
      'course: 3-1 성인간호학 연계',
      'keywords: 기좌호흡, 루프 이뇨제, 저칼륨혈증',
      '---',
      '',
      '# 내가 정리할 질환·주제 이름',
      '',
      '## 핵심 단서',
      '- 플래시카드 앞면에 보여 줄 핵심 단서 1',
      '- 플래시카드 앞면에 보여 줄 핵심 단서 2',
      '- 플래시카드 앞면에 보여 줄 핵심 단서 3',
      '',
      '## 1. 정상 구조 · 생리',
      '정상 해부·생리 핵심을 적습니다. {{빈칸으로 가릴 용어}}처럼 중괄호 두 개로 감싸면 빈칸 암기 버튼이 자동 생성됩니다.',
      '',
      '## 2. 질환 · 병태 기전',
      '원인 → 병태 변화 → 합병증 흐름을 적습니다. 슬래시( / )로 구분하면 자동으로 깔끔한 불릿 목록으로 나뉩니다.',
      '',
      '## 3. 주요 증상 · 사정 단서',
      '대표 증상: {{기좌호흡}} / 주요 검사: BNP 상승·흉부 X-ray 확인',
      '',
      '## 4. 치료 · 주요 약물 및 주의',
      '{{루프 이뇨제}} 투여 / 부작용: {{저칼륨혈증}} 및 혈압 하강 감시',
      '',
      '## 5. 핵심 간호중재 · 안전 포인트',
      '반좌위 유지 / 매일 같은 시간 체중·I&O·혈청 K+ 확인',
      '',
      '## vs 감별 비교표',
      '| 구분 | 질환 A | 질환 B |',
      '| --- | --- | --- |',
      '| 핵심 기전 | 비교 내용 1 | 비교 내용 2 |',
      '| 대표 증상 | 비교 내용 3 | 비교 내용 4 |',
      '',
      '## 단골 실수 체크',
      '시험이나 실습에서 자주 헷갈리는 주의점을 한 줄로 적습니다.',
      '',
      '## 임상 확인 문항',
      'Q: 스스로 점검할 질문이나 임상 상황을 적어 보세요.',
      'A: 핵심 정답 근거와 1줄 요약을 적어 보세요.'
    ].join('\n');
  }

  function getCsvTemplate() {
    return '\uFEFF' + [
      'unit,track,title,course,clues,normal,mechanism,assessment,treatment,nursing,keywords,mistake_tip,quiz_q,quiz_a',
      '"3학년 임상전공 (성인·아동·노인·여성)","호흡기","내가 정리한 질환 예시","성인간호학","단서 1 / 단서 2 / 단서 3","정상 생리 요약","병태 기전 요약","증상 및 사정 단서","치료 및 약물","핵심 간호중재","핵심용어1;핵심용어2","자주 틀리는 포인트","자가 확인 질문","1줄 핵심 답안"'
    ].join('\n');
  }

  window.ShineNoteImporter = Object.freeze({
    parseMarkdown,
    parseCsv,
    parsePipeTable,
    formatCompareTableToMarkdown,
    extractInlineKeywords,
    buildAutoClues,
    getMarkdownTemplate,
    getCsvTemplate
  });
})();
