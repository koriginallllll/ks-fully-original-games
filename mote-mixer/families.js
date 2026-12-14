'use strict';
// Families: made with loops, but each member has its own real numbers + reactions.
const hx = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16));
const toHex = c => '#' + c.map(v => Math.max(0, Math.min(255, Math.round(v))).toString(16).padStart(2, '0')).join('');
const mix = (a, b, t) => { const A = hx(a), B = hx(b); return toHex(A.map((v, i) => v + (B[i] - v) * t)) };
// hand-style shading: highlights lean warm, shadows lean cool purple
const pal = (h, k = 1) => [mix(h, '#fff6d8', .38 * k), h, mix(h, '#1c1438', .14 * k), mix(h, '#1c1438', .42 * k)];
const moltenPal = h => [mix(h, '#fff4c0', .75), mix(h, '#ffb050', .65), mix(h, '#f07a2a', .6), mix(h, '#b04018', .55)];
const icy = h => pal(mix(h, '#ffffff', .45), .8);

// ---------------------------------------------------------------- metals
// name, colour, melts at, weight, flame when its dust burns, dust lights at, extra
const METALS = [
  {n: 'iron', c: '#a2a7b0', melt: 1538, d: 78, ft: 'golden fire', dig: 650, dust: 'iron filings', mag: 1, desc: 'Strong grey metal. Rusts in water (fast in salt water). Magnets love its filings.'},
  {n: 'copper', c: '#d07a3a', melt: 1085, d: 89, ft: 'green fire', dig: 800, desc: 'Best wire there is. Burns green. Turns green (verdigris) in vinegar or acid rain.'},
  {n: 'tin', nodust: 1, c: '#cfd0cc', melt: 232, d: 73, ft: 'blue fire', dig: 600, desc: 'Melts in a normal fire (232°). Mix with molten copper for bronze.'},
  {n: 'zinc', c: '#b4bec4', melt: 420, d: 71, ft: 'green fire', dig: 460, desc: 'Melts at 420°. Its dust burns blue-green. Copper + zinc = brass.'},
  {n: 'lead', c: '#7c8290', melt: 327, d: 113, ft: 'blue fire', dig: 9999, tox: 1, desc: 'Super heavy and soft. Melts easily. Poisonous to fish.'},
  {n: 'aluminium', c: '#d4d8de', melt: 660, d: 27, ft: 'white fire', dig: 600, desc: 'Light metal. Its dust + rust makes thermite. Gallium makes it crumble.'},
  {n: 'gold', c: '#f2c43a', melt: 1064, d: 193, ft: '', dig: 9999, noble: 1, shine: 1, desc: 'Never rusts. Only aqua regia can dissolve it. Melt with silver for electrum.'},
  {n: 'silver', c: '#e2e6ee', melt: 962, d: 105, ft: '', dig: 9999, shine: 1, desc: 'Shiny, the best conductor. Sulfur turns it black (tarnish).'},
  {n: 'nickel', c: '#b8b2a0', melt: 1455, d: 89, ft: '', dig: 9999, mag: 1, desc: 'Magnetic. Mix with chromium for nichrome heater wire.'},
  {n: 'titanium', c: '#9aa4b4', melt: 1668, d: 45, ft: 'white fire', dig: 700, hard: .95, acidproof: 1, desc: 'Light, super tough, acid proof. Its dust burns blinding white.'},
  {n: 'tungsten', nodust: 1, c: '#8a8e96', melt: 3422, d: 193, ft: '', dig: 9999, hard: .97, desc: 'Highest melting metal (3422°). Only plasma or a mini sun melts it.'},
  {n: 'magnesium', c: '#c8ccd2', melt: 650, d: 17, ft: 'white fire', dig: 470, sig: 640, noext: 1, desc: 'Burns blinding white at 2500° and water can not put it out.'},
  {n: 'platinum', c: '#dfe2e6', melt: 1768, d: 214, ft: '', dig: 9999, noble: 1, shine: 1, desc: 'Rich-people metal. Acid proof. Makes hydrogen catch fire just by touching it.'},
  {n: 'bismuth', nodust: 1, c: '#c8b4d8', melt: 271, d: 98, ft: '', dig: 9999, irid: 1, desc: 'Rainbow-shimmer metal. Melts at only 271°.'},
  {n: 'chromium', c: '#d8e2ec', melt: 1907, d: 72, ft: '', dig: 9999, shine: 1, desc: 'Mirror shiny. Makes steel stainless.'},
  {n: 'cobalt', c: '#8a9ab8', melt: 1495, d: 89, ft: '', dig: 9999, mag: 1, desc: 'Magnetic. Its dust turns molten glass deep blue.'},
  {n: 'gallium', c: '#c4ccd8', melt: 30, d: 59, ft: '', dig: 9999, nodust: 1, desc: 'Melts at 30°, a warm day melts it! Eats into aluminium.'},
  {n: 'sodium', c: '#e6e2d6', melt: 98, d: 9.7, ft: 'golden fire', sig: 120, nodust: 1, alk: [2, .5, 'golden fire'], desc: 'Soft metal that floats AND explodes in water. Burns yellow.'},
  {n: 'potassium', c: '#dcd6e6', melt: 63, d: 8.6, ft: 'lilac fire', sig: 90, nodust: 1, alk: [3, .9, 'lilac fire'], desc: 'Even wilder than sodium in water. Burns lilac.'},
  {n: 'lithium', c: '#d8d2c8', melt: 180, d: 5.3, ft: 'crimson fire', sig: 180, nodust: 1, alk: [0, 0, 'hydrogen'], desc: 'Lightest metal, floats on oil. Fizzes in water, burns deep red.'},
  {n: 'calcium', c: '#ece8dc', melt: 842, d: 15, ft: 'crimson fire', sig: 790, nodust: 1, desc: 'Bones are made of it. Bubbles gently in water.'},
];
for (const M of METALS) {
  const tags = 'metal' + (M.mag ? ' magnetic' : '') + (M.noble ? ' noble' : '') + (M.acidproof ? ' acidproof' : '') + (M.tox ? ' toxic' : '');
  const rs = M.irid ? 'irid' : 'metal';
  const dust = M.nodust ? '' : (M.dust || M.n + ' dust');
  m(M.n, 'W', pal(M.c), {cat: 'Metals', fav: M.n === 'iron' || M.n === 'copper' || M.n === 'gold' ? 1 : 0, hard: M.hard || .8, hc: .9, el: 1, d: M.d,
    hot: [M.melt, 'molten ' + M.n], rub: dust, rs, tex: 'block', tags, ig: M.sig || 1e9, bt: M.sig ? 260 : 0, ft: M.ft, bh: M.ft === 'white fire' ? 2500 : 1100, noext: M.noext, bto: [M.n === 'magnesium' ? 'ash' : '', .5], desc: M.desc});
  m('molten ' + M.n, 'L', moltenPal(M.c), {cat: 'Metals', d: M.d * .95, sp: 2, visc: .45, t0: M.melt + 120, el: 1, hc: .8, cold: [M.melt - 8, M.n], rs: 'liquid', tags,
    ig: M.sig ? M.sig : 1e9, bt: M.sig ? 200 : 0, ft: M.ft, noext: M.noext, desc: M.n[0].toUpperCase() + M.n.slice(1) + ' melted (above ' + M.melt + '°).'});
  if (dust) m(dust, 'P', pal(mix(M.c, '#ffffff', .1)), {cat: 'Metals', d: M.d * .55, sl: .5, hot: [M.melt, 'molten ' + M.n], ig: M.dig, bt: 25, ft: M.ft, bh: 1600, rs: 'sparkle', tags,
    desc: 'Crushed ' + M.n + '.' + (M.dig < 9999 ? ' Burns with a ' + (M.ft || 'fire').replace(' fire', '') + ' flame.' : '') + (M.mag ? ' Magnetic.' : '')});
  if (M.alk) {
    const [r, p, f] = M.alk;
    rx(M.n, 'water', r ? f : 'hydrogen', 'lye', r ? .15 : .04, r ? {boom: [r, p]} : {heat: 40});
    rx('molten ' + M.n, 'water', r ? f : 'hydrogen', 'lye', .2, r ? {boom: [r, p]} : {heat: 60});
  }
}
rx('calcium', 'water', 'hydrogen', 'slaked lime', .01);
m('rust', 'P', ['#e0905a', '#b8622e', '#a05424', '#6e3616'], {cat: 'Metals', d: 30, sl: .35, desc: 'Flaky orange iron. Touch it to aluminium dust to make thermite.'});
m('verdigris', 'P', ['#a8f0d0', '#5ac8a0', '#48b48c', '#2e8a68'], {cat: 'Metals', d: 25, sl: .35, desc: 'The green crust on old copper.'});
m('tarnish', 'P', ['#6a6a74', '#3e3e48', '#32323c', '#1e1e26'], {cat: 'Metals', d: 40, sl: .35, desc: 'Black stuff that sulfur leaves on silver.'});
rx('iron', 'water', 'rust', '=', .0006); rx('iron', 'brine', 'rust', '=', .004); rx('iron', 'acid rain', 'rust', '=', .004);
rx('iron filings', 'water', 'rust', '=', .003); rx('iron filings', 'brine', 'rust', '=', .01);
rx('iron', 'ozone', 'rust', '=', .01);
rx('copper', 'vinegar', 'verdigris', '=', .006); rx('copper', 'acid rain', 'verdigris', '=', .006); rx('copper dust', 'vinegar', 'verdigris', '=', .02);
rx('silver', 'sulfur', 'tarnish', '=', .01); rx('silver', 'sulfur dioxide', 'tarnish', '=', .02); rx('silver dust', 'sulfur', 'tarnish', '=', .03);
rx('gallium', 'aluminium', '=', 'aluminium dust', .01); rx('molten gallium', 'aluminium', '=', 'aluminium dust', .02);
rx('platinum', 'hydrogen', '=', 'fire', .08); rx('platinum dust', 'hydrogen', '=', 'fire', .15);
// alloys: pour two molten metals together
const ALLOYS = [
  ['steel', '#8e959e', 1500, 79, 'molten iron', 'coal', 'Iron + coal, melted together. Rusts much slower than iron.'],
  ['stainless steel', '#c6ccd4', 1450, 80, 'molten steel', 'molten chromium', 'Steel + chromium. Never rusts, shrugs off most acid.'],
  ['bronze', '#c48a48', 950, 88, 'molten copper', 'molten tin', 'Copper + tin. The metal of the Bronze Age.'],
  ['brass', '#dcb44a', 930, 85, 'molten copper', 'molten zinc', 'Copper + zinc. Gold-coloured, used for trumpets.'],
  ['solder', '#b8bcc2', 185, 85, 'molten tin', 'molten lead', 'Tin + lead. Melts at only 185°.'],
  ['electrum', '#ead47a', 1010, 150, 'molten gold', 'molten silver', 'Gold + silver. The first coins were made of it.'],
  ['rose gold', '#eaa48a', 900, 150, 'molten gold', 'molten copper', 'Gold + copper. Pink gold.'],
  ['nichrome', '#a4a294', 1400, 84, 'molten nickel', 'molten chromium', 'Nickel + chromium. Gets red hot when powered: a heater wire.'],
];
for (const [n, c, melt, d, a, b, desc] of ALLOYS) {
  m(n, 'W', pal(c), {cat: 'Metals', hard: .85, hc: .9, el: 1, d, hot: [melt, 'molten ' + n], rs: 'metal', tex: 'block', tags: 'metal' + (n === 'stainless steel' ? ' acidproof' : ''), beh: n === 'nichrome' ? 'coil' : '', p: {heat: 25}, desc});
  m('molten ' + n, 'L', moltenPal(c), {cat: 'Metals', d: d * .95, sp: 2, visc: .45, t0: melt + 120, el: 1, hc: .8, cold: [melt - 8, n], rs: 'liquid', tags: 'metal', desc: desc.split('.')[0] + ', melted.'});
  rx(a, b, 'molten ' + n, 'molten ' + n, .05);
}
rx('molten iron', 'charcoal', 'molten steel', 'molten steel', .05);
rx('steel', 'water', 'rust', '=', .0001); rx('steel', 'brine', 'rust', '=', .0008);
m('galinstan', 'L', ['#f0f2f8', '#c2c8d4', '#aab0be', '#7c8494'], {cat: 'Metals', d: 64, sp: 3, el: 1, hc: .8, cold: [-19, 'gallium'], rs: 'metal', tags: 'metal', desc: 'Gallium + tin. A metal that stays liquid at room temperature.'});
rx('molten gallium', 'tin', 'galinstan', 'galinstan', .02); rx('molten gallium', 'molten tin', 'galinstan', 'galinstan', .05);
m('amalgam', 'P', ['#f4f6fa', '#c8ccd6', '#b4b8c4', '#8a909e'], {cat: 'Metals', d: 120, sl: .15, el: 1, hot: [357, 'mercury vapor', 'gold dust', .4], rs: 'metal', tags: 'metal toxic', desc: 'Mercury that swallowed gold or silver. Heat it and the mercury boils off.'});
rx('mercury', 'gold dust', 'amalgam', 'amalgam', .05); rx('mercury', 'silver dust', 'amalgam', 'amalgam', .05); rx('mercury', 'gold', 'amalgam', '=', .002);

