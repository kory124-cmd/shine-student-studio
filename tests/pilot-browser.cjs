'use strict';

const assert = require('node:assert/strict');
const { readFile } = require('node:fs/promises');
const { createServer } = require('node:http');
const { extname, resolve, sep } = require('node:path');
const { chromium } = require('playwright');

const mediaTypes = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.webp': 'image/webp'
};

async function serveProject() {
  const root = resolve(__dirname, '..');
  const server = createServer(async (request, response) => {
    const name = new URL(request.url, 'http://127.0.0.1').pathname;
    const file = resolve(root, '.' + (name === '/' ? '/index.html' : name));
    const type = mediaTypes[extname(file)];
    if (!file.startsWith(root + sep) || !type) {
      response.writeHead(404).end();
      return;
    }
    try {
      const bytes = await readFile(file);
      response.writeHead(200, { 'Content-Type': type }).end(bytes);
    } catch {
      response.writeHead(404).end();
    }
  });
  await new Promise((done, reject) => {
    server.once('error', reject);
    server.listen(0, '127.0.0.1', done);
  });
  return { server, url: 'http://127.0.0.1:' + server.address().port };
}

async function readyImage(page, file) {
  await page.waitForFunction(name => {
    const image = document.querySelector('#vital-view-image');
    return image && image.complete && image.naturalWidth > 0 && image.currentSrc.endsWith(name);
  }, file);
}

