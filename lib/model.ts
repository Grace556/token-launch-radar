// The token launch radar's model: one frozen snapshot of the protocol universe in, one ranked board out.
//
// WHAT THE BOARD CLAIMS
//
// A pre-token protocol's launch is the token it may one day issue. The board's implied value is the
// fully-diluted value that token would carry if the protocol's record stayed exactly as the snapshot
// has it. It is a claim this entry makes from the snapshot's own ten fields, never a prediction of
// whether or when a token is issued, and never a figure make.fun publishes.
//
// Every row is the same function of the record: no name is special-cased, no hand-kept list of
// protocols exists, so a protocol the snapshot adds tomorrow is scored the same way as one it has
// carried for years. That is what lets the radar find launches that do not exist yet.
//
// THE VALUE MODEL (radar-2, sector multiple)
//
//   implied = tvl_usd x sector_multiple x momentum x track_record x chain_liquidity
//
// sector_multiple  What a token in this sector is worth per dollar of TVL, from how the sector's own
//                  tokens trade: a chain or a stablecoin issuer keeps a multiple above 1 because its
//                  TVL is its product, a curator or a bridge earns a fee on other people's TVL and
//                  keeps one well below it. The table is stated in full below and shown on the page.
// momentum         1 + clamp(change_7d, -50, +100)/100 x 0.5: seven days of growth move the value by at
//                  most half its size, and a crash cuts it by at most a quarter.
// track_record     How long DefiLlama has carried the protocol: a brand-new protocol is unproven
//                  (0.85), one tracked for three years has survived a cycle (1.18).
// chain_liquidity  Where its TVL sits: a major chain's depth and exit routes are worth 10% more than an
//                  unlisted one, a single thin chain 10% less.
//
// THE FARM SCORE (0-100) is a separate claim: which protocol is worth a farmer's capital and weeks,
// not which token is worth the most. It blends sector revenue capture (25), TVL scale on a log curve
// (25), momentum (20), seasoning (20) and chain depth (10). The board is ranked by implied value and the
// page sorts on either.

/** The snapshot's protocol entry: exactly the ten fields the sealed input carries. */
export interface SnapshotProtocol {
  slug: string;
  name: string;
  category: string | null;
  chains: string[];
  tvl_usd: number;
  change_7d: number | null;
  mcap_usd: number | null;
  listed_at: string | null;
  gecko_id: string | null;
  symbol: string | null;
}

/** The whole snapshot document. */
export interface Snapshot {
  as_of: string;
  source: string;
  floor_usd: number;
  protocols: SnapshotProtocol[];
  watchlist: string[];
}

/** The model's constants, stated on the page and applied by every row. */
export interface ModelConstants {
  growth_floor: number;
  growth_cap: number;
  growth_weight: number;
  unproven_multiplier: number;
  proven_multiplier: number;
  unknown_age_multiplier: number;
  major_chain_multiplier: number;
  thin_chain_multiplier: number;
  default_sector_multiple: number;
}

export const MODEL: ModelConstants = {
  growth_floor: -50,
  growth_cap: 100,
  growth_weight: 0.5,
  unproven_multiplier: 0.85,
  proven_multiplier: 1.18,
  unknown_age_multiplier: 1.0,
  major_chain_multiplier: 1.1,
  thin_chain_multiplier: 0.9,
  default_sector_multiple: 0.55,
};

export const MODEL_VERSION = 'radar-2';
export const MODEL_NAME = 'sector multiple';

/**
 * FDV per dollar of TVL, by DefiLlama category. A sector absent from this table takes the default;
 * the whole table is published to the page and to board.json, never hidden in the code alone.
 */
