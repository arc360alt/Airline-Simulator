import { AIRPORT_BY_CODE } from '../../data/airports';
import { S } from '../../game/state';
import { bus } from '../../game/bus';
import {
  IPO_FLOAT, IPO_REP, IPO_VALUE, MILESTONES, STYLE_INFO, activeRivals, canIpo, companyValue, goPublic, ranking, sharePrice,
} from '../../game/world';
import { h } from '../dom';
import { duration, money } from '../format';
import { confirmModal } from '../modal';
import { report } from '../toast';
import { bar, empty, section, stat, tabs } from './common';
import type { Panel } from './types';

export const marketPanel: Panel = {
  id: 'market', title: 'Market & Rivals', short: 'Market', icon: 'market', color: '#a4161a', key: 'M',
  render,
};

function priceChart(history: number[]): HTMLCanvasElement {
  const canvas = h('canvas.chart') as HTMLCanvasElement;
  const W = 460;
  const H = 170;
  const dpr = window.devicePixelRatio || 1;
  canvas.width = W * dpr;
  canvas.height = H * dpr;
  const ctx = canvas.getContext('2d')!;
  ctx.scale(dpr, dpr);
  const css = getComputedStyle(document.documentElement);
  const ink = css.getPropertyValue('--text').trim();
  const muted = css.getPropertyValue('--muted').trim();
  const good = css.getPropertyValue('--good').trim();
  const bad = css.getPropertyValue('--bad').trim();
  const data = history.length > 1 ? history : [history[0] ?? 0, history[0] ?? 0];
  const lo = Math.min(...data) * 0.95;
  const hi = Math.max(...data) * 1.05 || 1;
  const pad = { l: 8, r: 52, t: 10, b: 18 };
  const x = (i: number) => pad.l + (i / (data.length - 1)) * (W - pad.l - pad.r);
  const y = (v: number) => H - pad.b - ((v - lo) / Math.max(0.0001, hi - lo)) * (H - pad.t - pad.b);

  ctx.strokeStyle = muted;
  ctx.globalAlpha = 0.25;
  ctx.setLineDash([3, 4]);
  for (let i = 0; i <= 3; i++) {
    const yy = pad.t + (i / 3) * (H - pad.t - pad.b);
    ctx.beginPath();
    ctx.moveTo(pad.l, yy);
    ctx.lineTo(W - pad.r, yy);
    ctx.stroke();
  }
  ctx.setLineDash([]);
  ctx.globalAlpha = 1;

  const up = data[data.length - 1] >= data[0];
  ctx.beginPath();
  data.forEach((v, i) => (i ? ctx.lineTo(x(i), y(v)) : ctx.moveTo(x(i), y(v))));
  ctx.lineTo(x(data.length - 1), H - pad.b);
  ctx.lineTo(x(0), H - pad.b);
  ctx.closePath();
  ctx.fillStyle = up ? good : bad;
  ctx.globalAlpha = 0.12;
  ctx.fill();
  ctx.globalAlpha = 1;

  ctx.beginPath();
  data.forEach((v, i) => (i ? ctx.lineTo(x(i), y(v)) : ctx.moveTo(x(i), y(v))));
  ctx.strokeStyle = ink;
  ctx.lineWidth = 2;
  ctx.stroke();

  ctx.fillStyle = muted;
  ctx.font = '600 10px "Overpass Mono", monospace';
  ctx.textAlign = 'left';
  ctx.fillText(`$${hi.toFixed(2)}`, W - pad.r + 6, pad.t + 8);
  ctx.fillText(`$${lo.toFixed(2)}`, W - pad.r + 6, H - pad.b);
  ctx.fillText(`${data.length}d`, pad.l, H - 4);
  return canvas;
}

