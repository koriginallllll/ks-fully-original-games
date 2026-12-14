'use strict';
// =====================================================================
//  Mote Mixer: every material and every reaction lives in this file.
//  m(name, kind, colours, props)   kind: W solid, P powder, L liquid, G gas
//  rx(a, b, a becomes, b becomes, chance)   ''=gone, '='=stays
//  The core set is written by hand. Families further down (metals, fruit,
//  gems, glass, paint...) are made with loops, but every member gets its
//  own real numbers (melting point, weight, flame colour) and reactions.
// =====================================================================
const MAT = [], RXL = [], SPECIES = {};
function m(name, kind, cols, o) { MAT.push(Object.assign({name, kind, cols}, o || {})); return name }
function rx(a, b, a2, b2, p, o) { RXL.push(Object.assign({a, b, a2, b2, p: p == null ? .05 : p}, o || {})) }
function sp(name, o) { SPECIES[name] = o }

// ---------------------------------------------------------------- basics
m('sand', 'P', ['#f6dd9b', '#e9c77b', '#dbb466', '#b88f4d'], {cat: 'Powders', fav: 1, d: 16, sl: .75, hot: [1200, 'molten glass'], rub: 'sand', tags: 'sandy', desc: 'Plain sand. Piles up, sinks in water, and melts into glass in big heat (lava does it).'});
m('wet sand', 'P', ['#d3b06e', '#c19c5a', '#ae894a', '#8a6b39'], {cat: 'Powders', d: 19, sl: .12, hot: [100, 'sand'], tags: 'sandy', desc: 'Sand + water. Sticks together so you can build steep castles. Dries when hot.'});
rx('sand', 'water', 'wet sand', '=', .01);
m('water', 'L', ['#8fd0ff', '#4495e6', '#3b87d6', '#2e6cb8'], {cat: 'Liquids', fav: 1, d: 10, sp: 6, hc: .5, cap: 4, el: 1, cold: [0, 'ice'], hot: [100, 'steam'], elx: ['hydrogen', .004, 'oxygen'], tags: 'water', desc: 'Flows, puts out fire, freezes at 0° and boils at 100°. Zap it and it splits into hydrogen + oxygen.'});
m('ice', 'W', ['#e6f7ff', '#bfe6fb', '#a6d8f2', '#7fb7da'], {cat: 'Solids', fav: 1, t0: -12, hc: .6, cap: 3, hot: [.5, 'water'], tags: 'cold', rub: 'snow', rs: 'glass', tex: 'crystal', desc: 'Frozen water. Melts in warm air, faster with salt.'});
m('steam', 'G', ['#f4f8ff', '#dfe8f2', '#c8d5e3', '#b0c0d2'], {cat: 'Gases', d: .45, t0: 112, tf: 1, cold: [97, 'water'], ga: .5, tags: 'wet', desc: 'Boiled water. Rises, cools and rains back down as water.'});
m('stone', 'W', ['#a4a6ad', '#8a8c94', '#7b7d85', '#5c5e66'], {cat: 'Solids', fav: 1, hard: .7, hc: .35, hot: [1250, 'lava'], rub: 'gravel', tags: 'stone', desc: 'Solid rock wall. Blasts into gravel, melts into lava in huge heat.'});
m('gravel', 'P', ['#b0b1b6', '#8e9097', '#74767d', '#55575d'], {cat: 'Powders', d: 22, sl: .45, hot: [1250, 'lava'], tags: 'stone', desc: 'Broken stone. Heavy and chunky.'});
m('dirt', 'P', ['#9b6b47', '#7d5334', '#6b452a', '#4f321f'], {cat: 'Powders', fav: 1, d: 14, sl: .3, tags: 'soil', rub: 'dirt', desc: 'Plants grow in it. Worms and moles dig through it. Water turns it to mud.'});
m('mud', 'P', ['#7a5638', '#64442b', '#553923', '#3f2a1a'], {cat: 'Powders', d: 17, sl: .06, visc: .5, hot: [100, 'dirt'], tags: 'soil', desc: 'Wet dirt. Squishy and slumpy, dries back into dirt.'});
rx('dirt', 'water', 'mud', '=', .004);
m('rich soil', 'P', ['#6d4a31', '#553822', '#472e1b', '#331f12'], {cat: 'Powders', d: 13, sl: .25, tags: 'soil', desc: 'Dark soil made by worms. Plants grow twice as fast in it.'});
m('clay', 'P', ['#c99778', '#b78263', '#a67254', '#82563c'], {cat: 'Powders', d: 18, sl: .08, hot: [900, 'brick'], tags: 'soil', desc: 'Sticky clay. Bake it at 900° to make brick.'});
m('brick', 'W', ['#c8674a', '#a8503a', '#93432f', '#5e2a1e'], {cat: 'Solids', hard: .65, hc: .25, hot: [1600, 'lava'], rub: 'brick dust', tex: 'brick', tags: 'stone', desc: 'Baked clay wall. Tough and fire proof.'});
m('brick dust', 'P', ['#c97a5e', '#b0644a', '#9a553d', '#74402e'], {cat: 'Powders', d: 15, sl: .5, desc: 'Crushed brick.'});
m('wood', 'W', ['#b07a4a', '#93603a', '#7f5130', '#5c3a22'], {cat: 'Solids', fav: 1, hc: .12, beh: 'plant', ig: 280, bt: 220, bto: ['charcoal', .35, 'ash', .3], rub: 'sawdust', tex: 'grain', tags: 'organic wood', desc: 'Burns slowly and leaves charcoal. Termites love it.'});
m('sawdust', 'P', ['#e6c48e', '#d3ad75', '#c09963', '#9c7a4b'], {cat: 'Powders', d: 4, sl: .45, ig: 220, bt: 30, bto: ['ash', .4], tags: 'organic wood', desc: 'Light wood crumbs. Floats on water, burns fast.'});
m('charcoal', 'P', ['#4a4542', '#363230', '#2a2725', '#1a1817'], {cat: 'Fire & Boom', d: 6, sl: .4, ig: 350, bt: 600, bh: 1150, bto: ['ash', .7], tags: 'organic', desc: 'Burns for ages and very hot (1150°). Good for melting metal.'});
m('coal', 'P', ['#3a3a40', '#26262b', '#1d1d21', '#111114'], {cat: 'Fire & Boom', d: 14, sl: .35, ig: 420, bt: 1200, bh: 1350, bto: ['ash', .6], rs: 'sparkle', tags: 'stone', desc: 'Black rock that burns at 1350°. Hot enough to melt sand into glass.'});
m('ash', 'P', ['#c4c0ba', '#a8a49e', '#928e88', '#6f6c67'], {cat: 'Powders', d: 3.5, sl: .6, desc: 'What is left after a fire. Floats. Ash + water makes lye.'});
rx('ash', 'water', '', 'lye', .004);
m('ember', 'P', ['#ffe07a', '#ff9a3c', '#e8582c', '#9c2f22'], {cat: 'Fire & Boom', d: 5, sl: .5, t0: 750, tf: 1, life: [60, 160, 'ash'], glow: '#ff7a2a', gstr: .6, rs: 'fire', desc: 'Glowing hot bit. Sets things on fire, turns to ash.'});
m('oil', 'L', ['#6b5a36', '#4f4126', '#43361f', '#2e2414'], {cat: 'Liquids', fav: 1, d: 8.5, sp: 3, visc: .7, ig: 210, bt: 60, ft: 'fire', bh: 900, bto: ['black smoke', .5], tags: 'organic oily', desc: 'Floats on water and burns. Water will not put out an oil fire very well.'});
m('lava', 'L', ['#ffd36b', '#ff8a2a', '#e8521f', '#a62f17'], {cat: 'Liquids', fav: 1, d: 30, sp: 2, visc: .22, t0: 1350, cap: 8, hc: .25, cold: [750, 'basalt'], glow: '#ff6a1f', gstr: .9, rs: 'liquid', desc: 'Melted rock at 1350°. Burns everything, melts sand into glass. Water turns it to obsidian.'});
rx('lava', 'water', 'obsidian', 'steam', .25);
rx('lava', 'ice', 'obsidian', 'water', .2);
rx('lava', 'snow', '=', 'steam', .4);
m('basalt', 'W', ['#5a5658', '#46434a', '#3a383e', '#28262b'], {cat: 'Rocks & Gems', hard: .75, hc: .12, hot: [1200, 'lava'], rub: 'black sand', tex: 'block', tags: 'stone', desc: 'Lava that cooled slowly in air.'});
m('obsidian', 'W', ['#4b3f66', '#2c2440', '#211b31', '#120f1c'], {cat: 'Rocks & Gems', hard: .85, hot: [1300, 'lava'], rub: 'obsidian shards', rs: 'sparkle', tags: 'stone', desc: 'Lava that cooled fast in water. Glassy and very tough.'});
m('obsidian shards', 'P', ['#6c5f8e', '#3d3357', '#2c2540', '#17131f'], {cat: 'Rocks & Gems', d: 24, sl: .5, hot: [1300, 'lava'], rs: 'sparkle', desc: 'Sharp black glass bits.'});
m('glass', 'W', ['#eafaff', '#c4e6ef', '#acd6e2', '#88b8c8'], {cat: 'Solids', fav: 1, hard: .5, hc: .3, hot: [1200, 'molten glass'], rub: 'glass shards', rs: 'glass', tags: 'glass', desc: 'See-through. Acid can not eat it (except glass acid).'});
m('molten glass', 'L', ['#ffe9a8', '#ffb45a', '#f0862e', '#c0601e'], {cat: 'Liquids', d: 24, sp: 1, visc: .08, t0: 1300, cold: [1000, 'glass'], glow: '#ff9a3a', gstr: .7, rs: 'liquid', tags: 'glass', desc: 'Runny hot glass. Drop metal dust in it to colour it.'});
m('glass shards', 'P', ['#f4fdff', '#cfeaf2', '#b2d6e2', '#8db6c6'], {cat: 'Powders', d: 24, sl: .4, hot: [1200, 'molten glass'], rs: 'sparkle', tags: 'glass', desc: 'Smashed glass.'});
m('salt', 'P', ['#ffffff', '#eceef2', '#dde0e6', '#c0c4cc'], {cat: 'Powders', fav: 1, d: 21, sl: .6, hot: [801, 'molten salt'], tags: 'salty', desc: 'Dissolves in water into brine and melts ice.'});
m('molten salt', 'L', ['#fff2c4', '#ffd27a', '#f3a54a', '#c97a2e'], {cat: 'Liquids', d: 16, sp: 2, visc: .4, t0: 850, cold: [790, 'salt'], glow: '#ffb050', gstr: .5, rs: 'liquid', desc: 'Salt above 801°.'});
m('brine', 'L', ['#a4d4f0', '#5d9fd4', '#518fc4', '#3f74a6'], {cat: 'Liquids', d: 11, sp: 5, cap: 4, el: 1, cold: [-21, 'ice'], hot: [102, 'steam', 'salt', .35], elx: ['chlorine', .004, 'hydrogen'], tags: 'water salty', desc: 'Salty water. Boil it and salt is left behind. Zap it for chlorine.'});
rx('salt', 'water', '', 'brine', .03);
rx('salt', 'ice', '=', 'water', .06);
rx('salt', 'snow', '=', 'water', .08);
m('sugar', 'P', ['#ffffff', '#f6f1ea', '#ebe4da', '#d3c9bb'], {cat: 'Food', d: 16, sl: .6, hot: [186, 'caramel'], tags: 'food sweet', desc: 'Sweet crystals. Melts into caramel at 186°. Ants go crazy for it.'});
m('sugar water', 'L', ['#bfe0f5', '#8cc0e6', '#7cb0d8', '#6094bc'], {cat: 'Food', d: 10.8, sp: 4, cap: 4, cold: [-4, 'ice'], hot: [104, 'steam', 'syrup', .35], tags: 'water sweet', desc: 'Boil it down to get syrup.'});
rx('sugar', 'water', '', 'sugar water', .03);
m('syrup', 'L', ['#e6a64a', '#c9822a', '#b06f22', '#874f14'], {cat: 'Food', d: 13.5, sp: 1, visc: .1, hot: [160, 'caramel'], tags: 'food sweet', desc: 'Thick sticky sweet stuff.'});
m('caramel', 'L', ['#e9a24a', '#c4762a', '#a85f20', '#7a3f12'], {cat: 'Food', d: 14, sp: 1, visc: .06, t0: 190, cold: [90, 'toffee'], hot: [330, 'charcoal'], tags: 'food sweet', desc: 'Melted sugar. Cools into toffee, burns black if you keep heating.'});
m('toffee', 'W', ['#d18b3f', '#b06d27', '#97591d', '#6e3d10'], {cat: 'Food', hot: [120, 'caramel'], rs: 'sparkle', rub: 'sugar', tags: 'food sweet', desc: 'Hard caramel candy.'});
m('fire', 'G', ['#fff3b0', '#ffc94a', '#ff7f2a', '#d2401f'], {cat: 'Fire & Boom', fav: 1, d: .25, t0: 900, tf: 1, life: [10, 34, ''], visc: .6, beh: 'fire', glow: '#ff8a2a', gstr: 1, rs: 'fire', desc: 'Hot and hungry. Lights anything that burns. Water, sand and CO2 put it out.'});
m('smoke', 'G', ['#9a9aa0', '#77777e', '#5f5f66', '#45454b'], {cat: 'Gases', d: .7, life: [90, 260, ''], ga: .55, desc: 'Grey smoke from fires.'});
m('black smoke', 'G', ['#5a5658', '#3d3a3c', '#2e2c2e', '#1c1b1c'], {cat: 'Gases', d: .75, life: [120, 300, ''], ga: .7, desc: 'Thick smoke from oil and rubber.'});
m('acid', 'L', ['#d6ff7a', '#9be03a', '#86c92c', '#5f9a1c'], {cat: 'Lab', fav: 1, d: 11, sp: 4, beh: 'acid', p: {s: .22}, hot: [110, 'acid fumes'], tags: 'acid', glow: '#8fe03a', gstr: .15, desc: 'Eats metal, rock, wood, almost everything. Not glass, wax, plastic, gold or platinum.'});
m('acid fumes', 'G', ['#e2ff9a', '#bce86a', '#a3d24f', '#7fa83a'], {cat: 'Gases', d: 1.1, life: [100, 220, ''], beh: 'acid', p: {s: .03}, ga: .45, tags: 'acid toxic', desc: 'Stinging gas off hot acid.'});
m('gunpowder', 'P', ['#5e5e62', '#45454a', '#38383c', '#242427'], {cat: 'Fire & Boom', fav: 1, d: 14, sl: .6, ig: 180, boom: [4, 1.2], tags: 'boom', desc: 'Goes bang with fire, heat or a zap.'});
rx('saltpeter', 'charcoal', 'gunpowder', 'gunpowder', .01);
m('tnt', 'W', ['#ff5a4a', '#d8322a', '#b82620', '#6e1410'], {cat: 'Fire & Boom', fav: 1, ig: 260, boom: [11, 3], tex: 'stripes', tags: 'boom', desc: 'Big boom. Sets off other explosives nearby.'});
m('nitro', 'L', ['#e8f39a', '#c9d86a', '#b3c455', '#8a9a3a'], {cat: 'Fire & Boom', d: 16, sp: 3, ig: 120, boom: [14, 4], tags: 'boom', desc: 'Very touchy liquid. Explodes at only 120°.'});
m('snow', 'P', ['#ffffff', '#f2f7fb', '#e2ebf3', '#c6d4e2'], {cat: 'Powders', fav: 1, d: 3, sl: .1, t0: -6, hot: [1, 'water'], tags: 'cold', desc: 'Fluffy. Melts into water. Packs into steep piles.'});
m('cement', 'L', ['#bfc0c2', '#a5a6a9', '#949598', '#737477'], {cat: 'Solids', d: 22, sp: 1, visc: .1, life: [500, 900, 'concrete'], desc: 'Wet cement. Sets into concrete after a while.'});
m('concrete', 'W', ['#b9b9b5', '#a2a29e', '#91918d', '#6f6f6b'], {cat: 'Solids', hard: .85, hot: [1500, 'lava'], rub: 'gravel', tex: 'speck', tags: 'stone', desc: 'Very tough wall.'});
m('wall', 'W', ['#6d7480', '#4f5560', '#454b55', '#2c3038'], {cat: 'Solids', fav: 1, hard: 1, hc: 0, tex: 'block', tags: 'acidproof fireproof', desc: 'Nothing can break it, melt it or heat through it.'});
m('rubber', 'W', ['#4a4a52', '#35353c', '#2b2b31', '#1b1b1f'], {cat: 'Solids', hc: .05, ig: 330, bt: 260, bto: ['black smoke', .6], tags: 'acidproof', desc: 'Stops electricity. Burns into thick black smoke.'});
m('wax', 'W', ['#fff6dc', '#f3e6bf', '#e6d6aa', '#c9b787'], {cat: 'Solids', hc: .15, hot: [60, 'melted wax'], ig: 240, bt: 300, tags: 'acidproof', desc: 'Melts at 60°. Acid proof.'});
m('melted wax', 'L', ['#fff3c9', '#f5df9c', '#e9cf85', '#cbb064'], {cat: 'Liquids', d: 9, sp: 2, visc: .35, cold: [55, 'wax'], ig: 240, bt: 120, tags: 'acidproof oily', desc: 'Runny wax. Floats on water.'});
m('honey', 'L', ['#ffd257', '#f0aa1f', '#dc9415', '#a86a0c'], {cat: 'Food', fav: 1, d: 14, sp: 1, visc: .06, cold: [-10, 'crystal honey'], hot: [200, 'caramel'], tags: 'food sweet', desc: 'Slowest liquid around. Bees make it.'});
m('crystal honey', 'P', ['#ffe39a', '#f3c561', '#e0ad48', '#b78530'], {cat: 'Food', d: 15, sl: .1, hot: [20, 'honey'], tags: 'food sweet', desc: 'Frozen honey crystals.'});
m('slime', 'L', ['#b8ff8a', '#72e05a', '#5cc94a', '#3e9a34'], {cat: 'Liquids', d: 11, sp: 1, visc: .18, hot: [130, 'glue'], tags: 'sticky', desc: 'Stretchy goo (glue + borax).'});
m('glue', 'L', ['#ffffff', '#eef0f2', '#e0e3e8', '#c3c8d0'], {cat: 'Liquids', d: 11, sp: 1, visc: .12, life: [1200, 2000, 'dried glue'], tags: 'sticky', desc: 'Dries into a solid after a while.'});
m('dried glue', 'W', ['#f4f2ea', '#e2dfd4', '#d3cfc2', '#b3ae9e'], {cat: 'Solids', ig: 300, bt: 80, desc: 'Hard glue.'});
m('foam', 'P', ['#ffffff', '#f3f7fb', '#e4ecf3', '#cfdbe6'], {cat: 'Liquids', d: 2, sl: .7, life: [200, 500, ''], tags: 'wet', desc: 'Bubbly foam. Floats and slowly pops.'});
m('soap', 'P', ['#ffd1ec', '#f7b2d9', '#ea9cc8', '#c97aa6'], {cat: 'Lab', d: 11, sl: .2, tags: 'base', desc: 'Makes soapy water. Fat + lye makes soap.'});
m('soapy water', 'L', ['#d8ecff', '#a6cdf0', '#93bce3', '#7ba2c8'], {cat: 'Liquids', d: 10.1, sp: 5, cap: 4, cold: [-1, 'ice'], hot: [100, 'steam', 'bubbles', .4], beh: 'bubbler', tags: 'water', desc: 'Makes bubbles at the top.'});
rx('soap', 'water', '', 'soapy water', .03);
m('bubbles', 'G', ['#ffffff', '#e8f4ff', '#cfe3f8', '#b9d2ef'], {cat: 'Liquids', d: .9, life: [150, 420, ''], ga: .35, rs: 'irid', desc: 'Soap bubbles. Drift up and pop.'});
m('plastic', 'W', ['#7fd0ff', '#4fb4f0', '#3aa0dc', '#2a7cae'], {cat: 'Solids', hc: .08, hot: [180, 'melted plastic'], tags: 'acidproof', desc: 'Melts at 180°, acid proof, stops electricity.'});
m('melted plastic', 'L', ['#9fe0ff', '#62c0f0', '#4eaadc', '#3a86ae'], {cat: 'Liquids', d: 11, sp: 1, visc: .15, cold: [150, 'plastic'], ig: 380, bt: 100, bto: ['black smoke', .7], tags: 'acidproof', desc: 'Gooey plastic.'});
m('paper', 'W', ['#fffdf6', '#f3efe4', '#e6e1d4', '#c9c2b0'], {cat: 'Solids', hc: .08, ig: 230, bt: 40, bto: ['ash', .6], tex: 'plank', tags: 'organic wood', desc: 'Burns super fast.'});
m('cardboard', 'W', ['#d7a873', '#bf8f5c', '#ad7d4c', '#8a6038'], {cat: 'Solids', hc: .08, ig: 250, bt: 90, bto: ['ash', .6], tex: 'stripes', tags: 'organic wood', desc: 'Brown box stuff. Gets soggy in water.'});
rx('cardboard', 'water', 'mush', '', .01);
m('mush', 'P', ['#b49674', '#9a7d5c', '#86694a', '#634c33'], {cat: 'Powders', d: 11, sl: .1, hot: [100, 'paper'], tags: 'organic', desc: 'Soggy paper mush.'});
m('insulator', 'W', ['#f0d8a8', '#e0c38c', '#cfb178', '#a88a58'], {cat: 'Solids', hard: .5, hc: 0, tex: 'dots', tags: 'fireproof acidproof', desc: 'Heat can not get through it at all.'});

