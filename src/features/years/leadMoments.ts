/**
 * What the lead in Greenland's ice rose and fell with (#2079), as the studies of it say: from
 * 1100 BCE to 800 CE McConnell et al. 2018, from 500 CE to 2010 McConnell et al. 2019, both cited
 * in the layer's why. They found these together; neither proves that one made the other.
 */

export interface LeadMoment {
  /** Its years, astronomical, both included. */
  readonly first: number;
  readonly last: number;
  /** What the caption adds in its years. */
  readonly says: string;
}

export const LEAD_MOMENTS: readonly LeadMoment[] = [
  { first: -199, last: -26, says: 'Rome mines silver in Spain' },
  { first: -25, last: 164, says: 'Rome at its height' },
  { first: 165, last: 700, says: 'low for 500 years after a great plague' },
  { first: 801, last: 1300, says: 'silver mines open across medieval Europe' },
  { first: 1348, last: 1425, says: 'the Black Death, and the plagues after it' },
  { first: 1700, last: 1799, says: 'Europe’s long run of plagues is over' },
  { first: 1800, last: 1899, says: 'the Industrial Revolution' },
  { first: 1900, last: 1975, says: 'fossil fuels and industry' },
  { first: 1976, last: 1995, says: 'other cores show it falling by now' },
];

/** The names drawn on the strip where there is room for them. */
export const LEAD_NAMES: readonly (Omit<LeadMoment, 'says'> & { readonly name: string })[] = [
  { first: -199, last: 164, name: 'Rome' },
  { first: 801, last: 1300, name: 'Silver' },
];
