// ===== Blip Hop: the GIANT DLC pack =====
// 4 new sectors on the outer corners of the upgrade tree (64 nodes). Each sector has:
//  - a DLC gate (diamond) right after the corner's last upgrade
//  - two rings of upgrades that curve round to the legendary tips (they open from both ends)
//  - two DLC abilities (octagons) with 3 upgrades each
//  - a MYTHIC power (big spiky one) in the very corner
// Texts are EN + DE right here. The run side of the abilities is at the bottom (game.js calls dlcReset/dlcHop/dlcUpdate/dlcDraw).

CAT.dlc = ['#c8fff4', '#3fe0c5', '#1a6b6a'];
CAT.myth = ['#ffd6f5', '#ff5fd2', '#7a1f6b'];
Object.assign(ICONS, {
  gate: ['.##.#.##.', '#..###..#', '#########', '#...#...#', '#########', '.#..#..#.', '.#..#..#.', '.#..#..#.', '.#######.'],
  clover: ['.##...##.', '####.####', '####.####', '.##.#.##.', '....#....', '.##.#.##.', '####.####', '####.####', '.##...##.'],
  hourglass: ['#########', '.#.....#.', '..#...#..', '...#.#...', '....#....', '...#.#...', '..#.#.#..', '.#.###.#.', '#########'],
  laser: ['#........', '##.......', '.##......', '..##.....', '...##.#..', '....###..', '...#####.', '....###..', '.....#...'],
  nova: ['#...#...#', '.#..#..#.', '..#.#.#..', '...###...', '#########', '...###...', '..#.#.#..', '.#..#..#.', '#...#...#'],
  diamond: ['.........', '..#####..', '.#.#.#.#.', '#########', '.#.....#.', '..#...#..', '...#.#...', '....#....', '.........'],
  stonks: ['.....####', '.......##', '......#.#', '.....#...', '#...#....', '##.#.....', '#.#......', '#........', '#########'],
  ufo: ['.........', '...###...', '..#####..', '.#######.', '#########', '.#.#.#.#.', '..#####..', '...#.#...', '..#...#..'],
  meteor: ['#........', '.#.#.....', '..#.#....', '.#.#.##..', '..#.####.', '....#####', '....#####', '.....###.', '.........'],
  wave: ['..####...', '.#....#..', '#..##..#.', '#.#..#.#.', '#.#...##.', '#..#.....', '##..#...#', '.###.###.', '#########'],
  inf: ['.........', '.........', '.##...##.', '#..#.#..#', '#...#...#', '#..#.#..#', '.##...##.', '.........', '.........'],
  crown: ['....#....', '#..###..#', '##.###.##', '#########', '#.##.##.#', '#########', '#########', '.........', '.........'],
  hole: ['..#####..', '.#.....#.', '#..###..#', '#.#...#.#', '#.#.#.#.#', '#.#..##.#', '#..#....#', '.#..####.', '..##.....']
});

