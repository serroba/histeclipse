import type { Destination } from './destinations';

export const FLARE_VIEW =
  'galactic=flare&cam=27.13,-167.14,3710000000000&t=2004-12-27T21:30Z&layers=milkyWay&topic=stars&flare=-180';

export const FLARE_DESTINATION: Destination = {
  id: 'magnetar-flare',
  label: 'The magnetar flare',
  topics: ['space'],
  description:
    'Turn a 3D magnetar, then follow its flash across the Milky Way from the ice age to Earth and the Moon in 2004.',
  questions: ['How did a flash from a distant star change Earth’s atmosphere?'],
  searchTerms: ['SGR 1806-20', 'SGR 1806−20', 'gamma rays', 'lunar echo', 'wavefront'],
  body: 'earth',
  frame: { kind: 'years', from: 2004, to: 2004 },
  view: FLARE_VIEW,
};