// ---------------------------------------------------------------- rocks
const ROCKS = [
  ['granite', '#b89a94', 'granite gravel', 'speck', 'Speckled pink-grey rock. Very hard.', .85],
  ['marble', '#f0ece6', 'marble chips', 'bands', 'White stone with veins. Acid makes it fizz.', .7],
  ['limestone', '#d8cfae', 'gravel', 'speck', 'Bake it at 825° to make quicklime. Fizzes in acid.', .6],
  ['sandstone', '#dca874', 'sand', 'bands', 'Squashed sand. Water slowly wears it back to sand.', .45],
  ['shale', '#6e6a72', 'gravel', 'plank', 'Layered rock with oil inside. Heat it and oil seeps out.', .55],
  ['slate', '#4e5866', 'gravel', 'plank', 'Dark rock in flat layers, used for roofs.', .7],
  ['chalk', '#f6f4ec', 'chalk dust', 'speck', 'Soft white rock. Fizzes in vinegar.', .2],
  ['pumice', '#d8d0c0', 'pumice stones', 'dots', 'Rock full of air bubbles. Its pebbles float!', .4],
  ['flint', '#5e5654', 'gravel', 'block', 'Hard glassy rock.', .85],
  ['soapstone', '#9ab0a2', 'chalk dust', 'speck', 'Soft rock that soaks up heat and stays warm.', .35],
  ['rock salt', '#f2d6d6', 'salt', 'crystal', 'Pink salt rock. Water slowly dissolves it into brine.', .35],
];
for (const [n, c, rub, tex, desc, hard] of ROCKS) m(n, 'W', pal(c), {cat: 'Rocks & Gems', hard, rub, tex, hc: n === 'soapstone' ? .8 : .35, cap: n === 'soapstone' ? 4 : 1.5,
  hot: n === 'limestone' ? [825, 'quicklime'] : n === 'shale' ? [420, 'gravel', 'crude oil', .35] : n === 'rock salt' ? [801, 'molten salt'] : [1250, 'lava'], tags: 'stone', desc});
m('granite gravel', 'P', pal('#b49890'), {cat: 'Rocks & Gems', d: 22, sl: .45, hot: [1250, 'lava'], tex: 'speck', desc: 'Crushed granite.'});
m('marble chips', 'P', pal('#ece6de'), {cat: 'Rocks & Gems', d: 20, sl: .45, hot: [825, 'quicklime'], desc: 'Crushed marble.'});
m('chalk dust', 'P', pal('#fbfaf4', .6), {cat: 'Rocks & Gems', d: 8, sl: .3, desc: 'Squeaky white dust.'});
m('pumice stones', 'P', pal('#dcd4c4'), {cat: 'Rocks & Gems', d: 6, sl: .5, tex: 'dots', desc: 'Floating rocks.'});
for (const s of ['marble', 'limestone', 'chalk', 'marble chips', 'chalk dust', 'pink sand']) {
  rx('acid', s, '=', 'carbon dioxide', .08); rx('vinegar', s, '=', 'carbon dioxide', .03); rx('lemon juice', s, '=', 'carbon dioxide', .02);
}
rx('sandstone', 'water', 'sand', '=', .0003);
rx('rock salt', 'water', '=', 'brine', .001);
// sands
const SANDS = [
  ['red sand', '#d8784a', 16, .75, '', 'Desert sand full of iron.'],
  ['black sand', '#3e393c', 19, .7, 'magnetic', 'Volcanic sand. Magnets pull it.'],
  ['white sand', '#fbf5e6', 15, .8, 'sandy', 'Pure quartz sand. Makes the clearest glass.'],
  ['pink sand', '#f4b4aa', 14, .75, 'sandy', 'Sand made of crushed coral. Fizzes in acid.'],
  ['green sand', '#7e9e5a', 18, .7, 'sandy', 'Olivine sand from volcano beaches.'],
  ['moon dust', '#bcbcbc', 7, .9, '', 'Floats down super slowly like on the moon.'],
  ['silt', '#b0946e', 13, .95, 'soil', 'Ultra fine river dust. Flows almost like water.'],
];
for (const [n, c, d, sl, tags, desc] of SANDS) m(n, 'P', pal(c), {cat: 'Powders', d, sl, tags: tags + (n.includes('sand') ? ' sandy' : ''), visc: n === 'moon dust' ? .22 : 1,
  hot: n === 'black sand' ? [1150, 'lava'] : [1200, 'molten glass'], desc});
