// Capy Club game registry: the one place to edit the games on the homepage.
//
// Cards appear in this order. Each entry:
//   id          short slug, also used for CSS (card--<id>) and element ids
//   title       display name, shown exactly as written
//   description one line of card copy
//   status      'playable' or 'coming-soon'
//   url         the game's own published https:// address ('' if it has none yet)
//   art         optional illustration shown on the card, relative to src/ ('' for none)
//   scene       background behind the art (e.g. the game's start screen), relative to src/
//   icon        optional placeholder icon when there is no art: 'kart' | 'fish' | 'cafe' | 'draw' | 'beat' ('' for none)
//
// To launch a Coming Soon game: set status to 'playable' and fill in url.
// A playable game with an empty url stays in the Play section and shows "Link unavailable".

export const games = [
  {
    id: 'kart',
    title: 'CAPY KART',
    description: 'Race your capybara around colorful tracks.',
    status: 'playable',
    url: 'https://www.capykart.com/play/',
    art: 'assets/games/kart-logo.webp',
    scene: 'assets/scenes/kart-start.webp',
    icon: 'kart',
  },
  {
    id: 'fish',
    title: 'CAPY FISH',
    description: 'Cast a line with friends and see who lands the biggest fish.',
    status: 'playable',
    url: 'https://tinymana.github.io/Capyfish/play/',
    art: 'assets/games/fish-logo.webp',
    scene: 'assets/scenes/fish-start.webp',
    icon: 'fish',
  },
  {
    id: 'cafe',
    title: 'CAPY CAFE',
    description: 'Blend smoothies, serve customers, and decorate your café.',
    status: 'playable',
    url: 'https://tinymana.github.io/Capycafe/play/',
    art: 'assets/games/cafe-logo.webp',
    scene: 'assets/scenes/cafe-start.webp',
    icon: 'cafe',
  },
  {
    id: 'mart',
    title: 'CAPY MART',
    description: 'Scan the groceries, make change, and race to check out the customer.',
    status: 'playable',
    url: 'https://tinymana.github.io/KapyMart/play/',
    art: 'assets/games/mart-logo.webp',
    scene: 'assets/scenes/mart-start.webp',
    icon: '',
  },
  {
    id: 'dirt',
    title: 'CAPY DIRT',
    description: 'Drive the diggers, haul the dirt, and build it with your crew.',
    status: 'playable',
    url: 'https://tinymana.github.io/CapyDirt/play/',
    art: 'assets/games/dirt-logo.webp',
    scene: 'assets/scenes/dirt-start.webp',
    icon: '',
  },
  {
    id: 'farm',
    title: 'CAPY FARM',
    description: 'Plant, water and pick, then pile the harvest on your hat.',
    status: 'playable',
    url: 'https://tinymana.github.io/Capy-Farm/play/',
    art: 'assets/games/farm-logo.webp',
    scene: 'assets/scenes/farm-start.webp',
    icon: '',
  },
  {
    id: 'draw',
    title: 'CAPY DRAW',
    description: 'A place to draw and doodle with Capy.',
    status: 'coming-soon',
    url: '',
    art: '',
    scene: 'assets/scenes/draw.webp',
    icon: '',
  },
  {
    id: 'beat',
    title: 'CAPY BEAT',
    description: 'Tap along to the beat with Capy.',
    status: 'coming-soon',
    url: '',
    art: '',
    scene: 'assets/scenes/beat.webp',
    icon: '',
  },
  {
    id: 'type',
    title: 'CAPY TYPE',
    description: 'Learn your way around the keyboard with Capy.',
    status: 'coming-soon',
    url: '',
    art: '',
    scene: 'assets/scenes/type.webp',
    icon: '',
  },
];
