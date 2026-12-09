import { Ellipse, G } from 'react-native-svg';

import { Circle, Path, Svg } from '@/components/ui/primitives/Svg';
import type { Animal } from '@/lib/allotStore';
import type { Mood } from '@/lib/care';
import { plantPaint as c } from '@/lib/penTheme';

export type PlantPose = Mood | 'dormant';
type PlantDrawing = { animal: Animal; pose: PlantPose; size: number };

const pots = {
  lion: c.terracotta,
  fox: c.ochre,
  panda: c.celadon,
  sloth: c.rose,
  owl: c.lavender,
};

function Foliage({ animal, pose }: Pick<PlantDrawing, 'animal' | 'pose'>): React.JSX.Element {
  const green = pose === 'happy' ? c.spring : pose === 'okay' ? c.leaf : c.dry;
  const light = pose === 'happy' ? c.lime : pose === 'okay' ? c.soft : c.moss;
  if (pose === 'dormant') {
    const buds = {
      lion: 'M60 56C47 52 44 42 49 34Q53 34 57 39L61 30 66 39Q70 34 74 35C77 44 71 54 60 56Z',
      fox: 'M59 61Q43 66 41 48Q55 47 59 61ZM62 60Q61 44 76 42Q81 56 62 60Z',
      panda: 'M54 66Q42 60 44 45Q55 49 54 66ZM65 59Q62 43 72 38Q78 49 65 59Z',
      sloth: 'M60 77Q41 71 42 58Q51 58 56 64Q52 54 60 46Q68 53 64 64Q70 57 78 57Q80 71 60 77Z',
      owl: 'M59 55Q42 59 38 45Q52 37 59 55ZM64 51Q70 35 84 40Q84 53 64 51Z',
    };
    return (
      <>
        <Path
          d="M60 81Q55 69 62 48"
          fill="none"
          stroke={c.trunk}
          strokeWidth={animal === 'owl' ? 6 : 3}
        />
        <Path d={buds[animal]} fill={animal === 'lion' ? c.closedPetal : green} />
      </>
    );
  }
  switch (animal) {
    case 'lion':
      return (
        <>
          <Path d="M60 82Q53 65 60 40" fill="none" stroke={green} strokeWidth={5} />
          <Path d="M59 73Q43 77 34 60Q51 56 59 73ZM58 71Q66 54 84 55Q81 72 58 71Z" fill={green} />
          <Path d="M41 64l14 7m8-3 14-9" fill="none" stroke={light} strokeWidth={1.5} />
          <Path
            d="M54 20Q60 8 67 20Q77 12 80 25Q94 24 88 36Q98 45 85 51Q87 63 73 60Q67 72 59 61Q47 70 44 56Q30 57 35 45Q23 38 36 31Q33 19 46 23Q48 13 54 20Z"
            fill={pose === 'hungry' ? c.closedPetal : c.petal}
          />
          <Circle cx={61} cy={39} r={15} fill={c.seed} />
          <Path
            d="M56 33h.1m9 0h.1m-13 7h.1m9-1h.1m7 3h.1m-11 4h.1m7 1h.1"
            stroke={c.seedLight}
            strokeWidth={2.5}
          />
        </>
      );
    case 'fox':
      return (
        <>
          <Path
            d="M61 80Q57 46 28 38M61 80Q59 40 64 19M61 80Q69 53 93 45"
            fill="none"
            stroke={green}
            strokeWidth={3.6}
          />
          <Path
            d="M56 62Q44 61 35 52Q53 49 56 62ZM49 52Q35 53 23 45Q39 40 49 52ZM41 44Q27 46 19 35Q31 31 41 44ZM47 49Q39 39 41 31Q52 37 47 49ZM55 61Q51 48 57 42Q64 53 55 61Z"
            fill={green}
          />
          <Path
            d="M61 59Q44 56 43 46Q57 45 61 59ZM61 47Q47 42 49 32Q60 34 61 47ZM62 36Q51 30 56 21Q65 24 62 36ZM64 28Q60 17 67 12Q74 21 64 28ZM62 41Q64 28 76 27Q76 37 62 41ZM61 54Q66 40 77 42Q74 52 61 54Z"
            fill={light}
          />
          <Path
            d="M66 67Q72 54 68 49Q61 54 66 67ZM73 58Q84 60 93 51Q83 48 73 58ZM80 52Q87 42 102 41Q98 51 80 52ZM77 55Q75 45 82 38Q86 47 77 55ZM67 69Q80 71 86 63Q75 60 67 69Z"
            fill={green}
          />
        </>
      );
    case 'panda':
      return (
        <>
          <Path
            d="M47 81Q52 53 43 30L49 29Q59 55 53 81ZM59 81Q57 45 62 16L69 17Q64 46 66 81ZM70 81Q71 57 80 36L86 38Q76 58 77 81Z"
            fill={light}
          />
          <Path d="M51 62l6-1m-8-15 6-1m5 11h7m-6-18h7m5 25 6 1m-2-15 6 2" fill="none" />
          <Path
            d="M45 39Q29 37 23 24Q38 24 45 39ZM59 48Q46 45 42 33Q54 36 59 48ZM66 29Q72 17 89 17Q85 28 66 29ZM76 61Q85 48 101 49Q93 60 76 61ZM68 68Q73 54 87 49Q84 63 68 68Z"
            fill={green}
          />
        </>
      );
    case 'sloth':
      return (
        <>
          <Path d="M60 79Q44 71 47 49Q58 54 61 69Q59 52 73 45Q78 68 60 79Z" fill={green} />
          <Path d="M60 79Q35 76 27 61Q49 55 60 79ZM60 79Q72 58 93 59Q89 74 60 79Z" fill={light} />
          <Path d="M59 79Q48 65 60 51Q72 65 59 79Z" fill={light} />
          <Path d="M60 80Q38 84 35 72Q47 67 60 80ZM60 80Q74 67 85 72Q79 83 60 80Z" fill={green} />
          <Path d="M59 70l1-11m10 17 8-3m-32 3-6-2" fill="none" stroke={c.vein} strokeWidth={1.5} />
        </>
      );
    case 'owl':
      return (
        <>
          <Path d="M54 81q8-9 3-18-9-12 8-25l6 2q-16 13-6 23 7 8 0 18Z" fill={c.trunk} />
          <Path
            d="M59 62Q53 54 39 52M63 56Q73 49 84 51"
            fill="none"
            stroke={c.trunk}
            strokeWidth={5}
          />
          <Path d="M21 54q-8-7 1-13 1-7 11-6 8-8 17 0 10 0 11 8 9 7 0 13-20 6-40-2Z" fill={green} />
          <Path d="M67 54q-6-5 0-11 2-7 11-6 7-5 12 1 11-1 12 6 7 6-1 11-17 5-34-1Z" fill={green} />
          <Path d="M46 36q-9-6 0-13 2-9 14-9 9-8 18 1 12-1 14 7 9 7 0 13-23 7-46 1Z" fill={light} />
          <Path
            d="M53 25q5-5 10-3m13 4q4-3 9 0M28 45q4-4 10-2m41 3q4-4 9-2"
            fill="none"
            stroke={c.vein}
            strokeWidth={1.6}
          />
        </>
      );
  }
  return animal satisfies never;
}

