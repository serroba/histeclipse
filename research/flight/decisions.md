# Decisions for the Flight, four times build (#1763), 2026-12-14

## Area (c)

- **`flight-origin-dispute`** is not a find. It goes in the figure's notes as a dispute. **`bat-teeth-first`** becomes a note too, unless the second check finds a readable describing paper.
- **Onychonycteris** is a find with only what Rietbergen 2023 says. No wing facts until Simmons 2008 is read. The echolocation dispute is quoted from Hand 2023 and Thiagavel 2018.
- **Microraptor** keeps the feathers story's id and specimen. The card can point to Feathered animals.
- **Hand 2023 licence:** where the two copies differ, the stricter wins, so treat it as CC BY-NC.
- **Messel echolocation** is not stated either way until Habersetzer 1994 is read.
- **Photos:** use only the originals the check confirms. Casts and unclear photos are said to be so, or not used.

## Area (d)

- **Key:** five wing stages, plus a sixth colour, "skin gliders (no powered flight)", for glider finds (weigeltisaurids, kuehneosaurs, Sharovipteryx, gliding haramiyidans) if any are shipped as finds. Yi and Ambopteryx stay stage 5, marked as gliders.
- **Tree:** the notes-d rows, with gliders and dead ends dashed. Ages that come only as a stage use the ICS chart's middle of the stage, labelled.
- **Anderson & Ruxton 2020:** use it only for bats. It is wrong elsewhere: Rhyniognatha, and the pterosaur relatives.
- **Why only three vertebrate wings:** an open question on the page, not a claim.
- **Bipedal launch:** reported second-hand only. The card says it was read through Habib, Witton and Griffin.
- **Bat flight vs echolocation:** both sides only via Anderson & Ruxton's "no definitive answer emerges", plus Hand 2023 and Thiagavel 2018. Simmons 2008 and Veselka 2010 are named as unread.

## Area (b)

- **Lagerpetids** do not fly. Show them as "nearest kin, no wings", outside the wing colours, on the pterosaur row's stem.
- **Darwinopterus egg:** don't state a count ("an egg" against "two eggs") unless the second check settles it from a read paper.
- **Pycnofibres, feathers or not:** Unwin & Martill's side is given as Yang 2020's summary of it and labelled that way. Cincotta 2022 was read for the Feathered animals story (it is already in the registry), so it may be cited for the feathers side by name, using only what that story already quotes from it.
- **Ages from PBDB:** they are labelled. The Daohugou age is shown as argued.
- **Pictures:** casts and the miscaptioned egg are not used. The Yale Rhamphorhynchus is labelled as another specimen, or not used.

## Area (a)

- **Prosphex (Kachin amber):** keep it, with the ethics note the Feathered animals story uses for Kachin amber (the user chose that policy for #1575). Reuse that note's wording and sources.
- **Eugereon:** drop it. It rests on a review only, with no specimen photo and a locality conflict.
- **Meganeura's wingspan:** show the range as the papers give it, each figure with its source. Don't pick one.
- **Delitzschala's age:** the stage (Arnsbergian) from the paper, and Ma from PBDB (326.9–323.6), labelled.
- **Commons:**
  - "Meganeura monyi au Museum de Toulouse.jpg" is Arctotypus: never use it as Meganeura.
  - The Srokalarva file is credited by the paper's CC BY.
- **Rosová 2020 thesis:** not a source.
- **Haidilaozhen:** optional; keep it if the check passes.

## After the second check

- **Apply every FIX and DROP** in check-second-pass.md.
- **Kachin ethics note:** reuse the `KACHIN` claim in `src/features/flowers/finds.ts` (also in `feathers/finds.ts` line ~276), with its sources and its Hukawng placement note.
- **Darwinopterus:** say "eggs preserved with a female (ZMNH M8802)" with Unwin & Deeming 2019's words "Two eggs", cited to that paper and labelled as its reading. Don't claim the original count.
- **Quetzalcoatlus:** use the Commons cast, labelled as a cast, or a figure link. Never call a drawing a photo.
- **Longrich 2018:** cite the correction, and fetch the current PDF before cropping Alcione. If it can't be fetched, link the figure.
- **Srokalarva:** cite the erratum too.
- **Xu 2015 on Yi's membrane:** it is "the intriguing possibility". Keep that hedge in the key and the story note.
- **Rhyniognatha and the lagerpetids:** no wing stage. Rhyniognatha is shown as "argued, not a flier".
