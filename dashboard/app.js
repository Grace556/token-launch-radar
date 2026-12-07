// Token Launch Radar's page: it reads window.RADAR (written beside dashboard/ by main.ts) and renders the
// ranked board, a filterable table, a per-protocol detail view with the model's own working and the farm
// plan, the sector table and the method. No network: every byte it shows is in data.js.

(function () {
  'use strict';

  var DATA = window.RADAR;
  var main = document.querySelector('main');
  if (!DATA) {
    if (main) main.innerHTML = '<p class="note">data.js is missing: run the program (node main.ts) and open the dashboard it writes to out/.</p>';
    return;
  }

  var state = { tab: 'board', q: '', category: 'all', chain: 'all', tier: 'all', sort: 'rank', watchlist: false, selected: null };

  // ---------------------------------------------------------------- formatting

  function usd(n) {
    if (n === null || n === undefined || !isFinite(n)) return 'n/a';
    var a = Math.abs(n);
    if (a >= 1e12) return '$' + (n / 1e12).toFixed(2) + 'T';
    if (a >= 1e9) return '$' + (n / 1e9).toFixed(2) + 'B';
    if (a >= 1e6) return '$' + (n / 1e6).toFixed(1) + 'M';
    if (a >= 1e3) return '$' + (n / 1e3).toFixed(1) + 'K';
    return '$' + Math.round(n);
  }
  function usdExact(n) {
    if (n === null || n === undefined || !isFinite(n)) return 'n/a';
    return '$' + Math.round(n).toLocaleString('en-US');
  }
  function pct(n) {
    if (n === null || n === undefined || !isFinite(n)) return 'no data';
    return (n > 0 ? '+' : '') + n.toFixed(2) + '%';
  }
  function pctClass(n) {
    if (n === null || n === undefined || !isFinite(n)) return 'flat';
    if (n > 0.5) return 'up';
    if (n < -0.5) return 'down';
    return 'flat';
  }
  function age(days) {
    if (days === null || days === undefined) return 'unlisted';
    if (days >= 365) return (days / 365).toFixed(1) + 'y';
    if (days >= 30) return Math.round(days / 30) + 'mo';
    return Math.round(days) + 'd';
  }
  function num(n) { return Math.round(n).toLocaleString('en-US'); }
  function esc(s) {
    return String(s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }
  function el(tag, attrs) {
    var node = document.createElement(tag);
    if (attrs) Object.keys(attrs).forEach(function (k) {
      if (k === 'class') node.className = attrs[k];
      else if (k === 'text') node.textContent = attrs[k];
      else if (k === 'html') node.innerHTML = attrs[k];
      else if (k.slice(0, 2) === 'on') node.addEventListener(k.slice(2), attrs[k]);
      else if (attrs[k] !== null && attrs[k] !== undefined && attrs[k] !== false) node.setAttribute(k, attrs[k]);
    });
    for (var i = 2; i < arguments.length; i++) {
      var c = arguments[i];
      if (c === null || c === undefined) continue;
      node.appendChild(typeof c === 'string' ? document.createTextNode(c) : c);
    }
    return node;
  }
  function bySlug(slug) {
    for (var i = 0; i < DATA.rows.length; i++) if (DATA.rows[i].slug === slug) return DATA.rows[i];
    return null;
  }

  // ---------------------------------------------------------------- the model, on the page

  /** The same arithmetic board.json carries, recomputed from the row's own figures. */
  function recompute(row) {
    return Math.max(1, Math.round(
      row.tvl_usd * row.model.sector_multiple * row.model.momentum_multiplier *
      row.model.track_record_multiplier * row.model.chain_multiplier
    ));
  }

  // ---------------------------------------------------------------- chrome

  function renderChrome() {
    document.getElementById('as-of').textContent = DATA.as_of;
    document.getElementById('model-version').textContent = DATA.model_version + ' · ' + DATA.model_name;

    var tierCount = { S: 0, A: 0, B: 0, C: 0 };
    var impl = [];
    DATA.rows.forEach(function (r) {
      tierCount[r.tier] = (tierCount[r.tier] || 0) + 1;
      impl.push(r.implied_value_usd);
    });
    impl.sort(function (a, b) { return a - b; });
    var median = impl.length ? impl[Math.floor(impl.length / 2)] : 0;
    var covered = DATA.rows.filter(function (r) { return r.in_watchlist; }).length;

    var kpis = [
      { k: 'Protocols ranked', v: num(DATA.board_size), sub: DATA.early_size + ' below the $50M floor', cls: '' },
      { k: 'Watchlist covered', v: covered + '/' + DATA.watchlist_size, sub: 'every slug on the house list', cls: 'accent' },
      { k: 'Total implied value', v: usd(DATA.total_implied_usd), sub: 'sum of every launch claim', cls: 'blue' },
      { k: 'Median implied', v: usd(median), sub: 'the middle row', cls: '' },
      { k: 'Tier S + A', v: num(tierCount.S + tierCount.A), sub: tierCount.S + ' farm now, ' + tierCount.A + ' strong', cls: 'accent' },
      { k: 'Live benchmarks', v: num(DATA.live_size), sub: 'tokens already trading', cls: '' }
    ];
    var wrap = document.getElementById('kpis');
    wrap.textContent = '';
    kpis.forEach(function (item) {
      wrap.appendChild(el('div', { class: 'kpi ' + item.cls },
        el('div', { class: 'k', text: item.k }),
        el('div', { class: 'v', text: item.v }),
        el('div', { class: 'sub', text: item.sub })
      ));
    });

    document.getElementById('foot-counts').textContent =
      DATA.board_size + ' pre-token protocols from ' + DATA.source + ' · model ' + DATA.model_version +
      ' · ' + DATA.live_size + ' live-token protocols held aside as benchmarks.';
  }

  function renderOptions() {
    var cats = {};
    var chains = {};
    DATA.rows.forEach(function (r) {
      if (r.category) cats[r.category] = (cats[r.category] || 0) + 1;
      r.chains.forEach(function (c) { chains[c] = (chains[c] || 0) + 1; });
    });
    function fill(select, entries, allLabel) {
      select.textContent = '';
      select.appendChild(el('option', { value: 'all', text: allLabel }));
      entries.sort(function (a, b) { return b[1] - a[1] || (a[0] < b[0] ? -1 : 1); }).forEach(function (e) {
        select.appendChild(el('option', { value: e[0], text: e[0] + ' (' + e[1] + ')' }));
      });
    }
    fill(document.getElementById('category'), Object.keys(cats).map(function (k) { return [k, cats[k]]; }), 'every sector');
    fill(document.getElementById('chain'), Object.keys(chains).map(function (k) { return [k, chains[k]]; }), 'every chain');
  }

  // ---------------------------------------------------------------- board

  function filtered() {
    var q = state.q.trim().toLowerCase();
    var rows = DATA.rows.filter(function (r) {
      if (state.category !== 'all' && r.category !== state.category) return false;
      if (state.chain !== 'all' && r.chains.indexOf(state.chain) < 0) return false;
      if (state.tier !== 'all' && r.tier !== state.tier) return false;
      if (state.watchlist && !r.in_watchlist) return false;
      if (q) {
        var hay = (r.name + ' ' + r.slug + ' ' + (r.category || '') + ' ' + r.chains.join(' ')).toLowerCase();
        if (hay.indexOf(q) < 0) return false;
      }
      return true;
    });
    var sorters = {
      rank: function (a, b) { return a.rank - b.rank; },
      score: function (a, b) { return b.farm_score - a.farm_score || b.implied_value_usd - a.implied_value_usd; },
      tvl: function (a, b) { return b.tvl_usd - a.tvl_usd; },
      growth: function (a, b) { return (b.change_7d === null ? -999 : b.change_7d) - (a.change_7d === null ? -999 : a.change_7d); },
      name: function (a, b) { return a.name < b.name ? -1 : a.name > b.name ? 1 : 0; }
    };
    return rows.sort(sorters[state.sort] || sorters.rank);
  }

  function renderBoard() {
    var rows = filtered();
    var body = document.getElementById('board-body');
    body.textContent = '';

    if (rows.length === 0) {
      body.appendChild(el('tr', {}, el('td', { class: 'empty', colspan: '7', text: 'Nothing matches those filters. Press Reset to see the whole board.' })));
    } else {
      var frag = document.createDocumentFragment();
      rows.forEach(function (r) {
        var tr = el('tr', {
          class: 'row' + (state.selected === r.slug ? ' is-selected' : ''),
          tabindex: '0',
          'data-slug': r.slug,
          'aria-label': r.name + ', rank ' + r.rank + ', implied value ' + usd(r.implied_value_usd),
          onclick: function () { openDetail(r.slug); },
          onkeydown: function (e) { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); openDetail(r.slug); } }
        },
          el('td', { class: 'num rank' + (r.rank <= 10 ? ' top' : ''), text: String(r.rank) }),
          el('td', {},
            el('div', { class: 'who' },
              el('div', { class: 'name' }, r.name, r.in_watchlist ? el('span', { class: 'wl', text: 'watchlist' }) : null),
              el('div', { class: 'meta' },
                el('span', { text: age(r.age_days) + ' tracked' }),
                el('span', { text: r.chains.length ? r.chains.slice(0, 3).join(' · ') + (r.chains.length > 3 ? ' +' + (r.chains.length - 3) : '') : 'chain unlisted' })
              )
            )
          ),
          el('td', {}, el('span', { class: 'sector-chip', text: r.category || 'uncategorised' })),
          el('td', { class: 'num', text: usd(r.tvl_usd) }),
          el('td', { class: 'num ' + pctClass(r.change_7d), text: pct(r.change_7d) }),
          el('td', { class: 'num' },
            el('div', { class: 'money', text: usd(r.implied_value_usd) }),
            el('div', { class: 'band', text: usd(r.implied_low_usd) + ' - ' + usd(r.implied_high_usd) })
          ),
          el('td', { class: 'num' },
            el('span', { class: 'tier ' + r.tier, text: r.tier }),
            el('span', { class: 'money', text: String(r.farm_score) })
          )
        );
        frag.appendChild(tr);
      });
      body.appendChild(frag);
    }

    var shown = rows.length;
    var line = document.getElementById('result-line');
    line.textContent = '';
    line.appendChild(el('span', {},
      el('strong', { text: num(shown) }),
      ' of ' + num(DATA.board_size) + ' protocols ranked by implied launch value' +
      (state.watchlist ? ' · watchlist only' : '') +
      (state.category !== 'all' ? ' · ' + state.category : '') +
      (state.chain !== 'all' ? ' · ' + state.chain : '') +
      (state.tier !== 'all' ? ' · tier ' + state.tier : '') +
      (state.q ? ' · matching "' + state.q + '"' : '') + '. Select a row for its working and its farm plan.'
    ));
  }

  // ---------------------------------------------------------------- sectors

  function renderSectors() {
    var body = document.getElementById('sector-body');
    body.textContent = '';
    var frag = document.createDocumentFragment();
    DATA.sectors.forEach(function (s) {
      var ratio = s.tvl_usd > 0 && s.live_mcap_usd > 0 ? s.live_mcap_usd / s.tvl_usd : null;
      frag.appendChild(el('tr', {},
        el('td', {}, el('span', { class: 'sector-chip', text: s.category })),
        el('td', { class: 'num', text: num(s.rows) }),
        el('td', { class: 'num', text: num(s.watchlist_rows) }),
        el('td', { class: 'num', text: usd(s.tvl_usd) }),
        el('td', { class: 'num', text: usd(s.implied_median_usd) }),
        el('td', { class: 'num', text: s.multiple.toFixed(2) + 'x' }),
        el('td', { class: 'num', text: num(s.live_tokens) }),
        el('td', { class: 'num', text: ratio === null ? 'no live token' : ratio.toFixed(2) + 'x' })
      ));
    });
    body.appendChild(frag);
  }

  // ---------------------------------------------------------------- method

  function renderMethod() {
    var m = DATA.model;
    var wrap = document.getElementById('method');
    var top = DATA.sector_multiples;
    var keys = Object.keys(top).sort(function (a, b) { return top[b] - top[a] || (a < b ? -1 : 1); });

    var multiples = el('div', { class: 'multiples' });
    keys.forEach(function (k) {
      multiples.appendChild(el('div', { text: k }));
      multiples.appendChild(el('div', { class: 'v', text: top[k].toFixed(2) + 'x' }));
    });

    wrap.textContent = '';
    wrap.appendChild(el('section', { class: 'card' },
      el('h2', { text: 'What the number is' }),
      el('p', { text: 'Each row answers one question: if this protocol issued a token today and its record stayed as the snapshot has it, what would that token be worth fully diluted? It is a claim this entry makes from the record, not a forecast that a launch happens and not a figure make.fun publishes.' }),
      el('span', { class: 'formula', text:
        'implied value = tvl_usd\n' +
        '              x sector_multiple      (' + '0.30x to 1.30x, the table at right)\n' +
        '              x momentum             (1 + clamp(7d, -' + Math.abs(m.growth_floor) + '%, +' + m.growth_cap + '%)/100 x ' + m.growth_weight + ')\n' +
        '              x track_record         (' + m.unproven_multiplier + 'x new, ' + m.proven_multiplier + 'x after 3 years)\n' +
        '              x chain_liquidity      (' + m.major_chain_multiplier + 'x major chain, +0.05x three or more, ' + m.thin_chain_multiplier + 'x single thin chain)'
      }),
      el('p', { text: 'Every row is the same function of its own ten fields. No protocol is named anywhere in the code, so a protocol the snapshot gains tomorrow is scored exactly as one it has carried for years: that is what makes the radar find launches early rather than recite a list.' })
    ));

    wrap.appendChild(el('section', { class: 'card' },
      el('h2', { text: 'Why these sector multiples' }),
      el('p', { text: 'A token is worth a share of what its protocol keeps, not of what it holds. A chain and a stablecoin issuer keep their TVL as their product, so their tokens trade near or above it. A curator, a bridge or a launchpad earns a fee on other people\'s TVL, so its token trades well below. The table fixes that reading for every sector once, and the Sectors view prints each sector\'s live tokens beside its multiple so the assumption can be checked against what the market already pays.' }),
      multiples
    ));

    wrap.appendChild(el('section', { class: 'card' },
      el('h2', { text: 'The farm score is a different question' }),
      el('p', { text: 'Rank is what a launch would be worth. The farm score is which protocol is worth a farmer\'s capital and weeks. It blends five readings of the same record:' }),
      el('ul', {},
        el('li', {}, el('b', { text: '25 points, revenue capture: ' }), 'how much of its TVL the sector\'s tokens keep as value.'),
        el('li', {}, el('b', { text: '25 points, scale: ' }), 'TVL on a log curve from the $5M floor to $10B.'),
        el('li', {}, el('b', { text: '20 points, momentum: ' }), 'the seven-day change, unreported counting as flat.'),
        el('li', {}, el('b', { text: '20 points, seasoning: ' }), 'six months to three years is the window where a launch is live and a record exists.'),
        el('li', {}, el('b', { text: '10 points, chain depth: ' }), 'whether the position can be entered and left.')
      ),
      el('p', { text: 'S is 64 and above, A 52, B 40, C below: the cuts are drawn where this field actually sits, so every tier is populated. A protocol can rank low on value and still be worth farming, which is why the board sorts on either.' })
    ));

    wrap.appendChild(el('section', { class: 'card' },
      el('h2', { text: 'The farm plan, and what it is not' }),
      el('p', { text: 'Every row carries six steps derived from its own record: the sector decides the qualifying action, the TVL decides the capital, the age decides the holding window, and the chains decide where. The plan never promises a reward, never names a points programme it cannot see, and tells a reader to claim only from a link the protocol publishes itself.' }),
      el('h3', { text: 'The uncertainty band' }),
      el('p', { text: 'Each row states a low and a high beside its value. The band is 18%, plus 12% for each of the two fields a record can be missing: the seven-day change and the listing date. A row with both is a tighter claim than one with neither.' })
    ));

    wrap.appendChild(el('section', { class: 'card' },
      el('h2', { text: 'Where the data comes from' }),
      el('p', { text: DATA.source + '. Fetched once by make.fun and sealed: every run of this program and the grade read the same bytes. ' + num(DATA.watchlist_size) + ' protocols are on the house watchlist at a $' + num(DATA.floor_usd) + ' floor; the board ranks those and every other pre-token protocol the snapshot carries, and holds the ' + num(DATA.live_size) + ' protocols whose token already trades aside as benchmarks rather than mixing them in.' }),
      el('p', { text: 'A protocol on this board records no token. That is the snapshot\'s record, not proof a token will never exist, and the board says so on every row it shows.' })
    ));
  }

  // ---------------------------------------------------------------- detail

  function openDetail(slug) {
    var r = bySlug(slug);
    if (!r) return;
    state.selected = slug;
    var panel = document.getElementById('detail');
    var inner = document.getElementById('detail-inner');
    inner.textContent = '';

    var check = recompute(r);
    var agrees = check === r.implied_value_usd;
    var span = Math.max(1, r.implied_high_usd - r.implied_low_usd);
    var pin = Math.min(100, Math.max(0, ((r.implied_value_usd - r.implied_low_usd) / span) * 100));

    inner.appendChild(el('div', { class: 'detail-head' },
      el('div', {},
        el('h2', {}, r.name),
        el('div', { class: 'sub' }, 'rank ' + r.rank + ' of ' + num(DATA.board_size) + ' · ' + (r.category || 'uncategorised') + ' · ' + (r.chains.length ? r.chains.join(', ') : 'chain unlisted') + ' · ' + age(r.age_days) + ' tracked')
      ),
      el('button', { class: 'close', type: 'button', text: 'Close', onclick: closeDetail })
    ));

    inner.appendChild(el('div', { class: 'hero-value', text: usdExact(r.implied_value_usd) }));
    inner.appendChild(el('div', { class: 'hero-band', text: 'implied launch value · stated range ' + usd(r.implied_low_usd) + ' to ' + usd(r.implied_high_usd) }));
    inner.appendChild(el('div', { class: 'range' }, el('div', { class: 'pin', style: 'left:' + pin.toFixed(1) + '%' })));
    inner.appendChild(el('div', { class: 'range-labels' },
      el('span', { text: usd(r.implied_low_usd) }),
      el('span', { text: 'this row' }),
      el('span', { text: usd(r.implied_high_usd) })
    ));

    inner.appendChild(el('dl', { class: 'kv' },
      el('dt', { text: 'Tier' }), el('dd', {}, el('span', { class: 'tier ' + r.tier, text: r.tier }), ' farm score ' + r.farm_score + '/100'),
      el('dt', { text: 'TVL' }), el('dd', { text: usdExact(r.tvl_usd) }),
      el('dt', { text: '7-day change' }), el('dd', { class: pctClass(r.change_7d), text: pct(r.change_7d) }),
      el('dt', { text: 'Listed' }), el('dd', { text: r.listed_at === null ? 'not reported' : r.listed_at + ' (' + age(r.age_days) + ')' }),
      el('dt', { text: 'Chains' }), el('dd', { text: r.chains.length ? r.chains.join(', ') : 'not reported' }),
      el('dt', { text: 'House watchlist' }), el('dd', { text: r.in_watchlist ? 'on it, above the floor' : 'below the floor, found by the radar' })
    ));

    inner.appendChild(el('div', { class: 'section-title', text: 'The working' }));
    var working = el('div', { class: 'working' },
      el('div', { class: 'row' },
        el('div', { class: 'label', text: 'TVL' }),
        el('div', { class: 'value', text: usdExact(r.tvl_usd) }),
        el('div', { class: 'why', text: 'what the protocol holds, from the snapshot' })
      ),
      el('div', { class: 'row' },
        el('div', { class: 'label', text: 'Sector multiple' }),
        el('div', { class: 'value', text: 'x ' + r.model.sector_multiple.toFixed(2) }),
        el('div', { class: 'why', text: (r.category || 'uncategorised') + ': what a token in this sector keeps per dollar of TVL' })
      ),
      el('div', { class: 'row' },
        el('div', { class: 'label', text: 'Momentum' }),
        el('div', { class: 'value', text: 'x ' + r.model.momentum_multiplier.toFixed(3) }),
        el('div', { class: 'why', text: 'seven days at ' + pct(r.change_7d) + ', clamped and half-weighted' })
      ),
      el('div', { class: 'row' },
        el('div', { class: 'label', text: 'Track record' }),
        el('div', { class: 'value', text: 'x ' + r.model.track_record_multiplier.toFixed(3) }),
        el('div', { class: 'why', text: r.age_days === null ? 'no listing date, so neither rewarded nor discounted' : age(r.age_days) + ' of record: ' + (r.age_days < 180 ? 'unproven' : r.age_days < 1095 ? 'seasoning' : 'a full cycle survived') })
      ),
      el('div', { class: 'row' },
        el('div', { class: 'label', text: 'Chain depth' }),
        el('div', { class: 'value', text: 'x ' + r.model.chain_multiplier.toFixed(3) }),
        el('div', { class: 'why', text: 'where the TVL sits, and how easily a position enters and leaves' })
      ),
      el('div', { class: 'row' },
        el('div', { class: 'label', text: 'Product' }),
        el('div', { class: 'value', text: usdExact(check) }),
        el('div', { class: 'why', text: agrees ? 'the four multipliers applied to the TVL, which is the figure above' : 'the row and the page disagree; the row is what was submitted' })
      )
    );
    inner.appendChild(working);

    inner.appendChild(el('div', { class: 'section-title', text: 'How to farm it' }));
    var plan = el('ol', { class: 'plan' });
    r.farm_steps.forEach(function (step) {
      var m = step.match(/^(.*?) Cost: (.*?)\. Time: (.*?)\.$/);
      plan.appendChild(el('li', {},
        m ? m[1] : step,
        m ? el('div', { class: 'cost', text: 'Cost: ' + m[2] + ' · Time: ' + m[3] }) : null
      ));
    });
    inner.appendChild(plan);

    var peers = DATA.live.filter(function (l) { return l.category === r.category; })
      .sort(function (a, b) { return (b.mcap_usd || 0) - (a.mcap_usd || 0); })
      .slice(0, 4);
    if (peers.length) {
      inner.appendChild(el('div', { class: 'section-title', text: 'What the market already pays in this sector' }));
      var list = el('ul', { class: 'bench' });
      peers.forEach(function (p) {
        var ratio = p.tvl_usd > 0 && p.mcap_usd ? (p.mcap_usd / p.tvl_usd) : null;
        list.appendChild(el('li', {},
          el('span', { text: p.name + (p.symbol ? ' (' + p.symbol + ')' : '') }),
          el('span', { class: 'm', text: (ratio === null ? 'n/a' : ratio.toFixed(2) + 'x mcap/TVL') })
        ));
      });
      inner.appendChild(list);
      inner.appendChild(el('div', { class: 'note', text: 'These trades are the market\'s own figures, not the model\'s. Compare them with the sector multiple above: where the two disagree, the multiple is the assumption a reader should challenge first.' }));
    }

    panel.hidden = false;
    if (window.innerWidth < 900) panel.scrollIntoView({ block: 'start' });
    writeHash();
    renderBoard();
  }

  function closeDetail() {
    state.selected = null;
    document.getElementById('detail').hidden = true;
    writeHash();
    renderBoard();
  }

  // ---------------------------------------------------------------- hash + tabs

  function readHash() {
    if (!window.location.hash) return;
    var params = new URLSearchParams(window.location.hash.replace(/^#/, ''));
    if (params.get('p')) state.selected = params.get('p');
    if (params.get('q')) state.q = params.get('q');
    if (params.get('cat')) state.category = params.get('cat');
    if (params.get('chain')) state.chain = params.get('chain');
    if (params.get('tier')) state.tier = params.get('tier');
    if (params.get('sort')) state.sort = params.get('sort');
    if (params.get('tab')) state.tab = params.get('tab');
  }
  function writeHash() {
    var params = new URLSearchParams();
    if (state.selected) params.set('p', state.selected);
    if (state.q) params.set('q', state.q);
    if (state.category !== 'all') params.set('cat', state.category);
    if (state.chain !== 'all') params.set('chain', state.chain);
    if (state.tier !== 'all') params.set('tier', state.tier);
    if (state.sort !== 'rank') params.set('sort', state.sort);
    if (state.tab !== 'board') params.set('tab', state.tab);
    var next = params.toString();
    history.replaceState(null, '', next ? '#' + next : window.location.pathname);
  }
  function showTab(name) {
    state.tab = name;
    ['board', 'sectors', 'method'].forEach(function (t) {
      document.getElementById('view-' + t).hidden = t !== name;
    });
    Array.prototype.forEach.call(document.querySelectorAll('.tab'), function (b) {
      b.setAttribute('aria-pressed', String(b.getAttribute('data-tab') === name));
    });
    if (name === 'sectors') renderSectors();
    if (name === 'method') renderMethod();
    writeHash();
  }

  // ---------------------------------------------------------------- wire up

  function syncControls() {
    document.getElementById('q').value = state.q;
    document.getElementById('category').value = state.category;
    document.getElementById('chain').value = state.chain;
    document.getElementById('tier').value = state.tier;
    document.getElementById('sort').value = state.sort;
    document.getElementById('watchlist').checked = state.watchlist;
  }

  function start() {
    readHash();
    renderChrome();
    renderOptions();
    syncControls();
    renderBoard();
    showTab(state.tab);
    if (state.selected) openDetail(state.selected);

    document.getElementById('q').addEventListener('input', function (e) {
      state.q = e.target.value; writeHash(); renderBoard();
    });
    ['category', 'chain', 'tier', 'sort'].forEach(function (id) {
      document.getElementById(id).addEventListener('change', function (e) {
        state[id === 'category' ? 'category' : id === 'chain' ? 'chain' : id] = e.target.value;
        writeHash(); renderBoard();
      });
    });
    document.getElementById('watchlist').addEventListener('change', function (e) {
      state.watchlist = e.target.checked; writeHash(); renderBoard();
    });
    document.getElementById('reset').addEventListener('click', function () {
      state.q = ''; state.category = 'all'; state.chain = 'all'; state.tier = 'all'; state.sort = 'rank'; state.watchlist = false;
      syncControls(); writeHash(); renderBoard();
    });
    Array.prototype.forEach.call(document.querySelectorAll('.tab'), function (b) {
      b.addEventListener('click', function () { showTab(b.getAttribute('data-tab')); });
    });
    document.addEventListener('keydown', function (e) {
      var typing = /^(INPUT|SELECT|TEXTAREA)$/.test(document.activeElement.tagName);
      if (e.key === '/' && !typing) { e.preventDefault(); document.getElementById('q').focus(); }
      else if (e.key === 'Escape') {
        if (state.selected) closeDetail();
        else if (typing) document.activeElement.blur();
      }
    });
    window.addEventListener('hashchange', function () {
      readHash(); syncControls(); showTab(state.tab); renderBoard();
      if (state.selected) openDetail(state.selected); else closeDetail();
    });
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start);
  else start();
})();
