import { useUniwind } from 'uniwind';

// Fixed pigments preserve the original pet drawings in both appearances.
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

// Fixed SVG pigments are outlined for legibility against light and dark companion tiles.
export const plantPaint = {
  outline: penPaint.outline,
  spring: '#78aa55',
  lime: '#bdd475',
  leaf: '#72965e',
  soft: '#a7b778',
  dry: '#89906a',
  moss: '#a4a477',
  vein: '#e0dfa1',
  trunk: '#a47759',
  petal: '#ffc658',
  closedPetal: '#caa475',
  seed: '#9a6044',
  seedLight: '#f5ce95',
  terracotta: '#e18d68',
  ochre: '#e6ac6d',
  celadon: '#9ebba4',
  rose: '#df9ba2',
  lavender: '#bca5cf',
  restPot: '#b5a4af',
  potGlaze: penPaint.cream,
  cheek: '#f8c2a9',
  moon: '#e7d6a7',
} as const;

export const careExtraPaint = {
  lion: penPaint.crown,
  fox: '#91402d',
  panda: '#302f37',
  sloth: penPaint.slothDeep,
  owl: penPaint.owlDeep,
  other: penPaint.ink,
} as const;

const lightInterfacePaint = {
  ...penPaint,
  panda: '#9c76a2',
  onAccent: '#fff8f0',
  tileInk: '#281e1f',
  paused: '#665d62',
  pausedInk: '#ffffff',
};
const darkInterfacePaint: Record<keyof typeof lightInterfacePaint, string> = {
  ink: '#f4e9e1',
  outline: '#d9bdb0',
  doodle: '#f3a0a5',
  crown: '#f7c782',
  sleeping: '#c4b2d0',
  lion: '#efad69',
  lionLight: '#ffd18b',
  fox: '#f49a7e',
  foxDeep: '#c27460',
  cream: '#fae9d5',
  blush: '#e98b91',
  panda: '#c49bd0',
  pandaLight: '#fbefe6',
  sloth: '#d2aa91',
  slothDeep: '#ac816d',
  owl: '#cba7e7',
  owlDeep: '#a77fbf',
  onAccent: '#391e24',
  tileInk: '#281e1f',
  paused: '#655d68',
  pausedInk: '#ffffff',
};
const darkExtraPaint = {
  lion: '#b57332',
  fox: '#bc6550',
  panda: '#9764a6',
  sloth: '#9d6f5b',
  owl: '#9c72b6',
  other: '#8b759b',
};

export function usePenPaint() {
  const { theme } = useUniwind();
  return theme === 'dark' ? darkInterfacePaint : lightInterfacePaint;
}

export function useCareExtraPaint() {
  const { theme } = useUniwind();
  return theme === 'dark' ? darkExtraPaint : careExtraPaint;
}