m('quicksand', 'L', pal('#c49c5e'), {cat: 'Powders', d: 14, sp: 1, visc: .04, tags: 'sandy', desc: 'Sand + water that swallows things very slowly.'});
rx('silt', 'water', 'mud', '=', .01);

// ---------------------------------------------------------------- gems
const GEMS = [
  ['diamond', '#eefcff', 'Hardest thing there is. But it burns at 900°!'],
  ['ruby', '#e2204e', 'Deep red gem.'], ['sapphire', '#2e52e6', 'Deep blue gem.'], ['emerald', '#22c468', 'Green gem.'],
  ['amethyst', '#9a4ae0', 'Purple quartz. Heat it to 450° and it turns into citrine (true!).'], ['citrine', '#f2b424', 'Golden quartz.'],
  ['topaz', '#62c8f4', 'Sky-blue gem.'], ['opal', '#e6f0f0', 'Shimmers rainbow colours.'], ['jade', '#4aa474', 'Smooth green stone.'],
  ['garnet', '#8e1c30', 'Dark red gem.'], ['aquamarine', '#7ae2de', 'Sea-coloured gem.'], ['peridot', '#a4d444', 'Lime-green gem from volcanoes.'],
  ['onyx', '#1e1e28', 'Glossy black stone.'], ['lapis', '#2a3ca8', 'Blue stone with gold flecks. Grind it and mix with oil for blue paint.'],
  ['turquoise', '#44d4c2', 'Sky-blue-green stone.'], ['moonstone', '#dce6fa', 'Glows softly like moonlight.'], ['rose quartz', '#f6bccc', 'Pale pink crystal.'],
  ['quartz', '#f6f6fa', 'Clear crystal.'], ['amber', '#f2a42a', 'Tree resin that hardened over a very long time.'],
];
for (const [n, c, desc] of GEMS) {
  const o = {cat: 'Rocks & Gems', hard: n === 'diamond' ? .99 : .9, rub: n === 'diamond' || n === 'lapis' ? n + ' dust' : n === 'amber' ? '' : 'glass shards', rs: n === 'opal' ? 'irid' : 'sparkle', tex: n === 'jade' || n === 'onyx' || n === 'turquoise' ? 'none' : 'crystal', tags: 'acidproof gem', desc, hc: .6};
  if (n === 'diamond') Object.assign(o, {ig: 900, bt: 300, bto: ['carbon dioxide', .6], bh: 1000});
  if (n === 'amethyst') o.hot = [450, 'citrine'];
  else if (n === 'amber') { o.hot = [250, 'resin']; o.ig = 300; o.bt = 200 }
  else o.hot = [1700, 'lava'];
  if (n === 'moonstone') Object.assign(o, {glow: '#c8d8ff', gstr: .3});
  if (n === 'lapis') o.tex = 'speck';
  m(n, 'W', pal(c), o);
  if (n === 'diamond' || n === 'lapis') m(n + ' dust', 'P', pal(mix(c, '#ffffff', .2)), {cat: 'Rocks & Gems', d: 20, sl: .5, rs: n === 'opal' ? 'irid' : 'sparkle', tags: 'acidproof', desc: 'Ground-up ' + n + '.', hot: [1700, 'lava'], ig: n === 'diamond' ? 900 : 1e9, bt: 60, bto: ['carbon dioxide', .5]});
}
rx('lapis dust', 'oil', 'blue paint', 'blue paint', .05);
// coloured glass: drop metal dust into molten glass (real glassmaker chemistry)
const GLASS = [['cobalt glass', '#2a4ad8', 'cobalt dust'], ['teal glass', '#2ac0b0', 'copper dust'], ['ruby glass', '#d8204a', 'gold dust'], ['bottle glass', '#3a9a4a', 'iron filings'],
  ['amber glass', '#e8a020', 'silver dust'], ['violet glass', '#8a4ad8', 'nickel dust'], ['emerald glass', '#20d070', 'chromium dust']];
for (const [n, c, dust] of GLASS) {
  m(n, 'W', pal(c), {cat: 'Solids', hard: .5, hc: .3, hot: [1150, 'molten ' + n], rub: 'glass shards', rs: 'glass', tags: 'glass', desc: 'Glass coloured with ' + dust.replace(' dust', '').replace(' filings', '') + '. Real glassmakers do this.'});
  m('molten ' + n, 'L', moltenPal(c), {cat: 'Solids', d: 24, sp: 1, visc: .08, t0: 1300, cold: [1000, n], rs: 'liquid', tags: 'glass', desc: 'Hot runny ' + n + '.'});
  rx('molten glass', dust, 'molten ' + n, 'molten ' + n, .08);
}

// ---------------------------------------------------------------- plants
const plantTags = 'organic plant';
m('stem', 'W', ['#8ae05a', '#5ab83a', '#4ca230', '#2e7020'], {cat: 'Plants', ig: 260, bt: 40, beh: 'plant', hot: [150, 'hay'], tags: plantTags + ' leaf', desc: 'Green plant stem.'});
m('leaves', 'W', ['#8ae05a', '#4cb03e', '#3e9a34', '#246a24'], {cat: 'Plants', ig: 250, bt: 50, beh: 'plant', hot: [120, 'dry leaves'], tags: plantTags + ' leaf', tex: 'cells', desc: 'Tree leaves. Dry up in heat.'});
m('dry leaves', 'P', ['#f0b04a', '#d8863a', '#c0702e', '#8a4a1e'], {cat: 'Plants', d: 2, sl: .5, visc: .4, ig: 200, bt: 25, bto: ['ash', .5], tags: 'organic', desc: 'Crunchy autumn leaves. Light as anything and burn fast.'});
m('grass', 'W', ['#a4f06a', '#62c844', '#50b03a', '#327a26'], {cat: 'Plants', fav: 1, ig: 230, bt: 20, beh: 'plant', hot: [100, 'hay'], tags: plantTags + ' leaf', desc: 'Spreads across dirt by itself.'});
m('hay', 'P', ['#f6e08a', '#e2c45a', '#d0ae48', '#a8862e'], {cat: 'Plants', d: 3, sl: .2, ig: 200, bt: 25, bto: ['ash', .4], tags: 'organic', desc: 'Dry grass. Very burnable.'});
m('moss', 'W', ['#8ac05a', '#5a9a3a', '#4a8a30', '#2e5e20'], {cat: 'Plants', ig: 280, bt: 30, beh: 'creep', p: {on: 'stone', wet: 1, pr: .0015}, hot: [90, 'hay'], tex: 'cells', tags: plantTags + ' leaf', desc: 'Slowly creeps over wet stone and brick.'});
m('algae', 'L', ['#7ad06a', '#3a9a4a', '#308a40', '#1e5e2c'], {cat: 'Plants', d: 10.05, sp: 2, visc: .3, beh: 'creep', p: {on: 'water', pr: .001, max: 3}, hot: [80, 'water'], tags: plantTags + ' fishfood water', desc: 'Green gunk that grows in water. Fish eat it.'});
m('vine', 'W', ['#6ac84a', '#3e9a34', '#348a2c', '#20601e'], {cat: 'Plants', ig: 260, bt: 40, beh: 'plant', hot: [130, 'hay'], tags: plantTags + ' leaf', desc: 'Climbs up walls and hangs off ceilings.'});
m('melon vine', 'W', ['#7ad05a', '#4aa83a', '#3e9430', '#286a20'], {cat: 'Plants', ig: 260, bt: 40, beh: 'plant', hot: [130, 'hay'], tags: plantTags + ' leaf', desc: 'Crawls along the ground growing melons or pumpkins.'});
const woods = [['pine wood', '#a87a52'], ['birch wood', '#ece6da'], ['palm trunk', '#b8945e'], ['cherry wood', '#a8503a'], ['bamboo', '#b8d85a'], ['corn stalk', '#a8c85a'], ['mushroom stem', '#f2e8d8'], ['cactus', '#5aa84a']];
for (const [n, c] of woods) m(n, 'W', pal(c), {cat: 'Plants', ig: n === 'cactus' ? 400 : 290, bt: n === 'cactus' ? 60 : 200, beh: 'plant', bto: ['charcoal', .25, 'ash', .3],
  tex: n === 'birch wood' ? 'birch' : n === 'bamboo' || n === 'palm trunk' ? 'rings' : n === 'cactus' ? 'spines' : 'grain', tags: 'organic wood plant', rub: n === 'cactus' || n === 'mushroom stem' ? '' : 'sawdust', desc: n === 'cactus' ? 'Spiky, full of water, only grows on sand.' : n[0].toUpperCase() + n.slice(1) + '.'});