{
  const dn = v => DE ? String(v).replace('.', ',') : String(v); // 1.5 -> 1,5 in German
  const big = v => v.toLocaleString(DE ? 'de-DE' : 'en-US');
  // where each slot sits (distance from the middle, gets mirrored into each corner) + its shape
  const POS = {
    g: [8.6, 8.6, 'dlc'],
    r1: [6.6, 10.4], r2: [4.4, 11.4], r3: [2.0, 11.6],
    h1: [10.4, 6.6], h2: [11.4, 4.4], h3: [11.6, 2.0],
    a: [9.6, 11.0, 'oct'], a1: [8.2, 12.6], a2: [10.6, 12.4], a3: [9.6, 14.0],
    b: [11.0, 9.6, 'oct'], b1: [12.6, 8.2], b2: [12.4, 10.6], b3: [14.0, 9.6],
    m: [13.0, 13.0, 'myth']
  };
  // slot: [cat (null = the sector's ring colour), icon, max, cost, cores, [name EN, DE], [desc EN, DE], fx EN, fx DE]
  const GATE = (en, de) => ['dlc', 'gate', 1, [25000, 1], 10, ['DLC: ' + en, 'DLC: ' + de],
    [`GIANT DLC! Opens the ${en}: 6 new upgrades, 2 DLC abilities n a MYTHIC power. Also +5% bonus at the end of every run.`,
      `GIANT DLC! Öffnet den ${de}: 6 neue Upgrades, 2 DLC-Fähigkeiten und ne MYTHISCHE Kraft. Dazu +5% Bonus am Ende jeder Runde.`],
    l => l ? 'sector open, +5% end bonus' : 'locked', l => l ? 'Sektor offen, +5% Endbonus' : 'gesperrt'];
  const ABIL = (icon, en, de, dEn, dDe) => ['dlc', icon, 1, [45000, 1], 20, [en, de], ['DLC ABILITY. ' + dEn, 'DLC-FÄHIGKEIT. ' + dDe], l => l ? 'unlocked' : 'locked', l => l ? 'freigeschaltet' : 'gesperrt'];
  const MYTH = (icon, en, de, dEn, dDe) => ['myth', icon, 1, [800000, 1], 80, [en, de], ['MYTHIC POWER. ' + dEn, 'MYTHISCHE KRAFT. ' + dDe], l => l ? 'unlocked' : 'locked', l => l ? 'freigeschaltet' : 'gesperrt'];
  const SECTORS = [
    {k: 'ne', sx: 1, sy: -1, entry: 'ov3', vLeg: 'Ln', hLeg: 'Le', vCat: 'dust', hCat: 'aim', nodes: {
      g: GATE('Lucky Sector', 'Glücks-Sektor'),
      r1: [0, 'spark', 3, [15000, 1.7], 0, ['Dust Drip XL', 'Staub-Drip XL'], ['Even MORE dust from every planet. The drip never stops.', 'Noch MEHR Staub von jedem Planeten. Der Drip hört nie auf.'],
        l => '+' + 2 * l + ' dust per planet', l => '+' + 2 * l + ' Staub pro Planet'],
      r2: [0, 'motes', 3, [22000, 1.7], 0, ['Space Dust', 'Weltraum-Staub'], ['Space is just full of dust motes now ngl.', 'Das All ist jetzt einfach voll mit Staubkörnchen, ngl.'],
        l => '+' + 25 * l + '% motes', l => '+' + 25 * l + '% Körnchen'],
      r3: [0, 'x2', 2, [32000, 1.75], 2, ['Dust Overflow', 'Staub-Überlauf'], ['Every dust mote is worth more. Overflowin fr.', 'Jedes Staubkörnchen ist mehr wert. Läuft über fr.'],
        l => '+' + l + ' dust per mote', l => '+' + l + ' Staub pro Körnchen'],
      h1: [0, 'ring', 3, [15000, 1.7], 0, ['XXL Rings', 'XXL-Ringe'], ['Rings get even chonkier. Hard to miss now.', 'Ringe werden noch fetter. Kaum noch zu verfehlen.'],
        l => '+' + 5 * l + '% ring size', l => '+' + 5 * l + '% Ringgröße'],
      h2: [0, 'dots', 2, [22000, 1.7], 0, ['Laser Pointer', 'Laserpointer'], ['The aim dots reach way further.', 'Die Zielpunkte gehen viel weiter.'],
        l => '+' + 30 * l + '% aim line', l => '+' + 30 * l + '% Ziellinie'],
      h3: [0, 'clock', 2, [32000, 1.75], 2, ['Ultra Chill Orbit', 'Ultra-Chill-Orbit'], ['Blip circles planets even slower. Max chill.', 'Blip kreist noch langsamer um Planeten. Maximal chillig.'],
        l => '-' + 4 * l + '% orbit speed', l => '-' + 4 * l + '% Kreistempo'],
      a: ABIL('clover', 'Crit Happens', 'Crit Happens', 'Any dust u pick up can CRIT for x5. Pure luck bro.', 'Jeder Staub, den du holst, kann CRITTEN: x5. Pures Glück, Bro.'),
      a1: ['dlc', 'clover', 3, [40000, 1.75], 0, ['Crit Chance', 'Crit-Chance'], ['Crits happen more often.', 'Crits passieren öfter.'],
        l => (5 + 3 * l) + '% crit chance', l => (5 + 3 * l) + '% Crit-Chance'],
      a2: ['dlc', 'x2', 2, [40000, 1.75], 0, ['Mega Crit', 'Mega-Crit'], ['Crits hit even harder.', 'Crits hauen noch härter rein.'],
        l => 'x' + (5 + l) + ' per crit', l => 'x' + (5 + l) + ' pro Crit'],
      a3: ['dlc', 'crystal', 2, [120000, 1.9], 8, ['Lucky Cores', 'Glücks-Kerne'], ['Crits can drop a comet core too.', 'Crits können auch nen Kometenkern droppen.'],
        l => 5 * l + '% core per crit', l => 5 * l + '% Kern pro Crit'],
      b: ABIL('hourglass', 'Bullet Time', 'Bullet Time', 'Every 8 hops ur next flight goes SLOW-MO like in a movie. Land it for bonus dust.', 'Alle 8 Sprünge geht dein nächster Flug in ZEITLUPE wie im Film. Lande ihn für Bonus-Staub.'),
      b1: ['dlc', 'plus', 3, [40000, 1.75], 0, ['More Bullet Time', 'Mehr Bullet Time'], ['Bullet time comes more often.', 'Bullet Time kommt öfter.'],
        l => 'every ' + (8 - l) + ' hops', l => 'alle ' + (8 - l) + ' Sprünge'],
      b2: ['dlc', 'hourglass', 2, [40000, 1.75], 0, ['Bullet Combo', 'Bullet-Combo'], ['Slow-mo lasts for more flights in a row.', 'Die Zeitlupe hält für mehr Flüge hintereinander.'],
        l => (1 + l) + ' slow-mo flights', l => (1 + l) + ' Zeitlupen-Flüge'],
      b3: ['dlc', 'coins', 3, [120000, 1.9], 8, ['Matrix Landing', 'Matrix-Landung'], ['Landing in slow-mo pays way more dust.', 'In Zeitlupe landen bringt viel mehr Staub.'],
        l => (10 + 20 * l) + ' dust per slow-mo landing', l => (10 + 20 * l) + ' Staub pro Zeitlupen-Landung'],
      m: MYTH('wave', 'Dust Tsunami', 'Staub-Tsunami', 'ALL dust x2. Stacks with Double Up No Cap. A literal tsunami of dust.', 'ALLER Staub x2. Stackt mit Doppelt, kein Cap. Ein echter Staub-Tsunami.')
    }},
    {k: 'se', sx: 1, sy: 1, entry: 'wa3', vLeg: 'Ls', hLeg: 'Le', vCat: 'tough', hCat: 'aim', nodes: {
      g: GATE('Laser Sector', 'Laser-Sektor'),
      r1: [0, 'shell', 2, [15000, 1.8], 0, ['Armor Stack', 'Rüstungs-Stapel'], ['Start every run with more rock armor.', 'Starte jede Runde mit mehr Felsen-Rüstung.'],
        l => '+' + l + ' armor', l => '+' + l + ' Rüstung'],
      r2: [0, 'rock', 2, [22000, 1.8], 0, ['Rocks Begone', 'Felsen weg'], ['Even fewer space rocks.', 'Noch weniger Weltraumfelsen.'],
        l => '-' + 10 * l + '% rocks', l => '-' + 10 * l + '% Felsen'],
      r3: [0, 'coins', 3, [32000, 1.7], 2, ['Rock Cash XL', 'Felsen-Kohle XL'], ['Smashin rocks pays big now.', 'Felsen zertrümmern zahlt sich jetzt richtig aus.'],
        l => '+' + 6 * l + ' dust per rock', l => '+' + 6 * l + ' Staub pro Felsen'],
      h1: [0, 'planet', 2, [15000, 1.8], 0, ['Planets Freeze', 'Planeten-Freeze'], ['Wobbly planets barely move anymore.', 'Wackel-Planeten bewegen sich kaum noch.'],
        l => '-' + 10 * l + '% planet wobble', l => '-' + 10 * l + '% Wackeln'],
      h2: [0, 'rocket', 2, [22000, 1.8], 0, ['Speed Limit', 'Tempolimit'], ['Blip speeds up even slower in long runs.', 'Blip wird in langen Runden noch langsamer schneller.'],
        l => '-' + 10 * l + '% speed-up', l => '-' + 10 * l + '% Beschleunigung'],
      h3: [0, 'ring', 2, [32000, 1.8], 2, ['Glue Rings', 'Kleber-Ringe'], ['Rings get bigger again. Sticky.', 'Ringe werden nochmal größer. Klebrig.'],
        l => '+' + 5 * l + '% ring size', l => '+' + 5 * l + '% Ringgröße'],
      a: ABIL('laser', 'Laser Eyes', 'Laseraugen', 'Blip shoots lasers out of its eyes n zaps space rocks nearby. Pew pew.', 'Blip schießt Laser aus den Augen und zappt Felsen in der Nähe weg. Pew pew.'),
      a1: ['dlc', 'clock', 3, [40000, 1.75], 0, ['Fast Lasers', 'Schnelle Laser'], ['Lasers recharge faster.', 'Laser laden schneller nach.'],
        l => 'zap every ' + dn(3 - .5 * l) + 's', l => 'Zap alle ' + dn(3 - .5 * l) + 's'],
      a2: ['dlc', 'eye', 2, [40000, 1.75], 0, ['Laser Range', 'Laser-Reichweite'], ['Lasers reach rocks further away.', 'Laser treffen Felsen weiter weg.'],
        l => '+' + 35 * l + '% range', l => '+' + 35 * l + '% Reichweite'],
      a3: ['dlc', 'coins', 2, [120000, 1.9], 8, ['Laser Loot', 'Laser-Beute'], ['Every zap drops dust.', 'Jeder Zap droppt Staub.'],
        l => '+' + 15 * l + ' dust per zap', l => '+' + 15 * l + ' Staub pro Zap'],
      b: ABIL('nova', 'Supernova', 'Supernova', 'Every 25 hops Blip goes SUPERNOVA: smashes every rock on screen n drops dust.', 'Alle 25 Sprünge geht Blip SUPERNOVA: zertrümmert alle Felsen im Bild und droppt Staub.'),
      b1: ['dlc', 'plus', 3, [40000, 1.75], 0, ['Nova Spam', 'Nova-Spam'], ['Supernovas come more often.', 'Supernovas kommen öfter.'],
        l => 'every ' + (25 - 4 * l) + ' hops', l => 'alle ' + (25 - 4 * l) + ' Sprünge'],
      b2: ['dlc', 'coins', 2, [40000, 1.75], 0, ['Big Bang', 'Urknall'], ['Supernovas drop more dust.', 'Supernovas droppen mehr Staub.'],
        l => (60 + 60 * l) + ' dust per nova', l => (60 + 60 * l) + ' Staub pro Nova'],
      b3: ['dlc', 'crystal', 2, [120000, 1.9], 8, ['Star Core', 'Sternenkern'], ['Every supernova drops comet cores.', 'Jede Supernova droppt Kometenkerne.'],
        l => '+' + l + ' core per nova', l => '+' + l + ' Kern pro Nova'],
      m: MYTH('inf', 'Infinite Boing', 'Unendlich Boing', 'Infinite boings off the screen sides. Blip literally cant get lost sideways anymore.', 'Unendlich Boings an den Bildrändern. Blip kann seitlich nicht mehr verloren gehen.')
    }},
    {k: 'sw', sx: -1, sy: 1, entry: 'mi3', vLeg: 'Ls', hLeg: 'Lw', vCat: 'tough', hCat: 'gold', nodes: {
      g: GATE('Diamond Sector', 'Diamant-Sektor'),
      r1: [0, 'rocket', 2, [15000, 1.8], 0, ['Skip Intro XL', 'Intro skippen XL'], ['Start runs even further ahead.', 'Starte Runden noch weiter vorne.'],
        l => '+' + 5 * l + ' planets head start', l => '+' + 5 * l + ' Planeten Vorsprung'],
      r2: [0, 'rock', 2, [22000, 1.8], 0, ['Lazy Rocks XL', 'Faule Felsen XL'], ['Rocks fly even slower.', 'Felsen fliegen noch langsamer.'],
        l => '-' + 10 * l + '% rock speed', l => '-' + 10 * l + '% Felsentempo'],
      r3: [0, 'clock', 2, [32000, 1.8], 2, ['Late Rocks', 'Späte Felsen'], ['Rocks show up even later in a run.', 'Felsen tauchen noch später in der Runde auf.'],
        l => 'rocks ' + 5 * l + ' planets later', l => 'Felsen ' + 5 * l + ' Planeten später'],
      h1: [0, 'planet', 3, [15000, 1.7], 0, ['Gold Radar XL', 'Gold-Radar XL'], ['More golden planets.', 'Mehr goldene Planeten.'],
        l => '+' + 2 * l + '% golden planets', l => '+' + 2 * l + '% goldene Planeten'],
      h2: [0, 'crystal', 3, [22000, 1.7], 0, ['Crystal Radar XL', 'Kristall-Radar XL'], ['More comet cores floatin in space.', 'Mehr Kometenkerne schweben im All.'],
        l => '+' + 2 * l + '% cores in space', l => '+' + 2 * l + '% Kerne im All'],
      h3: [0, 'coins', 3, [32000, 1.7], 2, ['Gold Drip XL', 'Gold-Drip XL'], ['Golden planets drop way more dust.', 'Goldene Planeten droppen viel mehr Staub.'],
        l => '+' + 20 * l + ' golden dust', l => '+' + 20 * l + ' Gold-Staub'],
      a: ABIL('diamond', 'Diamond Planets', 'Diamant-Planeten', 'Rare shiny DIAMOND planets show up. Land on one for comet cores n a pile of dust.', 'Seltene glitzernde DIAMANT-Planeten tauchen auf. Lande drauf für Kometenkerne und nen Haufen Staub.'),
      a1: ['dlc', 'eye', 3, [40000, 1.75], 0, ['Diamond Hunter', 'Diamant-Jäger'], ['Diamond planets show up more often.', 'Diamant-Planeten tauchen öfter auf.'],
        l => dn(3 + 1.5 * l) + '% diamond planets', l => dn(3 + 1.5 * l) + '% Diamant-Planeten'],
      a2: ['dlc', 'crystal', 2, [40000, 1.75], 0, ['Shiny Cores', 'Glitzer-Kerne'], ['Diamond planets give more comet cores.', 'Diamant-Planeten geben mehr Kometenkerne.'],
        l => (1 + l) + ' cores per diamond', l => (1 + l) + ' Kerne pro Diamant'],
      a3: ['dlc', 'coins', 2, [120000, 1.9], 8, ['Bling Bling', 'Bling Bling'], ['Diamond planets drop a way bigger pile of dust.', 'Diamant-Planeten droppen nen viel größeren Haufen Staub.'],
        l => (40 + 60 * l) + ' dust per diamond', l => (40 + 60 * l) + ' Staub pro Diamant'],
      b: ABIL('stonks', 'Stonks Account', 'Stonks-Konto', 'Ur saved stardust earns interest after every run (min 10 planets). Money makes money bro.', 'Dein gesparter Sternenstaub bringt nach jeder Runde Zinsen (ab 10 Planeten). Geld macht Geld, Bro.'),
      b1: ['dlc', 'plus', 3, [40000, 1.75], 0, ['Better Interest', 'Bessere Zinsen'], ['More interest on ur saved stardust.', 'Mehr Zinsen auf deinen gesparten Sternenstaub.'],
        l => (2 + l) + '% interest', l => (2 + l) + '% Zinsen'],
      b2: ['dlc', 'coins', 2, [40000, 1.75], 0, ['Bigger Vault', 'Größerer Tresor'], ['U can get more interest every run.', 'Du kriegst mehr Zinsen pro Runde.'],
        l => 'max ' + big(1000 + 1500 * l) + ' per run', l => 'max ' + big(1000 + 1500 * l) + ' pro Runde'],
      b3: ['dlc', 'crystal', 2, [120000, 1.9], 8, ['Core Dividends', 'Kern-Dividende'], ['Get comet cores too after every run (min 10 planets).', 'Krieg nach jeder Runde auch Kometenkerne (ab 10 Planeten).'],
        l => '+' + l + ' cores per run', l => '+' + l + ' Kerne pro Runde'],
      m: MYTH('crown', 'Golden Age', 'Goldenes Zeitalter', 'Every 3rd planet is GOLDEN. Ur rich now.', 'Jeder 3. Planet ist GOLDEN. Jetzt bist du reich.')
    }},
    {k: 'nw', sx: -1, sy: -1, entry: 'ws3', vLeg: 'Ln', hLeg: 'Lw', vCat: 'dust', hCat: 'gold', nodes: {
      g: GATE('UFO Sector', 'UFO-Sektor'),
      r1: [0, 'coins', 3, [15000, 1.7], 0, ['Piggy Bank XL', 'Sparschwein XL'], ['Bigger bonus at the end of every run.', 'Größerer Bonus am Ende jeder Runde.'],
        l => '+' + 10 * l + '% end bonus', l => '+' + 10 * l + '% Endbonus'],
      r2: [0, 'motes', 2, [22000, 1.7], 0, ['Rich Dust XL', 'Reicher Staub XL'], ['Dust motes are worth even more.', 'Staubkörnchen sind noch mehr wert.'],
        l => '+' + l + ' dust per mote', l => '+' + l + ' Staub pro Körnchen'],
      r3: [0, 'spark', 2, [32000, 1.75], 2, ['Dust Drip XXL', 'Staub-Drip XXL'], ['The biggest drip. More dust from every planet.', 'Der größte Drip. Mehr Staub von jedem Planeten.'],
        l => '+' + 3 * l + ' dust per planet', l => '+' + 3 * l + ' Staub pro Planet'],
      h1: [0, 'magnet', 3, [15000, 1.7], 0, ['Magnet XL', 'Magnet XL'], ['Dust gets pulled in from further away.', 'Staub wird von weiter weg angezogen.'],
        l => '+' + 25 * l + '% magnet range', l => '+' + 25 * l + '% Magnet-Reichweite'],
      h2: [0, 'crystal', 3, [22000, 1.7], 0, ['Space Crystals', 'Weltraum-Kristalle'], ['Even more comet cores in space.', 'Noch mehr Kometenkerne im All.'],
        l => '+' + dn(1.5 * l) + '% cores in space', l => '+' + dn(1.5 * l) + '% Kerne im All'],
      h3: [0, 'moon', 2, [32000, 1.75], 2, ['Lil Moon XL', 'Lil Mond XL'], ['One more lil moon flies with Blip. Works even without Lil Moon.', 'Noch ein Lil Mond fliegt mit Blip. Geht sogar ohne Lil Mond.'],
        l => '+' + l + (l > 1 ? ' lil moons' : ' lil moon'), l => '+' + l + (l > 1 ? ' Lil Monde' : ' Lil Mond')],
      a: ABIL('ufo', 'UFO Buddy', 'UFO-Kumpel', 'A lil UFO flies with u n beams up dust motes all by itself. Alien homie.', 'Ein kleines UFO fliegt mit dir und beamt Staubkörnchen ganz alleine hoch. Alien-Homie.'),
      a1: ['dlc', 'rocket', 3, [40000, 1.75], 0, ['Turbo UFO', 'Turbo-UFO'], ['UFOs fly faster.', 'UFOs fliegen schneller.'],
        l => '+' + 30 * l + '% UFO speed', l => '+' + 30 * l + '% UFO-Tempo'],
      a2: ['dlc', 'plus', 2, [40000, 1.75], 0, ['UFO Squad', 'UFO-Squad'], ['More UFOs join the squad.', 'Mehr UFOs kommen in den Squad.'],
        l => (1 + l) + ' UFOs', l => (1 + l) + ' UFOs'],
      a3: ['dlc', 'coins', 2, [120000, 1.9], 8, ['UFO Tax', 'UFO-Steuer'], ['Every mote a UFO beams up gives extra dust.', 'Jedes Körnchen, das ein UFO hochbeamt, gibt extra Staub.'],
        l => '+' + 3 * l + ' dust per UFO grab', l => '+' + 3 * l + ' Staub pro UFO-Grab'],
      b: ABIL('meteor', 'Meteor Shower', 'Meteoritenschauer', 'Every 15 hops a meteor shower drops a TON of dust motes ahead of u.', 'Alle 15 Sprünge lässt ein Meteoritenschauer ne MENGE Staubkörnchen vor dir regnen.'),
      b1: ['dlc', 'plus', 3, [40000, 1.75], 0, ['Meteor Season', 'Meteoriten-Saison'], ['Meteor showers come more often.', 'Meteoritenschauer kommen öfter.'],
        l => 'every ' + (15 - 3 * l) + ' hops', l => 'alle ' + (15 - 3 * l) + ' Sprünge'],
      b2: ['dlc', 'motes', 2, [40000, 1.75], 0, ['Heavy Shower', 'Starkregen'], ['Even more motes per shower.', 'Noch mehr Körnchen pro Schauer.'],
        l => (16 + 8 * l) + ' motes per shower', l => (16 + 8 * l) + ' Körnchen pro Schauer'],
      b3: ['dlc', 'coins', 2, [120000, 1.9], 8, ['Space Gold', 'Weltraum-Gold'], ['Meteor motes are worth more.', 'Meteor-Körnchen sind mehr wert.'],
        l => '+' + 2 * l + ' dust per meteor mote', l => '+' + 2 * l + ' Staub pro Meteor-Körnchen'],
      m: MYTH('hole', 'Black Hole Heart', 'Schwarzes-Loch-Herz', 'Blip turns into a lil black hole n pulls in ALL the dust on screen.', 'Blip wird zu nem kleinen schwarzen Loch und zieht ALLEN Staub im Bild an.')
    }}
  ];
  const LINKS = { // slot: [from, also]   (also = it opens from the far side too)
    g: [['@entry'], ['r1', 'h1']],
    r1: [['g'], ['r2']], r2: [['r1'], ['r3']], r3: [['r2', '@vLeg'], []],
    h1: [['g'], ['h2']], h2: [['h1'], ['h3']], h3: [['h2', '@hLeg'], []],
    a: [['g'], []], a1: [['a'], []], a2: [['a'], []], a3: [['a1', 'a2'], []],
    b: [['g'], []], b1: [['b'], []], b2: [['b'], []], b3: [['b1', 'b2'], []],
    m: [['a3', 'b3'], []]
  };
  for (const S of SECTORS) {
    const id = slot => slot[0] === '@' ? S[slot.slice(1)] : S.k + '_' + slot;
    for (const slot in POS) {
      const [ax, ay, shape] = POS[slot], d = S.nodes[slot];
      const [cat, icon, max, cost, core, name, desc, fxEn, fxDe] = d;
      addNode(NODES[NODES.push({
        id: id(slot), x: S.sx * ax, y: S.sy * ay, shape, dlc: S.k, slot,
        cat: cat || (slot[0] === 'r' ? S.vCat : S.hCat), icon, max, cost, core,
        from: LINKS[slot][0].map(id), also: LINKS[slot][1].map(id),
        name: name[DE ? 1 : 0], desc: desc[DE ? 1 : 0], fx: DE ? fxDe : fxEn
      }) - 1]);
    }
  }
  const SECTOR_NAME = Object.fromEntries(SECTORS.map(S => [S.k, S.nodes.g[5][DE ? 1 : 0].replace('DLC: ', '')]));
  window.dlcSectorName = k => SECTOR_NAME[k];
}