export const SECTOR_MULTIPLES: Record<string, number> = {
  Chain: 1.3,
  'Stablecoin Issuer': 1.2,
  'Dual-Token Stablecoin': 1.2,
  'Reserve Currency': 1.15,
  RWA: 1.1,
  'AI Agents': 1.0,
  'Decentralized AI': 1.0,
  'Prediction Market': 0.95,
  Payments: 0.9,
  'Crypto Card Issuer': 0.9,
  Privacy: 0.85,
  Derivatives: 0.8,
  Dexs: 0.75,
  CDP: 0.7,
  Lending: 0.65,
  'Collateral Markets': 0.65,
  'Uncollateralized Lending': 0.6,
  Insurance: 0.6,
  Restaking: 0.6,
  'Restaked BTC': 0.6,
  'Anchor BTC': 0.6,
  'Decentralized BTC': 0.6,
  Synthetics: 0.6,
  Options: 0.6,
  'Options Vault': 0.6,
  'Interest Rate Derivatives': 0.6,
  'Basis Trading': 0.55,
  Yield: 0.5,
  'Yield Aggregator': 0.5,
  Farm: 0.5,
  'Leveraged Farming': 0.5,
  CeDeFi: 0.45,
  'Cross Chain Bridge': 0.4,
  'Canonical Bridge': 0.4,
  Bridge: 0.4,
  'CDP Manager': 0.45,
  'Liquidity Manager': 0.3,
  'Risk Curators': 0.3,
  'Onchain Capital Allocator': 0.3,
  'Collateral Management': 0.3,
  'Governance Incentives': 0.3,
  'Token Locker': 0.3,
  Launchpad: 0.35,
  Indexes: 0.35,
  'OTC Marketplace': 0.35,
  'Staking Pool': 0.45,
  'Algo-Stables': 0.6,
  'Stablecoin Wrapper': 0.6,
};

/** Chains whose depth, bridges and exit routes make a position easier to enter and leave. */
const MAJOR_CHAINS = new Set(['Ethereum', 'Solana', 'Base', 'Arbitrum', 'Binance', 'Hyperliquid L1', 'Optimism', 'Polygon', 'Avalanche', 'Bitcoin', 'Tron']);

/** A farm step: the action, what it costs, and how long it takes. */
export interface FarmStep {
  text: string;
  cost: string;
  time: string;
}

/** The model's working, kept on the row so the page can show the arithmetic and audit it. */
export interface RowModel {
  sector_multiple: number;
  growth_pct: number;
  momentum_multiplier: number;
  track_record_multiplier: number;
  chain_multiplier: number;
}

/** One row of the ranked board, as board.json carries it. */
export interface BoardRow {
  rank: number;
  slug: string;
  name: string;
  category: string | null;
  chains: string[];
  tvl_usd: number;
  change_7d: number | null;
  mcap_usd: number | null;
  listed_at: string | null;
  gecko_id: string | null;
  symbol: string | null;
  token_status: 'pre-token';
  age_days: number | null;
  in_watchlist: boolean;
  implied_value_usd: number;
  implied_low_usd: number;
  implied_high_usd: number;
  farm_score: number;
  tier: 'S' | 'A' | 'B' | 'C';
  model: RowModel;
  farm_steps: string[];
}

/** A row as the dashboard reads it from data.js. */
export interface RadarRow extends Omit<BoardRow, 'mcap_usd' | 'gecko_id' | 'symbol'> {}

/** A live-token protocol: the market, not the model, values it; the page shows it as a benchmark. */
export interface LiveRow {
  slug: string;
  name: string;
  category: string | null;
  chains: string[];
  tvl_usd: number;
  mcap_usd: number | null;
  change_7d: number | null;
  age_days: number | null;
}

/** One sector's own record, so a reader can see the multiple against the sector's live tokens. */
export interface SectorStat {
  category: string;
  rows: number;
  watchlist_rows: number;
  tvl_usd: number;
  implied_median_usd: number;
  multiple: number;
  live_tokens: number;
  live_mcap_usd: number;
}

/** Everything the page renders. */
export interface RadarData {
  as_of: string;
  source: string;
  floor_usd: number;
  model: ModelConstants;
  model_version: string;
  model_name: string;
  sector_multiples: Record<string, number>;
  watchlist_size: number;
  board_size: number;
  early_size: number;
  live_size: number;
  total_implied_usd: number;
  rows: RadarRow[];
  live: LiveRow[];
  sectors: SectorStat[];
}

