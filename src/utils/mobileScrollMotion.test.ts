import test from 'node:test';
import assert from 'node:assert/strict';
import {
  computeStaggeredScrollWindow,
  evaluateStaggeredScrollSample,
  isMobileMotionViewport,
} from './mobileScrollMotion';

test('isMobileMotionViewport enables scroll-linked stagger only on mobile viewports (< 768px)', () => {
  assert.equal(isMobileMotionViewport(320), true);
  assert.equal(isMobileMotionViewport(360), true);
  assert.equal(isMobileMotionViewport(430), true);
  assert.equal(isMobileMotionViewport(479), true);
  assert.equal(isMobileMotionViewport(767), true);
  assert.equal(isMobileMotionViewport(768), false);
  assert.equal(isMobileMotionViewport(1024), false);
  assert.equal(isMobileMotionViewport(1440), false);
});

test('computeStaggeredScrollWindow produces strictly monotonic, bounded windows for 3 brand cards', () => {
  const w0 = computeStaggeredScrollWindow(0, 3);
  const w1 = computeStaggeredScrollWindow(1, 3);
  const w2 = computeStaggeredScrollWindow(2, 3);

  assert.equal(w0.start, 0);
  assert.ok(w0.start < w1.start && w1.start < w2.start);
  assert.ok(w0.end < w1.end && w1.end < w2.end);
  assert.ok(w2.end <= 0.74, `Expected final end <= 0.74, got ${w2.end}`);
});

test('staggered scroll samples settle cleanly at opacity 1 and y 0 before scroll end', () => {
  const windows = [0, 1, 2].map((i) => computeStaggeredScrollWindow(i, 3));

  for (const w of windows) {
    const atStart = evaluateStaggeredScrollSample(w.start, w);
    const atEnd = evaluateStaggeredScrollSample(w.end, w);
    const afterEnd = evaluateStaggeredScrollSample(1, w);

    assert.equal(atStart.opacity, 0);
    assert.equal(atStart.y, w.yOffset);
    assert.equal(atEnd.opacity, 1);
    assert.equal(atEnd.y, 0);
    assert.equal(afterEnd.opacity, 1);
    assert.equal(afterEnd.y, 0);
  }
});

test('non-overlap invariant: consecutive cards maintain y(i+1, p) >= y(i, p) across the full scroll range', () => {
  const total = 3;
  const windows = Array.from({ length: total }, (_, i) =>
    computeStaggeredScrollWindow(i, total),
  );

  for (let step = 0; step <= 40; step++) {
    const p = step / 40;
    const samples = windows.map((w) => evaluateStaggeredScrollSample(p, w));

    for (let i = 0; i < total - 1; i++) {
      assert.ok(
        samples[i + 1].y >= samples[i].y,
        `Overlap risk at progress=${p}: card ${i + 1} y (${samples[i + 1].y}) < card ${i} y (${samples[i].y})`,
      );
      assert.ok(
        samples[i].opacity >= samples[i + 1].opacity,
        `Expected card ${i} to lead card ${i + 1} opacity at progress=${p}`,
      );
    }
  }
});
