/**
 * Back to the water's first baleen-whale relatives and toothed whales (#1753): Mystacodon,
 * Llanocetus, Fucaia and Olympicetus, whose stages are read from the tree. A part of `SEA_FINDS`,
 * kept in a file of its own for length: see `finds.ts`. Pure.
 */

import type { SeaFind } from './finds';

/** Inferred from the tree: the papers on the first baleen and toothed whales describe no hip. */
const FROM_THE_TREE = 'Inferred from its place on the tree, as the whales after the basilosaurids';

export const NEOCETE_FINDS = [
  {
    id: 'mystacodon',
    name: 'Mystacodon, the oldest baleen-whale relative',
    animal: 'Mystacodon selenensis, the earliest known toothed mysticete (baleen whale relative)',
    stage: 'sea',
    inferred: true,
    row: 'whales',
    sea: {
      text: 'Inferred: no hind limb is kept, only the hip, as in the basilosaurids. “This acetabulum received the head of a reduced femur, as in B. isis and Cynthiacetus peruvianus. Given the size and depth of the acetabulum, it is likely that Mystacodon had a mobile articulation of the hip and an external hindlimb, as proposed for the aforementioned basilosaurids” (pp. 457–458).',
      sources: ['deMuizon2019'],
    },
    when: {
      text: '“an age of 36.4 Ma (early Priabonian, early late Eocene) has been proposed” (p. 406). 36.4 Ma here.',
      sources: ['deMuizon2019'],
    },
    what: {
      text: '“MUSM 1917, a partial skeleton. Associated elements include the skull, missing most of the basicranium and the right squamosal and jugal; a fragmentary left tympanic; both dentaries; thyrohyal; cervical and thoracic vertebrae; ribs; sternum …; partial right and left forelimbs; and left innominate” (p. 406). Teeth, and no baleen: “The dental formula of M. selenensis is that of basilosaurids” (p. 401).',
      sources: ['deMuizon2019'],
    },
    size: {
      text: 'The monograph gives no body length.',
      sources: ['deMuizon2019'],
    },
    argued: {
      text: 'How it fed: “The large cheek teeth of Mystacodon suggest a raptorial feeding strategy, probably assisted with some degree of suction … which could indicate some degree of bottom feeding” (p. 401), “a first step in the evolutionary history of feeding adaptations of early mysticetes … before hyperspecialized filter feeding became widespread” (p. 402).',
      sources: ['deMuizon2019'],
    },
    unread: {
      text: 'Its first description, [Lambert et al. (2017)](doi:10.1016/j.cub.2017.04.026), could not be read here; the full monograph stands in.',
      sources: ['deMuizon2019'],
    },
    where: {
      text: '“the Playa Media Luna (14°36′7.2″S, 75°54′48W)” (p. 406), 220 m from Peregocetus.',
      sources: ['deMuizon2019'],
    },
  },
  {
    id: 'llanocetus',
    name: 'Llanocetus, a toothed giant of Antarctica',
    animal: 'Llanocetus denticrenatus, a toothed baleen-whale relative (mysticete)',
    stage: 'sea',
    inferred: true,
    row: 'whales',
    sea: {
      text: `${FROM_THE_TREE}: its paper describes no hind limb or hip, and does not say how far it lived at sea.`,
      sources: ['fordyceMarx2018'],
    },
    when: {
      text: '“Mollusc-based 87Sr/86Sr dating suggests an age of 34.2 ± 0.87 Ma, or latest Eocene” (p. 1670). 34.2 Ma here.',
      sources: ['fordyceMarx2018'],
    },
    what: {
      text: '“USNM 183022; virtually complete skull, partial hyoid apparatus, and assorted postcrania … It is the same individual as the holotype, a fragmentary mandible and cranial endocast”; “The loss of both epiphyses on the single preserved cervical vertebra suggests a juvenile” (p. 1670).',
      sources: ['fordyceMarx2018'],
    },
    size: {
      text: '“Llanocetus is gigantic (body length 8 m) compared to other early mysticetes” (p. 1670).',
      sources: ['fordyceMarx2018'],
    },
    argued: {
      text: 'Baleen or gums: “Together, these observations suggest that Llanocetus lacked baleen, and we propose that its palatal sulci instead supplied well-developed gums”, and that it “was a suction-assisted raptorial feeder” (p. 1672): “whales evolved gigantism well before the emergence of filter feeding” (p. 1670). See below the figure.',
      sources: ['fordyceMarx2018'],
    },
    where: {
      text: '“Seymour Island, Antarctica; 64°14′51.09″S, 56°37′31.61″W” (p. 1670).',
      sources: ['fordyceMarx2018'],
    },
  },
  {
    id: 'fucaia',
    name: 'Fucaia, a two-metre baleen-whale relative with teeth',
    animal: 'Fucaia buelli, an aetiocetid mysticete',
    stage: 'sea',
    inferred: true,
    row: 'whales',
    sea: {
      text: `${FROM_THE_TREE}: of its limbs only “part of the left scapula, a heavily eroded radius” are kept (p. 4).`,
      sources: ['marx2015'],
    },
    when: {
      text: '“approximately 33.2–31.0 Ma, or Early Oligocene” (p. 4). 32.1 Ma here, the middle of that span.',
      sources: ['marx2015'],
    },
    what: {
      text: '“UWBM 84024, partial skeleton comprising the cranium including both periotics and the right tympanic bulla, a part of the right mandible, 17 isolated teeth, most of the hyoid apparatus, 20 vertebrae, part of the left scapula, a heavily eroded radius” (p. 4).',
      sources: ['marx2015'],
    },
    size: {
      text: 'A “Small-sized mysticete (approx. 2 m in length)” (p. 4): “Fucaia comprises some of the smallest known mysticetes, comparable in size with the smallest odontocetes” (p. 1).',
      sources: ['marx2015'],
    },
    argued: {
      text: 'Gums or baleen: “F. buelli might have employed a form of raptorial and suction feeding … structures homologous with the palatal nutrient foramina and sulci of extant mysticetes would have carried blood vessels nourishing enlarged gingiva, rather than baleen plates as such” (p. 33). See below the figure.',
      sources: ['marx2015'],
    },
    where: {
      text: 'Its paper names “UWBM Locality C716, between Shipwreck Point and Neah Bay, Clallam County, Olympic Peninsula, WA, USA”, and keeps the rest with the museum: “Details as to the exact location and horizon are available directly from UWBM” (p. 4). Its point here is midway between Shipwreck Point and Neah Bay, as OpenStreetMap gives them.',
      sources: ['marx2015', 'openStreetMap'],
    },
  },
  {
    id: 'olympicetus',
    name: 'Olympicetus, an early toothed whale',
    animal: 'Olympicetus thalassodon, an early odontocete (a simocetid)',
    stage: 'sea',
    inferred: true,
    row: 'whales',
    sea: {
      text: `${FROM_THE_TREE}: only its skull, jaws, neck and hyoids are kept (Systematic Paleontology).`,
      sources: ['velezJuarbe2023'],
    },
    when: {
      text: '“Pysht Formation, between 30.5–26.5 Ma (Oligocene: late Rupelian-early Chattian …)” (Systematic Paleontology). 28.5 Ma here, the middle of that span.',
      sources: ['velezJuarbe2023'],
    },
    what: {
      text: '“Holotype—LACM 158720, partial skull with articulated mandibles, including 18 teeth, periotics and tympanic bullae, cervical vertebrae 1–6, and hyoids; missing distal end of rostrum/mandible” (Systematic Paleontology); “Based on the closed or tightly sutured contacts between the cranial bones, LACM 158720 is considered to represent an adult individual” (Description).',
      sources: ['velezJuarbe2023'],
    },
    size: {
      text: '“The estimated body length is ∼2.15 m” (Description).',
      sources: ['velezJuarbe2023'],
    },
    argued: {
      text: 'Whether the first toothed whales echolocated. The inner ear of a young simocetid “does not have the capability of ultrasonic hearing, which is suggestive that other taxa within this clade are also non-echolocating odontocetes, at least as neonates” ([Vélez-Juarbe 2023](velezJuarbe2023), Discussion); yet to others, echolocation “was present even in their earliest representatives” ([Fordyce & Marx 2018](fordyceMarx2018), p. 1670).',
      sources: ['velezJuarbe2023', 'fordyceMarx2018'],
    },
    where: {
      text: '“LACM Loc. 8093, Murdock Creek, Clallam Co., Washington State, USA. (48°09′27″N, 123°52′17″W = locality JLG-75)” (Systematic Paleontology).',
      sources: ['velezJuarbe2023'],
    },
  },
] as const satisfies readonly SeaFind[];