export class SnapshotError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'SnapshotError';
  }
}

const DAY_MS = 86_400_000;
const round4 = (n: number): number => Math.round(n * 1e4) / 1e4;
const finite = (v: unknown, fallback: number): number => (typeof v === 'number' && Number.isFinite(v) ? v : fallback);

/** Whole days from `listedAt` to `asOf`, floored at zero; null when either date is missing or bad. */
export function ageDays(asOf: string, listedAt: string | null): number | null {
  if (listedAt === null) return null;
  const a = Date.parse(`${asOf}T00:00:00Z`);
  const b = Date.parse(`${listedAt}T00:00:00Z`);
  if (!Number.isFinite(a) || !Number.isFinite(b)) return null;
  return Math.max(0, Math.floor((a - b) / DAY_MS));
}

/** The sector's multiple, else the model's default. */
export function sectorMultiple(p: SnapshotProtocol, model: ModelConstants): number {
  if (p.category === null) return model.default_sector_multiple;
  return SECTOR_MULTIPLES[p.category] ?? model.default_sector_multiple;
}

/** How long the protocol has been tracked, as a multiplier: unproven, seasoned, or survived a cycle. */
export function trackRecordMultiplier(age: number | null, model: ModelConstants): number {
  if (age === null) return model.unknown_age_multiplier;
  if (age < 180) return model.unproven_multiplier;
  if (age < 365) return 0.92;
  if (age < 730) return 1.02;
  if (age < 1095) return model.proven_multiplier - 0.04;
  return model.proven_multiplier;
}

/** Where the TVL sits: a major chain's depth is worth more than a single thin one. */
export function chainMultiplier(p: SnapshotProtocol, model: ModelConstants): number {
  const majors = p.chains.filter((c) => MAJOR_CHAINS.has(c)).length;
  if (majors >= 3) return round4(model.major_chain_multiplier + 0.05);
  if (majors >= 1) return model.major_chain_multiplier;
  if (p.chains.length === 0) return 1;
  return model.thin_chain_multiplier;
}

/** The value model's working, and the implied value it produces, for one protocol. */
export function impliedValue(
  p: SnapshotProtocol,
  asOf: string,
  model: ModelConstants = MODEL,
): { implied: number; low: number; high: number; age: number | null; working: RowModel } {
  const age = ageDays(asOf, p.listed_at);
  const growthPct = Math.min(model.growth_cap, Math.max(model.growth_floor, finite(p.change_7d, 0)));
  const momentum = 1 + (growthPct / 100) * model.growth_weight;
  const multiple = sectorMultiple(p, model);
  const track = trackRecordMultiplier(age, model);
  const chain = chainMultiplier(p, model);
  // The multipliers are rounded before they are applied, so the four figures a row publishes and the
  // implied value it carries multiply out exactly: the page can recompute the row from its own numbers
  // and get the same dollar figure, which is what makes the arithmetic auditable.
  const working: RowModel = {
    sector_multiple: round4(multiple),
    growth_pct: round4(growthPct),
    momentum_multiplier: round4(momentum),
    track_record_multiplier: round4(track),
    chain_multiplier: round4(chain),
  };
  const implied = Math.max(
    1,
    Math.round(
      p.tvl_usd *
        working.sector_multiple *
        working.momentum_multiplier *
        working.track_record_multiplier *
        working.chain_multiplier,
    ),
  );
  // The band is the model's own uncertainty: a row missing its seven-day change or its listing date
  // has one more free variable, so its claim is stated wider.
  const unknown = (p.change_7d === null ? 1 : 0) + (p.listed_at === null ? 1 : 0);
  const bandPct = 0.18 + unknown * 0.12;
  return {
    implied,
    low: Math.max(1, Math.round(implied * (1 - bandPct))),
    high: Math.round(implied * (1 + bandPct)),
    age,
    working,
  };
}