// ---------------------------------------------------------------- gases
m('hydrogen', 'G', ['#f0f4ff', '#d6e0ff', '#c4d0fa', '#a6b4ea'], {cat: 'Gases', d: .07, ig: 500, boom: [3, .6], ga: .22, el: 1, glow: '#ff6a9a', rs: 'lit', desc: 'Lightest gas. Pops with fire into water. Glows pink when zapped.'});
m('helium', 'G', ['#fffce6', '#fff4c4', '#f7e8a8', '#e6d488'], {cat: 'Gases', d: .14, ga: .2, el: 1, glow: '#ffd88a', rs: 'lit', desc: 'Floats up fast. Does nothing else. Glows peach when zapped.'});
m('oxygen', 'G', ['#e6f6ff', '#c6e6fb', '#b2d6ef', '#94bcd8'], {cat: 'Gases', d: 1.1, ga: .18, cold: [-183, 'liquid oxygen'], tags: 'oxy', desc: 'Makes fire burn way hotter and faster.'});
rx('oxygen', 'fire', '', 'white fire', .3);
m('nitrogen', 'G', ['#eef0ff', '#d4d8f2', '#c2c6e4', '#a6abcc'], {cat: 'Gases', d: .97, ga: .15, cold: [-196, 'liquid nitrogen'], desc: 'Most of the air. Does nothing much.'});
m('carbon dioxide', 'G', ['#e6e6e6', '#cfcfd2', '#bcbcc0', '#a0a0a6'], {cat: 'Gases', d: 1.55, ga: .25, cold: [-78, 'dry ice'], tags: 'smother', desc: 'Heavy gas. Sinks and puts out fires.'});
m('carbon monoxide', 'G', ['#d8d8e2', '#c0c0cc', '#acacba', '#9090a0'], {cat: 'Gases', d: .97, ga: .2, ig: 600, bt: 3, ft: 'blue fire', bto: ['carbon dioxide', 1], tags: 'toxic', desc: 'Invisible poison. Burns with a blue flame.'});
m('methane', 'G', ['#e6ffe6', '#c6f0c6', '#b0e0b0', '#90c890'], {cat: 'Gases', d: .55, ga: .25, ig: 540, bt: 3, ft: 'blue fire', bh: 1000, bto: ['carbon dioxide', .5, 'steam', .5], desc: 'Swamp gas. Burns blue.'});
m('propane', 'G', ['#fff0e0', '#f2d8bc', '#e4c4a4', '#c8a482'], {cat: 'Gases', d: 1.5, ga: .25, ig: 470, bt: 3, ft: 'blue fire', bh: 1100, boom: [2, .4, 1], bto: ['carbon dioxide', .5, 'steam', .5], desc: 'Heavy fuel gas. Sinks, then whooshes into flame.'});
m('chlorine', 'G', ['#eaff9a', '#cfee5c', '#b9da48', '#94b632'], {cat: 'Gases', d: 2.5, ga: .5, tags: 'toxic', beh: 'bleach', p: {s: .02}, desc: 'Heavy green poison gas. Kills critters and plants, bleaches colours.'});
m('ammonia', 'G', ['#f4f0ff', '#dcd4f4', '#cac0e6', '#aca0cc'], {cat: 'Gases', d: .6, ga: .25, tags: 'base', desc: 'Smelly gas. Dissolves in water.'});
rx('ammonia', 'water', '', 'ammonia water', .05);
m('ozone', 'G', ['#cfe6ff', '#9cc8ff', '#84b4f0', '#6696d4'], {cat: 'Gases', d: 1.6, ga: .3, life: [400, 900, 'oxygen'], desc: 'Blue gas made by lightning. Rusts metal fast, turns back into oxygen.'});
m('fluorine', 'G', ['#fffbb0', '#f6ee72', '#e8de55', '#c6ba3a'], {cat: 'Gases', d: 1.3, ga: .45, beh: 'acid', p: {s: .08, glass: 1}, tags: 'toxic acid', desc: 'The most reactive stuff there is. Eats nearly everything, even glass.'});
m('neon', 'G', ['#fff0ea', '#ffd6c8', '#f4c0b0', '#e0a090'], {cat: 'Gases', d: .7, ga: .15, el: 1, glow: '#ff5a2a', rs: 'lit', desc: 'Zap it and it glows orange-red, like a neon sign.'});
m('argon', 'G', ['#f6eaff', '#e4ccf6', '#d4b8ea', '#b89ad0'], {cat: 'Gases', d: 1.38, ga: .15, el: 1, glow: '#b15aff', rs: 'lit', desc: 'Heavy and lazy. Glows purple when zapped.'});
m('krypton', 'G', ['#f4fbff', '#dceeff', '#c8e0f4', '#a8c4e0'], {cat: 'Gases', d: 2.9, ga: .15, el: 1, glow: '#e8f4ff', rs: 'lit', desc: 'Glows bright white when zapped.'});
m('xenon', 'G', ['#eaf2ff', '#cadcff', '#b4caf8', '#94aee0'], {cat: 'Gases', d: 4.5, ga: .15, el: 1, glow: '#4a8aff', rs: 'lit', desc: 'Super heavy gas. Glows blue when zapped.'});
m('radon', 'G', ['#eaffe0', '#c8f4b4', '#b0e49a', '#8cc878'], {cat: 'Gases', d: 7.5, ga: .3, life: [1500, 3000, 'lead dust'], glow: '#7aff5a', gstr: .25, tags: 'toxic', desc: 'Heavy glowing radioactive gas. Slowly decays into lead.'});
m('sulfur dioxide', 'G', ['#f8f2d0', '#e6dcac', '#d4c896', '#b4a676'], {cat: 'Gases', d: 2.2, ga: .3, tags: 'toxic', desc: 'From burning sulfur. In clouds it makes acid rain.'});
m('alcohol vapor', 'G', ['#f4f8ff', '#e0e8f8', '#ccd8ee', '#b0c0dc'], {cat: 'Gases', d: 1.6, ga: .15, ig: 365, bt: 2, ft: 'blue fire', cold: [70, 'alcohol'], desc: 'Burns instantly with a blue whoosh.'});
m('poison gas', 'G', ['#d4a8ff', '#b47ae8', '#9e64d4', '#7c46b0'], {cat: 'Gases', d: 1.4, ga: .45, life: [600, 1200, ''], tags: 'toxic', desc: 'Purple cloud. Deadly to anything alive.'});
m('mercury vapor', 'G', ['#eef0f4', '#d4d8e0', '#c0c4ce', '#a2a8b4'], {cat: 'Gases', d: 6.9, ga: .2, cold: [340, 'mercury'], tags: 'toxic', glow: '#9ad6ff', el: 1, rs: 'lit', desc: 'Toxic. Glows blue-white when zapped.'});
m('laughing gas', 'G', ['#ffe6f4', '#ffc8e6', '#f4b0d6', '#e090bc'], {cat: 'Gases', d: 1.5, ga: .25, beh: 'giggle', desc: 'Makes critters zoom around like crazy.'});
m('fog', 'G', ['#ffffff', '#eef2f6', '#e0e6ee', '#ccd4de'], {cat: 'Weather', d: 1.02, ga: .35, visc: .3, life: [900, 1800, ''], tags: 'wet', desc: 'Lazy low cloud.'});