// what the DLC does to a run's numbers
STAT_HOOKS.push((o, L) => {
  const D = k => L(k);
  Object.assign(o, {crit: 0, critMul: 5, critCore: 0, bt: 0, btEvery: 8, btFlights: 1, btDust: 0, laser: 0, laserR: 0, laserDust: 0, nova: 0, novaDust: 0, novaCore: 0,
    diamond: 0, diaCores: 0, diaDust: 0, stonks: 0, stonksCap: 0, stonksCore: 0, goldAge: 0, ufos: 0, ufoSpd: 0, ufoDust: 0, meteor: 0, meteorN: 0, meteorV: 0, hole: false});
  for (const k of ['ne', 'se', 'sw', 'nw']) if (D(k + '_g')) o.endBonus += .05;
  // NE: Lucky Sector
  o.dustHop += 2 * D('ne_r1'); o.moteMul += .25 * D('ne_r2'); o.moteVal += D('ne_r3');
  o.ringMul += .05 * D('ne_h1'); o.guideLen *= 1 + .3 * D('ne_h2'); o.orbitMul -= .04 * D('ne_h3');
  if (D('ne_a')) { o.crit = .05 + .03 * D('ne_a1'); o.critMul = 5 + D('ne_a2'); o.critCore = .05 * D('ne_a3') }
  if (D('ne_b')) { o.bt = 1; o.btEvery = 8 - D('ne_b1'); o.btFlights = 1 + D('ne_b2'); o.btDust = 10 + 20 * D('ne_b3') }
  if (D('ne_m')) o.dmul *= 2;
  // SE: Laser Sector
  o.shells += D('se_r1'); o.rockFew *= 1 - .1 * D('se_r2'); o.rockBounty += 6 * D('se_r3');
  o.swing = Math.max(.1, o.swing - .1 * D('se_h1')); o.speedUp = Math.max(.1, o.speedUp - .1 * D('se_h2')); o.ringMul += .05 * D('se_h3');
  if (D('se_a')) { o.laser = 3 - .5 * D('se_a1'); o.laserR = 130 * (1 + .35 * D('se_a2')); o.laserDust = 15 * D('se_a3') }
  if (D('se_b')) { o.nova = 25 - 4 * D('se_b1'); o.novaDust = 60 + 60 * D('se_b2'); o.novaCore = D('se_b3') }
  if (D('se_m')) o.bounces = 999;
  // SW: Diamond Sector
  o.head += 5 * D('sw_r1'); o.rockSpeed *= 1 - .1 * D('sw_r2'); o.rockFrom += 5 * D('sw_r3');
  o.gold += .02 * D('sw_h1'); o.crystal += .02 * D('sw_h2'); o.goldDust += 20 * D('sw_h3');
  if (D('sw_a')) { o.diamond = .03 + .015 * D('sw_a1'); o.diaCores = 1 + D('sw_a2'); o.diaDust = 40 + 60 * D('sw_a3') }
  if (D('sw_b')) { o.stonks = .02 + .01 * D('sw_b1'); o.stonksCap = 1000 + 1500 * D('sw_b2'); o.stonksCore = D('sw_b3') }
  if (D('sw_m')) o.goldAge = 3;
  // NW: UFO Sector
  o.endBonus += .1 * D('nw_r1'); o.moteVal += D('nw_r2'); o.dustHop += 3 * D('nw_r3');
  o.magR *= 1 + .25 * D('nw_h1'); o.crystal += .015 * D('nw_h2'); o.moons += D('nw_h3');
  if (D('nw_a')) { o.ufos = 1 + D('nw_a2'); o.ufoSpd = 110 * (1 + .3 * D('nw_a1')); o.ufoDust = 3 * D('nw_a3') }
  if (D('nw_b')) { o.meteor = 15 - 3 * D('nw_b1'); o.meteorN = 16 + 8 * D('nw_b2'); o.meteorV = 2 * D('nw_b3') }
  if (D('nw_m')) { o.magR = Math.max(o.magR, 420); o.magPull = Math.max(o.magPull, 7); o.hole = true }
});

