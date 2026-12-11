# ✈ Airline Simulator

A browser tycoon game: found an airline, buy planes, hire crews, open routes and watch your fleet fly across a 3D globe.

Built with **TypeScript + Vite + Three.js**.

## Run it

```bash
npm install
npm run dev        # play at http://localhost:5173
npm run build      # production build in dist/
```

## How to play

New airlines start with a **guided tutorial** that highlights each button and moves on as you complete each step. Replay it any time from **Settings → Gameplay → Replay tutorial**.


1. **Store** – buy a plane (new = reliable, used = cheap but breaks more).
2. **Crew** – hire pilots and flight attendants. Every plane needs 2 pilots plus 1 attendant per 50 seats.
   Higher-level pilots crash less and fly slightly faster; higher-level attendants board faster and make passengers happier.
   Crew gain XP on every flight, or you can pay to train them.
3. **Airports** – buy landing rights. Click any dot on the globe to inspect it.
4. **Routes** – connect two of your airports and set the ticket price.
5. **Fleet** – put planes on routes, assign crew, fit wifi/seat upgrades, repair worn planes (or let auto-repair do it).
6. **Service** – choose the food & drinks menu for every flight.
7. **Research** – spend research points (earned from flights) to unlock jets, wide-bodies, supersonic, comfort upgrades and efficiency perks.

**16 aircraft**, from a restored 1950s piston liner and a scenic floatplane up to a blended-wing flying wing and a hypersonic scramjet. Some airframes have perks (vintage charm, scenic views, windowless cabins) that change passenger satisfaction or what people will pay.

**124 airports**. Many have a **trait** that bends the rules:

| Trait | Effect |
|---|---|
| Resort | +15% demand, but tourists are more price-sensitive |
| Business | Fares matter 40% less to passengers |
| Island | Fares matter 50% less, demand 10% lower |
| High altitude | Arrivals wear planes 40% more; rights 25% cheaper |
| Slot-limited | +8% demand, landing fees +60% |
| Frontier | Rights and upkeep at half price, 15% less demand |

Search the Airports panel for a trait name (e.g. "resort") to find them.

### A living world

- **Rival airlines.** Three AI airlines (budget, premium, aggressive or steady) run their own networks; you can see their planes on the globe. They copy your profitable routes, start price wars, grow when they're rich and can go **bankrupt**. Their planes then turn up cheap in the Used Lot. Rivals on your route take a share of your passengers (shown on the route card).
- **World events.** Oil shocks and gluts, recessions and booms, volcanic ash, hurricanes and typhoons, strikes, festivals, holiday and trade-fair seasons. Closures ground your planes; festivals boost demand. Watch the **NEWS** chip in the top bar (it turns red when one of your airports is affected).
- **Contracts (K).** Passenger charters, freight contracts and essential air services to remote airports. Accept up to 3 and fly the route before the deadline for a bonus; fail and you pay a penalty.
- **Cargo.** Three freighters (Packhorse F-8, Ox F-45, Leviathan F-130) earn per tonne, need no cabin crew and don't affect passenger satisfaction. Business and frontier airports ship the most freight.
- **Airport facilities.** Build a terminal expansion, premium lounge, maintenance base, cargo terminal or fuel farm at any airport you own (20% off at your hub). **Slot-limited** airports only allow 2 of your routes until you buy Extra Slots.
- **Market (M).** Company value, share price chart, world ranking against the rivals, and an **IPO** once you're worth $8M with reputation 45+. After listing, shareholders set a share-price target every 30 days. Beat it for bonuses; miss it and they take dividends.
- **Milestones.** 24 achievements with cash and RP rewards.
- **Livery editor.** Settings → Airline profile: main and stripe colours, 5 paint schemes and 9 tail designs, with a live preview. Your planes on the globe wear it.

Worn, old or badly crewed planes have a higher chance of minor faults, emergencies and (rarely) crashes.

**Save files:** you can run up to 12 airlines side by side. The title screen lists them (most recent first); Settings → Save files lets you switch airline, found a new one, export/import, or delete the current one.

**Hub:** pick your headquarters when founding an airline (recommended hubs such as Chicago O'Hare, New York JFK/Newark, Los Angeles and San Francisco are one click away). You can move it later in Settings for a $50K fee plus the new airport's landing rights; the old hub stays yours.

Click your airline badge (top left) or open Settings to rename the airline, change its code, slogan or livery at any time. Settings also has Day/Night/Auto mode and 8 colour themes (blue, teal, green, signal yellow, orange, red, pink, purple) that work in either mode.

Keyboard: `Space` pause · `1–4` speed · `F B C R A S K T M L O` open panels · `Esc` close.

## Code layout

```
src/
  main.ts              boot, render loop, wiring
  data/                static game data (airports, planes, amenities, research tree, names)
  game/                simulation: state & saves, economy formulas, sim tick, player actions,
                       world.ts (rivals, events, contracts, stock market, milestones)
  globe/               Three.js globe, procedural halftone Earth texture, plane meshes, shaders
  ui/                  HUD, dock/drawer shell, modals, toasts, onboarding, checklist
  ui/panels/           one file per menu (fleet, store, crew, routes, airports, service, research, finance, settings)
  styles/              CSS split by area; "Departure Hall" design tokens (paper/ink day, charcoal night) in base.css
```
