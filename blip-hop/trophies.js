// ===== Blip Hop: trophies (normal ones + secret Easter eggs), unlock pop-ups and the trophy screen =====
// SV.ach = {id: time it was unlocked}. Every trophy pays comet cores straight into the save.

const ACH = [
  {id: 'hop1', r: 1, n: ['Baby Steps', 'Babyschritte'], d: ['Land on ur first planet.', 'Lande auf deinem ersten Planeten.']},
  {id: 'p25', r: 2, n: ['Getting Good', 'Wird langsam'], d: ['Reach planet 25.', 'Erreich Planet 25.']},
  {id: 'p50', r: 3, n: ['Space Cadet', 'Weltraum-Kadett'], d: ['Reach planet 50.', 'Erreich Planet 50.']},
  {id: 'p100', r: 5, n: ['Galaxy Brain', 'Galaxy Brain'], d: ['Reach planet 100.', 'Erreich Planet 100.']},
  {id: 'p150', r: 8, n: ['Built Different', 'Built Different'], d: ['Reach planet 150.', 'Erreich Planet 150.']},
  {id: 'buy1', r: 1, n: ['Shopping Spree', 'Shopping-Tour'], d: ['Buy ur first upgrade.', 'Kauf dein erstes Upgrade.']},
  {id: 'oct1', r: 2, n: ['Ooh Shiny', 'Ooh, glänzt'], d: ['Unlock ur first octagon power.', 'Schalte deine erste Achteck-Kraft frei.']},
  {id: 'leg1', r: 5, n: ['Legendary fr', 'Legendär fr'], d: ['Unlock a legendary power.', 'Schalte eine legendäre Kraft frei.']},
  {id: 'maxall', r: 10, n: ['Tree Completed', 'Baum durchgespielt'], d: ['Max the whole base upgrade tree (without the DLC). No cheats.', 'Maxe den ganzen normalen Upgrade-Baum (ohne DLC). Ohne Cheats.']},
  {id: 'head10', r: 3, n: ['Aimbot?', 'Aimbot?'], d: ['Get 10 headshots in one run.', '10 Headshots in einer Runde.']},
  {id: 'beast3', r: 3, n: ['Beast Beast Beast', 'Beast Beast Beast'], d: ['Go beast mode 3 times in one run.', '3-mal Beast-Modus in einer Runde.']},
  {id: 'core10', r: 3, n: ['Core Collector', 'Kern-Sammler'], d: ['Get 10 comet cores in one run.', '10 Kometenkerne in einer Runde.']},
  {id: 'rock20', r: 3, n: ['Rock Smasher', 'Felsen-Zerstörer'], d: ['Smash 20 rocks in one run.', 'Zertrümmer 20 Felsen in einer Runde.']},
  {id: 'streak30', r: 5, n: ['Unstoppable', 'Unaufhaltsam'], d: ['Get a streak of 30.', 'Schaff ne Serie von 30.']},
  {id: 'runs50', r: 3, n: ['No Life', 'Kein Leben'], d: ['Play 50 runs.', 'Spiel 50 Runden.']},
  {id: 'dust100k', r: 5, n: ['Stonks', 'Stonks'], d: ['Earn 100,000 stardust in total.', 'Verdien insgesamt 100.000 Sternenstaub.']},
  {id: 'dlc1', r: 3, n: ['Day One DLC', 'Day-One-DLC'], d: ['Open a DLC gate.', 'Öffne ein DLC-Tor.']},
  {id: 'myth1', r: 8, n: ['Mythic fr', 'Mythisch fr'], d: ['Unlock a MYTHIC power.', 'Schalte ne MYTHISCHE Kraft frei.']},
  {id: 'dlcall', r: 15, n: ['DLC Completionist', 'DLC durchgezockt'], d: ['Max every single DLC upgrade. No cheats.', 'Maxe jedes einzelne DLC-Upgrade. Ohne Cheats.']},
  // ---- secrets: name + how once found, a hint before ----
  {id: 'crack', s: 1, r: 5, n: ['Crack in the Universe', 'Riss im Universum'], d: ['On planet 12, fly off the right side of the screen.', 'Flieg auf Planet 12 rechts aus dem Bild.'],
    h: ['Planet 12 has something on its right side...', 'Planet 12 hat da was auf der rechten Seite...']},
  {id: 'six', s: 1, r: 5, n: ['Six Seven', 'Six Seven'], d: ['Reach planet 67.', 'Erreich Planet 67.'], h: ['Some planet numbers are just funny.', 'Manche Planeten-Nummern sind einfach lustig.']},
  {id: 'face', s: 1, r: 5, n: ["Somebody's Watching", 'Jemand schaut zu'], d: ['Planet 50 has a face. Land on it n it says hi.', 'Planet 50 hat ein Gesicht. Lande drauf, dann sagt er Hi.'],
    h: ['One planet around 50 looks... different.', 'Ein Planet um die 50 sieht... anders aus.']},
  {id: 'party', s: 1, r: 5, n: ['Party Time', 'Party Time'], d: ['Reach planet 100: confetti n a party hat.', 'Erreich Planet 100: Konfetti und ein Partyhut.'], h: ['Big round numbers deserve a party.', 'Große runde Zahlen verdienen ne Party.']},
  {id: 'e404', s: 1, r: 5, n: ['404', '404'], d: ['Planet 404 is a missing texture. Land on it.', 'Planet 404 ist ne fehlende Textur. Lande drauf.'], h: ['Way out there a planet is... not found?', 'Ganz weit draußen ist ein Planet... nicht gefunden?']},
  {id: 'perfect', s: 1, r: 5, n: ['PERFECT', 'PERFEKT'], d: ['Hit the exact middle of a planet.', 'Triff die exakte Mitte von nem Planeten.'], h: ['Even better than a headshot.', 'Noch besser als ein Headshot.']},
  {id: 'speed', s: 1, r: 5, n: ['Speedrunner', 'Speedrunner'], d: ['Hop 25 planets in 30 seconds.', 'Hüpf 25 Planeten in 30 Sekunden.'], h: ['Go fast. Like, really fast.', 'Sei schnell. So richtig schnell.']},
  {id: 'pong', s: 1, r: 5, n: ['Ping Pong', 'Ping Pong'], d: ['Boing off BOTH side walls in one flight.', 'Boing von BEIDEN Wänden in einem Flug.'], h: ['Needs Boing Walls. Left, right...', 'Braucht Boing-Wände. Links, rechts...']},
  {id: 'dizzy', s: 1, r: 5, n: ['Dizzy Blip', 'Schwindeliger Blip'], d: ['Go round one planet 10 times without tapping.', 'Kreis 10-mal um einen Planeten, ohne zu tippen.'], h: ['Round n round n round...', 'Rund und rund und rund...']},
  {id: 'afk', s: 1, r: 5, n: ['AFK', 'AFK'], d: ["Don't touch anything for 45 seconds n Blip falls asleep.", 'Fass 45 Sekunden nix an, dann schläft Blip ein.'], h: ['What if u just... stop?', 'Was, wenn du einfach... aufhörst?']},
  {id: 'skill', s: 1, r: 5, n: ['Skill Issue', 'Skill Issue'], d: ['Crash on the very first hop 3 runs in a row.', 'Crash 3 Runden hintereinander beim allerersten Sprung.'], h: ['Being really bad has its own reward.', 'Richtig schlecht sein wird auch belohnt.']},
  {id: 'binary', s: 1, r: 5, n: ['Binary Brain', 'Binär-Hirn'], d: ['Tap the score 5 times fast in a run. Do it again to switch back.', 'Tipp 5-mal schnell auf die Punkte in ner Runde. Nochmal, dann ist es wieder normal.'],
    h: ['Tap the numbers. A lot.', 'Tipp auf die Zahlen. Oft.']},
  {id: 'blop', s: 1, r: 5, n: ['Blop Hip', 'Blop Hip'], d: ['Tap the Blip Hop title 5 times: Blip turns blue. Again to switch back.', 'Tipp 5-mal auf den Blip-Hop-Titel: Blip wird blau. Nochmal, dann wieder normal.'],
    h: ["The title screen isn't just a title.", 'Der Titel ist nicht nur ein Titel.']},
  {id: 'dj', s: 1, r: 5, n: ['DJ Blip', 'DJ Blip'], d: ['Tap the sound button 8 times fast.', 'Tipp 8-mal schnell auf den Ton-Knopf.'], h: ['Sound on. Sound off. Sound on...', 'Ton an. Ton aus. Ton an...']},
  {id: 'inception', s: 1, r: 5, n: ['Cheat Inception', 'Cheat-Inception'], d: ['In the cheat menu tap the title 5 times: secret cheats Big Blip n Tiny Blip.', 'Tipp im Cheat-Menü 5-mal auf den Titel: geheime Cheats Big Blip und Tiny Blip.'],
    h: ['Even the cheat menu has secrets.', 'Sogar das Cheat-Menü hat Geheimnisse.']},
  {id: 'xmas', s: 1, r: 5, n: ['Ho Ho Hop', 'Ho Ho Hop'], d: ['Play on Dec 24, 25 or 26: snow n a Santa hat.', 'Spiel am 24., 25. oder 26. Dezember: Schnee und ne Weihnachtsmütze.'],
    h: ['Come back on a special day in December.', 'Komm an einem besonderen Tag im Dezember wieder.']}
];
const ACH_BY = Object.fromEntries(ACH.map(a => [a.id, a]));
const got = id => !!(SV.ach && SV.ach[id]);
const trophyCount = () => ACH.filter(a => got(a.id)).length;

