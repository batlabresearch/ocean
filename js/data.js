// The eleven friends and every sentence the voice says. tools/lines.mjs reads this file to list the recordings.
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
  { id: 'whaleshark', en: 'Whale shark', ko: '고래상어', zh: '鲸鲨', big: 1, facts: ['I am the biggest fish in the sea.', 'I breathe with my gills.'] },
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
  // 하루 사용 시간이 다 되어 갈 때와 잠들 때
  bed: { soon: 'The sea friends are getting sleepy. You can play one more game!', night: 'The sea friends are sleepy now. Good night!', hush: 'Hush. The sea friends are sleeping. See you tomorrow!', bye: 'See you tomorrow!' },
  name: (id) => `{${id}}!`,
  // 바다 집 설계하기. needs 는 친구가 바라는 것, wrong 은 왜 못마땅한지
  house: {
    call: 'Tap the house to build homes in the sea.', hi: 'Let\'s build homes in the sea!', look: 'Every friend likes a different place. Look at the little pictures.',
    water: 'The water flows this way. A big rock stops the water.', sun: 'The sunlight shines only here.', move: 'You can move the sun!', flip: 'Tap the pump, and the water turns around.',
    drag: 'Drag a friend to a good home.', carry: 'Now you can move the homes, too! Drag each home to a good place.', stay: 'This home stays here.', check: 'When everyone has a home, tap the big button.',
    needs: { home: { anemone: 'I live in a sea anemone.', coral: 'My home is the coral.', weed: 'I hold on to seaweed with my tail.', lettuce: 'My home is the green sea lettuce.', cave: 'I live in a rocky cave.' }, calm: 'I like calm water.', flow: 'I like strong water.', sun: 'I like bright sunlight.', anemone: 'My anemone needs sunlight.', dark: 'I like the dark.', far: 'I do not want to live next to the lobster.', pair: 'I want to live next to my partner.', rock: 'A big rock stops the water.' },
    wrong: { home: 'This is not my home.', calm: 'Oh no, the water is too strong!', flow: 'The water is too calm here.', sun: 'It is too dark here.', dark: 'It is too bright here!', far: 'The lobster is too close!', pair: 'Where is my partner?' },
    good: 'I love my new home!', empty: 'Someone still needs a home.', change: 'What can we change?', help: 'Look here! Try this place.', done: 'Everyone has a perfect home!', more: 'Here come more friends!',
    deco: ['Now make your aquarium pretty!', 'Drag the things you like into the water.', 'Drag something out of the water to take it away.', 'Tap the big button when you are done.'], pretty: 'How pretty!', full: 'The aquarium is full. Take something out first.', live: 'Look! Your friends like it, too.',
  },
  // 누가 숨 쉬러 올라갈까? look 은 꼬리 보는 법, air 는 차례 정하는 법
  breath: {
    call: 'Tap the whale to see who comes up to breathe.', hi: 'Some sea friends breathe air, just like you.', who: 'Who will go up to breathe?', pick: 'Tap a friend who goes up.',
    look: { dolphin: 'A dolphin moves its tail up and down.', whale: 'A whale moves its tail up and down.', fish: 'A fish moves its tail from side to side.' }, dark: 'Now you only see shadows. Watch how they move.', check: 'When you have picked them all, tap the big button.',
    yes: 'I go up to breathe!', too: 'I go up to breathe, too!', stay: 'I stay down here.', gills: 'I breathe with my gills.', tail: 'My tail goes up and down.', side: 'My tail goes from side to side.', flip: 'I swim with my flippers.', big: 'I am very big, but I am a fish.', good: 'You found them all!', retry: 'Let\'s watch once more.',
    air: ['These friends are holding their breath.', 'The bubbles show how much air is left.', 'Going up one step uses one bubble.', 'When a friend goes up, the others use one bubble, too.', 'Tap the seaweed to open the way.'],
    first: 'Who has to go first?', next: 'Who goes next?', short: 'Oh no, I do not have enough air!', again: 'Let\'s think again.', help: 'Look here! This friend cannot wait.', fresh: 'Everyone has fresh air!', you: ['Now you breathe, too!', 'Breathe in, and breathe out.'],
  },
};