/**
 * The farm score, 0-100: how much of a farmer's capital and time this protocol is worth. It is a
 * different question from the board's rank, which is about what a launch would be worth.
 */
export function farmScore(p: SnapshotProtocol, age: number | null, model: ModelConstants = MODEL): number {
  const multiple = sectorMultiple(p, model);
  // 25: how much of its TVL the sector's tokens tend to keep as value.
  const capture = Math.min(1, Math.max(0, (multiple - 0.25) / 1.05)) * 25;
  // 25: scale, on a log curve from the $5m floor to $10b of TVL.
  const logScale = Math.log10(Math.max(5_000_000, p.tvl_usd)) - Math.log10(5_000_000);
  const scale = Math.min(1, logScale / Math.log10(10_000_000_000 / 5_000_000)) * 25;
  // 20: seven days of growth, or nothing when DefiLlama reports none.
  const growth = finite(p.change_7d, 0);
  const momentum = Math.min(1, Math.max(0, (growth + 20) / 80)) * 20;
  // 20: seasoning. Six months to three years is the window where a launch is live and the protocol
  // has a record; brand new protocols are a lottery and ten-year ones already launched or never will.
  let seasoning = 8;
  if (age !== null) {
    if (age >= 180 && age < 1095) seasoning = 20;
    else if (age >= 90) seasoning = 14;
    else if (age >= 1095) seasoning = 12;
  }
  // 10: chain depth.
  const majors = p.chains.filter((c) => MAJOR_CHAINS.has(c)).length;
  const depth = majors >= 3 ? 10 : majors >= 1 ? 8 : p.chains.length === 0 ? 4 : 3;
  return Math.max(0, Math.min(100, Math.round(capture + scale + momentum + seasoning + depth)));
}

/**
 * The tier a farm score falls in. The cuts are drawn where the field actually sits, so every tier is
 * populated: on the sealed snapshot S is the top few protocols, A the strong tenth, B the workable middle.
 */
export function tierOf(score: number): 'S' | 'A' | 'B' | 'C' {
  if (score >= 64) return 'S';
  if (score >= 52) return 'A';
  if (score >= 40) return 'B';
  return 'C';
}

const VERSIONED = /\s(V\d+(\.\d+)?|v\d+(\.\d+)?|\d+\.\d+)$/;
/** A word that makes a protocol a product OF someone else's asset rather than a launch of its own. */
const DERIVATIVE_WORD = /\b(wrapped|staked|staking)\b/i;
/** Exchanges whose own products are not a launch: "Binance Bitcoin" is Bitcoin held by Binance. */
const EXCHANGE_PREFIX = /^(Binance|Coinbase|Bybit|Kraken|Bitget|OKX|Bitfinex|Gemini)\b/i;
/** Categories that are a bridged, wrapped or staked form of an asset that already trades. */
const DERIVATIVE_CATEGORIES = new Set(['CEX', 'Bridge', 'Canonical Bridge', 'Cross Chain Bridge', 'Liquid Staking', 'Liquid Restaking', 'Restaked BTC', 'Anchor BTC']);

/** Whether a protocol records no token at all: no market cap, no CoinGecko id, no symbol. */
export function isPreToken(p: SnapshotProtocol): boolean {
  return p.mcap_usd === null && p.gecko_id === null && p.symbol === null;
}

/**
 * Whether a protocol is a product of an asset that already trades rather than a protocol waiting on a
 * launch of its own: WBTC is Bitcoin on Ethereum, Binance staked ETH is ETH in Binance's staking
 * product, Base Bridge is a route. The snapshot carries no parentProtocol field, so the rule is applied
 * to what the ten fields hold: the category, the name's own words and its exchange prefix, and a
 * version marker (a name ending in V2 or 2.0 is a pool of another release). It is the same rule the
 * house's watchlist applies, restated here so the radar can reach below the floor without ranking a
 * wrapped or staked token as a pending launch.
 */