function unlockTrophy(id, quiet) {
  const a = ACH_BY[id];
  if (!a || got(id)) return false;
  if (!SV.ach) SV.ach = {};
  SV.ach[id] = Date.now(); SV.cores += a.r; saveGame();
  if (!quiet) { toastQ.push(a); if (toastQ.length === 1) nextToast(); [784, 988, 1319].forEach((f, i) => beep(f, f, .08, .045, .05 + i * .07)) }
  return true;
}
// trophies that come from the save itself (upgrades bought, runs, total dust)
function checkSaveTrophies(quiet) {
  const L = lvOf;
  if (NODES.some(n => L(n.id) > 0)) unlockTrophy('buy1', quiet);
  if (NODES.some(n => n.shape === 'oct' && L(n.id) > 0)) unlockTrophy('oct1', quiet);
  if (NODES.some(n => n.shape === 'leg' && L(n.id) > 0)) unlockTrophy('leg1', quiet);
  if (!SV.lvBak && NODES.every(n => n.dlc || L(n.id) >= n.max)) unlockTrophy('maxall', quiet);
  if (NODES.some(n => n.shape === 'dlc' && L(n.id) > 0)) unlockTrophy('dlc1', quiet);
  if (NODES.some(n => n.shape === 'myth' && L(n.id) > 0)) unlockTrophy('myth1', quiet);
  if (!SV.lvBak && NODES.every(n => !n.dlc || L(n.id) >= n.max)) unlockTrophy('dlcall', quiet);
  if (SV.runs >= 50) unlockTrophy('runs50', quiet);
  if (SV.total >= 100000) unlockTrophy('dust100k', quiet);
  if (SV.crack) unlockTrophy('crack', quiet);
}

