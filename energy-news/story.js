// Interactive charts for energy-news/index.html. Data: data/figs.json (built by export_website_data.py).
(function () {
  var NAVY = '#0c2340', TEAL = '#0f766e', RED = '#c0392b', BLUE = '#2a6fb0', ORANGE = '#e08a1e', GREY = '#7d8793';
  var FONT = { family: '"IBM Plex Sans", Arial, sans-serif', size: 13, color: '#1f2933' };
  var CFG = { displayModeBar: false, responsive: true };
  var F;

  function layout(extra) {
    var l = { font: FONT, margin: { l: 52, r: 16, t: 16, b: 44 }, paper_bgcolor: '#fff', plot_bgcolor: '#fff',
      hovermode: 'x unified', showlegend: true, legend: { orientation: 'h', y: 1.12, x: 0 },
      xaxis: { gridcolor: '#eef0f3', zeroline: false }, yaxis: { gridcolor: '#eef0f3', zerolinecolor: '#c7ccd3' } };
    for (var k in extra) l[k] = (typeof extra[k] === 'object' && !Array.isArray(extra[k]) && l[k]) ? Object.assign({}, l[k], extra[k]) : extra[k];
    return l;
  }
  function rgba(hex, a) {
    var n = parseInt(hex.slice(1), 16); return 'rgba(' + (n >> 16) + ',' + ((n >> 8) & 255) + ',' + (n & 255) + ',' + a + ')';
  }
  // band (lo/hi) + median line; returns traces
  function band(x, lo, hi, med, color, name, dash, alpha) {
    return [
      { x: x, y: hi, type: 'scatter', mode: 'lines', line: { width: 0 }, hoverinfo: 'skip', showlegend: false },
      { x: x, y: lo, type: 'scatter', mode: 'lines', line: { width: 0 }, fill: 'tonexty', fillcolor: rgba(color, alpha || 0.18),
        hoverinfo: 'skip', showlegend: false },
      { x: x, y: med, type: 'scatter', mode: 'lines', name: name, line: { color: color, width: 2.6, dash: dash || 'solid' },
        hovertemplate: '%{y:.2f}' }
    ];
  }
  function argmaxAbs(a) { var b = 0; for (var i = 1; i < a.length; i++) if (Math.abs(a[i]) > Math.abs(a[b])) b = i; return b; }
  function peakLine(h, color) { return { type: 'line', x0: h, x1: h, yref: 'paper', y0: 0, y1: 1, line: { color: color, width: 1.2, dash: 'dash' } }; }
  // horizon axis as in the paper: ticks every 6 months for 24-month responses, every 3 for 12 (or quarters)
  function xax(n, unit) { return { title: { text: unit || 'Months' }, dtick: n > 14 ? 6 : 3, range: [0, n - 1] }; }
  function hz(n) { var a = []; for (var i = 0; i < n; i++) a.push(i); return a; }
  function segs(container, attr, fn) {
    var bs = container.querySelectorAll('.seg');
    bs.forEach(function (b) {
      b.addEventListener('click', function () {
        bs.forEach(function (o) { o.classList.toggle('on', o === b); });
        fn(b.getAttribute(attr));
      });
    });
  }
  function makeBtns(id, names, attr, fn, labels) {
    var c = document.getElementById(id);
    names.forEach(function (n, i) {
      var b = document.createElement('button'); b.className = 'seg' + (i === 0 ? ' on' : ''); b.setAttribute(attr, n);
      b.textContent = labels ? labels[n] || n : n; c.appendChild(b);
    });
    segs(c, attr, fn);
  }
  function ma12(a) { return a.map(function (_, i) { if (i < 11) return null; var s = 0; for (var j = i - 11; j <= i; j++) s += a[j]; return s / 12; }); }

  // ------------------------------------------------------------ 1 signal timeline
  // events of Figure 2: month, label, label height, label anchor
  var EVENTS = [
    ['1979-01', 'Iranian Revolution', 2.2, 'left'], ['1990-09', 'Gulf War (Iraq–Kuwait)', 1.85, 'center'],
    ['2008-05', 'Oil hits $147/bbl', 1.85, 'center'], ['2022-02', 'Russia invades Ukraine', 2.2, 'right'],
    ['2026-03', 'US–Iran war', 1.85, 'right'], ['1986-01', 'Saudi output surge (1986)', -1.75, 'center'],
    ['1998-02', 'Asian financial crisis', -1.4, 'center'], ['2015-01', 'OPEC price war (2014)', -1.4, 'right'],
    ['2020-03', 'COVID-19 crash', -1.4, 'left']];
  var sigView = 'agg', sigTopic = 3;
  function drawSignal() {
    var M = F.monthly, x = M.date.map(function (d) { return d + '-01'; }), sm = document.getElementById('smooth').checked;
    var f = function (a) { return sm ? ma12(a) : a; }, tr = [];
    if (sigView === 'agg') {
      tr.push({ x: x, y: f(M.signal), type: 'scatter', mode: 'lines', name: 'Energy inflation signal', line: { color: NAVY, width: 1.6 }, hovertemplate: '%{y:.2f}' });
    } else if (sigView === 'pnp') {
      tr.push({ x: x, y: f(M.persistent), type: 'scatter', mode: 'lines', name: 'Persistent', line: { color: RED, width: 1.5 }, hovertemplate: '%{y:.2f}' });
      tr.push({ x: x, y: f(M.nonpersistent), type: 'scatter', mode: 'lines', name: 'Non-persistent', line: { color: BLUE, width: 1.5 }, hovertemplate: '%{y:.2f}' });
    } else {
      tr.push({ x: x, y: f(M.signal), type: 'scatter', mode: 'lines', name: 'All coverage', line: { color: '#c3c8cf', width: 1.2 }, hovertemplate: '%{y:.2f}' });
      tr.push({ x: x, y: f(M.topics[sigTopic]), type: 'scatter', mode: 'lines', name: F.topics[sigTopic], line: { color: TEAL, width: 1.8 }, hovertemplate: '%{y:.2f}' });
    }
    var shapes = [], ann = [], wide = document.getElementById('chSignal').clientWidth > 600, main = tr[0].y;
    if (sigView === 'agg') {
      var ex = [], ey = [], et = [];
      EVENTS.forEach(function (e) {
        var y = main[M.date.indexOf(e[0])], d = e[0] + '-01';
        if (y === null) return;
        ex.push(d); ey.push(y); et.push(e[1]);
        if (!wide) return;                              // phones: dots only, label on tap
        shapes.push({ type: 'line', x0: d, x1: d, y0: y, y1: e[2], line: { color: '#a9b0b9', width: 1 }, layer: 'below' });
        ann.push({ x: d, y: e[2], text: e[1], showarrow: false, xanchor: e[3], yanchor: 'middle', bgcolor: '#fff', font: { size: 11.5, color: '#444' } });
      });
      tr.push({ x: ex, y: ey, text: et, type: 'scatter', mode: 'markers', name: 'Event', showlegend: false,
        marker: { color: RED, size: 7, line: { color: '#fff', width: 1 } }, hovertemplate: '%{text}<extra></extra>' });
    }
    Plotly.react('chSignal', tr, layout({ shapes: shapes, annotations: ann, hovermode: 'x unified',
      yaxis: { title: { text: 'Signal (−2 to +2)' }, range: [-2, 2.4], dtick: 1 }, xaxis: { type: 'date', rangeslider: { visible: true, thickness: 0.07 } },
      margin: { l: 52, r: 16, t: 16, b: 30 } }), CFG);
  }
  function monthCard(i) {
    var M = F.monthly, d = M.date[i], p = d.split('-'), name = new Date(+p[0], +p[1] - 1, 1).toLocaleString('en-US', { month: 'long', year: 'numeric' });
    var t = M.topics.map(function (s, k) { return [k, s[i]]; }).sort(function (a, b) { return Math.abs(b[1]) - Math.abs(a[1]); });
    var mx = Math.max.apply(null, t.map(function (r) { return Math.abs(r[1]); })) || 1, html = '';
    html += '<h4>' + name + '</h4><div class="row"><span>Signal <strong>' + M.signal[i].toFixed(2) + '</strong></span>' +
      '<span>Persistent ' + M.persistent[i].toFixed(2) + '</span><span>Non-persistent ' + M.nonpersistent[i].toFixed(2) + '</span></div><div class="bars">';
    t.forEach(function (r) {
      var w = Math.round(100 * Math.abs(r[1]) / mx), c = r[1] >= 0 ? RED : BLUE;
      html += '<span>' + F.topics[r[0]] + '</span><span><span class="bar" style="display:block;width:' + w + '%;background:' + c + '"></span></span><span>' + r[1].toFixed(2) + '</span>';
    });
    document.getElementById('monthCard').innerHTML = html + '</div><p class="hint" style="margin-top:8px;font-size:13px">Topic signals: red = inflationary, blue = disinflationary coverage.</p>';
  }
  function initSignal() {
    var sel = document.getElementById('topicSel');
    F.topics.forEach(function (t, k) { var o = document.createElement('option'); o.value = k; o.textContent = t; if (k === sigTopic) o.selected = true; sel.appendChild(o); });
    sel.addEventListener('change', function () { sigTopic = +sel.value; drawSignal(); });
    segs(document.querySelector('#s1 .controls'), 'data-view', function (v) { sigView = v; sel.hidden = v !== 'topic'; drawSignal(); });
    document.getElementById('smooth').addEventListener('change', drawSignal);
    drawSignal();
    document.getElementById('monthCard').innerHTML = '<p class="hint">Click a month in the chart to see its signal and which topics drove it.</p>';
    document.getElementById('chSignal').on('plotly_click', function (ev) {
      var d = ev.points[0].x.slice(0, 7), i = F.monthly.date.indexOf(d); if (i >= 0) monthCard(i);
    });
  }

  // ------------------------------------------------------------ 2 baseline
  function drawBase(v) {
    var B = F.baseline, V = B.vars[v], h = B.h, k = argmaxAbs(V.med);
    var tr = band(h, V.p5, V.p95, V.med, NAVY, V.name, null, 0.10).slice(0, 2)
      .concat(band(h, V.p16, V.p84, V.med, NAVY, V.name, null, 0.22));
    Plotly.react('chBase', tr, layout({ showlegend: false, shapes: [peakLine(k, NAVY)],
      annotations: [{ x: k, y: V.med[k], text: (V.med[k] < 0 ? 'Trough ' : 'Peak ') + V.med[k].toFixed(2) + (V.unit === '%' ? '%' : ' pp') + ' at ' + k + (k === 1 ? ' month' : ' months'),
        showarrow: true, arrowhead: 0, ax: 40, ay: -30, font: { size: 13 } }],
      xaxis: xax(h.length), yaxis: { title: { text: V.unit === '%' ? 'Percent' : 'Percentage points' } } }), CFG);
  }

  // ------------------------------------------------------------ 3 oil
  var OILLAB = { 'Core Inflation': 'Core inflation', 'Energy Inflation': 'Energy inflation', 'Oil Price': 'Oil price',
    'Inflation Expectations': 'Household expectations', 'Energy Inflation Signal': 'Energy news signal', 'Consumer Sentiment': 'Consumer sentiment' };
  var OILORD = ['Core Inflation', 'Energy Inflation', 'Oil Price', 'Inflation Expectations', 'Consumer Sentiment'];
  function drawOil(p) {
    var D = F.oil[p], h = hz(D.signal.med.length), ks = argmaxAbs(D.signal.med), ko = argmaxAbs(D.oil.med);
    var tr = band(h, D.oil.lo, D.oil.hi, D.oil.med, GREY, 'Oil price innovation', 'dash').concat(band(h, D.signal.lo, D.signal.hi, D.signal.med, RED, 'Energy inflation signal innovation'));
    Plotly.react('chOil', tr, layout({ shapes: [peakLine(ks, RED), peakLine(ko, GREY)], xaxis: xax(h.length) }), CFG);
  }

  // ------------------------------------------------------------ 4 households and firms
  function drawHF() {
    var H = F.hhfirm, a = H['Households: 1-Year Expectations'].signal, b = H['Firms: 1-Year Unit-Cost Expectations'].signal, h = hz(a.med.length);
    var tr = band(h, b.lo, b.hi, b.med, ORANGE, 'Firms: unit-cost expectations', 'dash').concat(band(h, a.lo, a.hi, a.med, BLUE, 'Households: inflation expectations'));
    Plotly.react('chHF', tr, layout({ xaxis: xax(h.length), yaxis: { title: { text: 'Standard deviations' } } }), CFG);
  }

  // ------------------------------------------------------------ 5 historical decomposition
  function drawHD(w) {
    var D = F.hd, r = w.split(','), x = [], a = [], m = [], lo = [], hi = [];
    D.date.forEach(function (d, i) { if (d >= r[0] && d <= r[1]) { x.push(d + '-01'); a.push(D.actual[i]); m.push(D.med[i]); lo.push(D.p16[i]); hi.push(D.p84[i]); } });
    var tr = band(x, lo, hi, m, BLUE, 'Contribution of signal innovations');
    tr.push({ x: x, y: a, type: 'scatter', mode: 'lines', name: 'Inflation expectations (demeaned)', line: { color: '#111', width: 1.8 }, hovertemplate: '%{y:.2f}' });
    // headlines of Figure 7
    var NOTES = [['1996-12', -1, 'Oil Prices Tumble as Iraqi Output Resumes', 'Financial Times'],
      ['2001-04', 1, 'Fears of Tighter Supply Boost Natural-Gas Prices', 'The Wall Street Journal'],
      ['2007-05', 1, 'Low Stocks of Gasoline Drive Prices to Record', 'The Wall Street Journal'],
      ['2013-04', -1, 'Crude Oil Settles Lower on Weak Demand', 'The Wall Street Journal'],
      ['2014-10', -1, 'OPEC Split as Oil Prices Fall Sharply', 'The New York Times'],
      ['2021-09', 1, 'High Natural Gas Prices Strain Europe', 'The New York Times'],
      ['2023-09', 1, 'The Fed\'s Next Challenge: $100 Oil', 'The Wall Street Journal']];
    tr.push({ x: NOTES.map(function (n) { return n[0] + '-01'; }), y: NOTES.map(function (n) { return D.med[D.date.indexOf(n[0])]; }),
      text: NOTES.map(function (n) { return '“' + n[2] + '”<br><i>' + n[3] + '</i>'; }), type: 'scatter', mode: 'markers', name: 'Headline', showlegend: false,
      marker: { size: 11, symbol: NOTES.map(function (n) { return n[1] > 0 ? 'triangle-up' : 'triangle-down'; }),
        color: NOTES.map(function (n) { return n[1] > 0 ? RED : '#2e8b57'; }), line: { color: '#fff', width: 1 } }, hovertemplate: '%{text}<extra></extra>' });
    Plotly.react('chHD', tr, layout({ xaxis: { type: 'date' }, yaxis: { title: { text: 'Percentage points' } } }), CFG);
  }

  // ------------------------------------------------------------ 6 persistence
  var PNPLAB = { 'Households: 1-Year Expectations': 'Household expectations (1 year)', 'Households: 5-10-Year Expectations': 'Household expectations (5–10 years)',
    'Households: Consumer Sentiment': 'Consumer sentiment', 'Energy Inflation': 'Energy inflation', 'Core Inflation': 'Core inflation', 'Oil Price': 'Oil price',
    'Firms: 1-Year Unit-Cost Exp.': 'Firms: unit costs (1 year)', 'Firms: 5-10-Year Unit-Cost Exp.': 'Firms: unit costs (5–10 years)' };
  var PNPNOTE = {
    main: 'Joint BVAR with the persistent component ordered first, 24 lags, November 1988–December 2025 (household 5–10-year expectations: 1990–2025). Paper, Figure 10.',
    'Firms: 1-Year Unit-Cost Exp.': 'Firm BVAR with the persistent component ordered first, 12 lags, October 2011–December 2025. Paper, Figure 11.',
    'Firms: 5-10-Year Unit-Cost Exp.': 'Firm BVAR on quarterly averages with the persistent component ordered first, 2012Q4–2025Q4, two lags; horizons in quarters. Imprecisely estimated in a short sample. Paper, Figure 11.' };
  function drawPNP(p) {
    var D = F.pnp[p], h = hz(D.persistent.med.length), dots = { x: [], y: [] };
    D.prob.forEach(function (q, i) {                   // prob = P(persistent larger; more negative for sentiment)
      if (i > 0 && q !== null && q >= 0.84) { dots.x.push(i); dots.y.push(D.persistent.med[i]); }
    });
    var tr = band(h, D.nonpersistent.lo, D.nonpersistent.hi, D.nonpersistent.med, BLUE, 'Non-persistent news', 'dash')
      .concat(band(h, D.persistent.lo, D.persistent.hi, D.persistent.med, RED, 'Persistent news'));
    tr.push({ x: dots.x, y: dots.y, type: 'scatter', mode: 'markers', name: 'P(persistent larger) ≥ 0.84', marker: { color: RED, size: 7 }, hoverinfo: 'skip' });
    var q = p.indexOf('Firms: 5-10') >= 0;
    Plotly.react('chPNP', tr, layout({ xaxis: q ? { title: { text: 'Quarters' }, dtick: 2, range: [0, h.length - 1] } : xax(h.length) }), CFG);
    document.getElementById('pnpNote').textContent = 'Red: persistent; blue: non-persistent signal innovation, each one standard deviation of the aggregate signal. ' +
      'Lines: posterior medians; shading: 68% bands; dots: posterior probability ≥ 0.84 that the persistent response is larger' +
      (p.indexOf('Sentiment') >= 0 ? ' (more negative)' : '') + '. ' + (PNPNOTE[p] || PNPNOTE.main);
  }

  // ------------------------------------------------------------ 7 topics
  function drawTornado() {
    var T = F.topic_lp, ord = hz(9).sort(function (a, b) { return T.hh.avg[a] - T.hh.avg[b]; });
    var lab = ord.map(function (k) { return F.topics[k]; });
    function tr(who, color, name) {
      var D = T[who];
      return { y: lab, x: ord.map(function (k) { return D.avg[k]; }), type: 'bar', orientation: 'h', name: name,
        marker: { color: color },
        error_x: { type: 'data', symmetric: false, array: ord.map(function (k) { return D.hi68[k] - D.avg[k]; }),
          arrayminus: ord.map(function (k) { return D.avg[k] - D.lo68[k]; }), color: '#8a939e', thickness: 1, width: 0 },
        hovertemplate: '%{x:.3f}<extra>' + name + '</extra>' };
    }
    Plotly.react('chTornado', [tr('firm', ORANGE, 'Firms'), tr('hh', BLUE, 'Households')],
      layout({ barmode: 'group', hovermode: 'closest', margin: { l: 210, r: 10, t: 16, b: 44 }, bargap: 0.25,
        xaxis: { title: { text: 'Average response, h = 0–12 (s.d.)' }, zerolinecolor: '#555' }, yaxis: { automargin: true } }), CFG);
  }

  // ------------------------------------------------------------ cite
  document.getElementById('copyBib').addEventListener('click', function () {
    var b = this, t = document.getElementById('bib').textContent;
    (navigator.clipboard ? navigator.clipboard.writeText(t) : Promise.reject()).then(function () { b.textContent = 'Copied'; },
      function () { b.textContent = 'Select the text above to copy'; });
    setTimeout(function () { b.textContent = 'Copy BibTeX'; }, 2000);
  });

  // ------------------------------------------------------------ load
  fetch('data/figs.json').then(function (r) { return r.json(); }).then(function (d) {
    F = d;
    initSignal();
    drawBase('hh_exp_mean_w2'); segs(document.querySelector('#s2 .controls'), 'data-v', drawBase);
    makeBtns('oilBtns', OILORD, 'data-p', drawOil, OILLAB); drawOil(OILORD[0]);
    drawHF();
    drawHD('1990-11,2025-12');
    var pk = ['Households: 1-Year Expectations', 'Households: 5-10-Year Expectations', 'Firms: 5-10-Year Unit-Cost Exp.',
      'Energy Inflation', 'Core Inflation', 'Oil Price', 'Households: Consumer Sentiment'];
    makeBtns('pnpBtns', pk, 'data-p', drawPNP, PNPLAB); drawPNP(pk[0]);
    drawTornado();
  }).catch(function (e) {
    document.querySelectorAll('.chart').forEach(function (c) { c.innerHTML = '<p class="note">The charts could not be loaded.</p>'; });
    console.error(e);
  });
})();
