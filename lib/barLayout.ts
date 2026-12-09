const PLAN_WIDTH = 70;

export function getBarLayout(planned: number, given: number, maxPlanned: number) {
  // If nobody has a plan, use one hour as the shared reference for unplanned care.
  const scale = PLAN_WIDTH / (maxPlanned || 60);
  const planWidth = planned * scale;
  const fillWidth = Math.min(planned, given) * scale;
  const extraMinutes = Math.max(0, given - planned);
  const remainingWidth = 100 - planWidth;
  const extraWidth = extraMinutes * scale;

  return {
    planWidth,
    fillWidth,
    extraWidth: Math.min(extraWidth, remainingWidth),
    extraMinutes,
    clipped: extraWidth > remainingWidth,
  };
}
