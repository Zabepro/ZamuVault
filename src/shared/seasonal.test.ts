import assert from 'node:assert/strict';
import test from 'node:test';
import { isHolidaySeason } from './seasonal';

test('holiday decoration is limited to December 1 through January 6', () => {
  assert.equal(isHolidaySeason(new Date(2026, 10, 30)), false);
  assert.equal(isHolidaySeason(new Date(2026, 11, 1)), true);
  assert.equal(isHolidaySeason(new Date(2026, 11, 25)), true);
  assert.equal(isHolidaySeason(new Date(2027, 0, 6)), true);
  assert.equal(isHolidaySeason(new Date(2027, 0, 7)), false);
});