// ---------------------------------------------------------------- liquids & lab
m('gasoline', 'L', ['#fff2b8', '#f6dc7a', '#ecca5e', '#d4ac3c'], {cat: 'Liquids', d: 7.4, sp: 6, ig: 250, bt: 18, bh: 1000, bto: ['black smoke', .5], tags: 'organic oily', desc: 'Super runny fuel. One spark and it all goes up.'});
m('kerosene', 'L', ['#e6f0ff', '#c6d8f4', '#b4c8e8', '#94aad0'], {cat: 'Liquids', d: 8, sp: 4, ig: 220, bt: 70, bh: 950, bto: ['smoke', .4], tags: 'organic oily', desc: 'Lamp fuel. Burns long and steady.'});
m('crude oil', 'L', ['#3e3430', '#2a2220', '#211a18', '#120e0d'], {cat: 'Liquids', d: 9, sp: 2, visc: .3, ig: 300, bt: 120, bto: ['black smoke', .7], hot: [360, 'gasoline', 'tar', .5], tags: 'organic oily', desc: 'Black oil from the ground. Heat it to split it into gasoline and tar.'});
m('tar', 'L', ['#3a3632', '#26231f', '#1d1b18', '#100f0d'], {cat: 'Liquids', d: 12, sp: 1, visc: .03, cold: [40, 'asphalt'], ig: 400, bt: 300, bto: ['black smoke', .8], tags: 'sticky', desc: 'Ultra thick and sticky. Sets into road asphalt.'});
m('asphalt', 'W', ['#4b4b4e', '#38383b', '#2d2d30', '#1d1d1f'], {cat: 'Solids', hot: [120, 'tar'], tex: 'speck', desc: 'Road stuff. Goes soft and runny when hot.'});
m('alcohol', 'L', ['#f4f8ff', '#dfe9f6', '#cfdcee', '#b4c6de'], {cat: 'Lab', d: 7.9, sp: 6, ig: 365, bt: 25, ft: 'blue fire', bh: 800, hot: [78, 'alcohol vapor'], cold: [-114, 'ice'], desc: 'Clear, burns with a soft blue flame.'});
m('acetone', 'L', ['#ffffff', '#f2f4fa', '#e4e8f2', '#ccd2e0'], {cat: 'Lab', d: 7.8, sp: 6, ig: 465, bt: 10, hot: [56, 'alcohol vapor'], beh: 'acid', p: {s: .05, only: 'plastic foam melted plastic paint dried glue wax'}, desc: 'Nail polish remover. Melts plastic and foam, wipes paint.'});
m('liquid nitrogen', 'L', ['#f0f6ff', '#d6e6ff', '#c2d6f6', '#a4bce4'], {cat: 'Lab', fav: 1, d: 8, sp: 6, t0: -196, tf: 1, cap: 2, hot: [-190, 'nitrogen'], tags: 'cold', desc: 'At -196° it freezes anything it touches, then boils away.'});
m('liquid oxygen', 'L', ['#d8ecff', '#a8d0ff', '#94c0f6', '#74a2e0'], {cat: 'Lab', d: 11.4, sp: 6, t0: -190, tf: 1, hot: [-182, 'oxygen'], tags: 'cold oxy', desc: 'Pale blue. Freezing cold, but makes fires go crazy.'});
rx('liquid oxygen', 'fire', 'white fire', 'white fire', .6);
m('dry ice', 'W', ['#ffffff', '#eef4fa', '#dfe8f2', '#c4d2e2'], {cat: 'Lab', t0: -78, tf: 1, hot: [-77, 'carbon dioxide'], beh: 'emit', p: {m: 'fog', pr: .02}, tags: 'cold', desc: 'Frozen CO2. Puffs spooky fog and turns straight to gas.'});
m('sulfuric acid', 'L', ['#fff4c4', '#f2df8e', '#e6cf74', '#c8ae54'], {cat: 'Lab', d: 18, sp: 3, visc: .5, beh: 'acid', p: {s: .3, dry: 1}, tags: 'acid', desc: 'Strong, oily acid. Pour it on sugar for a black carbon snake.'});
rx('sulfuric acid', 'sugar', '=', 'carbon snake', .2);
m('carbon snake', 'W', ['#4a4446', '#2e2a2c', '#232022', '#141213'], {cat: 'Lab', beh: 'expand', p: {n: 34, up: 1, m: 'carbon snake'}, t0: 120, tf: 1, ig: 600, bt: 100, tex: 'speck', desc: 'Black foam tower that grows out of sugar + sulfuric acid.'});
m('aqua regia', 'L', ['#ffd27a', '#f0a63a', '#de902a', '#b26c18'], {cat: 'Lab', d: 12, sp: 4, beh: 'acid', p: {s: .35, noble: 1}, tags: 'acid', glow: '#f0a63a', gstr: .12, desc: 'Royal water. The only acid that dissolves gold and platinum.'});
m('glass acid', 'L', ['#f0fff8', '#c8f4e2', '#b0e6d0', '#8cccb2'], {cat: 'Lab', d: 11.5, sp: 4, beh: 'acid', p: {s: .2, glass: 1}, tags: 'acid', desc: 'Hydrofluoric acid. Etches glass and stone. Can only be kept in plastic or wax.'});
m('vinegar', 'L', ['#fffbe6', '#f4eac0', '#e8dca8', '#ccbc84'], {cat: 'Lab', d: 10.1, sp: 5, cap: 4, hot: [100, 'steam'], cold: [-2, 'ice'], tags: 'water weakacid', desc: 'Weak acid. Fizzes like mad with baking soda.'});
m('lye', 'L', ['#f6fbff', '#dde9f6', '#cbdaec', '#aec2da'], {cat: 'Lab', d: 12, sp: 4, beh: 'acid', p: {s: .03, only: 'meat cooked meat fat remains hair'}, tags: 'base', desc: 'Strong base. Cancels acid into salt water. Fat + lye = soap.'});
m('baking soda', 'P', ['#ffffff', '#f5f6f8', '#e8eaee', '#d0d4da'], {cat: 'Lab', d: 15, sl: .45, hot: [200, 'washing soda'], tags: 'base', desc: 'Fizzes into foam with any acid: vinegar, lemon, acid.'});
m('washing soda', 'P', ['#fbfbf2', '#ecebdc', '#dcdac6', '#c0bda4'], {cat: 'Lab', d: 15, sl: .4, tags: 'base', desc: 'Baked baking soda.'});
m('yeast', 'P', ['#f4ddb0', '#e2c48e', '#d2b07a', '#b08e5a'], {cat: 'Lab', d: 9, sl: .3, hot: [60, 'ash'], tags: 'organic', desc: 'Tiny living fungus. Eats sugar, makes bubbles. Peroxide + yeast = foam blast.'});
m('peroxide', 'L', ['#f6fcff', '#e2f0fb', '#d0e2f4', '#b2c8e4'], {cat: 'Lab', d: 11, sp: 5, beh: 'bleach', p: {s: .01}, desc: 'Hydrogen peroxide. With yeast it erupts into a huge foam worm.'});
m('foam blast', 'P', ['#fff6a8', '#ffe066', '#f6cc4a', '#e0ac30'], {cat: 'Lab', d: 2, sl: .5, beh: 'expand', p: {n: 60, m: 'foam blast', up: 1}, life: [500, 900, ''], t0: 50, tf: 1, desc: 'Elephant toothpaste. Grows like crazy.'});
rx('peroxide', 'yeast', 'foam blast', 'foam blast', .3);
m('borax', 'P', ['#ffffff', '#eef4f8', '#dee8f0', '#c2d0dc'], {cat: 'Lab', d: 17, sl: .4, desc: 'White powder. Mix with glue for slime.'});
rx('borax', 'glue', 'slime', 'slime', .08);
m('copper sulfate', 'P', ['#6ec8ff', '#2f9ef0', '#2388d8', '#1464aa'], {cat: 'Lab', d: 22, sl: .4, rs: 'sparkle', tags: 'toxic', desc: 'Blue crystals. Dissolve them, then boil the water to grow them again.'});
m('blue solution', 'L', ['#7ad0ff', '#2c9ae6', '#2288d2', '#166aac'], {cat: 'Lab', d: 11, sp: 5, cap: 4, hot: [102, 'steam', 'copper sulfate', .35], cold: [-2, 'ice'], tags: 'water', desc: 'Copper sulfate in water. Iron dropped in turns to copper.'});
rx('copper sulfate', 'water', '', 'blue solution', .03);
rx('blue solution', 'iron', 'water', 'copper', .004);
rx('blue solution', 'iron filings', 'water', 'copper dust', .02);
m('sulfur', 'P', ['#fff47a', '#f2dc3a', '#e2c82a', '#b89c1c'], {cat: 'Lab', d: 20, sl: .5, hot: [115, 'molten sulfur'], ig: 230, bt: 40, ft: 'blue fire', bto: ['sulfur dioxide', .9], desc: 'Yellow stinky powder. Burns blue, melts red.'});
m('molten sulfur', 'L', ['#ff9a5a', '#e2582a', '#c8461f', '#922e14'], {cat: 'Lab', d: 18, sp: 2, visc: .3, cold: [110, 'sulfur'], ig: 230, bt: 30, ft: 'blue fire', bto: ['sulfur dioxide', .9], desc: 'Blood-red melted sulfur.'});
m('saltpeter', 'P', ['#fafafa', '#e8e8ec', '#d8d8de', '#bcbcc4'], {cat: 'Lab', d: 21, sl: .5, tags: 'oxy', desc: 'Touch it to charcoal to make gunpowder.'});
m('quicklime', 'P', ['#fffef6', '#f2f0e4', '#e2dfd0', '#c6c2b0'], {cat: 'Lab', d: 17, sl: .4, desc: 'Burnt limestone. Gets super hot with water.'});
rx('quicklime', 'water', 'slaked lime', '', .05, {heat: 120});
m('slaked lime', 'P', ['#ffffff', '#f4f4f0', '#e6e6e0', '#cbcbc2'], {cat: 'Lab', d: 15, sl: .25, desc: 'Calmed-down lime. Plus sand and water makes mortar... we call it cement.'});
rx('slaked lime', 'wet sand', 'cement', 'cement', .02);
m('purple crystals', 'P', ['#c86aff', '#8e2ad8', '#7a20c0', '#541490'], {cat: 'Lab', d: 27, sl: .4, rs: 'sparkle', tags: 'oxy', desc: 'Potassium permanganate. Turns water purple. Add glycerin and it bursts into flame.'});
m('purple water', 'L', ['#d28aff', '#9a3ee0', '#8632c8', '#62229a'], {cat: 'Lab', d: 10.4, sp: 5, cap: 4, hot: [101, 'steam', 'purple crystals', .3], cold: [-1, 'ice'], tags: 'water', desc: 'Very purple.'});
rx('purple crystals', 'water', '', 'purple water', .03);
m('glycerin', 'L', ['#ffffff', '#f2f6f6', '#e4ecec', '#ccd8d8'], {cat: 'Lab', d: 12.6, sp: 2, visc: .2, ig: 370, bt: 60, desc: 'Thick sweet syrupy liquid.'});
rx('glycerin', 'purple crystals', 'fire', 'fire', .02, {heat: 400});
m('ammonia water', 'L', ['#eef0ff', '#cdd4f4', '#bac2e8', '#9ca6d2'], {cat: 'Lab', d: 9.6, sp: 5, cap: 4, hot: [60, 'ammonia'], cold: [-5, 'ice'], tags: 'water base', desc: 'Cleaning stuff. Never mix with bleach!'});
m('bleach', 'L', ['#fbfff0', '#eef8d2', '#e0eebe', '#c4d8a0'], {cat: 'Lab', d: 11, sp: 5, beh: 'bleach', p: {s: .05}, tags: 'toxic', desc: 'Wipes colours out of paint, kills living stuff.'});
rx('bleach', 'ammonia water', 'poison gas', 'poison gas', .05);
rx('bleach', 'vinegar', 'chlorine', 'water', .05);
rx('acid', 'lye', 'brine', 'water', .2, {heat: 40});
rx('sulfuric acid', 'lye', 'brine', 'water', .2, {heat: 60});
rx('acid', 'baking soda', 'foam', 'carbon dioxide', .2);
rx('vinegar', 'baking soda', 'foam', 'carbon dioxide', .2);
rx('vinegar', 'washing soda', 'foam', 'carbon dioxide', .15);
rx('lye', 'fat', 'soap', 'soap', .03);
rx('lye', 'oil', 'soap', 'soap', .01);
rx('lye', 'olive oil', 'soap', 'soap', .02);
rx('yeast', 'sugar water', 'yeast', 'foam', .02);
rx('yeast', 'syrup', 'yeast', 'foam', .01);
m('ink', 'L', ['#3a3a6a', '#22224a', '#1a1a3c', '#10102a'], {cat: 'Colors', d: 10.5, sp: 4, beh: 'stain', p: {into: 'water', m: 'inky water'}, desc: 'Dark blue ink. Spreads into water.'});
m('inky water', 'L', ['#5a6aa8', '#3a4a8a', '#32407a', '#24305e'], {cat: 'Colors', d: 10.1, sp: 5, cap: 4, hot: [100, 'steam'], cold: [-1, 'ice'], beh: 'stain', p: {into: 'water', m: 'inky water', s: .002}, tags: 'water', desc: 'Water with ink mixed in. Keeps spreading.'});
m('resin', 'L', ['#ffd27a', '#f0aa3a', '#dc962a', '#b2701a'], {cat: 'Liquids', d: 11, sp: 1, visc: .06, life: [1500, 2500, 'amber'], ig: 260, bt: 200, tags: 'sticky', desc: 'Tree goo. Hardens into amber.'});
m('mercury', 'L', ['#ffffff', '#c8ccd4', '#b0b6c0', '#7c8490'], {cat: 'Metals', d: 135, sp: 3, el: 1, hc: .8, cold: [-39, 'frozen mercury'], hot: [357, 'mercury vapor'], rs: 'metal', tags: 'metal toxic', desc: 'Metal that is liquid. So heavy that iron floats on it.'});
m('frozen mercury', 'W', ['#f4f6fa', '#d2d6de', '#bcc2cc', '#8a92a0'], {cat: 'Metals', el: 1, hc: .8, hot: [-38, 'mercury'], rs: 'metal', tags: 'metal', desc: 'Mercury below -39°.'});
m('oobleck', 'L', ['#fff6e0', '#f2e4c2', '#e4d4ae', '#c6b48a'], {cat: 'Liquids', d: 16, sp: 1, visc: .05, hot: [100, 'cornstarch'], desc: 'Cornstarch + water. Super slow and weird.'});
m('cornstarch', 'P', ['#ffffff', '#f8f6f0', '#ecead8', '#d4d0bc'], {cat: 'Food', d: 6, sl: .3, tags: 'food', desc: 'White powder. Add water for oobleck.'});
rx('cornstarch', 'water', 'oobleck', '', .05);

