import { sky, COLOR } from './sky.js';
const $ = id => document.getElementById(id);
const SIGN = ['Aries', 'Taurus', 'Gemini', 'Cancer', 'Leo', 'Virgo', 'Libra', 'Scorpio', 'Sagittarius', 'Capricorn', 'Aquarius', 'Pisces'];
const RASHI = ['Mesh', 'Vrishabh', 'Mithun', 'Kark', 'Simha', 'Kanya', 'Tula', 'Vrishchik', 'Dhanu', 'Makar', 'Kumbh', 'Meen'];
const NATURE = ['Energy, courage and quick decisions. First to start something new.', 'Patient, loyal and fond of comfort. Slow to move, hard to shake.', 'Curious, talkative and quick-minded. Loves learning new things.', 'Caring, deeply emotional and attached to home. Looks after their own people.', 'Confident, generous and a natural leader. Respect matters a lot.', 'Careful, hard-working and practical. Likes things done properly.', 'Balanced, fair and charming. Wants equality in relationships.', 'Intense, determined and private. Slow to share what they feel.', 'Hopeful, honest and hungry for knowledge. Loves travel and learning.', 'Disciplined, patient and ambitious. Grows stronger with time.', 'Independent, original and helpful. Happy to walk apart from the crowd.', 'Kind, imaginative and spiritual. Quick to feel what others feel.'];
const GRAHA = { Surya: 'Sun', Chandra: 'Moon', Mangal: 'Mars', Budh: 'Mercury', Guru: 'Jupiter', Shukra: 'Venus', Shani: 'Saturn', Rahu: 'Rahu', Ketu: 'Ketu' };
const SHORT = { Surya: 'Su', Chandra: 'Mo', Mangal: 'Ma', Budh: 'Me', Guru: 'Ju', Shukra: 'Ve', Shani: 'Sa', Rahu: 'Ra', Ketu: 'Ke' };
const MEANS = { Surya: 'confidence, father and respect', Chandra: 'the mind, mother and feelings', Mangal: 'energy, courage and land', Budh: 'speech, trade and learning', Guru: 'wisdom, children and wealth', Shukra: 'love, art and comfort', Shani: 'hard work, patience and discipline', Rahu: 'big ambitions and sudden change', Ketu: 'letting go and spirituality' };
const HOUSE = [['Self (Tanu)', 'Body, personality and the start of life'], ['Wealth (Dhana)', 'Savings, family and speech'], ['Courage (Sahaja)', 'Bravery, siblings and short trips'], ['Home (Sukha)', 'Home, mother and peace of mind'], ['Children (Putra)', 'Children, learning and creativity'], ['Challenges (Ripu)', 'Daily work, debt and competition'], ['Marriage (Yuvati)', 'Marriage, spouse and partnerships'], ['Change (Randhra)', 'Sudden change, secrets and inheritance'], ['Fortune (Dharma)', 'Luck, faith, father and teachers'], ['Career (Karma)', 'Career, reputation and duty'], ['Gains (Labha)', 'Income, friends and wishes'], ['Release (Vyaya)', 'Expenses, foreign lands and moksha']];
const NAK = ['Ashwini', 'Bharani', 'Krittika', 'Rohini', 'Mrigashira', 'Ardra', 'Punarvasu', 'Pushya', 'Ashlesha', 'Magha', 'Purva Phalguni', 'Uttara Phalguni', 'Hasta', 'Chitra', 'Swati', 'Vishakha', 'Anuradha', 'Jyeshtha', 'Mula', 'Purva Ashadha', 'Uttara Ashadha', 'Shravana', 'Dhanishta', 'Shatabhisha', 'Purva Bhadrapada', 'Uttara Bhadrapada', 'Revati'];
const ORDER = ['Ketu', 'Shukra', 'Surya', 'Chandra', 'Mangal', 'Rahu', 'Guru', 'Shani', 'Budh'];
const MONTH = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
const DAY = { Somvar: 'Monday', Mangalvar: 'Tuesday', Budhvar: 'Wednesday', Guruvar: 'Thursday', Shukravar: 'Friday', Shanivar: 'Saturday', Ravivar: 'Sunday' };
const nth = n => n + (['th', 'st', 'nd', 'rd'][n % 100 > 10 && n % 100 < 14 ? 0 : n % 10] || 'th'), full = i => `${SIGN[i]} (${RASHI[i]})`;
const date = s => { const [y, m, d] = s.split('-').map(Number); return `${d} ${MONTH[m - 1]} ${y}`; }, my = s => { const [y, m] = s.split('-').map(Number); return `${MONTH[m - 1].slice(0, 3)} ${y}`; };
const deg = x => { const m = Math.floor(x % 30 * 60); return `${Math.floor(m / 60)}° ${String(m % 60).padStart(2, '0')}′`; };

