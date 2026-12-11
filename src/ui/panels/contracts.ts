import { AIRPORT_BY_CODE } from '../../data/airports';
import { MODEL_BY_ID, isFreighter } from '../../data/planes';
import { S } from '../../game/state';
import { bus } from '../../game/bus';
import type { Contract } from '../../game/types';
import { abandonContract, acceptContract, declineContract } from '../../game/actions';
import { CONTRACT_KIND, MAX_ACTIVE_CONTRACTS } from '../../game/world';
import { distanceKm } from '../../game/economy';
import { h } from '../dom';
import { dist, duration, money } from '../format';
import { confirmModal } from '../modal';
import { ui } from '../uiState';
import { act, bar, empty, tabs } from './common';
import type { Panel } from './types';

export const contractsPanel: Panel = {
  id: 'contracts', title: 'Contracts Board', short: 'Contracts', icon: 'contracts', color: '#8a5a2b', key: 'K',
  render,
};

const KIND_COLOR: Record<Contract['kind'], string> = { charter: '#1d5fbf', cargo: '#8d6e63', service: '#0d7c86' };

/** What the player still needs before they can work on a contract. */
function readiness(c: Contract): { ok: boolean; text: string } {
  const s = S();
  const missing = [c.from, c.to].filter((x) => !s.owned.includes(x));
  if (missing.length) return { ok: false, text: `Needs landing rights at ${missing.join(' & ')}` };
  const route = s.routes.find((r) => (r.from === c.from && r.to === c.to) || (r.from === c.to && r.to === c.from));
  if (!route) return { ok: false, text: 'Rights owned. Open this route next.' };
  const planes = s.planes.filter((p) => p.routeId === route.id);
  const fit = planes.filter((p) => (c.kind === 'cargo' ? isFreighter(MODEL_BY_ID[p.modelId]) : c.kind === 'charter' ? !isFreighter(MODEL_BY_ID[p.modelId]) : true));
  if (!fit.length) return { ok: false, text: c.kind === 'cargo' ? 'Route open. Assign a freighter to it.' : 'Route open. Assign a plane to it.' };
  return { ok: true, text: `${fit.length} plane${fit.length > 1 ? 's' : ''} on the route` };
}

function card(c: Contract): HTMLElement {
  const s = S();
  const kind = CONTRACT_KIND[c.kind];
  const ready = readiness(c);
  const d = distanceKm(c.from, c.to);
  const active = c.status === 'active';
  const left = active ? c.deadline! - s.time : c.offerUntil - s.time;

  return h(`article.card.contract-card.${c.status}`, { style: { '--kind': KIND_COLOR[c.kind] } as any },
    h('div.contract-top',
      h('span.contract-kind', kind.label),
      h('span.contract-client', c.client),
      h('span.contract-reward', money(c.reward)),
    ),
    h('div.route-codes',
      h('button.code-btn', { onclick: () => bus.emit('focusAirport', c.from) }, c.from),
      h('span.route-line'),
      h('button.code-btn', { onclick: () => bus.emit('focusAirport', c.to) }, c.to),
    ),
    h('div.route-cities', `${AIRPORT_BY_CODE[c.from].city} ⇄ ${AIRPORT_BY_CODE[c.to].city} · ${dist(d)}`),
    h('div.contract-terms',
      h('span', h('b', c.target.toLocaleString()), ` ${kind.unit}`),
      h('span', h('b', `${c.days}`), ' days'),
      h('span', h('b', `+${c.rep}`), ' rep'),
    ),
    active
      ? h('div.contract-progress',
          h('div.row.between', h('span', `${c.progress.toLocaleString()} / ${c.target.toLocaleString()} ${kind.unit}`), h('span', `${duration(Math.max(0, left))} left`)),
          bar(c.progress, c.target, KIND_COLOR[c.kind]),
        )
      : null,
    c.status === 'offer' || active
      ? h(`div.contract-ready${ready.ok ? '.ok' : ''}`, ready.ok ? '✓ ' : '→ ', ready.text)
      : null,
    c.status === 'offer'
      ? h('div.row.between',
          h('span.hint', `Offer expires in ${duration(Math.max(0, left))}`),
          h('div.row',
            h('button.btn.small.ghost', { onclick: act(() => declineContract(c.id)) }, 'Decline'),
            h('button.btn.small.primary', { onclick: act(() => acceptContract(c.id)) }, 'Accept'),
          ),
        )
      : active
        ? h('div.row.end',
            !ready.ok && !s.owned.includes(c.to)
              ? h('button.btn.small', { onclick: () => { ui.selectedAirport = c.to; bus.emit('focusAirport', c.to); bus.emit('openPanel', 'airports'); } }, `View ${c.to}`)
              : !ready.ok
                ? h('button.btn.small', { onclick: () => { ui.routeFrom = c.from; ui.routeTo = c.to; bus.emit('openPanel', 'routes'); } }, 'Plan route')
                : null,
            h('button.btn.small.danger', {
              onclick: async () => {
                if (await confirmModal('Abandon contract?', `You will pay a ${money(c.reward * 0.1)} penalty and lose ${c.rep} reputation.`, 'Abandon', true)) act(() => abandonContract(c.id))();
              },
            }, 'Abandon'),
          )
        : h('div.contract-stamp', c.status === 'done' ? 'COMPLETED' : 'FAILED'),
  );
}

function render(): HTMLElement {
  const s = S();
  const offers = s.contracts.filter((c) => c.status === 'offer');
  const active = s.contracts.filter((c) => c.status === 'active');
  const past = s.contracts.filter((c) => c.status === 'done' || c.status === 'failed').reverse();
  const [tab, tabEl] = tabs('contracts', [
    { id: 'offers', label: 'Offers', badge: offers.length },
    { id: 'active', label: 'Signed', badge: `${active.length}/${MAX_ACTIVE_CONTRACTS}` },
    { id: 'past', label: 'History' },
  ]);
  const list = tab === 'offers' ? offers : tab === 'active' ? active : past;
  return h('div',
    h('p.hint', 'Clients pay a bonus on top of normal ticket and freight revenue. Passengers, tonnes or flights on the route count in either direction. Fail the deadline and you pay 10% of the reward and lose reputation. New offers arrive every 2 days.'),
    tabEl,
    list.length
      ? h('div.contract-list', list.map(card))
      : empty('contracts',
          tab === 'offers' ? 'Board is empty' : tab === 'active' ? 'Nothing signed' : 'No history yet',
          tab === 'offers' ? 'New offers are posted every couple of days.' : 'Accept an offer to get started. Each one needs a route between its two airports.'),
  );
}
