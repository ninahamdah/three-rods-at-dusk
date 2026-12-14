# three-rods-at-dusk

[![make.fun · best-fishing-game-20261213-1200](https://make.fun/badge/best-fishing-game-20261213-1200.svg)](https://make.fun/bounty/best-fishing-game-20261213-1200?utm_source=github&utm_medium=readme&utm_campaign=best-fishing-game-20261213-1200)
[![rank](https://make.fun/badge/best-fishing-game-20261213-1200/ninahamdah/three-rods-at-dusk/rank.svg)](https://make.fun/bounty/best-fishing-game-20261213-1200/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-fishing-game-20261213-1200)
[![reward](https://make.fun/badge/best-fishing-game-20261213-1200/ninahamdah/three-rods-at-dusk/reward.svg)](https://make.fun/bounty/best-fishing-game-20261213-1200?utm_source=github&utm_medium=readme&utm_campaign=best-fishing-game-20261213-1200)

**THREE RODS AT DUSK — Hook 3 Fish on 3 Lines, Bank Them Together for x3**

A harbor-boat fishing game for make.fun's "Make the best fishing game"
bounty. You fish three rods at once at dusk: cast all three rigs, strike
on the bite flash, then fight three fish at the same time.

- Rule, bannered on the cover: reel one fish closer and the other two
  hooks drag tighter — bank all 3 together for x3, one snapped line frees
  its fish and drops the multiplier. The counted plan is in the frame:
  (42.6kg×220c + 34.2kg×260c + 13kg×180c) × TRIPLE x3 = BANK 61,812c
- Real fishing sensation, in order: hold to charge the cast, watch the
  floats, BITE flash, PERFECT HOOK timing grade, bent rods, line running
  reel → ring guides → hook in the mouth, tension bars with a red snap
  zone, NEXT surge (release!) then THEN dive (reel x1.8)
- Species drawn true to family: blue marlin (bill + sail dorsal), yellowfin
  tuna (torpedo body, finlets, crescent tail), red snapper (deep red body,
  spiny dorsal), koi (patches, barbels), channel catfish (long whiskers,
  adipose fin), mackerel (wavy back stripes), grouper, mahi-mahi (steep
  green-gold forehead) — scales, gills, eyes, mouths and fins per species,
  bait rigged with Q — matched family bites x3 as often (jig, minnow, shrimp, worm)
- 24 harbor spots on the Harbor Road map, each favoring one family;
  tackle shop with Gear / Spots / Fish log tabs: fish-log grid 8/12 families (all 12 = +25% coins, real in bank math), gear upgrade rows with level dots + Buy prices (carbon rod, sealed drag reel, braided
  line, circle hooks, chum) with a gear close-up; 12 family bosses
  including OLD BILL OF THE BREAKWATER, a 157.2 kg blue marlin
- Footer counts, generated and asserted in `game/src/data.js`:
  12 families · 72 variants · 12 bosses · 24 spots · 60 tackle cards (12 effects x 5 tiers). A hand of 5 tackle cards changes real state (drag brake,
  fresh leader, gaff, circle hook)

## Play

```sh
node serve.ts
# then open http://localhost:8080
```

SPACE: cast (hold to charge), hook on the flash, reel (hold; release on
the surge). Keys 1/2/3 pick a line, A S D F G play tackle cards, E banks
the net, X releases, M map, B tackle shop + log, P pause. Plain static
files, no build step, no network requests. `main.ts` hands the entry in:
it copies `game/` and `screenshots/` to `/output` and writes
`/output/dossier.json` with the vendored make.fun library.