const the = n => (n === 'Surya' || n === 'Chandra' ? 'the ' : '') + GRAHA[n];
let space = { birth() {}, home() {} };
try { space = sky($('sky'), SIGN, GRAHA); } catch (e) { console.warn('3D sky not available', e); }   // the kundali still works without 3D

// ---- form
const fill = (id, first, items) => $(id).innerHTML = `<option value="">${first}</option>` + items.map(([v, t]) => `<option value="${v}">${t}</option>`).join('');
const nums = (a, b) => Array.from({ length: b - a + 1 }, (_, i) => a + i), pad = n => String(n).padStart(2, '0');
fill('d', 'Day', nums(1, 31).map(n => [n, n])); fill('m', 'Month', MONTH.map((t, i) => [i + 1, t])); fill('y', 'Year', nums(1900, new Date().getFullYear()).reverse().map(n => [n, n]));
fill('h', 'Hour', nums(1, 12).map(n => [n % 12, n])); fill('i', 'Minute', nums(0, 59).map(n => [n, pad(n)]));
const land = new Intl.DisplayNames(['en'], { type: 'region' }), where = p => p[2].length === 2 ? land.of(p[2]) : p[2];
let places = [], hits = [], sel = -1, chosen = null;
fetch('places.json').then(r => r.json()).then(p => places = p).catch(() => say('The city list did not load. Please reload the page.'));
const say = t => $('err').textContent = t;
const close = () => { $('list').hidden = true; $('place').setAttribute('aria-expanded', 'false'); $('place').removeAttribute('aria-activedescendant'); };
const pick = p => { chosen = p; $('place').value = `${p[1]}, ${where(p)}`; close(); say(''); };
function show() {
  $('list').innerHTML = hits.length ? hits.map((p, i) => `<li role="option" id="o${i}" aria-selected="${i === sel}">${p[1]} <small>${where(p)}</small></li>`).join('') : '<li role="option" aria-disabled="true">This place is not in the list. Choose the nearest town.</li>';
  $('list').hidden = false; $('place').setAttribute('aria-expanded', 'true');
  if (sel >= 0) { $('place').setAttribute('aria-activedescendant', 'o' + sel); $('o' + sel).scrollIntoView({ block: 'nearest' }); }
}
$('place').addEventListener('input', () => {
  chosen = null; sel = -1; const q = $('place').value.trim().toLowerCase(); if (!q) return close();
  const rank = p => p[0].startsWith(q) || p[1].toLowerCase().startsWith(q) ? 0 : (p[0] + ' ' + p[1]).toLowerCase().includes(q) ? 1 : 2;
  hits = places.filter(p => rank(p) < 2).sort((a, b) => rank(a) - rank(b)).slice(0, 8); show();
});
$('place').addEventListener('keydown', e => {
  if ($('list').hidden) return;
  if (e.key === 'ArrowDown' || e.key === 'ArrowUp') { e.preventDefault(); if (hits.length) { sel = (sel + (e.key === 'ArrowDown' ? 1 : sel < 0 ? 0 : -1) + hits.length) % hits.length; show(); } }
  else if (e.key === 'Enter' && hits.length) { e.preventDefault(); pick(hits[Math.max(0, sel)]); } else if (e.key === 'Escape') close();
});
$('list').addEventListener('mousedown', e => { e.preventDefault(); const li = e.target.closest('li[id]'); if (li) pick(hits[+li.id.slice(1)]); });
$('place').addEventListener('blur', close);

