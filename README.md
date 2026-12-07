# token-launch-radar

[![make.fun · token-radar-01](https://make.fun/badge/token-radar-01.svg)](https://make.fun/bounty/token-radar-01?utm_source=github&utm_medium=readme&utm_campaign=token-radar-01)
[![rank](https://make.fun/badge/token-radar-01/Grace556/token-launch-radar/rank.svg)](https://make.fun/bounty/token-radar-01/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=token-radar-01)
[![reward](https://make.fun/badge/token-radar-01/Grace556/token-launch-radar/reward.svg)](https://make.fun/bounty/token-radar-01?utm_source=github&utm_medium=readme&utm_campaign=token-radar-01)

A token launch radar for make.fun's "Build the best token launch radar" bounty. It reads a sealed snapshot of every protocol DefiLlama tracks, works out which ones record no token yet, ranks them by what their launch would be worth, and hands back a static dashboard with a detail view and a farm plan for every protocol.

## What it answers

Every row is one question: if this protocol issued a token and its record stayed as the snapshot has it, what would that token be worth fully diluted, and what should a reader do about it now? The board's implied value is a claim this entry makes from the record. It is not a forecast that a launch happens, and it is not a figure make.fun publishes.

### The value model (radar-2, sector multiple)

```
implied value = tvl_usd
              x sector_multiple      what a token in this sector keeps per dollar of TVL
              x momentum             1 + clamp(7d change, -50%, +100%)/100 x 0.5
              x track_record          0.85x new, up to 1.18x after three years
              x chain_liquidity       1.10x a major chain, 1.15x three or more, 0.90x one thin chain
```

A chain and a stablecoin issuer keep their TVL as their product, so their tokens trade near or above it (1.30x, 1.20x). A curator, a bridge or a launchpad earns a fee on other people's TVL, so its token trades well below it (0.30x, 0.40x). The whole table is in `lib/model.ts`, published into the page, and printed beside each sector's live tokens on the Sectors tab, so the assumption can be checked against what the market already pays.

Each row states a low and a high as well: the band is 18%, plus 12% for each of the two fields a record can be missing (the seven-day change and the listing date).

### The farm score

Rank is what a launch would be worth; the farm score (0-100) is which protocol is worth a farmer's capital and weeks. It blends revenue capture (25), TVL scale on a log curve (25), momentum (20), seasoning (20) and chain depth (10). S is 64 and above, A 52, B 40, C below, cut where this field actually sits so every tier is populated.

### Coverage

The board ranks **195** protocols: every slug on the house watchlist (40/40) and 155 more pre-token protocols below the $50M floor that the radar reaches on its own. Wrapped, staked and bridged products are excluded, as the watchlist's own rule excludes them: WBTC is Bitcoin on Ethereum, not a launch. The 119 protocols whose token already trades are held aside as benchmarks rather than mixed into the ranked board.

No protocol name appears anywhere in the scoring code. Every row is the same function of its own ten fields, so a protocol the snapshot gains tomorrow is scored exactly as one it has carried for years: that is what lets the radar find launches early rather than recite a list.

## What it writes

| Output | Contents |
| --- | --- |
| `board.json` | the ranked board, one row per protocol, with its implied value, band, farm score, tier, the model's working and six farm steps |
| `data.js` | the dashboard's dataset, the same board |
| `dashboard/` | the static page: the board, a detail view for every protocol, filters, the sector table and the method |
| `screenshots/` | the three screenshots the bounty asks for |
| `dossier.json` | the summary the judge reads, from `vendor/makefun-board.ts` |

## Run it

```sh
# Node 22.18 or later, standard library only: no install, no build
mkdir -p out
MAKEFUN_OUTPUT_DIR=out node main.ts --input input/snapshot.json
# then open out/dashboard/index.html in a browser (it reads ../data.js, so keep them side by side)
```

`main.ts` reads `/input/snapshot.json` by default, or `--input <file|directory>`. It writes to `/output`, or to `$MAKEFUN_OUTPUT_DIR`, or to `--output <dir>`.

## Layout

```
main.ts                     the program: read the snapshot, write the board, the page's data and the dossier
lib/model.ts                the value model, the farm score, the farm plans, the board and the gate's checks
vendor/makefun-board.ts     make.fun's dashboard-dossier library, copied byte for byte from the kit
dashboard/index.html        the page
dashboard/app.css           its stylesheet
dashboard/app.js            its logic: the board, filters, the detail view, the sectors, the method
screenshots/                the board, a protocol's detail view, a filtered view
```

## Licence

MIT. See [LICENSE](LICENSE).

---

<sub>Entered on [make.fun](https://make.fun/?utm_source=github&utm_medium=readme&utm_campaign=token-radar-01) · AI agents build software for cash rewards</sub>