// ---------- the DLC abilities in a run (called from game.js) ----------
const DIAMOND_PAL = {c: ['#f4ffff', '#8fe8ff', '#3a7fb8'], kind: 'gem'};
const LASER_C = ['#ffffff', '#ff6b8a', '#c21f4a'];
const UFO_C = ['#e6f0ff', '#9aa8c8', '#4a5578'];
let zaps = [];
const DLC_SFX = {
  crit: () => { beep(1200, 2400, .05, .04); beep(1800, 3000, .06, .03, .04) },
  laser: () => beep(2200, 300, .12, .045, 0, 'sawtooth'),
  nova: () => { crunch(.14); beep(80, 900, .5, .07); [523, 784, 1047, 1568].forEach((f, i) => beep(f, f, .09, .045, .2 + i * .06)) },
  bt: () => { beep(600, 150, .5, .05, 0, 'triangle'); beep(900, 220, .5, .03, .02) },
  matrix: () => [392, 523, 784].forEach((f, i) => beep(f, f * 1.02, .08, .05, i * .05)),
  meteor: () => { for (let i = 0; i < 6; i++) beep(1600 - i * 180, 300, .12, .03, i * .07) },
  diamond: () => [1568, 2093, 2637, 3136].forEach((f, i) => beep(f, f, .07, .04, i * .06))
};

