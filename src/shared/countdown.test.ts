import assert from 'node:assert/strict';
import test from 'node:test';
import { alignDeadline, beatAt } from '../utils/countdown';

test('uneven answers do not move the beat: every second is shown once, exactly one second apart', () => {
  let deadline = alignDeadline(null, 0, 10);
  const trueEnd = 9600;
  for (const now of [40, 1090, 1980, 3150, 4010, 5230, 6020, 7400, 8100, 9010]) {
    deadline = alignDeadline(deadline, now, Math.ceil((trueEnd - now) / 1000));
  }
  const beats: number[] = [];
  const shown: number[] = [];
  let now = 0;
  for (;;) {
    const beat = beatAt(deadline, now);
    shown.push(beat.second);
    if (beat.nextAt === null) break;
    beats.push(beat.nextAt);
    now = beat.nextAt - 3; // a timer that fires a little early
  }
  assert.deepEqual(shown, [10, 9, 8, 7, 6, 5, 4, 3, 2, 1, 0]);
  assert.ok(beats.every((at, index) => index === 0 || at - beats[index - 1] === 1000));
});

test('a real change of the time left is followed', () => {
  assert.equal(alignDeadline(9500, 2000, 30), 31500);
  assert.equal(alignDeadline(9500, 2000, 0), 2000);
});