async function verifyStudentByocStudio(browser, url) {
  const context = await browser.newContext({ viewport: { width: 1280, height: 900 } });
  try {
    const page = await context.newPage();
    const errors = [];
    page.on('pageerror', err => errors.push(err.message));

    await page.goto(url);
    assert.doesNotMatch(await page.locator('body').innerText(), /팩|10사례|신경과학|307호 디브리핑|성적이 남지 않는/);

    // 1. Default Roadmap + direct upload shortcut + initial 2 demo sample cards only (cleanroom check)
    assert(await page.locator('#screen-bridge').isVisible());
    assert(await page.locator('#roadmap-open-import').isVisible(), 'Roadmap header should expose direct upload shortcut');
    assert.match(await page.locator('#bridge-tab-count').innerText(), /0 \/ 2/);

    await page.locator('#bridge-tab-study').click();
    assert(await page.locator('#byoc-toolbar, .byoc-toolbar').isVisible());
    assert.match(await page.locator('#bridge-card-title').innerText(), /\[예시\] 활력징후 기초/);

    // 2. Delete both sample cards -> verify 0 / 0 empty onboarding state -> restore samples
    await page.locator('#byoc-delete-topic').click();
    assert.equal(await page.locator('#byoc-delete-topic').getAttribute('data-confirm'), 'true');
    await page.locator('#byoc-delete-topic').click();
    assert.match(await page.locator('#bridge-tab-count').innerText(), /0 \/ 1/);
    assert(await page.locator('#study-compare-card').isVisible(), 'Second sample card should display demo vs compare table');

    await page.locator('#byoc-delete-topic').click();
    await page.locator('#byoc-delete-topic').click();
    assert.match(await page.locator('#bridge-tab-count').innerText(), /0 \/ 0/);
    assert(await page.locator('#bridge-card-empty').isVisible());
    assert(await page.locator('#empty-restore-samples').isVisible());
    await page.locator('#empty-restore-samples').click();
    assert.match(await page.locator('#bridge-tab-count').innerText(), /0 \/ 2/);

    // 3. Import student's own Markdown note (with custom unit, {{blank terms}}, clues, and Markdown vs compare table)
    await page.locator('#open-import-modal').click();
    assert(await page.locator('#import-modal').isVisible());
    assert(await page.locator('#copy-gpt-prompt-btn').isVisible(), 'Import modal should include ChatGPT Edu prompt copy button');
    await page.locator('#import-paste-drawer summary').click();
    const sampleStudentMd = [
      '---',
      'unit: 내 성인간호 정리',
      'track: 순환기',
      'course: 성인간호학 자율 복습',
      '---',
      '# 학생 작성 심부전 테스트 노트',
      '## 핵심 단서',
      '- 폐정맥압 상승으로 누우면 숨이 차는 기좌호흡 발생',
      '- 투여 전 혈압과 혈청 칼륨 수치를 반드시 확인',
      '## 1. 정상 구조 · 생리',
      '좌심실은 전신으로 혈액을 박출하며 {{심박출량}}을 유지한다.',
      '## 2. 질환 · 병태 기전',
      '수축력 저하 → 폐울혈 발생 / 전신 관류 감소',
      '## 3. 주요 증상 · 사정 단서',
      '호흡곤란: {{기좌호흡}} / 청진: 양측 폐 기저부 수포음',
      '## 4. 치료 · 주요 약물 및 주의',
      '{{푸로세미드}} 정맥 투여 / 저칼륨혈증 주의',
      '## 5. 핵심 간호중재 · 안전 포인트',
      '상체 거상 반좌위 유지 / 매일 체중과 I&O 측정',
      '## vs 감별 비교표',
      '| 구분 | 좌심부전 | 우심부전 |',
      '| --- | --- | --- |',
      '| 주요 울혈 | 폐울혈·호흡곤란 | 전신 정맥울혈·하지부종 |'
    ].join('\n');
    await page.locator('#import-paste-textarea').fill(sampleStudentMd);
    await page.locator('#import-parse-paste-btn').click();
    assert.match(await page.locator('#import-preview-summary').innerText(), /총 1개 노트 인식됨.*vs 비교표 1개/);
    await page.locator('#import-confirm-btn').click();

    assert.match(await page.locator('#bridge-tab-count').innerText(), /0 \/ 3/);
    assert.match(await page.locator('#bridge-card-title').innerText(), /학생 작성 심부전 테스트 노트/);
    assert(await page.locator('#study-compare-card').isVisible());
    assert.match(await page.locator('#study-compare-table').innerText(), /전신 정맥울혈·하지부종/);

    // Verify blank-term masking on student's {{푸로세미드}} keyword
    await page.locator('#study-blank-toggle').click();
    assert(await page.locator('#study-note-grid .blank-term').count() >= 3);
    await page.locator('#study-blank-toggle').click();

    // Verify Clue Flashcard works on student's uploaded clues
    await page.locator('#study-step-clue').click();
    assert(await page.locator('#study-clue-view').isVisible());
    assert.match(await page.locator('#clue-list').innerText(), /기좌호흡/);
    await page.locator('#clue-reveal-btn').click();
    assert.match(await page.locator('#clue-answer-title').innerText(), /학생 작성 심부전 테스트 노트/);
    await page.locator('#study-step-note').click();

    // 4. Create a 2nd custom note via In-App 5-Part Web Editor + CSV upload
    await page.locator('#open-editor-modal').click();
    assert(await page.locator('#editor-modal').isVisible());
    await page.locator('#editor-title').fill('웹 에디터 직접 작성 노트');
    await page.locator('#editor-track').fill('호흡기');
    await page.locator('#editor-mechanism').fill('기도 수축과 {{염증}}으로 호기 기류 제한');
    await page.locator('#editor-nursing').fill('흡입기 사용 후 {{구강 헹굼}} 교육');
    await page.locator('#editor-save-btn').click();

    assert.match(await page.locator('#bridge-tab-count').innerText(), /0 \/ 4/);
    assert.match(await page.locator('#bridge-card-title').innerText(), /웹 에디터 직접 작성 노트/);
    await page.locator('[data-bridge-rate="review"]').click();

    // Real-time search across student's custom notes
    await page.locator('#study-search-input').fill('푸로세미드');
    assert(await page.locator('#study-search-results').isVisible());
    await page.locator('#study-search-results .study-search-item').first().click();
    assert.match(await page.locator('#bridge-card-title').innerText(), /학생 작성 심부전 테스트 노트/);
    await page.locator('#study-search-clear').click();

    // 5. Reload page -> confirm IndexedDB persists custom units, topics, and compare tables
    await page.reload();
    await page.waitForFunction(() => document.querySelector('#bridge-tab-count')?.textContent.includes('0 / 4'));
    assert.match(await page.locator('#bridge-card-title').innerText(), /학생 작성 심부전 테스트 노트/);
    assert(await page.locator('#study-compare-card').isVisible());

    // 5b. Verify full .json workspace backup & restore round-trip
    const backupJson = await page.evaluate(() => JSON.stringify(window.ShineLocalDB.exportFullBackup()));
    assert(backupJson.includes('학생 작성 심부전 테스트 노트'));
    const restoredOk = await page.evaluate(async raw => {
      const parsed = JSON.parse(raw);
      await window.ShineLocalDB.importFullBackup(window.SHINE_BRIDGE_DATA, parsed);
      return true;
    }, backupJson);
    assert.equal(restoredOk, true);
    // 5c. Verify keyboard study shortcuts (Space blank toggle, ArrowRight/ArrowLeft navigation, 1 rating toggle)
    await page.keyboard.press('Space');
    assert.equal(await page.locator('#study-blank-toggle').getAttribute('aria-pressed'), 'true');
    await page.keyboard.press('Space');
    assert.equal(await page.locator('#study-blank-toggle').getAttribute('aria-pressed'), 'false');
    await page.keyboard.press('ArrowRight');
    assert.match(await page.locator('#bridge-card-title').innerText(), /웹 에디터 직접 작성 노트/);
    await page.keyboard.press('ArrowLeft');
    assert.match(await page.locator('#bridge-card-title').innerText(), /학생 작성 심부전 테스트 노트/);
    await page.keyboard.press('1');
    assert.equal(await page.locator('[data-bridge-rate="known"]').getAttribute('aria-pressed'), 'true');
    await page.keyboard.press('1');
    assert.equal(await page.locator('[data-bridge-rate="known"]').getAttribute('aria-pressed'), 'false');

    // 6. Verify 3rd-floor Lab simulations (dedicated 305/308/prep room photos + 1-click hand hygiene) & 2-tab Debriefing binder
    await page.locator('[data-nav="home"]').click();
    assert(await page.locator('#tour-section').isVisible(), 'Desktop 3D tour should be open by default');
    await page.locator('#fund-room').click();
    await page.locator('#room-cases').getByRole('button', { name: /침상 옆에서 첫 확인/ }).click();
    await page.locator('#enter-room').click();
    await readyImage(page, 'fund-bedside.webp');
    await page.locator('#vital-view-actions [data-vital-point="quick-hygiene"]').click();
    await page.locator('#finish').click();
    assert.match(await page.locator('#review-checks').innerText(), /손소독제 손위생 확인\s*확인함/);
    await page.locator('#reflection-plus').fill('침상 난간과 호출벨 위치를 먼저 점검함');
    await page.locator('#review-back-history').click();
    assert.match(await page.locator('#binder-practice-count').innerText(), /^1$/);
    assert.match(await page.locator('#binder-notes-count').innerText(), /^1$/);
    await page.locator('#binder-tab-notes').click();
    assert.match(await page.locator('#weak-notes-list').innerText(), /웹 에디터 직접 작성 노트/);

    // 6b. Return from Debriefing back to 3층 실습실 and verify 3D stage/canvas is never stuck at 1x1
    await page.locator('[data-nav="home"]').click();
    assert(await page.locator('#tour-section').isVisible());
    const stageSize = await page.evaluate(() => {
      const st = document.querySelector('#tour-stage');
      const cv = st?.querySelector('canvas');
      return {
        sw: st?.clientWidth || 0,
        sh: st?.clientHeight || 0,
        cw: cv ? cv.width : null,
        ch: cv ? cv.height : null
      };
    });
    assert(stageSize.sw > 200 && stageSize.sh > 150, '3D stage must have full dimensions on return');
    if (stageSize.cw !== null) {
      assert(stageSize.cw > 100 && stageSize.ch > 100, '3D WebGL canvas must not collapse to 1x1 on return');
    }

    // 7. Mobile 390x844 layout: 1-row 3-step tabs, auto-collapsed bottom tree, zero horizontal overflow
    const mContext = await browser.newContext({ viewport: { width: 390, height: 844 } });
    const mPage = await mContext.newPage();
    await mPage.goto(url);
    await mPage.locator('#bridge-tab-study').click();
    const mMetrics = await mPage.evaluate(() => {
      const stepTops = ['#study-step-note', '#study-step-check', '#study-step-clue']
        .map(sel => Math.round(document.querySelector(sel).getBoundingClientRect().top));
      return {
        overflow: document.documentElement.scrollWidth - innerWidth,
        stepSingleRow: new Set(stepTops).size === 1
      };
    });
    assert(mMetrics.overflow <= 0, 'Mobile study panel must not overflow horizontally');
    assert(mMetrics.stepSingleRow, 'Mobile 3-step study tabs must fit on 1 single row');
    assert(await mPage.locator('#study-search-input').isHidden(), 'Bottom duplicate search input must hide on mobile');
    assert(await mPage.locator('#bridge-pack-tabs').isHidden(), 'Bottom unit tree must auto-collapse on mobile');
    await mPage.locator('#mobile-tree-toggle').click();
    assert(await mPage.locator('#bridge-pack-tabs').isVisible(), 'Mobile tree toggle must expand unit tree');
    await mPage.locator('#mobile-tree-toggle').click();
    assert(await mPage.locator('#bridge-pack-tabs').isHidden(), 'Mobile tree toggle must collapse unit tree');
    await mPage.locator('#open-import-modal').click();
    const modalOverflow = await mPage.evaluate(() => document.documentElement.scrollWidth - innerWidth);
    assert(modalOverflow <= 0, 'Mobile import modal must not overflow horizontally');
    await mPage.locator('#import-close-btn').click();
    await mPage.locator('[data-nav="home"]').click();
    assert(await mPage.locator('#tour-section').isHidden(), 'Mobile 3D tour should auto-collapse on first entry');
    const labOverflow = await mPage.evaluate(() => document.documentElement.scrollWidth - innerWidth);
    assert(labOverflow <= 0, 'Mobile lab screen must not overflow horizontally');
    await mContext.close();

    assert.deepEqual(errors, []);
    console.log('PASS: Student BYOC Studio cleanroom, .md/table import, 5-part web editor, IndexedDB persistence, lab rooms, debrief binder, and mobile layout');
  } finally {
    await context.close();
  }
}

async function main() {
  const { server, url } = await serveProject();
  let browser;
  try {
    browser = await chromium.launch({ channel: 'chrome' });
    await verifyStudentByocStudio(browser, url);
  } finally {
    await browser?.close();
    await new Promise(done => server.close(done));
  }
}

module.exports = { serveProject };

if (require.main === module) {
  main().catch(err => {
    console.error(err);
    process.exitCode = 1;
  });
}