// ---------------------------------------------------------------- fire & boom
const fires = [
  ['blue fire', ['#eaf6ff', '#7ac8ff', '#3a7cff', '#2a3ad8'], '#4a8aff', 'Burning gas: a clean blue flame.'],
  ['green fire', ['#f0ffe0', '#9cff6a', '#3ad85a', '#1a8a3a'], '#4aff6a', 'Copper and zinc burn green.'],
  ['white fire', ['#ffffff', '#fffbe6', '#ffe9a8', '#ffc85a'], '#fff4d0', 'Blinding white. Super hot (2500°).'],
  ['lilac fire', ['#fbeaff', '#e0a8ff', '#b46aff', '#7a3ad0'], '#c07aff', 'Potassium burns lilac.'],
  ['crimson fire', ['#ffe6ea', '#ff7a90', '#e6284a', '#a01430'], '#ff3a5a', 'Lithium burns deep red.'],
  ['golden fire', ['#fffbe0', '#ffe46a', '#ffb81a', '#e07a10'], '#ffc030', 'Sodium burns bright yellow-orange.'],
  ['ghost fire', ['#e6fffb', '#8affee', '#2ad8c8', '#1a8a8a'], '#4affe0', 'Strange cold-looking cyan flame from glowshrooms and stardust.'],
];
for (const [n, c, g, d] of fires) m(n, 'G', c, {cat: 'Fire & Boom', d: .25, t0: n === 'white fire' ? 2500 : 950, tf: 1, life: [10, 30, ''], beh: 'fire', glow: g, gstr: 1, rs: 'fire', desc: d});
m('cold fire', 'G', ['#ffffff', '#c8f0ff', '#7ac8ff', '#3a7ad8'], {cat: 'Weird', d: .25, t0: -120, tf: 1, life: [14, 40, ''], beh: 'fire', p: {cold: 1}, glow: '#7ad0ff', gstr: .8, rs: 'fire', desc: 'A flame that freezes instead of burns.'});
m('plasma', 'G', ['#ffffff', '#f0d8ff', '#c89aff', '#8a5aff'], {cat: 'Fire & Boom', d: .2, t0: 5000, tf: 1, life: [16, 50, ''], beh: 'fire', glow: '#d8a8ff', gstr: 1, rs: 'fire', el: 1, desc: '5000°. Melts even tungsten.'});
m('thermite', 'P', ['#a86a5a', '#8a5446', '#784638', '#552f25'], {cat: 'Fire & Boom', fav: 1, d: 30, sl: .5, ig: 900, bt: 200, bh: 2600, ft: 'white fire', noext: 1, tags: 'boom', desc: 'Rust + aluminium. Burns at 2600° and melts straight through metal.'});
rx('rust', 'aluminium dust', 'thermite', 'thermite', .02);
m('napalm', 'L', ['#ff9a5a', '#e2682a', '#c8561f', '#8a3414'], {cat: 'Fire & Boom', d: 9, sp: 1, visc: .08, ig: 150, bt: 600, bh: 1100, noext: 1, bto: ['black smoke', .6], tags: 'sticky', desc: 'Sticky jelly fire. Water can not stop it.'});
m('fuse', 'W', ['#e6c48e', '#c49a5a', '#a87e44', '#7a5a2c'], {cat: 'Fire & Boom', ig: 200, bt: 40, bh: 700, bto: ['ash', .5], tex: 'stripes', desc: 'Burns slowly along its length. Lay a line to your TNT.'});
m('dynamite', 'W', ['#ff7a6a', '#e0483a', '#c43a2e', '#7c1e16'], {cat: 'Fire & Boom', ig: 220, boom: [9, 2.4, 90], tex: 'stripes', tags: 'boom', desc: 'Light it and run: it waits a second, then boom.'});
m('boom putty', 'W', ['#f4f0e0', '#ded8c0', '#ccc4a8', '#a8a084'], {cat: 'Fire & Boom', boom: [13, 3.5], el: 1, beh: 'shockboom', tags: 'boom', desc: 'Safe in fire! Only a zap of electricity sets it off.'});
m('mega bomb', 'W', ['#c8ff6a', '#8ae02a', '#74c41f', '#4a8a12'], {cat: 'Fire & Boom', ig: 300, boom: [30, 6], tex: 'stripes', tags: 'boom', el: 1, beh: 'shockboom', desc: 'The biggest boom. Huge flash, everything nearby is gone.'});
m('flash powder', 'P', ['#e6e6ee', '#c8c8d4', '#b4b4c2', '#9090a0'], {cat: 'Fire & Boom', d: 12, sl: .5, ig: 200, boom: [5, .6], ft: 'white fire', tags: 'boom', desc: 'Huge bright flash, small bang.'});
m('sparkler', 'W', ['#d8d8dc', '#9a9aa2', '#86868e', '#5e5e66'], {cat: 'Fire & Boom', ig: 200, bt: 900, bh: 500, beh: 'sparkly', bto: ['ash', .4], desc: 'Throws golden sparks for ages when lit.'});
m('match', 'P', ['#ff5a4a', '#d8362a', '#bc2a20', '#7a1810'], {cat: 'Fire & Boom', d: 6, sl: .3, ig: 180, bt: 60, bh: 700, bto: ['ash', .6], desc: 'Lights from a little heat or a zap.'});
m('meteor', 'P', ['#c8b09a', '#8a7462', '#745e4e', '#4a3a30'], {cat: 'Fire & Boom', d: 80, sl: 0, beh: 'meteor', t0: 1500, tf: 1, glow: '#ff7a3a', gstr: .8, desc: 'Falls from the sky, slams the ground, leaves a meteorite.'});
m('meteorite', 'W', ['#9a8e86', '#6e625a', '#5c524b', '#3c3530'], {cat: 'Rocks & Gems', hard: .9, el: 1, rub: 'nickel dust', rs: 'metal', tex: 'speck', tags: 'magnetic', desc: 'Space iron-nickel rock.'});
// bombs that burst into something
const payloads = [
  ['fire bomb', '#ff6a3a', 'fire', 'Bursts into a ball of fire.'], ['ice bomb', '#9ae0ff', 'snow', 'Bursts into snow and freezes everything around.'],
  ['water bomb', '#4a9aff', 'water', 'A big water balloon.'], ['acid bomb', '#9be03a', 'acid', 'Splashes acid everywhere.'],
  ['seed bomb', '#8ac85a', 'flower seeds', 'Throws seeds all over.'], ['lava bomb', '#ff8a2a', 'lava', 'Splats lava around.'],
  ['glitter bomb', '#ff9ae0', 'pink glitter', 'Pure sparkle.'], ['slime bomb', '#72e05a', 'slime', 'Gooey splat.'],
  ['void bomb', '#2a1a4a', '', 'Deletes a round hole out of anything.'], ['cluster bomb', '#c8c8c8', 'gunpowder', 'Pops into burning gunpowder that keeps going.'],
];
for (const [n, c, pl, d] of payloads) m(n, 'P', c, {cat: 'Fire & Boom', d: 30, sl: .2, beh: 'bomb', p: {m: pl, r: n === 'void bomb' ? 9 : 7, cold: n === 'ice bomb'}, ig: 200, tex: 'dots', desc: d + ' Goes off when it hits something.'});
// fireworks
const fw = [
  ['red firework', '#ff3a4a', 'ball'], ['gold firework', '#ffc83a', 'willow'], ['green firework', '#4aff6a', 'ball'], ['blue firework', '#4a7aff', 'ring'],
  ['purple firework', '#b85aff', 'ring'], ['pink firework', '#ff7ad0', 'heart'], ['white firework', '#ffffff', 'crackle'], ['rainbow firework', '#ff9a3a', 'rainbow'],
];
for (const [n, c, s] of fw) m(n, 'P', c, {cat: 'Fire & Boom', d: 12, sl: .2, ig: 180, beh: 'rocket', p: {c, shape: s}, el: 1, tex: 'stripes', desc: 'Light it (or zap it) and it shoots up and bursts: ' + s + ' shape.'});
const smokes = [['red', '#e8484a'], ['orange', '#ff9a3a'], ['yellow', '#ffe04a'], ['green', '#4ad86a'], ['blue', '#4a8aff'], ['purple', '#b05aff']];
for (const [n, c] of smokes) m(n + ' smoke', 'G', c, {cat: 'Colors', d: .8, life: [200, 420, ''], ga: .7, desc: 'Coloured smoke.'});
m('smoke bomb', 'P', ['#8a8a92', '#5e5e66', '#4e4e56', '#34343a'], {cat: 'Fire & Boom', d: 14, sl: .3, ig: 150, bt: 500, bh: 200, beh: 'smokebomb', tex: 'dots', desc: 'When lit it puffs out rainbow smoke.'});

