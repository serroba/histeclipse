/**
 * The picture each card of the apes before Homo shows (#1786), chosen by hand, by the find's id:
 * a photograph of the original on Wikimedia Commons where there is one (Little Foot's skull,
 * A. sediba's, and Mrs Ples for the Taung child, said as another specimen); a panel of the find's
 * own paper cropped where the paper is CC BY (Lucy's bones, the Site S prints, the Sterkfontein
 * sacra, scans of Sahelanthropus's casts said as such); a cast, labelled a cast, where Commons has
 * nothing better (Toumaï, Orrorin's femur, Ardi's skull, the Site G prints); else a link to the
 * figure in its closed or no-derivatives paper. Left out, as ruled: unlabelled casts of Toumaï,
 * the drawings copied from Science figures, the unsourced 2004 uploads of Orrorin and
 * Ar. kadabba, and crops from Pickford 2002 and Beauvilain 2008, linked at most.
 */

import type { StoryFigures } from '../findFigures';
import type { ApeId } from './finds';

export const APE_FIGURES: StoryFigures<ApeId> = {
  'danuvius-hammerschmiede': {
    commons: 'Tongrube Hammerschmiede 02.jpg',
    shows:
      'The Hammerschmiede clay pit in the Allgäu, Bavaria, in January 2015, where Danuvius was found: the site, not the fossil.',
  },
  'toumai-tm266': {
    commons: 'Sahelanthropus tchadensis - TM 266-01-060-1.jpg',
    shows:
      'A cast of Toumaï’s skull, TM 266-01-060-1, as its Commons description says: not the original.',
  },
  'tm266-femur-ulnae': {
    paper: 'williams2026',
    figure: 'Fig. 1B',
    crop: 'apes/tm266.webp',
    licence: 'CC BY 4.0',
    shows:
      'Toumaï’s skull, the left ulna and the femur of TM 266, their missing ends drawn in outline from other specimens: 3D scans of first-generation casts, not photographs of the fossils.',
  },
  'orrorin-bar-1002': {
    commons: 'Orrorin NMNH.jpg',
    shows:
      'A cast of Orrorin’s femur BAR 1002′00 at the Smithsonian’s National Museum of Natural History, not the original.',
  },
  'ardi-aramis': {
    commons: 'Ardipithecus ramidus 6547.JPG',
    shows:
      'A cast of a reconstructed Ardipithecus ramidus skull on show in Brussels, the restored parts grey; the photograph’s description does not name the specimen.',
  },
  'laetoli-g': {
    commons: 'Australopithecus afarensis footprint.jpg',
    shows: 'A cast of the Laetoli footprints at the Smithsonian, not the original prints.',
  },
  'laetoli-s': {
    paper: 'masao2016',
    figure: 'Fig. 7',
    crop: 'apes/laetoli-s.webp',
    licence: 'CC BY 4.0',
    shows:
      'The southern part of the Site S trackway in test-pit L8, footprints L8/S1-1 to L8/S1-4 from left to right, in the field.',
  },
  'laetoli-a': {
    commons: 'Laetoli Footprints Site A (1).jpg',
    shows:
      'The five Site A footprints, from the photogrammetric model of McNutt and colleagues: a rendering of the real prints, not a cast.',
  },
  'burtele-foot': { paper: 'haileSelassie2012', figure: 'Fig. 2a' },
  'selam-dikika': { paper: 'desilva2018', figure: 'Fig. 1' },
  'lucy-hadar': {
    paper: 'ruff2016',
    figure: 'Fig. 1',
    crop: 'apes/lucy.webp',
    licence: 'CC BY 4.0',
    shows:
      'A composite photograph of the original bones of Lucy, A.L. 288-1; the scale bar is 50 mm.',
  },
  'little-foot': {
    commons: 'Litte Foot, Skull.JPG',
    shows: 'The skull of Little Foot, StW 573, as the University of the Witwatersrand released it.',
  },
  'stw-431': {
    paper: 'fornai2021',
    figure: 'Fig. 1d–e',
    crop: 'apes/stw-431.webp',
    licence: 'CC BY 4.0',
    shows: 'The sacrum of StW 431, photographed from above and from the front.',
  },
  'sts-14': {
    paper: 'fornai2021',
    figure: 'Fig. 1a–b',
    crop: 'apes/sts-14.webp',
    licence: 'CC BY 4.0',
    shows:
      'The sacrum of Sts 14, photographed from above and from the front, its right side restored in plaster.',
  },
  'taung-child': {
    commons: 'Mrs Ples.jpg',
    shows:
      'The original skull of Sts 5, Mrs Ples, an adult of A. africanus from Sterkfontein: another specimen of the Taung child’s species, since Commons has only replicas of the child.',
  },
  'sediba-malapa': {
    commons: 'Australopithecus sediba.JPG',
    shows: 'The skull of MH1, Karabo, the holotype of A. sediba, photographed by Brett Eloff.',
  },
};