function stockTab(): HTMLElement {
  const s = S();
  const sh = s.shares;
  const price = sharePrice();
  const hist = sh.history;
  const prev = hist.length > 7 ? hist[hist.length - 8] : hist[0] ?? price;
  const change = prev ? (price - prev) / prev : 0;
  const rank = ranking().findIndex((r) => r.you) + 1;
  const ipo = canIpo();

  return h('div',
    h('div.summary-strip',
      stat('Share price', `$${price.toFixed(2)}`),
      stat('7-day', `${change >= 0 ? '+' : ''}${(change * 100).toFixed(1)}%`, change < 0 ? 'warn' : ''),
      stat('Company value', money(companyValue())),
      stat('World rank', `#${rank} of ${ranking().length}`),
    ),
    h('div.card.chart-card', priceChart(hist)),
    sh.public
      ? section('Shareholders',
          h('div.card.ipo-card',
            h('div.row.between',
              h('div', h('b', 'Quarterly target'), h('div.hint', `Beat a share price of $${sh.target.toFixed(2)} by day ${sh.targetDay} (${duration(Math.max(0, sh.targetDay * 1440 - s.time))} left).`)),
              h('div.big-number', { class: price >= sh.target ? 'pos' : 'neg' }, `$${price.toFixed(2)}`),
            ),
            bar(price, sh.target, price >= sh.target ? '#2f8a3e' : '#c8102e'),
            h('div.kv', h('span', 'Shareholder confidence'), h('b', { class: sh.confidence < 30 ? 'neg' : '' }, `${Math.round(sh.confidence)} / 100`)),
            bar(sh.confidence, 100, sh.confidence < 30 ? '#c8102e' : '#1d5fbf'),
            h('div.kv', h('span', 'Quarters beaten / missed'), h('b', `${sh.beaten} / ${sh.missed}`)),
            h('p.hint', 'Beat the target: bonus cash, +15 RP and more confidence. Miss it: a forced dividend. If confidence hits zero, activist investors force a big special dividend. Crashes knock confidence too.'),
          ),
        )
      : section('Go public',
          h('div.card.ipo-card',
            h('p', `List ${s.airline.name} on the stock exchange and sell ${Math.round(IPO_FLOAT * 100)}% of the company. You get a big pile of cash, but shareholders will expect growth every 30 days.`),
            h('div.kv', h('span', `Company value ≥ ${money(IPO_VALUE)}`), h('b', { class: companyValue() >= IPO_VALUE ? 'pos' : 'neg' }, money(companyValue()))),
            h('div.kv', h('span', `Reputation ≥ ${IPO_REP}`), h('b', { class: s.reputation >= IPO_REP ? 'pos' : 'neg' }, s.reputation.toFixed(0))),
            h('div.row.between', { style: { marginTop: '12px' } },
              h('span.hint', ipo.ok ? `The IPO would raise about ${money(companyValue() * IPO_FLOAT)}.` : ipo.why),
              h('button.btn.primary', {
                disabled: !ipo.ok,
                onclick: async () => {
                  if (await confirmModal('Ring the opening bell?', `You will raise about ${money(companyValue() * IPO_FLOAT)}. From now on, shareholders set a share-price target every quarter.`, 'Go public')) report(goPublic());
                },
              }, 'Launch IPO'),
            ),
          ),
        ),
    h('p.hint', 'Company value = cash + fleet resale value + half the value of your landing rights and facilities + goodwill from recent profits and reputation. Share price = value ÷ 1,000,000 shares.'),
  );
}

