/** Questions at a pin. Use the reader's layers and the data's coverage without loading a map. */
import { LAYER_GROUPS, layerEntry, type Layer } from '../../layers/layers';
import { withLayer, type ViewState } from '../../state/viewState';
import type { RelatedStep } from '../../ui/markerCard';

export type NextView = 'ways' | 'empires' | 'rocks' | 'ice' | 'sky';

const questions: Record<NextView, Pick<RelatedStep, 'label' | 'explain'>> = {
  ways: {
    label: 'How did people live here?',
    explain: 'Keep date · Check nearest assessment',
  },
  empires: {
    label: 'Which states were mapped here?',
    explain: 'Add borders for this year',
  },
  rocks: {
    label: 'What rock lies here?',
    explain: 'Keep date · Check today’s rock map',
  },
  ice: {
    label: 'What changed in the ice ages?',
    explain: 'Keep pin · Go to 21,000 years ago',
  },
  sky: {
    label: 'What does the sky look like?',
    explain: 'Stand at this pin at the same moment',
  },
};

function nextMap({ layers, time }: ViewState): NextView {
  // A climate map or a sea area invites comparison with the ice-age coast.
  const climate = LAYER_GROUPS.find((group) => group.name === 'Climate');
  if (layers.has('fishing') || climate?.layers.some(({ id }) => layers.has(id)) === true)
    return 'ice';
  // Add a map only if it can sit alongside the one the reader is asking about.
  const fits = (layer: Layer) => withLayer(layers, layer, true).size === layers.size + 1;
  const year = time.date.year;
  const span = layerEntry('ways').covers?.years;
  if (span && year >= span[0] && year <= span[1]) {
    if (fits('ways')) return 'ways';
    // Both border sources reach 3400 BCE. Keep the reader's chosen source.
    if (layers.has('ways') && year >= -3399 && fits('empires')) return 'empires';
  }
  return fits('rocks') ? 'rocks' : 'ice';
}

export function placeQuestions(state: ViewState, go: (to: NextView) => void): RelatedStep[] {
  return ([nextMap(state), 'sky'] as const).map((to) => ({
    ...questions[to],
    run: () => {
      go(to);
    },
  }));
}
