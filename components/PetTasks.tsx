import * as Haptics from 'expo-haptics';
import { Button, Input, PressableFeedback, Typography } from 'heroui-native';
import { Check, ChevronDown, ChevronUp, Circle, ListTodo, Plus } from 'lucide-react-native';
import { useState } from 'react';
import { View } from 'react-native';
import Swipeable from 'react-native-gesture-handler/ReanimatedSwipeable';
import Animated, { FadeIn, FadeOut } from 'react-native-reanimated';

import { penPaint } from '@/lib/penTheme';
import { MAX_OPEN_TASKS, type Task } from '@/lib/tasks';

export function PetTasks({
  name,
  open,
  done,
  sleeping,
  busy,
  onAdd,
  onComplete,
  onDelete,
}: {
  name: string;
  open: Task[];
  done: Task[];
  sleeping: boolean;
  busy: boolean;
  onAdd: (title: string, onSaved: () => void) => void;
  onComplete: (id: string) => void;
  onDelete: (id: string) => void;
}) {
  const [adding, setAdding] = useState(false);
  const [draft, setDraft] = useState('');
  const [expanded, setExpanded] = useState(false);
  const full = open.length >= MAX_OPEN_TASKS;

  function submit() {
    if (sleeping || busy || full || !draft.trim()) return;
    onAdd(draft, () => {
      setDraft('');
      setAdding(false);
    });
  }

  return (
    <View className="gap-2">
      <Typography.Heading type="h2" className="text-xl font-extrabold tracking-[-0.35px]">
        Next up
      </Typography.Heading>
      {open.map((task) => (
        <Animated.View
          key={task.id}
          entering={FadeIn.duration(180)}
          exiting={FadeOut.duration(150)}
        >
          {sleeping ? (
            <View className="bg-pen-sleep min-h-12 flex-row items-center gap-2.5 rounded-[15px] px-3 py-2">
              <Circle size={20} strokeWidth={1.8} color={penPaint.sleeping} />
              <Typography className="text-pen-sleep-ink flex-1 text-sm">{task.title}</Typography>
            </View>
          ) : (
            <Swipeable
              containerStyle={{ borderRadius: 15 }}
              enabled={!busy}
              friction={2}
              overshootRight={false}
              renderRightActions={(_progress, _translation, swipe) => (
                <View className="bg-pen-rose items-center justify-center px-2">
                  <Button
                    variant="ghost"
                    isDisabled={busy}
                    onPress={() => {
                      swipe.close();
                      onDelete(task.id);
                    }}
                  >
                    <Button.Label className="text-pen-rose-ink">Delete</Button.Label>
                  </Button>
                </View>
              )}
            >
              <PressableFeedback
                className="bg-pen-paper border-pen-line min-h-12 flex-row items-center gap-2.5 rounded-[15px] border px-3 py-2"
                accessibilityRole="checkbox"
                accessibilityLabel={task.title}
                accessibilityState={{ checked: false, disabled: busy }}
                accessibilityActions={[{ name: 'delete', label: 'Delete task' }]}
                onAccessibilityAction={({ nativeEvent }) => {
                  if (nativeEvent.actionName === 'delete' && !busy) onDelete(task.id);
                }}
                isDisabled={busy}
                onPress={() => onComplete(task.id)}
              >
                <Circle size={20} strokeWidth={1.8} color={penPaint.outline} />
                <Typography className="flex-1 text-sm font-medium">{task.title}</Typography>
              </PressableFeedback>
            </Swipeable>
          )}
        </Animated.View>
      ))}
      {open.length === 0 && (
        <View className="flex-row items-center gap-2.5 px-3 py-1">
          <ListTodo size={18} strokeWidth={1.8} color={penPaint.sleeping} />
          <Typography className="text-muted flex-1 text-sm">No open tasks.</Typography>
        </View>
      )}
      {!sleeping &&
        (full ? (
          <Typography
            className="text-pen-rose-ink px-3 py-1 text-sm"
            accessibilityLiveRegion="polite"
          >
            {`${name}'s paws are full. Finish or remove a task first.`}
          </Typography>
        ) : adding ? (
          <View className="gap-1.5">
            <Input
              autoFocus
              accessibilityLabel="Task title"
              placeholder="Task title"
              className="border-pen-line bg-pen-paper rounded-[16px] border"
              value={draft}
              onChangeText={setDraft}
              editable={!busy}
              maxLength={120}
              returnKeyType="done"
              onSubmitEditing={submit}
            />
            <View className="flex-row justify-end gap-2">
              <Button
                size="sm"
                variant="ghost"
                isDisabled={busy}
                onPress={() => {
                  setAdding(false);
                  setDraft('');
                }}
              >
                <Button.Label>Cancel</Button.Label>
              </Button>
              <Button size="sm" isDisabled={busy || !draft.trim()} onPress={submit}>
                <Button.Label>Add task</Button.Label>
              </Button>
            </View>
          </View>
        ) : (
          <Button
            variant="ghost"
            className="self-start"
            isDisabled={busy}
            onPress={() => setAdding(true)}
          >
            <Plus size={18} strokeWidth={1.8} color={penPaint.outline} />
            <Button.Label>Add task</Button.Label>
          </Button>
        ))}
      {done.length > 0 && (
        <View className="gap-1">
          <Button
            variant="ghost"
            className="justify-between px-3"
            accessibilityState={{ expanded }}
            onPress={() => {
              setExpanded(!expanded);
              void Haptics.selectionAsync();
            }}
          >
            <Button.Label className={sleeping ? 'text-pen-sleep-ink' : undefined}>
              Done this week ({done.length})
            </Button.Label>
            {expanded ? (
              <ChevronUp size={17} strokeWidth={1.8} color={penPaint.outline} />
            ) : (
              <ChevronDown size={17} strokeWidth={1.8} color={penPaint.outline} />
            )}
          </Button>
          {expanded &&
            done.map((task) => (
              <Animated.View
                key={task.id}
                entering={FadeIn.duration(180)}
                exiting={FadeOut.duration(150)}
                className="flex-row items-center gap-2.5 px-3 py-1.5"
              >
                <Check size={18} strokeWidth={1.8} color={penPaint.sleeping} />
                <Typography
                  className={`flex-1 text-sm ${sleeping ? 'text-pen-sleep-ink' : 'text-muted'}`}
                >
                  {task.title}
                </Typography>
              </Animated.View>
            ))}
        </View>
      )}
    </View>
  );
}
