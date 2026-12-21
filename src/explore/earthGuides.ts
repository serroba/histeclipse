import type { Article } from './themes';

export const EARTH_GUIDES: readonly Article[] = [
  {
    id: 'chicxulub',
    title: 'The Chicxulub impact',
    section: 'Earth history',
    themes: ['earth', 'life'],
    intro:
      'How do we connect a buried crater in Mexico to the disappearance of species around the world 66 million years ago?',
    view: 'ma=66&scale=all&layers=extinctions&cam=25.3560,-71.0100,3.20&explore=chicxulub',
    action: 'Visit the impact site',
    parts: [
      [
        'The first day in the crater',
        'An asteroid struck a shallow sea near the present-day Yucatán Peninsula. Scientists drilled into a ring of rock uplifted inside the crater. The core records a remarkable sequence, from broken and melted rock to debris swept back in as water returned. The order of the deposits helps reconstruct events within hours of the strike.',
        ['gulick2019', 'morgan2016'],
      ],
      [
        'A thin layer across the world',
        'Far from the crater, material thrown out by the impact marks the boundary between the Cretaceous and Paleogene. Its appearance coincides with an abrupt loss of species, including ammonites and all non-avian dinosaurs. This timing is one reason researchers identify the impact as the main cause of the mass extinction.',
        ['schulte2010', 'hull2020'],
      ],
      [
        'What about the volcanoes?',
        'The Deccan Traps in India were also erupting around this time. Schoene and colleagues and Sprain and colleagues reached different conclusions about the timing of the largest eruptions relative to the impact. That difference matters when estimating how much volcanic activity contributed to the environmental changes.',
        ['schoene2019', 'sprain2019', 'hull2020'],
      ],
    ],
    related: [
      'library/mass-extinction-events/#extinction-k-pg-extinction',
      'science/impacts/',
      'stories/dinosaurs/',
      'science/volcanoes/',
    ],
  },
  {
    id: 'continental-drift',
    title: 'Continental drift',
    section: 'Earth history',
    themes: ['earth'],
    intro:
      'Bring Africa and South America back together. What evidence can tell us how the continents fitted and how they moved apart?',
    view: 'ma=250&scale=all&layers=plates&cam=0,20,3',
    action: 'Reconstruct Pangaea',
    parts: [
      [
        'Match the rocks',
        'The outlines of modern coastlines offer a clue, but sea level changes where a coastline falls. A stronger test is to bring together rock belts of the same age and look for fossils that occur on both sides of an ocean. A reconstruction has to explain many of these matches at once.',
        ['torsvikCocks', 'merdith2021'],
      ],
      [
        'Read the ocean floor',
        'New ocean crust forms along spreading ridges. As the plates separate, older crust moves away on either side. Mapping the ages of the surviving ocean floor helps reconstruct when an ocean opened. Where one plate sinks beneath another, some of that record disappears.',
        ['seton2020', 'cao2024'],
      ],
      [
        'How far east or west?',
        'Magnetic minerals can preserve the direction of Earth’s field when a rock formed. They constrain past latitude much better than longitude. Turn the plate outlines on and off as you move towards the present. The surface and the outlines come from different reconstructions, revealing where their assumptions matter.',
        ['torsvik2012', 'steinberger2008', 'paleodem', 'cao2024'],
      ],
    ],
    related: [
      'science/plates/',
      'science/deep-evidence/',
      'science/ancient-australia/',
      'library/geological-time/#Permian',
    ],
  },
  {
    id: 'ice-ages',
    title: 'Ice ages',
    section: 'Earth history',
    themes: ['earth', 'climate'],
    intro:
      'At the last glacial maximum, ice covered much of northern North America and Europe. Follow the water from the ocean onto land and back again.',
    view: 'ma=0.021&scale=ice&layers=sealevel&cam=55,-40,3',
    action: 'Map the last glacial maximum',
    parts: [
      [
        'Where did the shoreline go?',
        'As ice accumulated on land, global sea level fell roughly 120 metres below today’s level. Broad areas of shallow seabed became dry land. Compare a steep coastline with a shallow shelf on the globe. The same vertical change moves the shoreline much farther across the shelf.',
        ['spratt', 'bintanja', 'etopo2022'],
      ],
      [
        'Finding the ice margin',
        'Researchers trace former ice margins using landforms and deposits left as ice advanced and retreated. The simulator combines outlines compiled for selected times with a model that reconstructs ice thickness and extent. Move the date forward in small steps to see how the margins change.',
        ['batchelor', 'paleomist'],
      ],
      [
        'A coastline with limits',
        'The map applies past sea levels to modern land elevations and ocean depths. Ice also deforms the land beneath it, so a local shoreline can differ from this simple estimate. Use the view to compare regions, and check local evidence before placing a site on an ancient coast.',
        ['paleomist', 'etopo2022', 'spratt'],
      ],
    ],
    related: [
      'science/ice-surface/',
      'science/sealevel/',
      'science/ancient-australia/',
      'science/greenhouse-gases/',
    ],
  },
  {
    id: 'human-migration',
    title: 'Human migration out of Africa',
    section: 'Human history',
    themes: ['people', 'life'],
    intro:
      'Which routes did people take out of Africa? Compare two readings of genetic evidence and see what dated sites can add to the map.',
    view: 'ma=0.06&scale=ice&layers=humans&cam=20,40,3',
    action: 'Compare migration routes',
    parts: [
      [
        'Two routes, two kinds of DNA',
        '[Macaulay and colleagues](doi:10.1126/science.1109792) traced mitochondrial lineages in South and Southeast Asia and proposed a rapid dispersal along a southern coastal route through Arabia and India. [Pagani and colleagues](doi:10.1016/j.ajhg.2015.04.019) compared whole genomes from Egypt and Ethiopia with other populations. Their analysis favoured a northern route through Egypt and Sinai.',
        ['humanRoutes'],
      ],
      [
        'What the samples represent',
        'Mitochondrial DNA follows a maternal line. Whole genomes trace many lines of descent, but later movements of people can change the genetic patterns in a region. The two studies use different samples to reconstruct the past. Neither can trace the footsteps of a particular group.',
        ['humanRoutes', 'aadr'],
      ],
      [
        'Compare a point with a path',
        'Open a dated site and read how its age was estimated. A find can place people in a region during a range of time. The lines between regions are proposed routes. The dispersal overlay asks a different question, modelling how changing climate could have affected movement. Compare its timing with the sites.',
        ['humanFinds', 'timmermann', 'humanRoutes'],
      ],
    ],
    related: [
      'science/humans/',
      'science/genomes/',
      'science/ancient-australia/',
      'science/dating/',
    ],
  },
  {
    id: 'ancient-australia',
    title: 'Ancient Australia',
    section: 'Human history',
    themes: ['people', 'earth', 'life'],
    intro:
      'Australia has had many coastlines. Compare the continent in dinosaur times with the much more recent landscape that people reached during the ice ages.',
    view: 'ma=0.06&scale=ice&cam=-15,135,3&layers=humans',
    action: 'Visit Madjedbebe',
    alternate: [
      'ma=100&scale=all&layers=plates,fossils&cam=-46.33,122.81,3',
      'See Australia in the Cretaceous',
    ],
    parts: [
      [
        'A continent far to the south',
        'A hundred million years ago, Australia was still joined to Antarctica. The Cretaceous view moves the fossil localities back with the continent. Compare their ancient latitudes with the places where researchers recover those fossils today.',
        ['paleodem', 'gplates', 'pbdb'],
      ],
      [
        'Crossing to Sahul',
        'Lower sea levels during the ice ages joined Australia and New Guinea into a larger landmass called Sahul. Water crossings still separated Sahul from Southeast Asia. [Kealy and colleagues](doi:10.1016/j.jhevol.2018.10.003) modelled paths through the islands to the north. [Bird and colleagues](doi:10.1016/j.quascirev.2018.04.027) examined a possible southern crossing from Timor. A feasible crossing alone cannot tell us which route people took.',
        ['humanRoutes', 'spratt'],
      ],
      [
        'How old is the earliest evidence?',
        'At Madjedbebe rock shelter, [Clarkson and colleagues](doi:10.1038/nature22968) reported tools and pigments in sediments dated to around 65,000 years ago. [O’Connell and colleagues](doi:10.1073/pnas.1808385115) challenged the association of the objects with the oldest sediment and argued for a later arrival around 50,000 years ago. The key question is whether the objects and the surrounding grains were deposited together.',
        ['humanFinds'],
      ],
    ],
    related: [
      'science/human-migration/',
      'science/ice-ages/',
      'science/continental-drift/',
      'library/geological-time/#Cretaceous',
    ],
  },
  {
    id: 'early-civilizations',
    title: 'Early civilizations',
    section: 'Human history',
    themes: ['people'],
    intro:
      'How do we map a society before its borders are well documented? Compare the evidence for farming, towns and political control in the ancient Near East.',
    view: 't=-2999-06-01T12:00Z&layers=ways,empires&cam=32,40,3',
    action: 'See the Near East in 3000 BCE',
    parts: [
      [
        'Begin with the land',
        'Look along the Nile and across the Tigris and Euphrates region. The Ways of life layer draws on archaeologists’ assessments of land use. Each area shows which practices were most widespread at the nearest surveyed time. A large region dominated by farming can also contain towns and pastoral communities.',
        ['archaeoglobe'],
      ],
      [
        'Compare settlements and states',
        'Switch between Ways of life and States and empires. The first layer describes activity across a region. The second reconstructs areas of political authority. A blank space on a political map can reflect a gap in the historical catalogue even where archaeology records human activity.',
        ['archaeoglobe', 'cliopatria', 'ohm'],
      ],
      [
        'Whose calendar?',
        'An archaeological period has a place as well as a date. Different researchers can use the same period name for different intervals. Try the Named periods layer and compare its geographic scope with the political boundaries. A change in a period label need not coincide with a change of ruler.',
        ['periodo', 'cliopatria'],
      ],
    ],
    related: [
      'science/ways/',
      'science/periods/',
      'science/empires-cliopatria/',
      'science/empires-ohm/',
      'eclipses/babylon-621-bce/',
    ],
  },
  {
    id: 'global-warming',
    title: 'Global warming',
    section: 'Climate change',
    themes: ['climate'],
    intro:
      'How much has Earth warmed? Compare six global temperature records and learn why they differ slightly even when they show the same long-term trend.',
    view: 't=2023-07-01T12:00Z&layers=warming&yw=1850,2024',
    action: 'Compare temperature records',
    parts: [
      [
        'What does zero mean?',
        'A temperature anomaly measures the difference from a reference average. The chart uses the years 1850–1900. A value of one degree means the global surface was one degree warmer than that reference. Datasets that begin later are aligned using the years they share with longer records.',
        ['chen2021', 'hadcrut5', 'berkeleyEarth'],
      ],
      [
        'Six ways to estimate the average',
        'Four records combine land and sea measurements. Two reanalyses combine observations with weather models. Their coverage and treatment of missing observations differ. Look at the spread between the lines early in the record, when fewer places had measurements, and compare it with recent decades.',
        ['hadcrut5', 'berkeleyEarth', 'noaaGlobalTemp', 'gistemp4', 'era5', 'jra3q'],
      ],
      [
        'A warm year and a warming planet',
        'El Niño can raise global temperatures for a time. Large volcanic eruptions can cool them. Use the El Niño and La Niña strips below the chart to compare individual peaks, then look across decades. Human emissions of greenhouse gases drive the sustained warming seen across the records.',
        ['fosterRahmstorf2011', 'cpcOni', 'chen2021', 'lee2021'],
      ],
    ],
    related: [
      'science/warming/',
      'science/enso/',
      'science/greenhouse-gases/',
      'science/climate-projections/',
    ],
  },
  {
    id: 'greenhouse-gases',
    title: 'Greenhouse gases',
    section: 'Climate change',
    themes: ['climate'],
    intro:
      'How can we compare air from an ice age with air measured on a mountain today? Follow carbon dioxide and methane from ice cores to modern instruments.',
    view: 'ma=0.021&scale=ice&layers=air&cam=-75,25,3',
    action: 'Read ice-age air from the cores',
    alternate: ['t=2020-01-01T12:00Z&layers=air&yw=1750,2024', 'Compare with the industrial era'],
    parts: [
      [
        'Why these gases matter',
        'Earth emits infrared radiation as it cools. Carbon dioxide and methane absorb and emit some of that radiation. Increasing their concentration reduces the heat escaping to space at first. The surface and lower atmosphere warm as the climate adjusts.',
        ['chen2021', 'ar6AnnexIII', 'lee2021'],
      ],
      [
        'Air sealed in ice',
        'Snow compresses into ice, trapping bubbles of air. The gas in a bubble can be younger than the ice around it because air circulates through the snow until the pores close. Compare the carbon dioxide and methane records over several glacial cycles, paying attention to their different concentration scales.',
        ['bereiter', 'loulergue'],
      ],
      [
        'Where measurements meet',
        'The calendar view uses an Antarctic ice-core record of carbon dioxide through 1958 and annual measurements from Mauna Loa starting in 1959. The change in method is worth finding on the graph. Farther back in geological time, the estimates rely on indirect evidence preserved in rocks and fossils.',
        ['bereiter', 'maunaLoa', 'foster', 'mills'],
      ],
    ],
    related: [
      'science/air/',
      'science/ice-ages/',
      'science/industrial/',
      'science/global-warming/',
    ],
  },
  {
    id: 'climate-projections',
    title: 'Climate projections',
    section: 'Climate change',
    themes: ['climate'],
    intro:
      'What would two degrees of global warming mean where you live? Compare local changes in temperature and rainfall, then check how closely the models agree.',
    view: 'layers=futures&cam=-24,134,4&climate=2:temperature:agreement',
    action: 'Map a world two degrees warmer',
    alternate: [
      'layers=futures&cam=-24,134,4&climate=2:precipitation:agreement',
      'Compare changes in precipitation',
    ],
    parts: [
      [
        'A global average, many local changes',
        'The two-degree setting refers to the global average above 1850–1900. The map shows how much each region warms when simulations reach that level. Select two locations at different latitudes and compare the local values. A global target can correspond to very different changes at the two sites.',
        ['lee2021', 'ar6Ch4Data'],
      ],
      [
        'When does that happen?',
        'Different emissions pathways reach a given warming level at different times, and some may never reach it. The warming-level maps average changes over twenty years around the crossing in each simulation. A timeline scenario instead follows one pathway through calendar years.',
        ['lee2021', 'ar6Ch4Data'],
      ],
      [
        'Read the agreement overlay',
        'For rainfall, check whether the models agree on wetter or drier conditions. A weak signal means the change is hard to distinguish from natural variation. Conflicting signals mean models detect change but disagree about its direction. Even a robust direction leaves uncertainty about the amount.',
        ['ar6Ch4Data', 'lee2021'],
      ],
    ],
    related: [
      'science/futures/',
      'science/global-warming/',
      'science/ocean-heat/',
      'science/amoc/',
    ],
  },
];