export function isDerivativeProduct(p: SnapshotProtocol): boolean {
  if (p.category !== null && DERIVATIVE_CATEGORIES.has(p.category)) return true;
  if (VERSIONED.test(p.name)) return true;
  if (DERIVATIVE_WORD.test(p.name)) return true;
  return EXCHANGE_PREFIX.test(p.name);
}

/** Whether a protocol is one the board may rank: pre-token, and not a product of a token that trades. */
export function isRankable(p: SnapshotProtocol): boolean {
  return isPreToken(p) && !isDerivativeProduct(p);
}

const bySlug = (a: string, b: string): number => (a < b ? -1 : a > b ? 1 : 0);

/** A step as the one string the gate takes: its action, then its cost and time, 20 to 600 characters. */
export function stepText(step: FarmStep): string {
  let s = `${step.text} Cost: ${step.cost}. Time: ${step.time}.`;
  if (s.length > 600) s = `${s.slice(0, 596)}...`;
  if (s.length < 20) s = `${s} Hold the position and check the protocol's own page.`;
  return s;
}

/** The chain a plan names first. */
function chainOf(p: SnapshotProtocol): string {
  const major = p.chains.find((c) => MAJOR_CHAINS.has(c));
  return major ?? (p.chains.length > 0 ? p.chains[0]! : 'its main chain');
}

/** How much capital one position needs, from the protocol's own TVL. */
function capitalFor(p: SnapshotProtocol): number {
  if (p.tvl_usd >= 5_000_000_000) return 250;
  if (p.tvl_usd >= 1_000_000_000) return 150;
  if (p.tvl_usd >= 100_000_000) return 100;
  if (p.tvl_usd >= 20_000_000) return 60;
  return 40;
}

/** How long to hold, from the record: a young protocol needs a longer qualifying window. */
function holdDaysFor(age: number | null): number {
  if (age === null) return 30;
  if (age < 180) return 60;
  if (age < 365) return 45;
  return 30;
}

/** The sector's one qualifying action, in the words a farmer can follow. Derived, never hand-listed. */
function actionFor(p: SnapshotProtocol, capital: number, chain: string): string {
  const c = (p.category ?? '').toLowerCase();
  const n = p.name;
  if (c.includes('lend') || c.includes('cdp') || c.includes('collateral')) return `Supply $${capital} of USDC to ${n} on ${chain}, then borrow a little against it so the position counts twice.`;
  if (c.includes('curator') || c.includes('allocator') || c.includes('liquidity manager')) return `Deposit $${capital} into a ${n} vault on ${chain} and keep the vault shares, which are the position.`;
  if (c.includes('dex') || c.includes('yield') || c.includes('farm')) return `Provide $${capital} of liquidity to ${n}'s deepest pool on ${chain}, then swap once a week so the wallet has volume too.`;
  if (c.includes('bridge')) return `Bridge $${capital} of USDC to ${chain} through ${n} and use the bridged funds inside its own app.`;
  if (c.includes('staking') || c.includes('restak')) return `Stake $${capital} of the chain's staking asset through ${n} and keep the liquid receipt it gives back.`;
  if (c.includes('perpetual') || c.includes('derivative') || c.includes('synthetic')) return `Deposit $${capital} of USDC as margin on ${n} and open one small hedge, then close it.`;
  if (c.includes('prediction')) return `Fund $${capital} into ${n} on ${chain} and place one market position, then resolve it.`;
  if (c.includes('stable') || c.includes('reserve')) return `Mint or deposit $${capital} of the stable asset through ${n} on ${chain} and hold it.`;
  if (c.includes('rwa')) return `Mint $${capital} of ${n}'s yield-bearing asset on ${chain} and hold it in the wallet you farm from.`;
  if (c.includes('insurance')) return `Buy $${capital} of cover from ${n} on ${chain} and keep the policy open.`;
  if (c.includes('chain')) return `Bridge $${capital} of USDC onto ${n} and use its own bridge, then do one swap on it.`;
  if (c.includes('payment') || c.includes('card')) return `Move $${capital} of USDC through ${n} on ${chain} as one real payment, then keep the account active.`;
  return `Deposit $${capital} of USDC into ${n} on ${chain} and keep the position open.`;
}

