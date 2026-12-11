import { AIRPORTS, AIRPORT_BY_CODE, SIZE_LABEL, TRAITS, type Airport } from '../../data/airports';
import { S } from '../../game/state';
import { bus } from '../../game/bus';
import { buildFacility, buyAirport } from '../../game/actions';
import { FACILITIES } from '../../data/facilities';
import { activeRivals, closureAt, eventDemand, facilityCost } from '../../game/world';
import { airportPrice, airportUpkeep, distanceKm, hasFacility, slotLimit, slotsUsed } from '../../game/economy';
import { h } from '../dom';
import { dist, money } from '../format';
import { confirmSpend } from '../modal';
import { report } from '../toast';
import { ui } from '../uiState';
import { act, refreshPanel, section, tabs } from './common';
import type { Panel } from './types';

export const airportsPanel: Panel = {
  id: 'airports', title: 'Airports', short: 'Airports', icon: 'airports', color: '#0d7c86', key: 'A',
  render,
};

function traitTag(a: Airport): HTMLElement | null {
  if (!a.trait) return null;
  const t = TRAITS[a.trait];
  return h('span.trait-tag', { style: { '--trait': t.color } as any, title: t.desc }, t.name);
}

function sizePips(size: number): HTMLElement {
  return h('span.pips', { title: SIZE_LABEL[size] }, Array.from({ length: 4 }, (_, i) => h(`span.pip${i < size ? '.on' : ''}`)));
}

async function buy(a: Airport): Promise<void> {
  const price = airportPrice(a.code);
  if (await confirmSpend(price, S().money, `Landing rights at ${a.city}`)) report(buyAirport(a.code));
}

function facilities(code: string): HTMLElement {
  const s = S();
  const a = AIRPORT_BY_CODE[code];
  const limit = slotLimit(code);
  return section(`Facilities at ${code}`,
    limit !== Infinity ? h('p.hint', `Slot-limited: ${slotsUsed(code)} of ${limit} route slots used.`) : null,
    h('div.facility-grid',
      FACILITIES.filter((f) => !f.congestedOnly || a.trait === 'congested').map((f) => {
        const built = hasFacility(code, f.id);
        const cost = facilityCost(f.id, code);
        return h(`div.facility${built ? '.built' : ''}`,
          h('span.facility-emoji', f.emoji),
          h('div.facility-main', h('b', f.name), h('div.hint', f.desc)),
          built
            ? h('span.tag.owned', 'BUILT')
            : h('button.btn.small', {
                disabled: s.money < cost,
                title: `Upkeep about ${money(cost * 0.004)}/day`,
                onclick: async () => {
                  if (await confirmSpend(cost, s.money, `${f.name} at ${a.city}`)) act(() => buildFacility(code, f.id))();
                },
              }, money(cost)),
        );
      }),
    ),
    code === s.airline.hub ? h('p.hint', 'Facilities at your hub are 20% cheaper.') : null,
  );
}

