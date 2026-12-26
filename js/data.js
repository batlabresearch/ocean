// The ten friends and every sentence the voice says. tools/lines.mjs reads this file to list the recordings.
// big: lives only in the open sea, and is too big for the bubble.
export const FRIENDS = [
  { id: 'clown', en: 'Clownfish', ko: '흰동가리', zh: '小丑鱼', facts: ['I have white stripes.', 'I live in a sea anemone.'], clue: 'Can you find a friend with white stripes?' },
  { id: 'tang', en: 'Blue tang', ko: '남양쥐돔', zh: '蓝吊鱼', facts: ['I am blue, and my tail is yellow.', 'I like to eat seaweed.'], clue: 'Can you find a blue friend?' },
  { id: 'parrot', en: 'Parrotfish', ko: '비늘돔', zh: '鹦嘴鱼', facts: ['My mouth looks like a beak.', 'I nibble on the coral.'], clue: 'Can you find a green friend?' },
  { id: 'butterfly', en: 'Butterflyfish', ko: '나비고기', zh: '蝴蝶鱼', facts: ['I have a small, pointy mouth.', 'I often swim with a partner.'], clue: 'Can you find a yellow friend?' },
  { id: 'seahorse', en: 'Seahorse', ko: '해마', zh: '海马', facts: ['I swim standing up.', 'I hold on to seaweed with my tail.'], clue: 'Who swims standing up?' },
  { id: 'snail', en: 'Sea snail', ko: '소라', zh: '海螺', facts: ['I carry my house on my back.', 'I move very slowly.'], clue: 'Who carries a house on its back?' },
  { id: 'lobster', en: 'Lobster', ko: '바닷가재', zh: '龙虾', facts: ['I have two big claws.', 'I walk on the sand.'], clue: 'Who has two big claws?' },
  { id: 'dolphin', en: 'Dolphin', ko: '돌고래', zh: '海豚', big: 1, facts: ['I talk with whistles and clicks.', 'I go up to the top to breathe.'] },
  { id: 'turtle', en: 'Sea turtle', ko: '바다거북', zh: '海龟', big: 1, facts: ['I swim with my flippers.', 'Baby turtles hatch on the beach.'] },
  { id: 'whale', en: 'Whale', ko: '고래', zh: '鲸鱼', big: 1, facts: ['I breathe air, just like you.', 'I sing long songs under the water.'] },
];
export const BY = Object.fromEntries(FRIENDS.map((f) => [f.id, f])), SMALL = FRIENDS.filter((f) => !f.big).map((f) => f.id);
export const pick = (l) => l[(Math.random() * l.length) | 0];
export const shuffle = (l) => { const a = [...l]; for (let i = a.length - 1; i > 0; i--) { const j = (Math.random() * (i + 1)) | 0; [a[i], a[j]] = [a[j], a[i]]; } return a; };

/** 수족관에서 친구마다 먹는 것 */
export const EATS = { clown: 'shrimp', tang: 'seaweed', parrot: 'seaweed', butterfly: 'shrimp', seahorse: 'shrimp', snail: 'seaweed', lobster: 'clam' };

export const TX = {
  guide: ['Let\'s go bubble fishing!', 'Drag the bubble to a friend.', 'Then wait. Tap, tap. Not yet!', 'When your friend goes in, swipe up!'],
  start: 'Who will come to your bubble?', idle: 'Move your bubble close to a friend.',
  come: 'A friend is coming.', wait: 'Wait for it.', early: 'Not yet. Wait a little.', pull: 'Your friend is in! Swipe up!', swipe: 'Swipe up!', late: 'Oh, it swam away. Let\'s try again.', help: 'The dolphin will help you!',
  look: 'Look who is here!', bye: 'Tap the bubble to say goodbye.', gone: 'Bye-bye!', next: 'Let\'s find another friend!',
  yes: 'Yes! You found it!', no: 'Not this one. Let\'s look again.',
  two: 'Now find two friends. Remember them!', other: 'Great! Who was the other one?', both: 'You found them both!', peek: 'Tap the shell to peek.',
  shadow: 'Who is hiding in the bubble? Look at the shadow, and guess.', right: 'You guessed right!', again: 'Look at the shape again.',
  hello: 'Hello!', big: 'I am too big for your bubble. The wide sea is my home.',
  end: 'What a great fishing trip!', whale: 'Look! Here comes the whale!',
  // 수족관
  take: 'Tap the bubble to take your friend home.', arrive: 'Welcome home!', many: 'This family is big enough. Tap the bubble to say goodbye.',
  home: 'Let\'s go home and feed your friends!', back: 'Welcome back! Your friends missed you.', empty: 'Your aquarium is empty. Let\'s go fishing!', fish: 'Tap the bubble to go fishing.',
  ask: 'What does your friend eat?',
  feed: ['Welcome to your aquarium!', 'What does your friend eat? Look at the picture.', 'Drag the food into the water!'],
  hungry: 'I am hungry!', eats: { seaweed: 'I eat seaweed.', shrimp: 'I eat tiny shrimp.', clam: 'I eat clams.' }, yum: 'Yum, yum! Thank you!', nofood: 'No, thank you.', full: 'Everyone is full and happy!',
  name: (id) => `{${id}}!`,
};
