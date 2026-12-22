import { element } from '../../ui/dom';
import { report } from './oceanChanges';

const review = {
  href: 'https://doi.org/10.5194/esd-15-41-2024',
  label: 'Wunderling et al. (2024)',
};
const meltwater = { href: 'https://doi.org/10.1126/sciadv.adw3852', label: 'Sinet et al. (2025)' };

const sheets = [
  {
    name: 'Greenland',
    rise: 'Up to 7 m of global sea-level rise if the ice sheet disappears.',
    trigger:
      'As surface ice melts, the surface drops into warmer air. That can accelerate melting.',
    study:
      'Two models put the threshold for eventual loss at 1.7°C and 2.3°C above pre-industrial temperatures. Cooling quickly after a brief overshoot could limit the loss.',
    href: 'https://doi.org/10.1038/s41586-023-06503-9',
    label: 'Bochow et al. (2023)',
    flow: 'Fresh meltwater makes North Atlantic water less dense. Less water sinks, which can weaken the Atlantic overturning circulation (AMOC). A weaker current carries less heat north, which could slow melting in Greenland.',
  },
  {
    name: 'West Antarctica',
    rise: 'About 3 m of global sea-level rise if the West Antarctic ice sheet breaks up.',
    trigger:
      'Warm water thins the floating shelves that hold back land ice. Where the bed deepens inland, retreat can then sustain itself.',
    study:
      'In one model, warming of about 2°C above pre-industrial temperatures set partial collapse in motion. Returning to pre-industrial temperatures did not restore the lost ice.',
    href: 'https://doi.org/10.1038/s41586-020-2727-5',
    label: 'Garbe et al. (2020)',
    flow: 'Weaker Atlantic overturning (AMOC) could warm the Southern Ocean and increase melting under ice shelves. In model experiments, West Antarctic meltwater could make the AMOC either more or less vulnerable to Greenland meltwater.',
  },
] as const;

export function iceFeedbacks(): HTMLElement {
  const body = element('div', { 'aria-live': 'polite' });
  const controls = sheets.map((sheet) => {
    const button = element('button', { class: 'climate-pick', type: 'button' }, sheet.name);
    button.addEventListener('click', () => {
      select(sheet);
    });
    return button;
  });
  function select(sheet: (typeof sheets)[number]) {
    controls.forEach((button, i) => {
      button.setAttribute('aria-pressed', String(sheets[i] === sheet));
    });
    const feedback = element('p', {}, sheet.flow, ' ', report(review.href, review.label));
    if (sheet.name === 'West Antarctica') {
      feedback.append(' · ', report(meltwater.href, meltwater.label));
    }
    body.replaceChildren(
      element(
        'p',
        {},
        element('b', {}, sheet.rise),
        ' ',
        report(
          'https://www.pik-potsdam.de/en/output/infodesk/tipping-elements/tipping-elements',
          'PIK',
        ),
      ),
      element('p', {}, sheet.trigger),
      element('p', {}, sheet.study, ' ', report(sheet.href, sheet.label)),
      feedback,
    );
  }
  select(sheets[0]);
  return element(
    'section',
    { class: 'ice-feedback', 'aria-label': 'Ice sheets and Atlantic circulation' },
    element('div', { class: 'climate-row', role: 'group', 'aria-label': 'Ice sheet' }, ...controls),
    body,
    element(
      'p',
      { class: 'climate-fine' },
      'Ice loss can unfold over centuries to millennia. Thresholds and interactions remain uncertain. These studies give no local forecast, tipping date or odds. Global sea-level projections already account for ice loss.',
    ),
  );
}
