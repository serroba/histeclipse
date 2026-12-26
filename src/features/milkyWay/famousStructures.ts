/**
 * Famous clusters of galaxies and larger structures (#1938): collisions that show dark matter,
 * clusters that lens, and the superclusters, walls and voids of the cosmic web. Every figure from
 * the paper that measured it, as in `famousObjects`. Sizes and masses printed per h (h = H0 / 100)
 * are given here at the site's expansion rate.
 */

import { mlyFromMpcOverH } from '../../astro/expansion';
import type { FamousObject } from './famousObjects';

export const STRUCTURES: readonly FamousObject[] = [
  {
    id: 'great-attractor',
    name: 'Great Attractor',
    kind: 'structure',
    ra: 199.6,
    dec: -53.7,
    redshift: 0.0145,
    measured:
      'Direction (galactic longitude 307°, latitude 9°) and distance (4,350 ± 350 km/s of expansion, here as a redshift of 0.0145) from [Lynden-Bell et al. (1988)](lyndenBell1988), turned into right ascension and declination for this site.',
    question: 'What is pulling the Milky Way?',
    story:
      'In the 1980s the galaxies round us were found to be streaming together at about 600 km/s, all towards one part of the sky ([Dressler et al. 1987](dressler1987)). [Lynden-Bell et al. (1988)](lyndenBell1988) fitted the flow as the pull of one great mass: the Great Attractor. It lies behind the Milky Way’s own disc, where dust hides it. At its heart is the Norma Cluster, about a thousand trillion Suns ([Woudt et al. 2008](woudt2008Norma)).',
    estimates: [
      {
        quantity: 'How much of our motion it causes',
        values: [
          {
            value: 'nearly all of the flow',
            method:
              'one great mass of about 54,000 trillion Suns (for the expansion rate they used) fitted to the motions of 400 elliptical galaxies',
            source: '[Lynden-Bell et al. 1988](lyndenBell1988)',
          },
          {
            value: 'about 44%',
            method:
              'from the pull of X-ray clusters across the sky; the other 56% comes from structures farther away, the Shapley Supercluster the largest',
            source: '[Kocevski & Ebeling 2006](kocevskiEbeling2006)',
          },
          {
            value: 'it is the heart of our supercluster',
            method:
              'galaxy motions mapped in 3D flow towards the Norma and Centaurus clusters: Laniakea, about 100,000 trillion Suns, all flowing in',
            source: '[Tully et al. 2014](tully2014Laniakea)',
          },
        ],
      },
    ],
    tryIt:
      'Pick the Shapley Supercluster from the list: it lies beyond the Great Attractor, in much the same part of the sky, and pulls on us too.',
  },
  {
    id: 'laniakea',
    name: 'Laniakea',
    kind: 'structure',
    ra: 202.5,
    dec: -47.75,
    redshift: 0.0164,
    diameterMly: mlyFromMpcOverH(120),
    measured:
      'Centre, the middle of the region its galaxies flow to (supergalactic −4,700, 1,300, −500 km/s, turned into right ascension, declination and redshift for this site), and extent, 12,000 km/s of expansion, from [Tully et al. (2014)](tully2014Laniakea). The circle is 580 million light-years across at this site’s expansion rate, and 520 million at theirs.',
    question: 'What is the Milky Way’s largest address?',
    story:
      'Take away the expansion of space, and galaxies still drift, pulled by the mass around them. [Tully et al. (2014)](tully2014Laniakea) mapped that drift and drew a border where it parts, like the ridge between two rivers. Everything inside flows to one region, near the Norma and Centaurus clusters: about 100,000 trillion Suns, ourselves near the edge. They named it Laniakea, from the Hawaiian for heaven and spacious.',
    estimates: [
      {
        quantity: 'Whether it is a basin of its own',
        values: [
          {
            value: 'yes, and it is ours',
            method: 'from the motions of some 8,000 galaxies',
            source: '[Tully et al. 2014](tully2014Laniakea)',
          },
          {
            value: 'yes or no, by the method',
            method:
              'from a larger catalogue of distances: it shows with galaxies taken singly, and joins the Shapley Supercluster’s basin with galaxies taken in groups',
            source: '[Dupuy & Courtois 2023](dupuyCourtois2023)',
          },
          {
            value: 'likely, but only about 40% likely to be ours',
            method:
              'from many trial maps fitted to 38,000 groups of galaxies; we more probably belong to Shapley’s basin',
            source: '[Valade et al. 2024](valade2024Basins)',
          },
        ],
      },
    ],
    tryIt:
      'Zoom to it and out until the dashed circle shows: the Milky Way lies just inside it. The real border is not round.',
  },
  {
    id: 'shapley-supercluster',
    name: 'Shapley Supercluster',
    kind: 'structure',
    ra: 196.4908,
    dec: -33.0675,
    redshift: 0.048,
    diameterMly: mlyFromMpcOverH(75),
    measured:
      'Position from [NED](nasaIpacNed). Redshift 0.048, its main sheet at 14,500 km/s, and its extent, 30 × 75 h⁻¹ Mpc, from [Proust et al. (2006)](proust2006Shapley); the circle is the longer side, 360 million light-years at this site’s expansion rate.',
    question: 'What is the biggest crowd of galaxies near us?',
    story:
      'In 1930 Harlow Shapley noticed an unusually rich cloud of faint galaxies in Centaurus ([Shapley 1930](shapley1930)). Its main sheet of galaxies fills the whole of a survey 360 million light-years long, and if its galaxies trace its mass it holds some 74,000 trillion Suns ([Proust et al. 2006](proust2006Shapley)). Its crowded core is falling in on itself ([Reisenegger et al. 2000](reisenegger2000Shapley)).',
    tryIt:
      'Zoom to it and out until the dashed circle shows: a whole supercluster, and still small against the survey’s galaxies beyond.',
  },
  {
    id: 'bootes-void',
    name: 'Boötes Void',
    kind: 'structure',
    ra: 222.95,
    dec: 45.8,
    redshift: 0.0517,
    diameterMly: mlyFromMpcOverH(62),
    measured:
      'Centre (14h50m, +46°, 1950, turned to 2000 for this site) and redshift (15,500 km/s) from [Kirshner et al. (1987)](kirshner1987Bootes). Its radius there, 31 h⁻¹ Mpc, makes the circle 300 million light-years across at this site’s expansion rate.',
    question: 'Are there holes in the universe?',
    story:
      'In 1981 three deep patches of sky, 35° apart in Boötes, all showed the same gap: one galaxy over a stretch of redshift that should have held about 25 ([Kirshner et al. 1981](kirshner1981Bootes)). A wider survey found a roughly round hole some 300 million light-years across, where 31 of their galaxies were expected and none was found; only a few faint galaxies lie inside ([Kirshner et al. 1987](kirshner1987Bootes)).',
    tryIt:
      'Zoom to it and out until the dashed circle shows: the survey’s galaxies thin out inside it, where the strip crosses it.',
  },
  {
    id: 'sloan-great-wall',
    name: 'Sloan Great Wall',
    kind: 'structure',
    ra: 168,
    dec: 0,
    redshift: 0.073,
    diameterMly: mlyFromMpcOverH(450 * 0.71),
    measured:
      'Median redshift 0.073 and length, 450 Mpc for H0 = 71, from [Gott et al. (2005)](gott2005Map); the circle is that length, 1.5 billion light-years at this site’s expansion rate. Its centre is placed here at the middle of the stretch of sky the paper maps it across, right ascension 8.7h to 13.7h, on the equator.',
    question: 'What is the longest wall of galaxies?',
    story:
      'In a map of the universe from the Sloan Digital Sky Survey, a chain of superclusters stretches 1.37 billion light-years, 80% longer than the Great Wall that Geller and Huchra found nearer us: [Gott et al. (2005)](gott2005Map) named it the Sloan Great Wall. Whether it is one structure is argued.',
    estimates: [
      {
        quantity: 'Is it one structure?',
        values: [
          {
            value: 'one connected wall',
            method: 'galaxies above the median density join up into one shape on the map',
            source: '[Gott et al. 2005](gott2005Map)',
          },
          {
            value: 'not one structure',
            method:
              'its superclusters differ in shape and in the galaxies they hold: an assembly of rich systems',
            source: '[Einasto et al. 2011](einasto2011Sgw)',
          },
          {
            value: 'five superclusters, only their cores pulling together',
            method:
              'masses from groups of galaxies: at least 37,000 trillion Suns in all, but only their innermost regions may be collapsing',
            source: '[Einasto et al. 2016](einasto2016Sgw)',
          },
        ],
      },
    ],
    tryIt:
      'Zoom to it and out until the dashed circle shows: it is as long as the circle is wide, a chain, not a disc.',
  },
  {
    id: 'hercules-corona-borealis-wall',
    name: 'Hercules–Corona Borealis Great Wall',
    kind: 'structure',
    ra: 250,
    dec: 30,
    redshift: 1.85,
    diameterMly: 6520,
    measured:
      'Redshift, the middle of 1.6 to 2.1, and size, 2,000 to 3,000 megaparsecs, from [Horváth et al. (2015)](horvath2015Wall); the circle is the smaller, 6.5 billion light-years. They give no centre, only that it covers all of Hercules and Corona Borealis and half of Boötes, Draco and Lyra: this site puts its marker by eye between the first two.',
    question: 'What is the biggest thing anyone claims to have found?',
    story:
      'Gamma-ray bursts mark where massive stars die, so they trace where matter is. Of 31 bursts with redshifts between 1.6 and 2.1, 14 lay in one eighth of the sky ([Horváth et al. 2014](horvath2014Wall)). If they trace one structure, it is the largest known, and larger than the standard picture of the universe leads us to expect. It rests on a few dozen bursts, and whether it is there at all is argued.',
    estimates: [
      {
        quantity: 'Whether it is there',
        values: [
          {
            value: 'yes',
            method: 'more bursts than chance would put there, in a larger sample too',
            source: '[Horváth et al. 2015](horvath2015Wall)',
          },
          {
            value: 'little evidence',
            method: 'other tests of clustering, on bursts from three satellites',
            source: '[Ukwatta & Woźniak 2016](ukwattaWozniak2016)',
          },
          {
            value: 'chance can explain it',
            method: 'the first tests, run again on made-up skies with no structure in them',
            source: '[Christian 2020](christian2020Wall)',
          },
          {
            value: 'it may be, but we cannot tell yet',
            method: 'more bursts again; to be sure takes a new satellite',
            source: '[Horváth et al. 2020](horvath2020Wall)',
          },
        ],
      },
    ],
    tryIt:
      'Zoom to it and out until the dashed circle shows, then pick the Sloan Great Wall: that one is mapped galaxy by galaxy, this one is not.',
  },
  {
    id: 'abell-2218',
    name: 'Abell 2218',
    kind: 'cluster',
    ra: 248.9665,
    dec: 66.2055,
    redshift: 0.175,
    measured:
      'Position from [NED](nasaIpacNed). Redshift 0.175 from [Kneib et al. (1996)](kneib1996A2218).',
    question: 'Can a cluster show us galaxies too faint to see?',
    story:
      'Hubble’s pictures of Abell 2218 show its galaxies laced with thin arcs: the stretched images of galaxies far behind. Seven of them are seen more than once, and the bending gave the distances of 80 faint arcs ([Kneib et al. 1996](kneib1996A2218)). One faint galaxy, seen three times and magnified about 25 times, turned out to be among the most distant then known, seen less than a billion years after the Big Bang ([Kneib et al. 2004](kneib2004A2218)).',
    estimates: [
      {
        quantity: 'Redshift of the far galaxy it magnifies',
        values: [
          {
            value: '6.6 to 7.1',
            method: 'from where its light drops away in Hubble’s colours',
            source: '[Kneib et al. 2004](kneib2004A2218)',
          },
          {
            value: '6.6 to 6.8',
            method: 'adding Spitzer’s infrared',
            source: '[Egami et al. 2005](egami2005A2218)',
          },
        ],
      },
    ],
    tryIt: 'Pick Earendel from the list: another cluster that magnifies a far, early galaxy.',
  },
  {
    id: 'abell-1689',
    name: 'Abell 1689',
    kind: 'cluster',
    ra: 197.87296,
    dec: -1.34112,
    redshift: 0.1848,
    measured: 'Position and redshift from [NED](nasaIpacNed).',
    question: 'How strongly can a cluster bend light?',
    story:
      'Abell 1689 is one of the strongest lenses known. Deep Hubble pictures showed 106 images of 30 galaxies behind it ([Broadhurst et al. 2005](broadhurst2005A1689)), and a later map 168 images ([Coe et al. 2010](coe2010A1689)). Its dark matter seems more tightly packed to the centre than the standard model of the universe expects, or the cluster is long and seen end on: lensing papers differ.',
    estimates: [
      {
        quantity:
          'How tightly its mass is packed to the centre (the standard model expects about 5)',
        values: [
          {
            value: 'about 8',
            method: 'from its multiple images',
            source: '[Broadhurst et al. 2005](broadhurst2005A1689)',
          },
          {
            value: 'about 6 to 8',
            method:
              'strong and weak lensing together, with a cleaner sample of background galaxies',
            source: '[Limousin et al. 2007](limousin2007A1689)',
          },
          {
            value: 'about 16',
            method: 'from weak lensing, wide round the cluster',
            source: '[Broadhurst et al. 2008](broadhurst2008Concentration), Table 1',
          },
          {
            value: 'about 11.5',
            method: 'a map fitted to all 168 images and published weak lensing',
            source: '[Coe et al. 2010](coe2010A1689)',
          },
        ],
      },
    ],
    tryIt: 'Pick Abell 2218 from the list: two great cluster lenses, about as far away.',
  },
  {
    id: 'bullet-cluster',
    name: 'Bullet Cluster',
    kind: 'cluster',
    ra: 104.6317,
    dec: -55.9465,
    redshift: 0.296,
    measured:
      'Position from [NED](nasaIpacNed). Redshift 0.296 from [Clowe et al. (2006)](clowe2006Bullet).',
    question: 'What is the clearest sign of dark matter?',
    story:
      'Two clusters of galaxies have just passed through each other. Their hot gas, which holds most of their ordinary matter, collided and lags behind in the middle, glowing in X-rays. Their mass, mapped by how it bends the light of galaxies behind, went on with the galaxies: mass and gas lie apart, far beyond chance ([Clowe et al. 2006](clowe2006Bullet)). Most of the mass is something unseen that passed straight through: dark matter.',
    estimates: [
      {
        quantity: 'How fast the smaller cluster hit',
        values: [
          {
            value: 'about 4,500 km/s',
            method: 'the speed of the shock wave in front of its gas, seen by Chandra',
            source: '[Markevitch et al. 2004](markevitch2004Bullet)',
          },
          {
            value: 'about 2,600 km/s',
            method: 'for the cluster itself, in simulations where the shock runs ahead of it',
            source: '[Springel & Farrar 2007](springelFarrar2007)',
          },
          {
            value: 'about 2,900 km/s',
            method:
              'as the two began to fall together, in a simulation fitted to the maps; usual in the standard model',
            source: '[Lage & Farrar 2015](lageFarrar2015)',
          },
        ],
      },
    ],
    tryIt:
      'Pick El Gordo from the list: a bigger collision of clusters, seen when the universe was less than half its present age.',
  },
  {
    id: 'el-gordo',
    name: 'El Gordo',
    kind: 'cluster',
    ra: 15.71875,
    dec: -49.24944,
    redshift: 0.87,
    measured:
      'Position from [NED](nasaIpacNed). Redshift 0.870, from 89 of its galaxies, by [Menanteau et al. (2012)](menanteau2012ElGordo).',
    question: 'How big can a cluster of galaxies get?',
    story:
      'El Gordo, “the fat one”, cast the strongest shadow on the cosmic microwave background of all the clusters in its survey: its hot gas scatters that oldest light. Two clusters are merging, their gas at about 170 million degrees ([Menanteau et al. 2012](menanteau2012ElGordo)). We see it as it was when the universe was less than half its present age, yet it is among the heaviest clusters known; how heavy depends on the method.',
    estimates: [
      {
        quantity: 'Its mass',
        values: [
          {
            value: 'about 2,200 trillion Suns',
            method: 'from its gas, its X-rays and its galaxies’ speeds, by the usual scalings',
            source: '[Menanteau et al. 2012](menanteau2012ElGordo)',
          },
          {
            value: 'about 3,100 trillion Suns',
            method: 'from weak lensing by Hubble, extrapolated outwards',
            source: '[Jee et al. 2014](jee2014ElGordo)',
          },
          {
            value: 'about 1,100 trillion Suns',
            method: 'from its multiple images, extrapolated outwards',
            source: '[Diego et al. 2020](diego2020ElGordo)',
          },
          {
            value: 'about 2,100 trillion Suns',
            method: 'from wider weak lensing by Hubble, measured farther out',
            source: '[Kim et al. 2021](kim2021ElGordo)',
          },
          {
            value: 'about 1,840 trillion Suns, within 3 million light-years of its centre',
            method: 'from its multiple images, their distances measured with MUSE spectra',
            source: '[Caminha et al. 2023](caminha2023ElGordo)',
          },
          {
            value: 'about 2,100 to 2,200 trillion Suns',
            method:
              'from its multiple images seen by JWST; close to the most the standard model allows',
            source: '[Diego et al. 2023](diego2023ElGordo), Table 1',
          },
        ],
      },
    ],
    tryIt:
      'Pick the Bullet Cluster from the list: a smaller, nearer collision, seen as it was nearly four billion years later in the universe’s life.',
  },
];
