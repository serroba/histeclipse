/**
 * What the first visit's tour says at each stop (#1556, #1568): a question a newcomer might have,
 * how the control answers it in everyday words, and one thing to try. Kept apart from the tour's
 * workings in `tour.ts`.
 */

/**
 * One pointer: the first of its targets on screen, a question a newcomer might have, and how
 * this control answers it, in everyday words rather than the site's or a field's own terms.
 */
export interface TourStop {
  /** Selectors, in order of preference; a stop with none on screen is passed over. */
  readonly targets: readonly string[];
  /** A question the control answers, as a visitor would ask it. */
  readonly title: string;
  /** How to get the answer, naming the buttons as they read on screen. */
  readonly text: string;
  /** One thing to do now, to see it work. */
  readonly try?: string;
}

/** Dates first, then the top's tools and views, then the rail at the side. */
export const TOUR_STOPS: readonly TourStop[] = [
  {
    targets: ['.time-scale'],
    title: 'How far back in time can I go?',
    text:
      'All the way to the birth of the Earth. These buttons set how much of the past the bar ' +
      'below covers: Industrial era is the last 270 years; Holocene the 11,700 years since the ' +
      'last ice age ended; Ice ages the last 2.6 million years; 540 Myr (million years) the age ' +
      'of animals; and 4.6 Gyr (billion years) the whole life of the planet. That far back, ' +
      'the bar counts years ago, and Ma means a million years ago.',
    try:
      'After the tour, tap Ice ages and drag the bar to near its right end, about 20,000 ' +
      'years ago, then turn the globe to the north: ice covered much of North America and Europe.',
  },
  {
    targets: ['.history-track:not(.cycle-track)'],
    title: 'What did the world look like back then?',
    text:
      'Drag along this bar to move through time: the globe and the notes beside it change to ' +
      'show that moment. ▶ lets the years run by themselves. − shows more time on the bar and ' +
      '+ less, for a closer look at a few years.',
    try: 'Press ▶ and watch the years go by.',
  },
  {
    targets: ['.timeline'],
    title: 'What happened in a particular year?',
    text:
      'Type a year in the box and press Enter. ‹ and › step one year back or forward, and ⇅ ' +
      'opens a wheel to spin to a year. Beside it, CE (the same as AD) switches to BCE for the ' +
      'years before year 1, also called BC.',
    try: 'Type 1900 and press Enter, then press ▶ to watch the world change since then.',
  },
  {
    targets: ['.hud-tools'],
    title: 'Where do I start?',
    // Each named by its icon too: on a phone these buttons show the icon alone (#1593).
    text:
      'Explore, the compass, lists ready-made places to visit, grouped by subject (space, the ' +
      'Earth, life, people) with the questions each one answers. Layers, the stack of sheets, ' +
      'picks what is drawn on the globe, such as temperatures, ocean currents, volcanoes or ' +
      'empires. Search, the magnifying glass, finds a place, an event or a word. Animals, the ' +
      'bone, follows an animal’s family back through time; on a phone it is under ⋯, with ' +
      'Boundaries and Full view.',
    try:
      'After the tour, open Explore (the compass): each place in it lists the questions it ' +
      'answers, such as “What did an ancient eclipse look like?”',
  },
  {
    targets: ['.viewpoints'],
    title: 'What would I see from somewhere else?',
    text:
      'Orbit lets you spin the Earth freely, as from space. Moon from Earth shows the Moon as ' +
      'it looked from the ground that day. Earth from Moon and Earthrise put you on the Moon, ' +
      'looking back home. Sky shows the sky above you at that moment, day or night, with the ' +
      'stars where people saw them then. On a phone they are under View.',
    try: 'Tap Sky and drag to look around. By day the stars are faint, as they are outside.',
  },
  {
    targets: ['.zoom-parts'],
    title: 'How big is our corner of space?',
    text:
      'Slide to move away from the Earth: past the Moon, out to the planets circling the Sun, ' +
      'and on beyond Neptune to the icy belt at the edge. The names jump straight to each ' +
      'distance; + and − move in or out a step.',
    try: 'Tap Planets to see where the Earth is among its neighbours.',
  },
  {
    targets: ['.rail-icons'],
    title: 'What else can I show?',
    text:
      'Each icon here adds something to the view: spacecraft, eclipses, volcanoes, empires, ' +
      'warming, ocean currents and more. Tap one to switch it on, and again to switch it off. ' +
      'The icons have no words beside them: the last one, All layers, lists them all by name ' +
      '(on a computer, resting the pointer on an icon names it too). The clicking arrow, Why ' +
      'here?, tells you what is at any spot you tap on the globe, and where that ' +
      'information comes from.',
    try:
      'Open All layers, the last icon, and switch on Eclipses: the year’s eclipses appear on ' +
      'the bar; pick one to see where the Moon’s shadow fell.',
  },
];
