import type { Destination } from './destinations';

export const FLARE_VIEW =
  'cam=27.13,122.87,360000000000000&t=2004-12-27T21:30Z&layers=milkyWay&topic=stars&flare=0';

export const FLARE_DESTINATION: Destination = {
  id: 'magnetar-flare',
  label: 'The magnetar flare',
  topics: ['space'],
  description:
    'Follow a gamma-ray wave across the Milky Way from the ice age to 2004, then watch its echo return from the Moon.',
  questions: ['How did a flash from a distant star change Earth’s atmosphere?'],
  searchTerms: ['SGR 1806-20', 'SGR 1806−20', 'gamma rays', 'lunar echo', 'wavefront'],
  body: 'earth',
  frame: { kind: 'years', from: 2004, to: 2004 },
  view: FLARE_VIEW,
};
