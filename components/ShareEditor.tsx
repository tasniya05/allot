import * as Haptics from 'expo-haptics';
import { Button, Label, Radio, RadioGroup, Spinner, Typography } from 'heroui-native';
import { CompanionLeadIcon, CompanionWeightIcon } from './CompanionMarks';
import { useRef, useState } from 'react';
import { ScrollView, View } from 'react-native';

import { PetSprite } from '@/components/PetSprite';
import type { AllotData, Pet } from '@/lib/allotStore';
import {
  chooseLead,
  findPetAboveLead,
  formatMinutes,
  getSharePercent,
  getShares,
  PAW_WEIGHTS,
  setNoLead,
  type PawWeight,
} from '@/lib/care';
import { usePenPaint } from '@/lib/penTheme';
import { formatWeightUnit } from '@/lib/themes';
import { useThemePack } from '@/lib/themes/useThemePack';
import type { ThemePack } from '@/lib/themes/types';
import { useAnimatedShare } from '@/lib/shareMotion';

const NO_LEAD = 'no-lead';

export function getLeadChangeNotes(before: Pet[], after: Pet[], copy: ThemePack['copy']) {
  const lead = after.find((pet) => pet.isLead);
  if (!lead) return [];
  return after.flatMap((pet, index) =>
    pet.weight < before[index].weight
      ? [
          `${pet.name} lowered to ${pet.weight} ${formatWeightUnit(copy.weightUnit, pet.weight)} because ${lead.name} is now your ${copy.lead.toLowerCase()}.`,
        ]
      : [],
  );
}

function ShareAmount({ minutes, weeklyHours }: { minutes: number; weeklyHours: number }) {
  const shown = useAnimatedShare(minutes);
  const actualPercent = Math.round(getSharePercent(minutes, weeklyHours));
  return (
    <View
      accessible
      accessibilityLabel={`${formatMinutes(minutes)}, ${actualPercent}%`}
      className="items-end"
    >
      <View aria-hidden>
        <Typography className="text-pen-rose-ink text-right text-lg font-extrabold tabular-nums">
          {formatMinutes(shown)}
        </Typography>
        <Typography className="text-muted text-right text-xs font-semibold tabular-nums">
          {Math.round(getSharePercent(shown, weeklyHours))}%
        </Typography>
      </View>
    </View>
  );
}

function PawPicker({
  pet,
  disabled,
  onChange,
}: {
  pet: Pet;
  disabled: boolean;
  onChange: (weight: PawWeight) => void;
}) {
  const penPaint = usePenPaint();
  const { copy } = useThemePack();
  return (
    <View
      accessibilityRole="radiogroup"
      accessibilityLabel={`${formatWeightUnit(copy.weightUnit, 2)} for ${pet.name}`}
      className="flex-row gap-1.5"
    >
      {PAW_WEIGHTS.map((weight) => {
        const filled = weight <= pet.weight;
        return (
          <Button
            key={weight}
            variant="ghost"
            isDisabled={disabled}
            accessibilityRole="radio"
            accessibilityState={{ checked: weight === pet.weight }}
            accessibilityLabel={`${weight} ${formatWeightUnit(copy.weightUnit, weight)} for ${pet.name}`}
            className={`h-11 min-w-0 flex-1 rounded-xl border px-0 ${filled ? 'bg-pen-rose-wash border-transparent' : 'border-pen-line bg-transparent'}`}
            onPress={() => onChange(weight)}
          >
            <CompanionWeightIcon
              size={19}
              strokeWidth={1.8}
              color={filled ? penPaint.doodle : penPaint.outline}
              fill={filled ? penPaint.doodle : 'none'}
            />
          </Button>
        );
      })}
    </View>
  );
}