// ---------------------------------------------------------------- weather
m('cloud', 'W', ['#ffffff', '#f0f4f8', '#e0e8f0', '#c8d4e2'], {cat: 'Weather', fav: 1, hc: .05, rs: 'cloud', beh: 'cloud', p: {m: '', pr: 0}, desc: 'Just a fluffy cloud.'});
m('rain cloud', 'W', ['#c8d0dc', '#a8b4c4', '#96a4b6', '#76869c'], {cat: 'Weather', fav: 1, hc: .05, rs: 'cloud', beh: 'cloud', p: {m: 'water', pr: .006}, desc: 'Rains.'});
m('snow cloud', 'W', ['#ffffff', '#e8f0fa', '#d6e2f2', '#b8c8de'], {cat: 'Weather', hc: .05, rs: 'cloud', beh: 'cloud', p: {m: 'snow', pr: .006}, t0: -10, desc: 'Snows.'});
m('storm cloud', 'W', ['#8a8ea0', '#5e6276', '#4e5266', '#34374a'], {cat: 'Weather', hc: .05, rs: 'cloud', beh: 'cloud', p: {m: 'water', pr: .01, bolt: .00025}, desc: 'Heavy rain and lightning strikes.'});
m('hail cloud', 'W', ['#dde4ee', '#bcc8d8', '#aab8ca', '#8a9ab0'], {cat: 'Weather', hc: .05, rs: 'cloud', beh: 'cloud', p: {m: 'hail', pr: .004}, desc: 'Drops balls of ice.'});
m('acid cloud', 'W', ['#e6f0b4', '#c8d88a', '#b4c674', '#8ea254'], {cat: 'Weather', hc: .05, rs: 'cloud', beh: 'cloud', p: {m: 'acid rain', pr: .006}, desc: 'Rains acid. Made when sulfur smoke meets a cloud.'});
rx('sulfur dioxide', 'rain cloud', '', 'acid cloud', .05);
rx('sulfur dioxide', 'cloud', '', 'acid cloud', .05);
m('acid rain', 'L', ['#e2f4a8', '#b8d86a', '#a4c656', '#7e9e3a'], {cat: 'Weather', d: 10, sp: 5, cap: 4, beh: 'acid', p: {s: .02}, hot: [100, 'steam'], tags: 'water acid', desc: 'Slowly eats rock and metal.'});
m('hail', 'P', ['#ffffff', '#e2f0fb', '#cde2f4', '#a8c6e2'], {cat: 'Weather', d: 9, sl: .9, t0: -8, hot: [1, 'water'], rs: 'glass', tags: 'cold', desc: 'Bouncy ice balls.'});
m('lightning', 'G', ['#ffffff', '#fffbe6', '#e6f0ff', '#b4caff'], {cat: 'Weather', fav: 1, d: .2, t0: 3200, tf: 1, life: [3, 7, ''], beh: 'bolt', glow: '#e6eeff', gstr: 1, rs: 'glow', el: 1, desc: 'Strikes down, 3200° hot. Melts sand into glass, powers wires, starts fires.'});
m('frost', 'W', ['#ffffff', '#e6f4ff', '#cfe6fb', '#aacdf0'], {cat: 'Weather', t0: -15, hot: [1, 'water'], beh: 'frost', rs: 'sparkle', tex: 'crystal', tags: 'cold', desc: 'Creeps over cold things in pretty crystals.'});
m('rainbow mist', 'G', ['#ff8a8a', '#ffe08a', '#8affb0', '#8ab4ff'], {cat: 'Weather', d: .95, ga: .55, life: [500, 900, ''], rs: 'rainbow', glow: '#ffffff', gstr: .15, desc: 'Shimmers every colour.'});