const leafy = [['pine needles', '#2e7a4a'], ['birch leaves', '#b4d85a'], ['maple leaves', '#e2502a'], ['palm fronds', '#5ac04a'], ['blossom', '#ffb4d0'], ['kelp', '#5a8a2e'], ['lily pad', '#4ab04a'], ['wheat', '#e8c860'], ['bush leaves', '#3e8a3a']];
for (const [n, c] of leafy) m(n, n === 'lily pad' ? 'P' : 'W', pal(c), {cat: 'Plants', ig: n === 'kelp' || n === 'lily pad' ? 1e9 : 240, bt: 40, beh: 'plant', d: 9, sl: 0, tex: n === 'wheat' ? 'stripes' : 'cells',
  hot: n === 'kelp' || n === 'lily pad' ? [90, 'hay'] : [120, 'dry leaves'], rub: n === 'wheat' ? 'flour' : '', tags: plantTags + ' leaf' + (n === 'kelp' ? ' fishfood' : '') + (n === 'blossom' ? ' flower' : ''),
  desc: n === 'wheat' ? 'Golden wheat. Grind it into flour.' : n === 'blossom' ? 'Pink flowers. Petals drift off in the wind.' : n[0].toUpperCase() + n.slice(1) + '.'});
m('petals', 'P', ['#ffe0ec', '#ffb4d0', '#f49cbc', '#d47a9c'], {cat: 'Plants', d: 1.5, sl: .8, visc: .2, life: [600, 1200, ''], ig: 200, bt: 10, tags: 'organic', desc: 'Drifting flower petals.'});
const flowers = [['rose', '#e8283e', 'cross'], ['tulip', '#ff6a2a', 'cup'], ['daisy', '#ffffff', 'ring'], ['bluebell', '#5a6aff', 'bell'], ['violet', '#9a3ae0', 'cross'], ['marigold', '#ffb41a', 'ball'], ['lavender', '#b48aff', 'spike'], ['sunflower', '#ffd21a', 'sun'], ['water lily', '#ffd0e6', 'cup'], ['cactus flower', '#ff5ab4', 'dot'], ['mushroom cap', '#e2302a', 'cap'], ['glowshroom', '#4ad8ff', 'cap']];
const RANDOM_FLOWERS = ['rose', 'tulip', 'daisy', 'bluebell', 'violet', 'marigold', 'lavender'];
for (const [n, c, shape] of flowers) m(n, 'W', pal(c), {cat: 'Plants', ig: 230, bt: 25, tags: 'organic flower plant', tex: n === 'mushroom cap' ? 'spots' : n === 'sunflower' ? 'seedy' : 'none',
  glow: n === 'glowshroom' ? '#4ad8ff' : '', gstr: .55, hot: [120, 'dry leaves'], beh: 'emit', p: n.includes('mush') || n === 'glowshroom' ? {m: n === 'glowshroom' ? 'glow spores' : 'spores', pr: .0008, shape} : {m: 'pollen', pr: .0004, shape},
  desc: n === 'glowshroom' ? 'Glowing blue mushroom.' : n === 'mushroom cap' ? 'Red spotty mushroom. Puffs spores.' : 'A ' + n + '. Bees love it.'});
m('pollen', 'G', ['#fff6a8', '#ffe45a', '#f6d04a', '#d8b030'], {cat: 'Plants', d: .98, ga: .6, life: [300, 700, ''], visc: .4, desc: 'Yellow flower dust floating around.'});
m('spores', 'G', ['#f0e0c8', '#d8c4a4', '#c4ae8c', '#a48c6a'], {cat: 'Plants', d: .99, ga: .5, life: [300, 600, ''], visc: .4, beh: 'spore', p: {sp: 'mushroom'}, desc: 'Mushroom dust. Lands on wood or dirt and grows new mushrooms.'});
m('glow spores', 'G', ['#c8f8ff', '#7ae0ff', '#5ac8f0', '#3aa0d0'], {cat: 'Plants', d: .99, ga: .5, life: [300, 600, ''], visc: .4, beh: 'spore', p: {sp: 'glowshroom'}, glow: '#6ae0ff', gstr: .4, desc: 'Glowing spores. Grow glowshrooms.'});
// seeds -> species. h = height, cr = crown size, crown = shape, soil = where it sprouts
const SEEDS = [
  ['acorn', '#a8743a', 'oak', {stem: 'wood', leaf: 'leaves', h: [12, 20], thick: 1, branch: .07, crown: 'blob', cr: [6, 9]}],
  ['pine cone', '#8a5a32', 'pine', {stem: 'pine wood', leaf: 'pine needles', h: [16, 28], crown: 'cone', cr: [6, 8]}],
  ['birch seed', '#c8b48a', 'birch', {stem: 'birch wood', leaf: 'birch leaves', h: [14, 22], branch: .05, crown: 'blob', cr: [4, 6]}],
  ['maple seed', '#c88a4a', 'maple', {stem: 'wood', leaf: 'maple leaves', h: [10, 16], thick: 1, branch: .08, crown: 'blob', cr: [6, 8]}],
  ['coconut', '#7a5232', 'palm', {stem: 'palm trunk', leaf: 'palm fronds', h: [12, 20], crown: 'fan', cr: [5, 7], soil: 'sand', fruit: 'coconut', fp: .3}],
  ['cherry pit', '#c86a5a', 'cherry tree', {stem: 'cherry wood', leaf: 'blossom', h: [8, 13], branch: .1, crown: 'blob', cr: [5, 7], fruit: 'cherry', fp: .05, petals: 1}],
  ['apple seed', '#5a3a22', 'apple tree', {stem: 'wood', leaf: 'leaves', h: [8, 12], branch: .08, crown: 'blob', cr: [5, 7], fruit: 'apple', fp: .06}],
  ['orange seed', '#e8d8a8', 'orange tree', {stem: 'wood', leaf: 'leaves', h: [7, 11], branch: .06, crown: 'blob', cr: [5, 6], fruit: 'orange', fp: .07}],
  ['lemon seed', '#f0e6b0', 'lemon tree', {stem: 'wood', leaf: 'leaves', h: [7, 10], branch: .06, crown: 'blob', cr: [4, 6], fruit: 'lemon', fp: .07}],
  ['banana sprout', '#9ad05a', 'banana plant', {stem: 'palm trunk', leaf: 'palm fronds', h: [6, 10], crown: 'fan', cr: [4, 5], fruit: 'banana', fp: .25}],
  ['strawberry seeds', '#e84a4a', 'strawberry', {stem: 'stem', leaf: 'bush leaves', h: [1, 2], crown: 'bush', cr: [2, 3], fruit: 'strawberry', fp: .2}],
  ['blueberry seeds', '#5a5ab0', 'blueberry', {stem: 'stem', leaf: 'bush leaves', h: [2, 3], crown: 'bush', cr: [3, 4], fruit: 'blueberry', fp: .2}],
  ['tomato seeds', '#e8d07a', 'tomato', {stem: 'stem', leaf: 'bush leaves', h: [3, 5], crown: 'bush', cr: [2, 4], fruit: 'tomato', fp: .18}],
  ['pineapple top', '#5aa83a', 'pineapple', {stem: 'stem', leaf: 'bush leaves', h: [1, 2], crown: 'spiky', cr: [3, 4], fruit: 'pineapple', fp: 1}],
  ['grape seeds', '#6a3a5a', 'grape vine', {stem: 'vine', leaf: 'vine', h: [30, 60], crown: 'none', climb: 1, fruit: 'grape', fp: .06}],
  ['watermelon seeds', '#2a2a2a', 'watermelon', {stem: 'melon vine', leaf: 'melon vine', h: [10, 20], crown: 'none', crawl: 1, fruit: 'watermelon', fp: .1}],
  ['pumpkin seeds', '#f2e2b0', 'pumpkin', {stem: 'melon vine', leaf: 'melon vine', h: [10, 18], crown: 'none', crawl: 1, fruit: 'pumpkin', fp: .1}],
  ['corn seed', '#ffd84a', 'corn', {stem: 'corn stalk', leaf: 'bush leaves', h: [8, 13], crown: 'none', fruit: 'corn cob', side: .18}],
  ['wheat seed', '#e8c060', 'wheat', {stem: 'wheat', leaf: 'wheat', h: [4, 7], crown: 'none', spread: .004}],
  ['sunflower seed', '#4a3a2a', 'sunflower', {stem: 'stem', leaf: 'bush leaves', h: [9, 15], crown: 'head', head: 'sunflower', side: .08}],
  ['carrot seed', '#d8b48a', 'carrot', {stem: 'bush leaves', leaf: 'bush leaves', h: [2, 3], crown: 'none', root: 'carrot', rl: [3, 5]}],
  ['seed potato', '#c8a46a', 'potato', {stem: 'bush leaves', leaf: 'bush leaves', h: [2, 4], crown: 'none', root: 'potato', rl: [2, 4], rblob: 1}],
  ['cactus seed', '#7ab04a', 'cactus', {stem: 'cactus', leaf: 'cactus', h: [5, 11], crown: 'cactus', head: 'cactus flower', soil: 'sand'}],
  ['bamboo shoot', '#c8e07a', 'bamboo', {stem: 'bamboo', leaf: 'bush leaves', h: [20, 40], crown: 'none', side: .05, rate: 3}],
  ['kelp seed', '#6a8a3a', 'kelp', {stem: 'kelp', leaf: 'kelp', h: [8, 22], crown: 'none', soil: 'underwater', wavy: 1}],
  ['lily seed', '#5a9a4a', 'lily', {stem: 'lily pad', leaf: 'lily pad', h: [0, 0], crown: 'lily', head: 'water lily', soil: 'surface'}],
  ['mushroom spores', '#d8c4a4', 'mushroom', {stem: 'mushroom stem', leaf: 'mushroom cap', h: [2, 4], crown: 'cap', head: 'mushroom cap', cr: [2, 4], soil: 'damp'}],
  ['glowshroom spores', '#7ae0ff', 'glowshroom', {stem: 'mushroom stem', leaf: 'glowshroom', h: [2, 5], crown: 'cap', head: 'glowshroom', cr: [2, 3], soil: 'damp'}],
  ['flower seeds', '#8a6a4a', 'flower', {stem: 'stem', leaf: 'bush leaves', h: [3, 7], crown: 'head', head: 'random'}],
  ['grass seed', '#b4d87a', 'grass', {stem: 'grass', leaf: 'grass', h: [1, 4], crown: 'none', spread: .006}],
];
for (const [n, c, s, o] of SEEDS) {
  sp(s, o);
  if (n === 'coconut') continue; // coconut is also the fruit (made in food)
  m(n, 'P', pal(c), {cat: 'Plants', fav: n === 'acorn' || n === 'flower seeds' || n === 'grass seed' ? 1 : 0, d: n.includes('spores') ? 1.2 : n === 'lily seed' ? 9 : n === 'maple seed' ? 2 : 12, sl: .4,
    visc: n === 'maple seed' || n.includes('spores') ? .3 : 1, beh: 'seed', p: {sp: s}, ig: 250, bt: 15, tags: 'organic seed', hot: [120, 'ash'],
    desc: 'Plant it on ' + (o.soil === 'sand' ? 'sand' : o.soil === 'underwater' ? 'the bottom of water' : o.soil === 'surface' ? 'water (it floats)' : o.soil === 'damp' ? 'wood or damp dirt' : 'dirt or soil') + ' to grow ' + (s === 'flower' ? 'flowers' : s.match(/tree|vine|plant|wheat|corn|grass|kelp|bamboo/) ? s : 'a ' + s) + '.'});
}

