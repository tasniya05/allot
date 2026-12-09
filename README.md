# Allot

**Because you have allot to do.**

Allot is an iPhone app for people who care about too many things at once. Each area of your life is a little pet, plant or icon, and they all share one fixed weekly budget of care. Add another area of focus and everyone's share gets smaller.

<!-- Add 3-4 screenshots here: Home, Pet page, Weekly check-in, History (bonus: Plants theme / dark mode) -->
<p align="center">
  <img src="docs/home.png" width="200" />
  <img src="docs/pet.png" width="200" />
  <img src="docs/check-in.png" width="200" />
  <img src="docs/history.png" width="200" />
</p>

## Why I built it

As a CS student I'm juggling my degree, LeetCode, job applications, extra study, personal projects and my own sanity. I can't give all of them my best at once, and the honest answer is that some things sit on the back burner. Most habit apps pretend you can do everything every day. Allot is built around the opposite idea: **your care is limited, so share it on purpose, and let the rest rest without guilt.**

## How it works

- **A fixed weekly budget.** You say how many hours a week you really have. That's all the care there is.
- **Areas share it.** Each area has 1–5 paws (or leaves, or dots). Its share is `paws / total paws × weekly hours`. A new area shrinks everyone's share, and the app shows you exactly how before you add it.
- **Automatic leads.** The awake areas with the most paws get crowns. If everyone has the same number of paws, it's an equal-load week with no lead.
- **Logging time.** Quick buttons (+15m, +30m, +1h) or a custom amount. Moods compare care given against how much of the week has passed.
- **Tasks with honest estimates.** Each area holds up to 5 tasks (e.g. Uni → "Complete Java tutorial 4"), with an optional size. When you finish a task, the app asks how long it really took, so you see "Estimated 1h · took 2h 15m".
- **Guilt-free hibernation.** Parked areas nap, take no share and wake exactly where you left them. Nothing ever dies.
- **Weekly check-in, on your day.** Pick your check-in day. See planned vs actual care, decide who naps, and set next week's shares. The new plan starts the day after your check-in.
- **Where my time went.** History shows planned vs actual over past weeks, plus how far off your task estimates usually are.
- **All done for now.** Finished an area of your life? Archive it (Pets: wave goodbye, Plants: harvest). Its history is kept and you can bring it back.
- **Fix mistakes.** A time log lets you edit or delete any entry without rewriting past plans.

### Themes

| | Pets | Plants | Minimal |
|---|---|---|---|
| Looks like | Lion, fox, panda, sloth, owl | Sunflower, fern, bamboo, succulent, bonsai | Icons that match the area (📖 uni, 💼 career) |
| Logging | Snack / Meal / Feast | Quick check / Prune & tidy / Big session | +15 / +30 / +60 |
| Moods | Happy / Okay / Hungry | Thriving / Okay / Neglected | On track / Behind / Far behind |
| Speech | Friendly lines | Plant puns | None |

Switching theme never changes your data. Every theme works in light and dark mode.

## Tech

- **Expo / React Native + TypeScript**, iPhone first
- **Local-first:** all data in one versioned store on the device (AsyncStorage) with migrations, no accounts
- **Reanimated** for idle, feeding, petting and celebration animations; **react-native-svg** for the illustrations
- **Vitest:** 69 unit tests on the core logic (shares, moods, week plans, tasks, history, themes, store), all with fixed dates
- Built with the AI app builder [Bilt](https://bilt.me), with the product design, rules and prompts written by me

### Project structure

```
app/                 screens (home, companion page, check-in, history, settings, time log, ...)
components/          UI pieces (CompanionSprite, ShareEditor, CareComparisonBar, ...)
lib/care.ts          pure share / mood / lead / summary maths
lib/weekPlan.ts      weekly records, check-in day, plan rollover
lib/tasks.ts         tasks, sizes and time-taken
lib/history.ts       planned vs actual over time, estimate accuracy
lib/careLogs.ts      editing and deleting logged time
lib/companions.ts    archive, restore and delete
lib/themes/          Pets / Plants / Minimal theme packs (art, wording, icons)
lib/allotStore.ts    data model, validation, migrations, persistence
lib/__tests__/       unit tests
```

### Design decisions

- **Weights, not hours.** Users set shares, not minutes. Shares always add up to the budget and nobody has to balance numbers by hand.
- **The lead is derived, not chosen.** Whoever has the most priority leads, so there's no separate setting to keep in sync.
- **Plans are snapshotted weekly.** Shares change as areas are added or put to sleep, so each week keeps a record of its plan. That makes "planned vs actual" honest, and editing logged time never rewrites a past plan.
- **Check-in choices apply from the next week.** Finishing your check-in doesn't rearrange the rest of the current day.
- **Themes are skins over one data model.** Each area stores a "kind", and each theme decides how to draw and name it, so switching is instant and lossless.
- **One data store.** Everything lives in a single model, so cloud sync can be added later without a rewrite.

## Run it

```sh
npm install
npx expo start      # scan the QR code with Expo Go
npm test            # run the unit tests
```

## What's next

- Donut chart on Home (plan vs reality) and week columns in History
- Quick-add tasks from Home, with smart time parsing ("Java tutorial 4 ~1h")
- A start/stop timer for logging time
- Check-in reminders
- Backup and export
- Areas that grow over the weeks
- Sign in with Apple and cloud sync