/**
 * A protocol's farm plan: six steps, each an action with a cost and a time, derived from the record
 * (category, chains, TVL, age). Every plan names the wallet hygiene, the qualifying action, the repeat,
 * the holding period, the claim caution and the log.
 */
export function farmSteps(p: SnapshotProtocol, age: number | null): FarmStep[] {
  const chain = chainOf(p);
  const capital = capitalFor(p);
  const hold = holdDaysFor(age);
  const gas = capital >= 150 ? 8 : capital >= 100 ? 6 : 4;
  return [
    {
      text: `Create a fresh wallet that holds only farming funds, write its seed phrase on paper, and never reuse an address that already claimed an airdrop.`,
      cost: 'under $3 of gas to fund it',
      time: '5 minutes',
    },
    {
      text: actionFor(p, capital, chain),
      cost: `$${capital} of capital and about $${gas} of gas`,
      time: '15 minutes to set up',
    },
    {
      text: `Repeat one qualifying action every week on ${chain}, such as a deposit, a borrow, a swap or a governance vote, so activity spans more than one snapshot.`,
      cost: 'about $2 of gas a week',
      time: '10 minutes a week',
    },
    {
      text: `Hold at least ${hold} days before withdrawing; a position that lives across several weekly snapshots is the one points programs count.`,
      cost: `the $${capital} stays in the position`,
      time: `${hold} days`,
    },
    {
      text: `Watch ${p.name}'s own channels for a points, season or claim page, and only ever claim from the link the protocol publishes itself.`,
      cost: 'no fee to check, and never pay to claim',
      time: '10 minutes a week',
    },
    {
      text: `Log the wallet, every transaction hash, the dates and the position size, so the farm can be repeated, sized up or unwound without guessing.`,
      cost: 'nothing beyond the log',
      time: '5 minutes',
    },
  ];
}

/** The protocols the board ranks, strongest claim first, with ranks 1..n. */
export function buildBoard(snapshot: Snapshot, model: ModelConstants = MODEL): BoardRow[] {
  const watchlist = new Set(snapshot.watchlist);
  const scored = snapshot.protocols
    .filter(isRankable)
    .map((p) => {
      const { implied, low, high, age, working } = impliedValue(p, snapshot.as_of, model);
      const score = farmScore(p, age, model);
      return { p, implied, low, high, age, working, score };
    });
  scored.sort((a, b) => b.implied - a.implied || b.score - a.score || bySlug(a.p.slug, b.p.slug));
  return scored.map((s, i) => ({
    rank: i + 1,
    slug: s.p.slug,
    name: s.p.name,
    category: s.p.category,
    chains: s.p.chains,
    tvl_usd: s.p.tvl_usd,
    change_7d: s.p.change_7d,
    mcap_usd: s.p.mcap_usd,
    listed_at: s.p.listed_at,
    gecko_id: s.p.gecko_id,
    symbol: s.p.symbol,
    token_status: 'pre-token',
    age_days: s.age,
    in_watchlist: watchlist.has(s.p.slug),
    implied_value_usd: s.implied,
    implied_low_usd: s.low,
    implied_high_usd: s.high,
    farm_score: s.score,
    tier: tierOf(s.score),
    model: s.working,
    farm_steps: farmSteps(s.p, s.age).map(stepText),
  }));
}

/** The live-token protocols, as the page's benchmark: the market's own values, not the model's. */
export function liveRows(snapshot: Snapshot): LiveRow[] {
  return snapshot.protocols
    .filter((p) => !isPreToken(p) && p.category !== 'CEX' && (p.mcap_usd ?? 0) > 0)
    .sort((a, b) => (b.mcap_usd ?? 0) - (a.mcap_usd ?? 0))
    .map((p) => ({
      slug: p.slug,
      name: p.name,
      category: p.category,
      chains: p.chains,
      tvl_usd: p.tvl_usd,
      mcap_usd: p.mcap_usd,
      change_7d: p.change_7d,
      age_days: ageDays(snapshot.as_of, p.listed_at),
    }));
}

