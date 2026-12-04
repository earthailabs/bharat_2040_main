(function () {
  const $ = (s) => document.querySelector(s);
  const NS = 'http://www.w3.org/2000/svg';

  // Tabs
  const tabs = document.querySelectorAll('.tabs button');
  tabs.forEach((b) => b.addEventListener('click', () => showTab(b.dataset.tab)));
  function showTab(id) {
    tabs.forEach((t) => t.setAttribute('aria-selected', String(t.dataset.tab === id)));
    document.querySelectorAll('.panel').forEach((p) => (p.hidden = p.id !== id));
    if (id === 'readings') drawCharts();
    history.replaceState(null, '', '#' + id);
  }

  // Today's plan
  const PLAN = [
    ['6:30 AM', 'Fasting sugar check on your glucometer'],
    ['7:00 AM', 'Morning walk, 30 minutes'],
    ['8:00 AM', 'Metformin 500 mg after breakfast'],
    ['8:00 AM', 'BP tablet (Telmisartan 40 mg)'],
    ['1:30 PM', 'Lunch as per plan, 10 minute walk after'],
    ['5:00 PM', 'Drink at least 8 glasses of water by now'],
    ['8:00 PM', 'Metformin 500 mg after dinner'],
    ['9:30 PM', 'Tell your AI agent how you felt today'],
  ];
  const KEY = 'hg-demo-plan-2026-12-04';
  const saved = JSON.parse(localStorage.getItem(KEY) || '[0,1,2,3]');
  const list = $('#checklist');
  PLAN.forEach(([time, text], i) => {
    const li = document.createElement('li');
    li.innerHTML = `<label><input type="checkbox" ${saved.includes(i) ? 'checked' : ''} data-i="${i}"><span><span class="time">${time}</span> ${text}</span></label>`;
    list.appendChild(li);
  });
  list.addEventListener('change', updatePlan);
  function updatePlan() {
    const done = [...list.querySelectorAll('input:checked')].map((x) => +x.dataset.i);
    localStorage.setItem(KEY, JSON.stringify(done));
    $('#done-count').textContent = `${done.length} of ${PLAN.length} done`;
    $('#progress-bar').style.width = (100 * done.length) / PLAN.length + '%';
  }
  updatePlan();

  // Charts
  function el(tag, attrs, text) {
    const e = document.createElementNS(NS, tag);
    for (const k in attrs) e.setAttribute(k, attrs[k]);
    if (text !== undefined) e.textContent = text;
    return e;
  }
  function lineChart(target, { labels, series, min, max, band, ticks, fmt = (v) => v }) {
    const W = 560, H = 260, L = 44, R = 14, T = 16, B = 34;
    const svg = el('svg', { viewBox: `0 0 ${W} ${H}`, role: 'img' });
    const x = (i) => L + (labels.length === 1 ? 0 : (i * (W - L - R)) / (labels.length - 1));
    const y = (v) => T + ((max - v) * (H - T - B)) / (max - min);
    if (band) {
      const lo = Math.max(band[0], min), hi = Math.min(band[1], max);
      svg.appendChild(el('rect', { x: L, y: y(hi), width: W - L - R, height: y(lo) - y(hi), fill: '#e8f6ee' }));
      svg.appendChild(el('text', { x: L + 6, y: y(lo) - 6, 'font-size': 12, 'font-weight': 700, fill: '#16784c' }, 'Target range'));
    }
    ticks.forEach((t) => {
      svg.appendChild(el('line', { x1: L, x2: W - R, y1: y(t), y2: y(t), stroke: '#e6e1d6' }));
      svg.appendChild(el('text', { x: L - 8, y: y(t) + 4, 'text-anchor': 'end', 'font-size': 12, fill: '#8a8f98' }, fmt(t)));
    });
    const step = Math.ceil(labels.length / 7);
    labels.forEach((lab, i) => {
      if (i % step === 0 || i === labels.length - 1)
        svg.appendChild(el('text', { x: x(i), y: H - 10, 'text-anchor': 'middle', 'font-size': 12, fill: '#8a8f98' }, lab));
    });
    series.forEach((s) => {
      const d = s.data.map((v, i) => `${i ? 'L' : 'M'}${x(i).toFixed(1)},${y(v).toFixed(1)}`).join(' ');
      svg.appendChild(el('path', { d, fill: 'none', stroke: s.color, 'stroke-width': 3, 'stroke-linejoin': 'round', 'stroke-linecap': 'round' }));
      if (s.data.length <= 14)
        s.data.forEach((v, i) => {
          svg.appendChild(el('circle', { cx: x(i), cy: y(v), r: 4.5, fill: '#fff', stroke: s.color, 'stroke-width': 2.5 }));
          if (s.labels) svg.appendChild(el('text', { x: x(i), y: y(v) - 10, 'text-anchor': 'middle', 'font-size': 13, 'font-weight': 700, fill: s.color }, fmt(v)));
        });
      const last = s.data.length - 1;
      if (s.name) svg.appendChild(el('text', { x: x(last) - 6, y: y(s.data[last]) + (s.below ? 20 : -10), 'text-anchor': 'end', 'font-size': 12, 'font-weight': 700, fill: s.color }, s.name));
    });
    target.innerHTML = '';
    target.appendChild(svg);
  }

  // Sample fasting sugar: drifts from ~158 to ~126 with day-to-day noise (fixed seed so it is stable).
  let seed = 7;
  const rnd = () => ((seed = (seed * 9301 + 49297) % 233280) / 233280);
  const SUGAR = Array.from({ length: 30 }, (_, i) => Math.round(158 - i * 1.1 + (rnd() - 0.5) * 16));
  const sugarLabels = Array.from({ length: 30 }, (_, i) => {
    const d = new Date(2026, 10, 5 + i);
    return `${d.getDate()} ${d.toLocaleString('en', { month: 'short' })}`;
  });
  let sugarDays = 30;

  function drawCharts() {
    lineChart($('#c-hba1c'), {
      labels: ['Mar', 'Jun', 'Sep', 'Dec'], min: 6, max: 9.5, band: [6, 7], ticks: [6, 7, 8, 9],
      series: [{ data: [8.6, 8.1, 7.7, 7.4], color: '#16784c', labels: true }], fmt: (v) => (+v).toFixed(1),
    });
    lineChart($('#c-sugar'), {
      labels: sugarLabels.slice(-sugarDays), min: 90, max: 190, band: [80, 130], ticks: [100, 130, 160, 190],
      series: [{ data: SUGAR.slice(-sugarDays), color: '#e0702a', labels: sugarDays === 7 }],
    });
    const wk = ['14 Sep', '21', '28', '5 Oct', '12', '19', '26', '2 Nov', '9', '16', '23', '30'];
    lineChart($('#c-bp'), {
      labels: wk, min: 70, max: 160, ticks: [80, 100, 120, 140, 160],
      series: [
        { name: 'Upper', data: [152, 150, 148, 147, 145, 146, 142, 140, 139, 137, 136, 134], color: '#c2410c' },
        { name: 'Lower', below: true, data: [94, 93, 92, 92, 90, 90, 89, 88, 87, 86, 85, 84], color: '#5b6bd6' },
      ],
    });
    lineChart($('#c-weight'), {
      labels: ['Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'], min: 68, max: 76, ticks: [68, 70, 72, 74, 76],
      series: [{ data: [74, 73.6, 73.1, 72.8, 72.4, 71.9, 71.6, 71.2, 70.8, 70.5], color: '#16784c', labels: false }],
    });
  }
  document.querySelectorAll('#sugar-range button').forEach((b) =>
    b.addEventListener('click', () => {
      sugarDays = +b.dataset.days;
      document.querySelectorAll('#sugar-range button').forEach((x) => x.setAttribute('aria-pressed', String(x === b)));
      drawCharts();
    })
  );

  // AI agent mock
  const REPLIES = [
    { k: ['rice', 'chawal'], q: 'Can I eat rice?', a: 'Yes, in a small amount. Your plan allows half a katori of rice at Sunday lunch, with dal and sabzi. Rice raised your sugar to 172 after lunch on 22 Nov, so keep it to lunch, not dinner.' },
    { k: ['sugar', 'high', 'reading', '150', '160'], q: 'Why was my sugar high yesterday?', a: 'Your fasting sugar was 141 yesterday, higher than your 7-day average of 128. Your note says you had kheer at a wedding the night before. One high reading after a function is common. If it stays above 130 for 3 days, I will ask Neha to call you.' },
    { k: ['walk', 'exercise', 'knee'], q: 'My knee hurts. Can I skip the walk?', a: 'Do not push through pain. Today, try 10 minutes of chair exercises instead; the steps are in your plan. I have added a note for your care manager to check on your knee on Wednesday\'s call.' },
    { k: ['medicine', 'tablet', 'missed', 'dose', 'metformin'], q: 'I missed my morning tablet. What should I do?', a: 'If it is still within a few hours, take your Metformin with food now. If it is almost time for the evening dose, skip the missed one. Never take two doses together. For any change to your medicines, ask your doctor.', review: false },
    { k: ['report', 'hba1c', 'test'], q: 'What does my HbA1c report mean?', a: 'HbA1c shows your average sugar over the last 3 months. Yours went from 8.6% in March to 7.4% in December. Your doctor\'s target for you is below 7%. Your next test is in March.' },
    { k: ['sweet', 'mithai', 'festival', 'shaadi', 'wedding'], q: 'There is a wedding this week. What can I eat?', a: 'Fill half your plate with salad and sabzi first, then 1 roti or puri with dal. Skip the sweet or take one small piece and walk for 15 minutes after. Check your sugar the next morning and tell me the number.' },
  ];
  const chat = $('#chat');
  function say(text, who, meta) {
    const m = document.createElement('div');
    m.className = 'msg ' + who;
    m.textContent = text;
    if (meta) {
      const s = document.createElement('span');
      s.className = 'meta';
      s.textContent = meta;
      m.appendChild(s);
    }
    chat.appendChild(m);
    chat.scrollTop = chat.scrollHeight;
  }
  function answer(text) {
    say(text, 'me');
    const t = text.toLowerCase();
    const hit = REPLIES.find((r) => r.k.some((k) => t.includes(k)));
    setTimeout(() => {
      if (hit) say(hit.a, 'bot', hit.review === false ? 'Safety rule set by your doctor' : 'Based on your plan reviewed by Dr. A. Sharma');
      else say('I have noted your question. I do not have enough information to answer it well, so I have added it for Neha, your care manager, to discuss on Wednesday\'s call.', 'bot', 'Passed to your care manager');
    }, 450);
  }
  say('Namaste Sunita ji. Your fasting sugar this morning was 126. That is inside your target. What would you like to ask today?', 'bot', 'Sample conversation');
  const sug = $('#suggest');
  REPLIES.forEach((r) => {
    const b = document.createElement('button');
    b.type = 'button';
    b.textContent = r.q;
    b.addEventListener('click', () => answer(r.q));
    sug.appendChild(b);
  });
  $('#chat-form').addEventListener('submit', (e) => {
    e.preventDefault();
    const v = $('#chat-text').value.trim();
    if (!v) return;
    $('#chat-text').value = '';
    answer(v);
  });

  // Care manager calls
  const CALLS = [
    ['Wed, 2 Dec', 'Sugar readings good this week. Missed 2 evening walks because of cold. Moved walk to 11 AM.'],
    ['Wed, 25 Nov', 'Asked about kheer at a family function. Agreed on a small portion and a walk after.'],
    ['Wed, 18 Nov', 'BP still above target. Doctor moved BP tablet to morning. Neha to check in 2 weeks.'],
    ['Wed, 11 Nov', 'Weight down 0.4 kg this month. Joined Saturday cooking session with her daughter-in-law.'],
  ];
  $('#calls').innerHTML = CALLS.map(([d, n]) => `<li><b>${d}</b><span>${n}</span></li>`).join('');
  $('#resched').addEventListener('click', () => {
    $('#resched-msg').textContent = 'Request sent (demo). Neha will confirm a new time by SMS.';
  });

  // Group sessions calendar, December 2026
  const TYPES = {
    dia: { cls: 'd-dia', name: 'Diabetes group' },
    bp: { cls: 'd-bp', name: 'BP group' },
    all: { cls: 'd-all', name: 'All members' },
  };
  const TOPICS = {
    1: ['dia', '10:00 AM', 'Reading your HbA1c report'],
    3: ['bp', '6:00 PM', 'Salt: where it hides in daily food'],
    5: ['all', '11:00 AM', 'Cooking session: low-sugar breakfasts'],
    8: ['dia', '10:00 AM', 'Medicines: timing, missed doses and side effects'],
    10: ['bp', '6:00 PM', 'Checking BP at home the right way'],
    12: ['all', '11:00 AM', 'Winter walking group and chair exercises'],
    15: ['dia', '10:00 AM', 'Eating at weddings and festivals'],
    17: ['bp', '6:00 PM', 'Sleep, stress and BP'],
    19: ['all', '11:00 AM', 'Bring a family member: cooking for the whole house'],
    22: ['dia', '10:00 AM', 'Foot care for diabetes'],
    24: ['bp', '6:00 PM', 'Questions for your doctor'],
    26: ['all', '11:00 AM', 'Members share what worked this year'],
    29: ['dia', '10:00 AM', 'Setting goals for the next 3 months'],
    31: ['bp', '6:00 PM', 'Reading your cholesterol report'],
  };
  const cal = $('#cal');
  ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'].forEach((d) => cal.insertAdjacentHTML('beforeend', `<div class="dow">${d}</div>`));
  const first = (new Date(2026, 11, 1).getDay() + 6) % 7;
  for (let i = 0; i < first; i++) cal.insertAdjacentHTML('beforeend', '<div class="empty"></div>');
  for (let d = 1; d <= 31; d++) {
    const dow = new Date(2026, 11, d).getDay();
    const t = TOPICS[d];
    const b = document.createElement('button');
    b.type = 'button';
    b.className = 'day' + (dow === 0 ? ' closed' : '') + (t ? ' has' : '') + (d === 4 ? ' today' : '');
    b.innerHTML = `<span>${d}</span>${t ? `<span class="dot ${TYPES[t[0]].cls}"></span>` : ''}`;
    b.setAttribute('aria-label', `${d} December${t ? ', ' + TYPES[t[0]].name : ''}`);
    if (t) b.addEventListener('click', () => pick(d, b));
    cal.appendChild(b);
  }
  function pick(d, btn) {
    cal.querySelectorAll('.sel').forEach((x) => x.classList.remove('sel'));
    if (btn) btn.classList.add('sel');
    const [type, time, topic] = TOPICS[d];
    const day = new Date(2026, 11, d).toLocaleDateString('en-IN', { weekday: 'long', day: 'numeric', month: 'long' });
    const mine = type === 'dia' || type === 'all';
    $('#session-detail').innerHTML = `
      <p class="eyebrow">${TYPES[type].name}</p>
      <h2>${topic}</h2>
      <p style="margin-top:6px"><b>${day}, ${time}</b></p>
      <p class="muted">Community hall, Charkhi Dadri centre. About 60 minutes. Led by the centre nurse.</p>
      <p style="margin-top:12px">${mine ? 'You are in this group. Your seat is booked.' : 'This is the BP group. You can join as a guest.'}</p>
      <button class="btn" style="margin-top:14px" id="rsvp">${mine ? 'I will come' : 'Join as guest'}</button>
      <p class="small" id="rsvp-msg" style="margin-top:10px"></p>`;
    $('#rsvp').addEventListener('click', () => ($('#rsvp-msg').textContent = 'Saved (demo). We will send a reminder the day before.'));
  }
  pick(5, cal.querySelectorAll('.day')[4]);

  const start = location.hash.slice(1);
  if (['today', 'readings', 'agent', 'care', 'groups'].includes(start)) {
    showTab(start);
    requestAnimationFrame(() => window.scrollTo(0, 0));
  }
})();