// ---------------------------------------------------------------- critters
// hab: walk / dig / fly / swim / climb. eat = tags they eat.
const CRITTERS = [
  ['ant', ['#3a2a2a', '#1e1414'], {hab: 'walk', spd: .5, eat: 'sweet', dig: 'soil sandy', breed: 40}, 'Digs tunnels and loves anything sweet.'],
  ['termite', ['#f0dca8', '#c8a874'], {hab: 'walk', spd: .4, eat: 'wood', trail: 'sawdust', tp: .3, dig: 'wood', breed: 60}, 'Chews through wood and leaves sawdust.'],
  ['worm', ['#f08a8a', '#d06a6a'], {hab: 'dig', spd: .25, eat: 'rot leaf', dig: 'soil', trail: 'rich soil', tp: .02, breed: 80}, 'Wiggles through dirt making rich soil.'],
  ['fish', ['#ffa84a', '#ff6a2a'], {hab: 'swim', spd: .6, eat: 'fishfood bug', breed: 50, air: 1, cooked: 'cooked fish'}, 'Swims in water. Eats algae, kelp and bugs. Can not breathe air.'],
  ['bee', ['#ffd83a', '#2a2a2a'], {hab: 'fly', spd: .7, seek: 'flower', bee: 1, bug: 1}, 'Visits flowers and makes honey and honeycomb.'],
  ['firefly', ['#f6ff7a', '#4a4a2a'], {hab: 'fly', spd: .35, glow: 1, bug: 1, breed: 0}, 'Blinks in the dark.'],
  ['butterfly', ['#ff7ad0', '#7ac8ff'], {hab: 'fly', spd: .45, seek: 'flower', bug: 1}, 'Flutters to flowers.'],
  ['moth', ['#d8c8a8', '#a8946e'], {hab: 'fly', spd: .5, seek: 'light', bug: 1}, 'Flies straight into anything glowing. Even fire. Oops.'],
  ['bird', ['#6ab4ff', '#e8f0ff'], {hab: 'fly', spd: .9, eat: 'seed bug', drop: 'seed', breed: 70, bones: 1}, 'Eats seeds and bugs, and drops seeds around so plants spread.'],
  ['frog', ['#6ae04a', '#2e8a2a'], {hab: 'walk', spd: .3, eat: 'bug', hop: 1, swim: 1, spawn: 'frogspawn', breed: 50, bones: 1}, 'Hops around, swims, snaps up bugs, lays frogspawn in water.'],
  ['tadpole', ['#4a4a3a', '#2a2a22'], {hab: 'swim', spd: .4, eat: 'fishfood', air: 1, grow: 'frog'}, 'Baby frog. Grows legs after a while.'],
  ['snail', ['#d8a86a', '#a87a4a'], {hab: 'climb', spd: .05, eat: 'leaf', trail: 'snail slime', tp: .2, breed: 120}, 'Slow. Leaves a slimy trail and munches leaves.'],
  ['spider', ['#4a3a3a', '#2a1e1e'], {hab: 'climb', spd: .4, eat: 'bug', trail: 'web', tp: .04, breed: 0}, 'Spins webs that trap flying bugs.'],
  ['crab', ['#ff6a4a', '#c8402a'], {hab: 'walk', spd: .3, eat: 'fishfood', swim: 1, sand: 1, cooked: 'cooked crab'}, 'Scuttles along the sand, happy underwater too.'],
  ['jellyfish', ['#ffb4f0', '#d87ad0'], {hab: 'swim', spd: .15, glow: 1, air: 1, sting: 1}, 'Drifts and glows. Stings fish.'],
  ['mole', ['#5a4a4a', '#3a2e2e'], {hab: 'dig', spd: .5, eat: 'worm bug', dig: 'soil sandy', bones: 1}, 'Digs fast and eats worms.'],
  ['caterpillar', ['#8ae04a', '#ffd83a'], {hab: 'climb', spd: .08, eat: 'leaf', cocoon: 25}, 'Eats leaves until it is full, then makes a cocoon.'],
  ['fly', ['#4a5a6a', '#2a323a'], {hab: 'fly', spd: .8, eat: 'rot', bug: 1, breed: 30}, 'Buzzes around rotten stuff.'],
  ['mouse', ['#a8a0a0', '#7a7272'], {hab: 'walk', spd: .45, eat: 'food seed', breed: 60, bones: 1}, 'Sneaks around eating cheese, bread and seeds.'],
  ['ladybug', ['#e82a2a', '#2a2a2a'], {hab: 'climb', spd: .25, eat: 'bug', bug: 1}, 'Red with black spots. Walks on plants.'],
];
for (const [n, c, o, desc] of CRITTERS) {
  m(n, 'P', [c[0], c[0], c[1], c[1]], {cat: 'Critters', fav: n === 'ant' || n === 'fish' || n === 'bee' ? 1 : 0, d: o.hab === 'fly' ? 1 : n === 'fish' || n === 'tadpole' || n === 'jellyfish' ? 10 : 12, beh: 'critter', p: o, rs: 'bug',
    ig: 120, bt: 8, bto: [o.bones ? 'bones' : 'remains', .8], tags: 'creature organic' + (o.bug ? ' bug' : '') + (n === 'worm' ? ' fishfood worm' : ''), glow: o.glow ? c[0] : '', gstr: .7, desc});
}
m('remains', 'P', ['#a8846a', '#8a6a52', '#765a44', '#56402e'], {cat: 'Critters', d: 10, sl: .3, life: [3000, 5000, 'rot'], ig: 250, bt: 20, tags: 'organic', desc: 'What is left of a critter. Rots after a while.'});
m('bones', 'P', ['#fffaf0', '#ece4d4', '#dcd2be', '#b4a890'], {cat: 'Critters', d: 18, sl: .3, hot: [900, 'ash'], tags: 'organic', desc: 'Bones. Made of calcium.'});
m('rot', 'P', ['#8a8a4a', '#6a6a34', '#5a5a2c', '#3e3e1e'], {cat: 'Critters', d: 9, sl: .15, beh: 'emit', p: {m: 'fly', pr: .0006, gas: 'methane', gp: .001}, tags: 'organic rot', desc: 'Old rotten stuff. Flies love it, worms turn it into soil.'});
m('frogspawn', 'P', ['#e6f0e6', '#c8dcc8', '#2a3a2a', '#1a241a'], {cat: 'Critters', d: 10.2, sl: .2, life: [600, 1000, 'tadpole'], tex: 'dots', desc: 'Frog eggs. Hatch into tadpoles.'});
m('cocoon', 'W', ['#e6dcb4', '#c8b48a', '#b4a07a', '#8a7a5a'], {cat: 'Critters', life: [700, 1100, 'butterfly'], tex: 'stripes', ig: 200, bt: 10, desc: 'A caterpillar inside, turning into a butterfly.'});
m('web', 'W', ['#ffffff', '#e6e6ee', '#d4d4de', '#c0c0cc'], {cat: 'Critters', ig: 180, bt: 4, rs: 'gas', ga: .55, tags: 'sticky', desc: 'Sticky web. Flying bugs get caught in it.'});
m('honeycomb', 'W', ['#ffd86a', '#f2b42a', '#dc9a1e', '#a87010'], {cat: 'Critters', hot: [64, 'honey', 'melted wax', .4], tex: 'hex', ig: 240, bt: 120, tags: 'food sweet', desc: 'Wax cells full of honey. Melt it for honey + wax.'});
m('snail slime', 'W', ['#e6fff0', '#c8f0dc', '#b4e0c8', '#94c4ac'], {cat: 'Critters', life: [500, 900, ''], rs: 'gas', ga: .5, desc: 'Shiny slime trail.'});
m('feather', 'P', ['#ffffff', '#eef4ff', '#d8e4f6', '#b8c8e4'], {cat: 'Critters', d: 1.1, sl: .9, visc: .12, ig: 200, bt: 6, desc: 'Floats down soooo slowly.'});