$('form').addEventListener('submit', async e => {
  e.preventDefault(); say('');
  const v = id => $(id).value, timed = v('h') !== '' || v('i') !== '', empty = ['d', 'm', 'y', ...(timed ? ['h', 'i'] : [])].find(id => v(id) === '');
  if (empty) { say('hi'.includes(empty) ? 'Choose both hour and minute, or leave both empty if you don\'t know the time.' : 'Please fill in the full birth date.'); return $(empty).focus(); }
  if (new Date(+v('y'), v('m') - 1, +v('d')).getDate() !== +v('d')) { say('That month does not have this date. Please check it.'); return $('d').focus(); }
  if (!chosen) { say('Choose your birth place from the list.'); return $('place').focus(); }
  const b = document.querySelector('#form .go'); b.disabled = true;
  try {
    const r = await fetch('/api/kundali', { method: 'POST', body: JSON.stringify({ time: `${v('y')}-${pad(v('m'))}-${pad(v('d'))}${timed ? ` ${pad(+v('h') + +v('ap'))}:${pad(v('i'))}` : ''}`, tz: chosen[5], lat: chosen[3], lon: chosen[4] }) });
    const c = await r.json();
    if (!r.ok) return say(c.error === 'date' ? 'This date is in the future or before 1900. Please check it.' : 'Something in these details is not right. Please check them.');
    last = c; history.pushState({ chart: true }, ''); render(c);
  } catch { say('Your chart could not be made. Please try again in a moment.'); } finally { b.disabled = false; }
});
// ---- going back: the page buttons and the browser's own Back button do the same thing. The typed details stay in the form.
let last = null;
if (history.state) history.replaceState(null, '');
const form = () => { $('back').hidden = $('head').hidden = $('out').hidden = true; $('form').hidden = false; scrollTo({ top: 0, behavior: 'instant' }); space.home(); $('d').focus({ preventScroll: true }); };
addEventListener('popstate', e => { e.state && last ? render(last) : form(); });
$('back').onclick = $('again').onclick = $('more').onclick = () => { history.back(); };
$('head').querySelector('a').onclick = e => { e.preventDefault(); $('kundali').scrollIntoView(); };

