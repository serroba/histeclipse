import { element } from '../../ui/dom';
import { elementAt } from '../../util/arrays';
import { subject, type Subject } from './organismPair';
export function button(label: string, run: () => void): HTMLButtonElement {
  const control = element('button', { type: 'button' }, label);
  control.onclick = run;
  return control;
}
function picker(item: Subject, other: Subject, index: number, choose: (s: Subject) => void) {
  const { data, node } = item;
  const side = index === 0 ? 'first' : 'second';
  const select = element('select', { 'aria-label': 'Choose ' + side + ' genus' });
  const search = element('input', {
    type: 'search',
    'aria-label': 'Filter ' + side + ' genus',
    placeholder: 'Search genera',
  });
  const choices = data.genera
    .map((i) => elementAt(data.lineages.nodes, i))
    .filter((n) => n !== other.node)
    .sort((a, b) => a.name.localeCompare(b.name));
  function filter() {
    const q = search.value.trim().toLowerCase();
    const list = choices.filter((n) => n.name.toLowerCase().includes(q));
    select.replaceChildren(
      element(
        'option',
        { value: '' },
        !list.length
          ? 'No matches'
          : list.length > 60
            ? 'First 60 of ' + String(list.length)
            : String(list.length) + ' matches',
      ),
      ...list.slice(0, 60).map((n) => element('option', { value: String(n.pbdb) }, n.name)),
    );
    if (!q) {
      if (!list.slice(0, 60).includes(node))
        select.append(element('option', { value: String(node.pbdb) }, node.name));
      select.value = String(node.pbdb);
    }
  }
  filter();
  search.oninput = filter;
  select.onchange = () => {
    if (select.value) choose(subject(data, Number(select.value)));
  };
  return element(
    'details',
    {},
    element('summary', { 'aria-label': 'Change ' + node.name }, 'Change genus'),
    element('div', { class: 'pair-picker' }, search, select),
  );
}
export function branch(
  item: Subject,
  other: Subject,
  index: number,
  change: (s: Subject) => void,
  follow: (s: Subject) => void,
): HTMLElement {
  const { node, data } = item;
  const parent = elementAt(data.lineages.nodes, node.parent);
  const remove = button('×', () => {
    follow(other);
  });
  remove.setAttribute('aria-label', 'Remove ' + node.name);
  const record = element(
    'a',
    {
      href: 'https://paleobiodb.org/classic/basicTaxonInfo?taxon_no=' + String(node.pbdb),
      target: '_blank',
      rel: 'noopener',
    },
    parent.name + ' ↗',
  );
  record.setAttribute('aria-label', node.name + ' classification in the Paleobiology Database');
  return element(
    'section',
    { class: 'pair-branch' },
    element('div', {}, element('strong', {}, (index === 0 ? '● ' : '■ ') + node.name), remove),
    record,
    picker(item, other, index, change),
    button('Follow ' + node.name, () => {
      follow(item);
    }),
  );
}
