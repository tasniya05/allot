# Allot 🦁🦊🐼🦥🦉

**Because you have allot to do.**

Allot is an iPhone app for people who care about too many things at once. Each area of your life is a little pet, and they all share one fixed weekly budget of care. Add another pet and everyone's share gets smaller, just like a parent's time when another child comes along.

<!-- Add 3-4 screenshots here: Home, Pet page, Add a pet (share preview), Sunday check-in -->
<p align="center">
  <img src="docs/home.png" width="220" />
  <img src="docs/pet.png" width="220" />
  <img src="docs/add-pet.png" width="220" />
  <img src="docs/check-in.png" width="220" />
</p>

## Why I built it

As a CS student I'm juggling my degree, LeetCode, job applications, extra study, personal projects and my own sanity. I can't give all of them my best at once, and the honest answer is that some things sit on the back burner. Most habit apps pretend you can do everything every day. Allot is built around the opposite idea: **your care is limited, so share it on purpose, and let the rest rest without guilt.**

## How it works

- **A fixed weekly budget.** You say how many hours a week you really have. That's all the care there is.
- **Pets share it.** Each pet has 1–5 paws. Its share is `paws / total paws × weekly hours`. A new pet shrinks everyone's share, and the app shows you exactly how before you add it.
- **An optional lead.** Pick one pet to lead the week (it must have the most paws), or choose "no lead this week".
- **Feeding = logging time.** Snack (+15m), Meal (+30m), Feast (+60m). Moods (happy / okay / hungry) compare care given against how much of the week has passed.
- **Guilt-free hibernation.** Parked pets sleep, take no share and wake exactly where you left them. Nothing ever dies.
- **Sunday check-in.** See planned vs actual for the week with one honest summary line, choose next week's lead and paws, and decide who naps. The plan switches over on Monday.

## Tech

- **Expo / React Native + TypeScript**, iPhone first
- **Local-first:** all data in one versioned store on the device (AsyncStorage), no accounts
- **Reanimated** for idle, feeding, petting and celebration animations
- **Vitest** unit tests for the core logic (20 tests, fixed dates)
- Built with the AI app builder [Bilt](https://bilt.me), with the product design, rules and prompts written by me

### Project structure

```
app/            screens (home, pet page, add pet, adjust shares, weekly check-in)
components/     UI pieces (PetSprite, ShareEditor, CheckInCelebration, ...)
lib/care.ts     pure share / mood / summary maths
lib/weekPlan.ts weekly records, check-in scheduling, Monday rollover
lib/allotStore.ts  data model, validation, migrations, persistence
lib/__tests__/  unit tests for care.ts and weekPlan.ts
```

### Design decisions

- **Weights, not hours.** Users set paws, not minutes, so shares always add up to the budget and nobody has to balance numbers by hand.
- **Plans are snapshotted weekly.** Shares change as pets are added or put to sleep, so each week keeps a record of its plan. That record makes "planned vs actual" honest, and past weeks are never rewritten.
- **Sunday choices apply on Monday.** Finishing the check-in on Sunday doesn't rearrange the rest of Sunday.
- **One data store.** Everything lives in a single model, so cloud sync can be added later without a rewrite.

## Run it

```sh
npm install
npx expo start      # scan the QR code with Expo Go
npm test            # run the unit tests
```

## What's next

- Sub-tasks per pet (e.g. Uni → "Complete Java tutorial 4")
- Pixel-art sprites for every animal and mood
- Pets that grow over the weeks
- Sign in with Apple and cloud sync
- Long-term "where my time really went" history

---

Made by [@tasniya05](https://github.com/tasniya05)
