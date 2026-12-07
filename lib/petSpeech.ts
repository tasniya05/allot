import type { Animal } from './allotStore';
import type { Mood } from './care';

export const petSpeech: Record<Animal, Record<Mood, string>> = {
  lion: {
    happy: "We're on a roll!",
    okay: 'A little roar goes a long way.',
    hungry: 'Miss you! Got a minute for me?',
  },
  fox: {
    happy: 'Look at us, making clever little moves.',
    okay: 'Small steps? That’s a clever plan.',
    hungry: 'I saved us a cozy little corner.',
  },
  panda: {
    happy: 'This calls for a little panda dance!',
    okay: 'A little care makes a lovely day.',
    hungry: 'I have a hug ready whenever you are!',
  },
  sloth: {
    happy: 'Ahh, this is nice.',
    okay: 'Slow and steady feels pretty good.',
    hungry: "No rush... but I'm here.",
  },
  owl: {
    happy: 'Little moments make a good week.',
    okay: 'Even a little time is time well spent.',
    hungry: 'When you’re ready, we can sit a while.',
  },
};

export const pettingSpeech: Record<Animal, string> = {
  lion: "Heh. Don't tell anyone I liked that.",
  sloth: 'Mmm... more...',
  owl: 'Hoo. Thank you.',
  fox: 'Okay, that was nice.',
  panda: 'Again! Again!',
};

export const sleepingSpeech = 'Just resting my eyes.';
export const wakingSpeech = 'Kept your spot warm.';