// ---- result
const POLY = ['200,0 300,100 200,200 100,100', '0,0 200,0 100,100', '0,0 100,100 0,200', '0,200 100,100 200,200 100,300', '0,200 100,300 0,400', '0,400 100,300 200,400', '200,400 100,300 200,200 300,300', '200,400 300,300 400,400', '400,400 300,300 400,200', '400,200 300,300 200,200 300,100', '400,200 300,100 400,0', '400,0 300,100 200,0'];
const MID = [[200, 96], [100, 34], [34, 100], [100, 196], [34, 300], [100, 366], [200, 296], [300, 366], [366, 300], [300, 196], [366, 100], [300, 34]];
function render(c) {
  const P = Object.entries(c.planets), L = Math.floor(c.lagna / 30), moon = c.planets.Chandra, inHouse = h => P.filter(([, p]) => p.house === h), signOf = h => (L + h - 1) % 12, U = c.unknown, star = (U ? c.naks : [moon.nak[0]]).map(i => NAK[i]).join(' or ');
  $('form').hidden = true; $('back').hidden = $('head').hidden = $('out').hidden = false; scrollTo(0, 0); space.birth(c);
  $('rashi').textContent = SIGN[moon.sign]; $('line').textContent = `${RASHI[moon.sign]} rashi, ${U ? '' : SIGN[L] + ' rising, '}${star} nakshatra`; $('split').hidden = !c.change;
  if (c.change) { $('split').innerHTML = `The Moon changed sign that day at ${c.change}. This is for a birth ${c.first ? 'before' : 'after'} that. <button>See ${SIGN[c.other.planets.Chandra.sign]}, for ${c.first ? 'after' : 'before'}</button>`; $('split').querySelector('button').onclick = () => { const { other, ...me } = c; render({ ...other, other: me }); }; }
  $('ctitle').textContent = U ? 'Your Moon chart' : 'Your Kundali';
  $('clead').textContent = (U ? 'Made without a birth time. Houses are counted from your Moon sign, a traditional method called Chandra Kundali. ' : '') + 'Each box is one part of life. Tap any box to read it.';
  $('head').focus({ preventScroll: true });
  const text = (h, i) => { const [x, y] = MID[i], who = inHouse(h).map(([n, p]) => `<tspan fill="${COLOR[n]}">${SHORT[n]}${p.retro ? '<tspan font-size="10" dy="-6">R</tspan><tspan dy="6">&#8203;</tspan>' : ''}</tspan>`), side = x < 50 || x > 350, per = side ? 2 : 3, rows = [];
    for (let k = 0; k < who.length; k += per) rows.push(who.slice(k, k + per).join(' '));
    const top = y - (rows.length - 1) * 9 + 8; return `<text x="${x}" y="${top - 19}" font-size="12" fill="#b9b0c4">${signOf(h) + 1}</text>` + rows.map((r, k) => `<text x="${x}" y="${top + k * 19}" font-size="18">${r}</text>`).join(''); };
  $('chart').innerHTML = `<svg viewBox="-3 -3 406 406" role="group" aria-label="North Indian birth chart">${POLY.map((p, i) => `<polygon class="cell" points="${p}" data-h="${i + 1}" role="button" tabindex="0" aria-pressed="false" aria-label="House ${i + 1}, ${SIGN[signOf(i + 1)]}, ${inHouse(i + 1).map(([n]) => GRAHA[n]).join(', ') || 'empty'}"/>`).join('')}<path class="frame" pathLength="1" d="M0 0H400V400H0ZM0 0L400 400M400 0L0 400M200 0L400 200L200 400L0 200Z"/>${POLY.map((_, i) => text(i + 1, i)).join('')}</svg>`;
  const open = h => {
    document.querySelectorAll('.cell').forEach(x => x.setAttribute('aria-pressed', x.dataset.h == h));
    $('house').innerHTML = `<h3>House ${h}: ${HOUSE[h - 1][0]}</h3><p>${HOUSE[h - 1][1]}. The sign here is ${full(signOf(h))}.</p>` + (inHouse(h).map(([n, p]) => `<p class="who" style="--c:${COLOR[n]}"><b>${GRAHA[n]}${p.retro ? ' (retrograde)' : ''}</b><br>Traditionally linked to ${MEANS[n]}.</p>`).join('') || '<p class="who" style="--c:#6b6080">No planet here. That is normal and does not mean something is missing.</p>');
  };
  document.querySelectorAll('.cell').forEach(x => { x.onclick = () => open(+x.dataset.h); x.onkeydown = e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); open(+x.dataset.h); } }; });
  open(1);
  const lord = ORDER[moon.nak[0] % 9];
  $('read').innerHTML = `<h2>What tradition says</h2><p class="lead">The nature traditionally linked to your signs.</p><div class="trio"><div><p class="over">Moon sign: your mind</p><h3>${full(moon.sign)}</h3><p>${NATURE[moon.sign]}</p></div><div><p class="over">Rising sign: how you come across</p>${U ? '<h3>Needs your birth time</h3><p>The rising sign changes about every two hours. A birth certificate, hospital record or older relative may help you find the time.</p>' : `<h3>${full(L)}</h3><p>${NATURE[L]}</p>`}</div><div><p class="over">Birth star (nakshatra)</p>${U ? `<h3>${star}</h3><p>${c.naks.length > 1 ? 'The Moon passed through more than one star that day. The exact time decides which is yours.' : `Ruled by ${the(ORDER[c.naks[0] % 9])}.`}</p>` : `<h3>${star}, pada ${moon.nak[1]}</h3><p>Ruled by ${the(lord)}, so your first life period (mahadasha) was the ${GRAHA[lord]} period.</p>`}</div></div>`;
  $('planets').innerHTML = P.map(([n, p]) => `<li style="--c:${COLOR[n]}"><span class="orb"></span><span><b>${GRAHA[n]}</b>${p.retro ? ' <span class="vk">retrograde</span>' : ''}${p.moved ? ' <span class="vk">changed sign that day</span>' : ''}<br><small>${U ? (n === 'Chandra' ? star : NAK[p.nak[0]]) : `${NAK[p.nak[0]]}, pada ${p.nak[1]}`}</small></span><span class="r">${SIGN[p.sign]}${U ? '' : ' ' + deg(p.lon)}<br><small>${nth(p.house)} ${U ? 'from Moon' : 'house'}</small></span></li>`).join('');
  $('dasha').innerHTML = '';
  if (U) $('nowdasha').textContent = (c.period ? `You are most likely in your ${GRAHA[c.period]} period now. ` : '') + 'The exact dates need your birth time, because a few hours can move them by years.';
  else {
  const now = c.dasha.find(d => d.now), sub = now && now.sub.find(s => s.now), span = d => new Date(d.to) - new Date(d.from), max = Math.max(...c.dasha.map(span));
  $('nowdasha').textContent = now ? `You are in your ${GRAHA[now.lord]} period until ${date(now.to)}.${sub ? ` Inside it, the ${GRAHA[sub.lord]} sub-period runs until ${date(sub.to)}.` : ''}` : '';
  $('dasha').innerHTML = c.dasha.map(d => `<li class="${d.now ? 'now' : ''}" style="--c:${COLOR[d.lord]}"${d.now ? ' aria-current="true"' : ''}><b>${GRAHA[d.lord]}</b><span>${my(d.from)} to ${my(d.to)}<span class="bar" style="width:${(span(d) / max * 100).toFixed(1)}%"></span></span></li>`).join('');
  }
  const g = c.panchang, vara = g['Vara (weekday)'].split(' ')[0];
  $('panchang').innerHTML = [['Lunar day (tithi)', U ? c.tithis.join(' or ') : g.Tithi], ['Star (nakshatra)', star], ...(U ? [] : [['Yoga', g.Yoga], ['Karana', g.Karana]]), ['Weekday', DAY[vara]]].map(([a, b]) => `<div><dt>${a}</dt><dd>${b}</dd></div>`).join('') ;
  $('ask').innerHTML = `<h3>Am I in Sade Sati now?</h3><p>${c.sadesati ? `Yes, part ${c.sadesati} of 3. Everyone goes through it about once every 30 years. Tradition sees it as a time for hard work and patience, not fear.` : 'No. Saturn is not near your Moon sign right now.'}</p><h3>Do I have Mangal dosha?</h3><p>${U ? 'This one needs your birth time, because it depends on the rising sign.' : c.mangal ? `By the common rule, yes, because Mars is in your ${nth(c.planets.Mangal.house)} house. It is very common, found in about half of all charts, and tradition has many exceptions.` : `By the common rule, no. Mars is in your ${nth(c.planets.Mangal.house)} house.`}</p><p class="lead" style="margin-top:14px">In a panchang the day changes at sunrise. If you were born between midnight and sunrise, your traditional weekday is the day before.</p>`;
}