/** One stat per sector in the board, with the sector's live tokens as the multiple's own check. */
export function sectorStats(board: BoardRow[], live: LiveRow[], model: ModelConstants): SectorStat[] {
  const byCategory = new Map<string, { rows: number; watchlist: number; tvl: number; implied: number[]; liveTokens: number; liveMcap: number }>();
  const get = (key: string) => {
    const found = byCategory.get(key) ?? { rows: 0, watchlist: 0, tvl: 0, implied: [], liveTokens: 0, liveMcap: 0 };
    byCategory.set(key, found);
    return found;
  };
  for (const row of board) {
    const s = get(row.category ?? 'uncategorised');
    s.rows += 1;
    s.watchlist += row.in_watchlist ? 1 : 0;
    s.tvl += row.tvl_usd;
    s.implied.push(row.implied_value_usd);
  }
  for (const row of live) {
    const s = get(row.category ?? 'uncategorised');
    s.liveTokens += 1;
    s.liveMcap += row.mcap_usd ?? 0;
  }
  return [...byCategory.entries()]
    .map(([category, s]) => {
      const sorted = [...s.implied].sort((a, b) => a - b);
      return {
        category,
        rows: s.rows,
        watchlist_rows: s.watchlist,
        tvl_usd: s.tvl,
        implied_median_usd: sorted.length === 0 ? 0 : sorted[Math.floor(sorted.length / 2)]!,
        multiple: category === 'uncategorised' ? model.default_sector_multiple : SECTOR_MULTIPLES[category] ?? model.default_sector_multiple,
        live_tokens: s.liveTokens,
        live_mcap_usd: s.liveMcap,
      };
    })
    .sort((a, b) => b.tvl_usd - a.tvl_usd);
}

/** Everything the page needs, from the snapshot. */
export function buildRadar(snapshot: Snapshot, model: ModelConstants = MODEL): { board: BoardRow[]; radar: RadarData } {
  const board = buildBoard(snapshot, model);
  const live = liveRows(snapshot);
  const watchlist = new Set(snapshot.watchlist);
  const radar: RadarData = {
    as_of: snapshot.as_of,
    source: snapshot.source,
    floor_usd: snapshot.floor_usd,
    model,
    model_version: MODEL_VERSION,
    model_name: MODEL_NAME,
    sector_multiples: SECTOR_MULTIPLES,
    watchlist_size: snapshot.watchlist.length,
    board_size: board.length,
    early_size: board.filter((r) => !watchlist.has(r.slug)).length,
    live_size: live.length,
    total_implied_usd: board.reduce((n, r) => n + r.implied_value_usd, 0),
    rows: board.map(({ mcap_usd, gecko_id, symbol, ...row }) => row),
    live: live.slice(0, 60),
    sectors: sectorStats(board, live, model),
  };
  return { board, radar };
}