// ---------------------------------------------------------------- fruit & veg
// fruit, colour, juice colour, frozen name, cooked name, made by
const FRUITS = [
  ['apple', '#e0413a', '#f2d27a', 'apple ice pop', 'apple sauce'], ['orange', '#ff9a2a', '#ffb43a', 'orange ice pop', 'marmalade'],
  ['lemon', '#ffe23a', '#fff4a8', 'lemon sorbet', 'lemon curd'],
  ['cherry', '#c8102e', '#a01430', 'cherry ice pop', 'cherry jam'], ['banana', '#ffe46a', '#fff2b8', 'banana ice cream', 'banana bread', 'banana smoothie'],
  ['strawberry', '#f0283e', '#ff6a7a', 'strawberry ice pop', 'strawberry jam'], ['blueberry', '#4a4ac0', '#7a5ac8', 'blueberry ice pop', 'blueberry jam'],
  ['grape', '#8a3ab0', '#7a2a8a', 'grape slushie', 'grape jelly'], ['watermelon', '#2e9a3a', '#ff5a6a', 'watermelon slushie', 'watermelon syrup'],
  ['pineapple', '#f0c03a', '#fff07a', 'pineapple ice pop', 'pineapple jam'], ['tomato', '#e8302a', '#e8402e', 'tomato ice', 'ketchup'],
  ['coconut', '#7a5232', '#f4f4ee', 'coconut ice', 'coconut cream', 'coconut water'],
];
for (const [n, c, j, frozen, cooked, jn] of FRUITS) {
  const juice = jn || n + ' juice';
  m(n, 'P', pal(c), {cat: 'Food', d: n === 'coconut' ? 14 : 11, sl: n === 'grape' || n === 'blueberry' || n === 'cherry' ? .7 : .35, rub: juice, hot: [280, 'charcoal'], life: n === 'coconut' ? 0 : [8000, 14000, 'rot'],
    beh: n === 'coconut' ? 'seed' : '', p: {sp: 'palm'}, tags: 'food organic sweet', tex: n === 'watermelon' ? 'stripes' : n === 'pineapple' ? 'hex' : 'none',
    desc: 'Grows on plants (see Plants). Put it in the grinder or blow it up for ' + juice + '.' + (n === 'coconut' ? ' Plant it on sand for a palm tree.' : '')});
  m(juice, 'L', pal(j), {cat: 'Food', d: 10.4, sp: 4, cap: 3.5, cold: [-3, frozen], hot: [101, 'steam', cooked, .3], tags: 'water food sweet' + (n === 'lemon' ? ' weakacid' : ''),
    desc: 'Freeze it for ' + frozen + ', boil it down for ' + cooked + '.'});
  m(frozen, 'W', icy(j), {cat: 'Food', t0: -10, hot: [2, juice], tex: 'stripes', tags: 'food cold sweet', desc: 'Frozen ' + juice + '.'});
  m(cooked, cooked === 'banana bread' ? 'P' : 'L', pal(mix(j, '#5a2a10', .3)), {cat: 'Food', d: 13, sp: 1, sl: .2, visc: .1, hot: [300, 'charcoal'], tags: 'food sweet', desc: 'Boiled-down ' + juice + '.'});
}
rx('lemon juice', 'baking soda', 'foam', 'carbon dioxide', .15);
rx('lemon juice', 'sugar water', 'lemonade', 'lemonade', .05); rx('lemon juice', 'sugar', 'lemonade', '', .05);
m('lemonade', 'L', pal('#fff8b0'), {cat: 'Food', d: 10.5, sp: 4, cap: 4, cold: [-3, 'lemon sorbet'], hot: [101, 'steam', 'lemon curd', .3], tags: 'water food sweet', desc: 'Lemon juice + sugar. Classic.'});
rx('banana', 'milk', 'banana smoothie', 'banana smoothie', .05);
rx('strawberry', 'milk', 'milkshake', 'milkshake', .05);
m('milkshake', 'L', pal('#ffc0d0'), {cat: 'Food', d: 11, sp: 2, visc: .3, cold: [-4, 'ice cream'], tags: 'food sweet', desc: 'Strawberry + milk.'});
// veg
m('pumpkin', 'P', ['#ffb45a', '#ff8a1a', '#e8740f', '#a8500a'], {cat: 'Food', d: 12, sl: .15, rub: 'pumpkin mash', hot: [180, 'roast pumpkin'], tex: 'stripes', tags: 'food organic', desc: 'Big orange veg. Roast it.'});
m('pumpkin mash', 'L', pal('#f09a3a'), {cat: 'Food', d: 12, sp: 1, visc: .12, hot: [120, 'pumpkin soup'], tags: 'food', desc: 'Squashed pumpkin.'});
m('roast pumpkin', 'P', pal('#c8661a'), {cat: 'Food', d: 12, sl: .2, hot: [300, 'charcoal'], tags: 'food', desc: 'Toasty.'});
m('pumpkin soup', 'L', pal('#f0a040'), {cat: 'Food', d: 10.5, sp: 3, cap: 3, hot: [105, 'steam', 'pumpkin mash', .3], tags: 'water food', desc: 'Warm soup.'});
m('corn cob', 'P', ['#fff07a', '#ffd83a', '#f0c02a', '#c89a1a'], {cat: 'Food', d: 11, sl: .2, hot: [180, 'popcorn'], jumpHot: 1, rub: 'popcorn kernel', tex: 'seedy', tags: 'food seed', desc: 'Heat it and it pops into popcorn!'});
m('carrot', 'P', ['#ffa84a', '#ff7a1a', '#e8680f', '#a84a0a'], {cat: 'Food', d: 11, sl: .2, rub: 'carrot juice', tags: 'food organic', desc: 'Grows down into the dirt.'});
rx('carrot', 'water', '=', 'carrot soup', .01, {minT: 90});
m('carrot juice', 'L', pal('#ff9a3a'), {cat: 'Food', d: 10.4, sp: 4, cap: 4, hot: [101, 'steam', 'carrot soup', .3], cold: [-3, 'ice'], tags: 'water food', desc: 'Orange and healthy.'});
m('carrot soup', 'L', pal('#f08a2a'), {cat: 'Food', d: 10.6, sp: 3, cap: 3.5, hot: [105, 'steam', 'mashed potato', .1], tags: 'water food', desc: 'Carrots boiled in water.'});
m('potato', 'P', ['#e6c48a', '#c8a064', '#b48c54', '#8a6a3a'], {cat: 'Food', d: 11, sl: .25, rub: 'mashed potato', hot: [200, 'baked potato'], tags: 'food organic', desc: 'Grows under the dirt. Drop in hot oil for fries!'});
rx('potato', 'oil', 'fries', '=', .03, {minT: 150}); rx('potato', 'olive oil', 'fries', '=', .03, {minT: 150});
m('fries', 'P', ['#fff0a0', '#ffd860', '#f0c048', '#c89a30'], {cat: 'Food', d: 8, sl: .3, hot: [320, 'charcoal'], tex: 'stripes', tags: 'food', desc: 'Potato + hot oil (150°+).'});
m('mashed potato', 'P', pal('#f8ecc8'), {cat: 'Food', d: 12, sl: .05, hot: [300, 'charcoal'], tags: 'food', desc: 'Mushed potato.'});
m('baked potato', 'P', pal('#b4844a'), {cat: 'Food', d: 11, sl: .2, hot: [320, 'charcoal'], tags: 'food', desc: 'Baked in heat.'});