export function PlantCanopy({ animal, pose, size }: PlantDrawing) {
  const transform =
    pose === 'hungry'
      ? 'translate(60 81) rotate(18) scale(1.07 .73) translate(-60 -81)'
      : pose === 'happy'
        ? 'translate(60 81) scale(1.04 1.04) translate(-60 -81)'
        : undefined;
  return (
    <Svg width={size} height={size * 0.9} viewBox="0 0 120 108">
      <G
        transform={transform}
        stroke={c.outline}
        strokeWidth={2}
        strokeLinecap="round"
        strokeLinejoin="round"
      >
        <Foliage animal={animal} pose={pose} />
      </G>
    </Svg>
  );
}

export function PlantPot({ animal, pose, size }: PlantDrawing) {
  const resting = pose === 'dormant';
  return (
    <Svg width={size} height={size * 0.9} viewBox="0 0 120 108">
      <Ellipse cx={60} cy={101} rx={35} ry={4} fill={c.outline} opacity={0.15} />
      {pose === 'hungry' && (
        <Path
          d="M24 99Q24 91 17 90Q18 96 24 99Q28 91 32 92Q31 97 24 99ZM94 99Q90 92 86 93Q87 96 94 99Q96 91 103 89Q100 97 94 99Z"
          fill={c.moss}
          stroke={c.outline}
          strokeWidth={1.2}
          strokeLinejoin="round"
        />
      )}
      {pose === 'happy' && (
        <Path
          d="M100 19q1 6 6 7-5 1-6 7-1-6-6-7 5-1 6-7ZM22 60q1 4 4 5-3 1-4 5-1-4-4-5 3-1 4-5Z"
          fill={c.petal}
          stroke={c.seed}
          strokeWidth={1.15}
        />
      )}
      {resting && (
        <Path
          d="M88 23a10 10 0 1 0 12 14A10 10 0 0 1 88 23Z"
          fill={c.moon}
          stroke={c.outline}
          strokeWidth={1.5}
        />
      )}
      <G stroke={c.outline} strokeWidth={2.1} strokeLinejoin="round" strokeLinecap="round">
        <Path
          d="M33 79l5 16q2 6 10 6h24q8 0 10-6l5-16Z"
          fill={resting ? c.restPot : pots[animal]}
        />
        <Path d="M37 84l3 10q2 4 6 4" stroke={c.potGlaze} strokeWidth={2} fill="none" />
        <Path
          d="M30 78q0-4 5-4h50q5 0 5 4v2q0 4-5 4H35q-5 0-5-4Z"
          fill={resting ? c.restPot : pots[animal]}
        />
        <Path d="M36 77h14" stroke={c.potGlaze} strokeWidth={1.5} />
      </G>
      <Ellipse cx={48} cy={94} rx={3.4} ry={1.65} fill={c.cheek} />
      <Ellipse cx={72} cy={94} rx={3.4} ry={1.65} fill={c.cheek} />
      {resting ? (
        <Path
          d="M49 90q2.5 3 5 0m12 0q2.5 3 5 0"
          fill="none"
          stroke={c.outline}
          strokeWidth={1.6}
          strokeLinecap="round"
        />
      ) : (
        <>
          <Circle cx={52} cy={90} r={1.75} fill={c.outline} />
          <Circle cx={68} cy={90} r={1.75} fill={c.outline} />
        </>
      )}
      <Path
        d={pose === 'hungry' ? 'M58 95q2-1.5 4 0' : 'M57 94q3 3 6 0'}
        fill="none"
        stroke={c.outline}
        strokeWidth={1.45}
        strokeLinecap="round"
      />
    </Svg>
  );
}