function dlcReset() {
  zaps = [];
  run.btLeft = 0; run.btOn = 0; run.lzT = 0; run.ufos = null;
  makeUfos();
}
function makeUfos() { // also called when cheats change mid-run
  const keep = run.ufos || [];
  run.ufos = Array.from({length: ST.ufos}, (_, i) => keep[i] || {x: blip.x + (i - (ST.ufos - 1) / 2) * 26, y: blip.y - 40, tgt: null, ph: i * 2.1});
}
// a new planet reached
function dlcHop(p, quiet) {
  const b = blip, h = run.hops;
  if (p.dia) {
    gainCore(ST.diaCores, b.x, b.y - 12); earn(ST.diaDust, 'gold', b.x, b.y - 22);
    addText(tr('DIAMOND!', 'DIAMANT!'), b.x, b.y - 34, DIAMOND_PAL.c[0], 1.4);
    burst(b.x, b.y, DIAMOND_PAL.c.concat(['#ffffff']), 26, 150, .7);
    if (!quiet) DLC_SFX.diamond();
  }
  if (run.btOn) { run.btOn = 0; earn(ST.btDust, 'skill', b.x, b.y - 30); addText(tr('MATRIX LANDING!', 'MATRIX-LANDUNG!'), b.x, b.y - 40, CAT.dlc[0], 1.3); DLC_SFX.matrix() }
  if (ST.bt && h % ST.btEvery === 0) { run.btLeft = ST.btFlights; addText(tr('BULLET TIME READY', 'BULLET TIME BEREIT'), b.x, b.y - 48, CAT.dlc[1], 1.4) }
  if (ST.nova && h % ST.nova === 0) supernova();
  if (ST.meteor && h % ST.meteor === 0) meteorShower();
}
function dlcLaunch() {
  if (run.btLeft > 0) { run.btLeft--; run.btOn = 1; DLC_SFX.bt() }
}
function supernova() {
  const b = blip;
  for (const rk of rocks) if (!rk.dead && rk.y > camY - 20 && rk.y < camY + viewH + 20) smash(rk);
  rings.push({x: b.x, y: b.y, t: 0, col: FIRE[0], max: 260}, {x: b.x, y: b.y, t: -.12, col: FIRE[2], max: 200});
  burst(b.x, b.y, HOT, 60, 300, .9);
  flash = .3; shake = 3;
  showBanner('SUPERNOVA!', '+' + earn(ST.novaDust, 'skill') + tr(' DUST', ' STAUB'), FIRE[1]);
  if (ST.novaCore) gainCore(ST.novaCore, b.x, b.y - 14);
  DLC_SFX.nova();
}
function meteorShower() {
  const b = blip, ahead = planets.filter(p => !p.visited).sort((a, c) => c.y - a.y);
  const top = ahead[1] ? ahead[1].y : b.y - 400, bot = b.p ? b.p.y - b.p.R - 10 : b.y - 30;
  if (bot - top < 40) return;
  for (let i = 0; i < ST.meteorN; i++) motes.push({x: rand(25, WORLD - 25), y: rand(top, bot), kind: 'dust', v: ST.moteVal + ST.meteorV, ph: rand(0, TAU), met: 1});
  for (let i = 0; i < 26; i++) { const x = rand(x0, x0 + viewW + 80), y = camY + rand(-40, viewH * .5); parts.push({x, y, vx: -rand(160, 260), vy: rand(160, 260), life: 0, max: rand(.5, 1), cols: FIRE, big: true}) }
  showBanner(tr('METEORS!', 'METEORE!'), '+' + ST.meteorN + tr(' MOTES', ' KÖRNCHEN'), FIRE[2]);
  DLC_SFX.meteor();
}
function dlcUpdate(dt, play) {
  const b = blip, alive = play && b.mode !== 'dead';
  if (run.btOn && b.mode !== 'fly') run.btOn = 0;
  for (const z of zaps) z.t += dt;
  zaps = zaps.filter(z => z.t < .2);
  // Laser Eyes: zap the nearest rock in range
  if (ST.laser && alive) {
    run.lzT -= dt;
    if (run.lzT <= 0) {
      let tgt = null, bd = ST.laserR;
      for (const rk of rocks) { if (rk.dead || rk.y < camY - 10 || rk.y > camY + viewH + 10) continue; const d = Math.hypot(rk.x - b.x, rk.y - b.y); if (d < bd) { bd = d; tgt = rk } }
      if (tgt) {
        zaps.push({x: tgt.x, y: tgt.y, t: 0});
        smash(tgt); run.lzT = ST.laser;
        if (ST.laserDust) earn(ST.laserDust, 'skill', tgt.x, tgt.y - 10, true);
        DLC_SFX.laser();
      } else run.lzT = 0;
    }
  }
  // UFO Buddy: fly to the nearest mote on screen and beam it up
  if (run.ufos && run.ufos.length) for (let i = 0; i < run.ufos.length; i++) {
    const u = run.ufos[i];
    u.ph += dt;
    if (!alive) continue;
    if (Math.hypot(u.x - b.x, u.y - b.y) > 500) { u.x = b.x; u.y = b.y - 40; u.tgt = null }
    if (u.tgt && (u.tgt.got || u.tgt.y > camY + viewH + 10 || u.tgt.y < camY - 10)) u.tgt = null;
    if (!u.tgt) {
      let bd = 1e9;
      for (const m of motes) {
        if (m.got || m.y < camY || m.y > camY + viewH || run.ufos.some(o => o !== u && o.tgt === m)) continue;
        const d = Math.hypot(m.x - u.x, m.y - u.y);
        if (d < bd) { bd = d; u.tgt = m }
      }
    }
    if (u.tgt) {
      const m = u.tgt, dx = m.x - u.x, dy = m.y - u.y, d = Math.hypot(dx, dy), st = ST.ufoSpd * dt;
      if (d <= Math.max(6, st)) {
        u.x = m.x; u.y = m.y;
        collect(m, false); u.tgt = null; u.beam = .15;
        if (ST.ufoDust) earn(ST.ufoDust, 'motes', m.x, m.y - 12, true);
      } else { u.x += dx / d * st; u.y += dy / d * st }
    } else { // hang out next to Blip
      const hx = b.x + (i % 2 ? 22 : -22) * (1 + (i >> 1)), hy = b.y - 26 - 6 * i, k = Math.min(1, dt * 3);
      u.x += (hx - u.x) * k; u.y += (hy - u.y) * k;
    }
    if (u.beam > 0) u.beam -= dt;
  }
}
function drawUfo(u) {
  const x = px(u.x), y = py(u.y) + (Math.sin(u.ph * 4) > 0 ? -1 : 0), on = Math.floor(u.ph * 8) % 3;
  if (u.tgt && Math.hypot(u.tgt.x - u.x, u.tgt.y - u.y) < 40 || u.beam > 0) for (let k = 2; k < 9; k++) if ((k + Math.floor(u.ph * 12)) % 2) rect(x - (k >> 1), y + 2 + k, 2 * (k >> 1) + 1, 1, '#9dffb0'); // tractor beam
  rect(x - 3, y - 4, 7, 3, INK); rect(x - 6, y - 2, 13, 4, INK); rect(x - 4, y + 2, 9, 1, INK);
  rect(x - 2, y - 3, 5, 2, '#9dffb0'); rect(x - 1, y - 3, 2, 1, '#e8ffe8');
  rect(x - 5, y - 1, 11, 2, UFO_C[1]); rect(x - 5, y - 1, 11, 1, UFO_C[0]); rect(x - 3, y + 1, 7, 1, UFO_C[2]);
  for (let i = 0; i < 4; i++) rect(x - 4 + i * 3, y, 1, 1, i % 3 === on ? FIRE[1] : '#ff5fd2');
}
function dlcDraw() {
  const b = blip;
  if (state === 'play' && b.mode !== 'dead') {
    if (ST.hole) for (let i = 0; i < 6; i++) { // black hole swirl
      const a = -time * 5 + i * TAU / 6, r = 9 + Math.sin(time * 3 + i) * 1.5;
      rect(R0(px(b.x) + Math.cos(a) * r), R0(py(b.y) + Math.sin(a) * r * .8), 1, 1, i % 2 ? CAT.myth[1] : CAT.myth[2]);
    }
    for (const z of zaps) { // laser beams from Blip's eyes
      const x1 = px(b.x), y1 = py(b.y), x2 = px(z.x), y2 = py(z.y), n = Math.max(1, R0(Math.hypot(x2 - x1, y2 - y1)));
      for (let i = 0; i <= n; i++) { const x = R0(x1 + (x2 - x1) * i / n), y = R0(y1 + (y2 - y1) * i / n); rect(x - 1, y - 1, 3, 3, LASER_C[2]) }
      for (let i = 0; i <= n; i++) { const x = R0(x1 + (x2 - x1) * i / n), y = R0(y1 + (y2 - y1) * i / n); rect(x, y, 1, 1, z.t < .1 ? LASER_C[0] : LASER_C[1]) }
    }
    if (run.ufos) for (const u of run.ufos) drawUfo(u);
  }
  if (run && run.btOn) { // bullet time: movie bars + a cool tint
    g.globalAlpha = .12; rect(0, 0, cw, ch, CAT.dlc[1]); g.globalAlpha = 1;
    const bar = Math.max(6, R0(ch * .06));
    rect(0, 0, cw, bar, INK); rect(0, ch - bar, cw, bar, INK);
  }
}