function detail(code: string): HTMLElement {
  const s = S();
  const a = AIRPORT_BY_CODE[code];
  const owned = s.owned.includes(code);
  const routes = s.routes.filter((r) => r.from === code || r.to === code);
  const fromHub = distanceKm(s.airline.hub, code);
  return h('article.card.airport-detail',
    h('div.airport-big-code', a.code),
    h('div',
      h('div.airport-city', `${a.city}, ${a.country}`),
      h('div.airport-meta', sizePips(a.size), ` ${SIZE_LABEL[a.size]}`, code !== s.airline.hub ? ` · ${dist(fromHub)} from hub` : ' · Your hub'),
      h('div.airport-meta', owned ? `${routes.length} route${routes.length === 1 ? '' : 's'} · upkeep ${money(airportUpkeep(code))}/day` : `Upkeep ${money(airportUpkeep(code))}/day once owned`),
      a.trait ? h('div.trait-desc', traitTag(a), ' ', TRAITS[a.trait].desc) : null,
      closureAt(code) ? h('div.trait-desc.alert', `⚠ Closed: ${closureAt(code)!.title}`) : eventDemand(code) > 1.01 ? h('div.trait-desc', `▲ ${Math.round((eventDemand(code) - 1) * 100)}% more passengers right now`) : null,
      (() => {
        const here = activeRivals().filter((r) => r.hub === code || r.routes.some((x) => x.from === code || x.to === code));
        return here.length ? h('div.trait-desc', `Rivals here: ${here.map((r) => `${r.code}${r.hub === code ? ' (hub)' : ''}`).join(', ')}`) : null;
      })(),
    ),
    h('div.airport-actions',
      owned
        ? h('button.btn', {
            onclick: () => {
              ui.routeFrom = code === s.airline.hub ? s.airline.hub : code;
              bus.emit('openPanel', 'routes');
            },
          }, 'Plan route')
        : h('button.btn.primary', { disabled: s.money < airportPrice(code), onclick: () => buy(a) }, `Buy rights · ${money(airportPrice(code))}`),
    ),
  );
}

function render(): HTMLElement {
  const s = S();
  const [tab, tabEl] = tabs('airports', [
    { id: 'all', label: 'All' },
    { id: 'owned', label: 'Yours', badge: s.owned.length },
  ]);
  const q = ui.airportFilter.toLowerCase();
  const list = AIRPORTS
    .filter((a) => tab === 'all' || s.owned.includes(a.code))
    .sort((a, b) => distanceKm(s.airline.hub, a.code) - distanceKm(s.airline.hub, b.code));

  const search = h('input.text-input.search', {
    placeholder: 'Search city, country, code or trait (e.g. resort)…',
    value: ui.airportFilter,
    oninput: (e: Event) => {
      ui.airportFilter = (e.target as HTMLInputElement).value;
      // filter in place so the input keeps focus while typing
      const term = ui.airportFilter.toLowerCase();
      document.querySelectorAll<HTMLElement>('.airport-row').forEach((row) => {
        row.style.display = !term || row.dataset.search!.includes(term) ? '' : 'none';
      });
    },
    onblur: refreshPanel,
  });

  return h('div',
    ui.selectedAirport ? detail(ui.selectedAirport) : h('p.hint', 'Tip: click any dot on the globe to inspect that airport.'),
    ui.selectedAirport && s.owned.includes(ui.selectedAirport) ? facilities(ui.selectedAirport) : null,
    tabEl,
    search,
    h('div.airport-list',
      list.map((a) => {
        const owned = s.owned.includes(a.code);
        return h(`div.airport-row${owned ? '.owned' : ''}${ui.selectedAirport === a.code ? '.selected' : ''}`, {
          'data-search': `${a.code} ${a.city} ${a.country} ${a.trait ? TRAITS[a.trait].name : ''}`.toLowerCase(),
          style: { display: !q || `${a.code} ${a.city} ${a.country} ${a.trait ? TRAITS[a.trait].name : ''}`.toLowerCase().includes(q) ? '' : 'none' },
          onclick: () => {
            ui.selectedAirport = a.code;
            bus.emit('focusAirport', a.code);
            refreshPanel();
          },
        },
          h('span.airport-code', a.code),
          h('div.airport-names', h('b', a.city), h('small', `${a.country} · ${dist(distanceKm(s.airline.hub, a.code))}`)),
          closureAt(a.code) ? h('span.trait-tag', { style: { '--trait': '#c8102e' } as any, title: closureAt(a.code)!.title }, 'Closed') : null,
          traitTag(a),
          sizePips(a.size),
          owned
            ? h('span.tag.owned', a.code === s.airline.hub ? 'HUB' : 'OWNED')
            : h('button.btn.small', {
                disabled: s.money < airportPrice(a.code),
                onclick: (e: Event) => {
                  e.stopPropagation();
                  void buy(a);
                },
              }, money(airportPrice(a.code))),
        );
      }),
    ),
  );
}