// ---------------------------------------------------------------- kitchen
const F = 'Food';
m('flour', 'P', ['#ffffff', '#f8f4ec', '#ece6da', '#d4ccbc'], {cat: F, d: 6, sl: .35, ig: 400, bt: 4, boom: [2, .3], tags: 'food', desc: 'Ground wheat. Add water for dough, milk for batter.'});
rx('flour', 'water', 'dough', '', .04); rx('flour', 'milk', 'batter', '', .05); rx('flour', 'egg yolk', 'batter', '', .05);
m('dough', 'P', ['#fff0d0', '#f2dcb0', '#e4ca98', '#c4a878'], {cat: F, d: 12, sl: .05, hot: [180, 'bread'], tags: 'food', desc: 'Bake at 180° for bread. Yeast makes it puff up.'});
rx('dough', 'yeast', 'dough', 'dough', .02); rx('dough', 'sugar', 'cookie dough', '', .05);
m('bread', 'P', ['#f2c07a', '#dca05a', '#c88a44', '#9a6630'], {cat: F, d: 5, sl: .1, hot: [260, 'toast'], tex: 'speck', tags: 'food', desc: 'Toast it at 260°.'});
m('toast', 'P', ['#d88a3a', '#b8682a', '#a05a22', '#6e3a14'], {cat: F, d: 5, sl: .1, hot: [340, 'charcoal'], tex: 'speck', tags: 'food', desc: 'Crunchy. Keep heating and it turns to charcoal.'});
m('batter', 'L', ['#fff6d0', '#f6e2a4', '#ead08a', '#cab06a'], {cat: F, d: 12, sp: 1, visc: .15, hot: [170, 'cake'], tags: 'food', desc: 'Bake it for cake.'});
m('cake', 'P', ['#fff0c8', '#ffd890', '#f0c478', '#c8a058'], {cat: F, d: 5, sl: .05, hot: [300, 'charcoal'], tex: 'speck', tags: 'food sweet', desc: 'Fluffy cake.'});
m('cookie dough', 'P', ['#f6dca0', '#e2c080', '#d0aa68', '#a8844a'], {cat: F, d: 12, sl: .05, hot: [175, 'cookie'], tex: 'speck', tags: 'food sweet', desc: 'Bake for cookies.'});
m('cookie', 'P', ['#e8a85a', '#c8863a', '#b0742e', '#7a4e1a'], {cat: F, d: 8, sl: .3, hot: [300, 'charcoal'], tex: 'dots', tags: 'food sweet', desc: 'Choc chip cookie.'});
m('egg', 'P', ['#fffaf0', '#f4ecdc', '#e4d8c4', '#c4b498'], {cat: F, fav: 1, d: 11, sl: .6, beh: 'egg', rub: 'egg yolk', hot: [70, 'fried egg'], tags: 'food', desc: 'Keep it warm (30-45°) for a while and a bird hatches. Hotter and you get a fried egg.'});
m('egg yolk', 'L', ['#fff0a0', '#ffd23a', '#f6bc2a', '#d09a1a'], {cat: F, d: 10.4, sp: 1, visc: .3, hot: [70, 'fried egg'], tags: 'food', desc: 'Raw egg. Fry it. Mix with oil for mayo.'});
rx('egg yolk', 'oil', 'mayo', 'mayo', .05); rx('egg yolk', 'olive oil', 'mayo', 'mayo', .05);
m('fried egg', 'P', ['#ffffff', '#fff8e6', '#ffd23a', '#e8a81a'], {cat: F, d: 9, sl: .1, hot: [300, 'charcoal'], tex: 'spots', tags: 'food', desc: 'Sunny side up.'});
m('mayo', 'L', pal('#fff6dc'), {cat: F, d: 9.5, sp: 1, visc: .12, tags: 'food', desc: 'Egg + oil whipped together.'});
m('rice', 'P', ['#ffffff', '#f6f4ee', '#e8e4da', '#ccc6b6'], {cat: F, d: 12, sl: .7, tags: 'food seed', desc: 'Drop it in boiling water to cook it.'});
rx('rice', 'water', 'cooked rice', '', .03, {minT: 90});
m('cooked rice', 'P', pal('#fbfaf6', .6), {cat: F, d: 11, sl: .1, hot: [280, 'charcoal'], tags: 'food', desc: 'Fluffy rice.'});
m('pasta', 'P', ['#fff0a8', '#f6dc7a', '#e8c862', '#c8a444'], {cat: F, d: 12, sl: .4, tex: 'stripes', tags: 'food', desc: 'Dry pasta. Boil it.'});
rx('pasta', 'water', 'cooked pasta', '', .03, {minT: 90});
m('cooked pasta', 'P', pal('#fff4c4', .6), {cat: F, d: 11, sl: .05, tex: 'stripes', tags: 'food', desc: 'Squishy noodles.'});
m('popcorn kernel', 'P', ['#fff07a', '#ffd23a', '#e8b82a', '#b88a1a'], {cat: F, d: 12, sl: .7, hot: [180, 'popcorn'], jumpHot: 1, tags: 'food seed', desc: 'Pops into popcorn at 180°. Pop pop pop.'});
m('popcorn', 'P', ['#ffffff', '#fff8e0', '#f6e6b8', '#e0c88a'], {cat: F, d: 2, sl: .5, ig: 300, bt: 15, tex: 'cells', tags: 'food', desc: 'Fluffy popped corn.'});
m('butter', 'W', ['#fff4b4', '#ffe484', '#f6d468', '#d8b44a'], {cat: F, hot: [35, 'melted butter'], tags: 'food', desc: 'Melts at 35°.'});
m('melted butter', 'L', pal('#ffd85a'), {cat: F, d: 9, sp: 3, visc: .5, cold: [30, 'butter'], ig: 250, bt: 60, tags: 'food oily', desc: 'Runny butter.'});
m('cheese', 'W', ['#fff07a', '#ffd23a', '#f0bc2a', '#c8961a'], {cat: F, hot: [60, 'melted cheese'], tex: 'dots', tags: 'food', desc: 'Holey cheese. Mice love it. Melts at 60°.'});
m('melted cheese', 'L', pal('#ffc81a'), {cat: F, d: 11, sp: 1, visc: .1, cold: [40, 'cheese'], hot: [300, 'charcoal'], tags: 'food', desc: 'Stretchy and gooey.'});
m('chocolate', 'W', ['#a8683a', '#7a4426', '#68381e', '#422212'], {cat: F, fav: 1, hot: [34, 'melted chocolate'], tex: 'block', rub: 'cocoa powder', tags: 'food sweet', desc: 'Melts at 34°.'});
m('melted chocolate', 'L', pal('#6e3a1e'), {cat: F, d: 12, sp: 1, visc: .12, cold: [28, 'chocolate'], hot: [280, 'charcoal'], tags: 'food sweet', desc: 'Liquid chocolate.'});
m('cocoa powder', 'P', pal('#7a4a2e'), {cat: F, d: 6, sl: .4, tags: 'food', desc: 'Mix into milk for chocolate milk.'});
m('milk', 'L', ['#ffffff', '#f6f6f2', '#eaeae4', '#d4d4cc'], {cat: F, fav: 1, d: 10.3, sp: 4, cap: 4, cold: [-1, 'frozen milk'], hot: [100, 'steam', 'cheese', .15], tags: 'water food', desc: 'Lemon or vinegar curdles it into cheese.'});
rx('milk', 'cocoa powder', 'chocolate milk', '', .05); rx('milk', 'lemon juice', 'cheese', '=', .03); rx('milk', 'vinegar', 'cheese', '=', .03);
m('frozen milk', 'W', icy('#ffffff'), {cat: F, t0: -8, hot: [1, 'milk'], tags: 'food cold', desc: 'Milk ice.'});
m('chocolate milk', 'L', pal('#a8704a'), {cat: F, d: 10.4, sp: 4, cap: 4, cold: [-2, 'ice cream'], hot: [100, 'steam', 'cocoa powder', .2], tags: 'water food sweet', desc: 'Freeze it for ice cream.'});
m('ice cream', 'P', ['#fff4f0', '#ffd8e0', '#f6c4d0', '#d8a0b0'], {cat: F, d: 8, sl: .05, t0: -10, hot: [3, 'melted ice cream'], tags: 'food sweet cold', desc: 'Melts into a puddle at 3°.'});
m('melted ice cream', 'L', pal('#ffe0e8'), {cat: F, d: 10.6, sp: 3, cold: [-4, 'ice cream'], tags: 'food sweet', desc: 'Sad puddle.'});
m('marshmallow', 'P', ['#ffffff', '#fff4f8', '#f6e4ec', '#e0c8d4'], {cat: F, d: 3, sl: .2, hot: [150, 'toasted marshmallow'], tags: 'food sweet', desc: 'Toast it over fire. Not too long!'});
m('toasted marshmallow', 'P', pal('#d89a5a'), {cat: F, d: 3, sl: .1, hot: [260, 'charcoal'], tags: 'food sweet', desc: 'Perfect.'});
m('coffee beans', 'P', ['#8a5a3a', '#6a3e24', '#5a321c', '#3a1e10'], {cat: F, d: 7, sl: .5, rub: 'ground coffee', tex: 'dots', desc: 'Grind them, then add hot water.'});
m('ground coffee', 'P', pal('#4a2a1a'), {cat: F, d: 6, sl: .4, desc: 'Add hot water (80°+) for coffee.'});
rx('ground coffee', 'water', '', 'coffee', .05, {minT: 80});
m('coffee', 'L', pal('#5a321c'), {cat: F, d: 10.2, sp: 4, cap: 4, hot: [100, 'steam'], cold: [-1, 'ice'], tags: 'water food', desc: 'Grown-up drink.'});
m('tea leaves', 'P', pal('#5a7a3a'), {cat: F, d: 4, sl: .3, desc: 'Add hot water (80°+) for tea.'});
rx('tea leaves', 'water', '', 'tea', .05, {minT: 80});
m('tea', 'L', pal('#c8782a'), {cat: F, d: 10.1, sp: 4, cap: 4, hot: [100, 'steam'], cold: [-1, 'ice'], tags: 'water food', desc: 'A nice cup of tea.'});
m('chili', 'P', ['#ff6a4a', '#e8281a', '#c81e12', '#8a140c'], {cat: F, d: 9, sl: .3, beh: 'spicy', tags: 'food', desc: 'So spicy it warms up everything around it.'});
m('mustard', 'L', pal('#f0c81a'), {cat: F, d: 11, sp: 1, visc: .15, tags: 'food', desc: 'Yellow and tangy.'});
m('meat', 'W', ['#ff8a8a', '#e85a5a', '#d04a4a', '#9a2e2e'], {cat: F, hot: [70, 'cooked meat'], life: [9000, 15000, 'rot'], tex: 'bands', tags: 'food organic', desc: 'Cook it at 70°. Leave it out and it rots.'});
m('cooked meat', 'W', ['#c8845a', '#a8643e', '#925432', '#643620'], {cat: F, hot: [250, 'charcoal'], tex: 'bands', tags: 'food organic', desc: 'Yum.'});
m('fat', 'P', pal('#fff4d8'), {cat: F, d: 9, sl: .1, hot: [40, 'oil'], ig: 300, bt: 60, tags: 'food organic', desc: 'Melts into oil. Fat + lye = soap.'});
m('cooked fish', 'P', pal('#e8a874'), {cat: F, d: 10, sl: .2, hot: [250, 'charcoal'], tags: 'food', desc: 'Fish that got too warm.'});
m('cooked crab', 'P', pal('#ff4a2a'), {cat: F, d: 10, sl: .2, hot: [250, 'charcoal'], tags: 'food', desc: 'Bright red crab.'});
m('jelly powder', 'P', pal('#ff4a6a'), {cat: F, d: 8, sl: .4, tags: 'food sweet', desc: 'Stir into hot water (70°+), let it cool, get wobbly jelly.'});
rx('jelly powder', 'water', '', 'runny jelly', .05, {minT: 70});
m('runny jelly', 'L', pal('#ff3a5a'), {cat: F, d: 10.5, sp: 3, cold: [20, 'jelly'], tags: 'food sweet', desc: 'Cool it below 20° to set.'});
m('jelly', 'W', ['#ff8a9a', '#ff4a6a', '#e83a5a', '#b0203a'], {cat: F, hot: [40, 'runny jelly'], rs: 'glass', tags: 'food sweet', desc: 'Wibbly wobbly.'});
m('sprinkles', 'P', ['#ff5a8a', '#ffd84a', '#5ad8ff', '#8aff6a'], {cat: F, d: 8, sl: .6, rs: 'bug', tags: 'food sweet', desc: 'Rainbow sugar bits.'});
m('gummy bears', 'P', ['#ff4a4a', '#ffd84a', '#4ad84a', '#ff8a2a'], {cat: F, d: 11, sl: .5, rs: 'bug', hot: [80, 'syrup'], tags: 'food sweet', desc: 'Melt into syrup.'});
m('mint candy', 'P', ['#ffffff', '#f4fff8', '#e0f4ea', '#c4e4d4'], {cat: F, d: 14, sl: .4, tex: 'dots', tags: 'food sweet', desc: 'Drop one in cola and stand back!'});
m('olive oil', 'L', pal('#c8c04a'), {cat: F, d: 9.1, sp: 3, visc: .6, ig: 260, bt: 70, tags: 'food oily organic', desc: 'Cooking oil. Fries potatoes when hot.'});
const SODAS = [['cola', '#5a2a1a'], ['lemon soda', '#e6ff8a'], ['orange soda', '#ff8a1a'], ['sparkling water', '#c8e8ff']];
for (const [n, c] of SODAS) {
  m(n, 'L', pal(c), {cat: F, d: 10.4, sp: 4, cap: 4, beh: 'fizz', cold: [-3, n === 'sparkling water' ? 'ice' : 'slushie'], hot: [100, 'steam', n === 'sparkling water' ? '' : 'syrup', .3], tags: 'water food sweet', desc: 'Fizzy! Add a mint candy for a geyser.'});
  rx('mint candy', n, 'geyser foam', 'geyser foam', .5);
}
m('slushie', 'P', icy('#ff7ab0'), {cat: F, d: 9, sl: .2, t0: -5, hot: [1, 'sugar water'], tags: 'food sweet cold', desc: 'Frozen soda.'});
m('geyser foam', 'P', ['#fffaf0', '#f4e8d8', '#e8d8c4', '#d0bca4'], {cat: F, d: 2, sl: .6, beh: 'expand', p: {n: 70, m: 'geyser foam', up: 1, jet: 1}, life: [300, 700, ''], desc: 'Mint + soda eruption.'});

