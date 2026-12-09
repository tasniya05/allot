import { describe, expect, test } from 'vitest';

import { getBarLayout } from '../barLayout';

describe('getBarLayout', () => {
  test('uses the largest plan as the 70% reference, including when plans tie', () => {
    expect([300, 150, 300].map((plan) => getBarLayout(plan, 0, 300).planWidth)).toEqual([
      70, 35, 70,
    ]);
  });

  test('fills only the care given, at the same scale across pets', () => {
    expect(getBarLayout(300, 150, 300)).toEqual({
      planWidth: 70,
      fillWidth: 35,
      extraWidth: 0,
      extraMinutes: 0,
      clipped: false,
    });
    expect(getBarLayout(150, 150, 300).fillWidth).toBe(35);
  });

  test('extends the bar at the same scale when care exceeds the plan', () => {
    expect(getBarLayout(200, 300, 400)).toEqual({
      planWidth: 35,
      fillWidth: 35,
      extraWidth: 17.5,
      extraMinutes: 100,
      clipped: false,
    });
  });

  test('caps oversized overtime but keeps its full duration for the label', () => {
    expect(getBarLayout(300, 459, 300)).toEqual({
      planWidth: 70,
      fillWidth: 70,
      extraWidth: 30,
      extraMinutes: 159,
      clipped: true,
    });
    expect(getBarLayout(70, 100, 70).clipped).toBe(false);
  });

  test('shows zero-plan care as overtime and leaves an unused zero plan empty', () => {
    expect(getBarLayout(0, 90, 300)).toEqual({
      planWidth: 0,
      fillWidth: 0,
      extraWidth: 21,
      extraMinutes: 90,
      clipped: false,
    });
    expect(getBarLayout(0, 60, 0).extraWidth).toBe(70);
    expect(getBarLayout(0, 0, 0)).toEqual({
      planWidth: 0,
      fillWidth: 0,
      extraWidth: 0,
      extraMinutes: 0,
      clipped: false,
    });
  });
});
