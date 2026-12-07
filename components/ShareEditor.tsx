import * as Haptics from 'expo-haptics';
import { Button, Spinner, Typography } from 'heroui-native';
import { Crown, PawPrint } from 'lucide-react-native';
import { useRef, useState } from 'react';
import { ScrollView, View } from 'react-native';

import { PetIllustration } from '@/components/PetIllustration';
import type { AllotData, Pet } from '@/lib/allotStore';
import {
  findPetAboveLead,
  formatMinutes,
  getSharePercent,
  getShares,
  PAW_WEIGHTS,
  promotePet,
  type PawWeight,
} from '@/lib/care';
import { penPaint } from '@/lib/penTheme';
import { useAnimatedShare } from '@/lib/shareMotion';

type Notice =
  | { kind: 'promote'; pet: Pet; weight: PawWeight }
  | { kind: 'lead-minimum'; pet: Pet; other: Pet };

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
  return (
    <View
      accessibilityRole="radiogroup"
      accessibilityLabel={`Paws for ${pet.name}`}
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
            accessibilityLabel={`${weight} ${weight === 1 ? 'paw' : 'paws'} for ${pet.name}`}
            className={`h-11 min-w-0 flex-1 rounded-xl border px-0 ${filled ? 'bg-pen-rose-wash border-transparent' : 'border-pen-line bg-transparent'}`}
            onPress={() => onChange(weight)}
          >
            <PawPrint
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
  const [pets, setPets] = useState(data.pets);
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
              {saving && <Spinner size="sm" color={penPaint.cream} />}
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
}: {
  pets: Pet[];
  weeklyHours: number;
  disabled?: boolean;
  onChange: (pets: Pet[]) => void;
  onEmptyAction?: () => void;
}) {
  const [notice, setNotice] = useState<Notice | null>(null);
  const shares = getShares(pets, weeklyHours);
  const active = pets.filter((pet) => pet.status === 'active');

  function chooseWeight(pet: Pet, weight: PawWeight) {
    setNotice(null);
    if (pet.weight === weight) return;
    const next = pets.map((item) => (item.id === pet.id ? { ...item, weight } : item));
    const aboveLead = findPetAboveLead(next);
    if (aboveLead) {
      setNotice(
        pet.isLead
          ? { kind: 'lead-minimum', pet, other: aboveLead }
          : { kind: 'promote', pet, weight },
      );
      void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
      return;
    }
    onChange(next);
    void Haptics.selectionAsync();
  }

  return (
    <>
      {active.length ? (
        <View className="bg-pen-paper border-pen-line rounded-[22px] border px-4">
          {active.map((pet, index) => (
            <View
              key={pet.id}
              className={`gap-2 py-3 ${index > 0 ? 'border-pen-line border-t' : ''}`}
            >
              <View className="flex-row items-center gap-2.5">
                <View aria-hidden>
                  <PetIllustration animal={pet.animal} size={47} />
                </View>
                <View className="flex-1">
                  <Typography className="text-base font-bold">{pet.name}</Typography>
                  {pet.isLead && (
                    <View className="flex-row items-center gap-1">
                      <Crown size={13} strokeWidth={1.8} color={penPaint.crown} />
                      <Typography className="text-muted text-xs font-semibold">Lead</Typography>
                    </View>
                  )}
                </View>
                <ShareAmount minutes={shares[pet.id]} weeklyHours={weeklyHours} />
              </View>
              <PawPicker
                pet={pet}
                disabled={disabled}
                onChange={(weight) => chooseWeight(pet, weight)}
              />
              {notice?.pet.id === pet.id && (
                <View className="bg-pen-rose-wash gap-2 rounded-xl p-3">
                  <Typography accessibilityRole="alert" className="text-pen-rose-ink text-sm">
                    {notice.kind === 'promote'
                      ? `That's more than your lead. Make ${pet.name} the lead instead?`
                      : `Your lead needs at least as many paws as ${notice.other.name}.`}
                  </Typography>
                  {notice.kind === 'promote' && (
                    <Button
                      size="sm"
                      variant="outline"
                      className="self-start"
                      isDisabled={disabled}
                      onPress={() => {
                        onChange(promotePet(pets, pet.id, notice.weight));
                        setNotice(null);
                        void Haptics.selectionAsync();
                      }}
                    >
                      <Button.Label>Make lead</Button.Label>
                    </Button>
                  )}
                </View>
              )}
            </View>
          ))}
        </View>
      ) : (
        <View className="items-center gap-3 py-6">
          <PawPrint size={24} strokeWidth={1.8} color={penPaint.outline} />
          <Typography>No active pets to share care with.</Typography>
          {onEmptyAction && (
            <Button variant="outline" onPress={onEmptyAction}>
              <Button.Label>Back to the pen</Button.Label>
            </Button>
          )}
        </View>
      )}
    </>
  );
}