// ---------------------------------------------------------------- power
m('battery', 'W', ['#6a6a74', '#3a3a44', '#30303a', '#1e1e26'], {cat: 'Power', fav: 1, beh: 'battery', hard: .7, tex: 'stripes', desc: 'Sends power into anything metal touching it.'});
m('spark', 'G', ['#ffffff', '#fff7a8', '#ffe45a', '#ffc81a'], {cat: 'Power', d: .5, life: [3, 6, ''], el: 1, beh: 'spark', glow: '#fff4a0', gstr: 1, rs: 'glow', desc: 'A little zap. Lights fuses, powers wires.'});
m('lamp', 'W', ['#fffbe6', '#e8e2c4', '#d6cfaa', '#b0a884'], {cat: 'Power', fav: 1, el: 1, glow: '#ffe8a0', rs: 'lit', rub: 'glass shards', tex: 'dots', desc: 'Glows warm yellow when powered.'});
const leds = [['red', '#ff3a4a'], ['orange', '#ff8a2a'], ['yellow', '#ffe03a'], ['green', '#3aff6a'], ['cyan', '#3affe6'], ['blue', '#3a6aff'], ['purple', '#b03aff'], ['white', '#ffffff']];
for (const [n, c] of leds) m(n + ' led', 'W', c, {cat: 'Power', el: 1, glow: c, rs: 'lit', rub: 'glass shards', desc: 'Lights up ' + n + ' when powered.'});
m('chill plate', 'W', ['#c8e8ff', '#88c0e8', '#74acd6', '#5288b2'], {cat: 'Power', el: 1, beh: 'coil', p: {heat: -12}, tex: 'stripes', desc: 'Gets icy cold when powered.'});
m('solar panel', 'W', ['#3a5aa8', '#22408a', '#1c3676', '#102252'], {cat: 'Power', beh: 'solar', hard: .5, tex: 'block', desc: 'Makes power when light shines on it (fire, lava, lamps).'});
m('heat sensor', 'W', ['#ff9a7a', '#d8604a', '#c0503c', '#8a3426'], {cat: 'Power', beh: 'sensor', p: {t: 60}, tex: 'dots', desc: 'Sends power when something hot (60°+) touches it.'});
m('tesla coil', 'W', ['#d8c8a8', '#a8946a', '#927e56', '#6a5a3a'], {cat: 'Power', el: 1, beh: 'tesla', tex: 'stripes', desc: 'When powered it throws lightning bolts around.'});
m('fan', 'W', ['#bcc4d0', '#8c96a6', '#7a8494', '#566070'], {cat: 'Power', el: 1, beh: 'fan', tex: 'stripes', desc: 'When powered it blows gas and light stuff upward.'});
m('electromagnet', 'W', ['#d88a5a', '#b06a3a', '#985a30', '#6a3c1e'], {cat: 'Power', el: 1, beh: 'magnet', p: {pow: 1}, tex: 'stripes', desc: 'When powered it pulls iron filings, black sand and other magnetic stuff.'});
m('speaker', 'W', ['#5a5a66', '#3a3a46', '#2e2e3a', '#1c1c24'], {cat: 'Power', el: 1, beh: 'speaker', tex: 'dots', desc: 'Beeps when powered. Higher up = higher note. Make songs!'});
m('heater', 'W', ['#ff9a6a', '#e2603a', '#c84e2e', '#8a321c'], {cat: 'Power', fav: 1, beh: 'thermo', p: {t: 450}, hc: .9, tex: 'stripes', tags: 'fireproof', desc: 'Always hot (450°).'});
m('cooler', 'W', ['#aee0ff', '#6ab8ea', '#5aa4d6', '#3a80b2'], {cat: 'Power', fav: 1, beh: 'thermo', p: {t: -60}, hc: .9, tex: 'stripes', desc: 'Always cold (-60°).'});
m('grinder', 'W', ['#a8a8b0', '#78787f', '#68686f', '#48484f'], {cat: 'Power', fav: 1, beh: 'grinder', hard: .95, tex: 'stripes', desc: 'Crushes what touches it: rock to gravel, fruit to juice, wheat to flour, beans to coffee.'});