export function ShareEditor({
  data,
  onSave,
  onCancel,
  onSaved,
}: {
  data: AllotData;
  onSave: (pets: Pet[]) => Promise<void>;
  onCancel: () => void;
  onSaved: () => void;
}) {
  const penPaint = usePenPaint();
  const [pets, setPets] = useState(() =>
    data.pets.some((pet) => pet.isLead) ? data.pets : setNoLead(data.pets),
  );
  const [saving, setSaving] = useState(false);
  const [failed, setFailed] = useState(false);
  const savingRef = useRef(false);
  const weeklyHours = data.settings.weeklyHours;
  const hasActive = pets.some((pet) => pet.status === 'active');
  const dirty = pets.some(
    (pet, index) =>
      pet.weight !== data.pets[index].weight || pet.isLead !== data.pets[index].isLead,
  );

  async function save() {
    if (savingRef.current) return;
    savingRef.current = true;
    setSaving(true);
    setFailed(false);
    try {
      await onSave(pets);
      void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      onSaved();
    } catch {
      setFailed(true);
      void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
    } finally {
      savingRef.current = false;
      setSaving(false);
    }
  }

  return (
    <View className="mx-auto w-full max-w-[460px] flex-1 px-5 pb-4">
      <ScrollView className="flex-1" showsVerticalScrollIndicator={false}>
        <Typography.Heading className="bg-pen-rose-wash text-pen-rose-ink mt-3 mb-4 rounded-[22px] px-5 py-4 text-[23px] leading-7 font-extrabold tracking-[-0.6px]">
          {`Your ${weeklyHours}h this week, shared out`}
        </Typography.Heading>
        <ShareEditorFields
          pets={pets}
          weeklyHours={weeklyHours}
          disabled={saving}
          onChange={setPets}
          onEmptyAction={onCancel}
        />
      </ScrollView>
      {hasActive && (
        <View className="gap-2 pt-3">
          {failed && (
            <Typography accessibilityRole="alert" className="text-danger">
              Couldn’t save your shares. Try again.
            </Typography>
          )}
          <View className="flex-row gap-2">
            <Button
              size="lg"
              variant="outline"
              className="border-pen-line flex-1"
              isDisabled={saving}
              onPress={onCancel}
            >
              <Button.Label>Cancel</Button.Label>
            </Button>
            <Button
              size="lg"
              className="flex-1"
              isDisabled={!dirty || saving}
              onPress={() => void save()}
            >
              {saving && <Spinner size="sm" color={penPaint.onAccent} />}
              <Button.Label>{saving ? 'Saving…' : 'Save'}</Button.Label>
            </Button>
          </View>
        </View>
      )}
    </View>
  );
}

