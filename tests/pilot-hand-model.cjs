'use strict';

const assert = require('node:assert/strict');
const { readFile } = require('node:fs/promises');
const { chromium } = require('playwright');
const { serveProject, point, view, startPilot } = require('./pilot-browser.cjs');

const visualPackage = 'https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.32';
const modelAssetPath = 'https://storage.googleapis.com/mediapipe-models/hand_landmarker/hand_landmarker/float16/1/hand_landmarker.task';

async function openEquipment(page, url) {
  await startPilot(page, url);
  await view(page, 'equipment').click();
  await point(page, 'hand-practice').click();
}

async function alignHandFixture(page) {
  return page.evaluate(async ({ visualPackage, modelAssetPath }) => {
    const image = new Image();
    image.src = '/__verification/hand.png';
    await image.decode();

    // Calibrate the test picture before feeding it to the app's unmodified VIDEO detector.
    const { HandLandmarker, FilesetResolver } = await import(visualPackage + '/vision_bundle.mjs');
    const files = await FilesetResolver.forVisionTasks(visualPackage + '/wasm');
    const calibration = await HandLandmarker.createFromOptions(files, {
      baseOptions: { modelAssetPath, delegate: 'CPU' },
      runningMode: 'IMAGE',
      numHands: 1
    });
    let landmarks;
    try {
      landmarks = calibration.detect(image).landmarks[0];
    } finally {
      calibration.close();
    }
    if (!landmarks || landmarks.length !== 21) throw new Error('No hand detected in the sample image');

    const width = 640;
    const height = 480;
    const stage = document.querySelector('#practice-stage').getBoundingClientRect();
    const marker = document.querySelector('[data-target="0"]').getBoundingClientRect();
    const desiredX = width * (1 - (marker.left + marker.width / 2 - stage.left) / stage.width);
    const desiredY = height * (marker.top + marker.height / 2 - stage.top) / stage.height;
    const indexTip = landmarks[8];
    const direction = indexTip.x < 0.5 ? -1 : 1;
    const points = landmarks.map(mark => ({
      x: direction * (mark.x - indexTip.x) * image.naturalWidth,
      y: (mark.y - indexTip.y) * image.naturalHeight
    }));
    const minX = Math.min(...points.map(mark => mark.x));
    const maxX = Math.max(...points.map(mark => mark.x));
    const minY = Math.min(...points.map(mark => mark.y));
    const maxY = Math.max(...points.map(mark => mark.y));
    const margin = 32;
    const maxRatio = (space, extension) => extension > 0 ? (space - margin) / extension : Infinity;
    const scale = Math.min(
      380 / Math.max(image.naturalWidth, image.naturalHeight),
      maxRatio(desiredX, -minX),
      maxRatio(width - desiredX, maxX),
      maxRatio(desiredY, -minY),
      maxRatio(height - desiredY, maxY)
    );
    if (!(scale > 0)) throw new Error('Cannot fit the hand within the camera fixture');

    Object.defineProperty(navigator.mediaDevices, 'getUserMedia', {
      value: async () => {
        const canvas = document.createElement('canvas');
        canvas.width = width;
        canvas.height = height;
        const paint = canvas.getContext('2d');
        const stream = canvas.captureStream(24);
        const track = stream.getVideoTracks()[0];
        let frame = 0;
        const timer = setInterval(() => {
          if (track.readyState === 'ended') {
            clearInterval(timer);
            return;
          }
          paint.fillStyle = '#dedede';
          paint.fillRect(0, 0, width, height);
          paint.save();
          paint.translate(desiredX, desiredY);
          paint.scale(direction, 1);
          paint.drawImage(image,
            -indexTip.x * image.naturalWidth * scale,
            -indexTip.y * image.naturalHeight * scale,
            image.naturalWidth * scale,
            image.naturalHeight * scale);
          paint.restore();
          paint.fillStyle = frame++ % 2 ? '#fff' : '#000';
          paint.fillRect(0, 0, 1, 1);
        }, 34);
        window.shineModelFixtureStream = stream;
        return stream;
      }
    });
    return { points: landmarks.length, handScale: scale };
  }, { visualPackage, modelAssetPath });
}

async function run() {
  if (!process.env.SHINE_HAND_FIXTURE) throw new Error('Set SHINE_HAND_FIXTURE to the hand_model.png test image');
  const { server, url } = await serveProject({ handFixture: await readFile(process.env.SHINE_HAND_FIXTURE) });
  let browser;
  try {
    browser = await chromium.launch({ channel: 'chrome' });
    const page = await browser.newPage({ viewport: { width: 1280, height: 900 } });
    const errors = [];
    page.on('pageerror', error => errors.push(error.message));
    await openEquipment(page, url);
    await page.locator('#practice-equipment').click();
    const calibration = await alignHandFixture(page);
    assert.equal(calibration.points, 21);
    await page.locator('#camera-on').click();

    try {
      await page.waitForFunction(() => document.querySelector('#practice-progress').textContent.startsWith('1/3'), null, { timeout: 35000 });
    } catch (error) {
      const state = await page.evaluate(() => ({
        status: document.querySelector('#camera-status').textContent,
        progress: document.querySelector('#practice-progress').textContent,
        dot: document.querySelector('#camera-dot').style.cssText
      }));
      throw new Error('Real hand model did not select the first target: ' + JSON.stringify(state), { cause: error });
    }

    // Switch to the arm model while the real single-finger hand stream is active and confirm it never completes radial pulse.
    await page.locator('#practice-anatomy').click();
    await page.waitForFunction(() =>
      document.querySelector('#pulse-banner').dataset.state === 'align' &&
      document.querySelector('#pulse-headline').textContent.includes('두 손끝을 손목에 맞추세요'),
      null, { timeout: 10000 });
    await page.waitForTimeout(900);
    assert.equal(await page.locator('#pulse-area').getAttribute('data-complete'), 'false');

    await page.locator('#finish').click();
    const cameraLog = await page.locator('#review-log').innerText();
    assert.match(cameraLog, /준비대: 대상자 확인 카드 선택 \(카메라\)/);
    assert.doesNotMatch(cameraLog, /요골맥박 위치 연습/);
    assert(await page.evaluate(() => window.shineModelFixtureStream.getVideoTracks()[0].readyState === 'ended'));

    await page.locator('#retry').click();
    await page.locator('#enter-room').click();
    await view(page, 'equipment').click();
    await point(page, 'hand-practice').click();
    await page.locator('#practice-equipment').click();
    await page.locator('[data-target="0"]').click();
    assert.match(await page.locator('#practice-progress').innerText(), /^1\/3/);
    await page.locator('#finish').click();
    const clickLog = await page.locator('#review-log').innerText();
    assert.match(clickLog, /준비대: 대상자 확인 카드 선택 \(화면 조작\)/);
    assert.deepEqual(errors, []);
    console.log('PASS: MediaPipe detects an index tip in video and selects the same equipment as screen input; both are recorded in debrief.');
  } finally {
    await browser?.close();
    await new Promise(done => server.close(done));
  }
}

run().catch(error => {
  console.error(error);
  process.exitCode = 1;
});