/** The snapshot out of a file's text, refused unless it is the shape the model scores. */
export function parseSnapshot(text: string): Snapshot {
  let raw: unknown;
  try {
    raw = JSON.parse(text);
  } catch {
    throw new SnapshotError('snapshot.json is not JSON');
  }
  if (typeof raw !== 'object' || raw === null || Array.isArray(raw)) throw new SnapshotError('snapshot.json is not a JSON object');
  const o = raw as Record<string, unknown>;
  if (typeof o.as_of !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(o.as_of)) throw new SnapshotError('snapshot.json has no as_of date');
  if (typeof o.source !== 'string') throw new SnapshotError('snapshot.json has no source');
  if (typeof o.floor_usd !== 'number' || !Number.isSafeInteger(o.floor_usd) || o.floor_usd <= 0) throw new SnapshotError('snapshot.json has no floor_usd');
  if (!Array.isArray(o.protocols)) throw new SnapshotError('snapshot.json has no protocols array');
  if (!Array.isArray(o.watchlist) || o.watchlist.some((s) => typeof s !== 'string')) throw new SnapshotError('snapshot.json has no watchlist of slugs');
  const protocols = o.protocols.map((v, i) => {
    if (typeof v !== 'object' || v === null || Array.isArray(v)) throw new SnapshotError(`snapshot.json's protocol ${i} is not an object`);
    const p = v as Record<string, unknown>;
    if (typeof p.slug !== 'string' || typeof p.name !== 'string' || typeof p.tvl_usd !== 'number' || !Number.isFinite(p.tvl_usd)) {
      throw new SnapshotError(`snapshot.json's protocol ${i} lacks a slug, a name or a TVL`);
    }
    return {
      slug: p.slug,
      name: p.name,
      category: typeof p.category === 'string' ? p.category : null,
      chains: Array.isArray(p.chains) ? p.chains.filter((c): c is string => typeof c === 'string') : [],
      tvl_usd: p.tvl_usd,
      change_7d: typeof p.change_7d === 'number' && Number.isFinite(p.change_7d) ? p.change_7d : null,
      mcap_usd: typeof p.mcap_usd === 'number' && Number.isFinite(p.mcap_usd) ? p.mcap_usd : null,
      listed_at: typeof p.listed_at === 'string' ? p.listed_at : null,
      gecko_id: typeof p.gecko_id === 'string' ? p.gecko_id : null,
      symbol: typeof p.symbol === 'string' ? p.symbol : null,
    };
  });
  return { as_of: o.as_of, source: o.source, floor_usd: o.floor_usd, protocols, watchlist: o.watchlist as string[] };
}

/** Why a board is not one the gate takes, or null: coverage, ranks, order, values, steps, the floor. */
export function boardIssue(board: BoardRow[], snapshot: Snapshot): string | null {
  if (board.length < 100) return `the board has ${board.length} rows, under the 100 a board carries`;
  if (board.length > 4000) return `the board has ${board.length} rows, over the 4000 a board carries`;
  const slugs = new Set(board.map((r) => r.slug));
  const missing = snapshot.watchlist.filter((s) => !slugs.has(s));
  if (missing.length > 0) return `the board misses ${missing.length} watchlist slug${missing.length === 1 ? '' : 's'}: ${missing.slice(0, 5).join(', ')}`;
  for (let i = 0; i < board.length; i++) if (board[i]!.rank !== i + 1) return `row ${i + 1} carries rank ${board[i]!.rank}`;
  for (let i = 1; i < board.length; i++) {
    if (board[i]!.implied_value_usd > board[i - 1]!.implied_value_usd) return `row ${i + 1} outranks row ${i} on implied value`;
  }
  if (board.length >= 2 && board[0]!.implied_value_usd === board[board.length - 1]!.implied_value_usd) {
    return `all ${board.length} rows share the same implied value $${board[0]!.implied_value_usd}: a board that ranks nothing by value is not a ranking`;
  }
  for (const r of board) {
    if (!Number.isSafeInteger(r.implied_value_usd) || r.implied_value_usd <= 0) return `${r.slug} has implied value ${r.implied_value_usd}`;
    if (r.implied_value_usd > 100_000_000_000_000) return `${r.slug} has implied value ${r.implied_value_usd}, over the $100 trillion cap`;
    if (r.farm_steps.length < 3 || r.farm_steps.length > 12) return `${r.slug} has ${r.farm_steps.length} farm steps`;
    for (const s of r.farm_steps) if (s.length < 20 || s.length > 600) return `${r.slug} has a farm step of ${s.length} characters`;
  }
  return null;
}

/** A compact data.js: the page's whole dataset as one script, no fetch and no network. */
export function dataScript(radar: RadarData): string {
  return `window.RADAR=${JSON.stringify(radar)};\n`;
}