// ---------------------------------------------------------------- colours
const PAINTS = [['red', '#e8303a'], ['orange', '#ff8a1a'], ['yellow', '#ffd81a'], ['lime', '#9ae02a'], ['green', '#2ab04a'], ['teal', '#1ab0a0'], ['blue', '#2a5ae8'],
  ['purple', '#8a3ad0'], ['pink', '#ff7ac0'], ['brown', '#8a5a32'], ['white', '#f8f8f6'], ['grey', '#8a8a92'], ['black', '#1e1e24']];
for (const [n, c] of PAINTS) m(n + ' paint', 'L', pal(c, .7), {cat: 'Colors', fav: n === 'red' || n === 'blue' || n === 'yellow' ? 1 : 0, d: 12, sp: 2, visc: .4, hot: [260, 'ash'], tags: 'paint', desc: n[0].toUpperCase() + n.slice(1) + ' paint. Mixes with other paint like real paint.'});
const MIXES = [['red', 'yellow', 'orange'], ['red', 'blue', 'purple'], ['yellow', 'blue', 'green'], ['red', 'white', 'pink'], ['black', 'white', 'grey'], ['blue', 'green', 'teal'],
  ['yellow', 'green', 'lime'], ['red', 'green', 'brown'], ['orange', 'blue', 'brown'], ['purple', 'yellow', 'brown'], ['orange', 'black', 'brown'], ['purple', 'white', 'pink']];
for (const [a, b, c] of MIXES) rx(a + ' paint', b + ' paint', c + ' paint', c + ' paint', .03);
const ARTSAND = [['cherry sand', '#e8304a'], ['tangerine sand', '#ff8a2a'], ['lemon sand', '#ffe03a'], ['lime sand', '#8ae03a'], ['mint sand', '#3ae0a0'], ['ocean sand', '#2a8ae8'], ['grape sand', '#8a4ae0'], ['bubblegum sand', '#ff7ad0']];
for (const [n, c] of ARTSAND) m(n, 'P', pal(c, .7), {cat: 'Colors', d: 16, sl: .75, hot: [1200, 'molten glass'], tags: 'sandy', desc: 'Coloured sand for sand art. Layer it up!'});
const GLITTER = [['gold glitter', '#ffd84a'], ['silver glitter', '#e6eaf2'], ['pink glitter', '#ff8ad8'], ['blue glitter', '#5aa8ff'], ['green glitter', '#5aff8a'], ['purple glitter', '#b47aff']];
for (const [n, c] of GLITTER) m(n, 'P', pal(c), {cat: 'Colors', d: 4, sl: .8, visc: .5, rs: 'sparkle', tags: 'acidproof', desc: 'Sparkly. Gets everywhere.'});
