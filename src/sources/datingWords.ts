/**
 * The methods a record's own words name (#1485). Hand-written records say how they were dated
 * in a sentence ("Argon–argon dating of volcanic ash layers…") and list the same as method ids;
 * the test holds each record's ids to its words, so the two cannot drift apart. A record may list
 * more than its words name (a method its paper gives that the sentence leaves out), never fewer.
 */

import type { MethodId } from './datingMethods';

/**
 * Each method by the words that name it. Matched without regard to case, except where an
 * abbreviation could be part of a word; luminescence alone is optical, thermoluminescence is not.
 */
const NAMED: readonly (readonly [MethodId, RegExp])[] = [
  ['radiocarbon', /[Rr]adiocarbon|\b14C\b|\bAMS\b|\b(OxA|GrA|MAMS|ETH)-/],
  ['k-ar', /potassium[–-]argon|\bK[–/-]Ar\b/i],
  ['ar-ar', /argon[–-]argon|\bAr[–/-]Ar\b/i],
  ['u-pb', /uranium[–-]lead|\bU[–/-]Pb\b|\blead dating/i],
  ['u-th', /uranium[–-](series|thorium)|\bU[–/-](series|Th)\b|\bUS-ESR\b|uranium profiling/i],
  ['sm-nd', /samarium|\bSm[–/-]Nd\b|\b14[2-3]Nd\b/i],
  ['re-os', /rhenium|\bRe[–/-]Os\b/i],
  ['esr', /\bESR\b|electron spin resonance/i],
  ['tl', /[Tt]hermoluminescence|\bTL\b/],
  ['osl', /(?<!thermo)luminescence|\boptical|\bOSL\b|radiofluorescence/i],
  ['cosmogenic', /cosmogenic|beryllium-10|aluminium-26|burial dating/i],
  ['fission-track', /fission[- ]track/i],
  ['dendro', /dendrochronolog|tree[- ]rings?\b/i],
  ['ice-layers', /ice[- ]cores?\b/i],
  ['varves', /\bvarves?\b/i],
  ['tephra', /tephra/i],
  ['magnetostratigraphy', /pal(a)?eomagneti/i],
  ['aar', /amino acid (dating|racemi[sz]ation)/i],
  [
    'molecular-clock',
    /molecular (clock|age|dating)|mtDNA branch length|genetic (ages?|analysis|data)|from genetics|missing mutations|DNA segments/i,
  ],
  ['genetic-links', /kinship/i],
  ['biostratigraphy', /\bfauna\b|biochronolog|pal(a)?eontological/i],
  ['stratigraphy', /stratigraph/i],
];

/** The methods `text` names. */
export function methodsNamedIn(text: string): readonly MethodId[] {
  return NAMED.filter(([, words]) => words.test(text)).map(([method]) => method);
}