// ---------- pop-up when one unlocks ----------
const toastQ = [];
function nextToast() {
  const a = toastQ[0], t = $('toast');
  if (!a) { t.hidden = true; return }
  t.className = a.s ? 'secret' : '';
  $('tst').textContent = a.s ? tr('SECRET FOUND!', 'GEHEIMNIS GEFUNDEN!') : tr('TROPHY!', 'TROPHÄE!');
  $('tsn').textContent = L2(a.n);
  $('tsr').innerHTML = '+' + a.r + ' ' + CORE_SVG;
  t.hidden = false; t.style.animation = 'none'; void t.offsetWidth; t.style.animation = '';
  setTimeout(() => { toastQ.shift(); nextToast() }, 2600);
}

// ---------- the trophy screen ----------
let trophyOpen = false, trophyFrom = 'start';
const TROPHY_ICON = ['.#######.', '##.###.##', '#..###..#', '.#.###.#.', '..#####..', '...###...', '....#....', '..#####..', '.#######.'];
const EGG_ICON = ['...###...', '..#####..', '.##.####.', '.#.#####.', '#########', '#########', '#########', '.#######.', '..#####..'];
const LOCK_ICON = ['...###...', '..#...#..', '..#...#..', '.#######.', '.#######.', '.###.###.', '.###.###.', '.#######.', '.........'];
function renderTrophies() {
  const n = trophyCount();
  $('trcount').textContent = n + '/' + ACH.length;
  $('trfill').style.width = Math.round(n / ACH.length * 100) + '%';
  const sec = ACH.filter(a => a.s), fs = sec.filter(a => got(a.id)).length;
  let h = `<div class="trsec">${tr('TROPHIES', 'TROPHÄEN')}</div>`;
  for (const a of ACH) {
    if (a === sec[0]) h += `<div class="trsec">${tr('SECRETS', 'GEHEIMNISSE')} ${fs}/${sec.length}</div>`;
    const g2 = got(a.id), hide = a.s && !g2;
    const icon = pixSVG(g2 ? (a.s ? EGG_ICON : TROPHY_ICON) : a.s ? EGG_ICON : LOCK_ICON, g2 ? (a.s ? '#5dff8a' : '#ffd34a') : '#4a4580', INK);
    h += `<div class="trow${g2 ? ' done' : ''}${a.s ? ' sec' : ''}"><span class="ti">${icon}</span><span class="tn">${hide ? '???' : esc(L2(a.n))}</span>` +
      `<span class="td">${esc(L2(hide ? a.h : a.d))}</span><span class="trw">${g2 ? '&#10003;' : '+' + a.r} ${CORE_SVG}</span></div>`;
  }
  $('trlist').innerHTML = h;
}
const esc = t => t.replace(/[&<>"]/g, c => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;'}[c]));
function openTrophies(from) {
  trophyFrom = from; trophyOpen = true; audioOn();
  $('troph').hidden = false; $('start').hidden = true; $('end').hidden = true;
  renderTrophies(); $('trlist').scrollTop = 0; sfx.tick();
}
function closeTrophies() {
  trophyOpen = false; $('troph').hidden = true;
  if (trophyFrom === 'end' && state === 'over') { $('end').hidden = false; updTrophyBtns() } else showStart();
}
function updTrophyBtns() {
  for (const c of document.querySelectorAll('.go.gold .cup')) if (!c.innerHTML) c.innerHTML = pixSVG(TROPHY_ICON, INK); for (const id of ['strophy', 'etrophy']) $(id).querySelector('b').textContent = trophyCount() + '/' + ACH.length }

$('trback').innerHTML = $('back').innerHTML;
$('trback').addEventListener('click', closeTrophies);
$('strophy').addEventListener('click', () => openTrophies('start'));
$('etrophy').addEventListener('click', () => openTrophies('end'));

// ---------- tap-count eggs (title, sound button, score) ----------
const tapper = (n, ms) => { let ts = []; return () => { const now = performance.now(); ts = ts.filter(t => now - t < ms); ts.push(now); if (ts.length >= n) { ts = []; return true } return false } };
const titleTap = tapper(5, 3000), muteTap = tapper(8, 4000), scoreTap = tapper(5, 2500);
function setTitle() { $('stitle').textContent = SV.blop ? 'Blop Hip' : 'Blip Hop' }
$('stitle').addEventListener('click', () => {
  if (!titleTap()) return;
  SV.blop = SV.blop ? 0 : 1; saveGame(); setTitle(); drawHow();
  $('stitle').classList.remove('flip'); void $('stitle').offsetWidth; $('stitle').classList.add('flip');
  SV.blop ? sfx.big() : sfx.tick();
  unlockTrophy('blop');
});
$('mute').addEventListener('click', () => {
  if (!muteTap()) return;
  setTimeout(() => { sfx.dj(); if (run) run.djT = 4 }, 150);
  unlockTrophy('dj');
});
function scoreTapCheck(e) { // tapping the score number at the top (the tap still launches Blip like normal)
  const top = satTop + 4 * P, bot = satTop + 30 * P;
  if (e.clientY < top || e.clientY > bot || Math.abs(e.clientX - innerWidth / 2) > 30 * P) return;
  if (!scoreTap()) return;
  SV.bin = SV.bin ? 0 : 1; saveGame(); sfx.tick();
  unlockTrophy('binary');
}
checkSaveTrophies(true);
