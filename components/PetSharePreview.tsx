import { Typography } from 'heroui-native';
import { ArrowRight } from 'lucide-react-native';
import { useEffect, useState } from 'react';
import { View } from 'react-native';
import { useReducedMotion } from 'react-native-reanimated';

import { type AllotData, type Pet } from '@/lib/allotStore';
import { getLeads, getShares } from '@/lib/care';
import { animateShare } from '@/lib/shareMotion';
import { getDisplayName } from '@/lib/themes';
import { useThemePack } from '@/lib/themes/useThemePack';
import { usePenPaint } from '@/lib/penTheme';

function formatShare(minutes: number) {
  const rounded = Math.round(minutes);
  return `${Math.floor(rounded / 60)}h ${String(rounded % 60).padStart(2, '0')}m`;
}

export function PetSharePreview({ data, draft }: { data: AllotData; draft: Pet }) {
  const { id: theme, copy } = useThemePack();
  const displayName = getDisplayName(draft, theme);
  const penPaint = usePenPaint();
  const reducedMotion = useReducedMotion();
  const hasName = Boolean(displayName);
  const [progress, setProgress] = useState(1);

  useEffect(() => {
    if (reducedMotion || !hasName) return undefined;
    return animateShare(setProgress);
  }, [hasName, reducedMotion]);

  const nextPets = [...data.pets, draft];
  const leads = new Set(getLeads(nextPets));
  const active = data.pets
    .filter((pet) => pet.status === 'active')
    .sort((a, b) => Number(leads.has(b)) - Number(leads.has(a)));
  const before = getShares(data.pets, data.settings.weeklyHours);
  const after = getShares(nextPets, data.settings.weeklyHours);
  const name = displayName || `New ${copy.companion}`;
  const shownProgress = reducedMotion || !hasName ? 1 : progress;

  return (
    <View
      className="border-pen-line bg-pen-paper gap-2 rounded-[22px] border p-4"
      testID="pet-share-preview"
    >
      <Typography.Heading type="h2" className="text-base leading-6 font-bold">
        {active.length
          ? hasName
            ? `Adding ${name} changes everyone’s share:`
            : `Adding ${copy.companion === 'area' ? 'an' : 'a'} ${copy.companion} changes everyone’s share:`
          : 'Weekly share'}
      </Typography.Heading>
      {active.map((pet) => {
        const from = before[pet.id];
        const to = after[pet.id];
        const petName = getDisplayName(pet, theme);
        const label = leads.has(pet) ? `${petName} (${copy.lead.toLowerCase()})` : petName;
        return (
          <View
            key={pet.id}
            accessible
            accessibilityLabel={`${label}: ${formatShare(from)} to ${formatShare(to)}`}
            className="flex-row flex-wrap items-center justify-between gap-x-3 gap-y-1 py-0.5"
          >
            <Typography className="shrink text-sm font-semibold">{label}</Typography>
            <View className="flex-row items-center gap-1.5" aria-hidden>
              <Typography className="text-muted text-sm tabular-nums">
                {formatShare(from)}
              </Typography>
              <ArrowRight size={13} strokeWidth={1.8} color={penPaint.outline} />
              <Typography className="text-pen-rose-ink text-sm font-bold tabular-nums">
                {formatShare(from + (to - from) * shownProgress)}
              </Typography>
            </View>
          </View>
        );
      })}
      <View className="bg-pen-rose-wash mt-1 flex-row flex-wrap items-center justify-between gap-x-3 gap-y-1 rounded-[12px] px-2.5 py-2">
        <Typography className="text-pen-rose-ink shrink text-sm font-bold">
          {name}
          {leads.has(draft) ? ` (${copy.lead.toLowerCase()})` : ''}
        </Typography>
        <Typography className="text-pen-rose-ink text-sm font-bold tabular-nums">
          {formatShare(after[draft.id])}
        </Typography>
      </View>
    </View>
  );
}
