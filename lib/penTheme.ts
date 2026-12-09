// Native paint tokens for illustrations, icons, and care bars.
export const penPaint = {
  ink: '#3e302e',
  outline: '#624336',
  doodle: '#963e47',
  crown: '#875313',
  sleeping: '#685872',
  lion: '#d98746',
  lionLight: '#ffc873',
  fox: '#de7850',
  foxDeep: '#ad503d',
  cream: '#fff0d9',
  blush: '#e99381',
  panda: '#45444b',
  pandaLight: '#fffaf0',
  sloth: '#a88d7b',
  slothDeep: '#71574f',
  owl: '#aa87a9',
  owlDeep: '#765d7d',
} as const;

export const careExtraPaint = {
  lion: penPaint.crown,
  fox: '#91402d',
  panda: '#302f37',
  sloth: penPaint.slothDeep,
  owl: penPaint.owlDeep,
} as const;