// ---------------------------------------------------------------- weird stuff
m('clone', 'W', ['#ffe07a', '#e8b83a', '#d4a42c', '#a07a18'], {cat: 'Weird', fav: 1, hard: 1, beh: 'clone', tex: 'dots', tags: 'acidproof fireproof', desc: 'Copies the first thing that touches it, forever.'});
m('void', 'W', ['#3a2a5a', '#1a1030', '#140c26', '#0a0614'], {cat: 'Weird', fav: 1, hard: 1, beh: 'void', rs: 'glow', glow: '#6a3aff', gstr: .3, tags: 'acidproof fireproof', desc: 'Deletes anything that touches it.'});
m('drain', 'W', ['#5a6a7a', '#3a4858', '#304050', '#1e2a36'], {cat: 'Weird', hard: 1, beh: 'drain', tex: 'stripes', tags: 'acidproof fireproof', desc: 'Swallows liquids and gases only.'});
m('spring', 'W', ['#7ad0ff', '#3a9ae6', '#2e86d2', '#1e64a8'], {cat: 'Weird', hard: 1, beh: 'source', p: {m: 'water'}, tex: 'dots', desc: 'Never-ending water.'});
m('volcano vent', 'W', ['#ff8a3a', '#a8401f', '#8a3218', '#5a1e0e'], {cat: 'Weird', hard: 1, beh: 'source', p: {m: 'lava'}, t0: 1300, glow: '#ff5a1a', gstr: .5, tex: 'speck', tags: 'fireproof', desc: 'Never-ending lava.'});
m('black hole', 'W', ['#100818', '#000000', '#000000', '#000000'], {cat: 'Weird', fav: 1, hard: 1, beh: 'blackhole', tags: 'acidproof fireproof', desc: 'Sucks in everything nearby and squashes it to nothing.'});
m('white hole', 'W', ['#ffffff', '#f4f0ff', '#e6dcff', '#cbbaff'], {cat: 'Weird', hard: 1, beh: 'whitehole', glow: '#e8dcff', gstr: .6, rs: 'glow', tags: 'acidproof fireproof', desc: 'Spits out random stuff.'});
m('magnet', 'W', ['#ff4a4a', '#c82a2a', '#a8201f', '#6e1414'], {cat: 'Weird', hard: .9, beh: 'magnet', p: {pow: 0}, tex: 'stripes', desc: 'Pulls iron filings, black sand, nickel and cobalt dust.'});
m('up sand', 'P', ['#c8f0ff', '#8ad0f4', '#74bce6', '#5098c8'], {cat: 'Weird', d: 16, sl: .7, grav: -1, rs: 'sparkle', desc: 'Falls UP.'});
m('virus', 'P', ['#ff6ad8', '#d82ab0', '#c01e9c', '#8a1270'], {cat: 'Weird', d: 10, sl: .5, beh: 'virus', rs: 'glow', glow: '#ff3ac8', gstr: .25, desc: 'Infects whatever it touches. Cure turns it back.'});
m('cure', 'L', ['#e6fff0', '#9af0c0', '#7ae0a8', '#4ab884'], {cat: 'Weird', d: 10, sp: 4, beh: 'cure', glow: '#9affc0', gstr: .15, desc: 'Fixes virus back into what it was.'});
m('gloop', 'L', ['#9a8aa8', '#6e5e7c', '#5e4e6c', '#3e3248'], {cat: 'Weird', d: 20, sp: 1, visc: .15, beh: 'gloop', ig: 300, bt: 30, desc: 'Grey goo. Slowly turns everything into more gloop. Burn it!'});
m('nil dust', 'P', ['#ffffff', '#1a1a1a', '#0e0e0e', '#000000'], {cat: 'Weird', d: 10, sl: .6, beh: 'nil', rs: 'sparkle', desc: 'Anti-stuff. Anything it touches vanishes in a flash.'});
m('midas dust', 'P', ['#fff6a8', '#ffd84a', '#f0c030', '#c89a1a'], {cat: 'Weird', d: 10, sl: .5, beh: 'midas', rs: 'sparkle', glow: '#ffd84a', gstr: .2, desc: 'Turns what it touches into gold.'});
m('stone dust', 'P', ['#d8d8d8', '#aeaeae', '#9a9a9a', '#747474'], {cat: 'Weird', d: 10, sl: .5, beh: 'petrify', desc: 'Turns plants, wood and critters to stone.'});
m('stardust', 'P', ['#ffffff', '#fff4c4', '#ffe08a', '#c8b4ff'], {cat: 'Weird', d: 1.2, sl: .8, visc: .25, rs: 'sparkle', glow: '#fff0c0', gstr: .35, ig: 600, bt: 30, ft: 'ghost fire', desc: 'Floaty glowing sparkles.'});
m('rainbow sand', 'P', ['#ff5a5a', '#ffd84a', '#5aff8a', '#5a8aff'], {cat: 'Weird', d: 16, sl: .7, rs: 'rainbow', desc: 'Sand that cycles through every colour.'});
m('ghost goo', 'L', ['#e6fffb', '#a8f4ea', '#8ae6da', '#5ac8bc'], {cat: 'Weird', d: 9, sp: 2, visc: .4, beh: 'phase', ga: .6, rs: 'gas', glow: '#8affee', gstr: .2, desc: 'Sinks straight through walls (but not the unbreakable wall).'});
m('bouncy balls', 'P', ['#ff6a8a', '#ffd84a', '#5ae0ff', '#8aff6a'], {cat: 'Weird', d: 9, sl: .9, beh: 'bouncy', rs: 'bug', desc: 'Boing boing boing.'});
m('life crystal', 'W', ['#c8ffd8', '#6ae08a', '#52c874', '#2e9a50'], {cat: 'Weird', hard: .8, beh: 'lifecrystal', glow: '#6aff8a', gstr: .4, rs: 'sparkle', tex: 'crystal', desc: 'Makes plants nearby grow super fast.'});
m('frost crystal', 'W', ['#ffffff', '#c8ecff', '#a4d8fa', '#74b4e6'], {cat: 'Weird', hard: .8, beh: 'emit', p: {m: 'cold fire', pr: .03}, t0: -80, tf: 1, glow: '#9ae0ff', gstr: .4, rs: 'sparkle', tex: 'crystal', tags: 'cold', desc: 'Breathes freezing cold fire.'});
m('neverthaw ice', 'W', ['#e6f0ff', '#a8c8ff', '#8ab0f4', '#5a84d4'], {cat: 'Weird', hard: .8, beh: 'everice', t0: -30, rs: 'glass', tex: 'crystal', tags: 'cold', desc: 'Magic ice that never melts and freezes any water it touches.'});
m('mini sun', 'W', ['#ffffff', '#fff4a8', '#ffd84a', '#ff9a2a'], {cat: 'Weird', hard: 1, beh: 'thermo', p: {t: 3000}, glow: '#ffe08a', gstr: 1, rs: 'glow', hc: 1, tags: 'fireproof acidproof', desc: 'A tiny star. 3000° forever.'});
m('glow goo', 'L', ['#e6ffb0', '#b4ff4a', '#9ae63a', '#6ab424'], {cat: 'Weird', d: 10.5, sp: 2, visc: .3, glow: '#b4ff4a', gstr: .6, rs: 'liquid', desc: 'Glows in the dark.'});
m('chaos dust', 'P', ['#ff4ad8', '#4ad8ff', '#ffd84a', '#4aff8a'], {cat: 'Weird', d: 10, sl: .6, beh: 'chaos', rs: 'rainbow', desc: 'Turns things into something random. Who knows what.'});