export function ShareEditorFields({
  pets,
  weeklyHours,
  disabled = false,
  onChange,
  onEmptyAction,
  initialNotes = [],
  showShareHeading = false,
}: {
  pets: Pet[];
  weeklyHours: number;
  disabled?: boolean;
  onChange: (pets: Pet[]) => void;
  onEmptyAction?: () => void;
  initialNotes?: string[];
  showShareHeading?: boolean;
}) {
  const penPaint = usePenPaint();
  const { copy } = useThemePack();
  const leadLabel = copy.lead.toLowerCase();
  const [notes, setNotes] = useState(initialNotes);
  const [warning, setWarning] = useState<{ petId: string; message: string } | null>(null);
  const shares = getShares(pets, weeklyHours);
  const active = pets.filter((pet) => pet.status === 'active');
  const lead = active.find((pet) => pet.isLead);

  function changeLead(id: string) {
    if (id === (lead?.id ?? NO_LEAD)) return;
    const next = id === NO_LEAD ? setNoLead(pets) : chooseLead(pets, id);
    setNotes(getLeadChangeNotes(pets, next, copy));
    setWarning(null);
    onChange(next);
    void Haptics.selectionAsync();
  }

  function chooseWeight(pet: Pet, weight: PawWeight) {
    setWarning(null);
    if (!lead || pet.weight === weight) return;
    const next = pets.map((item) => (item.id === pet.id ? { ...item, weight } : item));
    const aboveLead = findPetAboveLead(next);
    if (aboveLead) {
      setWarning({
        petId: pet.id,
        message: pet.isLead
          ? `Your ${leadLabel} needs at least as many ${formatWeightUnit(copy.weightUnit, 2)} as ${aboveLead.name}.`
          : `That’s more than your ${leadLabel}. To give ${pet.name} a larger share, choose them first.`,
      });
      void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
      return;
    }
    setNotes([]);
    onChange(next);
    void Haptics.selectionAsync();
  }

  return (
    <>
      {active.length ? (
        <View className="gap-3 pb-3">
          <RadioGroup
            accessibilityLabel={`Choose ${leadLabel === 'priority' ? 'a priority' : 'a lead'}`}
            isDisabled={disabled}
            value={lead?.id ?? NO_LEAD}
            onValueChange={changeLead}
            className="bg-pen-paper border-pen-line gap-0 rounded-[22px] border px-4"
          >
            {[
              ...active.map((pet) => ({ value: pet.id, label: pet.name })),
              { value: NO_LEAD, label: `No ${leadLabel} this week (equal load)` },
            ].map(({ value, label }, index) => (
              <RadioGroup.Item
                key={value}
                value={value}
                className={`min-h-12 flex-row-reverse items-center justify-between gap-3 py-2 ${index ? 'border-pen-line border-t' : ''}`}
              >
                <Radio className="border-muted rounded-full border" />
                <Label className="flex-1 font-semibold">{label}</Label>
              </RadioGroup.Item>
            ))}
          </RadioGroup>
          {showShareHeading && (
            <Typography.Heading type="h2" className="mt-2 text-lg font-bold">
              Adjust shares
            </Typography.Heading>
          )}
          <View className="bg-pen-paper border-pen-line rounded-[22px] border px-4">
            {active.map((pet, index) => (
              <View
                key={pet.id}
                className={`gap-2 py-3 ${index > 0 ? 'border-pen-line border-t' : ''}`}
              >
                <View className="flex-row items-center gap-2.5">
                  <View aria-hidden>
                    <PetSprite animal={pet.animal} identity={pet} size={47} />
                  </View>
                  <View className="flex-1">
                    <Typography className="text-base font-bold">{pet.name}</Typography>
                    {pet.isLead && (
                      <View className="flex-row items-center gap-1">
                        <CompanionLeadIcon size={13} strokeWidth={1.8} color={penPaint.crown} />
                        <Typography className="text-muted text-xs font-semibold">
                          {copy.lead}
                        </Typography>
                      </View>
                    )}
                  </View>
                  <ShareAmount minutes={shares[pet.id]} weeklyHours={weeklyHours} />
                </View>
                <PawPicker
                  pet={pet}
                  disabled={disabled || !lead}
                  onChange={(weight) => chooseWeight(pet, weight)}
                />
                {warning?.petId === pet.id && (
                  <Typography
                    accessibilityRole="alert"
                    className="bg-pen-rose-wash text-pen-rose-ink rounded-xl p-3 text-sm"
                  >
                    {warning.message}
                  </Typography>
                )}
              </View>
            ))}
          </View>
          <View accessibilityLiveRegion="polite">
            {!lead ? (
              <Typography className="text-muted text-sm">
                Everyone gets an equal share. Choose a {leadLabel} to customise.
              </Typography>
            ) : (
              notes.map((note) => (
                <Typography key={note} className="text-pen-rose-ink text-sm">
                  {note}
                </Typography>
              ))
            )}
          </View>
        </View>
      ) : (
        <View className="items-center gap-3 py-6">
          <CompanionWeightIcon size={24} strokeWidth={1.8} color={penPaint.outline} />
          <Typography>No active {copy.companions} to share care with.</Typography>
          {onEmptyAction && (
            <Button variant="outline" onPress={onEmptyAction}>
              <Button.Label>Back to Home</Button.Label>
            </Button>
          )}
        </View>
      )}
    </>
  );
}