function rivalsTab(): HTMLElement {
  const s = S();
  const board = ranking();
  const contested = s.routes.flatMap((r) =>
    activeRivals().flatMap((rv) => rv.routes
      .filter((x) => (x.from === r.from && x.to === r.to) || (x.from === r.to && x.to === r.from))
      .map((x) => ({ route: r, rival: rv, rr: x }))),
  );
  const bust = s.rivals.filter((r) => r.bankrupt);
  return h('div',
    section('World ranking',
      h('div.leaderboard',
        board.map((e, i) =>
          h(`div.leader-row${e.you ? '.you' : ''}`,
            h('span.leader-rank', `${i + 1}`),
            h('span.save-logo.leader-logo', { style: { background: e.color } }, e.code),
            h('div.leader-main',
              h('b', e.name, e.you ? h('span.tag.owned', 'YOU') : null),
              e.rival
                ? h('small', `${STYLE_INFO[e.rival.style].label} · hub ${e.rival.hub} · ${e.rival.routes.length} routes · ${e.rival.routes.reduce((a, x) => a + x.planes, 0)} planes · rep ${e.rival.reputation.toFixed(0)}`)
                : h('small', `${s.routes.length} routes · ${s.planes.length} planes · rep ${s.reputation.toFixed(0)}`),
            ),
            h('span.leader-value', money(e.value)),
          ),
        ),
      ),
    ),
    section('Head to head',
      contested.length
        ? h('div.roster',
            contested.map(({ route, rival, rr }) =>
              h('div.roster-row',
                h('span.save-logo.leader-logo', { style: { background: rival.color } }, rival.code),
                h('div.roster-main',
                  h('b', `${route.from} ⇄ ${route.to}`),
                  h('div.roster-meta', `${rival.name} flies ${rr.planes} plane${rr.planes > 1 ? 's' : ''} at ${rr.fare.toFixed(2)}× fares. You charge ${route.priceMult.toFixed(2)}×.`),
                ),
                h(`span.tag${rr.fare < route.priceMult - 0.05 ? '.warn' : ''}`, rr.fare < route.priceMult - 0.05 ? 'UNDERCUT' : 'CONTESTED'),
              ),
            ),
          )
        : h('p.hint', 'No rival flies any of your routes right now. Aggressive rivals love copying profitable routes, so it won’t last.'),
    ),
    section('Rival profiles',
      h('div.people-grid',
        activeRivals().map((r) =>
          h('article.card',
            h('div.person-head',
              h('span.save-logo', { style: { background: r.color } }, r.code),
              h('div', h('div.person-name', r.name), h('div.person-role', `${STYLE_INFO[r.style].label} · ${AIRPORT_BY_CODE[r.hub].city}`)),
            ),
            h('p.trait', STYLE_INFO[r.style].desc),
            h('div.kv', h('span', 'Daily profit'), h('b', { class: r.lastProfit >= 0 ? 'pos' : 'neg' }, money(r.lastProfit))),
            h('div.kv', h('span', 'Cash'), h('b', { class: r.cash < 0 ? 'neg' : '' }, money(r.cash))),
            h('div.rival-routes', r.routes.map((x) => h('span.tag', { title: `${x.planes} planes · ${x.fare.toFixed(2)}× fares` }, `${x.from}–${x.to}`))),
          ),
        ),
      ),
      bust.length ? h('p.hint', `Bankrupt: ${bust.map((r) => r.name).join(', ')}.`) : null,
    ),
  );
}

function newsTab(): HTMLElement {
  const s = S();
  if (!s.events.length) return empty('news', 'Calm skies', 'No world events right now. Fuel shocks, storms, festivals and strikes come and go every few days.');
  return h('div.event-list',
    s.events.map((e) => {
      const yours = e.airports.filter((c) => s.owned.includes(c));
      const good = e.demand > 1 || e.fuel < 1;
      return h(`article.card.event-card.${good ? 'good' : 'bad'}`,
        h('div.row.between',
          h('b.event-title', e.title),
          h('span.tag', `${duration(Math.max(0, e.end - s.time))} left`),
        ),
        h('p.hint', e.desc),
        e.airports.length
          ? h('div.rival-routes',
              e.airports.length > 14
                ? h('span.tag', `${e.airports.length} airports`)
                : e.airports.map((c) => h(`button.tag.event-airport${s.owned.includes(c) ? '.yours' : ''}`, { onclick: () => bus.emit('focusAirport', c) }, c)),
            )
          : h('span.tag', 'WORLDWIDE'),
        yours.length && e.closed ? h('div.callout', `Your planes can't fly to or from ${yours.join(', ')} until this is over.`) : null,
      );
    }),
  );
}

function milestonesTab(): HTMLElement {
  const s = S();
  const done = new Set(s.milestones);
  return h('div',
    h('p.hint', `${done.size} of ${MILESTONES.length} unlocked. Each milestone pays out the moment you reach it.`),
    h('div.milestone-grid',
      MILESTONES.map((m) =>
        h(`div.milestone${done.has(m.id) ? '.done' : ''}`,
          h('span.milestone-badge', done.has(m.id) ? '★' : '☆'),
          h('div',
            h('b', m.name),
            h('div.hint', m.desc),
            h('div.milestone-reward', [m.reward ? money(m.reward) : '', m.rp ? `${m.rp} RP` : ''].filter(Boolean).join(' · ')),
          ),
        ),
      ),
    ),
  );
}

function render(): HTMLElement {
  const s = S();
  const [tab, tabEl] = tabs('market', [
    { id: 'stock', label: 'Stock' },
    { id: 'rivals', label: 'Rivals', badge: activeRivals().length },
    { id: 'news', label: 'News', badge: s.events.length || '' },
    { id: 'milestones', label: 'Milestones', badge: `${s.milestones.length}` },
  ]);
  return h('div', tabEl, tab === 'stock' ? stockTab() : tab === 'rivals' ? rivalsTab() : tab === 'news' ? newsTab() : milestonesTab());
}
