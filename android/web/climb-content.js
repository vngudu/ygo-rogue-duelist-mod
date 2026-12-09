// Labyrinth Run built-in content (user, 2026-12-08), all in the effect language of climb-engine.js, so the editor
// (climb-editor.js) can change or copy any of it. Art is a card id from the game's card database (only its art square
// is shown) or an uploaded image (data URL). The custom pack in saves/climb-content.json is laid over this one.
//
// Targets in ops are relative to whoever acts: target (the chosen enemy for your cards, you for an enemy's move),
// foes (every opponent), randomFoe, self, allies (your side), attacker (in a trigger: who attacked).
// Damage and block: pct of the actor's ATK/DEF plus flat; times can be 'X' (the energy spent on an X-cost card).

export const DEFAULT_CONTENT={
 // ---- Powers (statuses on a fighter). decay: turnEnd / turnStart (lose 1 stack then) or all (removed at turn end). ----
 powers:{
  weak:{name:'Weakened',debuff:true,decay:'turnEnd',mods:{dealt:.75},text:'Deals 25% less attack damage.'},
  vuln:{name:'Exposed',debuff:true,decay:'turnEnd',mods:{taken:1.5},text:'Takes 50% more attack damage.'},
  frail:{name:'Frail',debuff:true,decay:'turnEnd',mods:{blockMult:.75},text:'Gains 25% less block.'},
  bound:{name:'Revealing Light',debuff:true,decay:'turnEnd',mods:{noAttack:true},text:'Cannot attack.'},
  poison:{name:'Poison',debuff:true,decay:'turnStart',decayBy:100,triggers:[{on:'turnStart',ops:[{op:'loseLp',n:'stacks',target:'self'}]}],text:'Loses LP equal to its stacks at the start of its turn, then 100 fades.'},
  thorns:{name:'Thorns',triggers:[{on:'attacked',ops:[{op:'damage',flat:'stacks',target:'attacker',noAttack:true}]}],text:'Whenever attacked, deals its stacks as damage to the attacker.'},
  metallicize:{name:'Metal Skin',triggers:[{on:'turnEnd',ops:[{op:'block',flat:'stacks',target:'self'}]}],text:'Gains its stacks as block at the end of its turn.'},
  regen:{name:'Regeneration',decay:'turnEnd',decayBy:100,triggers:[{on:'turnEnd',ops:[{op:'heal',n:'stacks',target:'self'}]}],text:'Heals its stacks at the end of its turn, then 100 fade.'},
  ritual:{name:'Dark Ritual',triggers:[{on:'turnEnd',ops:[{op:'atk',n:'stacks',target:'self'}]}],text:'Gains ATK equal to its stacks at the end of its turn.'},
  fury:{name:'Fury',triggers:[{on:'foeSpell',ops:[{op:'atk',n:'stacks',target:'self'}]}],text:'Gains ATK equal to its stacks whenever its opponent plays a Spell.'},
  artifact:{name:'Artifact',mods:{artifact:true},text:'Negates the next debuff per stack.'},
  intangible:{name:'Intangible',decay:'turnEnd',mods:{cap:50},text:'Damage and LP loss are reduced to 50.'},
  barricade:{name:'Barricade',mods:{keepBlock:true},text:'Block is not removed at the start of its turn.'},
  buffer:{name:'Buffer',mods:{buffer:true},text:'Prevents the next LP loss per stack.'},
  shield:{name:'Kuriboh',mods:{shield:true},text:'The next attack per stack deals no damage.'},
  tempAtk:{name:'ATK this turn',decay:'all',mods:{atkPerStack:1},text:'ATK up until the end of the turn.'},
  tempDef:{name:'DEF this turn',decay:'all',mods:{defPerStack:1},text:'DEF up until the end of the turn.'},
  freeCard:{name:'Free card',mods:{freeCards:true},text:'The next card per stack costs 0.'},
  noDraw:{name:'No draw',decay:'all',mods:{noDraw:true},text:'Cannot draw cards this turn.'},
  drawUp:{name:'Draw',hint:'Next turn, draw {n} more.',decay:'turnStart',mods:{drawPerStack:1},text:'Draw this many more cards next turn.'},
  energyUp:{name:'Energized',decay:'turnStart',mods:{energyPerStack:1},text:'Gain this much more energy next turn.'},
  timaeus:{name:'Eye of Timaeus',triggers:[{on:'turnStart',ops:[{op:'atk',n:{per:'stacks',n:200},target:'self'}]}],text:'ATK +200 per stack at the start of each turn.'},
  circle:{name:'Dark Magical Circle',mods:{drawPerStack:1},text:'Draw 1 more card each turn per stack.'},
  absorb:{name:'Spell Absorption',triggers:[{on:'spellPlayed',ops:[{op:'heal',n:{per:'stacks',n:100},target:'self'}]}],text:'Gains 100 LP per stack whenever it plays a Spell.'},
  dmgUp:{name:'Spell Power',mods:{dealtFlatPerStack:1},text:'Attacks deal this much more damage.'},
  // Hero sets (user, 2026-12-08): Harpie Lady, Kuriboh, Exodia, Flame Swordsman, The Legendary Fisherman, Jinzo
  hunt:{name:"Harpies' Hunting Ground",triggers:[{on:'cardPlayed',ops:[{op:'damage',flat:'stacks',target:'randomFoe',noAttack:true}]}],text:'Whenever it plays a card, deals its stacks as damage to a random enemy.'},
  swarm:{name:'Kuriboh Swarm',triggers:[{on:'exhausted',ops:[{op:'block',flat:'stacks',target:'self'}]}],text:'Gains its stacks as block whenever a card is banished.'},
  forbidden:{name:'The Forbidden One',triggers:[{on:'drawn',cond:{is:'holding',tag:'Forbidden One',min:4,distinct:true},ops:[{op:'win'}]},{on:'cardPlayed',cond:{is:'holding',tag:'Forbidden One',min:4,distinct:true},ops:[{op:'win'}]},{on:'turnStart',cond:{is:'holding',tag:'Forbidden One',min:4,distinct:true},ops:[{op:'win'}]}],text:'Holding the four different limbs of the Forbidden One wins the duel.'},
  necross:{name:'Exodia Necross',triggers:[{on:'turnStart',ops:[{op:'atk',n:{per:'tagged',tag:'Forbidden One',n:1},target:'self'}]}],text:'At the start of its turn, gains ATK equal to its stacks for each Forbidden One limb in hand.'},
  peace:{name:'Messenger of Peace',triggers:[{on:'turnStart',ops:[{op:'apply',power:'weak',n:1,target:'foes'}]}],text:'At the start of its turn, applies 1 Weakened to all enemies.'},
  burn:{name:'Burning',debuff:true,decay:'turnStart',decayBy:200,triggers:[{on:'turnStart',ops:[{op:'loseLp',n:'stacks',target:'self'}]}],text:'Loses LP equal to its stacks at the start of its turn, then 200 fade.'},
  salamandra:{name:'Salamandra',triggers:[{on:'spellPlayed',ops:[{op:'apply',power:'burn',n:'stacks',target:'randomFoe'}]}],text:'Whenever it plays a Spell, applies its stacks as Burning to a random enemy.'},
  burnland:{name:'Burning Land',triggers:[{on:'turnStart',ops:[{op:'apply',power:'burn',n:'stacks',target:'foes'}]}],text:'At the start of its turn, applies its stacks as Burning to all enemies.'},
  flames:{name:'Spirit of Flames',triggers:[{on:'turnStart',ops:[{op:'atk',n:'stacks',target:'self'}]}],text:'Gains ATK equal to its stacks at the start of its turn.'},
  umi:{name:'Umi',mods:{dealtFlatPerStack:1},triggers:[{on:'turnStart',ops:[{op:'block',flat:'stacks',target:'self'}]}],text:'Attacks deal its stacks more damage; gains its stacks as block at the start of its turn.'},
  machineKing:{name:'Perfect Machine King',triggers:[{on:'cardPlayed',ops:[{op:'atk',n:'stacks',target:'self'}]}],text:'Gains ATK equal to its stacks whenever it plays a card.'},
  decree:{name:'Royal Decree',debuff:true,triggers:[{on:'turnStart',ops:[{op:'removePower',power:'buffs',target:'self'}]}],text:'Loses all its buffs at the start of its turn.'},
  archfiend:{name:'Cyber Archfiend',mods:{drawPerStack:1},text:'Draws 1 more card each turn per stack.'},
  // Staples, relics and consumables (user, 2026-12-08)
  gravity:{name:'Gravity Bind',debuff:true,mods:{dealt:.8},text:'Deals 20% less attack damage.'},
  ghost:{name:'Concealed',decay:'turnStart',mods:{cap:50},text:'Damage and LP loss are reduced to 50 until the start of its next turn.'},
  // Part 2 (user, 2026-12-08): heroes up to Eternity Code, later staples and opponents.
  shining:{name:"Blue-Eyes Shining Dragon",mods:{dealtFlatPerStack:1},text:"Attacks deal its stacks more damage."},
  darkMetal:{name:"Red-Eyes Darkness Metal Dragon",triggers:[{on:"turnStart",ops:[{op:"fetch",from:"discard",n:"stacks",choose:false}]}],text:"At the start of its turn, puts its stacks in random cards from the Graveyard into its hand."},
  divine:{name:"Elemental HERO Divine Neos",triggers:[{on:"turnStart",ops:[{op:"randomCard",n:"stacks",filter:{tag:"HERO Fusion"}}]}],text:"At the start of its turn, adds its stacks in random HERO Fusion cards to its hand."},
  infinity:{name:"Cyber Dragon Infinity",triggers:[{on:"cardPlayed",ops:[{op:"block",flat:"stacks"}]}],text:"Gains its stacks as block whenever it plays a card."},
  stardust:{name:"Stardust Dragon",triggers:[{on:"attacked",ops:[{op:"block",flat:"stacks"}]}],text:"Gains its stacks as block whenever it is attacked."},
  overlay:{name:"Overlay Unit",text:"Used up by Xyz cards for extra effects."},
  tactics:{name:"Xyz Change Tactics",triggers:[{on:"turnStart",ops:[{op:"apply",power:"overlay",n:"stacks",target:"self"}]}],text:"At the start of its turn, gains its stacks as Overlay Units."},
  pendulum:{name:"Pendulum Scale",triggers:[{on:"turnStart",ops:[{op:"fetch",from:"discard",n:"stacks",choose:false}]}],text:"At the start of its turn, puts its stacks in random cards from the Graveyard into its hand."},
  cyberse:{name:"Cyberse Quantum Dragon",triggers:[{on:"exhausted",ops:[{op:"damage",flat:"stacks",target:"randomFoe",noAttack:true}]}],text:"Whenever a card is banished, deals its stacks as damage to a random enemy."},
  // Part 3 (user, 2026-12-08): eight more heroes from the iconic-monsters list.
  charm:{name:"Ebon Illusion",triggers:[{on:"turnStart",ops:[{op:"apply",power:"vuln",n:1,target:"foes"},{op:"apply",power:"weak",n:1,target:"foes"}]}],text:"At the start of its turn, applies 1 Exposed and 1 Weakened to all enemies."},
  chaosEnvoy:{name:"Envoy of Chaos",triggers:[{on:"exhausted",ops:[{op:"atk",n:"stacks",target:"self",temp:true}]}],text:"Whenever a card is banished, gains its stacks as ATK this turn."},
  yubel:{name:"Yubel",triggers:[{on:"damaged",ops:[{op:"damage",flat:"stacks",target:"randomFoe",noAttack:true}]}],text:"Whenever it takes damage, deals its stacks as damage to a random enemy."},
  destiny:{name:"Destiny Board",triggers:[{on:"turnStart",ops:[{op:"loseLp",n:{per:"stacks",n:1},target:"foes"},{op:"apply",power:"destiny",n:300,target:"self"}]}],text:"At the start of its turn, all enemies lose LP equal to its stacks, then it gains 300 more stacks."},
  crystal:{name:"Crystal",triggers:[{on:"turnEnd",ops:[{op:"block",flat:{per:"stacks",n:60}}]}],text:"Gains 60 block per stack at the end of its turn."},
  ruins:{name:"Ancient City - Rainbow Ruins",triggers:[{on:"turnStart",cond:{is:"has",who:"self",power:"crystal",min:4},ops:[{op:"draw",n:"stacks"}]}],text:"At the start of its turn, with 4+ Crystals, draws its stacks in cards."},
  powerforce:{name:"Absolute Powerforce",triggers:[{on:"turnStart",ops:[{op:"multiplyBlock",x:0,target:"foes"},{op:"damage",flat:"stacks",target:"foes",noAttack:true}]}],text:"At the start of its turn, all enemies lose their block, then take its stacks as damage."},
  garden:{name:"Black Garden",triggers:[{on:"turnStart",ops:[{op:"apply",power:"poison",n:"stacks",target:"foes"}]}],text:"At the start of its turn, applies its stacks as Poison to all enemies."},
  photon:{name:"Photon Charge",mods:{energyPerStack:1},text:"Gains 1 more energy each turn per stack."},
  phantom:{name:"The Phantom Knights",triggers:[{on:"trapTriggered",ops:[{op:"damage",flat:"stacks",target:"randomFoe",noAttack:true}]}],text:"Whenever one of its traps triggers, deals its stacks as damage to a random enemy."},
  // Part 4 (user, 2026-12-08): eight more heroes, each with a mechanic the others lack.
  armed:{name:"Level Up",triggers:[{on:"exhausted",ops:[{op:"atk",n:"stacks",target:"self"}]}],text:"Whenever a card is banished, gains its stacks as ATK for the rest of the duel."},
  lightsworn:{name:"Light Barrier",triggers:[{on:"milled",ops:[{op:"damage",flat:"stacks",target:"randomFoe",noAttack:true}]}],text:"Whenever cards are sent from its deck to the Graveyard, deals its stacks as damage to a random enemy."},
  fairy:{name:"Ancient Fairy",triggers:[{on:"healed",ops:[{op:"damage",flat:"stacks",target:"randomFoe",noAttack:true}]}],text:"Whenever it gains LP, deals its stacks as damage to a random enemy."},
  artemis:{name:"Bountiful Artemis",triggers:[{on:"healed",ops:[{op:"block",flat:"stacks"}]}],text:"Whenever it gains LP, gains its stacks as block."},
  dhStrike:{name:"Destiny Strike",hint:"Set a {n} Destiny Strike: it hits a random enemy at the start of your next turn.",triggers:[{on:"turnStart",ops:[{op:"damage",flat:"stacks",target:"randomFoe",noAttack:true},{op:"removePower",power:"dhStrike",target:"self"}]}],text:"At the start of its next turn, deals its stacks as damage to a random enemy, then fades."},
  clock:{name:"Clock Tower Prison",triggers:[{on:"turnStart",ops:[{op:"apply",power:"dhStrike",n:"stacks",target:"self"},{op:"apply",power:"clock",n:150,target:"self"}]}],text:"At the start of its turn, adds its stacks to Destiny Strike, then gains 150 more stacks."},
  colosseum:{name:"Colosseum",triggers:[{on:"cardPlayed",ops:[{op:"damage",flat:"stacks",target:"randomFoe",noAttack:true}]}],text:"Whenever it plays a card, deals its stacks as damage to a random enemy."},
  monarch:{name:"March of the Monarchs",triggers:[{on:"discarded",ops:[{op:"block",flat:"stacks"}]}],text:"Whenever it discards a card, gains its stacks as block."},
  domain:{name:"Domain of the True Monarchs",triggers:[{on:"discarded",ops:[{op:"damage",flat:"stacks",target:"randomFoe",noAttack:true}]}],text:"Whenever it discards a card, deals its stacks as damage to a random enemy."},
  spellc:{name:"Spell Counter",text:"Spell Counters. Some cards deal more per counter, others spend them all."},
  citadel:{name:"Magical Citadel",triggers:[{on:"spellPlayed",ops:[{op:"apply",power:"spellc",n:"stacks",target:"self"}]}],text:"Whenever it plays a Spell, gains its stacks in Spell Counters."},
  areaZero:{name:"Area Zero",triggers:[{on:"turnEnd",cond:{is:"handSize",max:2},ops:[{op:"apply",power:"energyUp",n:"stacks",target:"self"}]}],text:"At the end of its turn, with 2 or fewer cards in hand, gains its stacks in energy next turn."},
  hercules:{name:"Hercules Base",triggers:[{on:"spellPlayed",cond:{is:"handSize",max:2},ops:[{op:"draw",n:"stacks"}]}],text:"Whenever it plays a Spell with 2 or fewer cards in hand, draws its stacks in cards."}
 },

 // ---- Cards ----
 cards:{
  2314238:{pool:['46986414'],name:'Dark Magic Attack',type:'spell',cost:1,rarity:'starter',ops:[{op:'damage',pct:.25,target:'target'}],up:{ops:[{op:'damage',pct:.35,target:'target'}]}},
  82404868:{pool:['46986414'],name:'Dark Magic Veil',type:'spell',cost:1,rarity:'starter',ops:[{op:'block',pct:.25}],up:{ops:[{op:'block',pct:.35}]}},
  63391643:{pool:['46986414'],name:'Thousand Knives',type:'spell',cost:2,rarity:'common',ops:[{op:'damage',pct:.4,target:'target'},{op:'apply',power:'vuln',n:2,target:'target'}],up:{ops:[{op:'damage',pct:.5,target:'target'},{op:'apply',power:'vuln',n:3,target:'target'}]}},
  49702428:{pool:['46986414'],name:'Dark Burning Attack',type:'spell',cost:1,rarity:'common',ops:[{op:'damage',pct:.2,target:'foes'}],up:{ops:[{op:'damage',pct:.3,target:'foes'}]}},
  59514116:{pool:['46986414'],name:'Secrets of Dark Magic',type:'spell',cost:1,rarity:'common',ops:[{op:'draw',n:2}],up:{ops:[{op:'draw',n:3}]}},
  73616671:{pool:['46986414'],name:'Illusion Magic',type:'spell',cost:0,rarity:'common',ops:[{op:'block',pct:.15},{op:'draw',n:1}],up:{ops:[{op:'block',pct:.25},{op:'draw',n:1}]}},
  67775894:{pool:['46986414'],name:'Wonder Wand',type:'spell',cost:1,rarity:'common',keywords:{exhaust:true},ops:[{op:'atk',n:300},{op:'draw',n:1}],up:{ops:[{op:'atk',n:500},{op:'draw',n:1}]}},
  99789342:{pool:['46986414'],name:'Dark Magic Curtain',type:'spell',cost:0,rarity:'common',keywords:{exhaust:true},ops:[{op:'loseLp',n:800,target:'self'},{op:'energy',n:2}],up:{ops:[{op:'loseLp',n:500,target:'self'},{op:'energy',n:2}]}},
  81210420:{pool:['46986414'],name:'Magical Hats',type:'trap',cost:1,rarity:'common',trap:{on:'attacked'},ops:[{op:'block',pct:.6}],up:{ops:[{op:'block',pct:.85}]}},
  7922915:{pool:['46986414'],name:'Magician Navigation',type:'trap',cost:1,rarity:'common',trap:{on:'attacked'},ops:[{op:'apply',power:'weak',n:2,target:'attacker'},{op:'block',pct:.25}],up:{ops:[{op:'apply',power:'weak',n:3,target:'attacker'},{op:'block',pct:.4}]}},
  70168345:{pool:['46986414'],name:'Dark Magic Twin Burst',type:'spell',cost:2,rarity:'uncommon',ops:[{op:'damage',pct:.25,times:2,target:'target'}],up:{ops:[{op:'damage',pct:.32,times:2,target:'target'}]}},
  28553439:{pool:['46986414'],name:'Magical Dimension',type:'spell',cost:2,rarity:'uncommon',ops:[{op:'damage',pct:.45,target:'target'},{op:'if',cond:{is:'killed'},ops:[{op:'energy',n:2}]}],up:{ops:[{op:'damage',pct:.6,target:'target'},{op:'if',cond:{is:'killed'},ops:[{op:'energy',n:2}]}]}},
  91595718:{pool:['46986414'],name:'Book of Secret Arts',type:'spell',cost:1,rarity:'uncommon',keywords:{exhaust:true},ops:[{op:'atk',n:300},{op:'def',n:300}],up:{ops:[{op:'atk',n:500},{op:'def',n:500}]}},
  67227834:{pool:['46986414'],name:'Magic Formula',type:'spell',cost:1,rarity:'uncommon',keywords:{exhaust:true},ops:[{op:'atk',n:500},{op:'heal',n:500}],up:{ops:[{op:'atk',n:700},{op:'heal',n:800}]}},
  60709218:{pool:['46986414'],name:'Bond Between Teacher and Student',type:'spell',cost:2,rarity:'uncommon',ops:[{op:'block',pct:.35},{op:'apply',power:'weak',n:2,target:'foes'}],up:{ops:[{op:'block',pct:.5},{op:'apply',power:'weak',n:3,target:'foes'}]}},
  13604200:{pool:['46986414'],name:"Sage's Stone",type:'spell',cost:1,rarity:'uncommon',keywords:{exhaust:true},ops:[{op:'addCard',card:'38033121',n:2,to:'hand'}],up:{ops:[{op:'addCard',card:'38033121',n:3,to:'hand'}]}},
  38033121:{name:'Dark Magician Girl',type:'spell',cost:0,rarity:'special',keywords:{exhaust:true},ops:[{op:'damage',pct:.2,target:'target'}]},
  51481927:{pool:['46986414'],name:'Spell Absorption',type:'power',cost:1,rarity:'uncommon',ops:[{op:'apply',power:'absorb',n:1,target:'self'}],up:{cost:0}},
  62279055:{name:'Magic Cylinder',type:'trap',cost:2,rarity:'uncommon',trap:{on:'attacked',negate:true},ops:[{op:'reflect'}],up:{cost:1}},
  87880531:{unlock:1,pool:['46986414'],name:'Diffusion Wave-Motion',type:'spell',cost:3,rarity:'rare',ops:[{op:'damage',pct:.55,target:'foes'}],up:{ops:[{op:'damage',pct:.7,target:'foes'}]}},
  44095762:{name:'Mirror Force',type:'trap',cost:3,rarity:'rare',keywords:{exhaust:true},trap:{on:'attacked',negate:true},ops:[{op:'negateTurn'},{op:'damage',pct:.3,target:'foes'}],up:{cost:2}},
  72302403:{name:'Swords of Revealing Light',type:'spell',cost:2,rarity:'rare',keywords:{exhaust:true},ops:[{op:'apply',power:'bound',n:1,target:'foes'}],up:{cost:1}},
  1784686:{unlock:1,pool:['46986414'],name:'The Eye of Timaeus',type:'power',cost:2,rarity:'rare',ops:[{op:'apply',power:'timaeus',n:1,target:'self'}],up:{cost:1}},
  47222536:{unlock:2,pool:['46986414'],name:'Dark Magical Circle',type:'power',cost:2,rarity:'rare',ops:[{op:'apply',power:'circle',n:1,target:'self'}],up:{cost:1}},
  // New in the effect language: X cost, choices, poison, discover, scry, statuses
  75190122:{unlock:2,pool:['46986414'],name:'Dark Burning Magic',type:'spell',cost:'X',rarity:'rare',ops:[{op:'damage',pct:.2,times:'X',target:'foes'}],up:{ops:[{op:'damage',pct:.2,times:'X+1',target:'foes'}]}},
  'spellbook-secrets':{unlock:3,pool:['46986414'],name:'Spellbook of Secrets',art:23314220,type:'spell',cost:1,rarity:'uncommon',keywords:{exhaust:true},ops:[{op:'discover',filter:{type:'spell'},n:3,costZero:true}],up:{keywords:{exhaust:false}}},
  41735184:{pool:['46986414'],name:'Dark Magic Inheritance',type:'spell',cost:0,rarity:'common',ops:[{op:'scry',n:3},{op:'draw',n:1}],up:{ops:[{op:'scry',n:5},{op:'draw',n:1}]}},
  12930501:{unlock:3,pool:['46986414'],name:'Dark Spell Regeneration',type:'spell',cost:1,rarity:'uncommon',keywords:{exhaust:true},ops:[{op:'fetch',from:'discard',n:1,choose:true}],up:{cost:0}},
  8842266:{name:'Poison of the Old Man',type:'spell',cost:1,rarity:'common',ops:[{op:'apply',power:'poison',n:600,target:'target'}],up:{ops:[{op:'apply',power:'poison',n:900,target:'target'}]}},
  96677818:{pool:['46986414'],name:'Spellbook Organization',type:'spell',cost:1,rarity:'common',keywords:{retain:true},ops:[{op:'block',pct:.2},{op:'discard',n:1,choose:true},{op:'draw',n:2}],up:{ops:[{op:'block',pct:.3},{op:'discard',n:1,choose:true},{op:'draw',n:2}]}},
  // Statuses and curses enemies give you
  13945283:{name:'Illusion',art:13945283,type:'status',cost:0,rarity:'special',keywords:{unplayable:true,ethereal:true},ops:[]},
  84970821:{name:'Curse of Darkness',type:'curse',cost:0,rarity:'special',keywords:{unplayable:true},inHandEnd:[{op:'loseLp',n:200,target:'self'}],ops:[]},
  // ---- Harpie Lady: many small hits, cards that add cards, extra damage per hit ----
  91932350:{name:"Talon Strike",type:'spell',cost:1,rarity:'starter',pool:['76812113'],ops:[{op:'damage',pct:.15,target:'target',times:2}],up:{ops:[{op:'damage',pct:.2,target:'target',times:2}]}},
  54415063:{name:"Wing Guard",type:'spell',cost:1,rarity:'starter',pool:['76812113'],ops:[{op:'block',pct:.3}],up:{ops:[{op:'block',pct:.4}]}},
  27927359:{name:"Sister Swoop",type:'spell',cost:1,rarity:'common',pool:['76812113'],ops:[{op:'damage',pct:.12,target:'target',times:3}],up:{ops:[{op:'damage',pct:.15,target:'target',times:3}]}},
  90219263:{name:"Elegant Egotist",type:'spell',cost:1,rarity:'common',pool:['76812113'],keywords:{exhaust:true},ops:[{op:'addCard',card:'91932350',n:2,to:'hand',costZero:true}],up:{ops:[{op:'addCard',card:'91932350',n:3,to:'hand',costZero:true}]}},
  45778932:{name:"Rising Air Current",type:'spell',cost:0,rarity:'common',pool:['76812113'],ops:[{op:'atk',n:300,temp:true},{op:'draw',n:1}],up:{ops:[{op:'atk',n:500,temp:true},{op:'draw',n:1}]}},
  63356631:{name:"Phoenix Wing Wind Blast",type:'trap',cost:1,rarity:'common',pool:['76812113'],trap:{on:'attacked'},ops:[{op:'block',pct:.35},{op:'damage',pct:.15,target:'attacker',noAttack:true}],up:{ops:[{op:'block',pct:.5},{op:'damage',pct:.2,target:'attacker',noAttack:true}]}},
  80316585:{name:"Cyber Harpie Lady",type:'spell',cost:2,rarity:'uncommon',pool:['76812113'],ops:[{op:'damage',pct:.15,target:'target',times:4}],up:{ops:[{op:'damage',pct:.15,target:'target',times:5}]}},
  75782277:{name:"Harpies' Hunting Ground",type:'power',cost:1,rarity:'uncommon',pool:['76812113'],ops:[{op:'apply',power:'hunt',n:150,target:'self'}],up:{ops:[{op:'apply',power:'hunt',n:250,target:'self'}]}},
  98252586:{name:"Follow Wind",type:'power',cost:1,rarity:'uncommon',pool:['76812113'],ops:[{op:'apply',power:'dmgUp',n:100,target:'self'}],up:{ops:[{op:'apply',power:'dmgUp',n:150,target:'self'}]}},
  4178474:{unlock:3,name:"Raigeki Break",type:'trap',cost:1,rarity:'uncommon',pool:['76812113'],trap:{on:'damaged'},ops:[{op:'damage',pct:.5,target:'attacker',noAttack:true}],up:{ops:[{op:'damage',pct:.7,target:'attacker',noAttack:true}]}},
  12181376:{unlock:1,name:"Triangle Ecstasy Spark",type:'spell',cost:1,rarity:'rare',pool:['76812113'],ops:[{op:'atk',n:800,temp:true},{op:'draw',n:1}],up:{ops:[{op:'atk',n:1100,temp:true},{op:'draw',n:1}]}},
  18144506:{unlock:1,name:"Harpie's Feather Duster",type:'spell',cost:2,rarity:'rare',pool:['76812113'],keywords:{exhaust:true},ops:[{op:'removePower',power:'buffs',target:'foes'},{op:'damage',pct:.3,target:'foes'}],up:{cost:1}},
  12206212:{unlock:2,name:"Harpie Lady Sisters",type:'spell',cost:3,rarity:'rare',pool:['76812113'],ops:[{op:'damage',pct:.15,target:'foes',times:3}],up:{ops:[{op:'damage',pct:.15,target:'foes',times:4}]}},
  52040216:{unlock:2,name:"Harpie's Pet Dragon",type:'spell',cost:2,rarity:'rare',pool:['76812113'],ops:[{op:'damage',pct:.3,flat:{per:'cardsThisTurn',n:200},target:'target'}],up:{ops:[{op:'damage',pct:.4,flat:{per:'cardsThisTurn',n:250},target:'target'}]}},
  55608151:{unlock:3,name:"Gryphon Wing",type:'trap',cost:1,rarity:'rare',pool:['76812113'],trap:{on:'attacked',negate:true},ops:[{op:'apply',power:'weak',n:2,target:'attacker'}],up:{ops:[{op:'apply',power:'weak',n:3,target:'attacker'},{op:'draw',n:1}]}},
  // ---- Kuriboh: high DEF, block that lasts, Kuriboh Tokens, damage from your block ----
  'kuri-tackle':{name:"Kuri Tackle",art:40640057,type:'spell',cost:1,rarity:'starter',pool:['40640057'],ops:[{op:'damage',pct:.3,target:'target'}],up:{ops:[{op:'damage',pct:.4,target:'target'}]}},
  25880422:{name:"Block Attack",type:'spell',cost:1,rarity:'starter',pool:['40640057'],ops:[{op:'block',pct:.25}],up:{ops:[{op:'block',pct:.35}]}},
  'kuri-token':{name:"Kuriboh Token",art:40640057,type:'spell',cost:0,rarity:'special',keywords:{exhaust:true,ethereal:true},ops:[{op:'block',pct:.12}],up:{ops:[{op:'block',pct:.18}]}},
  12607053:{name:"Waboku",type:'trap',cost:1,rarity:'common',pool:['40640057'],trap:{on:'attacked',negate:true},ops:[],up:{ops:[{op:'block',pct:.2}]}},
  56120475:{name:"Sakuretsu Armor",type:'power',cost:1,rarity:'common',pool:['40640057'],ops:[{op:'apply',power:'thorns',n:200,target:'self'}],up:{ops:[{op:'apply',power:'thorns',n:300,target:'self'}]}},
  21598948:{name:"Fairy Box",type:'trap',cost:1,rarity:'common',pool:['40640057'],trap:{on:'attacked'},ops:[{op:'block',pct:.4},{op:'apply',power:'weak',n:1,target:'attacker'}],up:{ops:[{op:'block',pct:.55},{op:'apply',power:'weak',n:1,target:'attacker'}]}},
  29389368:{name:"Nutrient Z",type:'trap',cost:1,rarity:'common',pool:['40640057'],trap:{on:'damaged'},ops:[{op:'heal',n:800}],up:{ops:[{op:'heal',n:1200}]}},
  40703222:{name:"Multiply",type:'spell',cost:1,rarity:'uncommon',pool:['40640057'],ops:[{op:'addCard',card:'kuri-token',n:3,to:'hand'}],up:{ops:[{op:'addCard',card:'kuri-token',n:4,to:'hand'}]}},
  31305911:{name:"Marshmallon",type:'spell',cost:1,rarity:'uncommon',pool:['40640057'],ops:[{op:'damage',flat:{per:'block',n:1},target:'target'}],up:{cost:0}},
  88789641:{name:"Hallowed Life Barrier",type:'power',cost:1,rarity:'uncommon',pool:['40640057'],ops:[{op:'apply',power:'metallicize',n:300,target:'self'}],up:{ops:[{op:'apply',power:'metallicize',n:450,target:'self'}]}},
  22359980:{name:"Mirror Wall",type:'spell',cost:2,rarity:'uncommon',pool:['40640057'],ops:[{op:'multiplyBlock',x:2}],up:{cost:1}},
  14315573:{unlock:3,name:"Negate Attack",type:'trap',cost:2,rarity:'uncommon',pool:['40640057'],trap:{on:'attacked',negate:true},ops:[{op:'negateTurn'}],up:{cost:1}},
  47852924:{unlock:3,name:"Soul of the Pure",type:'spell',cost:1,rarity:'uncommon',pool:['40640057'],keywords:{exhaust:true},ops:[{op:'heal',n:800},{op:'block',pct:.15}],up:{ops:[{op:'heal',n:1200},{op:'block',pct:.2}]}},
  36361633:{unlock:2,name:"Threatening Roar",type:'spell',cost:1,rarity:'uncommon',pool:['40640057'],keywords:{exhaust:true},ops:[{op:'apply',power:'bound',n:1,target:'target'}],up:{cost:0}},
  73915051:{unlock:1,name:"Scapegoat",type:'spell',cost:2,rarity:'rare',pool:['40640057'],keywords:{exhaust:true},ops:[{op:'apply',power:'shield',n:2,target:'self'}],up:{cost:1}},
  17078030:{unlock:1,name:"Wall of Revealing Light",type:'power',cost:2,rarity:'rare',pool:['40640057'],ops:[{op:'apply',power:'barricade',n:1,target:'self'}],up:{cost:1}},
  'kuri-swarm':{unlock:2,name:"Kuriboh Swarm",art:40640057,type:'power',cost:1,rarity:'rare',pool:['40640057'],ops:[{op:'apply',power:'swarm',n:200,target:'self'}],up:{ops:[{op:'apply',power:'swarm',n:300,target:'self'}]}},
  // ---- Exodia: draw and keep cards, hold the four limbs to win at once ----
  2468169:{name:"Sealmaster Strike",type:'spell',cost:1,rarity:'starter',pool:['33396948'],ops:[{op:'damage',pct:.3,target:'target'}],up:{ops:[{op:'damage',pct:.4,target:'target'}]}},
  97809599:{name:"Seal of the Ancients",type:'spell',cost:1,rarity:'starter',pool:['33396948'],ops:[{op:'block',pct:.3}],up:{ops:[{op:'block',pct:.4}]}},
  7902349:{name:"Left Arm of the Forbidden One",type:'spell',cost:0,rarity:'uncommon',pool:['33396948'],keywords:{unplayable:true,retain:true},tags:['Forbidden One'],inHandEnd:[{op:'block',pct:.1}],onDraw:[{op:'if',cond:{is:'holding',tag:'Forbidden One',min:4,distinct:true},ops:[{op:'win'}]}],ops:[]},
  70903634:{name:"Right Arm of the Forbidden One",type:'spell',cost:0,rarity:'uncommon',pool:['33396948'],keywords:{unplayable:true,retain:true},tags:['Forbidden One'],inHandEnd:[{op:'damage',pct:.1,target:'randomFoe',noAttack:true}],onDraw:[{op:'if',cond:{is:'holding',tag:'Forbidden One',min:4,distinct:true},ops:[{op:'win'}]}],ops:[]},
  44519536:{name:"Left Leg of the Forbidden One",type:'spell',cost:0,rarity:'uncommon',pool:['33396948'],keywords:{unplayable:true,retain:true},tags:['Forbidden One'],inHandEnd:[{op:'block',pct:.1}],onDraw:[{op:'if',cond:{is:'holding',tag:'Forbidden One',min:4,distinct:true},ops:[{op:'win'}]}],ops:[]},
  8124921:{name:"Right Leg of the Forbidden One",type:'spell',cost:0,rarity:'uncommon',pool:['33396948'],keywords:{unplayable:true,retain:true},tags:['Forbidden One'],inHandEnd:[{op:'damage',pct:.1,target:'randomFoe',noAttack:true}],onDraw:[{op:'if',cond:{is:'holding',tag:'Forbidden One',min:4,distinct:true},ops:[{op:'win'}]}],ops:[]},
  'ex-pot':{name:"Pot of Greed",art:55144522,type:'spell',cost:0,rarity:'common',pool:['33396948'],keywords:{exhaust:true},ops:[{op:'draw',n:2}],up:{ops:[{op:'draw',n:3}]}},
  79571449:{name:"Graceful Charity",type:'spell',cost:1,rarity:'common',pool:['33396948'],ops:[{op:'draw',n:3},{op:'discard',n:2,choose:true}],up:{ops:[{op:'draw',n:3},{op:'discard',n:1,choose:true}]}},
  70368879:{name:"Upstart Goblin",type:'spell',cost:0,rarity:'common',pool:['33396948'],ops:[{op:'draw',n:1},{op:'heal',n:300,target:'foes'}],up:{ops:[{op:'draw',n:2},{op:'heal',n:300,target:'foes'}]}},
  83968380:{name:"Jar of Greed",type:'trap',cost:0,rarity:'common',pool:['33396948'],trap:{on:'attacked'},ops:[{op:'block',pct:.15},{op:'draw',n:1}],up:{ops:[{op:'block',pct:.25},{op:'draw',n:1}]}},
  85852291:{name:"Magical Mallet",type:'spell',cost:1,rarity:'common',pool:['33396948'],ops:[{op:'scry',n:4},{op:'draw',n:2}],up:{cost:0}},
  33244944:{name:"Contract with Exodia",type:'spell',cost:1,rarity:'uncommon',pool:['33396948'],ops:[{op:'fetch',from:'draw',n:1,filter:{tag:'Forbidden One'}},{op:'draw',n:1}],up:{cost:0}},
  38992735:{unlock:3,name:"Wave-Motion Cannon",type:'spell',cost:2,rarity:'uncommon',pool:['33396948'],ops:[{op:'damage',pct:.2,flat:{per:'hand',n:150},target:'target'}],up:{ops:[{op:'damage',pct:.3,flat:{per:'hand',n:200},target:'target'}]}},
  58851034:{unlock:3,name:"Cursed Seal of the Forbidden Spell",type:'trap',cost:2,rarity:'uncommon',pool:['33396948'],keywords:{exhaust:true},trap:{on:'enemyTurnStart'},ops:[{op:'apply',power:'bound',n:1,target:'randomFoe'}],up:{cost:1}},
  42664989:{unlock:1,name:"Card of Sanctity",type:'spell',cost:2,rarity:'rare',pool:['33396948'],keywords:{exhaust:true},ops:[{op:'draw',n:4}],up:{cost:1}},
  12600382:{unlock:1,name:"Exodia Necross",type:'power',cost:2,rarity:'rare',pool:['33396948'],ops:[{op:'apply',power:'necross',n:150,target:'self'}],up:{ops:[{op:'apply',power:'necross',n:250,target:'self'}]}},
  44656491:{unlock:2,name:"Messenger of Peace",type:'power',cost:2,rarity:'rare',pool:['33396948'],ops:[{op:'apply',power:'peace',n:1,target:'self'}],up:{cost:1}},
  32062913:{unlock:2,name:"Mega Ton Magical Cannon",type:'spell',cost:3,rarity:'rare',pool:['33396948'],keywords:{exhaust:true},ops:[{op:'damage',pct:.8,target:'foes'}],up:{ops:[{op:'damage',pct:1.05,target:'foes'}]}},
  // ---- Flame Swordsman: Burning, direct LP damage, ATK boosts ----
  44287299:{name:"Legendary Slash",type:'spell',cost:1,rarity:'starter',pool:['45231177'],ops:[{op:'damage',pct:.25,target:'target'}],up:{ops:[{op:'damage',pct:.35,target:'target'}]}},
  52097679:{name:"Shield & Sword",type:'spell',cost:1,rarity:'starter',pool:['45231177'],ops:[{op:'block',pct:.3}],up:{ops:[{op:'block',pct:.4}]}},
  46130346:{name:"Hinotama",type:'spell',cost:1,rarity:'common',pool:['45231177'],ops:[{op:'apply',power:'burn',n:400,target:'foes'}],up:{ops:[{op:'apply',power:'burn',n:600,target:'foes'}]}},
  19523799:{name:"Ookazi",type:'spell',cost:1,rarity:'common',pool:['45231177'],ops:[{op:'loseLp',n:600,target:'target'}],up:{ops:[{op:'loseLp',n:900,target:'target'}]}},
  76103675:{name:"Sparks",type:'spell',cost:0,rarity:'common',pool:['45231177'],ops:[{op:'loseLp',n:200,target:'target'},{op:'apply',power:'burn',n:200,target:'target'}],up:{ops:[{op:'loseLp',n:300,target:'target'},{op:'apply',power:'burn',n:300,target:'target'}]}},
  73134081:{name:"Final Flame",type:'spell',cost:1,rarity:'common',pool:['45231177'],ops:[{op:'damage',pct:.3,target:'target'},{op:'apply',power:'burn',n:300,target:'target'}],up:{ops:[{op:'damage',pct:.4,target:'target'},{op:'apply',power:'burn',n:400,target:'target'}]}},
  18937875:{name:"Burning Spear",type:'spell',cost:1,rarity:'common',pool:['45231177'],keywords:{exhaust:true},ops:[{op:'atk',n:400},{op:'def',n:-200}],up:{ops:[{op:'atk',n:600},{op:'def',n:-200}]}},
  70046172:{name:"Rush Recklessly",type:'spell',cost:0,rarity:'common',pool:['45231177'],ops:[{op:'atk',n:700,temp:true}],up:{ops:[{op:'atk',n:1000,temp:true}]}},
  74458486:{name:"Covering Fire",type:'trap',cost:1,rarity:'common',pool:['45231177'],trap:{on:'attacked'},ops:[{op:'block',pct:.4},{op:'damage',pct:.15,target:'attacker',noAttack:true}],up:{ops:[{op:'block',pct:.55},{op:'damage',pct:.2,target:'attacker',noAttack:true}]}},
  32268901:{name:"Salamandra",type:'power',cost:1,rarity:'uncommon',pool:['45231177'],ops:[{op:'apply',power:'salamandra',n:150,target:'self'}],up:{ops:[{op:'apply',power:'salamandra',n:250,target:'self'}]}},
  24294108:{name:"Burning Land",type:'power',cost:1,rarity:'uncommon',pool:['45231177'],ops:[{op:'apply',power:'burnland',n:200,target:'self'}],up:{ops:[{op:'apply',power:'burnland',n:300,target:'self'}]}},
  61854111:{name:"Legendary Sword",type:'spell',cost:1,rarity:'uncommon',pool:['45231177'],keywords:{exhaust:true},ops:[{op:'atk',n:300},{op:'def',n:300}],up:{ops:[{op:'atk',n:500},{op:'def',n:500}]}},
  55991637:{unlock:3,name:"Dragon's Gunfire",type:'spell',cost:1,rarity:'uncommon',pool:['45231177'],ops:[{op:'damage',pct:.35,target:'target'},{op:'if',cond:{is:'has',who:'target',power:'burn'},ops:[{op:'draw',n:1},{op:'energy',n:1}]}],up:{ops:[{op:'damage',pct:.45,target:'target'},{op:'if',cond:{is:'has',who:'target',power:'burn'},ops:[{op:'draw',n:1},{op:'energy',n:1}]}]}},
  60862676:{unlock:3,name:"Flame Cerebrus",type:'spell',cost:3,rarity:'uncommon',pool:['45231177'],ops:[{op:'damage',pct:.9,target:'target'}],up:{ops:[{op:'damage',pct:1.15,target:'target'}]}},
  52684508:{unlock:1,name:"Inferno Fire Blast",type:'spell',cost:2,rarity:'rare',pool:['45231177'],ops:[{op:'damage',pct:.75,target:'target'}],up:{ops:[{op:'damage',pct:.95,target:'target'}]}},
  46918794:{unlock:1,name:"Tremendous Fire",type:'spell',cost:2,rarity:'rare',pool:['45231177'],ops:[{op:'loseLp',n:1500,target:'target'},{op:'loseLp',n:500,target:'self'}],up:{ops:[{op:'loseLp',n:2000,target:'target'},{op:'loseLp',n:500,target:'self'}]}},
  37684215:{unlock:2,name:"Fusion Sword Murasame Blade",type:'spell',cost:1,rarity:'rare',pool:['45231177'],keywords:{exhaust:true},ops:[{op:'atk',n:800}],up:{ops:[{op:'atk',n:1100}]}},
  13522325:{unlock:2,name:"Spirit of Flames",type:'power',cost:2,rarity:'rare',pool:['45231177'],ops:[{op:'apply',power:'flames',n:200,target:'self'}],up:{ops:[{op:'apply',power:'flames',n:300,target:'self'}]}},
  // ---- The Legendary Fisherman: Umi adds damage to every hit and block each turn; cards do more under Umi ----
  95614612:{name:"Spear Strike",type:'spell',cost:1,rarity:'starter',pool:['3643300'],ops:[{op:'damage',pct:.27,target:'target'}],up:{ops:[{op:'damage',pct:.37,target:'target'}]}},
  85448931:{name:"Sentinel of the Seas",type:'spell',cost:1,rarity:'starter',pool:['3643300'],ops:[{op:'block',pct:.3}],up:{ops:[{op:'block',pct:.4}]}},
  17444133:{name:"Kaiser Sea Horse",type:'spell',cost:1,rarity:'common',pool:['3643300'],ops:[{op:'damage',pct:.3,target:'target'},{op:'if',cond:{is:'has',who:'self',power:'umi'},ops:[{op:'draw',n:1}]}],up:{ops:[{op:'damage',pct:.4,target:'target'},{op:'if',cond:{is:'has',who:'self',power:'umi'},ops:[{op:'draw',n:1}]}]}},
  40916023:{name:"Aqua Spirit",type:'spell',cost:0,rarity:'common',pool:['3643300'],ops:[{op:'block',pct:.15},{op:'if',cond:{is:'has',who:'self',power:'umi'},ops:[{op:'energy',n:1}]}],up:{ops:[{op:'block',pct:.25},{op:'if',cond:{is:'has',who:'self',power:'umi'},ops:[{op:'energy',n:1}]}]}},
  17214465:{name:"Maiden of the Aqua",type:'spell',cost:1,rarity:'common',pool:['3643300'],ops:[{op:'block',pct:.3},{op:'if',cond:{is:'has',who:'self',power:'umi'},ops:[{op:'draw',n:1}]}],up:{ops:[{op:'block',pct:.4},{op:'if',cond:{is:'has',who:'self',power:'umi'},ops:[{op:'draw',n:1}]}]}},
  12174035:{name:"Hydro Pressure Cannon",type:'spell',cost:1,rarity:'common',pool:['3643300'],ops:[{op:'damage',pct:.3,target:'target'},{op:'apply',power:'weak',n:1,target:'target'}],up:{ops:[{op:'damage',pct:.4,target:'target'},{op:'apply',power:'weak',n:2,target:'target'}]}},
  24435369:{name:"Mermaid Knight",type:'spell',cost:1,rarity:'common',pool:['3643300'],ops:[{op:'damage',pct:.15,target:'target',times:2}],up:{ops:[{op:'damage',pct:.2,target:'target',times:2}]}},
  51562916:{name:"Big Wave Small Wave",type:'spell',cost:1,rarity:'common',pool:['3643300'],ops:[{op:'damage',pct:.15,target:'foes'},{op:'apply',power:'weak',n:1,target:'foes'}],up:{ops:[{op:'damage',pct:.25,target:'foes'},{op:'apply',power:'weak',n:1,target:'foes'}]}},
  22702055:{name:"Umi",type:'power',cost:1,rarity:'uncommon',pool:['3643300'],ops:[{op:'apply',power:'umi',n:200,target:'self'}],up:{ops:[{op:'apply',power:'umi',n:300,target:'self'}]}},
  76634149:{name:"Kairyu-Shin",type:'spell',cost:2,rarity:'uncommon',pool:['3643300'],ops:[{op:'if',cond:{is:'has',who:'self',power:'umi'},ops:[{op:'damage',pct:.25,target:'target',times:3}],else:[{op:'damage',pct:.25,target:'target',times:2}]}],up:{ops:[{op:'if',cond:{is:'has',who:'self',power:'umi'},ops:[{op:'damage',pct:.3,target:'target',times:3}],else:[{op:'damage',pct:.3,target:'target',times:2}]}]}},
  77454922:{name:"Fortress Whale's Oath",type:'spell',cost:1,rarity:'uncommon',pool:['3643300'],keywords:{exhaust:true},ops:[{op:'addCard',card:'62337487',n:1,to:'hand',costZero:true}],up:{ops:[{op:'addCard',card:'62337487',n:1,to:'hand',costZero:true,up:true}]}},
  98434877:{name:"Suijin",type:'trap',cost:2,rarity:'uncommon',pool:['3643300'],trap:{on:'attacked',negate:true},ops:[{op:'apply',power:'weak',n:2,target:'attacker'}],up:{cost:1}},
  85802526:{unlock:3,name:"Cure Mermaid",type:'power',cost:1,rarity:'uncommon',pool:['3643300'],ops:[{op:'apply',power:'regen',n:500,target:'self'}],up:{ops:[{op:'apply',power:'regen',n:700,target:'self'}]}},
  96947648:{unlock:3,name:"Salvage",type:'spell',cost:0,rarity:'uncommon',pool:['3643300'],keywords:{exhaust:true},ops:[{op:'fetch',from:'discard',n:2,choose:true}],up:{ops:[{op:'fetch',from:'discard',n:3,choose:true}]}},
  62337487:{unlock:1,name:"Fortress Whale",type:'spell',cost:3,rarity:'rare',pool:['3643300'],ops:[{op:'damage',pct:.8,target:'target'},{op:'block',pct:.4}],up:{cost:2}},
  95132338:{unlock:1,name:"Aqua Chorus",type:'spell',cost:1,rarity:'rare',pool:['3643300'],keywords:{exhaust:true},ops:[{op:'multiplyPower',power:'umi',x:2,target:'self'}],up:{cost:0}},
  37721209:{unlock:2,name:"Levia-Dragon - Daedalus",type:'spell',cost:2,rarity:'rare',pool:['3643300'],ops:[{op:'removePower',power:'umi',target:'self'},{op:'damage',pct:.9,target:'foes'}],up:{ops:[{op:'removePower',power:'umi',target:'self'},{op:'damage',pct:1.1,target:'foes'}]}},
  10485110:{unlock:2,name:"Ocean Dragon Lord - Neo-Daedalus",type:'spell',cost:3,rarity:'rare',pool:['3643300'],ops:[{op:'damage',pct:.6,target:'foes'},{op:'apply',power:'vuln',n:2,target:'foes'}],up:{ops:[{op:'damage',pct:.75,target:'foes'},{op:'apply',power:'vuln',n:2,target:'foes'}]}},
  // ---- Jinzo: strips enemy buffs, direct LP damage, machine boosts ----
  39978267:{name:"Cyber Raider",type:'spell',cost:1,rarity:'starter',pool:['77585513'],ops:[{op:'damage',pct:.25,target:'target'}],up:{ops:[{op:'damage',pct:.35,target:'target'}]}},
  63224564:{name:"Cyber Shield",type:'spell',cost:1,rarity:'starter',pool:['77585513'],ops:[{op:'block',pct:.3}],up:{ops:[{op:'block',pct:.4}]}},
  32809211:{name:"Jinzo #7",type:'spell',cost:1,rarity:'common',pool:['77585513'],ops:[{op:'damage',pct:.2,target:'target'},{op:'if',cond:{is:'noBlock',who:'target'},ops:[{op:'loseLp',n:500,target:'target'}]}],up:{ops:[{op:'damage',pct:.25,target:'target'},{op:'if',cond:{is:'noBlock',who:'target'},ops:[{op:'loseLp',n:800,target:'target'}]}]}},
  5318639:{name:"Mystical Space Typhoon",type:'spell',cost:0,rarity:'common',pool:['77585513'],ops:[{op:'removePower',power:'buffs',target:'target'},{op:'draw',n:1}],up:{ops:[{op:'removePower',power:'buffs',target:'target'},{op:'damage',pct:.15,target:'target'},{op:'draw',n:1}]}},
  60082869:{name:"Dust Tornado",type:'trap',cost:1,rarity:'common',pool:['77585513'],trap:{on:'attacked'},ops:[{op:'removePower',power:'buffs',target:'attacker'},{op:'block',pct:.35}],up:{ops:[{op:'removePower',power:'buffs',target:'attacker'},{op:'block',pct:.5}]}},
  48766543:{name:"Cyber-Tech Alligator",type:'spell',cost:2,rarity:'common',pool:['77585513'],ops:[{op:'damage',pct:.55,target:'target'}],up:{ops:[{op:'damage',pct:.7,target:'target'}]}},
  44203504:{name:"Robotic Knight",type:'spell',cost:1,rarity:'common',pool:['77585513'],ops:[{op:'damage',pct:.3,target:'target'},{op:'block',pct:.15}],up:{ops:[{op:'damage',pct:.4,target:'target'},{op:'block',pct:.2}]}},
  99173029:{name:"Spiritual Energy Settle Machine",type:'spell',cost:1,rarity:'common',pool:['77585513'],ops:[{op:'retainHand'},{op:'apply',power:'energyUp',n:1,target:'self'}],up:{cost:0}},
  63995093:{name:"Machine Duplication",type:'spell',cost:2,rarity:'uncommon',pool:['77585513'],ops:[{op:'playTop',n:2}],up:{cost:1}},
  46700124:{name:"Machine King",type:'spell',cost:1,rarity:'uncommon',pool:['77585513'],keywords:{exhaust:true},ops:[{op:'atk',n:500}],up:{ops:[{op:'atk',n:750}]}},
  19252988:{name:"Trap Jammer",type:'trap',cost:1,rarity:'uncommon',pool:['77585513'],trap:{on:'enemyTurnStart'},ops:[{op:'removePower',power:'buffs',target:'foes'},{op:'block',pct:.25}],up:{ops:[{op:'removePower',power:'buffs',target:'foes'},{op:'block',pct:.4}]}},
  19613556:{name:"Heavy Storm",type:'spell',cost:2,rarity:'uncommon',pool:['77585513'],ops:[{op:'removePower',power:'buffs',target:'foes'},{op:'damage',pct:.35,target:'foes'}],up:{ops:[{op:'removePower',power:'buffs',target:'foes'},{op:'damage',pct:.5,target:'foes'}]}},
  66362965:{unlock:3,name:"The Fiend Megacyber",type:'spell',cost:2,rarity:'uncommon',pool:['77585513'],ops:[{op:'damage',pct:.5,target:'target'},{op:'apply',power:'vuln',n:1,target:'target'}],up:{ops:[{op:'damage',pct:.6,target:'target'},{op:'apply',power:'vuln',n:2,target:'target'}]}},
  23171610:{unlock:1,name:"Limiter Removal",type:'spell',cost:1,rarity:'rare',pool:['77585513'],keywords:{exhaust:true},ops:[{op:'atk',n:1500,temp:true},{op:'loseLp',n:500,target:'self'}],up:{ops:[{op:'atk',n:2000,temp:true},{op:'loseLp',n:500,target:'self'}]}},
  18891691:{unlock:1,name:"Perfect Machine King",type:'power',cost:2,rarity:'rare',pool:['77585513'],ops:[{op:'apply',power:'machineKing',n:50,target:'self'}],up:{cost:1}},
  51452091:{unlock:2,name:"Royal Decree",type:'power',cost:2,rarity:'rare',pool:['77585513'],ops:[{op:'apply',power:'decree',n:1,target:'foes'}],up:{cost:1}},
  59907935:{unlock:2,name:"Cyber Archfiend",type:'power',cost:2,rarity:'rare',pool:['77585513'],ops:[{op:'apply',power:'archfiend',n:1,target:'self'}],up:{cost:1}},
  50400231:{unlock:3,name:"Satellite Cannon",type:'spell',cost:2,rarity:'rare',pool:['77585513'],keywords:{retain:true},ops:[{op:'damage',pct:.7,target:'target'}],up:{ops:[{op:'damage',pct:.9,target:'target'}]}},
  // ---- Staples: open to every hero, offered less often than hero cards ----
  66788016:{name:"Fissure",type:'spell',cost:1,rarity:'common',ops:[{op:'damage',pct:.4,target:'target'}],up:{ops:[{op:'damage',pct:.55,target:'target'}]}},
  26412047:{name:"Hammer Shot",type:'spell',cost:2,rarity:'common',ops:[{op:'damage',pct:.6,target:'target'}],up:{ops:[{op:'damage',pct:.8,target:'target'}]}},
  97169186:{name:"Smashing Ground",type:'spell',cost:1,rarity:'common',ops:[{op:'damage',pct:.3,target:'target'},{op:'damage',pct:.1,target:'foes'}],up:{ops:[{op:'damage',pct:.4,target:'target'},{op:'damage',pct:.15,target:'foes'}]}},
  55713623:{name:"Shrink",type:'spell',cost:0,rarity:'common',ops:[{op:'apply',power:'weak',n:2,target:'target'}],up:{ops:[{op:'apply',power:'weak',n:3,target:'target'}]}},
  40619825:{name:"Axe of Despair",type:'spell',cost:1,rarity:'common',keywords:{exhaust:true},ops:[{op:'atk',n:400}],up:{ops:[{op:'atk',n:600}]}},
  77414722:{name:"Magic Jammer",type:'trap',cost:1,rarity:'common',trap:{on:'enemyTurnStart'},ops:[{op:'apply',power:'weak',n:1,target:'foes'},{op:'block',pct:.25}],up:{ops:[{op:'apply',power:'weak',n:1,target:'foes'},{op:'block',pct:.4}]}},
  32807846:{name:"Reinforcement of the Army",type:'spell',cost:1,rarity:'common',ops:[{op:'discover',n:3}],up:{cost:0}},
  83764718:{name:"Monster Reborn",type:'spell',cost:1,rarity:'uncommon',keywords:{exhaust:true},ops:[{op:'fetch',from:'discard',n:1,choose:true},{op:'draw',n:1}],up:{cost:0}},
  70828912:{name:"Premature Burial",type:'spell',cost:0,rarity:'uncommon',ops:[{op:'loseLp',n:400,target:'self'},{op:'fetch',from:'discard',n:1,choose:true}],up:{ops:[{op:'fetch',from:'discard',n:1,choose:true}]}},
  97077563:{name:"Call of the Haunted",type:'trap',cost:1,rarity:'uncommon',trap:{on:'attacked'},ops:[{op:'block',pct:.25},{op:'fetch',from:'discard',n:1}],up:{ops:[{op:'block',pct:.4},{op:'fetch',from:'discard',n:1}]}},
  98045062:{name:"Enemy Controller",type:'spell',cost:1,rarity:'uncommon',ops:[{op:'apply',power:'weak',n:1,target:'target'},{op:'apply',power:'vuln',n:1,target:'target'},{op:'draw',n:1}],up:{ops:[{op:'apply',power:'weak',n:2,target:'target'},{op:'apply',power:'vuln',n:2,target:'target'},{op:'draw',n:1}]}},
  71044499:{name:"Nobleman of Crossout",type:'spell',cost:1,rarity:'uncommon',ops:[{op:'damage',pct:.45,target:'target'},{op:'if',cond:{is:'killed'},ops:[{op:'energy',n:1},{op:'draw',n:1}]}],up:{ops:[{op:'damage',pct:.6,target:'target'},{op:'if',cond:{is:'killed'},ops:[{op:'energy',n:1},{op:'draw',n:1}]}]}},
  72892473:{name:"Card Destruction",type:'spell',cost:1,rarity:'uncommon',ops:[{op:'discardHand'},{op:'draw',n:4}],up:{ops:[{op:'discardHand'},{op:'draw',n:5}]}},
  69162969:{name:"Lightning Vortex",type:'spell',cost:1,rarity:'uncommon',ops:[{op:'discard',n:1,choose:true},{op:'damage',pct:.45,target:'foes'}],up:{ops:[{op:'discard',n:1,choose:true},{op:'damage',pct:.6,target:'foes'}]}},
  34016756:{name:"Riryoku",type:'spell',cost:1,rarity:'uncommon',keywords:{exhaust:true},ops:[{op:'atk',n:-300,target:'target'},{op:'atk',n:300}],up:{ops:[{op:'atk',n:-400,target:'target'},{op:'atk',n:400}]}},
  45986603:{name:"Snatch Steal",type:'spell',cost:2,rarity:'uncommon',keywords:{exhaust:true},ops:[{op:'removePower',power:'buffs',target:'target'},{op:'atk',n:-500,target:'target'},{op:'heal',n:500}],up:{cost:1}},
  14087893:{name:"Book of Moon",type:'spell',cost:1,rarity:'uncommon',keywords:{exhaust:true},ops:[{op:'apply',power:'bound',n:1,target:'target'},{op:'apply',power:'vuln',n:1,target:'target'}],up:{cost:0}},
  12580477:{name:"Raigeki",type:'spell',cost:2,rarity:'rare',keywords:{exhaust:true},ops:[{op:'damage',pct:.65,target:'foes'}],up:{ops:[{op:'damage',pct:.85,target:'foes'}]}},
  53129443:{name:"Dark Hole",type:'spell',cost:3,rarity:'rare',keywords:{exhaust:true},ops:[{op:'damage',pct:1,target:'foes'},{op:'loseLp',n:500,target:'self'}],up:{ops:[{op:'damage',pct:1.25,target:'foes'},{op:'loseLp',n:500,target:'self'}]}},
  4031928:{name:"Change of Heart",type:'spell',cost:1,rarity:'rare',keywords:{exhaust:true},ops:[{op:'apply',power:'bound',n:1,target:'target'},{op:'apply',power:'weak',n:2,target:'target'},{op:'draw',n:1}],up:{cost:0}},
  41420027:{name:"Solemn Judgment",type:'trap',cost:1,rarity:'rare',trap:{on:'attacked',negate:true},ops:[{op:'loseLp',n:400,target:'self'}],up:{ops:[{op:'loseLp',n:200,target:'self'}]}},
  83555666:{name:"Ring of Destruction",type:'trap',cost:2,rarity:'rare',trap:{on:'attacked'},ops:[{op:'loseLp',n:1200,target:'attacker'},{op:'loseLp',n:400,target:'self'}],up:{ops:[{op:'loseLp',n:1600,target:'attacker'},{op:'loseLp',n:400,target:'self'}]}},
  85742772:{name:"Gravity Bind",type:'power',cost:2,rarity:'rare',ops:[{op:'apply',power:'gravity',n:1,target:'foes'}],up:{cost:1}},
  3078576:{name:"Yata-Garasu",type:'spell',cost:1,rarity:'rare',keywords:{exhaust:true},ops:[{op:'damage',pct:.3,target:'target'},{op:'apply',power:'energyUp',n:1,target:'self'},{op:'draw',n:1}],up:{ops:[{op:'damage',pct:.4,target:'target'},{op:'apply',power:'energyUp',n:1,target:'self'},{op:'draw',n:1}]}},
  80604091:{name:"Ultimate Offering",type:'spell',cost:0,rarity:'uncommon',ops:[{op:'loseLp',n:500,target:'self'},{op:'energy',n:1},{op:'draw',n:1}],up:{ops:[{op:'loseLp',n:300,target:'self'},{op:'energy',n:1},{op:'draw',n:1}]}},
  // Part 2 (user, 2026-12-08): heroes up to Eternity Code, later staples and opponents.
  79814787:{name:"The White Stone of Legend",type:"spell",cost:1,rarity:"starter",pool:["89631139"],ops:[{op:"damage",pct:0.22,target:"target"}],up:{ops:[{op:"damage",pct:0.3,target:"target"}]}},
  72855441:{name:"Protector with Eyes of Blue",type:"spell",cost:1,rarity:"starter",pool:["89631139"],ops:[{op:"block",pct:0.28}],up:{ops:[{op:"block",pct:0.38}]}},
  17655904:{name:"Burst Stream of Destruction",type:"spell",cost:2,rarity:"common",pool:["89631139"],ops:[{op:"damage",pct:0.5,target:"foes"}],up:{ops:[{op:"damage",pct:0.65,target:"foes"}]}},
  2783661:{name:"Majesty with Eyes of Blue",type:"spell",cost:1,rarity:"common",pool:["89631139"],ops:[{op:"draw",n:2}],up:{ops:[{op:"draw",n:3}]}},
  8240199:{name:"Sage with Eyes of Blue",type:"spell",cost:1,rarity:"common",pool:["89631139"],ops:[{op:"block",pct:0.2},{op:"apply",power:"energyUp",n:1,target:"self"}],up:{ops:[{op:"block",pct:0.3},{op:"apply",power:"energyUp",n:1,target:"self"}]}},
  45467446:{name:"Dragon Spirit of White",type:"spell",cost:2,rarity:"common",pool:["89631139"],ops:[{op:"damage",pct:0.5,target:"target"},{op:"removePower",power:"buffs",target:"target"}],up:{ops:[{op:"damage",pct:0.65,target:"target"},{op:"removePower",power:"buffs",target:"target"}]}},
  34627841:{name:"Kaibaman",type:"spell",cost:1,rarity:"common",pool:["89631139"],keywords:{exhaust:true},ops:[{op:"atk",n:400,target:"self"}],up:{ops:[{op:"atk",n:600,target:"self"}]}},
  38517737:{name:"Blue-Eyes Alternative White Dragon",type:"spell",cost:2,rarity:"common",pool:["89631139"],ops:[{op:"damage",pct:0.6,target:"target"}],up:{ops:[{op:"damage",pct:0.78,target:"target"}]}},
  48800175:{name:"The Melody of Awakening Dragon",type:"spell",cost:1,rarity:"common",pool:["89631139"],keywords:{exhaust:true},ops:[{op:"randomCard",n:1,costZero:true}],up:{cost:0}},
  87025064:{name:"Silver's Cry",type:"spell",cost:0,rarity:"uncommon",pool:["89631139"],ops:[{op:"fetch",from:"discard",n:1,choose:true}],up:{ops:[{op:"fetch",from:"discard",n:1,choose:true},{op:"draw",n:1}]}},
  6853254:{name:"Return of the Dragon Lords",type:"spell",cost:1,rarity:"uncommon",pool:["89631139"],keywords:{exhaust:true},ops:[{op:"fetch",from:"discard",n:2,choose:true},{op:"energy",n:1}],up:{cost:0}},
  40908371:{name:"Azure-Eyes Silver Dragon",type:"spell",cost:2,rarity:"uncommon",pool:["89631139"],ops:[{op:"block",pct:0.5},{op:"apply",power:"artifact",n:1,target:"self"}],up:{ops:[{op:"block",pct:0.65},{op:"apply",power:"artifact",n:1,target:"self"}]}},
  2129638:{unlock:3,name:"Blue-Eyes Twin Burst Dragon",type:"spell",cost:2,rarity:"uncommon",pool:["89631139"],ops:[{op:"damage",pct:0.38,target:"target",times:2}],up:{ops:[{op:"damage",pct:0.48,target:"target",times:2}]}},
  22804410:{unlock:3,name:"Deep-Eyes White Dragon",type:"spell",cost:2,rarity:"uncommon",pool:["89631139"],ops:[{op:"damage",pct:0.35,target:"target",flat:{per:"discard",n:40}}],up:{ops:[{op:"damage",pct:0.45,target:"target",flat:{per:"discard",n:50}}]}},
  23995346:{name:"Blue-Eyes Ultimate Dragon",type:"spell",cost:2,rarity:"special",keywords:{exhaust:true},ops:[{op:"damage",pct:0.4,target:"target",times:3}]},
  71490127:{unlock:2,name:"Dragon's Mirror",type:"spell",cost:1,rarity:"uncommon",pool:["89631139"],keywords:{exhaust:true},ops:[{op:"addCard",card:"23995346",n:1,to:"hand"}],up:{cost:0}},
  56532353:{unlock:1,name:"Neo Blue-Eyes Ultimate Dragon",type:"spell",cost:3,rarity:"rare",pool:["89631139"],ops:[{op:"damage",pct:0.45,target:"target",times:3}],up:{ops:[{op:"damage",pct:0.55,target:"target",times:3}]}},
  55410871:{unlock:1,name:"Blue-Eyes Chaos MAX Dragon",type:"spell",cost:3,rarity:"rare",pool:["89631139"],ops:[{op:"damage",pct:1.1,target:"target"},{op:"apply",power:"vuln",n:2,target:"target"}],up:{ops:[{op:"damage",pct:1.35,target:"target"},{op:"apply",power:"vuln",n:3,target:"target"}]}},
  53347303:{unlock:2,name:"Blue-Eyes Shining Dragon",type:"power",cost:2,rarity:"rare",pool:["89631139"],ops:[{op:"apply",power:"shining",n:150,target:"self"}],up:{ops:[{op:"apply",power:"shining",n:220,target:"self"}]}},
  36262024:{name:"Black Dragon's Chick",type:"spell",cost:1,rarity:"starter",pool:["74677422"],ops:[{op:"damage",pct:0.25,target:"target"}],up:{ops:[{op:"damage",pct:0.35,target:"target"}]}},
  67300516:{name:"Red-Eyes Wyvern",type:"spell",cost:1,rarity:"starter",pool:["74677422"],ops:[{op:"block",pct:0.3}],up:{ops:[{op:"block",pct:0.4}]}},
  71625222:{name:"Time Wizard",type:"spell",cost:1,rarity:"starter",pool:["74677422"],ops:[{op:"if",cond:{is:"chance",p:0.5},ops:[{op:"damage",pct:0.6,target:"foes"}],else:[{op:"loseLp",n:400,target:"self"}]}],up:{ops:[{op:"if",cond:{is:"chance",p:0.6},ops:[{op:"damage",pct:0.7,target:"foes"}],else:[{op:"loseLp",n:300,target:"self"}]}]}},
  71782404:{name:"Red-Eyes Burn",type:"trap",cost:1,rarity:"common",pool:["74677422"],trap:{on:"damaged"},ops:[{op:"loseLp",n:600,target:"attacker"},{op:"block",pct:0.2}],up:{ops:[{op:"loseLp",n:900,target:"attacker"},{op:"block",pct:0.25}]}},
  92353449:{name:"Red-Eyes Insight",type:"spell",cost:1,rarity:"common",pool:["74677422"],ops:[{op:"draw",n:2}],up:{ops:[{op:"draw",n:2},{op:"energy",n:1}]}},
  44397496:{name:"Red-Eyes Spirit",type:"spell",cost:1,rarity:"common",pool:["74677422"],ops:[{op:"fetch",from:"discard",n:1,choose:true},{op:"block",pct:0.15}],up:{ops:[{op:"fetch",from:"discard",n:1,choose:true},{op:"block",pct:0.25}]}},
  39387565:{name:"Return of the Red-Eyes",type:"spell",cost:1,rarity:"common",pool:["74677422"],ops:[{op:"damage",pct:0.3,target:"foes"}],up:{ops:[{op:"damage",pct:0.4,target:"foes"}]}},
  85651167:{name:"Gearfried the Red-Eyes Iron Knight",type:"spell",cost:1,rarity:"common",pool:["74677422"],ops:[{op:"damage",pct:0.3,target:"target"},{op:"block",pct:0.2}],up:{ops:[{op:"damage",pct:0.4,target:"target"},{op:"block",pct:0.25}]}},
  126218:{name:"Skull Dice",type:"spell",cost:1,rarity:"common",pool:["74677422"],ops:[{op:"if",cond:{is:"chance",p:0.5},ops:[{op:"apply",power:"weak",n:2,target:"foes"},{op:"apply",power:"vuln",n:2,target:"foes"}],else:[{op:"apply",power:"weak",n:1,target:"foes"}]}],up:{ops:[{op:"apply",power:"weak",n:2,target:"foes"},{op:"apply",power:"vuln",n:2,target:"foes"}]}},
  21140872:{unlock:3,name:"Red-Eyes Slash Dragon",type:"spell",cost:2,rarity:"uncommon",pool:["74677422"],ops:[{op:"damage",pct:0.35,target:"target",times:2}],up:{ops:[{op:"damage",pct:0.45,target:"target",times:2}]}},
  96561011:{unlock:3,name:"Red-Eyes Darkness Dragon",type:"spell",cost:2,rarity:"uncommon",pool:["74677422"],ops:[{op:"damage",pct:0.3,target:"target",flat:{per:"discard",n:60}}],up:{ops:[{op:"damage",pct:0.4,target:"target",flat:{per:"discard",n:70}}]}},
  19747827:{unlock:2,name:"Red-Eyes Black Dragon Sword",type:"spell",cost:1,rarity:"uncommon",pool:["74677422"],keywords:{exhaust:true},ops:[{op:"atk",n:300,target:"self"},{op:"atk",n:500,target:"self",temp:true}],up:{ops:[{op:"atk",n:400,target:"self"},{op:"atk",n:700,target:"self",temp:true}]}},
  11901678:{name:"Black Skull Dragon",type:"spell",cost:1,rarity:"special",keywords:{exhaust:true},ops:[{op:"damage",pct:0.9,target:"target"}]},
  90660762:{name:"Meteor Black Dragon",type:"spell",cost:1,rarity:"special",keywords:{exhaust:true},ops:[{op:"damage",pct:0.6,target:"foes"}]},
  6172122:{unlock:2,name:"Red-Eyes Fusion",type:"spell",cost:1,rarity:"uncommon",pool:["74677422"],keywords:{exhaust:true},ops:[{op:"if",cond:{is:"chance",p:0.5},ops:[{op:"addCard",card:"11901678",n:1,to:"hand"}],else:[{op:"addCard",card:"90660762",n:1,to:"hand"}]}],up:{cost:0}},
  31733941:{unlock:1,name:"Red-Eyes Toon Dragon",type:"spell",cost:0,rarity:"uncommon",pool:["74677422"],ops:[{op:"if",cond:{is:"chance",p:0.5},ops:[{op:"damage",pct:0.5,target:"target"}],else:[{op:"draw",n:1}]}],up:{ops:[{op:"if",cond:{is:"chance",p:0.5},ops:[{op:"damage",pct:0.65,target:"target"}],else:[{op:"draw",n:2}]}]}},
  88264978:{unlock:1,name:"Red-Eyes Darkness Metal Dragon",type:"power",cost:2,rarity:"rare",pool:["74677422"],ops:[{op:"apply",power:"darkMetal",n:1,target:"self"}],up:{cost:1}},
  21844576:{name:"Elemental HERO Avian",type:"spell",cost:1,rarity:"starter",pool:["89943723"],ops:[{op:"damage",pct:0.25,target:"target"}],up:{ops:[{op:"damage",pct:0.35,target:"target"}]}},
  84327329:{name:"Elemental HERO Clayman",type:"spell",cost:1,rarity:"starter",pool:["89943723"],ops:[{op:"block",pct:0.3}],up:{ops:[{op:"block",pct:0.4}]}},
  24094653:{name:"Polymerization",type:"spell",cost:1,rarity:"starter",pool:["89943723"],keywords:{exhaust:true},ops:[{op:"randomCard",n:1,filter:{tag:"HERO Fusion"}}],up:{cost:0}},
  35809262:{name:"Elemental HERO Flame Wingman",type:"spell",cost:1,rarity:"special",keywords:{exhaust:true},tags:["HERO Fusion"],ops:[{op:"damage",pct:0.45,target:"target"},{op:"if",cond:{is:"killed"},ops:[{op:"loseLp",n:500,target:"randomFoe"}]}]},
  61204971:{name:"Elemental HERO Thunder Giant",type:"spell",cost:1,rarity:"special",keywords:{exhaust:true},tags:["HERO Fusion"],ops:[{op:"removePower",power:"buffs",target:"target"},{op:"damage",pct:0.4,target:"target"}]},
  81197327:{name:"Elemental HERO Steam Healer",type:"spell",cost:0,rarity:"special",keywords:{exhaust:true},tags:["HERO Fusion"],ops:[{op:"heal",n:500,target:"self"},{op:"block",pct:0.3}]},
  25366484:{name:"Elemental HERO Shining Flare Wingman",type:"spell",cost:2,rarity:"special",keywords:{exhaust:true},tags:["HERO Fusion"],ops:[{op:"damage",pct:0.4,target:"target",flat:{per:"exhaust",n:60}}]},
  72926163:{name:"Elemental HERO Neos Knight",type:"spell",cost:1,rarity:"special",keywords:{exhaust:true},tags:["HERO Fusion"],ops:[{op:"damage",pct:0.3,target:"target",times:2}]},
  58932615:{name:"Elemental HERO Burstinatrix",type:"spell",cost:1,rarity:"common",pool:["89943723"],ops:[{op:"damage",pct:0.2,target:"target"},{op:"apply",power:"burn",n:300,target:"target"}],up:{ops:[{op:"damage",pct:0.25,target:"target"},{op:"apply",power:"burn",n:500,target:"target"}]}},
  20721928:{name:"Elemental HERO Sparkman",type:"spell",cost:1,rarity:"common",pool:["89943723"],ops:[{op:"damage",pct:0.22,target:"foes"}],up:{ops:[{op:"damage",pct:0.3,target:"foes"}]}},
  79979666:{name:"Elemental HERO Bubbleman",type:"spell",cost:1,rarity:"common",pool:["89943723"],ops:[{op:"block",pct:0.25},{op:"if",cond:{is:"handSize",max:2},ops:[{op:"draw",n:2}],else:[{op:"draw",n:1}]}],up:{ops:[{op:"block",pct:0.35},{op:"draw",n:2}]}},
  80344569:{name:"Neo-Spacian Grand Mole",type:"spell",cost:1,rarity:"common",pool:["89943723"],ops:[{op:"removePower",power:"buffs",target:"target"},{op:"damage",pct:0.25,target:"target"}],up:{ops:[{op:"removePower",power:"buffs",target:"target"},{op:"damage",pct:0.35,target:"target"}]}},
  54959865:{name:"Neo-Spacian Air Hummingbird",type:"spell",cost:1,rarity:"common",pool:["89943723"],ops:[{op:"heal",n:{per:"hand",n:100},target:"self"},{op:"block",pct:0.15}],up:{ops:[{op:"heal",n:{per:"hand",n:150},target:"self"},{op:"block",pct:0.2}]}},
  40044918:{name:"Elemental HERO Stratos",type:"spell",cost:1,rarity:"common",pool:["89943723"],keywords:{exhaust:true},ops:[{op:"draw",n:1},{op:"randomCard",n:1,filter:{tag:"HERO Fusion"}}],up:{cost:0}},
  213326:{name:"E - Emergency Call",type:"spell",cost:0,rarity:"common",pool:["89943723"],keywords:{exhaust:true},ops:[{op:"draw",n:2}],up:{ops:[{op:"draw",n:3}]}},
  22020907:{name:"Hero Signal",type:"trap",cost:1,rarity:"common",pool:["89943723"],trap:{on:"attacked"},ops:[{op:"block",pct:0.35},{op:"draw",n:1}],up:{ops:[{op:"block",pct:0.5},{op:"draw",n:1}]}},
  63703130:{name:"O - Oversoul",type:"spell",cost:1,rarity:"uncommon",pool:["89943723"],ops:[{op:"fetch",from:"exhaust",n:1,choose:true}],up:{cost:0}},
  37318031:{unlock:3,name:"R - Righteous Justice",type:"spell",cost:1,rarity:"uncommon",pool:["89943723"],ops:[{op:"removePower",power:"buffs",target:"foes"},{op:"damage",pct:0.2,target:"foes"}],up:{ops:[{op:"removePower",power:"buffs",target:"foes"},{op:"damage",pct:0.3,target:"foes"}]}},
  45906428:{unlock:3,name:"Miracle Fusion",type:"spell",cost:1,rarity:"uncommon",pool:["89943723"],keywords:{exhaust:true},ops:[{op:"randomCard",n:1,filter:{tag:"HERO Fusion"}},{op:"damage",pct:0.15,target:"target",flat:{per:"exhaust",n:40}}],up:{ops:[{op:"randomCard",n:1,filter:{tag:"HERO Fusion"}},{op:"damage",pct:0.25,target:"target",flat:{per:"exhaust",n:50}}]}},
  63035430:{unlock:2,name:"Skyscraper",type:"power",cost:1,rarity:"uncommon",pool:["89943723"],ops:[{op:"apply",power:"dmgUp",n:100,target:"self"}],up:{ops:[{op:"apply",power:"dmgUp",n:160,target:"self"}]}},
  48130397:{unlock:1,name:"Super Polymerization",type:"spell",cost:2,rarity:"rare",pool:["89943723"],keywords:{exhaust:true},ops:[{op:"randomCard",n:2,filter:{tag:"HERO Fusion"},costZero:true}],up:{cost:1}},
  31111109:{unlock:1,name:"Elemental HERO Divine Neos",type:"power",cost:3,rarity:"rare",pool:["89943723"],ops:[{op:"apply",power:"divine",n:1,target:"self"}],up:{cost:2}},
  69884162:{unlock:2,name:"Elemental HERO Neos Alius",type:"spell",cost:1,rarity:"rare",pool:["89943723"],ops:[{op:"damage",pct:0.4,target:"target"},{op:"atk",n:200,target:"self"}],up:{ops:[{op:"damage",pct:0.5,target:"target"},{op:"atk",n:300,target:"self"}]}},
  23893227:{name:"Cyber Dragon Core",type:"spell",cost:1,rarity:"starter",pool:["70095154"],ops:[{op:"damage",pct:0.25,target:"target"}],up:{ops:[{op:"damage",pct:0.35,target:"target"}]}},
  56364287:{name:"Cyber Dragon Herz",type:"spell",cost:1,rarity:"starter",pool:["70095154"],ops:[{op:"block",pct:0.3}],up:{ops:[{op:"block",pct:0.4}]}},
  5373478:{name:"Cyber Dragon Zwei",type:"spell",cost:1,rarity:"starter",pool:["70095154"],ops:[{op:"damage",pct:0.2,target:"target",flat:{per:"cardsThisTurn",n:120}}],up:{ops:[{op:"damage",pct:0.25,target:"target",flat:{per:"cardsThisTurn",n:160}}]}},
  26439287:{name:"Proto-Cyber Dragon",type:"spell",cost:0,rarity:"common",pool:["70095154"],ops:[{op:"damage",pct:0.15,target:"target"}],up:{ops:[{op:"damage",pct:0.22,target:"target"}]}},
  59281922:{name:"Cyber Dragon Drei",type:"spell",cost:1,rarity:"common",pool:["70095154"],ops:[{op:"block",pct:0.25},{op:"atk",n:300,target:"self",temp:true}],up:{ops:[{op:"block",pct:0.35},{op:"atk",n:400,target:"self",temp:true}]}},
  29975188:{name:"Cyber Dragon Vier",type:"spell",cost:0,rarity:"common",pool:["70095154"],ops:[{op:"block",pct:0.15},{op:"draw",n:1}],up:{ops:[{op:"block",pct:0.22},{op:"draw",n:1}]}},
  60600126:{name:"Cyber Emergency",type:"spell",cost:1,rarity:"common",pool:["70095154"],ops:[{op:"draw",n:2}],up:{ops:[{op:"draw",n:3}]}},
  4162088:{name:"Cyber Laser Dragon",type:"spell",cost:2,rarity:"common",pool:["70095154"],ops:[{op:"damage",pct:0.45,target:"target"},{op:"apply",power:"vuln",n:2,target:"target"}],up:{ops:[{op:"damage",pct:0.55,target:"target"},{op:"apply",power:"vuln",n:3,target:"target"}]}},
  3657444:{name:"Cyber Valley",type:"spell",cost:0,rarity:"common",pool:["70095154"],keywords:{exhaust:true},ops:[{op:"block",pct:0.1},{op:"draw",n:1}],up:{ops:[{op:"block",pct:0.15},{op:"draw",n:2}]}},
  52875873:{name:"Evolution Burst",type:"spell",cost:2,rarity:"common",pool:["70095154"],ops:[{op:"damage",pct:0.3,target:"target",flat:{per:"cardsThisTurn",n:150}}],up:{ops:[{op:"damage",pct:0.4,target:"target",flat:{per:"cardsThisTurn",n:180}}]}},
  86686671:{name:"Cyber Repair Plant",type:"spell",cost:1,rarity:"uncommon",pool:["70095154"],keywords:{exhaust:true},ops:[{op:"fetch",from:"discard",n:2,choose:true}],up:{cost:0}},
  68774379:{unlock:3,name:"Cyber Barrier Dragon",type:"trap",cost:1,rarity:"uncommon",pool:["70095154"],trap:{on:"attacked",negate:true},ops:[{op:"block",pct:0.5}],up:{ops:[{op:"block",pct:0.7}]}},
  74157028:{unlock:3,name:"Cyber Twin Dragon",type:"spell",cost:2,rarity:"uncommon",pool:["70095154"],ops:[{op:"damage",pct:0.3,target:"target",flat:{per:"cardsThisTurn",n:60},times:2}],up:{ops:[{op:"damage",pct:0.38,target:"target",flat:{per:"cardsThisTurn",n:80},times:2}]}},
  37630732:{unlock:2,name:"Power Bond",type:"spell",cost:1,rarity:"uncommon",pool:["70095154"],keywords:{exhaust:true},ops:[{op:"atk",n:1500,target:"self",temp:true},{op:"loseLp",n:500,target:"self"}],up:{ops:[{op:"atk",n:2000,target:"self",temp:true},{op:"loseLp",n:500,target:"self"}]}},
  1546123:{unlock:1,name:"Cyber End Dragon",type:"spell",cost:3,rarity:"rare",pool:["70095154"],ops:[{op:"damage",pct:0.4,target:"target",flat:{per:"cardsThisTurn",n:60},times:3}],up:{ops:[{op:"damage",pct:0.5,target:"target",flat:{per:"cardsThisTurn",n:80},times:3}]}},
  64599569:{unlock:1,name:"Chimeratech Overdragon",type:"spell",cost:"X",rarity:"rare",pool:["70095154"],ops:[{op:"damage",pct:0.25,times:"X",target:"foes"}],up:{ops:[{op:"damage",pct:0.25,times:"X+1",target:"foes"}]}},
  10443957:{unlock:2,name:"Cyber Dragon Infinity",type:"power",cost:2,rarity:"rare",pool:["70095154"],ops:[{op:"apply",power:"infinity",n:60,target:"self"}],up:{ops:[{op:"apply",power:"infinity",n:90,target:"self"}]}},
  9365703:{name:"Speed Warrior",type:"spell",cost:1,rarity:"starter",pool:["44508094"],ops:[{op:"damage",pct:0.25,target:"target"}],up:{ops:[{op:"damage",pct:0.35,target:"target"}]}},
  23571046:{name:"Quillbolt Hedgehog",type:"spell",cost:1,rarity:"starter",pool:["44508094"],ops:[{op:"block",pct:0.3}],up:{ops:[{op:"block",pct:0.4}]}},
  63977008:{name:"Junk Synchron",type:"spell",cost:0,rarity:"starter",pool:["44508094"],tags:["Tuner"],keywords:{retain:true},ops:[{op:"block",pct:0.1},{op:"draw",n:1}],up:{ops:[{op:"block",pct:0.15},{op:"draw",n:1}]}},
  14943837:{name:"Debris Dragon",type:"spell",cost:0,rarity:"common",pool:["44508094"],tags:["Tuner"],keywords:{retain:true},ops:[{op:"fetch",from:"discard",n:1,choose:true}],up:{ops:[{op:"fetch",from:"discard",n:1,choose:true},{op:"block",pct:0.1}]}},
  96182448:{name:"Nitro Synchron",type:"spell",cost:0,rarity:"common",pool:["44508094"],tags:["Tuner"],keywords:{retain:true},ops:[{op:"atk",n:300,target:"self",temp:true},{op:"draw",n:1}],up:{ops:[{op:"atk",n:450,target:"self",temp:true},{op:"draw",n:1}]}},
  67270095:{name:"Turbo Synchron",type:"spell",cost:0,rarity:"common",pool:["44508094"],tags:["Tuner"],keywords:{retain:true},ops:[{op:"apply",power:"weak",n:1,target:"target"},{op:"draw",n:1}],up:{ops:[{op:"apply",power:"weak",n:2,target:"target"},{op:"draw",n:1}]}},
  36472900:{name:"Sonic Chick",type:"spell",cost:1,rarity:"common",pool:["44508094"],ops:[{op:"block",pct:0.3},{op:"apply",power:"weak",n:1,target:"target"}],up:{ops:[{op:"block",pct:0.4},{op:"apply",power:"weak",n:1,target:"target"}]}},
  60800381:{name:"Junk Warrior",type:"spell",cost:1,rarity:"common",pool:["44508094"],ops:[{op:"damage",pct:0.25,target:"target",flat:{per:"tagged",n:200,tag:"Tuner"}}],up:{ops:[{op:"damage",pct:0.32,target:"target",flat:{per:"tagged",n:250,tag:"Tuner"}}]}},
  98427577:{name:"Scrap-Iron Scarecrow",type:"trap",cost:1,rarity:"common",pool:["44508094"],trap:{on:"attacked",negate:true},ops:[{op:"block",pct:0.25}],up:{ops:[{op:"block",pct:0.4}]}},
  50078509:{name:"Fiendish Chain",type:"trap",cost:1,rarity:"common",pool:["44508094"],trap:{on:"attacked"},ops:[{op:"apply",power:"bound",n:1,target:"attacker"},{op:"block",pct:0.2}],up:{ops:[{op:"apply",power:"bound",n:1,target:"attacker"},{op:"block",pct:0.35}]}},
  50091196:{unlock:3,name:"Formula Synchron",type:"spell",cost:1,rarity:"uncommon",pool:["44508094"],tags:["Tuner"],keywords:{retain:true},ops:[{op:"draw",n:2},{op:"block",pct:0.1}],up:{ops:[{op:"draw",n:2},{op:"block",pct:0.2}]}},
  97268402:{unlock:3,name:"Effect Veiler",type:"spell",cost:0,rarity:"uncommon",pool:["44508094"],tags:["Tuner"],keywords:{retain:true},ops:[{op:"removePower",power:"buffs",target:"target"},{op:"apply",power:"weak",n:1,target:"target"}],up:{ops:[{op:"removePower",power:"buffs",target:"target"},{op:"apply",power:"weak",n:2,target:"target"}]}},
  58120309:{unlock:2,name:"Starlight Road",type:"trap",cost:2,rarity:"uncommon",pool:["44508094"],trap:{on:"attacked",negate:true},ops:[{op:"block",pct:0.4},{op:"damage",pct:0.3,target:"foes",noAttack:true}],up:{ops:[{op:"block",pct:0.5},{op:"damage",pct:0.4,target:"foes",noAttack:true}]}},
  83994433:{unlock:2,name:"Stardust Spark Dragon",type:"spell",cost:2,rarity:"uncommon",pool:["44508094"],ops:[{op:"damage",pct:0.45,target:"target",flat:{per:"tagged",n:150,tag:"Tuner"}},{op:"block",pct:0.2}],up:{ops:[{op:"damage",pct:0.55,target:"target",flat:{per:"tagged",n:180,tag:"Tuner"}},{op:"block",pct:0.25}]}},
  24696097:{unlock:1,name:"Shooting Star Dragon",type:"spell",cost:3,rarity:"rare",pool:["44508094"],ops:[{op:"damage",pct:0.22,target:"target",times:5}],up:{ops:[{op:"damage",pct:0.28,target:"target",times:5}]}},
  35952884:{unlock:1,name:"Shooting Quasar Dragon",type:"spell",cost:2,rarity:"rare",pool:["44508094"],ops:[{op:"damage",pct:0.3,target:"foes",flat:{per:"tagged",n:250,tag:"Tuner"}}],up:{ops:[{op:"damage",pct:0.4,target:"foes",flat:{per:"tagged",n:300,tag:"Tuner"}}]}},
  "sd-stardust":{name:"Stardust Dragon",type:"power",cost:2,rarity:"rare",pool:["44508094"],ops:[{op:"apply",power:"stardust",n:250,target:"self"}],up:{ops:[{op:"apply",power:"stardust",n:350,target:"self"}]}},
  26082117:{name:"Gagaga Magician",type:"spell",cost:1,rarity:"starter",pool:["84013237"],ops:[{op:"damage",pct:0.25,target:"target"}],up:{ops:[{op:"damage",pct:0.35,target:"target"}]}},
  25259669:{name:"Goblindbergh",type:"spell",cost:1,rarity:"starter",pool:["84013237"],ops:[{op:"block",pct:0.3}],up:{ops:[{op:"block",pct:0.4}]}},
  62476815:{name:"Gogogo Golem",type:"spell",cost:1,rarity:"starter",pool:["84013237"],ops:[{op:"block",pct:0.2},{op:"apply",power:"overlay",n:1,target:"self"}],up:{ops:[{op:"block",pct:0.3},{op:"apply",power:"overlay",n:1,target:"self"}]}},
  3606728:{name:"Gagaga Girl",type:"spell",cost:1,rarity:"common",pool:["84013237"],ops:[{op:"damage",pct:0.2,target:"target"},{op:"apply",power:"overlay",n:1,target:"self"}],up:{ops:[{op:"damage",pct:0.28,target:"target"},{op:"apply",power:"overlay",n:1,target:"self"}]}},
  97896503:{name:"Zubaba Knight",type:"spell",cost:1,rarity:"common",pool:["84013237"],ops:[{op:"damage",pct:0.3,target:"target"},{op:"if",cond:{is:"has",who:"self",power:"overlay",min:1},ops:[{op:"apply",power:"overlay",n:-1,target:"self"},{op:"damage",pct:0.3,target:"target"}]}],up:{ops:[{op:"damage",pct:0.4,target:"target"},{op:"if",cond:{is:"has",who:"self",power:"overlay",min:1},ops:[{op:"apply",power:"overlay",n:-1,target:"self"},{op:"damage",pct:0.4,target:"target"}]}]}},
  12014404:{name:"Gagaga Cowboy",type:"spell",cost:1,rarity:"common",pool:["84013237"],ops:[{op:"loseLp",n:{per:"own",power:"overlay",n:250},target:"target"}],up:{ops:[{op:"loseLp",n:{per:"own",power:"overlay",n:350},target:"target"}]}},
  69610924:{name:"Number 17: Leviathan Dragon",type:"spell",cost:2,rarity:"common",pool:["84013237"],ops:[{op:"damage",pct:0.35,target:"target",flat:{per:"own",power:"overlay",n:120}}],up:{ops:[{op:"damage",pct:0.45,target:"target",flat:{per:"own",power:"overlay",n:150}}]}},
  94770493:{name:"Double or Nothing!",type:"spell",cost:1,rarity:"common",pool:["84013237"],ops:[{op:"if",cond:{is:"has",who:"self",power:"overlay",min:1},ops:[{op:"apply",power:"overlay",n:-1,target:"self"},{op:"damage",pct:0.3,target:"target",times:2}],else:[{op:"damage",pct:0.3,target:"target"}]}],up:{ops:[{op:"if",cond:{is:"has",who:"self",power:"overlay",min:1},ops:[{op:"apply",power:"overlay",n:-1,target:"self"},{op:"damage",pct:0.4,target:"target",times:2}],else:[{op:"damage",pct:0.4,target:"target"}]}]}},
  20285786:{name:"Halfway to Forever",type:"trap",cost:1,rarity:"common",pool:["84013237"],trap:{on:"attacked"},ops:[{op:"block",pct:0.3},{op:"apply",power:"overlay",n:1,target:"self"}],up:{ops:[{op:"block",pct:0.45},{op:"apply",power:"overlay",n:1,target:"self"}]}},
  26708437:{name:"Xyz Reborn",type:"spell",cost:1,rarity:"uncommon",pool:["84013237"],ops:[{op:"fetch",from:"discard",n:1,choose:true},{op:"apply",power:"overlay",n:1,target:"self"}],up:{cost:0}},
  48739166:{unlock:3,name:"Number 101: Silent Honor ARK",type:"spell",cost:2,rarity:"uncommon",pool:["84013237"],ops:[{op:"removePower",power:"buffs",target:"target"},{op:"damage",pct:0.35,target:"target"},{op:"apply",power:"overlay",n:1,target:"self"}],up:{ops:[{op:"removePower",power:"buffs",target:"target"},{op:"damage",pct:0.45,target:"target"},{op:"apply",power:"overlay",n:1,target:"self"}]}},
  92365601:{unlock:3,name:"Rank-Up-Magic Limited Barian's Force",type:"spell",cost:1,rarity:"uncommon",pool:["84013237"],keywords:{exhaust:true},ops:[{op:"multiplyPower",power:"overlay",x:2,target:"self"}],up:{cost:0}},
  56840427:{unlock:2,name:"Number C39: Utopia Ray",type:"spell",cost:2,rarity:"uncommon",pool:["84013237"],ops:[{op:"atk",n:{per:"own",power:"overlay",n:150},target:"self",temp:true},{op:"damage",pct:0.4,target:"target"}],up:{ops:[{op:"atk",n:{per:"own",power:"overlay",n:200},target:"self",temp:true},{op:"damage",pct:0.5,target:"target"}]}},
  56832966:{unlock:1,name:"Number S39: Utopia the Lightning",type:"spell",cost:2,rarity:"rare",pool:["84013237"],ops:[{op:"damage",pct:0.4,target:"target",flat:{per:"own",power:"overlay",n:300}},{op:"removePower",power:"overlay",target:"self"}],up:{ops:[{op:"damage",pct:0.5,target:"target",flat:{per:"own",power:"overlay",n:350}},{op:"removePower",power:"overlay",target:"self"}]}},
  21521304:{unlock:1,name:"Number 39: Utopia Beyond",type:"spell",cost:1,rarity:"rare",pool:["84013237"],ops:[{op:"if",cond:{is:"has",who:"self",power:"overlay",min:2},ops:[{op:"apply",power:"overlay",n:-2,target:"self"},{op:"apply",power:"weak",n:2,target:"foes"},{op:"apply",power:"vuln",n:2,target:"foes"}],else:[{op:"apply",power:"vuln",n:1,target:"target"}]}],up:{ops:[{op:"if",cond:{is:"has",who:"self",power:"overlay",min:2},ops:[{op:"apply",power:"overlay",n:-2,target:"self"},{op:"apply",power:"weak",n:3,target:"foes"},{op:"apply",power:"vuln",n:3,target:"foes"}],else:[{op:"apply",power:"vuln",n:2,target:"target"}]}]}},
  11705261:{unlock:2,name:"Xyz Change Tactics",type:"power",cost:1,rarity:"rare",pool:["84013237"],ops:[{op:"apply",power:"tactics",n:1,target:"self"}],up:{cost:0}},
  15452043:{name:"Performapal Sword Fish",type:"spell",cost:1,rarity:"starter",pool:["16178681"],ops:[{op:"damage",pct:0.25,target:"target"}],up:{ops:[{op:"damage",pct:0.35,target:"target"}]}},
  41440148:{name:"Performapal Hip Hippo",type:"spell",cost:1,rarity:"starter",pool:["16178681"],ops:[{op:"block",pct:0.3}],up:{ops:[{op:"block",pct:0.4}]}},
  2099841:{name:"Smile World",type:"spell",cost:1,rarity:"starter",pool:["16178681"],ops:[{op:"apply",power:"weak",n:1,target:"foes"},{op:"coins",n:5}],up:{ops:[{op:"apply",power:"weak",n:2,target:"foes"},{op:"coins",n:5}]}},
  17330916:{name:"Performapal Monkeyboard",type:"spell",cost:1,rarity:"common",pool:["16178681"],ops:[{op:"fetch",from:"discard",n:1,choose:true},{op:"draw",n:1}],up:{cost:0}},
  78835747:{name:"Performapal Kaleidoscorp",type:"spell",cost:1,rarity:"common",pool:["16178681"],ops:[{op:"damage",pct:0.22,target:"foes"}],up:{ops:[{op:"damage",pct:0.3,target:"foes"}]}},
  8384771:{name:"Performapal Gumgumouton",type:"spell",cost:1,rarity:"common",pool:["16178681"],ops:[{op:"block",pct:0.4}],up:{ops:[{op:"block",pct:0.55}]}},
  43241495:{name:"Performapal Trampolynx",type:"spell",cost:0,rarity:"common",pool:["16178681"],ops:[{op:"fetch",from:"discard",n:1,choose:true}],up:{ops:[{op:"fetch",from:"discard",n:1,choose:true},{op:"block",pct:0.1}]}},
  80696379:{name:"Odd-Eyes Meteorburst Dragon",type:"spell",cost:2,rarity:"common",pool:["16178681"],ops:[{op:"damage",pct:0.35,target:"foes"}],up:{ops:[{op:"damage",pct:0.45,target:"foes"}]}},
  53208660:{name:"Pendulum Call",type:"spell",cost:1,rarity:"common",pool:["16178681"],ops:[{op:"draw",n:2},{op:"coins",n:5}],up:{ops:[{op:"draw",n:3},{op:"coins",n:5}]}},
  18027138:{name:"Hippo Carnival",type:"trap",cost:1,rarity:"common",pool:["16178681"],trap:{on:"enemyTurnStart"},ops:[{op:"apply",power:"shield",n:1,target:"self"},{op:"coins",n:5}],up:{ops:[{op:"apply",power:"shield",n:1,target:"self"},{op:"block",pct:0.2},{op:"coins",n:5}]}},
  45627618:{name:"Odd-Eyes Rebellion Dragon",type:"spell",cost:2,rarity:"uncommon",pool:["16178681"],ops:[{op:"removePower",power:"buffs",target:"target"},{op:"damage",pct:0.35,target:"target",times:2}],up:{ops:[{op:"removePower",power:"buffs",target:"target"},{op:"damage",pct:0.45,target:"target",times:2}]}},
  86238081:{unlock:3,name:"Odd-Eyes Raging Dragon",type:"spell",cost:2,rarity:"uncommon",pool:["16178681"],ops:[{op:"damage",pct:0.25,target:"target",times:3}],up:{ops:[{op:"damage",pct:0.32,target:"target",times:3}]}},
  45014450:{unlock:3,name:"Odd-Eyes Venom Dragon",type:"spell",cost:1,rarity:"uncommon",pool:["16178681"],ops:[{op:"apply",power:"poison",n:500,target:"foes"}],up:{ops:[{op:"apply",power:"poison",n:750,target:"foes"}]}},
  16691074:{unlock:2,name:"Odd-Eyes Absolute Dragon",type:"trap",cost:1,rarity:"uncommon",pool:["16178681"],trap:{on:"attacked",negate:true},ops:[{op:"block",pct:0.3},{op:"reflect"}],up:{ops:[{op:"block",pct:0.45},{op:"reflect"}]}},
  35259350:{unlock:1,name:"Smile Universe",type:"spell",cost:2,rarity:"rare",pool:["16178681"],keywords:{exhaust:true},ops:[{op:"heal",n:800,target:"self"},{op:"damage",pct:0.4,target:"foes"},{op:"coins",n:20}],up:{ops:[{op:"heal",n:1000,target:"self"},{op:"damage",pct:0.5,target:"foes"},{op:"coins",n:25}]}},
  94415058:{unlock:1,name:"Stargazer Magician",type:"power",cost:2,rarity:"rare",pool:["16178681"],ops:[{op:"apply",power:"pendulum",n:1,target:"self"}],up:{cost:1}},
  20409757:{unlock:2,name:"Timegazer Magician",type:"power",cost:1,rarity:"rare",pool:["16178681"],ops:[{op:"apply",power:"dmgUp",n:100,target:"self"},{op:"apply",power:"metallicize",n:150,target:"self"}],up:{cost:0}},
  36211150:{name:"Bitron",type:"spell",cost:1,rarity:"starter",pool:["1861629"],ops:[{op:"damage",pct:0.25,target:"target"}],up:{ops:[{op:"damage",pct:0.35,target:"target"}]}},
  645087:{name:"Cyberse Gadget",type:"spell",cost:1,rarity:"starter",pool:["1861629"],ops:[{op:"block",pct:0.3}],up:{ops:[{op:"block",pct:0.4}]}},
  98978921:{name:"Link Spider",type:"spell",cost:0,rarity:"starter",pool:["1861629"],keywords:{exhaust:true},ops:[{op:"draw",n:1},{op:"energy",n:1}],up:{ops:[{op:"draw",n:2},{op:"energy",n:1}]}},
  41999284:{name:"Linkuriboh",type:"spell",cost:0,rarity:"common",pool:["1861629"],keywords:{exhaust:true},ops:[{op:"block",pct:0.3}],up:{ops:[{op:"block",pct:0.42}]}},
  63528891:{name:"Backup Secretary",type:"spell",cost:0,rarity:"common",pool:["1861629"],keywords:{exhaust:true},ops:[{op:"draw",n:2}],up:{ops:[{op:"draw",n:2},{op:"block",pct:0.1}]}},
  18789533:{name:"Dotscaper",type:"spell",cost:0,rarity:"common",pool:["1861629"],keywords:{exhaust:true},ops:[{op:"damage",pct:0.2,target:"target"}],up:{ops:[{op:"damage",pct:0.3,target:"target"}]}},
  46104361:{name:"Cyberse White Hat",type:"spell",cost:1,rarity:"common",pool:["1861629"],ops:[{op:"apply",power:"weak",n:1,target:"foes"},{op:"damage",pct:0.15,target:"foes"}],up:{ops:[{op:"apply",power:"weak",n:2,target:"foes"},{op:"damage",pct:0.2,target:"foes"}]}},
  34472920:{name:"Honeybot",type:"spell",cost:1,rarity:"common",pool:["1861629"],ops:[{op:"block",pct:0.25,flat:{per:"exhaust",n:30}}],up:{ops:[{op:"block",pct:0.35,flat:{per:"exhaust",n:40}}]}},
  6622715:{name:"Encode Talker",type:"trap",cost:1,rarity:"common",pool:["1861629"],trap:{on:"attacked",negate:true},ops:[{op:"block",pct:0.3},{op:"atk",n:300,target:"self",temp:true}],up:{ops:[{op:"block",pct:0.45},{op:"atk",n:400,target:"self",temp:true}]}},
  57160136:{name:"Cynet Mining",type:"spell",cost:1,rarity:"common",pool:["1861629"],ops:[{op:"draw",n:2},{op:"exhaust",n:1}],up:{ops:[{op:"draw",n:3},{op:"exhaust",n:1}]}},
  79016563:{name:"Binary Sorceress",type:"spell",cost:1,rarity:"uncommon",pool:["1861629"],ops:[{op:"heal",n:{per:"exhaust",n:40},target:"self"},{op:"damage",pct:0.2,target:"target"}],up:{ops:[{op:"heal",n:{per:"exhaust",n:60},target:"self"},{op:"damage",pct:0.3,target:"target"}]}},
  73558460:{unlock:3,name:"Cynet Recovery",type:"spell",cost:1,rarity:"uncommon",pool:["1861629"],keywords:{exhaust:true},ops:[{op:"fetch",from:"exhaust",n:2,choose:true}],up:{cost:0}},
  46947713:{unlock:3,name:"Transcode Talker",type:"spell",cost:2,rarity:"uncommon",pool:["1861629"],ops:[{op:"damage",pct:0.3,target:"target",flat:{per:"exhaust",n:80}}],up:{ops:[{op:"damage",pct:0.4,target:"target",flat:{per:"exhaust",n:100}}]}},
  15844566:{unlock:2,name:"Powercode Talker",type:"spell",cost:2,rarity:"uncommon",pool:["1861629"],ops:[{op:"damage",pct:0.25,target:"target",times:2,flat:{per:"exhaust",n:40}}],up:{ops:[{op:"damage",pct:0.32,target:"target",times:2,flat:{per:"exhaust",n:50}}]}},
  5043010:{unlock:1,name:"Firewall Dragon",type:"spell",cost:2,rarity:"rare",pool:["1861629"],ops:[{op:"removePower",power:"buffs",target:"foes"},{op:"damage",pct:0.25,target:"foes",flat:{per:"exhaust",n:50}}],up:{ops:[{op:"removePower",power:"buffs",target:"foes"},{op:"damage",pct:0.35,target:"foes",flat:{per:"exhaust",n:60}}]}},
  42717221:{unlock:1,name:"Cyberse Clock Dragon",type:"spell",cost:3,rarity:"rare",pool:["1861629"],ops:[{op:"damage",pct:0.5,target:"target",flat:{per:"exhaust",n:150}}],up:{ops:[{op:"damage",pct:0.6,target:"target",flat:{per:"exhaust",n:180}}]}},
  63533837:{unlock:2,name:"Cyberse Quantum Dragon",type:"power",cost:2,rarity:"rare",pool:["1861629"],ops:[{op:"apply",power:"cyberse",n:150,target:"self"}],up:{ops:[{op:"apply",power:"cyberse",n:220,target:"self"}]}},
  14558127:{name:"Ash Blossom & Joyous Spring",type:"spell",cost:1,rarity:"rare",keywords:{exhaust:true},ops:[{op:"negateTurn"}],up:{cost:0}},
  23434538:{name:"Maxx \"C\"",type:"spell",cost:1,rarity:"uncommon",keywords:{exhaust:true},ops:[{op:"draw",n:{per:"enemies",n:1}},{op:"apply",power:"drawUp",n:1,target:"self"}],up:{cost:0}},
  59438930:{name:"Ghost Ogre & Snow Rabbit",type:"spell",cost:0,rarity:"common",ops:[{op:"removePower",power:"buffs",target:"target"},{op:"damage",pct:0.15,target:"target"}],up:{ops:[{op:"removePower",power:"buffs",target:"target"},{op:"damage",pct:0.25,target:"target"}]}},
  24224830:{name:"Called by the Grave",type:"spell",cost:0,rarity:"common",keywords:{exhaust:true},ops:[{op:"fetch",from:"discard",n:1,choose:true}],up:{ops:[{op:"fetch",from:"discard",n:1,choose:true},{op:"draw",n:1}]}},
  25789292:{name:"Forbidden Chalice",type:"spell",cost:0,rarity:"common",ops:[{op:"atk",n:500,target:"self",temp:true},{op:"removePower",power:"buffs",target:"target"}],up:{ops:[{op:"atk",n:800,target:"self",temp:true},{op:"removePower",power:"buffs",target:"target"}]}},
  43898403:{name:"Twin Twisters",type:"spell",cost:1,rarity:"uncommon",ops:[{op:"removePower",power:"buffs",target:"foes"},{op:"draw",n:1}],up:{ops:[{op:"removePower",power:"buffs",target:"foes"},{op:"draw",n:2}]}},
  35261759:{name:"Pot of Desires",type:"spell",cost:0,rarity:"uncommon",keywords:{exhaust:true},ops:[{op:"draw",n:2},{op:"exhaust",n:1}],up:{ops:[{op:"draw",n:3},{op:"exhaust",n:1}]}},
  81439173:{name:"Foolish Burial",type:"spell",cost:0,rarity:"common",keywords:{exhaust:true},ops:[{op:"draw",n:1},{op:"energy",n:1}],up:{ops:[{op:"draw",n:2},{op:"energy",n:1}]}},
  1845204:{name:"Instant Fusion",type:"spell",cost:1,rarity:"uncommon",keywords:{exhaust:true},ops:[{op:"randomCard",n:1,costZero:true}],up:{cost:0}},
  10045474:{name:"Infinite Impermanence",type:"trap",cost:0,rarity:"common",trap:{on:"attacked"},ops:[{op:"removePower",power:"buffs",target:"attacker"},{op:"apply",power:"weak",n:2,target:"attacker"}],up:{ops:[{op:"removePower",power:"buffs",target:"attacker"},{op:"apply",power:"weak",n:3,target:"attacker"},{op:"block",pct:0.15}]}},
  15693423:{name:"Evenly Matched",type:"spell",cost:2,rarity:"rare",keywords:{exhaust:true},ops:[{op:"removePower",power:"buffs",target:"foes"},{op:"apply",power:"vuln",n:2,target:"foes"},{op:"damage",pct:0.3,target:"foes"}],up:{ops:[{op:"removePower",power:"buffs",target:"foes"},{op:"apply",power:"vuln",n:3,target:"foes"},{op:"damage",pct:0.4,target:"foes"}]}},
  40605147:{name:"Solemn Strike",type:"trap",cost:1,rarity:"uncommon",trap:{on:"attacked",negate:true},ops:[{op:"block",pct:0.3},{op:"loseLp",n:500,target:"self"}],up:{ops:[{op:"block",pct:0.45},{op:"loseLp",n:400,target:"self"}]}},
  29401950:{name:"Bottomless Trap Hole",type:"trap",cost:1,rarity:"common",trap:{on:"attacked"},ops:[{op:"damage",pct:0.45,target:"attacker",noAttack:true}],up:{ops:[{op:"damage",pct:0.6,target:"attacker",noAttack:true}]}},
  57728570:{name:"Crush Card Virus",type:"spell",cost:2,rarity:"rare",keywords:{exhaust:true},ops:[{op:"apply",power:"poison",n:400,target:"foes"},{op:"apply",power:"weak",n:1,target:"foes"}],up:{ops:[{op:"apply",power:"poison",n:600,target:"foes"},{op:"apply",power:"weak",n:2,target:"foes"}]}},
  54447022:{name:"Soul Charge",type:"spell",cost:1,rarity:"uncommon",keywords:{exhaust:true},ops:[{op:"fetch",from:"discard",n:2,choose:true},{op:"loseLp",n:800,target:"self"}],up:{ops:[{op:"fetch",from:"discard",n:3,choose:true},{op:"loseLp",n:800,target:"self"}]}},
  59750328:{name:"Card of Demise",type:"spell",cost:1,rarity:"rare",keywords:{exhaust:true},ops:[{op:"draw",n:4},{op:"apply",power:"noDraw",n:1,target:"self"}],up:{ops:[{op:"draw",n:5},{op:"apply",power:"noDraw",n:1,target:"self"}]}},
  74191942:{name:"Painful Choice",type:"spell",cost:1,rarity:"uncommon",keywords:{exhaust:true},ops:[{op:"discover",n:5}],up:{cost:0}},
  44763025:{name:"Delinquent Duo",type:"spell",cost:1,rarity:"uncommon",keywords:{exhaust:true},ops:[{op:"loseLp",n:1000,target:"self"},{op:"apply",power:"weak",n:2,target:"target"},{op:"apply",power:"vuln",n:2,target:"target"},{op:"draw",n:1}],up:{ops:[{op:"loseLp",n:800,target:"self"},{op:"apply",power:"weak",n:3,target:"target"},{op:"apply",power:"vuln",n:3,target:"target"},{op:"draw",n:1}]}},
  3280747:{name:"Sixth Sense",type:"spell",cost:1,rarity:"uncommon",keywords:{exhaust:true},ops:[{op:"if",cond:{is:"chance",p:0.5},ops:[{op:"draw",n:3}],else:[{op:"fetch",from:"discard",n:2}]}],up:{cost:0}},
  91623717:{name:"Chain Strike",type:"spell",cost:1,rarity:"common",ops:[{op:"damage",flat:{per:"cardsThisTurn",n:200},target:"target",noAttack:true}],up:{ops:[{op:"damage",flat:{per:"cardsThisTurn",n:280},target:"target",noAttack:true}]}},
  49238328:{name:"Pot of Extravagance",type:"spell",cost:0,rarity:"uncommon",keywords:{exhaust:true},ops:[{op:"draw",n:2},{op:"apply",power:"noDraw",n:1,target:"self"}],up:{ops:[{op:"draw",n:3},{op:"apply",power:"noDraw",n:1,target:"self"}]}},
  8267140:{name:"Cosmic Cyclone",type:"spell",cost:0,rarity:"common",ops:[{op:"removePower",power:"buffs",target:"target"},{op:"loseLp",n:300,target:"self"}],up:{ops:[{op:"removePower",power:"buffs",target:"target"},{op:"damage",pct:0.15,target:"target"}]}},
  11110587:{name:"That Grass Looks Greener",type:"spell",cost:1,rarity:"rare",keywords:{exhaust:true},ops:[{op:"playTop",n:2}],up:{cost:0}},
  27243130:{name:"Forbidden Lance",type:"spell",cost:0,rarity:"common",ops:[{op:"apply",power:"vuln",n:1,target:"target"},{op:"removePower",power:"buffs",target:"target"}],up:{ops:[{op:"apply",power:"vuln",n:2,target:"target"},{op:"removePower",power:"buffs",target:"target"}]}},
  // Part 3 (user, 2026-12-08): eight more heroes from the iconic-monsters list.
  80304126:{name:"Magician's Valkyria",type:"spell",cost:1,rarity:"starter",pool:["38033121"],ops:[{op:"damage",pct:0.25,target:"target"}],up:{ops:[{op:"damage",pct:0.35,target:"target"}]}},
  56132807:{name:"Apple Magician Girl",type:"spell",cost:1,rarity:"starter",pool:["38033121"],ops:[{op:"block",pct:0.3}],up:{ops:[{op:"block",pct:0.4}]}},
  82627406:{name:"Kiwi Magician Girl",type:"spell",cost:1,rarity:"starter",pool:["38033121"],ops:[{op:"apply",power:"weak",n:1,target:"target"},{op:"apply",power:"vuln",n:1,target:"target"}],up:{ops:[{op:"apply",power:"weak",n:2,target:"target"},{op:"apply",power:"vuln",n:2,target:"target"}]}},
  34318086:{name:"Lemon Magician Girl",type:"spell",cost:1,rarity:"common",pool:["38033121"],ops:[{op:"damage",pct:0.2,target:"target"},{op:"apply",power:"vuln",n:1,target:"target"}],up:{ops:[{op:"damage",pct:0.28,target:"target"},{op:"apply",power:"vuln",n:2,target:"target"}]}},
  20747792:{name:"Berry Magician Girl",type:"spell",cost:0,rarity:"common",pool:["38033121"],ops:[{op:"apply",power:"weak",n:1,target:"target"},{op:"draw",n:1}],up:{ops:[{op:"apply",power:"weak",n:2,target:"target"},{op:"draw",n:1}]}},
  7198399:{name:"Chocolate Magician Girl",type:"spell",cost:1,rarity:"common",pool:["38033121"],ops:[{op:"fetch",from:"discard",n:1,choose:true},{op:"draw",n:1}],up:{cost:0}},
  90960358:{name:"Toon Dark Magician Girl",type:"spell",cost:1,rarity:"common",pool:["38033121"],ops:[{op:"damage",pct:0.15,target:"target",times:2,flat:{per:"debuffs",n:80}}],up:{ops:[{op:"damage",pct:0.2,target:"target",times:2,flat:{per:"debuffs",n:100}}]}},
  47432275:{name:"Kuribon",type:"trap",cost:1,rarity:"common",pool:["38033121"],trap:{on:"attacked"},ops:[{op:"block",pct:0.3},{op:"apply",power:"weak",n:1,target:"attacker"}],up:{ops:[{op:"block",pct:0.4},{op:"apply",power:"weak",n:2,target:"attacker"}]}},
  50755:{name:"Magician's Circle",type:"trap",cost:1,rarity:"common",pool:["38033121"],trap:{on:"attacked"},ops:[{op:"block",pct:0.25},{op:"apply",power:"vuln",n:2,target:"attacker"}],up:{ops:[{op:"block",pct:0.35},{op:"apply",power:"vuln",n:3,target:"attacker"}]}},
  97631303:{unlock:3,name:"Magicians' Souls",type:"spell",cost:1,rarity:"uncommon",pool:["38033121"],keywords:{exhaust:true},ops:[{op:"draw",n:2},{op:"energy",n:1}],up:{ops:[{op:"draw",n:3},{op:"energy",n:1}]}},
  111280:{unlock:2,name:"Dark Magic Expanded",type:"spell",cost:1,rarity:"uncommon",pool:["38033121"],ops:[{op:"apply",power:"frail",n:2,target:"foes"},{op:"apply",power:"weak",n:1,target:"foes"}],up:{ops:[{op:"apply",power:"frail",n:3,target:"foes"},{op:"apply",power:"weak",n:2,target:"foes"}]}},
  43892408:{unlock:2,name:"Dark Magician Girl the Dragon Knight",type:"spell",cost:2,rarity:"uncommon",pool:["38033121"],ops:[{op:"damage",pct:0.3,target:"target",times:2,flat:{per:"debuffs",n:150}}],up:{ops:[{op:"damage",pct:0.38,target:"target",times:2,flat:{per:"debuffs",n:180}}]}},
  35191415:{unlock:1,name:"Magician of Dark Illusion",type:"spell",cost:2,rarity:"rare",pool:["38033121"],ops:[{op:"damage",pct:0.45,target:"target",flat:{per:"debuffs",n:300}}],up:{ops:[{op:"damage",pct:0.55,target:"target",flat:{per:"debuffs",n:380}}]}},
  96471335:{unlock:1,name:"Ebon Illusion Magician",type:"power",cost:2,rarity:"rare",pool:["38033121"],ops:[{op:"apply",power:"charm",n:1,target:"self"}],up:{cost:1}},
  "bl-soldier":{name:"Black Luster Soldier",type:"spell",cost:1,rarity:"special",art:5405694,keywords:{exhaust:true},ops:[{op:"damage",pct:0.8,target:"target"},{op:"block",pct:0.3}]},
  72989439:{name:"Black Luster Soldier - Envoy of the Beginning",type:"spell",cost:1,rarity:"special",keywords:{exhaust:true},ops:[{op:"damage",pct:0.55,target:"target",times:2}]},
  54484652:{name:"Black Luster Soldier - Super Soldier",type:"spell",cost:1,rarity:"special",keywords:{exhaust:true},ops:[{op:"removePower",power:"buffs",target:"target"},{op:"damage",pct:1.0,target:"target"}]},
  8910971:{name:"Lord Gaia the Fierce Knight",type:"spell",cost:1,rarity:"starter",pool:["5405694"],ops:[{op:"damage",pct:0.25,target:"target"}],up:{ops:[{op:"damage",pct:0.35,target:"target"}]}},
  95360850:{name:"Shield Warrior",type:"spell",cost:1,rarity:"starter",pool:["5405694"],ops:[{op:"block",pct:0.3}],up:{ops:[{op:"block",pct:0.4}]}},
  55761792:{name:"Black Luster Ritual",type:"spell",cost:1,rarity:"starter",pool:["5405694"],keywords:{exhaust:true},ops:[{op:"exhaust",n:1,choose:true},{op:"addCard",card:"bl-soldier",n:1,to:"hand"}],up:{cost:0}},
  6368038:{name:"Gaia the Fierce Knight",type:"spell",cost:1,rarity:"common",pool:["5405694"],ops:[{op:"damage",pct:0.35,target:"target"}],up:{ops:[{op:"damage",pct:0.45,target:"target"}]}},
  16589042:{name:"Swift Gaia the Fierce Knight",type:"spell",cost:0,rarity:"common",pool:["5405694"],ops:[{op:"damage",pct:0.18,target:"target"}],up:{ops:[{op:"damage",pct:0.26,target:"target"}]}},
  28279543:{name:"Curse of Dragon",type:"spell",cost:2,rarity:"common",pool:["5405694"],ops:[{op:"damage",pct:0.3,target:"foes"}],up:{ops:[{op:"damage",pct:0.4,target:"foes"}]}},
  66889139:{name:"Gaia the Dragon Champion",type:"spell",cost:2,rarity:"common",pool:["5405694"],ops:[{op:"damage",pct:0.45,target:"target"},{op:"block",pct:0.2}],up:{ops:[{op:"damage",pct:0.55,target:"target"},{op:"block",pct:0.3}]}},
  87210505:{name:"Knight's Title",type:"spell",cost:1,rarity:"common",pool:["5405694"],ops:[{op:"draw",n:2},{op:"exhaust",n:1,choose:true}],up:{ops:[{op:"draw",n:3},{op:"exhaust",n:1,choose:true}]}},
  9596126:{name:"Chaos Sorcerer",type:"spell",cost:1,rarity:"common",pool:["5405694"],ops:[{op:"removePower",power:"buffs",target:"target"},{op:"damage",pct:0.25,target:"target",flat:{per:"exhaust",n:40}}],up:{ops:[{op:"removePower",power:"buffs",target:"target"},{op:"damage",pct:0.35,target:"target",flat:{per:"exhaust",n:50}}]}},
  21082832:{unlock:3,name:"Chaos Form",type:"spell",cost:1,rarity:"uncommon",pool:["5405694"],keywords:{exhaust:true},ops:[{op:"exhaust",n:1,choose:true},{op:"addCard",card:"72989439",n:1,to:"hand"}],up:{cost:0}},
  45948430:{unlock:3,name:"Super Soldier Synthesis",type:"spell",cost:1,rarity:"uncommon",pool:["5405694"],keywords:{exhaust:true},ops:[{op:"exhaust",n:2,choose:true},{op:"addCard",card:"54484652",n:1,to:"hand"},{op:"draw",n:1}],up:{cost:0}},
  38695361:{unlock:2,name:"Envoy of Chaos",type:"spell",cost:0,rarity:"uncommon",pool:["5405694"],ops:[{op:"fetch",from:"exhaust",n:1,choose:true}],up:{ops:[{op:"fetch",from:"exhaust",n:1,choose:true},{op:"draw",n:1}]}},
  58601383:{unlock:2,name:"Gaia Drake, the Universal Force",type:"spell",cost:2,rarity:"uncommon",pool:["5405694"],ops:[{op:"damage",pct:0.5,target:"target"},{op:"apply",power:"vuln",n:1,target:"target"}],up:{ops:[{op:"damage",pct:0.6,target:"target"},{op:"apply",power:"vuln",n:2,target:"target"}]}},
  82301904:{unlock:1,name:"Chaos Emperor Dragon - Envoy of the End",type:"spell",cost:2,rarity:"rare",pool:["5405694"],keywords:{exhaust:true},ops:[{op:"loseLp",n:1000,target:"self"},{op:"damage",pct:0.6,target:"foes"}],up:{ops:[{op:"loseLp",n:800,target:"self"},{op:"damage",pct:0.75,target:"foes"}]}},
  "bl-chaos-power":{unlock:1,name:"Envoy of Chaos",type:"power",cost:2,rarity:"rare",pool:["5405694"],art:38695361,ops:[{op:"apply",power:"chaosEnvoy",n:250,target:"self"}],up:{ops:[{op:"apply",power:"chaosEnvoy",n:350,target:"self"}]}},
  53982768:{name:"Dark Ruler Ha Des",type:"spell",cost:1,rarity:"starter",pool:["78371393"],ops:[{op:"damage",pct:0.25,target:"target"}],up:{ops:[{op:"damage",pct:0.35,target:"target"}]}},
  53239672:{name:"Spirit Barrier",type:"spell",cost:1,rarity:"starter",pool:["78371393"],ops:[{op:"block",pct:0.3}],up:{ops:[{op:"block",pct:0.4}]}},
  24874630:{name:"Fiend's Sanctuary",type:"spell",cost:1,rarity:"starter",pool:["78371393"],ops:[{op:"loseLp",n:300,target:"self"},{op:"block",pct:0.45}],up:{ops:[{op:"loseLp",n:300,target:"self"},{op:"block",pct:0.6}]}},
  78783370:{name:"Barrel Behind the Door",type:"trap",cost:1,rarity:"common",pool:["78371393"],trap:{on:"attacked"},ops:[{op:"block",pct:0.15},{op:"reflect"}],up:{ops:[{op:"block",pct:0.3},{op:"reflect"}]}},
  76714458:{name:"Spell of Pain",type:"trap",cost:0,rarity:"common",pool:["78371393"],trap:{on:"damaged"},ops:[{op:"reflect"}],up:{ops:[{op:"reflect"},{op:"block",pct:0.1}]}},
  43250041:{name:"Draining Shield",type:"trap",cost:1,rarity:"common",pool:["78371393"],trap:{on:"attacked"},ops:[{op:"block",pct:0.4},{op:"heal",n:300,target:"self"}],up:{ops:[{op:"block",pct:0.5},{op:"heal",n:500,target:"self"}]}},
  22796548:{name:"Archfiend's Oath",type:"spell",cost:0,rarity:"common",pool:["78371393"],ops:[{op:"loseLp",n:500,target:"self"},{op:"draw",n:2}],up:{ops:[{op:"loseLp",n:400,target:"self"},{op:"draw",n:2}]}},
  31829185:{name:"Dark Necrofear",type:"spell",cost:1,rarity:"common",pool:["78371393"],ops:[{op:"damage",pct:0.25,target:"target",flat:{per:"lpLostPct",n:15}}],up:{ops:[{op:"damage",pct:0.32,target:"target",flat:{per:"lpLostPct",n:20}}]}},
  16625614:{unlock:3,name:"Dark Sanctuary",type:"power",cost:1,rarity:"uncommon",pool:["78371393"],ops:[{op:"apply",power:"yubel",n:150,target:"self"}],up:{ops:[{op:"apply",power:"yubel",n:220,target:"self"}]}},
  4779091:{unlock:2,name:"Yubel - Terror Incarnate",type:"spell",cost:2,rarity:"uncommon",pool:["78371393"],ops:[{op:"damage",pct:0.4,target:"target",flat:{per:"lpLostPct",n:25}}],up:{ops:[{op:"damage",pct:0.5,target:"target",flat:{per:"lpLostPct",n:30}}]}},
  58775978:{unlock:1,name:"Nightmare's Steelcage",type:"spell",cost:2,rarity:"rare",pool:["78371393"],keywords:{exhaust:true},ops:[{op:"apply",power:"bound",n:1,target:"foes"}],up:{cost:1}},
  31764700:{unlock:1,name:"Yubel - The Ultimate Nightmare",type:"spell",cost:3,rarity:"rare",pool:["78371393"],ops:[{op:"damage",pct:0.5,target:"target",flat:{per:"lpLostPct",n:40}}],up:{ops:[{op:"damage",pct:0.6,target:"target",flat:{per:"lpLostPct",n:50}}]}},
  94212438:{unlock:2,name:"Destiny Board",type:"power",cost:2,rarity:"rare",pool:["78371393"],ops:[{op:"apply",power:"destiny",n:300,target:"self"}],up:{cost:1}},
  7093411:{name:"Crystal Beast Sapphire Pegasus",type:"spell",cost:1,rarity:"starter",pool:["79856792"],ops:[{op:"damage",pct:0.25,target:"target"}],up:{ops:[{op:"damage",pct:0.35,target:"target"}]}},
  68215963:{name:"Crystal Beast Emerald Tortoise",type:"spell",cost:1,rarity:"starter",pool:["79856792"],ops:[{op:"block",pct:0.3}],up:{ops:[{op:"block",pct:0.4}]}},
  32710364:{name:"Crystal Beast Ruby Carbuncle",type:"spell",cost:1,rarity:"starter",pool:["79856792"],ops:[{op:"block",pct:0.1},{op:"apply",power:"crystal",n:1,target:"self"}],up:{ops:[{op:"block",pct:0.2},{op:"apply",power:"crystal",n:1,target:"self"}]}},
  32933942:{name:"Crystal Beast Amethyst Cat",type:"spell",cost:1,rarity:"common",pool:["79856792"],ops:[{op:"damage",pct:0.2,target:"target"},{op:"apply",power:"crystal",n:1,target:"self"}],up:{ops:[{op:"damage",pct:0.28,target:"target"},{op:"apply",power:"crystal",n:1,target:"self"}]}},
  95600067:{name:"Crystal Beast Topaz Tiger",type:"spell",cost:2,rarity:"common",pool:["79856792"],ops:[{op:"damage",pct:0.45,target:"target"},{op:"apply",power:"crystal",n:1,target:"self"}],up:{ops:[{op:"damage",pct:0.55,target:"target"},{op:"apply",power:"crystal",n:1,target:"self"}]}},
  69937550:{name:"Crystal Beast Amber Mammoth",type:"spell",cost:1,rarity:"common",pool:["79856792"],ops:[{op:"block",pct:0.3},{op:"apply",power:"crystal",n:1,target:"self"}],up:{ops:[{op:"block",pct:0.4},{op:"apply",power:"crystal",n:1,target:"self"}]}},
  21698716:{name:"Crystal Beast Cobalt Eagle",type:"spell",cost:0,rarity:"common",pool:["79856792"],keywords:{exhaust:true},ops:[{op:"draw",n:1},{op:"apply",power:"crystal",n:1,target:"self"}],up:{ops:[{op:"draw",n:2},{op:"apply",power:"crystal",n:1,target:"self"}]}},
  35486099:{name:"Crystal Blessing",type:"spell",cost:1,rarity:"common",pool:["79856792"],keywords:{exhaust:true},ops:[{op:"fetch",from:"discard",n:2,choose:true}],up:{cost:0}},
  60876124:{name:"Rare Value",type:"spell",cost:1,rarity:"common",pool:["79856792"],ops:[{op:"draw",n:2}],up:{ops:[{op:"draw",n:3}]}},
  95326659:{name:"Crystal Beacon",type:"spell",cost:1,rarity:"uncommon",pool:["79856792"],keywords:{exhaust:true},ops:[{op:"apply",power:"crystal",n:2,target:"self"}],up:{ops:[{op:"apply",power:"crystal",n:3,target:"self"}]}},
  8275702:{unlock:3,name:"Crystal Promise",type:"trap",cost:1,rarity:"uncommon",pool:["79856792"],trap:{on:"attacked"},ops:[{op:"block",pct:0.3},{op:"apply",power:"crystal",n:1,target:"self"}],up:{ops:[{op:"block",pct:0.45},{op:"apply",power:"crystal",n:1,target:"self"}]}},
  40854824:{unlock:3,name:"Rainbow Refraction",type:"spell",cost:1,rarity:"uncommon",pool:["79856792"],ops:[{op:"damage",pct:0.2,target:"target",flat:{per:"own",power:"crystal",n:150}}],up:{ops:[{op:"damage",pct:0.3,target:"target",flat:{per:"own",power:"crystal",n:180}}]}},
  63806265:{unlock:2,name:"Rainbow Gravity",type:"spell",cost:2,rarity:"uncommon",pool:["79856792"],ops:[{op:"removePower",power:"buffs",target:"foes"},{op:"damage",pct:0.25,target:"foes",flat:{per:"own",power:"crystal",n:60}}],up:{ops:[{op:"removePower",power:"buffs",target:"foes"},{op:"damage",pct:0.35,target:"foes",flat:{per:"own",power:"crystal",n:80}}]}},
  72881007:{unlock:1,name:"Crystal Abundance",type:"spell",cost:1,rarity:"rare",pool:["79856792"],keywords:{exhaust:true},ops:[{op:"multiplyPower",power:"crystal",x:2,target:"self"}],up:{cost:0}},
  79407975:{unlock:1,name:"Rainbow Dark Dragon",type:"spell",cost:3,rarity:"rare",pool:["79856792"],ops:[{op:"damage",pct:0.4,target:"target",flat:{per:"own",power:"crystal",n:350}},{op:"removePower",power:"crystal",target:"self"}],up:{ops:[{op:"damage",pct:0.5,target:"target",flat:{per:"own",power:"crystal",n:420}},{op:"removePower",power:"crystal",target:"self"}]}},
  34487429:{unlock:2,name:"Ancient City - Rainbow Ruins",type:"power",cost:1,rarity:"rare",pool:["79856792"],ops:[{op:"apply",power:"ruins",n:1,target:"self"}],up:{cost:0}},
  14886469:{name:"Red Sprinter",type:"spell",cost:1,rarity:"starter",pool:["70902743"],ops:[{op:"damage",pct:0.25,target:"target"}],up:{ops:[{op:"damage",pct:0.35,target:"target"}]}},
  72318602:{name:"Red Gardna",type:"spell",cost:1,rarity:"starter",pool:["70902743"],ops:[{op:"block",pct:0.3}],up:{ops:[{op:"block",pct:0.4}]}},
  40975574:{name:"Red Resonator",type:"spell",cost:0,rarity:"starter",pool:["70902743"],tags:["Tuner"],keywords:{retain:true},ops:[{op:"damage",pct:0.1,target:"target"},{op:"draw",n:1}],up:{ops:[{op:"damage",pct:0.15,target:"target"},{op:"draw",n:1}]}},
  97021916:{name:"Dark Resonator",type:"spell",cost:0,rarity:"common",pool:["70902743"],tags:["Tuner"],keywords:{retain:true},ops:[{op:"block",pct:0.2}],up:{ops:[{op:"block",pct:0.3}]}},
  13764881:{name:"Chain Resonator",type:"spell",cost:0,rarity:"common",pool:["70902743"],tags:["Tuner"],keywords:{retain:true},ops:[{op:"fetch",from:"discard",n:1,choose:true}],up:{ops:[{op:"fetch",from:"discard",n:1,choose:true},{op:"block",pct:0.1}]}},
  13708425:{name:"Flare Resonator",type:"spell",cost:0,rarity:"common",pool:["70902743"],tags:["Tuner"],keywords:{retain:true},ops:[{op:"atk",n:300,target:"self",temp:true},{op:"draw",n:1}],up:{ops:[{op:"atk",n:450,target:"self",temp:true},{op:"draw",n:1}]}},
  76547525:{name:"Red Wyvern",type:"spell",cost:1,rarity:"common",pool:["70902743"],ops:[{op:"multiplyBlock",x:0,target:"target"},{op:"damage",pct:0.3,target:"target"}],up:{ops:[{op:"multiplyBlock",x:0,target:"target"},{op:"damage",pct:0.4,target:"target"}]}},
  80321197:{name:"Crimson Blader",type:"spell",cost:2,rarity:"common",pool:["70902743"],ops:[{op:"damage",pct:0.45,target:"target"},{op:"if",cond:{is:"noBlock",who:"target"},ops:[{op:"damage",pct:0.2,target:"target"}]}],up:{ops:[{op:"damage",pct:0.55,target:"target"},{op:"if",cond:{is:"noBlock",who:"target"},ops:[{op:"damage",pct:0.3,target:"target"}]}]}},
  8706701:{name:"Red Mirror",type:"spell",cost:1,rarity:"common",pool:["70902743"],ops:[{op:"fetch",from:"discard",n:1,choose:true},{op:"block",pct:0.15}],up:{cost:0}},
  2542230:{name:"Red Cocoon",type:"trap",cost:1,rarity:"common",pool:["70902743"],trap:{on:"attacked"},ops:[{op:"block",pct:0.35},{op:"removePower",power:"buffs",target:"attacker"}],up:{ops:[{op:"block",pct:0.5},{op:"removePower",power:"buffs",target:"attacker"}]}},
  39765958:{unlock:3,name:"Hot Red Dragon Archfiend",type:"spell",cost:2,rarity:"uncommon",pool:["70902743"],ops:[{op:"multiplyBlock",x:0,target:"foes"},{op:"damage",pct:0.3,target:"foes"}],up:{ops:[{op:"multiplyBlock",x:0,target:"foes"},{op:"damage",pct:0.4,target:"foes"}]}},
  80280737:{unlock:2,name:"Assault Mode Activate",type:"spell",cost:1,rarity:"uncommon",pool:["70902743"],keywords:{exhaust:true},ops:[{op:"atk",n:1200,target:"self",temp:true},{op:"draw",n:1}],up:{ops:[{op:"atk",n:1600,target:"self",temp:true},{op:"draw",n:1}]}},
  80666118:{unlock:2,name:"Scarlight Red Dragon Archfiend",type:"spell",cost:2,rarity:"uncommon",pool:["70902743"],ops:[{op:"multiplyBlock",x:0,target:"foes"},{op:"damage",pct:0.25,target:"foes",flat:{per:"enemies",n:150}}],up:{ops:[{op:"multiplyBlock",x:0,target:"foes"},{op:"damage",pct:0.35,target:"foes",flat:{per:"enemies",n:180}}]}},
  97489701:{unlock:1,name:"Red Nova Dragon",type:"spell",cost:3,rarity:"rare",pool:["70902743"],ops:[{op:"multiplyBlock",x:0,target:"target"},{op:"damage",pct:0.5,target:"target",flat:{per:"tagged",n:200,tag:"Tuner"}}],up:{ops:[{op:"multiplyBlock",x:0,target:"target"},{op:"damage",pct:0.6,target:"target",flat:{per:"tagged",n:250,tag:"Tuner"}}]}},
  77336644:{unlock:1,name:"Red Dragon Archfiend/Assault Mode",type:"power",cost:2,rarity:"rare",pool:["70902743"],ops:[{op:"apply",power:"powerforce",n:300,target:"self"}],up:{ops:[{op:"apply",power:"powerforce",n:450,target:"self"}]}},
  44125452:{name:"Rose Fairy",type:"spell",cost:1,rarity:"starter",pool:["73580471"],ops:[{op:"damage",pct:0.25,target:"target"}],up:{ops:[{op:"damage",pct:0.35,target:"target"}]}},
  25090294:{name:"Rose Bud",type:"spell",cost:1,rarity:"starter",pool:["73580471"],ops:[{op:"block",pct:0.3}],up:{ops:[{op:"block",pct:0.4}]}},
  85431040:{name:"Evil Thorn",type:"spell",cost:1,rarity:"starter",pool:["73580471"],ops:[{op:"damage",pct:0.12,target:"foes"},{op:"apply",power:"poison",n:150,target:"foes"}],up:{ops:[{op:"damage",pct:0.18,target:"foes"},{op:"apply",power:"poison",n:220,target:"foes"}]}},
  41160533:{name:"Rose Tentacles",type:"spell",cost:1,rarity:"common",pool:["73580471"],ops:[{op:"damage",pct:0.18,target:"target",times:2},{op:"apply",power:"poison",n:200,target:"target"}],up:{ops:[{op:"damage",pct:0.24,target:"target",times:2},{op:"apply",power:"poison",n:300,target:"target"}]}},
  65079854:{name:"Thorn of Malice",type:"spell",cost:1,rarity:"common",pool:["73580471"],ops:[{op:"apply",power:"poison",n:400,target:"target"},{op:"apply",power:"vuln",n:1,target:"target"}],up:{ops:[{op:"apply",power:"poison",n:600,target:"target"},{op:"apply",power:"vuln",n:1,target:"target"}]}},
  30069398:{name:"Wall of Ivy",type:"trap",cost:1,rarity:"common",pool:["73580471"],trap:{on:"attacked"},ops:[{op:"block",pct:0.25},{op:"apply",power:"poison",n:300,target:"attacker"}],up:{ops:[{op:"block",pct:0.35},{op:"apply",power:"poison",n:450,target:"attacker"}]}},
  53257892:{name:"Gigaplant",type:"spell",cost:1,rarity:"common",pool:["73580471"],ops:[{op:"heal",n:500,target:"self"},{op:"block",pct:0.2}],up:{ops:[{op:"heal",n:700,target:"self"},{op:"block",pct:0.3}]}},
  48686504:{name:"Lonefire Blossom",type:"spell",cost:1,rarity:"common",pool:["73580471"],keywords:{exhaust:true},ops:[{op:"randomCard",n:1,costZero:true}],up:{cost:0}},
  23087070:{name:"Rose Witch",type:"spell",cost:1,rarity:"common",pool:["73580471"],ops:[{op:"draw",n:2}],up:{ops:[{op:"draw",n:2},{op:"apply",power:"poison",n:200,target:"target"}]}},
  2986553:{name:"Twilight Rose Knight",type:"spell",cost:1,rarity:"common",pool:["73580471"],ops:[{op:"damage",pct:0.3,target:"target"},{op:"apply",power:"poison",n:250,target:"target"}],up:{ops:[{op:"damage",pct:0.4,target:"target"},{op:"apply",power:"poison",n:350,target:"target"}]}},
  69584564:{name:"Fragrance Storm",type:"spell",cost:1,rarity:"uncommon",pool:["73580471"],ops:[{op:"apply",power:"poison",n:250,target:"foes"},{op:"draw",n:1}],up:{ops:[{op:"apply",power:"poison",n:350,target:"foes"},{op:"draw",n:1}]}},
  12469386:{unlock:3,name:"Revival Rose",type:"spell",cost:1,rarity:"uncommon",pool:["73580471"],ops:[{op:"fetch",from:"discard",n:1,choose:true},{op:"heal",n:300,target:"self"}],up:{cost:0}},
  45500495:{unlock:3,name:"Queen of Thorns",type:"spell",cost:2,rarity:"uncommon",pool:["73580471"],ops:[{op:"damage",pct:0.4,target:"target"},{op:"if",cond:{is:"has",who:"target",power:"poison"},ops:[{op:"damage",pct:0.25,target:"target"}]}],up:{ops:[{op:"damage",pct:0.5,target:"target"},{op:"if",cond:{is:"has",who:"target",power:"poison"},ops:[{op:"damage",pct:0.35,target:"target"}]}]}},
  14730606:{unlock:2,name:"Ivy Shackles",type:"spell",cost:1,rarity:"uncommon",pool:["73580471"],ops:[{op:"apply",power:"weak",n:2,target:"target"},{op:"apply",power:"poison",n:300,target:"target"}],up:{ops:[{op:"apply",power:"weak",n:3,target:"target"},{op:"apply",power:"poison",n:400,target:"target"}]}},
  99092624:{unlock:1,name:"Blooming of the Darkest Rose",type:"spell",cost:1,rarity:"rare",pool:["73580471"],keywords:{exhaust:true},ops:[{op:"multiplyPower",power:"poison",x:2,target:"target"}],up:{cost:0}},
  33698022:{unlock:1,name:"Black Rose Moonlight Dragon",type:"spell",cost:2,rarity:"rare",pool:["73580471"],ops:[{op:"removePower",power:"buffs",target:"foes"},{op:"damage",pct:0.3,target:"foes"},{op:"apply",power:"poison",n:300,target:"foes"}],up:{ops:[{op:"removePower",power:"buffs",target:"foes"},{op:"damage",pct:0.4,target:"foes"},{op:"apply",power:"poison",n:400,target:"foes"}]}},
  71645242:{unlock:2,name:"Black Garden",type:"power",cost:2,rarity:"rare",pool:["73580471"],ops:[{op:"apply",power:"garden",n:150,target:"self"}],up:{ops:[{op:"apply",power:"garden",n:220,target:"self"}]}},
  65367484:{name:"Photon Thrasher",type:"spell",cost:1,rarity:"starter",pool:["93717133"],ops:[{op:"damage",pct:0.25,target:"target"}],up:{ops:[{op:"damage",pct:0.35,target:"target"}]}},
  43147039:{name:"Photon Vanisher",type:"spell",cost:1,rarity:"starter",pool:["93717133"],ops:[{op:"block",pct:0.3}],up:{ops:[{op:"block",pct:0.4}]}},
  46659709:{name:"Galaxy Soldier",type:"spell",cost:1,rarity:"starter",pool:["93717133"],ops:[{op:"block",pct:0.15},{op:"apply",power:"energyUp",n:1,target:"self"}],up:{ops:[{op:"block",pct:0.25},{op:"apply",power:"energyUp",n:1,target:"self"}]}},
  1362589:{name:"Photon Crusher",type:"spell",cost:1,rarity:"common",pool:["93717133"],ops:[{op:"removePower",power:"buffs",target:"target"},{op:"damage",pct:0.25,target:"target"}],up:{ops:[{op:"removePower",power:"buffs",target:"target"},{op:"damage",pct:0.35,target:"target"}]}},
  35950025:{name:"Galaxy Knight",type:"spell",cost:2,rarity:"common",pool:["93717133"],ops:[{op:"block",pct:0.55}],up:{ops:[{op:"block",pct:0.75}]}},
  98555327:{name:"Galaxy Wizard",type:"spell",cost:1,rarity:"common",pool:["93717133"],ops:[{op:"scry",n:3},{op:"draw",n:1}],up:{ops:[{op:"scry",n:4},{op:"draw",n:2}]}},
  89132148:{name:"Photon Orbital",type:"spell",cost:1,rarity:"common",pool:["93717133"],ops:[{op:"block",pct:0.2},{op:"apply",power:"energyUp",n:1,target:"self"}],up:{ops:[{op:"block",pct:0.3},{op:"apply",power:"energyUp",n:1,target:"self"}]}},
  60222582:{name:"Galaxy Expedition",type:"spell",cost:1,rarity:"common",pool:["93717133"],ops:[{op:"draw",n:2}],up:{ops:[{op:"draw",n:3}]}},
  5133471:{name:"Galaxy Cyclone",type:"spell",cost:0,rarity:"common",pool:["93717133"],ops:[{op:"removePower",power:"buffs",target:"target"},{op:"draw",n:1}],up:{ops:[{op:"removePower",power:"buffs",target:"target"},{op:"draw",n:2}]}},
  38973775:{name:"Photon Lizard",type:"spell",cost:0,rarity:"common",pool:["93717133"],keywords:{exhaust:true},ops:[{op:"apply",power:"energyUp",n:1,target:"self"}],up:{ops:[{op:"apply",power:"energyUp",n:1,target:"self"},{op:"draw",n:1}]}},
  35848254:{name:"Photon Lead",type:"spell",cost:1,rarity:"uncommon",pool:["93717133"],keywords:{exhaust:true},ops:[{op:"randomCard",n:1,costZero:true}],up:{cost:0}},
  17418744:{name:"Photon Sanctuary",type:"spell",cost:1,rarity:"uncommon",pool:["93717133"],keywords:{exhaust:true},ops:[{op:"apply",power:"energyUp",n:2,target:"self"},{op:"block",pct:0.2}],up:{ops:[{op:"apply",power:"energyUp",n:2,target:"self"},{op:"block",pct:0.35}]}},
  31801517:{unlock:3,name:"Number 62: Galaxy-Eyes Prime Photon Dragon",type:"spell",cost:"X",rarity:"uncommon",pool:["93717133"],ops:[{op:"atk",n:{per:"X",n:300},target:"self",temp:true},{op:"damage",pct:0.4,target:"target"}],up:{ops:[{op:"atk",n:{per:"X",n:400},target:"self",temp:true},{op:"damage",pct:0.45,target:"target"}]}},
  39272762:{unlock:3,name:"Neo Galaxy-Eyes Photon Dragon",type:"spell",cost:"X",rarity:"uncommon",pool:["93717133"],ops:[{op:"removePower",power:"buffs",target:"foes"},{op:"damage",pct:0.22,target:"foes",times:"X"}],up:{ops:[{op:"removePower",power:"buffs",target:"foes"},{op:"damage",pct:0.22,target:"foes",times:"X+1"}]}},
  88177324:{unlock:1,name:"Number 107: Galaxy-Eyes Tachyon Dragon",type:"spell",cost:"X",rarity:"rare",pool:["93717133"],ops:[{op:"removePower",power:"buffs",target:"target"},{op:"damage",pct:0.32,target:"target",times:"X"}],up:{ops:[{op:"removePower",power:"buffs",target:"target"},{op:"damage",pct:0.32,target:"target",times:"X+1"}]}},
  18963306:{unlock:1,name:"Galaxy-Eyes Cipher Dragon",type:"spell",cost:2,rarity:"rare",pool:["93717133"],ops:[{op:"apply",power:"bound",n:1,target:"target"},{op:"damage",pct:0.4,target:"target"}],up:{ops:[{op:"apply",power:"bound",n:1,target:"target"},{op:"damage",pct:0.55,target:"target"}]}},
  8038143:{unlock:2,name:"Tachyon Transmigration",type:"spell",cost:2,rarity:"rare",pool:["93717133"],keywords:{exhaust:true},ops:[{op:"negateTurn"}],up:{cost:1}},
  39030163:{unlock:2,name:"Galaxy-Eyes Full Armor Photon Dragon",type:"power",cost:3,rarity:"rare",pool:["93717133"],ops:[{op:"apply",power:"photon",n:1,target:"self"}],up:{cost:2}},
  36426778:{name:"The Phantom Knights of Silent Boots",type:"spell",cost:1,rarity:"starter",pool:["16195942"],ops:[{op:"damage",pct:0.25,target:"target"}],up:{ops:[{op:"damage",pct:0.35,target:"target"}]}},
  99315585:{name:"The Phantom Knights of Cloven Helm",type:"spell",cost:1,rarity:"starter",pool:["16195942"],ops:[{op:"block",pct:0.3}],up:{ops:[{op:"block",pct:0.4}]}},
  25542642:{name:"Phantom Knights' Fog Blade",type:"trap",cost:1,rarity:"starter",pool:["16195942"],trap:{on:"attacked"},ops:[{op:"apply",power:"bound",n:1,target:"attacker"},{op:"block",pct:0.15}],up:{ops:[{op:"apply",power:"bound",n:1,target:"attacker"},{op:"block",pct:0.25}]}},
  63821877:{name:"The Phantom Knights of Ragged Gloves",type:"spell",cost:1,rarity:"common",pool:["16195942"],ops:[{op:"damage",pct:0.2,target:"target",flat:{per:"traps",n:150}}],up:{ops:[{op:"damage",pct:0.28,target:"target",flat:{per:"traps",n:180}}]}},
  90432163:{name:"The Phantom Knights of Ancient Cloak",type:"spell",cost:0,rarity:"common",pool:["16195942"],ops:[{op:"draw",n:1},{op:"block",pct:0.1}],up:{ops:[{op:"draw",n:1},{op:"block",pct:0.18}]}},
  36704180:{name:"The Phantom Knights of Fragile Armor",type:"spell",cost:1,rarity:"common",pool:["16195942"],ops:[{op:"block",pct:0.2,flat:{per:"traps",n:120}}],up:{ops:[{op:"block",pct:0.3,flat:{per:"traps",n:150}}]}},
  98827725:{name:"The Phantom Knights of Shade Brigandine",type:"trap",cost:1,rarity:"common",pool:["16195942"],trap:{on:"attacked"},ops:[{op:"block",pct:0.5}],up:{ops:[{op:"block",pct:0.7}]}},
  98431356:{name:"Phantom Knights' Wing",type:"trap",cost:0,rarity:"common",pool:["16195942"],trap:{on:"attacked"},ops:[{op:"block",pct:0.25},{op:"draw",n:1}],up:{ops:[{op:"block",pct:0.35},{op:"draw",n:1}]}},
  61936647:{name:"Phantom Knights' Sword",type:"trap",cost:1,rarity:"common",pool:["16195942"],trap:{on:"attacked"},ops:[{op:"damage",pct:0.35,target:"attacker",noAttack:true},{op:"block",pct:0.15}],up:{ops:[{op:"damage",pct:0.45,target:"attacker",noAttack:true},{op:"block",pct:0.2}]}},
  62709239:{unlock:3,name:"The Phantom Knights of Break Sword",type:"spell",cost:2,rarity:"uncommon",pool:["16195942"],ops:[{op:"damage",pct:0.3,target:"target",times:2,flat:{per:"traps",n:60}}],up:{ops:[{op:"damage",pct:0.38,target:"target",times:2,flat:{per:"traps",n:80}}]}},
  26692769:{unlock:3,name:"The Phantom Knights of Rusty Bardiche",type:"spell",cost:1,rarity:"uncommon",pool:["16195942"],ops:[{op:"damage",pct:0.25,target:"target",flat:{per:"traps",n:100}},{op:"randomCard",n:1,filter:{type:"trap"}}],up:{ops:[{op:"damage",pct:0.32,target:"target",flat:{per:"traps",n:120}},{op:"randomCard",n:1,filter:{type:"trap"}}]}},
  1621413:{unlock:2,name:"Dark Requiem Xyz Dragon",type:"spell",cost:2,rarity:"uncommon",pool:["16195942"],ops:[{op:"removePower",power:"buffs",target:"target"},{op:"atk",n:-300,target:"target"},{op:"damage",pct:0.4,target:"target"}],up:{ops:[{op:"removePower",power:"buffs",target:"target"},{op:"atk",n:-400,target:"target"},{op:"damage",pct:0.5,target:"target"}]}},
  95685352:{unlock:1,name:"Dark Anthelion Dragon",type:"spell",cost:2,rarity:"rare",pool:["16195942"],ops:[{op:"atk",n:-500,target:"target"},{op:"damage",pct:0.4,target:"target",flat:{per:"traps",n:150}}],up:{ops:[{op:"atk",n:-600,target:"target"},{op:"damage",pct:0.5,target:"target",flat:{per:"traps",n:180}}]}},
  "dr-treason":{unlock:1,name:"Dark Rebellion Xyz Dragon",type:"spell",cost:2,rarity:"rare",pool:["16195942"],art:16195942,ops:[{op:"atk",n:-400,target:"target"},{op:"damage",pct:0.6,target:"target"}],up:{ops:[{op:"atk",n:-500,target:"target"},{op:"damage",pct:0.75,target:"target"}]}},
  3298689:{unlock:2,name:"The Phantom Knights' Rank-Up-Magic Launch",type:"power",cost:2,rarity:"rare",pool:["16195942"],ops:[{op:"apply",power:"phantom",n:250,target:"self"}],up:{ops:[{op:"apply",power:"phantom",n:350,target:"self"}]}},
  // Part 4 (user, 2026-12-08): eight more heroes, each with a mechanic the others lack.
  "ad-lv10":{name:"Armed Dragon LV10",type:"spell",cost:2,rarity:"special",art:59464593,tags:["LV"],ops:[{op:"removePower",power:"buffs",target:"foes"},{op:"damage",pct:0.7,target:"foes"}]},
  73879377:{name:"Armed Dragon LV7",type:"spell",cost:2,rarity:"special",tags:["LV"],keywords:{exhaust:true},ops:[{op:"damage",pct:0.45,target:"foes"},{op:"addCard",card:"ad-lv10",n:1,to:"discard"}]},
  46384672:{name:"Armed Dragon LV5",type:"spell",cost:1,rarity:"special",tags:["LV"],keywords:{exhaust:true},ops:[{op:"damage",pct:0.5,target:"target"},{op:"addCard",card:"73879377",n:1,to:"discard"}]},
  48229808:{name:"Horus the Black Flame Dragon LV8",type:"spell",cost:2,rarity:"special",tags:["LV"],ops:[{op:"damage",pct:0.6,target:"target"},{op:"apply",power:"weak",n:2,target:"target"}]},
  11224103:{name:"Horus the Black Flame Dragon LV6",type:"spell",cost:1,rarity:"special",tags:["LV"],keywords:{exhaust:true},ops:[{op:"removePower",power:"buffs",target:"target"},{op:"damage",pct:0.4,target:"target"},{op:"addCard",card:"48229808",n:1,to:"discard"}]},
  72443568:{name:"Silent Magician LV8",type:"spell",cost:2,rarity:"special",tags:["LV"],ops:[{op:"damage",pct:0.7,target:"target"},{op:"draw",n:1}]},
  60482781:{name:"Mystic Swordsman LV6",type:"spell",cost:1,rarity:"special",tags:["LV"],ops:[{op:"damage",pct:0.45,target:"target"},{op:"apply",power:"vuln",n:1,target:"target"}]},
  47507260:{name:"Mystic Swordsman LV2",type:"spell",cost:1,rarity:"starter",pool:["59464593"],ops:[{op:"damage",pct:0.25,target:"target"}],up:{ops:[{op:"damage",pct:0.35,target:"target"}]}},
  1995985:{name:"Silent Swordsman LV3",type:"spell",cost:1,rarity:"starter",pool:["59464593"],ops:[{op:"block",pct:0.3}],up:{ops:[{op:"block",pct:0.4}]}},
  980973:{name:"Armed Dragon LV3",type:"spell",cost:1,rarity:"starter",pool:["59464593"],tags:["LV"],keywords:{exhaust:true},ops:[{op:"damage",pct:0.2,target:"target"},{op:"addCard",card:"46384672",n:1,to:"discard"}],up:{ops:[{op:"damage",pct:0.3,target:"target"},{op:"addCard",card:"46384672",n:1,to:"discard"}]}},
  74591968:{name:"Mystic Swordsman LV4",type:"spell",cost:1,rarity:"common",pool:["59464593"],tags:["LV"],keywords:{exhaust:true},ops:[{op:"damage",pct:0.3,target:"target"},{op:"addCard",card:"60482781",n:1,to:"discard"}],up:{ops:[{op:"damage",pct:0.4,target:"target"},{op:"addCard",card:"60482781",n:1,to:"discard"}]}},
  75830094:{name:"Horus the Black Flame Dragon LV4",type:"spell",cost:1,rarity:"common",pool:["59464593"],tags:["LV"],keywords:{exhaust:true},ops:[{op:"damage",pct:0.25,target:"target"},{op:"addCard",card:"11224103",n:1,to:"discard"}],up:{ops:[{op:"damage",pct:0.35,target:"target"},{op:"addCard",card:"11224103",n:1,to:"discard"}]}},
  73665146:{name:"Silent Magician LV4",type:"spell",cost:1,rarity:"common",pool:["59464593"],tags:["LV"],keywords:{exhaust:true},ops:[{op:"draw",n:1},{op:"addCard",card:"72443568",n:1,to:"discard"}],up:{ops:[{op:"draw",n:2},{op:"addCard",card:"72443568",n:1,to:"discard"}]}},
  85313220:{name:"Dark Lucius LV4",type:"spell",cost:1,rarity:"common",pool:["59464593"],ops:[{op:"removePower",power:"buffs",target:"target"},{op:"damage",pct:0.3,target:"target"}],up:{ops:[{op:"removePower",power:"buffs",target:"target"},{op:"damage",pct:0.4,target:"target"}]}},
  49441499:{name:"Ultimate Insect LV1",type:"spell",cost:0,rarity:"common",pool:["59464593"],ops:[{op:"apply",power:"weak",n:1,target:"foes"}],up:{ops:[{op:"apply",power:"weak",n:1,target:"foes"},{op:"draw",n:1}]}},
  25290459:{unlock:3,name:"Level Up!",type:"spell",cost:0,rarity:"uncommon",pool:["59464593"],ops:[{op:"fetch",from:"discard",n:1,filter:{tag:"LV"},choose:true}],up:{ops:[{op:"fetch",from:"discard",n:1,filter:{tag:"LV"},choose:true},{op:"draw",n:1}]}},
  74388798:{unlock:2,name:"Silent Swordsman LV5",type:"spell",cost:2,rarity:"uncommon",pool:["59464593"],ops:[{op:"damage",pct:0.5,target:"target"},{op:"block",pct:0.25}],up:{ops:[{op:"damage",pct:0.65,target:"target"},{op:"block",pct:0.3}]}},
  "ad-lv5":{unlock:2,name:"Armed Dragon LV5",type:"spell",cost:1,rarity:"uncommon",pool:["59464593"],art:46384672,keywords:{exhaust:true},ops:[{op:"damage",pct:0.3,target:"target"},{op:"randomCard",n:1,filter:{tag:"LV"},costZero:true}],up:{ops:[{op:"damage",pct:0.4,target:"target"},{op:"randomCard",n:1,filter:{tag:"LV"},costZero:true}]}},
  "ad-lv7":{unlock:1,name:"Armed Dragon LV7",type:"spell",cost:2,rarity:"rare",pool:["59464593"],art:73879377,ops:[{op:"removePower",power:"buffs",target:"foes"},{op:"damage",pct:0.45,target:"foes"}],up:{ops:[{op:"removePower",power:"buffs",target:"foes"},{op:"damage",pct:0.6,target:"foes"}]}},
  61850482:{unlock:1,name:"Level Modulation",type:"power",cost:2,rarity:"rare",pool:["59464593"],ops:[{op:"apply",power:"armed",n:100,target:"self"}],up:{ops:[{op:"apply",power:"armed",n:150,target:"self"}]}},
  59019082:{name:"Garoth, Lightsworn Warrior",type:"spell",cost:1,rarity:"starter",pool:["57774843"],ops:[{op:"damage",pct:0.25,target:"target"}],up:{ops:[{op:"damage",pct:0.35,target:"target"}]}},
  44178886:{name:"Ehren, Lightsworn Monk",type:"spell",cost:1,rarity:"starter",pool:["57774843"],ops:[{op:"block",pct:0.3}],up:{ops:[{op:"block",pct:0.4}]}},
  95503687:{name:"Lumina, Lightsworn Summoner",type:"spell",cost:1,rarity:"starter",pool:["57774843"],ops:[{op:"mill",n:3},{op:"fetch",from:"discard",n:1,choose:true}],up:{ops:[{op:"mill",n:3},{op:"fetch",from:"discard",n:1,choose:true},{op:"draw",n:1}]}},
  21502796:{name:"Ryko, Lightsworn Hunter",type:"spell",cost:1,rarity:"common",pool:["57774843"],ops:[{op:"damage",pct:0.35,target:"target"},{op:"mill",n:2}],up:{ops:[{op:"damage",pct:0.45,target:"target"},{op:"mill",n:2}]}},
  22624373:{name:"Lyla, Lightsworn Sorceress",type:"spell",cost:1,rarity:"common",pool:["57774843"],ops:[{op:"removePower",power:"buffs",target:"target"},{op:"damage",pct:0.2,target:"target"},{op:"mill",n:3}],up:{ops:[{op:"removePower",power:"buffs",target:"target"},{op:"damage",pct:0.3,target:"target"},{op:"mill",n:3}]}},
  58996430:{name:"Wulf, Lightsworn Beast",type:"spell",cost:1,rarity:"common",pool:["57774843"],ops:[{op:"damage",pct:0.2,target:"target",flat:{per:"discard",n:40}}],up:{ops:[{op:"damage",pct:0.25,target:"target",flat:{per:"discard",n:50}}]}},
  96235275:{name:"Jain, Lightsworn Paladin",type:"spell",cost:2,rarity:"common",pool:["57774843"],ops:[{op:"damage",pct:0.5,target:"target"},{op:"mill",n:2}],up:{ops:[{op:"damage",pct:0.65,target:"target"},{op:"mill",n:2}]}},
  40164421:{name:"Minerva, Lightsworn Maiden",type:"spell",cost:0,rarity:"common",pool:["57774843"],ops:[{op:"mill",n:2},{op:"draw",n:1}],up:{ops:[{op:"mill",n:3},{op:"draw",n:1}]}},
  77558536:{name:"Raiden, Hand of the Lightsworn",type:"spell",cost:1,rarity:"common",pool:["57774843"],ops:[{op:"block",pct:0.3},{op:"mill",n:2}],up:{ops:[{op:"block",pct:0.4},{op:"mill",n:2}]}},
  691925:{name:"Solar Recharge",type:"spell",cost:1,rarity:"common",pool:["57774843"],ops:[{op:"discard",n:1,choose:true},{op:"draw",n:2},{op:"mill",n:2}],up:{ops:[{op:"discard",n:1,choose:true},{op:"draw",n:3},{op:"mill",n:2}]}},
  94886282:{name:"Charge of the Light Brigade",type:"spell",cost:1,rarity:"common",pool:["57774843"],ops:[{op:"mill",n:3},{op:"fetch",from:"discard",n:1,choose:true}],up:{cost:0}},
  30502181:{name:"Lightsworn Sabre",type:"spell",cost:1,rarity:"uncommon",pool:["57774843"],ops:[{op:"atk",n:{per:"discard",n:15},target:"self",temp:true},{op:"draw",n:1}],up:{ops:[{op:"atk",n:{per:"discard",n:20},target:"self",temp:true},{op:"draw",n:1}]}},
  21785144:{unlock:3,name:"Gragonith, Lightsworn Dragon",type:"spell",cost:2,rarity:"uncommon",pool:["57774843"],ops:[{op:"damage",pct:0.35,target:"target"},{op:"block",pct:0.25},{op:"mill",n:2}],up:{ops:[{op:"damage",pct:0.45,target:"target"},{op:"block",pct:0.35},{op:"mill",n:2}]}},
  94381039:{unlock:3,name:"Celestia, Lightsworn Angel",type:"spell",cost:2,rarity:"uncommon",pool:["57774843"],ops:[{op:"damage",pct:0.3,target:"foes"},{op:"mill",n:3}],up:{ops:[{op:"damage",pct:0.4,target:"foes"},{op:"mill",n:3}]}},
  4906301:{unlock:2,name:"Necro Gardna",type:"trap",cost:1,rarity:"uncommon",pool:["57774843"],trap:{on:"attacked",negate:true},keywords:{exhaust:true},ops:[{op:"block",pct:0.2}],up:{ops:[{op:"block",pct:0.35}]}},
  4779823:{unlock:1,name:"Michael, the Arch-Lightsworn",type:"spell",cost:2,rarity:"rare",pool:["57774843"],ops:[{op:"damage",pct:0.3,target:"foes",flat:{per:"discard",n:20}}],up:{ops:[{op:"damage",pct:0.4,target:"foes",flat:{per:"discard",n:25}}]}},
  "ls-judgment":{unlock:1,name:"Judgment Dragon",type:"spell",cost:3,rarity:"rare",pool:["57774843"],art:57774843,ops:[{op:"removePower",power:"buffs",target:"foes"},{op:"damage",pct:0.45,target:"foes",flat:{per:"discard",n:30}}],up:{ops:[{op:"removePower",power:"buffs",target:"foes"},{op:"damage",pct:0.55,target:"foes",flat:{per:"discard",n:40}}]}},
  73206827:{unlock:2,name:"Light Barrier",type:"power",cost:1,rarity:"rare",pool:["57774843"],ops:[{op:"apply",power:"lightsworn",n:250,target:"self"}],up:{ops:[{op:"apply",power:"lightsworn",n:350,target:"self"}]}},
  95956346:{name:"Shining Angel",type:"spell",cost:1,rarity:"starter",pool:["25862681"],ops:[{op:"damage",pct:0.25,target:"target"}],up:{ops:[{op:"damage",pct:0.35,target:"target"}]}},
  15025844:{name:"Mystical Elf",type:"spell",cost:1,rarity:"starter",pool:["25862681"],ops:[{op:"block",pct:0.3}],up:{ops:[{op:"block",pct:0.4}]}},
  90925163:{name:"Dancing Fairy",type:"spell",cost:1,rarity:"starter",pool:["25862681"],ops:[{op:"heal",n:200,target:"self"},{op:"block",pct:0.2}],up:{ops:[{op:"heal",n:300,target:"self"},{op:"block",pct:0.3}]}},
  48742406:{name:"Fairy Archer",type:"spell",cost:1,rarity:"common",pool:["25862681"],ops:[{op:"damage",pct:0.3,target:"target"},{op:"heal",n:150,target:"self"}],up:{ops:[{op:"damage",pct:0.4,target:"target"},{op:"heal",n:200,target:"self"}]}},
  21297224:{name:"Hysteric Fairy",type:"spell",cost:1,rarity:"common",pool:["25862681"],ops:[{op:"discard",n:1,choose:true},{op:"heal",n:500,target:"self"}],up:{ops:[{op:"discard",n:1,choose:true},{op:"heal",n:700,target:"self"}]}},
  77527210:{name:"Soul of Purity and Light",type:"spell",cost:1,rarity:"common",pool:["25862681"],ops:[{op:"block",pct:0.3},{op:"heal",n:150,target:"self"}],up:{ops:[{op:"block",pct:0.4},{op:"heal",n:200,target:"self"}]}},
  62867251:{name:"Light of Intervention",type:"spell",cost:1,rarity:"common",pool:["25862681"],ops:[{op:"block",pct:0.2},{op:"draw",n:1}],up:{ops:[{op:"block",pct:0.3},{op:"draw",n:1}]}},
  17653779:{name:"Fairy's Hand Mirror",type:"trap",cost:1,rarity:"common",pool:["25862681"],trap:{on:"attacked"},ops:[{op:"block",pct:0.2},{op:"apply",power:"weak",n:2,target:"attacker"}],up:{ops:[{op:"block",pct:0.3},{op:"apply",power:"weak",n:3,target:"attacker"}]}},
  34002992:{unlock:3,name:"Rainbow Life",type:"trap",cost:1,rarity:"uncommon",pool:["25862681"],trap:{on:"attacked",negate:true},keywords:{exhaust:true},ops:[{op:"heal",n:300,target:"self"}],up:{ops:[{op:"heal",n:450,target:"self"}]}},
  45425051:{unlock:3,name:"Fairy King Truesdale",type:"spell",cost:2,rarity:"uncommon",pool:["25862681"],ops:[{op:"block",pct:0.5},{op:"heal",n:200,target:"self"}],up:{ops:[{op:"block",pct:0.65},{op:"heal",n:300,target:"self"}]}},
  80036543:{unlock:2,name:"Hope for Escape",type:"spell",cost:1,rarity:"uncommon",pool:["25862681"],ops:[{op:"damage",pct:0.2,target:"target",flat:{per:"lpLostPct",n:15}},{op:"heal",n:300,target:"self"}],up:{ops:[{op:"damage",pct:0.3,target:"target",flat:{per:"lpLostPct",n:20}},{op:"heal",n:300,target:"self"}]}},
  32296881:{unlock:2,name:"Bountiful Artemis",type:"power",cost:1,rarity:"uncommon",pool:["25862681"],ops:[{op:"apply",power:"artemis",n:200,target:"self"}],up:{ops:[{op:"apply",power:"artemis",n:300,target:"self"}]}},
  "af-dragon":{unlock:1,name:"Ancient Fairy Dragon",type:"spell",cost:2,rarity:"rare",pool:["25862681"],art:25862681,ops:[{op:"heal",n:600,target:"self"},{op:"damage",pct:0.4,target:"foes"}],up:{ops:[{op:"heal",n:800,target:"self"},{op:"damage",pct:0.5,target:"foes"}]}},
  "af-fairy":{unlock:1,name:"Cure Mermaid",type:"power",cost:1,rarity:"rare",pool:["25862681"],art:85802526,ops:[{op:"apply",power:"fairy",n:150,target:"self"}],up:{ops:[{op:"apply",power:"fairy",n:220,target:"self"}]}},
  81866673:{name:"Destiny HERO - Dasher",type:"spell",cost:1,rarity:"starter",pool:["17132130"],ops:[{op:"damage",pct:0.25,target:"target"}],up:{ops:[{op:"damage",pct:0.35,target:"target"}]}},
  54749427:{name:"Destiny HERO - Defender",type:"spell",cost:1,rarity:"starter",pool:["17132130"],ops:[{op:"block",pct:0.3}],up:{ops:[{op:"block",pct:0.4}]}},
  9411399:{name:"Destiny HERO - Malicious",type:"spell",cost:1,rarity:"starter",pool:["17132130"],ops:[{op:"apply",power:"dhStrike",n:700,target:"self"}],up:{ops:[{op:"apply",power:"dhStrike",n:1000,target:"self"}]}},
  41613948:{name:"Destiny HERO - Doom Lord",type:"spell",cost:1,rarity:"common",pool:["17132130"],ops:[{op:"damage",pct:0.2,target:"target"},{op:"apply",power:"dhStrike",n:500,target:"self"}],up:{ops:[{op:"damage",pct:0.25,target:"target"},{op:"apply",power:"dhStrike",n:700,target:"self"}]}},
  77608643:{name:"Destiny HERO - Captain Tenacious",type:"spell",cost:1,rarity:"common",pool:["17132130"],ops:[{op:"block",pct:0.3},{op:"apply",power:"dhStrike",n:300,target:"self"}],up:{ops:[{op:"block",pct:0.4},{op:"apply",power:"dhStrike",n:450,target:"self"}]}},
  30757127:{name:"Destiny HERO - Dangerous",type:"spell",cost:1,rarity:"common",pool:["17132130"],ops:[{op:"apply",power:"dhStrike",n:900,target:"self"}],up:{ops:[{op:"apply",power:"dhStrike",n:1250,target:"self"}]}},
  13093792:{name:"Destiny HERO - Diamond Dude",type:"spell",cost:0,rarity:"common",pool:["17132130"],ops:[{op:"scry",n:2},{op:"apply",power:"drawUp",n:1,target:"self"}],up:{ops:[{op:"scry",n:3},{op:"apply",power:"drawUp",n:1,target:"self"}]}},
  45809008:{name:"Destiny Draw",type:"spell",cost:0,rarity:"common",pool:["17132130"],ops:[{op:"discard",n:1,choose:true},{op:"draw",n:2}],up:{ops:[{op:"discard",n:1,choose:true},{op:"draw",n:3}]}},
  99075257:{name:"D - Time",type:"trap",cost:1,rarity:"common",pool:["17132130"],trap:{on:"attacked"},ops:[{op:"block",pct:0.2},{op:"apply",power:"dhStrike",n:500,target:"self"}],up:{ops:[{op:"block",pct:0.3},{op:"apply",power:"dhStrike",n:700,target:"self"}]}},
  62868900:{name:"D - Shield",type:"trap",cost:1,rarity:"common",pool:["17132130"],trap:{on:"attacked"},ops:[{op:"block",pct:0.55}],up:{ops:[{op:"block",pct:0.75}]}},
  56570271:{name:"Destiny HERO - Disk Commander",type:"spell",cost:1,rarity:"uncommon",pool:["17132130"],ops:[{op:"apply",power:"drawUp",n:2,target:"self"}],up:{ops:[{op:"apply",power:"drawUp",n:2,target:"self"},{op:"apply",power:"energyUp",n:1,target:"self"}]}},
  35464895:{unlock:3,name:"Destiny Signal",type:"trap",cost:1,rarity:"uncommon",pool:["17132130"],trap:{on:"attacked"},ops:[{op:"block",pct:0.25},{op:"apply",power:"drawUp",n:1,target:"self"}],up:{ops:[{op:"block",pct:0.35},{op:"apply",power:"drawUp",n:1,target:"self"}]}},
  72204747:{unlock:3,name:"Over Destiny",type:"spell",cost:1,rarity:"uncommon",pool:["17132130"],ops:[{op:"fetch",from:"discard",n:1,choose:true},{op:"apply",power:"dhStrike",n:300,target:"self"}],up:{ops:[{op:"fetch",from:"discard",n:1,choose:true},{op:"apply",power:"dhStrike",n:500,target:"self"}]}},
  83965310:{unlock:2,name:"Destiny HERO - Plasma",type:"spell",cost:2,rarity:"uncommon",pool:["17132130"],ops:[{op:"removePower",power:"buffs",target:"target"},{op:"atk",n:-300,target:"target"},{op:"damage",pct:0.4,target:"target"}],up:{ops:[{op:"removePower",power:"buffs",target:"target"},{op:"atk",n:-400,target:"target"},{op:"damage",pct:0.5,target:"target"}]}},
  40591390:{unlock:1,name:"Destiny HERO - Dreadmaster",type:"spell",cost:3,rarity:"rare",pool:["17132130"],ops:[{op:"damage",pct:0.5,target:"target"},{op:"apply",power:"dhStrike",n:1200,target:"self"}],up:{ops:[{op:"damage",pct:0.6,target:"target"},{op:"apply",power:"dhStrike",n:1600,target:"self"}]}},
  "dh-dogma":{unlock:1,name:"Destiny HERO - Dogma",type:"spell",cost:2,rarity:"rare",pool:["17132130"],art:17132130,ops:[{op:"damage",pct:0.3,target:"target"},{op:"apply",power:"dhStrike",n:1300,target:"self"}],up:{ops:[{op:"damage",pct:0.35,target:"target"},{op:"apply",power:"dhStrike",n:1800,target:"self"}]}},
  75041269:{unlock:2,name:"Clock Tower Prison",type:"power",cost:2,rarity:"rare",pool:["17132130"],ops:[{op:"apply",power:"clock",n:300,target:"self"}],up:{cost:1}},
  78868776:{name:"Gladiator Beast Laquari",type:"spell",cost:1,rarity:"starter",pool:["27346636"],ops:[{op:"damage",pct:0.25,target:"target"}],up:{ops:[{op:"damage",pct:0.35,target:"target"}]}},
  4253484:{name:"Gladiator Beast Hoplomus",type:"spell",cost:1,rarity:"starter",pool:["27346636"],ops:[{op:"block",pct:0.3}],up:{ops:[{op:"block",pct:0.4}]}},
  41470137:{name:"Gladiator Beast Bestiari",type:"spell",cost:1,rarity:"starter",pool:["27346636"],tags:["Gladiator"],keywords:{tagOut:true},ops:[{op:"damage",pct:0.15,target:"target",flat:{per:"plays",n:150}}],up:{ops:[{op:"damage",pct:0.2,target:"target",flat:{per:"plays",n:200}}]}},
  25924653:{name:"Gladiator Beast Darius",type:"spell",cost:1,rarity:"common",pool:["27346636"],tags:["Gladiator"],keywords:{tagOut:true},ops:[{op:"block",pct:0.15,flat:{per:"plays",n:150}}],up:{ops:[{op:"block",pct:0.2,flat:{per:"plays",n:200}}]}},
  57731460:{name:"Gladiator Beast Equeste",type:"spell",cost:1,rarity:"common",pool:["27346636"],tags:["Gladiator"],keywords:{tagOut:true},ops:[{op:"damage",pct:0.15,target:"target"},{op:"draw",n:1}],up:{ops:[{op:"damage",pct:0.2,target:"target"},{op:"draw",n:1}]}},
  5975022:{name:"Gladiator Beast Murmillo",type:"spell",cost:1,rarity:"common",pool:["27346636"],tags:["Gladiator"],keywords:{tagOut:true},ops:[{op:"removePower",power:"buffs",target:"target"},{op:"damage",pct:0.1,target:"target",flat:{per:"plays",n:150}}],up:{ops:[{op:"removePower",power:"buffs",target:"target"},{op:"damage",pct:0.15,target:"target",flat:{per:"plays",n:200}}]}},
  77642288:{name:"Gladiator Beast Secutor",type:"spell",cost:1,rarity:"common",pool:["27346636"],ops:[{op:"damage",pct:0.3,target:"target"},{op:"apply",power:"vuln",n:1,target:"target"}],up:{ops:[{op:"damage",pct:0.4,target:"target"},{op:"apply",power:"vuln",n:2,target:"target"}]}},
  612115:{name:"Gladiator Beast Retiari",type:"spell",cost:1,rarity:"common",pool:["27346636"],ops:[{op:"damage",pct:0.3,target:"target"},{op:"apply",power:"weak",n:1,target:"target"}],up:{ops:[{op:"damage",pct:0.4,target:"target"},{op:"apply",power:"weak",n:2,target:"target"}]}},
  90582719:{name:"Gladiator Beast Andal",type:"spell",cost:1,rarity:"common",pool:["27346636"],ops:[{op:"block",pct:0.35},{op:"atk",n:150,target:"self",temp:true}],up:{ops:[{op:"block",pct:0.45},{op:"atk",n:200,target:"self",temp:true}]}},
  52496105:{name:"Gladiator Beast's Battle Manica",type:"spell",cost:1,rarity:"common",pool:["27346636"],ops:[{op:"block",pct:0.45}],up:{ops:[{op:"block",pct:0.6}]}},
  35224440:{name:"Gladiator Proving Ground",type:"spell",cost:1,rarity:"common",pool:["27346636"],ops:[{op:"fetch",from:"draw",n:1,choose:true}],up:{cost:0}},
  31247589:{name:"Gladiator Beast Dimacari",type:"spell",cost:1,rarity:"uncommon",pool:["27346636"],tags:["Gladiator"],keywords:{tagOut:true},ops:[{op:"damage",pct:0.15,target:"target",times:2,flat:{per:"plays",n:80}}],up:{ops:[{op:"damage",pct:0.2,target:"target",times:2,flat:{per:"plays",n:100}}]}},
  73285669:{name:"Gladiator Beast Essedarii",type:"spell",cost:2,rarity:"uncommon",pool:["27346636"],tags:["Gladiator"],keywords:{tagOut:true},ops:[{op:"damage",pct:0.25,target:"foes",flat:{per:"plays",n:120}}],up:{ops:[{op:"damage",pct:0.3,target:"foes",flat:{per:"plays",n:150}}]}},
  48156348:{unlock:3,name:"Gladiator Beast Gyzarus",type:"spell",cost:2,rarity:"uncommon",pool:["27346636"],ops:[{op:"removePower",power:"buffs",target:"foes"},{op:"damage",pct:0.3,target:"foes"}],up:{ops:[{op:"removePower",power:"buffs",target:"foes"},{op:"damage",pct:0.4,target:"foes"}]}},
  99013397:{unlock:3,name:"Gladiator Beast's Battle Halberd",type:"spell",cost:1,rarity:"uncommon",pool:["27346636"],keywords:{exhaust:true},ops:[{op:"atk",n:250,target:"self"}],up:{ops:[{op:"atk",n:350,target:"self"}]}},
  96216229:{unlock:2,name:"Gladiator Beast War Chariot",type:"trap",cost:1,rarity:"uncommon",pool:["27346636"],trap:{on:"attacked",negate:true},keywords:{exhaust:true},ops:[{op:"block",pct:0.1}],up:{ops:[{op:"block",pct:0.25}]}},
  7573135:{unlock:1,name:"Gladiator Beast Augustus",type:"spell",cost:2,rarity:"rare",pool:["27346636"],tags:["Gladiator"],keywords:{tagOut:true},ops:[{op:"damage",pct:0.3,target:"target",times:2,flat:{per:"plays",n:100}}],up:{ops:[{op:"damage",pct:0.35,target:"target",times:2,flat:{per:"plays",n:130}}]}},
  "gb-heraklinos":{unlock:1,name:"Gladiator Beast Heraklinos",type:"spell",cost:3,rarity:"rare",pool:["27346636"],art:27346636,tags:["Gladiator"],keywords:{tagOut:true},ops:[{op:"damage",pct:0.55,target:"target",flat:{per:"plays",n:300}}],up:{ops:[{op:"damage",pct:0.65,target:"target",flat:{per:"plays",n:400}}]}},
  52518793:{unlock:2,name:"Colosseum - Cage of the Gladiator Beasts",type:"power",cost:2,rarity:"rare",pool:["27346636"],ops:[{op:"apply",power:"colosseum",n:100,target:"self"}],up:{ops:[{op:"apply",power:"colosseum",n:150,target:"self"}]}},
  59463312:{name:"Eidos the Underworld Squire",type:"spell",cost:1,rarity:"starter",pool:["9748752"],ops:[{op:"damage",pct:0.25,target:"target"}],up:{ops:[{op:"damage",pct:0.35,target:"target"}]}},
  95457011:{name:"Edea the Heavenly Squire",type:"spell",cost:1,rarity:"starter",pool:["9748752"],ops:[{op:"block",pct:0.3}],up:{ops:[{op:"block",pct:0.4}]}},
  60229110:{name:"Granmarg the Rock Monarch",type:"spell",cost:1,rarity:"starter",pool:["9748752"],tags:["Monarch"],ops:[{op:"discard",n:1,choose:true},{op:"multiplyBlock",x:0,target:"target"},{op:"damage",pct:0.5,target:"target"}],up:{ops:[{op:"discard",n:1,choose:true},{op:"multiplyBlock",x:0,target:"target"},{op:"damage",pct:0.65,target:"target"}]}},
  73125233:{name:"Raiza the Storm Monarch",type:"spell",cost:1,rarity:"common",pool:["9748752"],tags:["Monarch"],ops:[{op:"discard",n:1,choose:true},{op:"damage",pct:0.4,target:"target"},{op:"apply",power:"weak",n:1,target:"target"}],up:{ops:[{op:"discard",n:1,choose:true},{op:"damage",pct:0.5,target:"target"},{op:"apply",power:"weak",n:2,target:"target"}]}},
  26205777:{name:"Thestalos the Firestorm Monarch",type:"spell",cost:1,rarity:"common",pool:["9748752"],tags:["Monarch"],ops:[{op:"discard",n:1,choose:true},{op:"damage",pct:0.35,target:"target"},{op:"apply",power:"vuln",n:2,target:"target"}],up:{ops:[{op:"discard",n:1,choose:true},{op:"damage",pct:0.45,target:"target"},{op:"apply",power:"vuln",n:2,target:"target"}]}},
  4929256:{name:"Mobius the Frost Monarch",type:"spell",cost:1,rarity:"common",pool:["9748752"],tags:["Monarch"],ops:[{op:"discard",n:1,choose:true},{op:"removePower",power:"buffs",target:"foes"},{op:"damage",pct:0.3,target:"foes"}],up:{ops:[{op:"discard",n:1,choose:true},{op:"removePower",power:"buffs",target:"foes"},{op:"damage",pct:0.4,target:"foes"}]}},
  51945556:{name:"Zaborg the Thunder Monarch",type:"spell",cost:1,rarity:"common",pool:["9748752"],tags:["Monarch"],ops:[{op:"discard",n:1,choose:true},{op:"damage",pct:0.6,target:"target"}],up:{ops:[{op:"discard",n:1,choose:true},{op:"damage",pct:0.75,target:"target"}]}},
  33609262:{name:"Tenacity of the Monarchs",type:"spell",cost:0,rarity:"common",pool:["9748752"],ops:[{op:"discard",n:1,choose:true},{op:"randomCard",n:1,filter:{tag:"Monarch"}}],up:{ops:[{op:"discard",n:1,choose:true},{op:"randomCard",n:1,filter:{tag:"Monarch"},costZero:true}]}},
  61466310:{name:"Return of the Monarchs",type:"spell",cost:0,rarity:"common",pool:["9748752"],ops:[{op:"fetch",from:"discard",n:1,filter:{tag:"Monarch"},choose:true}],up:{ops:[{op:"fetch",from:"discard",n:1,filter:{tag:"Monarch"},choose:true},{op:"draw",n:1}]}},
  79844764:{name:"The Monarchs Stormforth",type:"spell",cost:1,rarity:"common",pool:["9748752"],ops:[{op:"multiplyBlock",x:0,target:"target"},{op:"atk",n:-200,target:"target"},{op:"damage",pct:0.2,target:"target"}],up:{ops:[{op:"multiplyBlock",x:0,target:"target"},{op:"atk",n:-300,target:"target"},{op:"damage",pct:0.3,target:"target"}]}},
  57666212:{name:"Kuraz the Light Monarch",type:"spell",cost:1,rarity:"uncommon",pool:["9748752"],tags:["Monarch"],ops:[{op:"discard",n:1,choose:true},{op:"damage",pct:0.35,target:"target"},{op:"draw",n:2}],up:{ops:[{op:"discard",n:1,choose:true},{op:"damage",pct:0.45,target:"target"},{op:"draw",n:2}]}},
  85718645:{name:"Delg the Dark Monarch",type:"spell",cost:1,rarity:"uncommon",pool:["9748752"],tags:["Monarch"],ops:[{op:"discard",n:1,choose:true},{op:"damage",pct:0.35,target:"target"},{op:"apply",power:"frail",n:2,target:"target"}],up:{ops:[{op:"discard",n:1,choose:true},{op:"damage",pct:0.45,target:"target"},{op:"apply",power:"frail",n:3,target:"target"}]}},
  12298909:{unlock:3,name:"Prime Material Dragon",type:"spell",cost:2,rarity:"uncommon",pool:["9748752"],ops:[{op:"block",pct:0.5},{op:"heal",n:300,target:"self"}],up:{ops:[{op:"block",pct:0.65},{op:"heal",n:400,target:"self"}]}},
  19870120:{unlock:3,name:"March of the Monarchs",type:"power",cost:1,rarity:"uncommon",pool:["9748752"],ops:[{op:"apply",power:"monarch",n:200,target:"self"}],up:{ops:[{op:"apply",power:"monarch",n:300,target:"self"}]}},
  23064604:{unlock:1,name:"Erebus the Underworld Monarch",type:"spell",cost:2,rarity:"rare",pool:["9748752"],tags:["Monarch"],ops:[{op:"discard",n:2,choose:true},{op:"damage",pct:0.5,target:"foes"},{op:"fetch",from:"discard",n:1,choose:true}],up:{ops:[{op:"discard",n:2,choose:true},{op:"damage",pct:0.6,target:"foes"},{op:"fetch",from:"discard",n:1,choose:true}]}},
  96570609:{unlock:1,name:"Ehther the Heavenly Monarch",type:"spell",cost:2,rarity:"rare",pool:["9748752"],tags:["Monarch"],ops:[{op:"discard",n:2,choose:true},{op:"damage",pct:0.8,target:"target"},{op:"apply",power:"energyUp",n:1,target:"self"}],up:{ops:[{op:"discard",n:2,choose:true},{op:"damage",pct:0.95,target:"target"},{op:"apply",power:"energyUp",n:1,target:"self"}]}},
  "mo-caius":{unlock:2,name:"Caius the Shadow Monarch",type:"spell",cost:2,rarity:"rare",pool:["9748752"],art:9748752,tags:["Monarch"],ops:[{op:"discard",n:1,choose:true},{op:"removePower",power:"buffs",target:"target"},{op:"damage",pct:0.7,target:"target"}],up:{ops:[{op:"discard",n:1,choose:true},{op:"removePower",power:"buffs",target:"target"},{op:"damage",pct:0.85,target:"target"}]}},
  84171830:{unlock:2,name:"Domain of the True Monarchs",type:"power",cost:2,rarity:"rare",pool:["9748752"],ops:[{op:"apply",power:"domain",n:200,target:"self"}],up:{ops:[{op:"apply",power:"domain",n:300,target:"self"}]}},
  91182675:{name:"Mythical Beast Jackal",type:"spell",cost:1,rarity:"starter",pool:["40732515"],ops:[{op:"damage",pct:0.25,target:"target"}],up:{ops:[{op:"damage",pct:0.35,target:"target"}]}},
  9156135:{name:"Apprentice Magician",type:"spell",cost:1,rarity:"starter",pool:["40732515"],ops:[{op:"block",pct:0.3}],up:{ops:[{op:"block",pct:0.4}]}},
  75014062:{name:"Spell Power Grasp",type:"spell",cost:0,rarity:"starter",pool:["40732515"],ops:[{op:"apply",power:"spellc",n:2,target:"self"},{op:"draw",n:1}],up:{ops:[{op:"apply",power:"spellc",n:3,target:"self"},{op:"draw",n:1}]}},
  70791313:{name:"Royal Magical Library",type:"spell",cost:1,rarity:"common",pool:["40732515"],ops:[{op:"block",pct:0.2,flat:{per:"own",power:"spellc",n:80}}],up:{ops:[{op:"block",pct:0.3,flat:{per:"own",power:"spellc",n:100}}]}},
  46363422:{name:"Skilled White Magician",type:"spell",cost:1,rarity:"common",pool:["40732515"],ops:[{op:"damage",pct:0.25,target:"target",flat:{per:"own",power:"spellc",n:130}}],up:{ops:[{op:"damage",pct:0.35,target:"target",flat:{per:"own",power:"spellc",n:160}}]}},
  55424270:{name:"Mythical Beast Cerberus",type:"spell",cost:1,rarity:"common",pool:["40732515"],ops:[{op:"damage",pct:0.25,target:"target"},{op:"apply",power:"spellc",n:1,target:"self"}],up:{ops:[{op:"damage",pct:0.35,target:"target"},{op:"apply",power:"spellc",n:1,target:"self"}]}},
  80959027:{name:"Mythical Beast Bashilisk",type:"spell",cost:1,rarity:"common",pool:["40732515"],ops:[{op:"block",pct:0.3},{op:"apply",power:"spellc",n:1,target:"self"}],up:{ops:[{op:"block",pct:0.4},{op:"apply",power:"spellc",n:1,target:"self"}]}},
  71413901:{name:"Breaker the Magical Warrior",type:"spell",cost:1,rarity:"common",pool:["40732515"],ops:[{op:"removePower",power:"buffs",target:"target"},{op:"damage",pct:0.2,target:"target"},{op:"apply",power:"spellc",n:1,target:"self"}],up:{ops:[{op:"removePower",power:"buffs",target:"target"},{op:"damage",pct:0.3,target:"target"},{op:"apply",power:"spellc",n:1,target:"self"}]}},
  73752131:{name:"Skilled Dark Magician",type:"spell",cost:1,rarity:"common",pool:["40732515"],ops:[{op:"damage",pct:0.3,target:"target"},{op:"apply",power:"spellc",n:1,target:"self"}],up:{ops:[{op:"damage",pct:0.4,target:"target"},{op:"apply",power:"spellc",n:1,target:"self"}]}},
  6061630:{name:"Magical Exemplar",type:"spell",cost:0,rarity:"common",pool:["40732515"],ops:[{op:"apply",power:"spellc",n:1,target:"self"},{op:"draw",n:1}],up:{ops:[{op:"apply",power:"spellc",n:2,target:"self"},{op:"draw",n:1}]}},
  34029630:{unlock:3,name:"Pitch-Black Power Stone",type:"spell",cost:1,rarity:"uncommon",pool:["40732515"],keywords:{exhaust:true},ops:[{op:"apply",power:"spellc",n:3,target:"self"}],up:{ops:[{op:"apply",power:"spellc",n:4,target:"self"}]}},
  31924889:{unlock:2,name:"Arcanite Magician",type:"spell",cost:2,rarity:"uncommon",pool:["40732515"],ops:[{op:"damage",pct:0.25,target:"foes",flat:{per:"own",power:"spellc",n:160}},{op:"removePower",power:"spellc",target:"self"}],up:{ops:[{op:"damage",pct:0.35,target:"foes",flat:{per:"own",power:"spellc",n:200}},{op:"removePower",power:"spellc",target:"self"}]}},
  3611830:{unlock:1,name:"Endymion, the Mighty Master of Magic",type:"spell",cost:2,rarity:"rare",pool:["40732515"],ops:[{op:"removePower",power:"buffs",target:"target"},{op:"damage",pct:0.35,target:"target",flat:{per:"own",power:"spellc",n:300}},{op:"removePower",power:"spellc",target:"self"}],up:{ops:[{op:"removePower",power:"buffs",target:"target"},{op:"damage",pct:0.45,target:"target",flat:{per:"own",power:"spellc",n:350}},{op:"removePower",power:"spellc",target:"self"}]}},
  "en-endymion":{unlock:1,name:"Endymion, the Master Magician",type:"spell",cost:2,rarity:"rare",pool:["40732515"],art:40732515,ops:[{op:"fetch",from:"discard",n:1,choose:true},{op:"damage",pct:0.35,target:"target",flat:{per:"own",power:"spellc",n:100}}],up:{ops:[{op:"fetch",from:"discard",n:1,choose:true},{op:"damage",pct:0.45,target:"target",flat:{per:"own",power:"spellc",n:120}}]}},
  39910367:{unlock:2,name:"Magical Citadel of Endymion",type:"power",cost:1,rarity:"rare",pool:["40732515"],ops:[{op:"apply",power:"citadel",n:1,target:"self"}],up:{cost:0}},
  52340444:{name:"Sky Striker Mecha - Hornet Drones",type:"spell",cost:1,rarity:"starter",pool:["26077387"],ops:[{op:"damage",pct:0.25,target:"target"}],up:{ops:[{op:"damage",pct:0.35,target:"target"}]}},
  24010609:{name:"Sky Striker Mecha Modules - Multirole",type:"spell",cost:1,rarity:"starter",pool:["26077387"],ops:[{op:"block",pct:0.3}],up:{ops:[{op:"block",pct:0.4}]}},
  63166095:{name:"Sky Striker Mobilize - Engage!",type:"spell",cost:0,rarity:"starter",pool:["26077387"],ops:[{op:"draw",n:1},{op:"if",cond:{is:"handSize",max:2},ops:[{op:"draw",n:1}]}],up:{ops:[{op:"draw",n:2},{op:"if",cond:{is:"handSize",max:2},ops:[{op:"draw",n:1}]}]}},
  51227866:{name:"Sky Striker Mecha - Shark Cannon",type:"spell",cost:1,rarity:"common",pool:["26077387"],ops:[{op:"removePower",power:"buffs",target:"target"},{op:"damage",pct:0.3,target:"target"},{op:"if",cond:{is:"handSize",max:2},ops:[{op:"damage",pct:0.15,target:"target"}]}],up:{ops:[{op:"removePower",power:"buffs",target:"target"},{op:"damage",pct:0.4,target:"target"},{op:"if",cond:{is:"handSize",max:2},ops:[{op:"damage",pct:0.2,target:"target"}]}]}},
  25733157:{name:"Sky Striker Mecha - Eagle Booster",type:"spell",cost:0,rarity:"common",pool:["26077387"],ops:[{op:"block",pct:0.2},{op:"if",cond:{is:"handSize",max:2},ops:[{op:"draw",n:1}]}],up:{ops:[{op:"block",pct:0.3},{op:"if",cond:{is:"handSize",max:2},ops:[{op:"draw",n:1}]}]}},
  99550630:{name:"Sky Striker Maneuver - Afterburners!",type:"spell",cost:1,rarity:"common",pool:["26077387"],ops:[{op:"damage",pct:0.2,target:"foes"},{op:"if",cond:{is:"handSize",max:2},ops:[{op:"damage",pct:0.15,target:"foes"}]}],up:{ops:[{op:"damage",pct:0.25,target:"foes"},{op:"if",cond:{is:"handSize",max:2},ops:[{op:"damage",pct:0.2,target:"foes"}]}]}},
  25955749:{name:"Sky Striker Maneuver - Jamming Waves!",type:"spell",cost:1,rarity:"common",pool:["26077387"],ops:[{op:"multiplyBlock",x:0,target:"target"},{op:"damage",pct:0.3,target:"target"}],up:{ops:[{op:"multiplyBlock",x:0,target:"target"},{op:"damage",pct:0.4,target:"target"}]}},
  63288573:{name:"Sky Striker Ace - Kagari",type:"spell",cost:1,rarity:"common",pool:["26077387"],ops:[{op:"fetch",from:"discard",n:1,choose:true},{op:"damage",pct:0.2,target:"target"}],up:{ops:[{op:"fetch",from:"discard",n:1,choose:true},{op:"damage",pct:0.3,target:"target"}]}},
  90673288:{name:"Sky Striker Ace - Shizuku",type:"spell",cost:1,rarity:"common",pool:["26077387"],ops:[{op:"block",pct:0.3},{op:"atk",n:-200,target:"target"}],up:{ops:[{op:"block",pct:0.4},{op:"atk",n:-250,target:"target"}]}},
  8491308:{name:"Sky Striker Ace - Hayate",type:"spell",cost:0,rarity:"common",pool:["26077387"],ops:[{op:"damage",pct:0.15,target:"target"}],up:{ops:[{op:"damage",pct:0.22,target:"target"}]}},
  98338152:{name:"Sky Striker Mecha - Widow Anchor",type:"spell",cost:1,rarity:"uncommon",pool:["26077387"],ops:[{op:"removePower",power:"buffs",target:"target"},{op:"atk",n:-300,target:"target"},{op:"if",cond:{is:"handSize",max:2},ops:[{op:"draw",n:1}]}],up:{ops:[{op:"removePower",power:"buffs",target:"target"},{op:"atk",n:-400,target:"target"},{op:"if",cond:{is:"handSize",max:2},ops:[{op:"draw",n:1}]}]}},
  46271408:{name:"Sky Striker Maneuver - Scissors Cross",type:"spell",cost:1,rarity:"uncommon",pool:["26077387"],ops:[{op:"damage",pct:0.2,target:"target",times:2},{op:"if",cond:{is:"handSize",max:2},ops:[{op:"energy",n:1}]}],up:{ops:[{op:"damage",pct:0.25,target:"target",times:2},{op:"if",cond:{is:"handSize",max:2},ops:[{op:"energy",n:1}]}]}},
  12421694:{unlock:3,name:"Sky Striker Ace - Kaina",type:"spell",cost:2,rarity:"uncommon",pool:["26077387"],ops:[{op:"block",pct:0.5},{op:"apply",power:"weak",n:1,target:"foes"}],up:{ops:[{op:"block",pct:0.6},{op:"apply",power:"weak",n:2,target:"foes"}]}},
  50005218:{unlock:3,name:"Sky Striker Airspace - Area Zero",type:"power",cost:1,rarity:"uncommon",pool:["26077387"],ops:[{op:"apply",power:"areaZero",n:1,target:"self"}],up:{cost:0}},
  37351133:{unlock:1,name:"Sky Striker Ace - Roze",type:"spell",cost:1,rarity:"rare",pool:["26077387"],ops:[{op:"damage",pct:0.3,target:"target",flat:{per:"spellsThisTurn",n:120}}],up:{ops:[{op:"damage",pct:0.4,target:"target",flat:{per:"spellsThisTurn",n:150}}]}},
  75147529:{unlock:1,name:"Sky Striker Ace - Zeke",type:"spell",cost:2,rarity:"rare",pool:["26077387"],ops:[{op:"damage",pct:0.45,target:"target"},{op:"if",cond:{is:"handSize",max:2},ops:[{op:"damage",pct:0.45,target:"target"}]}],up:{ops:[{op:"damage",pct:0.55,target:"target"},{op:"if",cond:{is:"handSize",max:2},ops:[{op:"damage",pct:0.55,target:"target"}]}]}},
  97616504:{unlock:2,name:"Sky Striker Mecharmory - Hercules Base",type:"power",cost:2,rarity:"rare",pool:["26077387"],ops:[{op:"apply",power:"hercules",n:1,target:"self"}],up:{cost:1}},
  "ss-raye":{unlock:2,name:"Sky Striker Ace - Raye",type:"spell",cost:0,rarity:"rare",pool:["26077387"],art:26077387,keywords:{exhaust:true},ops:[{op:"damage",pct:0.3,target:"target"},{op:"energy",n:1}],up:{ops:[{op:"damage",pct:0.4,target:"target"},{op:"energy",n:1}]}}
 },

 // ---- Relics. triggers: [{on, ops, every, reset, cond}]; mods change the run or the duel. ----
 relics:{
  7084129:{name:"Magician's Rod",rarity:'starter',triggers:[{on:'victory',ops:[{op:'heal',n:600,target:'self'}]}],text:'After each duel you win, gain 600 LP.'},
  76792184:{unlock:4,pool:['46986414'],name:'Black Magic Ritual',rarity:'common',triggers:[{on:'combatStart',ops:[{op:'atk',n:300,target:'self'}]}],text:'At the start of each duel, ATK +300 for that duel.'},
  65240384:{name:'Big Shield Gardna',rarity:'common',triggers:[{on:'turnStart',cond:{is:'turn',n:1},ops:[{op:'block',flat:1000}]}],text:'Start each duel with 1000 block.'},
  55144522:{name:'Pot of Greed',rarity:'common',triggers:[{on:'turnStart',cond:{is:'turn',n:1},ops:[{op:'draw',n:2}]}],text:'Draw 2 more cards on the first turn of each duel.'},
  9156135:{pool:['46986414'],name:'Apprentice Magician',rarity:'common',triggers:[{on:'turnStart',cond:{is:'turn',n:1},ops:[{op:'energy',n:1}]}],text:'Gain 1 energy on the first turn of each duel.'},
  4896788:{name:'Spirit of the Pot of Greed',rarity:'common',mods:{coinMult:1.5},text:'Duels pay 50% more coins.'},
  71413901:{name:'Breaker the Magical Warrior',rarity:'common',triggers:[{on:'combatStart',ops:[{op:'apply',power:'vuln',n:1,target:'foes'}]}],text:'At the start of each duel, apply 1 Exposed to all enemies.'},
  40640057:{name:'Kuriboh',rarity:'uncommon',triggers:[{on:'combatStart',ops:[{op:'apply',power:'shield',n:1,target:'self'}]}],text:'The first enemy attack each duel deals no damage.'},
  6337436:{unlock:5,pool:['46986414'],name:'Rapid-Fire Magician',rarity:'uncommon',triggers:[{on:'spellPlayed',every:3,reset:'turn',ops:[{op:'damage',flat:400,target:'foes',noAttack:true}]}],text:'Every third Spell you play in a turn deals 400 damage to all enemies.'},
  73752131:{pool:['46986414'],name:'Skilled Dark Magician',rarity:'uncommon',triggers:[{on:'spellPlayed',every:3,reset:'combat',ops:[{op:'energy',n:1}]}],text:'Every third Spell you play in a duel gives 1 energy.'},
  31560081:{name:'Magician of Faith',rarity:'uncommon',mods:{restHealMult:1.5},text:'Resting heals 50% more.'},
  45141844:{name:'Old Vindictive Magician',rarity:'rare',triggers:[{on:'kill',cond:{is:'myTurn'},ops:[{op:'energy',n:1},{op:'draw',n:1}]}],text:'Whenever you destroy an enemy on your turn, gain 1 energy and draw 1 card.'},
  32012841:{name:'Millennium Shield',rarity:'rare',triggers:[{on:'pickup',ops:[{op:'maxLp',n:2000}]}],text:'On pickup: max LP +2000.'},
  50725996:{pool:['46986414'],name:'Dark Magician Knight',rarity:'rare',triggers:[{on:'combatStart',ops:[{op:'apply',power:'freeCard',n:1,target:'self'}]}],text:'The first card you play each duel costs 0.'},
  // Hero relics (user, 2026-12-08)
  34100324:{name:'Harpie Girl',rarity:'starter',triggers:[{on:'combatStart',ops:[{op:'addCard',card:'91932350',n:1,to:'hand',costZero:true}]},{on:'victory',ops:[{op:'heal',n:500,target:'self'}]}],text:'At the start of each duel, add a Talon Strike that costs 0 to your hand. After each duel you win, gain 500 LP.'},
  55321970:{unlock:4,name:'Gust Fan',rarity:'uncommon',pool:['76812113'],triggers:[{on:'cardPlayed',every:4,reset:'turn',ops:[{op:'damage',flat:300,target:'foes',noAttack:true}]}],text:'Every fourth card you play in a turn deals 300 damage to all enemies.'},
  'kuri-marshmallon':{name:'Marshmallon',art:31305911,rarity:'starter',triggers:[{on:'turnEnd',cond:{is:'noBlock'},ops:[{op:'block',flat:600}]}],text:'At the end of your turn, if you have no block, gain 600 block.'},
  66865880:{unlock:4,name:'Marshmallon Glasses',rarity:'rare',pool:['40640057'],triggers:[{on:'combatStart',ops:[{op:'addCard',card:'kuri-token',n:2,to:'hand'}]}],text:'At the start of each duel, add 2 Kuriboh Tokens to your hand.'},
  'ex-head':{name:'Exodia the Forbidden One',art:33396948,rarity:'starter',triggers:[{on:'combatStart',ops:[{op:'apply',power:'forbidden',n:1,target:'self'}]},{on:'victory',ops:[{op:'heal',n:500,target:'self'}]}],text:'After each duel you win, gain 500 LP. Hold the Left Arm, Right Arm, Left Leg and Right Leg of the Forbidden One at the same time to win the duel at once.'},
  26202165:{unlock:4,name:'Sangan',rarity:'uncommon',pool:['33396948'],triggers:[{on:'combatStart',ops:[{op:'fetch',from:'draw',n:1,filter:{tag:'Forbidden One'}}]}],text:'At the start of each duel, put a random Forbidden One limb from your deck into your hand.'},
  34460851:{name:'Flame Manipulator',rarity:'starter',triggers:[{on:'combatStart',ops:[{op:'apply',power:'burn',n:300,target:'foes'}]},{on:'victory',ops:[{op:'heal',n:500,target:'self'}]}],text:'At the start of each duel, apply 300 Burning to all enemies. After each duel you win, gain 500 LP.'},
  19847532:{unlock:4,name:'Infernal Flame Emperor',rarity:'rare',pool:['45231177'],triggers:[{on:'kill',ops:[{op:'apply',power:'burn',n:500,target:'foes'}]}],text:'Whenever you destroy an enemy, apply 500 Burning to all enemies.'},
  295517:{name:'A Legendary Ocean',rarity:'starter',triggers:[{on:'combatStart',ops:[{op:'apply',power:'umi',n:150,target:'self'}]}],text:'At the start of each duel, gain 150 Umi.'},
  18710707:{unlock:4,name:'The Furious Sea King',rarity:'uncommon',pool:['3643300'],triggers:[{on:'combatStart',ops:[{op:'apply',power:'weak',n:1,target:'foes'}]}],text:'At the start of each duel, apply 1 Weakened to all enemies.'},
  'jz-seven':{name:'Jinzo #7',art:32809211,rarity:'starter',triggers:[{on:'turnStart',ops:[{op:'loseLp',n:300,target:'randomFoe'}]},{on:'victory',ops:[{op:'heal',n:500,target:'self'}]}],text:'At the start of your turn, a random enemy loses 300 LP. After each duel you win, gain 500 LP.'},
  34124316:{unlock:4,name:'Cyber Jar',rarity:'rare',pool:['77585513'],triggers:[{on:'combatStart',ops:[{op:'removePower',power:'buffs',target:'foes'},{op:'apply',power:'vuln',n:1,target:'foes'}]}],text:'At the start of each duel, all enemies lose their buffs and gain 1 Exposed.'},
  // Relics every hero can find (user, 2026-12-08)
  64047146:{name:'Horn of the Unicorn',rarity:'common',triggers:[{on:'combatStart',ops:[{op:'atk',n:200,target:'self'}]}],text:'At the start of each duel, ATK +200 for that duel.'},
  56594520:{name:'Gaia Power',rarity:'common',triggers:[{on:'combatStart',ops:[{op:'def',n:200,target:'self'}]}],text:'At the start of each duel, DEF +200 for that duel.'},
  38552107:{name:'Horn of Light',rarity:'common',triggers:[{on:'pickup',ops:[{op:'maxLp',n:700}]}],text:'On pickup: max LP +700.'},
  35346968:{name:'Solemn Wishes',rarity:'common',triggers:[{on:'turnStart',ops:[{op:'heal',n:100,target:'self'}]}],text:'At the start of your turn, gain 100 LP.'},
  36280194:{name:'Backup Soldier',rarity:'common',triggers:[{on:'turnStart',cond:{is:'turn',n:1},ops:[{op:'energy',n:1}]}],text:'Gain 1 energy on the first turn of each duel.'},
  98299011:{name:'Gift of the Mystical Elf',rarity:'uncommon',triggers:[{on:'victory',cond:{is:'lpBelow',pct:.5},ops:[{op:'heal',n:1200,target:'self'}]}],text:'After each duel you win, if you are at or below 50% LP, gain 1200 LP.'},
  9744376:{name:'Good Goblin Housekeeping',rarity:'uncommon',triggers:[{on:'shuffled',every:3,reset:'combat',ops:[{op:'energy',n:2}]}],text:'Every third time your deck is shuffled in a duel, gain 2 energy.'},
  79323590:{name:'Chain Energy',rarity:'uncommon',triggers:[{on:'cardPlayed',every:10,reset:'combat',ops:[{op:'energy',n:1}]}],text:'Every tenth card you play in a duel gives 1 energy.'},
  11384280:{name:'Cannon Soldier',rarity:'uncommon',triggers:[{on:'cardPlayed',every:3,reset:'turn',ops:[{op:'atk',n:100,target:'self'}]}],text:'Every third card you play in a turn gives ATK +100 for that duel.'},
  23205979:{name:'Spirit Reaper',rarity:'uncommon',triggers:[{on:'kill',ops:[{op:'heal',n:300,target:'self'}]}],text:'Whenever you destroy an enemy, gain 300 LP.'},
  82432018:{name:'Mask of Brutality',rarity:'uncommon',triggers:[{on:'pickup',ops:[{op:'atk',n:300},{op:'def',n:-150}]}],text:'On pickup: ATK +300 and DEF -150 for the climb.'},
  56747793:{name:'United We Stand',rarity:'uncommon',triggers:[{on:'pickup',ops:[{op:'def',n:250}]}],text:'On pickup: DEF +250 for the climb.'},
  5832914:{name:'Toon Briefcase',rarity:'uncommon',mods:{itemSlots:2},text:'Carry 2 more consumables.'},
  1200843:{name:'Mirror of Yata',rarity:'rare',triggers:[{on:'combatStart',ops:[{op:'apply',power:'artifact',n:1,target:'self'}]}],text:'At the start of each duel, gain 1 Artifact (negates the next debuff).'},
  35316708:{name:'Time Seal',rarity:'rare',triggers:[{on:'combatStart',ops:[{op:'apply',power:'bound',n:1,target:'foes'}]}],text:'Enemies cannot attack on their first turn.'},
  54912977:{name:'Ancient Lamp',rarity:'rare',triggers:[{on:'combatStart',ops:[{op:'item',n:1}]}],text:'At the start of each duel, gain a random consumable if you have room.'},
  98049915:{name:'Mystic Lamp',rarity:'common',triggers:[{on:'pickup',ops:[{op:'item',n:2}]}],text:'On pickup: gain 2 random consumables.'},
  75500286:{name:'Gold Sarcophagus',rarity:'rare',triggers:[{on:'pickup',ops:[{op:'coins',n:300}]}],text:'On pickup: gain 300 coins.'},
  // Part 2 (user, 2026-12-08): heroes up to Eternity Code, later staples and opponents.
  "be-kaibaman":{name:"Kaibaman",rarity:"starter",art:34627841,triggers:[{on:"turnStart",cond:{is:"turn",n:1},ops:[{op:"energy",n:1}]},{on:"victory",ops:[{op:"heal",n:400,target:"self"}]}],text:"Gain 1 energy on the first turn of each duel. After each duel you win, gain 400 LP."},
  88241506:{unlock:5,name:"Maiden with Eyes of Blue",rarity:"uncommon",pool:["89631139"],triggers:[{on:"attacked",ops:[{op:"block",flat:200}]}],text:"Whenever you are attacked, gain 200 block."},
  41620959:{unlock:4,name:"Dragon Shrine",rarity:"rare",pool:["89631139"],triggers:[{on:"turnStart",cond:{is:"turn",n:1},ops:[{op:"randomCard",n:1,costZero:true}]}],text:"On the first turn of each duel, add a random card of your pool to your hand; it costs 0."},
  "re-dice":{name:"Graceful Dice",rarity:"starter",art:74137509,triggers:[{on:"turnStart",ops:[{op:"if",cond:{is:"chance",p:0.5},ops:[{op:"loseLp",n:400,target:"randomFoe"}]}]},{on:"victory",ops:[{op:"heal",n:400,target:"self"}]}],text:"At the start of your turn, 50%: a random enemy loses 400 LP. After each duel you win, gain 400 LP."},
  "re-inferno":{unlock:4,name:"Inferno Fire Blast",rarity:"rare",pool:["74677422"],art:52684508,triggers:[{on:"combatStart",ops:[{op:"loseLp",n:600,target:"foes"}]}],text:"At the start of each duel, all enemies lose 600 LP."},
  "re-meteor":{unlock:5,name:"Meteor Black Dragon",rarity:"uncommon",pool:["74677422"],art:90660762,triggers:[{on:"kill",ops:[{op:"loseLp",n:500,target:"randomFoe"}]}],text:"Whenever an enemy is destroyed, a random enemy loses 500 LP."},
  "ne-space":{name:"Neo Space",rarity:"starter",art:42015635,triggers:[{on:"combatStart",ops:[{op:"randomCard",n:1,filter:{tag:"HERO Fusion"}}]},{on:"victory",ops:[{op:"heal",n:400,target:"self"}]}],text:"At the start of each duel, add a random HERO Fusion card to your hand. After each duel you win, gain 400 LP."},
  "ne-miracle":{unlock:4,name:"Miracle Fusion",rarity:"uncommon",pool:["89943723"],art:45906428,triggers:[{on:"exhausted",ops:[{op:"block",flat:100}]}],text:"Whenever a card is banished, gain 100 block."},
  "ne-divine":{unlock:5,name:"Elemental HERO Divine Neos",rarity:"rare",pool:["89943723"],art:31111109,triggers:[{on:"turnStart",cond:{is:"turn",n:1},ops:[{op:"randomCard",n:2,filter:{tag:"HERO Fusion"}}]}],text:"On the first turn of each duel, add 2 random HERO Fusion cards to your hand."},
  "cd-nachster":{name:"Cyber Dragon Nachster",rarity:"starter",art:1142880,triggers:[{on:"cardPlayed",every:3,reset:"turn",ops:[{op:"damage",flat:300,target:"randomFoe",noAttack:true}]},{on:"victory",ops:[{op:"heal",n:400,target:"self"}]}],text:"Every third card you play in a turn deals 300 damage to a random enemy. After each duel you win, gain 400 LP."},
  82315403:{unlock:4,name:"Cyber Eternity Dragon",rarity:"rare",pool:["70095154"],triggers:[{on:"combatStart",ops:[{op:"apply",power:"artifact",n:1,target:"self"}]}],text:"At the start of each duel, gain 1 Artifact (negates the next debuff)."},
  "cd-infinity":{unlock:5,name:"Cyber Dragon Infinity",rarity:"uncommon",pool:["70095154"],art:10443957,triggers:[{on:"cardPlayed",every:5,reset:"turn",ops:[{op:"draw",n:1}]}],text:"Every fifth card you play in a turn draws 1 card."},
  "sd-xiaolong":{name:"Stardust Xiaolong",rarity:"starter",art:68543408,triggers:[{on:"combatStart",ops:[{op:"randomCard",n:1,filter:{tag:"Tuner"}}]},{on:"victory",ops:[{op:"heal",n:400,target:"self"}]}],text:"At the start of each duel, add a random Tuner to your hand. After each duel you win, gain 400 LP."},
  "sd-road":{unlock:4,name:"Starlight Road",rarity:"uncommon",pool:["44508094"],art:58120309,triggers:[{on:"combatStart",ops:[{op:"apply",power:"shield",n:1,target:"self"},{op:"block",flat:300}]}],text:"The first enemy attack each duel deals no damage, and you gain 300 block."},
  "sd-shooting":{unlock:5,name:"Shooting Star Dragon",rarity:"rare",pool:["44508094"],art:24696097,triggers:[{on:"cardPlayed",filter:{tag:"Tuner"},ops:[{op:"damage",flat:150,target:"randomFoe",noAttack:true}]}],text:"Whenever you play a Tuner, deal 150 damage to a random enemy."},
  "ut-territory":{name:"Xyz Territory",rarity:"starter",art:4545854,triggers:[{on:"combatStart",ops:[{op:"apply",power:"overlay",n:2,target:"self"}]},{on:"victory",ops:[{op:"heal",n:400,target:"self"}]}],text:"At the start of each duel, gain 2 Overlay Units. After each duel you win, gain 400 LP."},
  "ut-utopia":{unlock:4,name:"Number 39: Utopia",rarity:"uncommon",pool:["84013237"],art:84013237,triggers:[{on:"attacked",cond:{is:"has",who:"self",power:"overlay",min:1},ops:[{op:"block",flat:300}]}],text:"Whenever you are attacked while you have an Overlay Unit, gain 300 block."},
  "ut-beyond":{unlock:5,name:"Number 39: Utopia Beyond",rarity:"rare",pool:["84013237"],art:21521304,triggers:[{on:"turnStart",ops:[{op:"apply",power:"overlay",n:1,target:"self"}]}],text:"At the start of your turn, gain 1 Overlay Unit."},
  "oe-joker":{name:"Performapal Skullcrobat Joker",rarity:"starter",art:40318957,mods:{coinMult:1.3},triggers:[{on:"victory",ops:[{op:"heal",n:400,target:"self"}]}],text:"Duels pay 30% more coins. After each duel you win, gain 400 LP."},
  "oe-timegazer":{unlock:4,name:"Timegazer Magician",rarity:"uncommon",pool:["16178681"],art:20409757,triggers:[{on:"turnStart",cond:{is:"turn",n:2},ops:[{op:"fetch",from:"discard",n:1}]},{on:"turnStart",cond:{is:"turn",n:1},ops:[{op:"draw",n:1}]}],text:"On the first turn of each duel, put a random card from your Graveyard into your hand and draw 1."},
  "oe-stargazer":{unlock:5,name:"Stargazer Magician",rarity:"rare",pool:["16178681"],art:94415058,triggers:[{on:"combatStart",ops:[{op:"apply",power:"pendulum",n:1,target:"self"}]}],text:"At the start of each duel, gain 1 Pendulum Scale."},
  "dt-universe":{name:"Cynet Universe",rarity:"starter",art:61583217,triggers:[{on:"combatStart",ops:[{op:"apply",power:"cyberse",n:100,target:"self"}]},{on:"victory",ops:[{op:"heal",n:400,target:"self"}]}],text:"At the start of each duel, gain 100 Cyberse Quantum Dragon (banished cards deal damage). After each duel you win, gain 400 LP."},
  "dt-wizard":{unlock:4,name:"Cyberse Wizard",rarity:"uncommon",pool:["1861629"],art:36033786,triggers:[{on:"exhausted",ops:[{op:"block",flat:80}]}],text:"Whenever a card is banished, gain 80 block."},
  "dt-firewall":{unlock:5,name:"Firewall Dragon",rarity:"rare",pool:["1861629"],art:5043010,triggers:[{on:"combatStart",ops:[{op:"removePower",power:"buffs",target:"foes"}]}],text:"At the start of each duel, all enemies lose their buffs."},
  98645731:{name:"Pot of Duality",rarity:"uncommon",mods:{cardChoices:1},text:"Card rewards show 1 more card to choose from."},
  82732705:{name:"Skill Drain",rarity:"rare",triggers:[{on:"combatStart",ops:[{op:"removePower",power:"buffs",target:"foes"},{op:"apply",power:"weak",n:1,target:"foes"}]}],text:"At the start of each duel, all enemies lose their buffs and gain 1 Weakened."},
  33508719:{name:"Morphing Jar",rarity:"common",triggers:[{on:"shuffled",ops:[{op:"draw",n:2}]}],text:"Whenever your Graveyard is shuffled into your deck, draw 2 cards."},
  34206604:{name:"Magical Scientist",rarity:"uncommon",mods:{shopDiscount:0.15},text:"Shops are 15% cheaper."},
  76375976:{name:"Mystic Mine",rarity:"uncommon",triggers:[{on:"combatStart",ops:[{op:"apply",power:"weak",n:2,target:"foes"},{op:"loseLp",n:300,target:"self"}]}],text:"At the start of each duel, apply 2 Weakened to all enemies; you lose 300 LP."},
  34086406:{name:"Lavalval Chain",rarity:"common",triggers:[{on:"combatStart",ops:[{op:"scry",n:3}]}],text:"At the start of each duel, look at the top 3 cards of your deck and discard any of them."},
  69015963:{name:"Cyber-Stein",rarity:"rare",triggers:[{on:"turnStart",cond:{is:"turn",n:1},ops:[{op:"loseLp",n:500,target:"self"},{op:"atk",n:600,target:"self",temp:true}]}],text:"At the start of each duel, lose 500 LP; ATK +600 on your first turn."},
  22842126:{name:"Pantheism of the Monarchs",rarity:"common",triggers:[{on:"turnStart",cond:{is:"turn",n:1},ops:[{op:"discover",n:3}]}],text:"On the first turn of each duel, look at 3 random cards of your pool and add 1 to your hand."},
  "st-sangan":{name:"Sangan",rarity:"common",art:26202165,triggers:[{on:"kill",ops:[{op:"draw",n:1}]}],text:"Whenever an enemy is destroyed, draw 1 card."},
  // Part 3 (user, 2026-12-08): eight more heroes from the iconic-monsters list.
  "dg-robe":{name:"Magician's Robe",rarity:"starter",art:71696014,triggers:[{on:"turnStart",ops:[{op:"apply",power:"weak",n:1,target:"randomFoe"}]},{on:"victory",ops:[{op:"heal",n:400,target:"self"}]}],text:"At the start of your turn, apply 1 Weakened to a random enemy. After each duel you win, gain 400 LP."},
  "dg-right":{unlock:5,name:"Magician's Right Hand",rarity:"uncommon",pool:["38033121"],art:87769556,triggers:[{on:"kill",ops:[{op:"energy",n:1}]}],text:"Whenever an enemy is destroyed, gain 1 energy."},
  "dg-left":{unlock:4,name:"Magician's Left Hand",rarity:"rare",pool:["38033121"],art:13758665,triggers:[{on:"combatStart",ops:[{op:"apply",power:"vuln",n:2,target:"foes"}]}],text:"At the start of each duel, apply 2 Exposed to all enemies."},
  "bl-ritual":{name:"Black Luster Ritual",rarity:"starter",art:55761792,triggers:[{on:"turnStart",cond:{is:"turn",n:1},ops:[{op:"draw",n:1}]},{on:"victory",ops:[{op:"heal",n:400,target:"self"}]}],text:"On the first turn of each duel, draw 1 card. After each duel you win, gain 400 LP."},
  "bl-form":{unlock:5,name:"Chaos Form",rarity:"uncommon",pool:["5405694"],art:21082832,triggers:[{on:"exhausted",ops:[{op:"atk",n:100,target:"self",temp:true}]}],text:"Whenever a card is banished, gain 100 ATK this turn."},
  "bl-envoy":{unlock:4,name:"Black Luster Soldier - Envoy of the Beginning",rarity:"rare",pool:["5405694"],art:72989439,triggers:[{on:"combatStart",ops:[{op:"addCard",card:"72989439",n:1,to:"hand"}]}],text:"At the start of each duel, add a Black Luster Soldier - Envoy of the Beginning to your hand."},
  "yu-yubel":{name:"Yubel",rarity:"starter",art:78371393,triggers:[{on:"damaged",ops:[{op:"damage",flat:150,target:"randomFoe",noAttack:true}]},{on:"victory",ops:[{op:"heal",n:400,target:"self"}]}],text:"Whenever you take damage, deal 150 damage to a random enemy. After each duel you win, gain 400 LP."},
  "yu-sanct":{unlock:5,name:"Dark Sanctuary",rarity:"uncommon",pool:["78371393"],art:16625614,triggers:[{on:"combatStart",ops:[{op:"apply",power:"yubel",n:100,target:"self"}]}],text:"At the start of each duel, gain 100 Yubel (taking damage hits back)."},
  "yu-terror":{unlock:4,name:"Yubel - Terror Incarnate",rarity:"rare",pool:["78371393"],art:4779091,triggers:[{on:"turnStart",cond:{is:"lpBelow",who:"self",pct:0.5},ops:[{op:"energy",n:1}]}],text:"At the start of your turn, if you are below 50% LP, gain 1 energy."},
  "rb-path":{name:"Rainbow Path",rarity:"starter",art:7617253,triggers:[{on:"combatStart",ops:[{op:"apply",power:"crystal",n:1,target:"self"}]},{on:"victory",ops:[{op:"heal",n:400,target:"self"}]}],text:"At the start of each duel, gain 1 Crystal. After each duel you win, gain 400 LP."},
  "rb-pegasus":{unlock:5,name:"Crystal Beast Sapphire Pegasus",rarity:"uncommon",pool:["79856792"],art:7093411,triggers:[{on:"turnStart",cond:{is:"turn",n:1},ops:[{op:"apply",power:"crystal",n:2,target:"self"}]}],text:"On the first turn of each duel, gain 2 Crystals."},
  "rb-dragon":{unlock:4,name:"Rainbow Dragon",rarity:"rare",pool:["79856792"],art:79856792,triggers:[{on:"turnEnd",cond:{is:"has",who:"self",power:"crystal",min:7},ops:[{op:"damage",flat:700,target:"foes",noAttack:true}]}],text:"At the end of your turn, if you have 7+ Crystals, deal 700 damage to all enemies."},
  "rd-resonator":{name:"Red Resonator",rarity:"starter",art:40975574,triggers:[{on:"combatStart",ops:[{op:"randomCard",n:1,filter:{tag:"Tuner"}}]},{on:"victory",ops:[{op:"heal",n:400,target:"self"}]}],text:"At the start of each duel, add a random Tuner to your hand. After each duel you win, gain 400 LP."},
  "rd-hot":{unlock:5,name:"Hot Red Dragon Archfiend",rarity:"uncommon",pool:["70902743"],art:39765958,triggers:[{on:"turnStart",cond:{is:"turn",n:1},ops:[{op:"multiplyBlock",x:0,target:"foes"},{op:"damage",flat:300,target:"foes",noAttack:true}]}],text:"On the first turn of each duel, all enemies lose their block and take 300 damage."},
  "rd-scarlight":{unlock:4,name:"Scarlight Red Dragon Archfiend",rarity:"rare",pool:["70902743"],art:80666118,triggers:[{on:"kill",ops:[{op:"damage",flat:400,target:"foes",noAttack:true}]}],text:"Whenever an enemy is destroyed, deal 400 damage to all enemies."},
  "br-verger":{name:"Dark Verger",rarity:"starter",art:50164989,triggers:[{on:"combatStart",ops:[{op:"apply",power:"poison",n:200,target:"foes"}]},{on:"victory",ops:[{op:"heal",n:400,target:"self"}]}],text:"At the start of each duel, apply 200 Poison to all enemies. After each duel you win, gain 400 LP."},
  "br-dragon":{unlock:4,name:"Black Rose Dragon",rarity:"rare",pool:["73580471"],art:73580471,triggers:[{on:"combatStart",ops:[{op:"removePower",power:"buffs",target:"foes"},{op:"apply",power:"poison",n:300,target:"foes"}]}],text:"At the start of each duel, all enemies lose their buffs and gain 300 Poison."},
  "br-giga":{unlock:5,name:"Gigaplant",rarity:"uncommon",pool:["73580471"],art:53257892,triggers:[{on:"victory",ops:[{op:"heal",n:300,target:"self"}]}],text:"After each duel you win, gain 300 more LP."},
  "ge-expedition":{name:"Galaxy Expedition",rarity:"starter",art:60222582,triggers:[{on:"turnStart",cond:{is:"turn",n:1},ops:[{op:"energy",n:1}]},{on:"victory",ops:[{op:"heal",n:400,target:"self"}]}],text:"Gain 1 energy on the first turn of each duel. After each duel you win, gain 400 LP."},
  "ge-wizard":{unlock:5,name:"Galaxy Wizard",rarity:"uncommon",pool:["93717133"],art:98555327,triggers:[{on:"turnStart",cond:{is:"turn",n:1},ops:[{op:"energy",n:1}]}],text:"At the start of each duel, gain 1 Energized (1 more energy on your first turn)."},
  "ge-armor":{unlock:4,name:"Galaxy-Eyes Full Armor Photon Dragon",rarity:"rare",pool:["93717133"],art:39030163,mods:{energy:1},triggers:[{on:"combatStart",ops:[{op:"loseLp",n:300,target:"self"}]}],text:"Gain 1 more energy each turn; you lose 300 LP at the start of each duel."},
  "dr-cloak":{name:"The Phantom Knights of Ancient Cloak",rarity:"starter",art:90432163,triggers:[{on:"turnStart",cond:{is:"turn",n:1},ops:[{op:"randomCard",n:1,filter:{type:"trap"}}]},{on:"victory",ops:[{op:"heal",n:400,target:"self"}]}],text:"On the first turn of each duel, add a random trap of your pool to your hand. After each duel you win, gain 400 LP."},
  "dr-boots":{unlock:5,name:"The Phantom Knights of Silent Boots",rarity:"uncommon",pool:["16195942"],art:36426778,triggers:[{on:"trapTriggered",ops:[{op:"draw",n:1}]}],text:"Whenever one of your traps triggers, draw 1 card."},
  "dr-requiem":{unlock:4,name:"Dark Requiem Xyz Dragon",rarity:"rare",pool:["16195942"],art:1621413,triggers:[{on:"trapTriggered",ops:[{op:"damage",flat:300,target:"foes",noAttack:true}]}],text:"Whenever one of your traps triggers, deal 300 damage to all enemies."},
  // Part 4 (user, 2026-12-08): eight more heroes, each with a mechanic the others lack.
  "ad-levelup":{name:"Level Up!",rarity:"starter",art:25290459,triggers:[{on:"exhausted",every:2,ops:[{op:"draw",n:1}]},{on:"victory",ops:[{op:"heal",n:400,target:"self"}]}],text:"Every second time a card is banished, draw 1 card. After each duel you win, gain 400 LP."},
  "ad-horus":{unlock:5,name:"Horus the Black Flame Dragon LV8",rarity:"uncommon",pool:["59464593"],art:48229808,triggers:[{on:"combatStart",ops:[{op:"addCard",card:"75830094",n:1,to:"hand"}]}],text:"At the start of each duel, add Horus the Black Flame Dragon LV4 to your hand."},
  "ad-silent":{unlock:4,name:"Silent Magician LV8",rarity:"rare",pool:["59464593"],art:72443568,triggers:[{on:"exhausted",ops:[{op:"block",flat:150}]}],text:"Whenever a card is banished, gain 150 block."},
  "ls-lumina":{name:"Lumina, Lightsworn Summoner",rarity:"starter",art:95503687,triggers:[{on:"turnEnd",ops:[{op:"mill",n:1}]},{on:"victory",ops:[{op:"heal",n:400,target:"self"}]}],text:"At the end of your turn, send the top card of your deck to the Graveyard. After each duel you win, gain 400 LP."},
  "ls-charge":{unlock:5,name:"Charge of the Light Brigade",rarity:"uncommon",pool:["57774843"],art:94886282,triggers:[{on:"turnStart",cond:{is:"turn",n:1},ops:[{op:"mill",n:3},{op:"draw",n:1}]}],text:"On the first turn of each duel, send the top 3 cards of your deck to the Graveyard and draw 1 card."},
  "ls-judg":{unlock:4,name:"Judgment Dragon",rarity:"rare",pool:["57774843"],art:57774843,triggers:[{on:"turnEnd",ops:[{op:"damage",flat:{per:"discard",n:40},target:"foes",noAttack:true}]}],text:"At the end of your turn, deal 40 damage to all enemies per card in your Graveyard."},
  "af-dancing":{name:"Dancing Fairy",rarity:"starter",art:90925163,triggers:[{on:"turnStart",ops:[{op:"heal",n:100,target:"self"}]},{on:"victory",ops:[{op:"heal",n:400,target:"self"}]}],text:"At the start of your turn, heal 100 LP. After each duel you win, gain 400 LP."},
  "af-light":{unlock:5,name:"Light of Intervention",rarity:"uncommon",pool:["25862681"],art:62867251,triggers:[{on:"healed",ops:[{op:"block",flat:100}]}],text:"Whenever you heal, gain 100 block."},
  "af-truesdale":{unlock:4,name:"Fairy King Truesdale",rarity:"rare",pool:["25862681"],art:45425051,triggers:[{on:"healed",ops:[{op:"damage",flat:150,target:"randomFoe",noAttack:true}]}],text:"Whenever you heal, deal 150 damage to a random enemy."},
  "dh-draw":{name:"Destiny Draw",rarity:"starter",art:45809008,triggers:[{on:"turnEnd",ops:[{op:"apply",power:"dhStrike",n:250,target:"self"}]},{on:"victory",ops:[{op:"heal",n:400,target:"self"}]}],text:"At the end of your turn, a 250 Destiny Strike is set to hit a random enemy at the start of your next turn. After each duel you win, gain 400 LP."},
  "dh-time":{unlock:5,name:"D - Time",rarity:"uncommon",pool:["17132130"],art:99075257,triggers:[{on:"combatStart",ops:[{op:"apply",power:"drawUp",n:2,target:"self"}]}],text:"At the start of each duel, draw 2 more cards on your first turn."},
  "dh-dread":{unlock:4,name:"Destiny HERO - Dreadmaster",rarity:"rare",pool:["17132130"],art:40591390,triggers:[{on:"combatStart",ops:[{op:"apply",power:"dhStrike",n:800,target:"self"}]}],text:"At the start of each duel, an 800 Destiny Strike hits a random enemy on your first turn."},
  "gb-editor":{name:"Gladiator Beast Tamer Editor",rarity:"starter",art:30864377,triggers:[{on:"cardPlayed",filter:{tag:"Gladiator"},ops:[{op:"block",flat:80}]},{on:"victory",ops:[{op:"heal",n:400,target:"self"}]}],text:"Whenever you play a Gladiator card, gain 80 block. After each duel you win, gain 400 LP."},
  "gb-chariot":{unlock:5,name:"Gladiator Beast War Chariot",rarity:"uncommon",pool:["27346636"],art:96216229,triggers:[{on:"cardPlayed",filter:{tag:"Gladiator"},every:3,ops:[{op:"draw",n:1}]}],text:"Every third Gladiator card you play draws 1 card."},
  "gb-gyzarus":{unlock:4,name:"Gladiator Beast Gyzarus",rarity:"rare",pool:["27346636"],art:48156348,triggers:[{on:"cardPlayed",filter:{tag:"Gladiator"},ops:[{op:"damage",flat:80,target:"randomFoe",noAttack:true}]}],text:"Whenever you play a Gladiator card, deal 80 damage to a random enemy."},
  "mo-tenacity":{name:"Tenacity of the Monarchs",rarity:"starter",art:33609262,triggers:[{on:"discarded",every:2,ops:[{op:"draw",n:1}]},{on:"victory",ops:[{op:"heal",n:400,target:"self"}]}],text:"Every second card you discard draws 1 card. After each duel you win, gain 400 LP."},
  "mo-return":{unlock:5,name:"Return of the Monarchs",rarity:"uncommon",pool:["9748752"],art:61466310,triggers:[{on:"combatStart",ops:[{op:"randomCard",n:1,filter:{tag:"Monarch"}}]}],text:"At the start of each duel, add a random Monarch to your hand."},
  "mo-ehther":{unlock:4,name:"Ehther the Heavenly Monarch",rarity:"rare",pool:["9748752"],art:96570609,triggers:[{on:"discarded",ops:[{op:"damage",flat:150,target:"randomFoe",noAttack:true}]}],text:"Whenever you discard a card, deal 150 damage to a random enemy."},
  "en-citadel":{name:"Magical Citadel of Endymion",rarity:"starter",art:39910367,triggers:[{on:"combatStart",ops:[{op:"apply",power:"spellc",n:3,target:"self"}]},{on:"victory",ops:[{op:"heal",n:400,target:"self"}]}],text:"At the start of each duel, gain 3 Spell Counters. After each duel you win, gain 400 LP."},
  "en-exemplar":{unlock:5,name:"Magical Exemplar",rarity:"uncommon",pool:["40732515"],art:6061630,triggers:[{on:"spellPlayed",cond:{is:"chance",p:0.5},ops:[{op:"apply",power:"spellc",n:1,target:"self"}]}],text:"Whenever you play a Spell, 50% chance to gain 1 Spell Counter."},
  "en-arcanite":{unlock:4,name:"Arcanite Magician",rarity:"rare",pool:["40732515"],art:31924889,triggers:[{on:"turnEnd",cond:{is:"has",who:"self",power:"spellc",min:5},ops:[{op:"damage",flat:500,target:"foes",noAttack:true}]}],text:"At the end of your turn, if you have 5+ Spell Counters, deal 500 damage to all enemies."},
  "ss-engage":{name:"Sky Striker Mobilize - Engage!",rarity:"starter",art:63166095,triggers:[{on:"turnEnd",cond:{is:"handSize",max:0},ops:[{op:"block",flat:250}]},{on:"victory",ops:[{op:"heal",n:400,target:"self"}]}],text:"At the end of your turn, if your hand is empty, gain 250 block. After each duel you win, gain 400 LP."},
  "ss-zero":{unlock:5,name:"Sky Striker Airspace - Area Zero",rarity:"uncommon",pool:["26077387"],art:50005218,triggers:[{on:"turnEnd",cond:{is:"handSize",max:0},ops:[{op:"apply",power:"drawUp",n:1,target:"self"}]}],text:"At the end of your turn, if your hand is empty, draw 1 more card next turn."},
  "ss-hercules":{unlock:4,name:"Sky Striker Mecharmory - Hercules Base",rarity:"rare",pool:["26077387"],art:97616504,triggers:[{on:"cardPlayed",cond:{is:"handSize",max:2},ops:[{op:"damage",flat:100,target:"randomFoe",noAttack:true}]}],text:"Whenever you play a card with 2 or fewer cards in hand, deal 100 damage to a random enemy."}
 },

 // ---- Enemies. moves: {key:{name, ops}}; ai: cycle (in order, random start) or random (weights), maxRepeat, lowLp. ----
 enemies:{
  5053103:{lp:[4200,4600],moves:{a:{ops:[{op:'damage',pct:.65,target:'target'}]},b:{ops:[{op:'damage',pct:.5,target:'target'}]},c:{name:'Charge',ops:[{op:'atk',n:300,target:'self'}]}},ai:{mode:'cycle',order:['a','b','c']}},
  91152256:{lp:[3800,4200],moves:{a:{ops:[{op:'damage',pct:.7,target:'target'}]},b:{ops:[{op:'block',pct:.6}]},c:{ops:[{op:'damage',pct:.4,times:2,target:'target'}]}},ai:{mode:'cycle',order:['a','b','c']}},
  15303296:{lp:[2200,2600],moves:{a:{ops:[{op:'damage',pct:.75,target:'target'}]},b:{ops:[{op:'damage',pct:.5,target:'target'},{op:'apply',power:'weak',n:1,target:'target'}]}},ai:{mode:'cycle',order:['a','b']}},
  54652250:{lp:[1700,1900],moves:{a:{ops:[{op:'damage',pct:1.5,target:'target'}]},b:{ops:[{op:'block',pct:1}]},c:{ops:[{op:'damage',pct:1.2,target:'target'}]}},ai:{mode:'cycle',order:['a','b','c']}},
  41392891:{lp:[3800,4200],moves:{a:{name:'Hex',ops:[{op:'apply',power:'vuln',n:2,target:'target'}]},b:{ops:[{op:'damage',pct:.8,target:'target'}]},c:{ops:[{op:'damage',pct:.65,target:'target'}]}},ai:{mode:'cycle',order:['a','b','c']}},
  13039848:{lp:[5300,5700],powers:{metallicize:100},moves:{a:{ops:[{op:'block',pct:.4}]},b:{ops:[{op:'damage',pct:.85,target:'target'}]},c:{ops:[{op:'block',pct:.35}]}},ai:{mode:'cycle',order:['a','b','c']}},
  70781052:{lp:[6800,7200],moves:{a:{ops:[{op:'damage',pct:.55,target:'target'}]},b:{ops:[{op:'damage',pct:.4,target:'target'},{op:'apply',power:'weak',n:2,target:'target'}]},c:{ops:[{op:'damage',pct:.3,times:3,target:'target'}]}},ai:{mode:'cycle',order:['a','b','c']}},
  68516705:{lp:[4400,4800],moves:{a:{ops:[{op:'damage',pct:.9,target:'target'}]},b:{ops:[{op:'damage',pct:.45,times:2,target:'target'}]}},ai:{mode:'random',maxRepeat:2}},
  5818798:{lp:[3600,4000],moves:{a:{name:'Roar',ops:[{op:'atk',n:300,target:'self'}]},b:{ops:[{op:'damage',pct:.8,target:'target'}]}},ai:{mode:'cycle',order:['a','b']}},
  28546905:{lp:[4800,5200],moves:{a:{ops:[{op:'block',pct:.3},{op:'addCard',card:'13945283',n:2,to:'discard',target:'target'}]},b:{name:'Hex',ops:[{op:'apply',power:'weak',n:2,target:'target'}]},c:{ops:[{op:'damage',pct:1,target:'target'}]}},ai:{mode:'cycle',order:['a','b','c']}},
  6368038:{lp:[9800,10200],moves:{a:{ops:[{op:'damage',pct:.6,target:'target'}]},b:{name:'Gallop',ops:[{op:'atk',n:400,target:'self'}]},c:{ops:[{op:'damage',pct:.4,times:2,target:'target'}]}},ai:{mode:'cycle',order:['a','b','c']}},
  4796100:{lp:[8800,9200],moves:{a:{ops:[{op:'damage',pct:.8,target:'target'}]},b:{ops:[{op:'damage',pct:.45,target:'target'},{op:'apply',power:'vuln',n:2,target:'target'}]},c:{ops:[{op:'block',pct:.5}]}},ai:{mode:'cycle',order:['a','b','c']}},
  50005633:{lp:[8300,8700],powers:{fury:100},moves:{a:{name:'Sharpen',ops:[{op:'atk',n:500,target:'self'}]},b:{ops:[{op:'damage',pct:.8,target:'target'}]},c:{ops:[{op:'damage',pct:.8,target:'target'}]}},ai:{mode:'cycle',order:['a','b','c']}},
  30208479:{lp:[20000,20000],boss:true,powers:{artifact:1},moves:{
   a:{name:'Chaos Hex',ops:[{op:'damage',pct:.3,target:'target'},{op:'apply',power:'vuln',n:2,target:'target'}]},
   b:{ops:[{op:'damage',pct:.35,times:2,target:'target'}]},
   c:{ops:[{op:'block',pct:.4},{op:'addCard',card:'84970821',n:1,to:'discard',target:'target'}]},
   d:{ops:[{op:'damage',pct:.7,target:'target'}]},
   e:{name:'Black Chaos',ops:[{op:'atk',n:500,target:'self'}]}},ai:{mode:'cycle',order:['a','b','c','d','e'],first:'a'}},
  // Part 2 (user, 2026-12-08): heroes up to Eternity Code, later staples and opponents.
  42941100:{lp:[1300,1500],moves:{a:{ops:[{op:"damage",pct:0.9,target:"target"}]},b:{ops:[{op:"block",pct:1}]},c:{ops:[{op:"addCard",card:"13945283",n:1,to:"discard",target:"target"}],name:"Ojama Delta"}},ai:{mode:"cycle",order:["a","b","c"]}},
  12482652:{lp:[1300,1500],moves:{a:{ops:[{op:"damage",pct:0.9,target:"target"}]},b:{ops:[{op:"apply",power:"weak",n:1,target:"target"}],name:"Ojama Hex"}},ai:{mode:"cycle",order:["b","a"]}},
  79335209:{lp:[1300,1500],moves:{a:{ops:[{op:"damage",pct:1,target:"target"}]},b:{ops:[{op:"block",pct:1}]}},ai:{mode:"cycle",order:["a","b"]}},
  27288416:{lp:[1700,1900],moves:{a:{ops:[{op:"damage",pct:1.6,target:"target"}]},b:{ops:[{op:"atk",n:150,target:"self"}],name:"Mokey Mokey Smackdown"}},ai:{mode:"cycle",order:["b","a"]}},
  78868776:{lp:[3900,4300],moves:{a:{ops:[{op:"damage",pct:0.4,target:"target",times:2}]},b:{ops:[{op:"atk",n:250,target:"self"}],name:"Gladiator Rejection"},c:{ops:[{op:"damage",pct:0.6,target:"target"}]}},ai:{mode:"cycle",order:["a","b","c"]}},
  78658564:{lp:[3600,4000],moves:{a:{ops:[{op:"damage",pct:0.75,target:"target"}]},b:{ops:[{op:"block",pct:0.2}],name:"Resting"}},ai:{mode:"cycle",order:["a","b"]}},
  83104731:{lp:[5600,6000],atk:2400,powers:{metallicize:100},moves:{a:{ops:[{op:"damage",pct:0.45,target:"target"}]},b:{ops:[{op:"block",pct:0.3}]},c:{ops:[{op:"damage",pct:0.3,target:"target",times:2}]}},ai:{mode:"cycle",order:["a","b","c"]}},
  65192027:{lp:[5000,5400],atk:2400,powers:{ritual:100},moves:{a:{ops:[{op:"damage",pct:0.4,target:"target"}]},b:{ops:[{op:"damage",pct:0.25,target:"target",times:2}]},c:{ops:[{op:"atk",n:300,target:"self"}],name:"Dark Armed"}},ai:{mode:"cycle",order:["a","b","c"]}},
  48156348:{lp:[4000,4400],moves:{a:{ops:[{op:"damage",pct:0.35,target:"target",times:2}]},b:{ops:[{op:"removePower",power:"buffs",target:"target"},{op:"damage",pct:0.3,target:"target"}],name:"Gyzarus Tag"}},ai:{mode:"cycle",order:["a","b"]}},
  41470137:{lp:[3000,3400],moves:{a:{ops:[{op:"damage",pct:0.6,target:"target"}]},b:{ops:[{op:"apply",power:"vuln",n:1,target:"target"}]}},ai:{mode:"cycle",order:["a","b"]}},
  46772449:{lp:[5000,5400],moves:{a:{ops:[{op:"removePower",power:"buffs",target:"target"},{op:"apply",power:"weak",n:1,target:"target"}],name:"Exciton Wipe"},b:{ops:[{op:"damage",pct:0.6,target:"target"}]},c:{ops:[{op:"damage",pct:0.45,target:"target"}]}},ai:{mode:"cycle",order:["a","b","c"]}},
  2009101:{lp:[2600,3000],moves:{a:{ops:[{op:"apply",power:"weak",n:2,target:"target"}],name:"Whirlwind"},b:{ops:[{op:"damage",pct:0.8,target:"target"}]}},ai:{mode:"cycle",order:["a","b"]}},
  49003716:{lp:[3200,3600],moves:{a:{ops:[{op:"damage",pct:0.6,target:"target"}]},b:{ops:[{op:"damage",pct:0.4,target:"target",times:2}]}},ai:{mode:"cycle",order:["a","b"]}},
  44330098:{lp:[8000,8400],moves:{a:{ops:[{op:"damage",pct:0.5,target:"target"}]},b:{ops:[{op:"block",pct:0.4},{op:"apply",power:"thorns",n:150,target:"self"}],name:"Emissary"},c:{ops:[{op:"damage",pct:0.35,target:"target",times:2}]}},ai:{mode:"cycle",order:["a","b","c"]}},
  51788412:{lp:[8600,9000],atk:2600,powers:{artifact:1,metallicize:120},moves:{a:{ops:[{op:"damage",pct:0.25,target:"target",times:3}]},b:{ops:[{op:"block",pct:0.25}]},c:{ops:[{op:"damage",pct:0.55,target:"target"}]}},ai:{mode:"cycle",order:["a","b","c"]}},
  52687916:{lp:[8000,8400],atk:2300,moves:{a:{ops:[{op:"apply",power:"frail",n:2,target:"target"},{op:"apply",power:"weak",n:1,target:"target"}],name:"Banishing Glacier"},b:{ops:[{op:"damage",pct:0.3,target:"target",times:3}]},c:{ops:[{op:"damage",pct:0.55,target:"target"}]}},ai:{mode:"cycle",order:["a","b","c"]}},
  32646477:{lp:[7800,8200],atk:2400,moves:{a:{ops:[{op:"loseLp",n:500,target:"target"}],name:"Strike Barrage"},b:{ops:[{op:"damage",pct:0.6,target:"target"}]},c:{ops:[{op:"apply",power:"burn",n:400,target:"target"}],name:"Flames"}},ai:{mode:"cycle",order:["a","b","c"]}},
  13331639:{lp:[21000,21000],atk:3000,boss:true,powers:{artifact:1},moves:{a:{ops:[{op:"damage",pct:0.25,target:"target"},{op:"apply",power:"vuln",n:2,target:"target"}],name:"Supreme Pendulum"},b:{ops:[{op:"damage",pct:0.2,target:"target",times:3}]},c:{ops:[{op:"removePower",power:"buffs",target:"target"},{op:"block",pct:0.35}],name:"Supreme Wrath"},d:{ops:[{op:"damage",pct:0.45,target:"target"}]},e:{ops:[{op:"atk",n:400,target:"self"}],name:"Four Dimensions"}},ai:{mode:"cycle",order:["a","b","c","d","e"],first:"a"}},
  43378048:{lp:[20000,20000],atk:2800,boss:true,powers:{artifact:1},moves:{a:{ops:[{op:"damage",pct:0.3,target:"target"}]},b:{ops:[{op:"block",pct:0.4},{op:"apply",power:"thorns",n:200,target:"self"}],name:"Phantasmal"},c:{ops:[{op:"damage",pct:0.22,target:"target",times:3}]},d:{ops:[{op:"atk",n:500,target:"self"}],name:"Chaos Rage"}},ai:{mode:"cycle",order:["a","b","c","d"]}},
  99267150:{lp:[19000,19000],atk:3000,boss:true,powers:{artifact:2},moves:{a:{ops:[{op:"damage",pct:0.15,target:"target",times:5}],name:"Five Breaths"},b:{ops:[{op:"apply",power:"weak",n:2,target:"target"},{op:"apply",power:"frail",n:2,target:"target"}],name:"Elemental Roar"},c:{ops:[{op:"damage",pct:0.55,target:"target"}]},d:{ops:[{op:"block",pct:0.5}]}},ai:{mode:"cycle",order:["a","b","c","d"]}}
 },

 // ---- Encounters: who you meet. tier: easy (floors 1-5), hard (6+), elite, boss. ----
 encounters:{
  ox:{tier:'easy',enemies:['5053103']},guardian:{tier:'easy',enemies:['91152256']},kishin:{tier:'easy',enemies:['15303296','15303296']},
  bugs:{tier:'easy',enemies:['54652250','54652250','54652250']},imp:{tier:'easy',enemies:['41392891']},
  skull:{tier:'hard',enemies:['70781052']},beasts:{tier:'hard',enemies:['68516705','5818798']},stone:{tier:'hard',enemies:['13039848','15303296']},
  mage:{tier:'hard',enemies:['28546905','54652250']},
  gaia:{tier:'elite',enemies:['6368038']},chimera:{tier:'elite',enemies:['4796100']},sword:{tier:'elite',enemies:['50005633']},
  chaos:{tier:'boss',enemies:['30208479']},
  // Part 2 (user, 2026-12-08): heroes up to Eternity Code, later staples and opponents.
  ojamas:{tier:"easy",enemies:["42941100","12482652","79335209"]},
  mokey:{tier:"easy",enemies:["27288416","27288416"]},
  laquari:{tier:"easy",enemies:["78868776"]},
  goblins:{tier:"easy",enemies:["78658564"]},
  golem:{tier:"hard",enemies:["83104731"]},
  darkarmed:{tier:"hard",enemies:["65192027"]},
  gladiators:{tier:"hard",enemies:["48156348","41470137"]},
  exciton:{tier:"hard",enemies:["46772449"]},
  blackwings:{tier:"hard",enemies:["2009101","49003716"]},
  gorz:{tier:"elite",enemies:["44330098"]},
  chaosgiant:{tier:"elite",enemies:["51788412"]},
  trishula:{tier:"elite",enemies:["52687916"]},
  strikefighter:{tier:"elite",enemies:["32646477"]},
  zarc:{tier:"boss",enemies:["13331639"]},
  armityle:{tier:"boss",enemies:["43378048"]},
  fivehead:{tier:"boss",enemies:["99267150"]}
 },

 // ---- Heroes ----
 heroes:{
  46986414:{name:'Dark Magician',order:1,text:'Spells and Traps. Raise ATK and cast big Spells.',lp:8000,atk:2500,def:2100,energy:3,draw:5,relic:'7084129',
   deck:['2314238','2314238','2314238','2314238','2314238','82404868','82404868','82404868','82404868','63391643']},
  76812113:{name:"Harpie Lady",order:2,lp:8000,atk:2100,def:1800,energy:3,draw:5,relic:'34100324',text:'Many small hits. Bonus damage per hit (Follow Wind) adds up fast.',
   deck:['91932350','91932350','91932350','91932350','91932350','54415063','54415063','54415063','54415063','27927359']},
  40640057:{name:"Kuriboh",order:3,lp:7500,atk:1600,def:2600,energy:3,draw:5,relic:'kuri-marshmallon',text:'Tiny but sturdy. Block that lasts, Kuriboh Tokens and damage from your own block.',
   deck:['kuri-tackle','kuri-tackle','kuri-tackle','kuri-tackle','kuri-tackle','25880422','25880422','25880422','25880422','40703222']},
  33396948:{name:"Exodia the Forbidden One",order:4,lp:7500,atk:2000,def:2000,energy:3,draw:5,relic:'ex-head',text:'Draw and keep cards. Hold all four Forbidden One limbs at the same time to win the duel at once.',
   deck:['2468169','2468169','2468169','2468169','2468169','97809599','97809599','97809599','97809599','70903634']},
  45231177:{name:"Flame Swordsman",order:5,lp:8500,atk:2600,def:1800,energy:3,draw:5,relic:'34460851',text:'Burning, direct LP damage and ATK boosts that make every strike hit harder.',
   deck:['44287299','44287299','44287299','44287299','44287299','52097679','52097679','52097679','52097679','46130346']},
  3643300:{name:"The Legendary Fisherman",order:6,lp:8000,atk:2300,def:2000,energy:3,draw:5,relic:'295517',text:'Fights from Umi: it adds damage to every hit and block each turn, and many cards do more while you have it.',
   deck:['95614612','95614612','95614612','95614612','95614612','85448931','85448931','85448931','85448931','17444133']},
  77585513:{name:"Jinzo",order:7,lp:8500,atk:2600,def:1900,energy:3,draw:5,relic:'jz-seven',text:'The trap destroyer. Strips enemy buffs, hits LP directly and overclocks with machines.',
   deck:['39978267','39978267','39978267','39978267','39978267','63224564','63224564','63224564','63224564','32809211']},
  // Part 2 (user, 2026-12-08): heroes up to Eternity Code, later staples and opponents.
  89631139:{name:"Blue-Eyes White Dragon",order:8,unlockRuns:1,lp:8500,atk:3000,relic:"be-kaibaman",text:"Raw power. Few but huge attacks, ways to pay for expensive cards and the Ultimate Dragon.",deck:["79814787","79814787","79814787","79814787","79814787","72855441","72855441","72855441","72855441","17655904"],def:2500,energy:3,draw:5},
  74677422:{name:"Red-Eyes Black Dragon",order:9,unlockRuns:2,lp:8500,atk:2400,relic:"re-dice",text:"Potential. Coin flips that pay off big, direct LP damage and dragons back from the Graveyard.",deck:["36262024","36262024","36262024","36262024","36262024","67300516","67300516","67300516","67300516","71625222"],def:2000,energy:3,draw:5},
  89943723:{name:"Elemental HERO Neos",order:10,unlockRuns:3,lp:8000,atk:2500,relic:"ne-space",text:"Fusion. Polymerization and its friends add HERO Fusion cards: Flame Wingman, Thunder Giant, Shining Flare Wingman and more.",deck:["21844576","21844576","21844576","21844576","21844576","84327329","84327329","84327329","84327329","24094653"],def:2000,energy:3,draw:5},
  70095154:{name:"Cyber Dragon",order:11,unlockRuns:4,lp:8000,atk:2300,relic:"cd-nachster",text:"Chains. Cheap Cyber cards, and finishers that deal more for every card you played this turn.",deck:["23893227","23893227","23893227","23893227","23893227","56364287","56364287","56364287","56364287","5373478"],def:1800,energy:3,draw:5},
  44508094:{name:"Stardust Dragon",order:12,unlockRuns:5,lp:8500,atk:2500,relic:"sd-xiaolong",art:44508094,text:"Synchro. Tuners cost 0 and stay in your hand; Synchro cards deal more for every Tuner you hold, and traps negate attacks.",deck:["9365703","9365703","9365703","9365703","9365703","23571046","23571046","23571046","23571046","63977008"],def:2000,energy:3,draw:5},
  84013237:{name:"Number 39: Utopia",order:13,unlockRuns:6,lp:8500,atk:2500,relic:"ut-territory",text:"Xyz. Gain Overlay Units, then use them up for double hits, debuffs and Utopia the Lightning.",deck:["26082117","26082117","26082117","26082117","26082117","25259669","25259669","25259669","25259669","62476815"],def:2000,energy:3,draw:5},
  16178681:{name:"Odd-Eyes Pendulum Dragon",order:14,unlockRuns:7,lp:8500,atk:2500,relic:"oe-joker",art:16178681,text:"Pendulum and show. Cards swing back from the Graveyard, Performapals earn coins and the Odd-Eyes dragons hit twice.",deck:["15452043","15452043","15452043","15452043","15452043","41440148","41440148","41440148","41440148","2099841"],def:2000,energy:3,draw:5},
  1861629:{name:"Decode Talker",order:15,unlockRuns:8,lp:8500,atk:2400,relic:"dt-universe",text:"Link. Cheap cards banish themselves as Link Material; Link monsters hit harder for every banished card.",deck:["36211150","36211150","36211150","36211150","36211150","645087","645087","645087","645087","98978921"],def:2000,energy:3,draw:5},
  // Part 3 (user, 2026-12-08): eight more heroes from the iconic-monsters list.
  38033121:{name:"Dark Magician Girl",order:16,unlockRuns:9,lp:8500,atk:2200,relic:"dg-robe",text:"Charm. Weaken and expose the enemy; her attacks deal more for every debuff on the target.",deck:["80304126","80304126","80304126","80304126","80304126","56132807","56132807","56132807","56132807","82627406"],def:1900,energy:3,draw:5},
  5405694:{name:"Black Luster Soldier",order:17,unlockRuns:10,lp:9000,atk:2800,relic:"bl-ritual",text:"Ritual. Banish cards from your hand to call Black Luster Soldier, the Envoy of the Beginning or the Super Soldier.",deck:["8910971","8910971","8910971","8910971","8910971","95360850","95360850","95360850","95360850","55761792"],def:2400,energy:3,draw:5},
  78371393:{name:"Yubel",order:18,unlockRuns:11,lp:9000,atk:2300,relic:"yu-yubel",text:"Pain. Pay your own LP, reflect attacks back, and deal more damage the more LP you are missing.",deck:["53982768","53982768","53982768","53982768","53982768","53239672","53239672","53239672","53239672","24874630"],def:2100,energy:3,draw:5},
  79856792:{name:"Rainbow Dragon",order:19,unlockRuns:12,lp:8500,atk:2400,relic:"rb-path",text:"Crystal Beasts. Each one leaves a Crystal that gives block every turn; Rainbow cards turn the Crystals into damage.",deck:["7093411","7093411","7093411","7093411","7093411","68215963","68215963","68215963","68215963","32710364"],def:2400,energy:3,draw:5},
  70902743:{name:"Red Dragon Archfiend",order:20,unlockRuns:13,lp:8500,atk:2800,relic:"rd-resonator",text:"Absolute Powerforce. Break enemy block, hit every enemy at once, and keep Resonators (Tuners) in hand.",deck:["14886469","14886469","14886469","14886469","14886469","72318602","72318602","72318602","72318602","40975574"],def:1800,energy:3,draw:5},
  73580471:{name:"Black Rose Dragon",order:21,unlockRuns:14,lp:8000,atk:2400,relic:"br-verger",text:"Thorns and poison. Poison every enemy and let it grow; roses heal you while the garden does the work.",deck:["44125452","44125452","44125452","44125452","44125452","25090294","25090294","25090294","25090294","85431040"],def:1800,energy:3,draw:5},
  93717133:{name:"Galaxy-Eyes Photon Dragon",order:22,unlockRuns:15,lp:8000,atk:2600,relic:"ge-expedition",text:"Photon. Store energy for your next turn, then pour it into X cards like Galaxy-Eyes Tachyon Dragon.",deck:["65367484","65367484","65367484","65367484","65367484","43147039","43147039","43147039","43147039","46659709"],def:2100,energy:3,draw:5},
  16195942:{name:"Dark Rebellion Xyz Dragon",order:23,unlockRuns:16,lp:8000,atk:2500,relic:"dr-cloak",text:"The Phantom Knights. Set many traps; your attacks grow with every Set trap, and Dark Rebellion drains the enemy ATK.",deck:["36426778","36426778","36426778","36426778","36426778","99315585","99315585","99315585","99315585","25542642"],def:2000,energy:3,draw:5},
  // Part 4 (user, 2026-12-08): eight more heroes, each with a mechanic the others lack.
  59464593:{name:"Armed Dragon LV10",order:24,unlockRuns:17,lp:8500,atk:2600,relic:"ad-levelup",text:"Level up. LV cards banish themselves and put their next level in your Graveyard: Armed Dragon LV3 grows into LV10.",deck:["47507260","47507260","47507260","47507260","47507260","1995985","1995985","1995985","1995985","980973"],def:2000,energy:3,draw:5},
  57774843:{name:"Judgment Dragon",order:25,unlockRuns:18,lp:9000,atk:3000,relic:"ls-lumina",text:"Lightsworn. Send cards from your own deck to the Graveyard; your attacks grow with every card there.",deck:["59019082","59019082","59019082","59019082","59019082","44178886","44178886","44178886","44178886","95503687"],def:2600,energy:3,draw:5},
  25862681:{name:"Ancient Fairy Dragon",order:26,unlockRuns:19,lp:7500,atk:2100,relic:"af-dancing",text:"LP gain. Heal every turn; fairies turn each heal into block and damage.",deck:["95956346","95956346","95956346","95956346","95956346","15025844","15025844","15025844","15025844","90925163"],def:1900,energy:3,draw:5},
  17132130:{name:"Destiny HERO - Dogma",order:27,unlockRuns:20,lp:8500,atk:2400,relic:"dh-draw",text:"Destiny. Your cards plant Destiny Strikes that hit at the start of your next turn, and draw extra cards next turn.",deck:["81866673","81866673","81866673","81866673","81866673","54749427","54749427","54749427","54749427","9411399"],def:2000,energy:3,draw:5},
  27346636:{name:"Gladiator Beast Heraklinos",order:28,unlockRuns:21,lp:9000,atk:2800,relic:"gb-editor",text:"Tag-out. Gladiator cards return to your hand after you play them and grow stronger every time.",deck:["78868776","78868776","78868776","78868776","78868776","4253484","4253484","4253484","4253484","41470137"],def:2200,energy:3,draw:5},
  9748752:{name:"Caius the Shadow Monarch",order:29,unlockRuns:22,lp:8500,atk:2400,relic:"mo-tenacity",text:"Tribute. Discard cards from your hand to fuel huge Monarch attacks.",deck:["59463312","59463312","59463312","59463312","59463312","95457011","95457011","95457011","95457011","60229110"],def:1900,energy:3,draw:5},
  40732515:{name:"Endymion, the Master Magician",order:30,unlockRuns:23,lp:8500,atk:2600,relic:"en-citadel",text:"Spell Counters. Your Spells collect counters; Endymion and Arcanite Magician spend them for huge damage.",deck:["91182675","91182675","91182675","91182675","91182675","9156135","9156135","9156135","9156135","75014062"],def:2200,energy:3,draw:5},
  26077387:{name:"Sky Striker Ace - Raye",order:31,unlockRuns:24,lp:7500,atk:2300,relic:"ss-engage",text:"Sky Strikers. Empty your hand fast: many cards get a bonus with 2 or fewer cards left in hand.",deck:["52340444","52340444","52340444","52340444","52340444","24010609","24010609","24010609","24010609","63166095"],def:1900,energy:3,draw:5}
 },

 // ---- Consumables (like potions): ops are duel ops; anywhere: also usable on the map; revive: saves you once at 0 LP. ----
 items:{
  38199696:{name:'Red Medicine',rarity:'common',anywhere:true,ops:[{op:'heal',pct:.2}]},
  20871001:{name:'Blue Medicine',rarity:'common',ops:[{op:'block',flat:1200}]},
  19523799:{name:'Ookazi Scroll',art:19523799,rarity:'common',ops:[{op:'loseLp',n:1200,target:'target'}]},
  89041555:{name:'Blast Held by a Tribute',rarity:'common',ops:[{op:'damage',flat:800,target:'foes',noAttack:true}]},
  22046459:{name:'Megamorph',rarity:'common',ops:[{op:'atk',n:500}]},
  38275183:{name:'Spell Shield Type-8',rarity:'common',ops:[{op:'def',n:500}]},
  57882509:{name:'Mask of Weakness',rarity:'common',ops:[{op:'apply',power:'weak',n:3,target:'target'}]},
  242146:{name:'Ballista of Rampart Smashing',rarity:'common',ops:[{op:'apply',power:'vuln',n:3,target:'target'}]},
  97439308:{name:'Chaos Greed',rarity:'common',ops:[{op:'draw',n:3}]},
  60682203:{name:'Cold Wave',rarity:'uncommon',ops:[{op:'energy',n:2}]},
  596051:{name:'Snake Fang',rarity:'uncommon',ops:[{op:'apply',power:'poison',n:900,target:'target'}]},
  74848038:{name:'Monster Reincarnation',rarity:'uncommon',ops:[{op:'fetch',from:'discard',n:2,choose:true}]},
  83011277:{name:'Mystic Tomato',rarity:'uncommon',ops:[{op:'discover',n:3,costZero:true}]},
  53046408:{name:'Emergency Provisions',rarity:'uncommon',anywhere:true,ops:[{op:'maxLp',n:500}]},
  11868825:{name:"Goblin's Secret Remedy",rarity:'uncommon',ops:[{op:'apply',power:'regen',n:600,target:'self'}]},
  12923641:{name:'Swords of Concealing Light',rarity:'rare',ops:[{op:'apply',power:'ghost',n:1,target:'self'}]},
  29549364:{name:'Mask of Restrict',rarity:'rare',ops:[{op:'apply',power:'bound',n:1,target:'target'}]},
  15025844:{name:'Mystical Elf',rarity:'rare',revive:.3,reviveOnly:true,ops:[]},
  425934:{name:'Goblin of Greed',rarity:'rare',ops:[{op:'item',n:3}]},
  // Part 2 (user, 2026-12-08): heroes up to Eternity Code, later staples and opponents.
  "it-upstart":{name:"Upstart Goblin",rarity:"common",art:70368879,ops:[{op:"draw",n:2}]},
  "it-veiler":{name:"Effect Veiler",rarity:"common",art:97268402,ops:[{op:"removePower",power:"buffs",target:"target"},{op:"apply",power:"weak",n:2,target:"target"}]},
  "it-lance":{name:"Forbidden Lance",rarity:"common",art:27243130,ops:[{op:"apply",power:"vuln",n:2,target:"target"},{op:"removePower",power:"buffs",target:"target"}]},
  "it-called":{name:"Called by the Grave",rarity:"common",art:24224830,ops:[{op:"fetch",from:"discard",n:2,choose:true}]},
  37812118:{name:"Cup of Ace",rarity:"common",anywhere:false,ops:[{op:"if",cond:{is:"chance",p:0.5},ops:[{op:"heal",n:1200,target:"self"}],else:[{op:"heal",n:300,target:"self"}]}]},
  "it-instant":{name:"Instant Fusion",rarity:"uncommon",art:1845204,ops:[{op:"randomCard",n:1,costZero:true},{op:"draw",n:1}]},
  27770341:{name:"Super Rejuvenation",rarity:"uncommon",ops:[{op:"draw",n:{per:"enemies",n:1}},{op:"energy",n:1}]},
  "it-imperm":{name:"Infinite Impermanence",rarity:"uncommon",art:10045474,ops:[{op:"apply",power:"bound",n:1,target:"target"}]},
  "it-ash":{name:"Ash Blossom & Joyous Spring",rarity:"rare",art:14558127,ops:[{op:"negateTurn"}]},
  68401546:{name:"Fairy's Gift",rarity:"uncommon",anywhere:true,ops:[{op:"maxLp",n:300},{op:"heal",n:600,target:"self"}]}
 },

 // ---- "?" events. Options run run-level ops: coins, heal, loseLp, maxLp, atk, def, relic, card, removeCard, upgradeCard, addCurse, fight. ----
 events:{
  charity:{name:'Graceful Charity',art:79571449,text:'A kind duelist offers coins for nothing.',options:[{label:'Take 120 coins',ops:[{op:'coins',n:120}]}]},
  keto:{name:'Dian Keto the Cure Master',art:84257639,text:'A healer offers her help, for a price.',options:[{label:'Heal 2000 LP (60 coins)',need:{coins:60},ops:[{op:'coins',n:-60},{op:'heal',n:2000}]},{label:'Leave',ops:[]}]},
  box:{name:'Mystic Box',art:25774450,text:'Something waits inside the box. It will hurt to find out what.',options:[{label:'Open it: pay 1200 LP, gain a relic',ops:[{op:'loseLp',n:1200},{op:'relic'}]},{label:'Leave',ops:[]}]},
  sanctity:{name:'Card of Sanctity',art:42664989,text:'Fresh cards fall from the sky.',options:[{label:'Choose a card',ops:[{op:'card'}]},{label:'Take 60 coins instead',ops:[{op:'coins',n:60}]}]},
  reborn:{name:'Monster Reborn',art:83764718,text:'A fallen monster offers its strength.',options:[{label:'Max LP +800',ops:[{op:'maxLp',n:800}]},{label:'ATK +150 for the climb',ops:[{op:'atk',n:150}]}]},
  darkness:{name:'Darkness Approaches',art:80168720,text:'A shadow offers forbidden knowledge.',options:[{label:'Upgrade 2 random cards, take a Curse of Darkness',ops:[{op:'upgradeCard',random:2},{op:'addCard',card:'84970821'}]},{label:'Remove a card (500 LP)',ops:[{op:'loseLp',n:500},{op:'removeCard'}]},{label:'Leave',ops:[]}]},
  lamp:{name:'La Jinn the Mystical Genie',art:97590747,text:'A genie rises from a lamp and offers you its wares.',options:[{label:'Take 2 consumables',ops:[{op:'item',n:2}]},{label:'Buy a rare wish: 80 coins, gain a relic',need:{coins:80},ops:[{op:'coins',n:-80},{op:'relic'}]},{label:'Leave',ops:[]}]},
  // Part 2 (user, 2026-12-08): heroes up to Eternity Code, later staples and opponents.
  blessing:{name:"Fairy's Gift",art:68401546,start:true,text:"A fairy greets you at the foot of the tower and offers one gift for the climb ahead.",options:[{label:"Max LP +800",ops:[{op:"maxLp",n:800}]},{label:"Choose a card",ops:[{op:"card"}]},{label:"Gain 2 consumables and 50 coins",ops:[{op:"item",n:2},{op:"coins",n:50}]},{label:"Remove a card from your deck",ops:[{op:"removeCard"}]},{label:"Lose 1000 max LP, gain a random relic",ops:[{op:"maxLp",n:-1000},{op:"relic"}]}]}
 }
};

// Part 6 (user, 2026-12-09: "Each character should have multiple unique core mechanics the characters are built
// around. Dark Magician could keep Dark Magic built up and weakening by Illusion, Harpie Lady could build around the
// number of hits and evasion"). Replaces Part 5's one generic stack per hero. Each hero lists its mechanics (name,
// explanation, the cards built around it); climb-ui.js shows them on the hero page. Six heroes that were mostly raw
// stats get new mechanics and reworked cards here; the others already revolve around their own and are only named.
{
 const C=DEFAULT_CONTENT,T='target',S='self';
 const dmg=(pct,x={})=>({op:'damage',pct,target:T,...x}),blk=(pct,x={})=>({op:'block',pct,...x});
 const give=(power,n,target=S)=>({op:'apply',power,n,target}),draw=n=>({op:'draw',n});
 const when=(cond,ops,els)=>({op:'if',cond,ops,...(els?{else:els}:{})});
 const theirs=(power,n,base=0)=>({base,n,per:'theirs',power}),own=(power,n,base=0)=>({base,n,per:'own',power});
 const hits=n=>({is:'hitsThisTurn',min:n}),noBlock={is:'noBlock',who:'target'};
 const card=(id,ops,up,extra={})=>{const d=C.cards[id];if(!d)return;d.ops=ops;d.up={...(d.up||{}),ops:up};Object.assign(d,extra)};
 const add=(id,ops,up)=>{const d=C.cards[id];if(!d)return;d.ops=[...(d.ops||[]),...ops];if(d.up)d.up={...d.up,ops:[...(d.up.ops||d.ops),...(up||ops)]}};
 const power=(id,p)=>{C.powers[id]=p};
 const hero=(id,text,mechanics)=>{const h=C.heroes[id];if(!h)return;if(text)h.text=text;h.mechanics=mechanics};

 // ---- Dark Magician: Dark Magic builds up, Illusion weakens, Spell chains ----
 power('darkMagic',{name:'Dark Magic',text:'Your attacks deal 50 more damage per stack. Spells build it; Diffusion Wave-Motion spends it all at once.',mods:{dealtFlatPerStack:50}});
 power('illusion',{name:'Illusion',debuff:true,decay:'turnEnd',text:'Deals 10% less damage per stack (at most 60% less). Loses 1 stack at the end of its turn.',mods:{dealtPctPerStack:-.1}});
 C.powers.circle={...C.powers.circle,text:'Draw 1 more card and gain 1 Dark Magic at the start of each turn per stack.',triggers:[{on:'turnStart',ops:[give('darkMagic','stacks')]}]};
 add('59514116',[give('darkMagic',1)],[give('darkMagic',2)]);                                   // Secrets of Dark Magic
 add('41735184',[give('darkMagic',1)],[give('darkMagic',2)]);   // Dark Magic Inheritance
 card('67775894',[give('darkMagic',2),draw(1)],[give('darkMagic',3),draw(1)],{keywords:{exhaust:true}});           // Wonder Wand
 add('99789342',[give('darkMagic',1)],[give('darkMagic',2)]); // Dark Magic Curtain
 card('87880531',[dmg(.55,{flat:own('darkMagic',150),target:'foes'}),{op:'removePower',power:'darkMagic',target:S}],[dmg(.65,{flat:own('darkMagic',200),target:'foes'}),{op:'removePower',power:'darkMagic',target:S}]); // Diffusion Wave-Motion
 card('73616671',[blk(.15),give('illusion',2,T),draw(1)],[blk(.2),give('illusion',3,T),draw(1)]);  // Illusion Magic
 card('81210420',[blk(.5),give('illusion',2,'attacker')],[blk(.6),give('illusion',3,'attacker')]);               // Magical Hats
 card('7922915',[give('illusion',3,'attacker'),blk(.25)],[give('illusion',4,'attacker'),blk(.3)]);               // Magician Navigation
 card('60709218',[blk(.35),give('illusion',2,'foes')],[blk(.4),give('illusion',3,'foes')]);                      // Bond Between Teacher and Student
 card('63391643',[dmg(.4,{flat:theirs('illusion',150)})],[dmg(.45,{flat:theirs('illusion',200)})]);             // Thousand Knives
 card('28553439',[dmg(.45,{flat:theirs('illusion',100)}),when({is:'killed'},[{op:'energy',n:2}])],[dmg(.55,{flat:theirs('illusion',120)}),when({is:'killed'},[{op:'energy',n:2}])]); // Magical Dimension
 hero('46986414','Dark Magic and Illusion. Spells build Dark Magic for stronger attacks; Illusion makes enemies hit weaker, and Thousand Knives punishes it.',[
  {name:'Dark Magic',power:'darkMagic',text:'Spells give Dark Magic: every attack deals 50 more per stack. Diffusion Wave-Motion spends it all for a huge hit on every enemy.',cards:['59514116','41735184','67775894','99789342','47222536','87880531']},
  {name:'Illusion',power:'illusion',text:'Illusion makes an enemy deal 10% less damage per stack. Thousand Knives and Magical Dimension deal more for every stack on the target.',cards:['73616671','81210420','7922915','60709218','63391643','28553439']},
  {name:'Spell chains',text:'Many cheap Spells in one turn: Rapid-Fire Magician and Skilled Dark Magician reward every third Spell.',cards:['2314238','49702428','75190122','spellbook-secrets']}]);

 // ---- Harpie Lady: count the hits, Feather Veil evasion ----
 power('featherVeil',{name:'Feather Veil',text:'Negates the next attack against you per stack.',mods:{shield:true}});
 card('52040216',[dmg(.3,{flat:{per:'hitsThisTurn',n:150}})],[dmg(.35,{flat:{per:'hitsThisTurn',n:200}})]);   // Harpie's Pet Dragon
 card('18144506',[{op:'removePower',power:'buffs',target:'foes'},dmg(.3,{flat:{per:'hitsThisTurn',n:100},target:'foes'})],[{op:'removePower',power:'buffs',target:'foes'},dmg(.35,{flat:{per:'hitsThisTurn',n:150},target:'foes'})]); // Harpie's Feather Duster
 card('45778932',[{op:'atk',n:300,temp:true},draw(1),when(hits(3),[give('featherVeil',1)])],[{op:'atk',n:500,temp:true},draw(1),when(hits(3),[give('featherVeil',1)])]); // Rising Air Current
 add('90219263',[when(hits(3),[give('featherVeil',1)])]); // Elegant Egotist
 card('80316585',[dmg(.15,{times:4}),when(hits(6),[give('featherVeil',1)])],[dmg(.17,{times:4}),when(hits(5),[give('featherVeil',1)])]); // Cyber Harpie Lady
 card('12181376',[give('featherVeil',1),{op:'atk',n:500,temp:true}],[give('featherVeil',1),{op:'atk',n:800,temp:true},draw(1)]); // Triangle Ecstasy Spark
 hero('76812113','Many hits and evasion. Every hit counts for the next card, and enough hits in a turn grow Feather Veils that negate attacks.',[
  {name:'Flurry',text:'Cheap multi-hit cards. Follow Wind adds damage to every hit, and Pet Dragon and Feather Duster grow with the hits you made this turn.',cards:['27927359','91932350','80316585','12206212','98252586','52040216','18144506']},
  {name:'Feather Veil',power:'featherVeil',text:'After 3 or more hits in a turn, several cards give a Feather Veil: it negates the next attack against you.',cards:['45778932','90219263','80316585','12181376','55608151']},
  {name:'Hunting Ground',text:'Every card you play hits a random enemy (Harpies\' Hunting Ground, Gust Fan).',cards:['75782277']}]);

 // ---- Flame Swordsman: Burning, Ignite, Spirit of Flames ----
 card('46918794',[{op:'loseLp',n:theirs('burn',2,300),target:T},{op:'removePower',power:'burn',target:T},{op:'loseLp',n:300,target:S}],[{op:'loseLp',n:theirs('burn',2,500),target:T},{op:'removePower',power:'burn',target:T},{op:'loseLp',n:300,target:S}]); // Tremendous Fire
 card('52684508',[dmg(.7,{flat:theirs('burn',1)})],[dmg(.8,{flat:theirs('burn',1.5)})]);                           // Inferno Fire Blast
 card('73134081',[dmg(.3),give('burn',300,T),when({is:'has',who:'target',power:'burn',min:600},[draw(1)])],[dmg(.35),give('burn',400,T),when({is:'has',who:'target',power:'burn',min:600},[draw(1)])]); // Final Flame
 hero('45231177','Burning, Ignite and rising ATK. Stack Burning, then cash it in at once; Spirit of Flames makes every strike stronger.',[
  {name:'Burning',power:'burn',text:'Burning makes the enemy lose its stacks as LP each turn, then fades by 100.',cards:['76103675','46130346','73134081','32268901','24294108']},
  {name:'Ignite',text:'Tremendous Fire turns all Burning on the enemy into twice that much LP loss at once; Inferno Fire Blast adds the Burning to its hit; Dragon\'s Gunfire pays off on a burning enemy.',cards:['46918794','52684508','55991637']},
  {name:'Spirit of Flames',power:'flames',text:'ATK that grows every turn and lasting ATK boosts, so every attack card hits harder.',cards:['13522325','37684215','18937875','61854111','70046172']}]);

 // ---- Jinzo: Trap breaker, Pierce, Overclock ----
 card('44203504',[dmg(.3),when(noBlock,[{op:'loseLp',n:400,target:T}])],[dmg(.35),when(noBlock,[{op:'loseLp',n:600,target:T}])]); // Robotic Knight
 card('48766543',[dmg(.55),when(noBlock,[give('vuln',2,T)])],[dmg(.65),when(noBlock,[give('vuln',2,T)])]);          // Cyber-Tech Alligator
 card('66362965',[dmg(.5),when(noBlock,[{op:'loseLp',n:700,target:T}],[give('vuln',1,T)])],[dmg(.55),when(noBlock,[{op:'loseLp',n:900,target:T}],[give('vuln',2,T)])]); // The Fiend Megacyber
 card('46700124',[give('machineKing',40),draw(1)],[give('machineKing',60),draw(1)]);                             // Machine King
 hero('77585513','Trap breaker, Pierce and Overclock. Strip enemy buffs and block, then hit LP directly; machines grow ATK with every card.',[
  {name:'Trap breaker',text:'Remove enemy buffs (Mystical Space Typhoon, Heavy Storm, Trap Jammer) and keep them off with Royal Decree.',cards:['5318639','60082869','19613556','19252988','51452091']},
  {name:'Pierce',text:'An enemy without block takes direct LP loss or Exposed from Jinzo #7, Robotic Knight, Cyber-Tech Alligator and The Fiend Megacyber.',cards:['32809211','44203504','48766543','66362965']},
  {name:'Overclock',power:'machineKing',text:'Perfect Machine King and Machine King give ATK for every card you play; Limiter Removal doubles down for one turn.',cards:['18891691','46700124','23171610','63995093']}]);

 // ---- Blue-Eyes: White Lightning (double hits), Dragons in the Graveyard ----
 power('whiteLightning',{name:'White Lightning',text:'Your next attack that gets through deals double damage (one per stack).',mods:{dealt:2},triggers:[{on:'hit',ops:[give('whiteLightning',-1)]}]});
 card('8240199',[blk(.2),give('whiteLightning',1)],[blk(.25),give('whiteLightning',1),draw(1)]);                // Sage with Eyes of Blue
 card('34627841',[give('whiteLightning',1),draw(1)],[give('whiteLightning',2),draw(1)],{keywords:{}});           // Kaibaman
 card('2783661',[draw(2),when({is:'handSize',max:4},[give('whiteLightning',1)])],[draw(3),when({is:'handSize',max:5},[give('whiteLightning',1)])]); // Majesty with Eyes of Blue
 hero('89631139','White Lightning and dragons from the Graveyard. Charge one huge strike to deal double, and bring your dragons back.',[
  {name:'White Lightning',power:'whiteLightning',text:'Sage, Kaibaman and Majesty charge White Lightning: your next attack deals double damage. Save it for Chaos MAX or Alternative White Dragon.',cards:['8240199','34627841','2783661','55410871','38517737']},
  {name:'Dragon Graveyard',text:'Silver\'s Cry and Return of the Dragon Lords bring cards back; Deep-Eyes grows with your Graveyard.',cards:['87025064','6853254','22804410']},
  {name:'Ultimate Dragon',text:'Dragon\'s Mirror adds Blue-Eyes Ultimate Dragon; Neo Blue-Eyes and Twin Burst hit several times.',cards:['71490127','56532353','2129638']}]);

 // ---- Red-Eyes: coin flips with Black Flame, dragons from the Graveyard ----
 power('blackFlame',{name:'Black Flame',text:'Your attacks deal 100 more damage per stack. Every failed coin flip gives 1.',mods:{dealtFlatPerStack:100}});
 card('71625222',[when({is:'chance',p:.5},[dmg(.6,{target:'foes'})],[{op:'loseLp',n:400,target:S},give('blackFlame',1)])],[when({is:'chance',p:.6},[dmg(.7,{target:'foes'})],[give('blackFlame',2)])]); // Time Wizard
 card('31733941',[when({is:'chance',p:.5},[dmg(.5)],[draw(1),give('blackFlame',1)])],[when({is:'chance',p:.5},[dmg(.6)],[draw(1),give('blackFlame',2)])]); // Red-Eyes Toon Dragon
 card('126218',[when({is:'chance',p:.5},[give('weak',2,'foes'),give('vuln',2,'foes')],[give('weak',1,'foes'),give('blackFlame',1)])],[when({is:'chance',p:.6},[give('weak',2,'foes'),give('vuln',2,'foes')],[give('weak',1,'foes'),give('blackFlame',2)])]); // Skull Dice
 card('21140872',[dmg(.35,{times:2,flat:own('blackFlame',100)})],[dmg(.4,{times:2,flat:own('blackFlame',120)})]); // Red-Eyes Slash Dragon
 hero('74677422','Coin flips and Black Flame. Wins pay off big; every lost flip leaves Black Flame that makes your attacks stronger.',[
  {name:'Coin flips',text:'Time Wizard, Toon Dragon and Skull Dice flip a coin: heads pays off big.',cards:['71625222','31733941','126218','6172122']},
  {name:'Black Flame',power:'blackFlame',text:'Tails is not wasted: it gives Black Flame, 100 more damage on every attack per stack. Red-Eyes Slash Dragon adds it twice more.',cards:['71625222','31733941','126218','21140872']},
  {name:'Dragon Graveyard',text:'Red-Eyes Darkness Dragon grows with your Graveyard; Darkness Metal Dragon and Red-Eyes Spirit bring cards back.',cards:['96561011','88264978','44397496']}]);

 // ---- The others already revolve around their own mechanics: named and explained ----
 const M={
  '40640057':[['Lasting block','Block that stays (Wall of Revealing Light) and grows every turn (Hallowed Life Barrier); Mirror Wall doubles it.',['17078030','88789641','22359980']],['Fluff strike','Marshmallon deals damage equal to your block; Sakuretsu Armor hits back when attacked.',['31305911','56120475']],['Kuriboh swarm','Kuriboh Tokens and Scapegoat negate attacks; Kuriboh Swarm gives block whenever a card is banished.',['40703222','73915051','kuri-swarm']]],
  '33396948':[['The Forbidden One','Hold all four limbs at once to win the duel; Contract with Exodia and Sangan fetch them.',['33244944','70903634','44519536','8124921','7902349']],['Big hand','Draw a lot and keep it: Wave-Motion Cannon deals more per card in hand.',['ex-pot','42664989','79571449','38992735']]],
  '3643300':[['Umi','Umi adds damage to every hit and block each turn; Aqua Chorus doubles it, Daedalus spends it.',['22702055','95132338','37721209','40916023']],['Tides','Multi-hit sea monsters that get extra hits and draws with Umi.',['24435369','76634149','17444133']],['Regeneration','Cure Mermaid heals every turn.',['85802526']]],
  '89943723':[['HERO Fusion','Polymerization cards add HERO Fusion cards; the more you hold, the stronger they are.',['24094653','48130397','40044918','31111109']],['Banished heroes','Miracle Fusion and O - Oversoul use your banished cards.',['45906428','63703130']]],
  '70095154':[['Chain','Cheap Cyber cards, then finishers that deal more per card played this turn.',['5373478','52875873','1546123','74157028']],['Cyber Infinity','Block for every card you play.',['10443957']],['Power Bond','Huge one-turn ATK boosts.',['37630732']]],
  '44508094':[['Tuners','Tuners cost 0 and stay in your hand; Synchro cards deal more per Tuner held.',['63977008','96182448','60800381','35952884','83994433']],['Negation','Traps negate attacks, and Stardust Dragon gains block whenever you are attacked.',['98427577','58120309','sd-stardust']]],
  '84013237':[['Overlay Units','Gain Overlay Units, then spend them for double hits, debuffs and Utopia finishers.',['3606728','56832966','21521304','92365601']],['Xyz Change','Xyz Change Tactics gives a unit every turn.',['11705261']]],
  '16178681':[['Pendulum swing','Cards swing back from the Graveyard; Pendulum Scale returns them every turn.',['43241495','17330916','94415058']],['Performapal show','Performapals earn coins and heal.',['53208660','2099841','35259350']],['Odd-Eyes','Odd-Eyes dragons hit twice or three times.',['86238081','45627618']]],
  '1861629':[['Link material','Cheap cards banish themselves; Link monsters deal more per banished card.',['98978921','63528891','18789533','46947713','42717221']],['Quantum','Cyberse Quantum Dragon deals damage whenever a card is banished.',['63533837']]],
  '38033121':[['Charm','Weakened, Exposed and Frail on the enemy; her attacks deal more per debuff on the target.',['82627406','34318086','35191415','43892408','90960358']],['Ebon Illusion','Debuffs every enemy each turn.',['96471335','111280']]],
  '5405694':[['Ritual','Banish cards from your hand to call Black Luster Soldier.',['55761792','21082832','45948430']],['Chaos','Envoy of Chaos and Chaos Sorcerer grow with banished cards.',['bl-chaos-power','9596126','38695361']]],
  '78371393':[['Pain','Pay your own LP; Yubel and Necrofear deal more the more LP you are missing.',['22796548','24874630','31764700','31829185']],['Reflect','Traps send attacks back, and Yubel hits back whenever you take damage.',['78783370','76714458','16625614']],['Destiny Board','Every enemy loses LP each turn.',['94212438']]],
  '79856792':[['Crystals','Crystal Beasts leave Crystals that block every turn; Rainbow cards deal more per Crystal.',['69937550','95326659','72881007','79407975','40854824']],['Rainbow Ruins','Draw more while you hold enough Crystals.',['34487429']]],
  '70902743':[['Break block','Strip enemy block, then hit hard.',['76547525','97489701','80321197']],['Resonators','Tuners stay in your hand and power Red Nova Dragon.',['40975574','97021916','13708425']],['Powerforce','Hit every enemy at once.',['77336644','80666118','39765958']]],
  '73580471':[['Poison','Poison every enemy and let it grow; Blooming doubles it.',['65079854','69584564','99092624','71645242']],['Roses','Gigaplant and Revival Rose heal you while the garden works.',['53257892','12469386']]],
  '93717133':[['Photon energy','Store energy for next turn with Energized and Photon Charge.',['89132148','38973775','17418744','39030163']],['Galaxy X','Pour it into X cards like Galaxy-Eyes Tachyon Dragon.',['88177324','39272762','31801517']]],
  '16195942':[['Set traps','Attacks grow with every Set trap; Phantom Knights hit when traps trigger.',['63821877','36704180','62709239','3298689']],['Rebellion','Dark Rebellion drains enemy ATK for the duel.',['dr-treason','95685352','1621413']]],
  '59464593':[['Level up','LV cards banish themselves and put their next level in your Graveyard.',['75830094','74591968','ad-lv5','25290459']],['Level Modulation','Every banished card gives ATK.',['61850482']]],
  '57774843':[['Lightsworn mill','Send your own deck to the Graveyard; attacks grow with it.',['40164421','94886282','58996430','4779823']],['Light Barrier','Damage whenever cards are milled.',['73206827']]],
  '25862681':[['LP gain','Heal every turn.',['90925163','77527210','af-dragon']],['Fairy power','Ancient Fairy and Bountiful Artemis turn each heal into damage and block.',['af-fairy','32296881']]],
  '17132130':[['Destiny Strike','Cards plant Destiny Strikes that hit at the start of your next turn.',['9411399','30757127','41613948','dh-dogma']],['Destiny Draw','Disk Commander and Destiny Draw refill your hand.',['56570271','45809008']]],
  '27346636':[['Tag-out','Gladiator cards return to your hand and grow every time you play them.',['57731460','25924653','gb-heraklinos','7573135']],['Colosseum','Every card you play deals damage.',['52518793']]],
  '9748752':[['Tribute','Discard cards to fuel huge Monarch attacks.',['60229110','51945556','96570609','23064604']],['Monarch domain','March and Domain turn every discard into block or damage.',['19870120','84171830']]],
  '40732515':[['Spell Counters','Your Spells collect counters; Endymion and Arcanite spend them.',['75014062','6061630','31924889','3611830']],['Magical Citadel','Every Spell gives a counter.',['39910367']]],
  '26077387':[['Empty hand','Many cards get a bonus with 2 or fewer cards in hand.',['63166095','75147529','46271408','25733157']],['Spell rush','Roze deals more per Spell this turn; Hercules Base draws.',['37351133','97616504']]],
 };
 for(const [id,list] of Object.entries(M)){const h=C.heroes[id];if(h&&!h.mechanics)h.mechanics=list.map(([name,text,cards])=>({name,text,cards}))}
}

// Part 7 (user, 2026-12-09: "rework the weakest heroes", answered yes). Neos, Judgment Dragon, Cyber Dragon, Utopia and
// Gladiator Beasts were far behind in the climb sims (2-8% boss wins); their own mechanics get stronger rather than new
// generic stats. per(): payoffs grow more per count; pct(): more % of ATK; Neos' Fusion fetchers make the card free.
{
 const C=DEFAULT_CONTENT;
 const each=(id,fn)=>{const d=C.cards[id];if(!d)return;for(const ops of [d.ops,d.up?.ops])for(const o of ops||[])fn(o)};
 const per=(id,f)=>each(id,o=>{if(o.flat&&typeof o.flat==='object')o.flat.n=Math.round(o.flat.n*f/5)*5;if(o.n&&typeof o.n==='object'&&o.op==='atk')o.n.n=Math.round(o.n.n*f/5)*5});
 const pct=(id,add)=>each(id,o=>{if((o.op==='damage'||o.op==='block')&&o.pct)o.pct=Math.round((o.pct+add)*100)/100});
 const free=id=>each(id,o=>{if(o.op==='randomCard')o.costZero=true});
 // Cyber Dragon: the chain pays more per card played this turn; the starter Core joins in.
 for(const [id,f] of [['5373478',1.25],['52875873',1.45],['74157028',1.8],['1546123',1.8]])per(id,f);pct('26439287',.05);
 each('23893227',o=>{if(o.op==='damage')o.flat={per:'cardsThisTurn',n:40}});
 // Judgment Dragon: Graveyard payoffs grow faster; Garoth mills like its card.
 for(const [id,f] of [['58996430',1.75],['4779823',1.75],['ls-judgment',1.65],['30502181',1.65]])per(id,f);
 {const d=C.cards['59019082'];if(d){d.ops.push({op:'mill',n:2});d.up?.ops?.push({op:'mill',n:2})}}
 // Gladiator Beasts: tag-out cards grow more every time they come back.
 for(const [id,f] of [['41470137',1.35],['5975022',1.35],['7573135',1.6],['31247589',1.6],['73285669',1.5],['gb-heraklinos',1.35],['25924653',1.35]])per(id,f);
 // Utopia: Overlay Units also strengthen every attack while you keep them, so spending them is a real choice.
 C.powers.overlay={...C.powers.overlay,text:'Each unit makes your attacks deal 50 more damage. Xyz cards spend units for bigger effects.',mods:{dealtFlatPerStack:50}};
 per('69610924',1.65);pct('3606728',.05);
 // Neos: Polymerization, Stratos and Miracle Fusion make the HERO Fusion card free this turn; Fusions hit harder.
 for(const id of ['24094653','40044918','45906428'])free(id);
 for(const id of ['35809262','61204971','72926163','25366484'])pct(id,.08);per('25366484',1.35);
 each('81197327',o=>{if(o.op==='heal')o.n=600;if(o.op==='block')o.pct=.4});
 {const d=C.cards['61204971'];if(d){d.ops.push({op:'draw',n:1});d.up?.ops?.push({op:'draw',n:1})}}
 each('63035430',o=>{if(o.op==='apply'&&o.power==='dmgUp')o.n=Math.max(o.n,150)});
 const H=C.heroes;
 if(H['84013237']?.mechanics)H['84013237'].mechanics[0].text='Overlay Units make every attack deal 50 more while you keep them; Xyz cards spend them for double hits, debuffs and Utopia finishers.';
 if(H['89943723']?.mechanics)H['89943723'].mechanics[0].text='Polymerization, Stratos and Miracle Fusion add a HERO Fusion card that costs 0 this turn; Fusions banish themselves and feed the banished heroes.';
 if(H['57774843']?.mechanics)H['57774843'].mechanics[0].text='Lightsworn cards (Garoth too) send your own deck to the Graveyard; Wulf, Michael, Sabre and Judgment Dragon grow with every card there.';
 if(H['70095154']?.mechanics)H['70095154'].mechanics[0].text='Cheap Cyber cards, then finishers (Core and Zwei too) that deal more for every card played this turn.';
}
// Part 7b: the starter decks join the mechanic (Laquari tags out, Garoth grows with the Graveyard, Core/Proto chain).
{
 const C=DEFAULT_CONTENT,each=(id,fn)=>{const d=C.cards[id];if(!d)return;for(const ops of [d.ops,d.up?.ops])for(const o of ops||[])fn(o)};
 {const d=C.cards['78868776'];if(d){d.tags=[...new Set([...(d.tags||[]),'Gladiator'])];d.keywords={...(d.keywords||{}),tagOut:true};each('78868776',o=>{if(o.op==='damage')o.flat={per:'plays',n:80}})}}
 each('59019082',o=>{if(o.op==='damage')o.flat={per:'discard',n:15}});
 each('23893227',o=>{if(o.op==='damage')o.flat={per:'cardsThisTurn',n:70}});
 each('26439287',o=>{if(o.op==='damage')o.flat={per:'cardsThisTurn',n:60}});
}
// Part 7c: Lightsworn payoffs count every card milled this duel (the Graveyard is shuffled back when the deck runs out,
// which kept resetting them).
{
 const C=DEFAULT_CONTENT,each=(id,fn)=>{const d=C.cards[id];if(!d)return;for(const ops of [d.ops,d.up?.ops])for(const o of ops||[])fn(o)};
 for(const id of ['58996430','4779823','ls-judgment','59019082'])each(id,o=>{if(o.flat?.per==='discard')o.flat.per='milled'});
 each('30502181',o=>{if(o.op==='atk'&&o.n?.per==='discard')o.n.per='milled'});
 const h=C.heroes['57774843'];if(h?.mechanics)h.mechanics[0].text='Lightsworn cards (Garoth too) send your own deck to the Graveyard; Wulf, Michael, Sabre and Judgment Dragon grow with every card milled this duel.';
}
// Part 7d: a last push for the two still behind (sims: Gladiator 18%, Cyber Dragon 17% boss wins).
{
 const C=DEFAULT_CONTENT,each=(id,fn)=>{const d=C.cards[id];if(!d)return;for(const ops of [d.ops,d.up?.ops])for(const o of ops||[])fn(o)};
 each('78868776',o=>{if(o.flat?.per==='plays')o.flat.n=130});each('41470137',o=>{if(o.flat?.per==='plays')o.flat.n+=60});
 each('25924653',o=>{if(o.flat?.per==='plays')o.flat.n+=60});
 each('23893227',o=>{if(o.flat?.per==='cardsThisTurn')o.flat.n=100});each('5373478',o=>{if(o.flat?.per==='cardsThisTurn')o.flat.n+=50});
 each('56364287',o=>{if(o.op==='block')o.flat={per:'cardsThisTurn',n:60}});
}
// Part 7e: Gladiator's starting relic gives 150 block (was 80) per Gladiator card, now that its starters are Gladiators.
{const h=DEFAULT_CONTENT.heroes['27346636'],r=h&&DEFAULT_CONTENT.relics[h.relic];for(const t of r?.triggers||[])for(const o of t.ops||[])if(t.on==="cardPlayed"&&o.op==="block"&&o.flat===80)o.flat=150;if(r?.text)r.text=r.text.replace("gain 80 block","gain 150 block")}

// Part 8 (user, 2026-12-09: "All of them sound good", new heroes built on mechanics not used yet). Batch 1:
// Great Shogun Shien (Six Samurai allies that act every turn), Toon Summoned Skull (Toon World: attacks ignore block,
// Toons cost LP) and Black-Winged Dragon (Blackwing streaks, Black Feathers from damage taken).
{
 const C=DEFAULT_CONTENT,T='target',S='self';
 const dmg=(pct,x={})=>({op:'damage',pct,target:T,...x}),blk=(pct,x={})=>({op:'block',pct,...x});
 const give=(power,n,target=S)=>({op:'apply',power,n,target}),draw=n=>({op:'draw',n}),energy=n=>({op:'energy',n}),pay=n=>({op:'loseLp',n,target:S});
 const when=(cond,ops,els)=>({op:'if',cond,ops,...(els?{else:els}:{})});
 const card=(id,hero,name,type,cost,rarity,ops,up,x={})=>{C.cards[id]={name,type,cost,rarity,pool:[hero],ops,up:{ops:up},...x}};
 const relic=(id,x)=>{C.relics[id]=x};

 // ---- Great Shogun Shien: Six Samurai allies ----
 const SH='63176202',sam={group:'samurai'},grp=(n,min)=>({base:0,n,per:'group',group:'samurai'}),g3={is:'group',group:'samurai',min:3};
 C.powers.yaichi={...sam,name:'Yaichi',text:'Samurai archer: at the end of your turn, applies 1 Weakened to a random enemy per stack.',triggers:[{on:'turnEnd',ops:[give('weak','stacks','randomFoe')]}]};
 C.powers.zanji={...sam,name:'Zanji',text:'Samurai halberdier: at the end of your turn, deals 200 damage to all enemies per stack.',triggers:[{on:'turnEnd',ops:[{op:'damage',flat:{n:200,per:'stacks'},target:'foes',noAttack:true}]}]};
 C.powers.kamon={...sam,name:'Kamon',text:'Samurai bomber: at the end of your turn, deals 400 damage to a random enemy per stack.',triggers:[{on:'turnEnd',ops:[{op:'damage',flat:{n:400,per:'stacks'},target:'randomFoe',noAttack:true}]}]};
 C.powers.irou={...sam,name:'Irou',text:'Samurai guard: at the end of your turn, gain 300 block per stack.',triggers:[{on:'turnEnd',ops:[{op:'block',flat:{n:300,per:'stacks'}}]}]};
 C.powers.nisashi={...sam,name:'Nisashi',text:'Samurai scout: draw 1 more card each turn per stack.',mods:{drawPerStack:1}};
 C.powers.kizan={...sam,name:'Kizan',text:'Samurai swordsman: your attacks deal 80 more damage per stack.',mods:{dealtFlatPerStack:80}};
 C.powers.temple={name:'Temple of the Six',text:'At the end of your turn, deals 100 damage to all enemies per different samurai at your side.',triggers:[{on:'turnEnd',ops:[{op:'damage',flat:grp(100),target:'foes',noAttack:true}]}]};
 card('33883834',SH,"Shien's Squire",'spell',1,'starter',[dmg(.25)],[dmg(.35)]);
 card('1498130',SH,'Kagemusha of the Six Samurai','spell',1,'starter',[blk(.3)],[blk(.4)]);
 card('49721904',SH,'Legendary Six Samurai - Kizan','spell',1,'starter',[give('kizan',1),dmg(.15)],[give('kizan',1),dmg(.25)]);
 card('64398890',SH,'The Six Samurai - Yaichi','spell',1,'common',[give('yaichi',1),dmg(.15)],[give('yaichi',1),dmg(.25)]);
 card('95519486',SH,'The Six Samurai - Zanji','spell',1,'common',[give('zanji',1)],[give('zanji',1),draw(1)]);
 card('90397998',SH,'The Six Samurai - Kamon','spell',1,'common',[give('kamon',1)],[give('kamon',1),dmg(.15)]);
 card('27782503',SH,'The Six Samurai - Irou','spell',1,'common',[give('irou',1),blk(.15)],[give('irou',1),blk(.25)]);
 card('7672244',SH,"Shien's Spy",'spell',0,'common',[draw(1),when(g3,[energy(1)])],[draw(2),when(g3,[energy(1)])]);
 card('27178262',SH,'Cunning of the Six Samurai','spell',0,'common',[{op:'fetch',from:'discard',n:1,choose:true}],[{op:'fetch',from:'discard',n:1,choose:true},draw(1)],{keywords:{exhaust:true}});
 card('31904181',SH,'The Six Samurai - Nisashi','spell',2,'uncommon',[give('nisashi',1)],[give('nisashi',1),blk(.2)]);
 card('72345736',SH,'Six Samurai United','spell',1,'uncommon',[{op:'draw',n:grp(1)}],[{op:'draw',n:{base:1,n:1,per:'group',group:'samurai'}}],{keywords:{exhaust:true}});
 card('54031490',SH,"Shien's Smoke Signal",'spell',0,'uncommon',[give('kizan',1),draw(1)],[give('kizan',1),draw(2)],{keywords:{exhaust:true}});
 card('46874015',SH,'Return of the Six Samurai','trap',1,'uncommon',[blk(.35),give('irou',1)],[blk(.45),give('irou',1)],{trap:{on:'attacked'}});
 card('27821104',SH,'Asceticism of the Six Samurai','spell',1,'uncommon',[dmg(.3,{flat:grp(150)})],[dmg(.35,{flat:grp(200)})]);
 card('83039729',SH,'Grandmaster of the Six Samurai','spell',2,'rare',[dmg(.45,{flat:grp(250)})],[dmg(.55,{flat:grp(300)})],{unlock:1});
 card('81426505',SH,'Six Strike - Triple Impact','spell',2,'rare',[when(g3,[dmg(.35,{target:'foes',times:3})],[dmg(.35,{target:'foes'})])],[when(g3,[dmg(.4,{target:'foes',times:3})],[dmg(.45,{target:'foes'})])],{unlock:1});
 card('53819808',SH,'Temple of the Six','power',2,'rare',[give('temple',1)],[give('temple',1),give('irou',1)],{unlock:2});
 card('29981921',SH,'Legendary Six Samurai - Shi En','spell',3,'rare',[...['yaichi','zanji','kamon','irou','kizan'].map(p=>give(p,1))],[...['yaichi','zanji','kamon','irou','kizan','nisashi'].map(p=>give(p,1))],{unlock:3,keywords:{exhaust:true}});
 relic('sh-dojo',{name:"Shien's Dojo",rarity:'starter',art:47436247,triggers:[{on:'combatStart',ops:[give('kizan',1)]},{on:'victory',ops:[{op:'heal',n:400,target:S}]}],text:'At the start of each duel, Kizan joins you (attacks deal 80 more). After each duel you win, gain 400 LP.'});
 relic('sh-gateway',{unlock:2,name:'Gateway of the Six',rarity:'uncommon',pool:[SH],art:27970830,triggers:[{on:'turnStart',cond:g3,ops:[energy(1)]}],text:'At the start of your turn, if you have 3+ different samurai, gain 1 energy.'});
 relic('sh-magatama',{unlock:4,name:'Musakani Magatama',rarity:'rare',pool:[SH],art:41458579,triggers:[{on:'attacked',ops:[{op:'block',flat:grp(100)}]}],text:'Whenever you are attacked, gain 100 block per different samurai at your side.'});
 C.heroes[SH]={name:'Great Shogun Shien',order:32,unlockRuns:5,lp:8500,atk:2500,def:2400,energy:3,draw:5,relic:'sh-dojo',
  text:'Six Samurai. Call samurai who fight at your side every turn; the more different ones, the stronger your finishers.',
  deck:['33883834','33883834','33883834','33883834','33883834','1498130','1498130','1498130','1498130','49721904'],
  mechanics:[{name:'Samurai allies',text:'Each Six Samurai card calls a samurai who stays and acts every turn: Yaichi weakens, Zanji hits all enemies, Kamon bombs, Irou guards, Nisashi draws, Kizan sharpens your attacks.',cards:['49721904','64398890','95519486','90397998','27782503','31904181']},
   {name:'United',text:'Finishers and draws grow with the number of different samurai at your side; 3 different ones unlock bonuses.',cards:['72345736','27821104','83039729','81426505','53819808','7672244']}]};

 // ---- Toon Summoned Skull: Toon World ----
 const TS='91842653',tw='toonWorld',toon=(pct,x={})=>dmg(pct,{pierce:tw,...x}),hasTW={is:'has',power:tw};
 C.powers.toonWorld={name:'Toon World',text:'Your Toon attacks ignore block.'};
 card('59383041',TS,'Toon Alligator','spell',1,'starter',[toon(.25),pay(100)],[toon(.35),pay(100)],{tags:['Toon']});
 card('43509019',TS,'Toon Defense','trap',1,'starter',[blk(.4)],[blk(.5)],{trap:{on:'attacked'}});
 card('15259703',TS,'Toon World','spell',1,'starter',[pay(800),give(tw,1)],[pay(500),give(tw,1)],{keywords:{exhaust:true}});
 card('15270885',TS,'Toon Goblin Attack Force','spell',1,'common',[toon(.4),pay(200)],[toon(.5),pay(200)],{tags:['Toon']});
 card('65458948',TS,'Toon Mermaid','spell',1,'common',[toon(.17,{times:2}),pay(100)],[toon(.22,{times:2}),pay(100)],{tags:['Toon']});
 card('16392422',TS,'Toon Masked Sorcerer','spell',1,'common',[toon(.2),draw(1),pay(100)],[toon(.25),draw(2),pay(100)],{tags:['Toon']});
 card('79875176',TS,'Toon Cannon Soldier','spell',0,'common',[pay(300),{op:'loseLp',n:450,target:'randomFoe'}],[pay(300),{op:'loseLp',n:650,target:'randomFoe'}],{tags:['Toon']});
 card('42386471',TS,'Toon Gemini Elf','spell',1,'common',[toon(.25),give('weak',1,T),pay(100)],[toon(.3),give('weak',2,T),pay(100)],{tags:['Toon']});
 card('33453260',TS,'Comic Hand','spell',1,'common',[pay(300),give(tw,1),blk(.2)],[pay(200),give(tw,1),blk(.3)],{keywords:{exhaust:true}});
 card('43175858',TS,'Toon Kingdom','spell',2,'uncommon',[give(tw,1),blk(.4)],[give(tw,1),blk(.55)],{keywords:{exhaust:true}});
 card('89997728',TS,'Toon Table of Contents','spell',0,'uncommon',[{op:'addCard',card:'15259703',n:1,to:'hand'},draw(1)],[{op:'addCard',card:'15259703',n:1,to:'hand',up:true},draw(1)],{keywords:{exhaust:true}});
 card('21296502',TS,'Toon Dark Magician','spell',2,'uncommon',[toon(.35),{op:'randomCard',n:1,filter:{type:'spell'}},pay(200)],[toon(.45),{op:'randomCard',n:1,filter:{type:'spell'}},pay(200)],{tags:['Toon']});
 card('28112535',TS,'Toon Barrel Dragon','spell',2,'uncommon',[when({is:'chance',p:.67},[toon(.22,{times:3})],[toon(.22)]),pay(200)],[when({is:'chance',p:.67},[toon(.27,{times:3})],[toon(.27)]),pay(200)],{tags:['Toon']});
 card('6958551',TS,'Shadow Toon','spell',1,'uncommon',[{op:'loseLp',n:{base:200,n:20,per:'lpLostPct'},target:T}],[{op:'loseLp',n:{base:300,n:25,per:'lpLostPct'},target:T}]);
 card('28711704',TS,'Toon Black Luster Soldier','spell',2,'rare',[toon(.6),pay(500)],[toon(.75),pay(500)],{unlock:1,tags:['Toon']});
 card('7171149',TS,'Toon Ancient Gear Golem','spell',3,'rare',[toon(.5,{target:'foes'}),pay(400)],[toon(.6,{target:'foes'}),pay(400)],{unlock:1,tags:['Toon']});
 card('38369349',TS,'Manga Ryu-Ran','spell',2,'rare',[toon(.3,{times:2}),pay(200)],[toon(.38,{times:2}),pay(200)],{unlock:2,tags:['Toon']});
 card('83629030',TS,'Toon Cyber Dragon','spell',1,'rare',[toon(.2,{flat:{per:'cardsThisTurn',n:120}}),pay(150)],[toon(.25,{flat:{per:'cardsThisTurn',n:150}}),pay(150)],{unlock:3,tags:['Toon']});
 relic('ts-contents',{name:'Toon Table of Contents',rarity:'starter',art:89997728,triggers:[{on:'combatStart',ops:[{op:'addCard',card:'15259703',n:1,to:'hand'}]},{on:'victory',ops:[{op:'heal',n:500,target:S}]}],text:'At the start of each duel, add Toon World to your hand. After each duel you win, gain 500 LP.'});
 relic('ts-mask',{unlock:2,name:'Toon Mask',rarity:'uncommon',pool:[TS],art:79447365,triggers:[{on:'cardPlayed',cond:hasTW,filter:{tag:'Toon'},ops:[{op:'block',flat:120}]}],text:'Whenever you play a Toon card while you have Toon World, gain 120 block.'});
 relic('ts-briefcase',{unlock:4,name:'Toon Briefcase',rarity:'rare',pool:[TS],art:5832914,triggers:[{on:'combatStart',ops:[give(tw,1)]}],text:'Every duel starts with Toon World already open.'});
 C.heroes[TS]={name:'Toon Summoned Skull',order:33,unlockRuns:10,lp:8500,atk:2500,def:1200,energy:3,draw:5,relic:'ts-contents',
  text:'Toon World. Open it and your Toons ignore every block, but each Toon costs a little LP; Shadow Toon turns your missing LP into damage.',
  deck:['59383041','59383041','59383041','59383041','59383041','43509019','43509019','43509019','43509019','15259703'],
  mechanics:[{name:'Toon World',power:'toonWorld',text:'Toon World costs LP to open; after that, every Toon attack ignores the enemy\'s block.',cards:['15259703','33453260','43175858','89997728']},
   {name:'Toon costs',text:'Toons are strong for their energy but each one costs LP. Shadow Toon deals more the more LP you are missing.',cards:['15270885','28711704','7171149','79875176','6958551']}]};

 // ---- Black-Winged Dragon: Blackwing streaks, Black Feathers ----
 const BW='9012916',bf='blackFeather',streak=n=>({is:'streak',tag:'Blackwing',min:n}),tg={tags:['Blackwing']};
 C.powers.blackFeather={name:'Black Feather',text:'Black-Winged Dragon cards spend Black Feathers for damage. You gain them when you take damage and from Blackwing streaks.'};
 card('58820853',BW,'Blackwing - Shura the Blue Flame','spell',1,'starter',[dmg(.25),when(streak(1),[dmg(.15)])],[dmg(.3),when(streak(1),[dmg(.2)])],tg);
 card('46710683',BW,'Blackwing - Mistral the Silver Shield','spell',1,'starter',[blk(.3),when(streak(1),[blk(.1)])],[blk(.4),when(streak(1),[blk(.15)])],tg);
 card('22835145',BW,'Blackwing - Blizzard the Far North','spell',0,'starter',[draw(1),when(streak(1),[give(bf,1)])],[draw(1),when(streak(1),[give(bf,1),draw(1)])],tg);
 card('85215458',BW,'Blackwing - Kalut the Moon Shadow','spell',0,'common',[{op:'atk',n:300,temp:true},when(streak(1),[give(bf,1)])],[{op:'atk',n:500,temp:true},when(streak(1),[give(bf,1)])],tg);
 card('75498415',BW,'Blackwing - Sirocco the Dawn','spell',1,'common',[dmg(.2,{flat:{per:'streak',tag:'Blackwing',n:150}})],[dmg(.25,{flat:{per:'streak',tag:'Blackwing',n:200}})],tg);
 card('11613567',BW,'Blackwing - Elphin the Raven','spell',1,'common',[blk(.3),when(streak(1),[give(bf,1)])],[blk(.4),when(streak(1),[give(bf,2)])],tg);
 card('14785765',BW,'Blackwing - Zephyros the Elite','spell',0,'common',[{op:'fetch',from:'discard',n:1,choose:true},{op:'loseLp',n:200,target:S}],[{op:'fetch',from:'discard',n:1,choose:true}],tg);
 card('81470373',BW,'Blackwing - Simoon the Poison Wind','spell',1,'common',[give('poison',300,T),when(streak(1),[give('vuln',1,T)])],[give('poison',400,T),when(streak(1),[give('vuln',2,T)])],tg);
 card('72714392',BW,'Blackwing - Vayu the Emblem of Honor','spell',1,'common',[dmg(.2,{times:2}),when(streak(2),[energy(1)])],[dmg(.25,{times:2}),when(streak(2),[energy(1)])],tg);
 card('91351370',BW,'Black Whirlwind','power',1,'uncommon',[give('blackWhirl',1)],[give('blackWhirl',1),draw(1)]);
 C.powers.blackWhirl={name:'Black Whirlwind',text:'At the end of your turn, if your last 3 cards were Blackwings in a row, gain 2 Black Feathers per stack.',triggers:[{on:'turnEnd',cond:streak(3),ops:[give(bf,{n:2,per:'stacks'})]}]};
 card('53567095',BW,'Icarus Attack','trap',1,'uncommon',[dmg(.3,{target:'attacker'}),give(bf,1)],[dmg(.4,{target:'attacker'}),give(bf,2)],{trap:{on:'attacked'}});
 card('80254726',BW,'Blackbird Close','trap',1,'uncommon',[blk(.2),give(bf,2)],[blk(.3),give(bf,2)],{trap:{on:'attacked',negate:true}});
 card('59839761',BW,'Delta Crow - Anti Reverse','spell',1,'uncommon',[{op:'removePower',power:'buffs',target:T},dmg(.3),when(streak(1),[draw(1)])],[{op:'removePower',power:'buffs',target:T},dmg(.35),when(streak(1),[draw(1)])],tg);
 card('9012916',BW,'Black-Winged Dragon','spell',2,'rare',[dmg(.4,{flat:{per:'own',power:bf,n:300}}),{op:'removePower',power:bf,target:S}],[dmg(.5,{flat:{per:'own',power:bf,n:350}}),{op:'removePower',power:bf,target:S}],{unlock:1});
 card('69031175',BW,'Blackwing Armor Master','spell',2,'rare',[give('buffer',1),blk(.3)],[give('buffer',2),blk(.3)],{unlock:1,keywords:{exhaust:true}});
 card('54082269',BW,'Blackwing Full Armor Master','spell',2,'rare',[dmg(.25,{target:'foes',flat:{per:'streak',tag:'Blackwing',n:150}}),give(bf,1)],[dmg(.3,{target:'foes',flat:{per:'streak',tag:'Blackwing',n:200}}),give(bf,1)],{unlock:2});
 card('81983656',BW,'Blackwing Tamer - Obsidian Hawk Joe','spell',1,'rare',[{op:'fetch',from:'discard',n:2,choose:true}],[{op:'fetch',from:'discard',n:2,choose:true},give(bf,1)],{unlock:3,keywords:{exhaust:true}});
 relic('bw-feather',{name:'Black Feather',rarity:'starter',art:67779172,triggers:[{on:'damaged',ops:[give(bf,1)]},{on:'victory',ops:[{op:'heal',n:400,target:S}]}],text:'Whenever you take damage, gain 1 Black Feather. After each duel you win, gain 400 LP.'});
 relic('bw-ghibli',{unlock:2,name:'Blackwing - Ghibli the Searing Wind',rarity:'uncommon',pool:[BW],art:26775203,triggers:[{on:'cardPlayed',filter:{tag:'Blackwing'},every:3,reset:'turn',ops:[draw(1)]}],text:'Every third Blackwing you play in a turn draws 1 card.'});
 relic('bw-oroshi',{unlock:4,name:'Blackwing - Oroshi the Squall',rarity:'rare',pool:[BW],art:73652465,triggers:[{on:'combatStart',ops:[give(bf,2)]}],text:'At the start of each duel, gain 2 Black Feathers.'});
 C.heroes[BW]={name:'Black-Winged Dragon',order:34,unlockRuns:15,lp:8000,atk:2800,def:1600,energy:3,draw:5,relic:'bw-feather',
  text:'Blackwing streaks and Black Feathers. Play Blackwings back to back for bonuses; damage you take becomes feathers that Black-Winged Dragon fires back.',
  deck:['58820853','58820853','58820853','58820853','58820853','46710683','46710683','46710683','46710683','22835145'],
  mechanics:[{name:'Streak',text:'Blackwings get a bonus when the card played right before them was also a Blackwing; Sirocco and Full Armor Master grow with the length of the streak.',cards:['58820853','46710683','75498415','72714392','54082269','91351370']},
   {name:'Black Feathers',power:'blackFeather',text:'Every hit you take and many streaks give Black Feathers; Black-Winged Dragon deals 300 more per feather, then spends them all.',cards:['9012916','22835145','11613567','53567095','80254726']}]};
}
// Part 8b: balance after the first sims (Shien 74%, Toon Summoned Skull 1% boss wins).
{
 const C=DEFAULT_CONTENT,P=C.powers,each=(id,fn)=>{const d=C.cards[id];if(!d)return;for(const ops of [d.ops,d.up?.ops])for(const o of ops||[])fn(o)};
 // Samurai: each copy of an ally adds less.
 P.zanji.text='Samurai halberdier: at the end of your turn, deals 150 damage to all enemies per stack.';P.zanji.triggers[0].ops[0].flat.n=150;
 P.kamon.text='Samurai bomber: at the end of your turn, deals 300 damage to a random enemy per stack.';P.kamon.triggers[0].ops[0].flat.n=300;
 P.irou.text='Samurai guard: at the end of your turn, gain 250 block per stack.';P.irou.triggers[0].ops[0].flat.n=250;
 P.kizan.text='Samurai swordsman: your attacks deal 60 more damage per stack.';P.kizan.mods.dealtFlatPerStack=60;
 C.relics['sh-dojo'].text=C.relics['sh-dojo'].text.replace('80 more','60 more');
 C.cards['29981921'].cost=4;C.cards['29981921'].up={ops:C.cards['29981921'].up.ops,cost:3};
 // Toons: Toon World is free to play, Toons cost less LP, the hero is sturdier.
 const TS=C.heroes['91842653'];TS.def=2000;TS.lp=9000;
 const tw=C.cards['15259703'];tw.cost=0;tw.ops=[{op:'loseLp',n:500,target:'self'},{op:'apply',power:'toonWorld',n:1,target:'self'},{op:'draw',n:1}];tw.up={ops:[{op:'loseLp',n:300,target:'self'},{op:'apply',power:'toonWorld',n:1,target:'self'},{op:'draw',n:1}]};
 for(const [id,d] of Object.entries(C.cards))if(d.pool?.includes('91842653')&&(d.tags||[]).includes('Toon'))each(id,o=>{if(o.op==='loseLp'&&o.target==='self')o.n=Math.round(o.n/2/50)*50||50;if(o.op==='damage'&&o.pierce)o.pct=Math.round(o.pct*1.15*100)/100});
}
// Part 8c: Shien still far ahead (66%), Black-Winged behind (21%).
{
 const C=DEFAULT_CONTENT,each=(id,fn)=>{const d=C.cards[id];if(!d)return;for(const ops of [d.ops,d.up?.ops])for(const o of ops||[])fn(o)};
 each('83039729',o=>{if(o.flat?.per==='group')o.flat.n-=100});each('27821104',o=>{if(o.flat?.per==='group')o.flat.n-=50});
 each('81426505',o=>{for(const x of o.ops||[])if(x.times===3)x.times=2});
 C.heroes['63176202'].lp=8000;
 each('9012916',o=>{if(o.flat?.per==='own')o.flat.n+=100});
 for(const id of ['58820853','46710683','75498415','72714392','54082269'])each(id,o=>{if(o.pct&&(o.op==='damage'||o.op==='block'))o.pct=Math.round((o.pct+.05)*100)/100});
 C.heroes['9012916'].def=2000;
}
// Part 8d: trim both back toward the 35-50% band.
{
 const C=DEFAULT_CONTENT,P=C.powers;C.heroes['9012916'].def=1600;C.heroes['9012916'].lp=7500;
 P.zanji.text=P.zanji.text.replace('150','120');P.zanji.triggers[0].ops[0].flat.n=120;
 P.irou.text=P.irou.text.replace('250','200');P.irou.triggers[0].ops[0].flat.n=200;
 C.heroes['63176202'].atk=2300;
}

// Part 9 (batch 2 of the new heroes): Ancient Gear Golem (Overheat: play now, pay energy next turn), Fortune Lady Every
// (Fortune cards that grow while kept in hand, and Prediction cards that read the enemy's intent) and Masked HERO
// Dark Law (Mask Change forms that replace each other, payoffs for the number of forms taken).
{
 const C=DEFAULT_CONTENT,T='target',S='self';
 const dmg=(pct,x={})=>({op:'damage',pct,target:T,...x}),blk=(pct,x={})=>({op:'block',pct,...x});
 const give=(power,n,target=S)=>({op:'apply',power,n,target}),draw=n=>({op:'draw',n}),energy=n=>({op:'energy',n});
 const when=(cond,ops,els)=>({op:'if',cond,ops,...(els?{else:els}:{})});
 const card=(id,hero,name,type,cost,rarity,ops,up,x={})=>{C.cards[id]={name,type,cost,rarity,pool:[hero],ops,up:{ops:up},...x}};
 const relic=(id,x)=>{C.relics[id]=x};

 // ---- Ancient Gear Golem: Overheat ----
 const AG='83104731',oh=n=>({per:'overheat',n}),gear=(x={})=>({tags:['Ancient Gear'],keywords:{overheat:true,...(x.keywords||{})},...x});
 C.powers.overheat={name:'Overheat',debuff:true,decay:'turnStart',decayBy:99,mods:{energyPerStack:-1},text:'You start your next turn with 1 less energy per stack. Ancient Gear payoffs grow with it.'};
 C.powers.gearCastle={name:'Ancient Gear Castle',text:'At the start of your turn, if you are Overheated, gain 80 Spell Power per stack (attacks deal more for the rest of the duel).',triggers:[{on:'turnStart',cond:{is:'has',power:'overheat'},ops:[give('dmgUp',{n:80,per:'stacks'})]}]};
 C.powers.gearFortress={name:'Ancient Gear Fortress',text:'At the start of your turn, gain 300 block per Overheat per stack.',triggers:[{on:'turnStart',ops:[{op:'block',flat:{n:300,per:'overheat'}}]}]};
 card('56094445',AG,'Ancient Gear Soldier','spell',1,'starter',[dmg(.3)],[dmg(.4)],gear());
 card('1953925',AG,'Ancient Gear Engineer','spell',1,'starter',[blk(.35)],[blk(.45)],gear());
 card('67829249',AG,'Ancient Gear Drill','spell',0,'starter',[energy(1),give('overheat',1),draw(1)],[energy(2),give('overheat',1),draw(1)],{tags:['Ancient Gear'],keywords:{exhaust:true}});
 card('10509340',AG,'Ancient Gear Beast','spell',1,'common',[dmg(.3,{flat:oh(200)})],[dmg(.35,{flat:oh(250)})],gear());
 card('80045583',AG,'Ancient Gear Cannon','spell',0,'common',[dmg(.25),give('overheat',1)],[dmg(.35),give('overheat',1)],{tags:['Ancient Gear']});
 card('17663375',AG,'Ancient Gear Wyvern','spell',1,'common',[dmg(.25),draw(1)],[dmg(.3),draw(2)],gear());
 card('42878636',AG,'Ancient Gear Hunting Hound','spell',1,'common',[dmg(.18,{times:2}),give('vuln',1,T)],[dmg(.22,{times:2}),give('vuln',2,T)],gear());
 card('28002611',AG,'Gadget Hauler','spell',0,'common',[energy(1),give('overheat',1)],[energy(1),give('overheat',1),draw(1)],{tags:['Ancient Gear']});
 card('313513',AG,'Spell Gear','spell',0,'common',[{op:'block',flat:oh(300)},{op:'removePower',power:'overheat',target:S}],[{op:'block',flat:{base:200,n:350,per:'overheat'}},{op:'removePower',power:'overheat',target:S}]);
 card('59811955',AG,'Ancient Gear Workshop','spell',1,'uncommon',[draw(2)],[draw(3)],gear());
 card('4446672',AG,'Ancient Gear Explosive','spell',1,'uncommon',[dmg(.25,{target:'foes',flat:oh(200)})],[dmg(.3,{target:'foes',flat:oh(250)})],gear());
 card('30435145',AG,'Ancient Gear Factory','spell',0,'uncommon',[{op:'fetch',from:'discard',n:1,choose:true,filter:{tag:'Ancient Gear'}}],[{op:'fetch',from:'discard',n:2,choose:true,filter:{tag:'Ancient Gear'}}],{keywords:{exhaust:true}});
 card('39303359',AG,'Ancient Gear Knight','spell',2,'uncommon',[dmg(.55)],[dmg(.7)],gear());
 card('92001300',AG,'Ancient Gear Castle','power',1,'uncommon',[give('gearCastle',1)],[give('gearCastle',1),give('dmgUp',100)]);
 card('70147689',AG,'Ancient Gear Fortress','power',2,'rare',[give('gearFortress',1)],[give('gearFortress',1),blk(.3)],{unlock:1});
 card('44874522',AG,'Ancient Gear Reactor Dragon','spell',3,'rare',[dmg(.6,{flat:oh(300)})],[dmg(.75,{flat:oh(350)})],gear({unlock:1}));
 card('50933533',AG,'Ancient Gear Gadjiltron Dragon','spell',2,'rare',[dmg(.4,{target:'foes'})],[dmg(.5,{target:'foes'})],gear({unlock:2}));
 card('12652643',AG,'Ultimate Ancient Gear Golem','spell',3,'rare',[dmg(.9,{pierce:true})],[dmg(1.1,{pierce:true})],gear({unlock:3}));
 card('95735217',AG,'Ancient Gear Golem - Ultimate Pound','spell',2,'rare',[dmg(.3,{times:2,flat:oh(120)})],[dmg(.35,{times:2,flat:oh(150)})],gear({unlock:2}));
 relic('ag-geartown',{name:'Geartown',rarity:'starter',art:37694547,triggers:[{on:'turnStart',cond:{is:'has',power:'overheat'},ops:[{op:'block',flat:300}]},{on:'victory',ops:[{op:'heal',n:400,target:S}]}],text:'At the start of your turn, if you are Overheated, gain 300 block. After each duel you win, gain 400 LP.'});
 relic('ag-box',{unlock:2,name:'Ancient Gear Box',rarity:'uncommon',pool:[AG],art:60953949,triggers:[{on:'combatStart',ops:[energy(1),draw(1)]}],text:'At the start of each duel, gain 1 energy and draw 1 card.'});
 relic('ag-statue',{unlock:4,name:'Ancient Gear Castle Keystone',rarity:'rare',pool:[AG],art:92001300,triggers:[{on:'turnStart',cond:{is:'has',power:'overheat'},ops:[draw(1)]}],text:'At the start of your turn, if you are Overheated, draw 1 card.'});
 C.heroes[AG]={name:'Ancient Gear Golem',order:35,unlockRuns:7,lp:9000,atk:2800,def:2400,energy:3,draw:5,relic:'ag-geartown',
  text:'Ancient Gears. Overheat: play Gear cards without enough energy (up to 2) and pay it back next turn; Gear payoffs grow while you are Overheated.',
  deck:['56094445','56094445','56094445','56094445','56094445','1953925','1953925','1953925','1953925','67829249'],
  mechanics:[{name:'Overheat',power:'overheat',text:'Ancient Gear cards can be played without enough energy, up to 2 Overheat in total. Each missing energy becomes 1 Overheat: next turn starts with that much less.',cards:['56094445','39303359','12652643','67829249','28002611']},
   {name:'Running hot',text:'Beast, Explosive, Ultimate Pound and Reactor Dragon deal more per Overheat; Castle, Fortress and Geartown reward you for being Overheated; Spell Gear cools you down into block.',cards:['10509340','4446672','95735217','44874522','92001300','70147689','313513']}]};

 // ---- Fortune Lady Every: Fortune and Prediction ----
 const FL='70252926',gr=n=>({per:'grown',n}),fort=(x={})=>({tags:['Fortune'],keywords:{grows:true},...x}),atk={is:'targetAttacking'};
 card('32305461',FL,'Fortune Fairy En','spell',1,'starter',[dmg(.3)],[dmg(.4)]);
 card('31683874',FL,'Fortune Fairy Ann','spell',1,'starter',[blk(.35)],[blk(.45)]);
 card('34471458',FL,'Fortune Lady Light','spell',1,'starter',[dmg(.2,{flat:gr(250)})],[dmg(.25,{flat:gr(300)})],fort());
 card('71870152',FL,'Fortune Lady Fire','spell',1,'common',[dmg(.3,{flat:gr(250)})],[dmg(.35,{flat:gr(300)})],fort());
 card('29088922',FL,'Fortune Lady Water','spell',1,'common',[{op:'draw',n:{base:1,n:1,per:'grown'}}],[{op:'draw',n:{base:2,n:1,per:'grown'}}],fort());
 card('82971335',FL,'Fortune Lady Earth','spell',1,'common',[blk(.3,{flat:gr(250)})],[blk(.35,{flat:gr(300)})],fort());
 card('55586621',FL,'Fortune Lady Dark','spell',1,'common',[dmg(.15),give('weak',{base:1,n:1,per:'grown'},T)],[dmg(.2),give('weak',{base:1,n:1,per:'grown'},T),give('vuln',1,T)],fort());
 card('6311717',FL,'Fortune Fairy Hikari','spell',0,'common',[when(atk,[blk(.3)],[dmg(.3)])],[when(atk,[blk(.4)],[dmg(.4)])]);
 card('5298175',FL,'Fortune Fairy Swee','spell',1,'common',[blk(.3),when(atk,[blk(.2)])],[blk(.4),when(atk,[blk(.25)])]);
 card('87902575',FL,'Future Visions','spell',1,'common',[when(atk,[blk(.45),draw(1)],[dmg(.5)])],[when(atk,[blk(.55),draw(1)],[dmg(.65)])]);
 card('57869175',FL,'Fortune Lady Past','spell',0,'uncommon',[{op:'grow',n:1},draw(1)],[{op:'grow',n:1},draw(2)]);
 card('82693917',FL,'Fortune Lady Wind','spell',1,'uncommon',[dmg(.2,{target:'foes',flat:gr(200)})],[dmg(.25,{target:'foes',flat:gr(250)})],fort());
 card('67503139',FL,'Prediction Princess Crystaldine','spell',1,'uncommon',[dmg(.15),when(atk,[give('weak',2,T)],[give('vuln',2,T)])],[dmg(.25),when(atk,[give('weak',2,T)],[give('vuln',2,T)])]);
 card('68663748',FL,"Fortune's Future",'spell',1,'uncommon',[draw(2),when(atk,[],[{op:'grow',n:1}])],[draw(2),{op:'grow',n:1}]);
 card('27895597',FL,'Fortune Lady Calling','spell',0,'uncommon',[{op:'randomCard',n:1,filter:{tag:'Fortune'}}],[{op:'randomCard',n:2,filter:{tag:'Fortune'}}],{keywords:{exhaust:true}});
 card('94997874',FL,'Prediction Princess Tarotrei','spell',2,'rare',[when(atk,[give('buffer',1),blk(.35)],[dmg(.7)])],[when(atk,[give('buffer',1),blk(.5)],[dmg(.85)])],{unlock:1});
 card('94068856',FL,'Time Passage','spell',1,'rare',[{op:'grow',n:3}],[{op:'grow',n:4}],{unlock:2,keywords:{exhaust:true}});
 card('70252926',FL,'Fortune Lady Every','spell',2,'rare',[dmg(.45,{flat:gr(350)})],[dmg(.55,{flat:gr(400)})],fort({unlock:1}));
 card('79890560',FL,'Fortune Fairy Hu','spell',1,'rare',[when(atk,[blk(.5),give('weak',1,'foes')],[dmg(.3,{target:'foes'})])],[when(atk,[blk(.6),give('weak',2,'foes')],[dmg(.4,{target:'foes'})])],{unlock:3});
 relic('fl-calling',{name:'Fortune Lady Calling',rarity:'starter',art:27895597,triggers:[{on:'combatStart',ops:[{op:'randomCard',n:1,filter:{tag:'Fortune'}}]},{on:'victory',ops:[{op:'heal',n:400,target:S}]}],text:'At the start of each duel, add a random Fortune card to your hand. After each duel you win, gain 400 LP.'});
 relic('fl-past',{unlock:2,name:"Fortune's Hourglass",rarity:'uncommon',pool:[FL],art:94068856,triggers:[{on:'turnEnd',ops:[{op:'grow',n:1}]}],text:'At the end of your turn, your Fortune cards in hand grow 1 extra turn.'});
 relic('fl-visions',{unlock:4,name:'Future Visions',rarity:'rare',pool:[FL],art:87902575,triggers:[{on:'attacked',ops:[{op:'block',flat:200}]}],text:'Whenever you are attacked, gain 200 block.'});
 C.heroes[FL]={name:'Fortune Lady Every',order:36,unlockRuns:12,lp:8000,atk:2500,def:2200,energy:3,draw:5,relic:'fl-calling',
  text:'Fortune Ladies. Fortune cards stay in your hand and grow every turn you keep them; Prediction cards do something different depending on what the enemy is about to do.',
  deck:['32305461','32305461','32305461','32305461','32305461','31683874','31683874','31683874','31683874','34471458'],
  mechanics:[{name:'Fortune',text:'Fortune cards stay in your hand at the end of your turn and grow every turn you keep them. Play them early for a little, or wait for a lot. Fortune Lady Past and Time Passage speed them up.',cards:['34471458','71870152','29088922','82971335','70252926','57869175','94068856']},
   {name:'Prediction',text:'Prediction cards check the enemy\'s intent: if it is about to attack they defend or weaken, otherwise they strike or expose.',cards:['87902575','6311717','67503139','94997874','79890560']}]};

 // ---- Masked HERO Dark Law: forms ----
 const MH='58481572',form={group:'form'},fm=(power,ops=[])=>[give(power,1),...ops],forms=n=>({per:'forms',n}),inForm={is:'group',group:'form',min:1};
 C.powers.formKoga={...form,name:'Form: Koga',text:'Masked form. Your attacks deal 300 more damage.',mods:{dealtFlatPerStack:300}};
 C.powers.formDarkLaw={...form,name:'Form: Dark Law',text:'Masked form. Whenever you hit an enemy, it loses 150 LP.',triggers:[{on:'hit',ops:[{op:'loseLp',n:150,target:T}]}]};
 C.powers.formVapor={...form,name:'Form: Vapor',text:'Masked form. You take 30% less attack damage.',mods:{taken:.7}};
 C.powers.formDivineWind={...form,name:'Form: Divine Wind',text:'Masked form. Draw 1 more card each turn.',mods:{drawPerStack:1}};
 C.powers.formAcid={...form,name:'Form: Acid',text:'Masked form. At the start of your turn, apply 1 Exposed to all enemies.',triggers:[{on:'turnStart',ops:[give('vuln',1,'foes')]}]};
 C.powers.formAnki={...form,name:'Form: Anki',text:'Masked form. At the end of your turn, gain 400 block.',triggers:[{on:'turnEnd',ops:[{op:'block',flat:400}]}]};
 card('50720316',MH,'Elemental HERO Shadow Mist','spell',1,'starter',[dmg(.3)],[dmg(.4)]);
 card('27780618',MH,'Vision HERO Vyon','spell',1,'starter',[blk(.35)],[blk(.45)]);
 card('21143940',MH,'Mask Change','spell',1,'starter',fm('formKoga',[dmg(.2)]),fm('formKoga',[dmg(.35)]));
 card('58481572',MH,'Masked HERO Dark Law','spell',1,'common',fm('formDarkLaw',[dmg(.25)]),fm('formDarkLaw',[dmg(.35)]));
 card('10920352',MH,'Masked HERO Vapor','spell',1,'common',fm('formVapor',[blk(.3)]),fm('formVapor',[blk(.45)]));
 card('22093873',MH,'Masked HERO Divine Wind','spell',1,'common',fm('formDivineWind',[draw(1)]),fm('formDivineWind',[draw(2)]));
 card('29095552',MH,'Masked HERO Acid','spell',1,'common',fm('formAcid',[give('vuln',1,'foes')]),fm('formAcid',[give('vuln',1,'foes'),dmg(.2,{target:'foes'})]));
 card('59642500',MH,'Masked HERO Anki','spell',1,'common',fm('formAnki',[blk(.25)]),fm('formAnki',[blk(.4)]));
 card('50608164',MH,'Masked HERO Koga','spell',2,'uncommon',fm('formKoga',[dmg(.4)]),fm('formKoga',[dmg(.55)]));
 card('84536654',MH,'Form Change','spell',0,'common',[when(inForm,[draw(1),energy(1)],[draw(1)])],[when(inForm,[draw(2),energy(1)],[draw(2)])]);
 card('87819421',MH,'Mask Charge','spell',0,'uncommon',[{op:'fetch',from:'discard',n:1,choose:true,filter:{tag:'Mask'}}],[{op:'fetch',from:'discard',n:1,choose:true,filter:{tag:'Mask'}},draw(1)],{keywords:{exhaust:true}});
 card('93600443',MH,'Mask Change II','spell',1,'uncommon',[{op:'randomCard',n:1,filter:{tag:'Mask'},costZero:true}],[{op:'randomCard',n:2,filter:{tag:'Mask'},costZero:true}],{keywords:{exhaust:true}});
 card('43340443',MH,'Forced Back','trap',1,'uncommon',[blk(.35),when(inForm,[blk(.2)])],[blk(.45),when(inForm,[blk(.25)])],{trap:{on:'attacked',negate:true}});
 card('58147549',MH,'Masked HERO Goka','spell',2,'uncommon',[dmg(.35,{flat:forms(200)})],[dmg(.45,{flat:forms(250)})]);
 card('89870349',MH,'Masked HERO Blast','spell',2,'rare',[dmg(.3,{target:'foes',flat:forms(150)})],[dmg(.35,{target:'foes',flat:forms(200)})],{unlock:1});
 card('62624486',MH,'Masked HERO Dian','spell',3,'rare',[dmg(.6,{flat:forms(300)})],[dmg(.75,{flat:forms(350)})],{unlock:2});
 for(const id of ['21143940','58481572','10920352','22093873','29095552','59642500','50608164'])C.cards[id].tags=['Mask'];
 relic('mh-mask',{name:'The Mask',rarity:'starter',art:21143940,triggers:[{on:'combatStart',ops:[{op:'randomCard',n:1,filter:{tag:'Mask'},costZero:true}]},{on:'victory',ops:[{op:'heal',n:400,target:S}]}],text:'At the start of each duel, add a random Mask card to your hand; it costs 0 this turn. After each duel you win, gain 400 LP.'});
 relic('mh-change',{unlock:2,name:'Mask Change II',rarity:'uncommon',pool:[MH],art:93600443,triggers:[{on:'cardPlayed',filter:{tag:'Mask'},ops:[{op:'block',flat:200}]}],text:'Whenever you play a Mask card, gain 200 block.'});
 relic('mh-dian',{unlock:4,name:'Masked HERO Dian',rarity:'rare',pool:[MH],art:62624486,triggers:[{on:'cardPlayed',filter:{tag:'Mask'},ops:[draw(1)]}],text:'Whenever you play a Mask card, draw 1 card.'});
 C.heroes[MH]={name:'Masked HERO Dark Law',order:37,unlockRuns:18,lp:8000,atk:2600,def:2000,energy:3,draw:5,relic:'mh-mask',
  text:'Masked HEROes. Mask cards change your form mid-duel, and each form has its own passive; finishers grow with every different form you took this duel.',
  deck:['50720316','50720316','50720316','50720316','50720316','27780618','27780618','27780618','27780618','21143940'],
  mechanics:[{name:'Forms',text:'Each Mask card turns you into a Masked HERO with its own passive: Koga hits harder, Dark Law drains LP on every hit, Vapor takes less damage, Divine Wind draws more, Acid exposes, Anki guards. A new form replaces the old one.',cards:['21143940','58481572','10920352','22093873','29095552','59642500','50608164']},
   {name:'Versatility',text:'Goka, Blast, and Dian grow with every different form you took this duel; Form Change and Forced Back reward being in a form.',cards:['58147549','89870349','62624486','84536654','43340443']}]};
}
// Part 9b: Overheat cools by only 1 per turn, so borrowing really slows the next turns (it refreshed fully before and
// cost nothing: 99% boss wins in the sims).
{
 const C=DEFAULT_CONTENT;C.powers.overheat={...C.powers.overheat,decayBy:1,text:'You start each turn with 1 less energy per stack; it cools by 1 at the start of each turn. Ancient Gear payoffs grow with it.'};
}
// Part 9c: Ancient Gear stats down to the usual range (78% boss wins).
{
 const C=DEFAULT_CONTENT,h=C.heroes['83104731'];h.lp=8000;h.atk=2500;h.def=2000;
 const g=C.relics['ag-geartown'];g.triggers[0].ops[0].flat=200;g.text=g.text.replace('300 block','200 block');
 const f=C.powers.gearFortress;f.triggers[0].ops[0].flat.n=200;f.text=f.text.replace('300','200');
}
// Part 9d: small buffs for the two below the band (Toon 25%, Masked HERO 27%).
{
 const C=DEFAULT_CONTENT;C.heroes['91842653'].atk=2700;C.heroes['58481572'].atk=2800;
 const dl=C.powers.formDarkLaw;dl.triggers[0].ops[0].n=200;dl.text=dl.text.replace('150','200');
}

// Part 10 (batch 3 of the new heroes, from the user's list): Embodiment of Apophis (Trap Monsters that stay set and
// trigger again), Guardian Sphinx (Flip cards set now that flip at the start of your next turn), Demise, King of
// Armageddon (Ritual Spells, tributes and offerings) and Vennominaga (Venom counters that sap enemy attacks).
{
 const C=DEFAULT_CONTENT,T='target',S='self';
 const dmg=(pct,x={})=>({op:'damage',pct,target:T,...x}),blk=(pct,x={})=>({op:'block',pct,...x});
 const give=(power,n,target=S)=>({op:'apply',power,n,target}),draw=n=>({op:'draw',n}),energy=n=>({op:'energy',n});
 const when=(cond,ops,els)=>({op:'if',cond,ops,...(els?{else:els}:{})});
 const card=(id,hero,name,type,cost,rarity,ops,up,x={})=>{C.cards[id]={name,type,cost,rarity,pool:[hero],ops,up:{ops:up},...x}};
 const relic=(id,x)=>{C.relics[id]=x};
 const traps=n=>({per:'traps',n});

 // ---- Embodiment of Apophis: Trap Monsters ----
 const AP='28649820',tm=(on,stay,x={})=>({tags:['Trap Monster'],trap:{on,stay,...(x.trap||{})},...x});
 C.powers.templeKings={name:'Temple of the Kings',text:'Whenever one of your traps triggers, deal 200 damage to all enemies per stack.',triggers:[{on:'trapTriggered',ops:[{op:'damage',flat:{n:200,per:'stacks'},target:'foes',noAttack:true}]}]};
 card('3149764',AP,'Tutan Mask','spell',1,'starter',[dmg(.3)],[dmg(.4)]);
 card('49514333',AP,'Tiki Soul','trap',1,'starter',[blk(.3)],[blk(.4)],tm('attacked',2));
 card('28649820',AP,'Embodiment of Apophis','trap',1,'starter',[dmg(.25,{target:'attacker'}),blk(.15)],[dmg(.3,{target:'attacker'}),blk(.2)],tm('attacked',3));
 card('3129635',AP,'Tiki Curse','trap',1,'common',[dmg(.3,{target:'attacker'})],[dmg(.4,{target:'attacker'})],tm('attacked',2));
 card('26905245',AP,'Metal Reflect Slime','trap',1,'common',[blk(.45)],[blk(.6)],tm('attacked',2));
 card('79852326',AP,'Zoma the Spirit','trap',1,'common',[{op:'loseLp',n:350,target:'randomFoe'}],[{op:'loseLp',n:500,target:'randomFoe'}],tm('damaged',3));
 card('23626223',AP,'Statue of Anguish Pattern','trap',1,'common',[give('weak',1,'foes')],[give('weak',1,'foes'),blk(.2)],tm('enemyTurnStart',3));
 card('65810489',AP,'Statue of the Wicked','trap',0,'common',[blk(.2)],[blk(.3)],tm('attacked',2));
 card('1082946',AP,'Pyro Clock of Destiny','spell',0,'common',[draw(1),{op:'block',flat:traps(100)}],[draw(2),{op:'block',flat:traps(100)}]);
 card('56948373',AP,'Mask of the Accursed','spell',1,'uncommon',[dmg(.2,{flat:traps(200)})],[dmg(.25,{flat:traps(250)})]);
 card('57953380',AP,'Card of Safe Return','spell',1,'uncommon',[draw(1),{op:'draw',n:{base:0,n:1,per:'traps'}}],[draw(2),{op:'draw',n:{base:0,n:1,per:'traps'}}],{keywords:{exhaust:true}});
 card('29401950-ap',AP,'Bottomless Trap Hole','trap',2,'uncommon',[dmg(.6,{target:'attacker'})],[dmg(.75,{target:'attacker'})],{art:29401950,trap:{on:'attacked',negate:true}});
 card('29762407',AP,'Temple of the Kings','power',2,'uncommon',[give('templeKings',1)],[give('templeKings',1),blk(.3)]);
 card('34568403',AP,'Arcana Force VII - The Chariot','spell',2,'rare',[dmg(.4,{target:'foes',flat:traps(150)})],[dmg(.5,{target:'foes',flat:traps(200)})],{unlock:1});
 card('69514125',AP,'Avenging Knight Parshath','trap',2,'rare',[dmg(.45,{target:'attacker'}),blk(.3)],[dmg(.55,{target:'attacker'}),blk(.4)],tm('attacked',3,{unlock:2}));
 card('76039636',AP,'Doom Dozer','spell',3,'rare',[dmg(.6,{flat:traps(300)})],[dmg(.75,{flat:traps(350)})],{unlock:3});
 relic('ap-wall',{name:'Temple Brazier',rarity:'starter',art:29762407,triggers:[{on:'trapTriggered',ops:[{op:'block',flat:100}]},{on:'victory',ops:[{op:'heal',n:400,target:S}]}],text:'Whenever one of your traps triggers, gain 100 block. After each duel you win, gain 400 LP.'});
 relic('ap-crush',{unlock:2,name:'Statue of Anguish',rarity:'uncommon',pool:[AP],art:23626223,triggers:[{on:'trapTriggered',every:3,reset:'turn',ops:[draw(1)]}],text:'Every third trap that triggers in a turn draws 1 card.'});
 relic('ap-tiki',{unlock:4,name:'Tiki Totem',rarity:'rare',pool:[AP],art:3129635,triggers:[{on:'turnEnd',cond:{is:'traps',min:3},ops:[{op:'block',flat:400}]}],text:'At the end of your turn, if you have 3+ traps set, gain 400 block.'});
 C.heroes[AP]={name:'Embodiment of Apophis',order:38,unlockRuns:6,lp:8500,atk:2200,def:2400,energy:3,draw:5,relic:'ap-wall',
  text:'Trap Monsters. Traps that stay set and trigger again and again; spells that grow with every trap you have set.',
  deck:['3149764','3149764','3149764','3149764','49514333','49514333','49514333','49514333','28649820','28649820'],
  mechanics:[{name:'Trap Monsters',text:'Trap Monsters stay set after they trigger, until they have triggered 2 or 3 times. Set them early and they keep defending and striking back.',cards:['28649820','49514333','3129635','26905245','79852326','23626223','69514125']},
   {name:'Trap field',text:'Mask of the Accursed, The Chariot, Doom Dozer, Pyro Clock and Card of Safe Return grow with the number of traps you have set; Temple of the Kings hits all enemies whenever one triggers.',cards:['56948373','34568403','76039636','1082946','57953380','29762407']}]};

 // ---- Guardian Sphinx: Flip ----
 const GS='40659562',flip=(x={})=>({tags:['Flip'],trap:{on:'turnStart'},...x});
 card('7089711',GS,'Hane-Hane','spell',1,'starter',[dmg(.3)],[dmg(.4)]);
 card('52323207',GS,'Golem Sentry','spell',1,'starter',[blk(.35)],[blk(.45)]);
 card('93920745',GS,'Penguin Soldier','trap',1,'starter',[dmg(.45,{target:'randomFoe'})],[dmg(.6,{target:'randomFoe'})],flip());
 card('79106360',GS,'Morphing Jar #2','trap',1,'common',[draw(2),energy(1)],[draw(3),energy(1)],flip());
 card('28933734',GS,'Mask of Darkness','trap',0,'common',[{op:'fetch',from:'discard',n:1,choose:true}],[{op:'fetch',from:'discard',n:1,choose:true},draw(1)],flip());
 card('16226786',GS,'Night Assailant','trap',1,'common',[dmg(.55,{target:'randomFoe'})],[dmg(.7,{target:'randomFoe'})],flip());
 card('2326738',GS,'Des Lacooda','trap',1,'common',[blk(.5),draw(1)],[blk(.65),draw(1)],flip());
 card('15383415',GS,'Swarm of Scarabs','trap',1,'common',[dmg(.3,{target:'foes'})],[dmg(.4,{target:'foes'})],flip());
 card('3510565',GS,'Stealth Bird','spell',1,'common',[dmg(.25),{op:'loseLp',n:{base:0,n:150,per:'traps'},target:T}],[dmg(.3),{op:'loseLp',n:{base:0,n:200,per:'traps'},target:T}]);
 card('41872150',GS,'Swarm of Locusts','trap',2,'uncommon',[dmg(.4,{target:'foes'}),give('weak',1,'foes')],[dmg(.5,{target:'foes'}),give('weak',2,'foes')],flip());
 card('38699854',GS,'Book of Taiyou','spell',0,'uncommon',[{op:'flip'}],[{op:'flip'},draw(1)],{keywords:{exhaust:true}});
 card('22567609',GS,'Nimble Momonga','trap',1,'uncommon',[{op:'heal',n:600,target:S},blk(.3)],[{op:'heal',n:800,target:S},blk(.4)],flip());
 card('57617178-gs',GS,'Ryko Ambush','spell',1,'uncommon',[blk(.25,{flat:traps(200)})],[blk(.3,{flat:traps(250)})],{art:21502796});
 card('40659562',GS,'Guardian Sphinx','trap',2,'rare',[dmg(.5,{target:'foes'}),blk(.4)],[dmg(.6,{target:'foes'}),blk(.5)],flip({unlock:1}));
 card('45141844-gs',GS,'Cyber Jar Burst','trap',2,'rare',[dmg(.35,{target:'foes'}),draw(3)],[dmg(.45,{target:'foes'}),draw(3),energy(1)],flip({unlock:2,art:34124316}));
 card('6958551-gs',GS,'Turn Over','spell',1,'rare',[draw(2),{op:'flip'}],[draw(3),{op:'flip'}],{unlock:3,art:38699854,keywords:{exhaust:true}});
 relic('gs-jar',{name:'Morphing Jar',rarity:'starter',art:33508719,triggers:[{on:'trapTriggered',filter:{tag:'Flip'},ops:[{op:'block',flat:150}]},{on:'victory',ops:[{op:'heal',n:400,target:S}]}],text:'Whenever a Flip card flips, gain 150 block. After each duel you win, gain 400 LP.'});
 relic('gs-sentry',{unlock:2,name:'Golem Sentry',rarity:'uncommon',pool:[GS],art:52323207,triggers:[{on:'combatStart',ops:[{op:'randomCard',n:1,filter:{tag:'Flip'},costZero:true}]}],text:'At the start of each duel, add a random Flip card to your hand; it costs 0 this turn.'});
 relic('gs-moon',{unlock:4,name:'Book of Eclipse',rarity:'rare',pool:[GS],art:38699854,triggers:[{on:'turnEnd',cond:{is:'traps',min:2},ops:[{op:'block',flat:350}]}],text:'At the end of your turn, if you have 2+ cards set, gain 350 block.'});
 C.heroes[GS]={name:'Guardian Sphinx',order:39,unlockRuns:9,lp:8000,atk:2400,def:2400,energy:3,draw:5,relic:'gs-jar',
  text:'Flip monsters. Set Flip cards face-down now; they flip at the start of your next turn with a stronger effect than a normal card.',
  deck:['7089711','7089711','7089711','7089711','52323207','52323207','52323207','52323207','93920745','93920745'],
  mechanics:[{name:'Flip',text:'Flip cards are set face-down. At the start of your next turn they all flip and resolve: more value for the same energy, but a turn later.',cards:['93920745','79106360','16226786','2326738','15383415','41872150','40659562']},
   {name:'Face-down',text:'Book of Taiyou and Turn Over flip everything right away; Stealth Bird and Ryko Ambush grow with the number of cards you have set.',cards:['38699854','6958551-gs','3510565','57617178-gs']}]};

 // ---- Demise, King of Armageddon: Rituals ----
 const DE='72426662',banished=n=>({per:'exhaust',n}),trib=n=>({op:'exhaust',n,choose:true}),rit=(x={})=>({tags:['Ritual'],...x});
 card('95492061',DE,'Manju of the Ten Thousand Hands','spell',1,'starter',[dmg(.25),draw(1)],[dmg(.35),draw(1)]);
 card('23401839',DE,'Senju of the Thousand Hands','spell',1,'starter',[blk(.35)],[blk(.45)]);
 card('8198712',DE,'End of the World','spell',1,'starter',[{op:'addCard',card:'72426662',n:1,to:'hand',costZero:true}],[{op:'addCard',card:'72426662',n:1,to:'hand',costZero:true},draw(1)],{tags:['Ritual Spell'],keywords:{exhaust:true}});
 card('72426662',DE,'Demise, King of Armageddon','spell',3,'rare',[trib(2),dmg(.6,{target:'foes',flat:banished(80)})],[trib(2),dmg(.75,{target:'foes',flat:banished(100)})],rit());
 card('46427957',DE,'Ruin, Queen of Oblivion','spell',3,'rare',[trib(2),dmg(.45,{times:2,flat:banished(60)})],[trib(2),dmg(.55,{times:2,flat:banished(70)})],rit());
 card('77235086',DE,'Cyber Angel Benten','spell',2,'uncommon',[trib(1),blk(.5,{flat:banished(60)}),dmg(.3)],[trib(1),blk(.6,{flat:banished(70)}),dmg(.4)],rit());
 card('3629090',DE,'Cyber Angel Idaten','spell',2,'uncommon',[trib(1),dmg(.5,{flat:banished(70)})],[trib(1),dmg(.65,{flat:banished(80)})],rit());
 card('39618799',DE,'Cyber Angel Dakini','spell',3,'rare',[trib(2),dmg(.4,{target:'foes',flat:banished(70)}),give('weak',2,'foes')],[trib(2),dmg(.5,{target:'foes',flat:banished(80)}),give('weak',2,'foes')],rit({unlock:2}));
 card('39996157',DE,'Machine Angel Ritual','spell',1,'common',[{op:'randomCard',n:1,filter:{tag:'Ritual'},costZero:true}],[{op:'randomCard',n:1,filter:{tag:'Ritual'},costZero:true},draw(1)],{tags:['Ritual Spell'],keywords:{exhaust:true}});
 card('46052429',DE,'Advanced Ritual Art','spell',0,'common',[{op:'fetch',from:'discard',n:1,choose:true,filter:{tag:'Ritual'}}],[{op:'fetch',from:'discard',n:1,choose:true,filter:{tag:'Ritual'}},draw(1)],{tags:['Ritual Spell'],keywords:{exhaust:true}});
 card('96729612',DE,'Preparation of Rites','spell',1,'common',[draw(2),trib(1)],[draw(3),trib(1)]);
 card('57617178',DE,'Sonic Bird','spell',0,'common',[{op:'randomCard',n:1,filter:{tag:'Ritual Spell'}}],[{op:'randomCard',n:1,filter:{tag:'Ritual Spell'},costZero:true}]);
 card('13048472',DE,'Pre-Preparation of Rites','spell',1,'uncommon',[trib(1),{op:'block',flat:banished(80)},draw(1)],[trib(1),{op:'block',flat:banished(100)},draw(2)]);
 card('84385264',DE,'Lycanthrope','spell',2,'uncommon',[trib(1),dmg(.35,{flat:banished(120)})],[trib(1),dmg(.45,{flat:banished(140)})],rit());
 card('64631466',DE,'Relinquished','spell',2,'rare',[trib(1),{op:'block',flat:banished(150)}],[trib(1),{op:'block',flat:banished(180)},draw(1)],rit({unlock:1}));
 card('30208479',DE,'Magician of Black Chaos','spell',3,'rare',[trib(2),dmg(.5,{flat:banished(100)}),{op:'randomCard',n:1,filter:{type:'spell'}}],[trib(2),dmg(.6,{flat:banished(120)}),{op:'randomCard',n:1,filter:{type:'spell'}}],rit({unlock:3}));
 card('21082832-de',DE,'Chaos Form','spell',1,'rare',[{op:'randomCard',n:2,filter:{tag:'Ritual'},costZero:true}],[{op:'randomCard',n:2,filter:{tag:'Ritual'},costZero:true},draw(1)],{unlock:2,art:21082832,tags:['Ritual Spell'],keywords:{exhaust:true}});
 relic('de-altar',{name:'Ritual Altar',rarity:'starter',art:55761792,triggers:[{on:'exhausted',ops:[{op:'block',flat:100}]},{on:'victory',ops:[{op:'heal',n:400,target:S}]}],text:'Whenever you banish a card, gain 100 block. After each duel you win, gain 400 LP.'});
 relic('de-rites',{unlock:2,name:'Black Luster Ritual',rarity:'uncommon',pool:[DE],art:55761792,triggers:[{on:'combatStart',ops:[{op:'randomCard',n:1,filter:{tag:'Ritual Spell'}}]}],text:'At the start of each duel, add a random Ritual Spell to your hand.'});
 relic('de-offering',{unlock:4,name:'Offering Bowl',rarity:'rare',pool:[DE],art:13048472,triggers:[{on:'exhausted',every:2,reset:'turn',ops:[draw(1)]}],text:'Every second card you banish in a turn draws 1 card.'});
 C.heroes[DE]={name:'Demise, King of Armageddon',order:40,unlockRuns:14,lp:8500,atk:2400,def:2000,energy:3,draw:5,relic:'de-altar',
  text:'Rituals. Ritual Spells bring huge Ritual monsters at no cost; the monsters demand tributes from your hand and grow with every card you have offered.',
  deck:['95492061','95492061','95492061','95492061','95492061','23401839','23401839','23401839','23401839','8198712'],
  mechanics:[{name:'Ritual Summon',text:'Ritual Spells add Ritual monsters to your hand that cost 0 this turn. Each Ritual monster first tributes (banishes) 1 or 2 cards from your hand.',cards:['8198712','39996157','21082832-de','46052429','57617178','72426662','46427957']},
   {name:'Offerings',text:'Ritual monsters deal or block more for every card banished this duel, so each tribute makes the next one stronger.',cards:['84385264','64631466','3629090','77235086','30208479','13048472','96729612']}]};

 // ---- Vennominaga: Venom counters ----
 const VE='8062132',venom=(n,target=T)=>give('venom',n,target),vc=n=>({per:'theirs',power:'venom',n});
 C.powers.venom={name:'Venom Counter',debuff:true,mods:{dealtFlatPerStack:-80},text:'Deals 80 less attack damage per counter. Venom counters never wear off; snake cards grow with them.'};
 C.powers.venomSwamp={name:'Venom Swamp',text:'At the end of your turn, add 1 Venom Counter to every enemy per stack.',triggers:[{on:'turnEnd',ops:[{op:'apply',power:'venom',n:'stacks',target:'foes'}]}]};
 card('22499463',VE,'Venom Cobra','spell',1,'starter',[dmg(.3)],[dmg(.4)]);
 card('73899015',VE,'Venom Snake','spell',1,'starter',[blk(.3),venom(1,'randomFoe')],[blk(.4),venom(1,'randomFoe')]);
 card('9284723',VE,'Venom Boa','spell',1,'starter',[dmg(.2),venom(2)],[dmg(.25),venom(3)]);
 card('36278828',VE,'Venom Serpent','spell',0,'common',[venom(1),draw(1)],[venom(2),draw(1)]);
 card('17189677',VE,'Snake Rain','spell',1,'common',[venom(2,'foes')],[venom(3,'foes')]);
 card('60728397',VE,'Venom Shot','spell',1,'uncommon',[{op:'multiplyPower',power:'venom',n:2,target:T}],[{op:'multiplyPower',power:'venom',n:2,target:T},draw(1)],{keywords:{exhaust:true}});
 card('81791932',VE,'Snake Whistle','spell',1,'common',[blk(.25,{flat:vc(60)})],[blk(.3,{flat:vc(80)})]);
 card('16067089',VE,'Rise of the Snake Deity','spell',1,'common',[dmg(.2,{flat:vc(100)})],[dmg(.25,{flat:vc(130)})]);
 card('22609617',VE,'Mataza the Zapper','spell',1,'common',[dmg(.2,{times:2}),when({is:'has',power:'venom',who:'target'},[venom(1)])],[dmg(.25,{times:2}),when({is:'has',power:'venom',who:'target'},[venom(2)])]);
 card('54306223',VE,'Venom Swamp','power',1,'uncommon',[give('venomSwamp',1)],[give('venomSwamp',1),venom(2,'foes')]);
 card('72677437',VE,'Vennominon the King of Poisonous Snakes','spell',2,'uncommon',[dmg(.35,{flat:vc(150)})],[dmg(.45,{flat:vc(180)})]);
 card('8062132-ve',VE,'Venom Fang','spell',1,'uncommon',[{op:'loseLp',n:{base:100,n:100,per:'theirs',power:'venom'},target:T}],[{op:'loseLp',n:{base:200,n:120,per:'theirs',power:'venom'},target:T}],{art:22499463});
 card('8062132',VE,'Vennominaga the Deity of Poisonous Snakes','spell',3,'rare',[dmg(.5,{flat:vc(250)})],[dmg(.6,{flat:vc(300)})],{unlock:1});
 card('16067089-ve',VE,'Snake Deity Ascends','spell',2,'rare',[venom(3,'foes'),blk(.4)],[venom(4,'foes'),blk(.5)],{unlock:2,art:16067089,keywords:{exhaust:true}});
 card('9284723-ve',VE,'Coils of the Boa','spell',2,'rare',[dmg(.3,{target:'foes',flat:vc(120)})],[dmg(.35,{target:'foes',flat:vc(150)})],{unlock:3,art:9284723});
 relic('ve-swamp',{name:'Snake Pit',rarity:'starter',art:54306223,triggers:[{on:'turnStart',ops:[venom(1,'randomFoe')]},{on:'victory',ops:[{op:'heal',n:400,target:S}]}],text:'At the start of your turn, add 1 Venom Counter to a random enemy. After each duel you win, gain 400 LP.'});
 relic('ve-whistle',{unlock:2,name:'Snake Whistle',rarity:'uncommon',pool:[VE],art:81791932,triggers:[{on:'combatStart',ops:[venom(2,'foes')]}],text:'At the start of each duel, add 2 Venom Counters to every enemy.'});
 relic('ve-cobra',{unlock:4,name:'Cobra Idol',rarity:'rare',pool:[VE],art:22499463,triggers:[{on:'attacked',ops:[venom(1,'attacker')]}],text:'Whenever you are attacked, add 1 Venom Counter to the attacker.'});
 C.heroes[VE]={name:'Vennominaga the Deity of Poisonous Snakes',order:41,unlockRuns:20,lp:8000,atk:2400,def:2200,energy:3,draw:5,relic:'ve-swamp',
  text:'Venom snakes. Venom Counters never wear off: every counter weakens an enemy\'s attacks, and the snake gods hit harder for each one.',
  deck:['22499463','22499463','22499463','22499463','22499463','73899015','73899015','73899015','73899015','9284723'],
  mechanics:[{name:'Venom Counters',power:'venom',text:'Venom Counters stay on an enemy for the whole duel; each makes its attacks deal 80 less. Snake Rain, Venom Swamp and Venom Shot pile them up fast.',cards:['9284723','73899015','36278828','17189677','54306223','60728397']},
   {name:'Snake gods',text:'Vennominaga, Vennominon, Rise of the Snake Deity, Venom Fang and Snake Whistle grow with the Venom Counters on the enemy.',cards:['8062132','72677437','16067089','8062132-ve','81791932','9284723-ve']}]};
}
// Part 10b: balance after the first sims (Vennominaga 100%, Apophis 68%, Demise 61%, Guardian Sphinx 26%).
{
 const C=DEFAULT_CONTENT,each=(id,fn)=>{const d=C.cards[id];if(!d)return;for(const ops of [d.ops,d.up?.ops])for(const o of ops||[])fn(o)};
 C.powers.venom={...C.powers.venom,mods:{dealtFlatPerStack:-25},text:'Deals 25 less attack damage per counter. Venom counters never wear off; snake cards grow with them.'};
 C.heroes['8062132'].mechanics[0].text=C.heroes['8062132'].mechanics[0].text.replace('80 less','25 less');
 C.heroes['8062132'].lp=7500;
 C.heroes['28649820'].lp=7500;C.heroes['28649820'].def=2100;
 C.heroes['72426662'].lp=8000;C.heroes['72426662'].atk=2200;
 const gs=C.heroes['40659562'];gs.atk=2700;
 for(const id of ['93920745','16226786','15383415','41872150','40659562'])each(id,o=>{if(o.op==='damage')o.pct=Math.round((o.pct+.1)*100)/100});
}
// Part 10c: Vennominaga's counters pile up all duel, so each one has to be worth less (97% boss wins).
{
 const C=DEFAULT_CONTENT,each=(id,fn)=>{const d=C.cards[id];if(!d)return;for(const ops of [d.ops,d.up?.ops])for(const o of ops||[])fn(o)};
 const half=o=>{for(const v of [o.flat,o.n])if(v&&typeof v==='object'&&v.power==='venom')v.n=Math.round(v.n/2/10)*10};
 for(const id of ['8062132','72677437','16067089','9284723-ve','8062132-ve','81791932'])each(id,half);
 each('60728397',o=>{if(o.op==='multiplyPower')o.n=1.5});
 C.heroes['8062132'].atk=2200;
}
// Part 10d: Venom saps a share of the enemy's attacks instead of a flat amount per hit (multi-hit enemies were
// neutralised); Venom Shot really multiplies by 1.5.
{
 const C=DEFAULT_CONTENT,each=(id,fn)=>{const d=C.cards[id];if(!d)return;for(const ops of [d.ops,d.up?.ops])for(const o of ops||[])fn(o)};
 C.powers.venom={...C.powers.venom,mods:{dealtPctPerStack:-.015},text:'Deals 1.5% less attack damage per counter (at most 60% less). Venom counters never wear off; snake cards grow with them.'};
 const m=C.heroes['8062132'].mechanics[0];m.text=m.text.replace('each makes its attacks deal 25 less','each makes its attacks 1.5% weaker');
 each('60728397',o=>{if(o.op==='multiplyPower'){delete o.n;o.x=1.5}});
}
// Part 10e: trim Vennominaga (62%) and Guardian Sphinx (66%) toward the band.
{const C=DEFAULT_CONTENT;C.heroes['8062132'].lp=7000;C.heroes['8062132'].def=1900;C.heroes['40659562'].atk=2400;C.heroes['40659562'].def=2100}

// Part 11 (batch 4 of the new heroes): Shadow Ghoul (Zombies that grow with your Graveyard and act when discarded),
// D.D. Warrior Lady (D.D. cards banish themselves and come back two turns later), Cosmic Fortress Gol'gar (A-Counters:
// enough of them take over an enemy's attack) and Super Vehicroid Jumbo Drill (Roids get cheaper every time you play
// them and grow with each play).
{
 const C=DEFAULT_CONTENT,T='target',S='self';
 const dmg=(pct,x={})=>({op:'damage',pct,target:T,...x}),blk=(pct,x={})=>({op:'block',pct,...x});
 const give=(power,n,target=S)=>({op:'apply',power,n,target}),draw=n=>({op:'draw',n}),energy=n=>({op:'energy',n});
 const when=(cond,ops,els)=>({op:'if',cond,ops,...(els?{else:els}:{})});
 // An id another card already uses gets a suffix (the art stays the card's own); decks and mechanics follow the rename.
 const ren={},card=(id,hero,name,type,cost,rarity,ops,up,x={})=>{let k=id;if(C.cards[k]){k=id+'-'+hero;ren[id]=k;x={art:Number(id),...x}}C.cards[k]={name,type,cost,rarity,pool:[hero],ops,up:{ops:up},...x}};
 const relic=(id,x)=>{C.relics[id]=x};
 const fix=h=>{h.deck=h.deck.map(k=>ren[k]||k);for(const m of h.mechanics||[])m.cards=m.cards.map(k=>ren[k]||k)};
 for(const k of Object.keys(C.powers))if(C.powers[k].group==='form')C.powers[k].exclusive=true;

 // ---- Shadow Ghoul: Graveyard ----
 const SG='30778711',grave=n=>({per:'discard',n}),z=(x={})=>({tags:['Zombie'],...x}),disc=n=>({op:'discard',n,choose:true});
 card('63665875',SG,'Goblin Zombie','spell',1,'starter',[dmg(.3)],[dmg(.4)],z({onDiscard:[draw(1)]}));
 card('77044671',SG,'Pyramid Turtle','spell',1,'starter',[blk(.35)],[blk(.45)],z({onDiscard:[{op:'block',flat:300}]}));
 card('81439173',SG,'Foolish Burial','spell',0,'starter',[disc(1),draw(1)],[disc(1),draw(2)]);
 card('92826944',SG,'Mezuki','spell',1,'common',[dmg(.25)],[dmg(.35)],z({onDiscard:[{op:'fetch',from:'discard',n:1,filter:{tag:'Zombie'}}]}));
 card('52467217',SG,'Gozuki','spell',0,'common',[disc(1),dmg(.2)],[disc(1),dmg(.3)],z());
 card('33420078',SG,'Plaguespreader Zombie','spell',1,'common',[dmg(.2),give('weak',1,T)],[dmg(.25),give('weak',2,T)],z({onDiscard:[give('weak',1,'randomFoe')]}));
 card('57281778',SG,'Ryu Kokki','spell',1,'common',[dmg(.2,{flat:grave(40)})],[dmg(.25,{flat:grave(50)})],z());
 card('23205979',SG,'Spirit Reaper','spell',1,'common',[blk(.25,{flat:grave(30)})],[blk(.3,{flat:grave(40)})],z({onDiscard:[{op:'block',flat:200}]}));
 card('14536035',SG,'Dark Grepher','spell',1,'common',[disc(2),draw(2)],[disc(2),draw(3)]);
 card('16762927',SG,"Gravekeeper's Servant",'spell',1,'uncommon',[{op:'discardHand'},{op:'draw',n:5}],[{op:'discardHand'},{op:'draw',n:5},energy(1)],{keywords:{exhaust:true}});
 card('2204140',SG,'Book of Life','spell',1,'uncommon',[{op:'fetch',from:'discard',n:2,choose:true,filter:{tag:'Zombie'}}],[{op:'fetch',from:'discard',n:2,choose:true,filter:{tag:'Zombie'}},draw(1)],{keywords:{exhaust:true}});
 card('71200730',SG,'Despair from the Dark','spell',2,'uncommon',[dmg(.4,{flat:grave(50)})],[dmg(.5,{flat:grave(60)})],z({onDiscard:[{op:'damage',flat:500,target:'randomFoe',noAttack:true}]}));
 card('4064256',SG,'Zombie World','power',1,'uncommon',[give('zombieWorld',1)],[give('zombieWorld',1),draw(1)]);
 C.powers.zombieWorld={name:'Zombie World',text:'Whenever you discard a card, deal 150 damage to a random enemy per stack.',triggers:[{on:'discarded',ops:[{op:'damage',flat:{n:150,per:'stacks'},target:'randomFoe',noAttack:true}]}]};
 card('53839837',SG,'Vampire Lord','spell',2,'rare',[dmg(.45,{flat:grave(60),lifesteal:true})],[dmg(.55,{flat:grave(70),lifesteal:true})],z({unlock:1}));
 card('5186893',SG,'Red-Eyes Zombie Dragon','spell',3,'rare',[dmg(.55,{flat:grave(90)})],[dmg(.65,{flat:grave(110)})],z({unlock:2}));
 card('17259470',SG,'Zombie Master','spell',1,'rare',[disc(1),{op:'fetch',from:'discard',n:1,choose:true,filter:{tag:'Zombie'},costZero:true}],[disc(1),{op:'fetch',from:'discard',n:2,choose:true,filter:{tag:'Zombie'},costZero:true}],{unlock:3,keywords:{exhaust:true}});
 card('30778711',SG,'Shadow Ghoul','spell',2,'rare',[dmg(.3,{times:2,flat:grave(30)})],[dmg(.35,{times:2,flat:grave(40)})],z({unlock:1}));
 relic('sg-mummy',{name:'Call of the Mummy',rarity:'starter',art:4861205,triggers:[{on:'discarded',ops:[{op:'block',flat:100}]},{on:'victory',ops:[{op:'heal',n:400,target:S}]}],text:'Whenever you discard a card, gain 100 block. After each duel you win, gain 400 LP.'});
 relic('sg-soul',{unlock:2,name:'Card of the Soul',rarity:'uncommon',pool:[SG],art:7044562,triggers:[{on:'discarded',every:3,reset:'turn',ops:[energy(1)]}],text:'Every third card you discard in a turn gives 1 energy.'});
 relic('sg-blud',{unlock:4,name:'Il Blud',rarity:'rare',pool:[SG],art:70595331,triggers:[{on:'combatStart',ops:[{op:'mill',n:5}]}],text:'At the start of each duel, send the top 5 cards of your deck to the Graveyard.'});
 C.heroes[SG]={name:'Shadow Ghoul',order:42,unlockRuns:8,lp:8000,atk:2400,def:2000,energy:3,draw:5,relic:'sg-mummy',
  text:'Zombies. Discard on purpose: many Zombies do something extra when discarded, and the big ones grow with every card in your Graveyard.',
  deck:['63665875','63665875','63665875','63665875','63665875','77044671','77044671','77044671','77044671','81439173'],
  mechanics:[{name:'From the grave',text:'Many Zombies have a "When discarded" effect. Foolish Burial, Gozuki and Dark Grepher let you discard them on purpose; Zombie World punishes enemies for every discard.',cards:['63665875','77044671','92826944','33420078','71200730','81439173','14536035','4064256']},
   {name:'Graveyard size',text:'Ryu Kokki, Spirit Reaper, Vampire Lord, Shadow Ghoul and Red-Eyes Zombie Dragon grow with every card in your Graveyard; Book of Life and Zombie Master bring Zombies back.',cards:['57281778','23205979','53839837','30778711','5186893','2204140','17259470']}]};

 // ---- D.D. Warrior Lady: D.D. returns ----
 const DD='7572887',dd=(x={})=>({tags:['D.D.'],...x,keywords:{exhaust:true,dd:true,...(x.keywords||{})}}),ban=n=>({per:'exhaust',n});
 card('37043180',DD,'D.D. Warrior','spell',1,'starter',[dmg(.45)],[dmg(.6)],dd());
 card('48092532',DD,'D.D. Survivor','spell',1,'starter',[blk(.5)],[blk(.65)],dd());
 card('11961740',DD,'Different Dimension Capsule','spell',0,'starter',[draw(2)],[draw(3)],dd());
 card('70074904',DD,'D.D. Assailant','spell',1,'common',[dmg(.35),give('bound',1,T)],[dmg(.45),give('bound',1,T)],dd());
 card('3773196',DD,'D.D. Scout Plane','spell',0,'common',[dmg(.25),draw(1)],[dmg(.35),draw(1)],dd());
 card('24508238',DD,'D.D. Crow','spell',0,'common',[{op:'removePower',power:'buffs',target:T},draw(1)],[{op:'removePower',power:'buffs',target:T},draw(1),energy(1)],dd());
 card('61528025',DD,'Banisher of the Light','spell',1,'common',[dmg(.25,{flat:ban(60)})],[dmg(.3,{flat:ban(80)})]);
 card('67095270',DD,'Dimension Wall','trap',1,'common',[{op:'reflect'}],[{op:'reflect'},blk(.2)],{trap:{on:'attacked',negate:true},tags:['D.D.']});
 card('5606466',DD,'D.D. Trap Hole','trap',1,'common',[dmg(.5,{target:'attacker'})],[dmg(.65,{target:'attacker'})],{trap:{on:'attacked',negate:true},tags:['D.D.']});
 card('8628798',DD,'D.D. Dynamite','spell',1,'uncommon',[{op:'loseLp',n:{base:200,n:100,per:'exhaust'},target:T}],[{op:'loseLp',n:{base:300,n:120,per:'exhaust'},target:T}]);
 card('60912752',DD,'D.D. Borderline','power',1,'uncommon',[give('ddBorder',1)],[give('ddBorder',1),draw(1)]);
 C.powers.ddBorder={name:'D.D. Borderline',text:'Whenever you banish a card, deal 150 damage to a random enemy per stack.',triggers:[{on:'exhausted',ops:[{op:'damage',flat:{n:150,per:'stacks'},target:'randomFoe',noAttack:true}]}]};
 card('81674782',DD,'Dimensional Fissure','spell',1,'uncommon',[{op:'exhaust',n:2,choose:true,upTo:true},draw(2)],[{op:'exhaust',n:2,choose:true,upTo:true},draw(3)]);
 card('36733451',DD,'Dimensional Alchemist','spell',1,'uncommon',[blk(.25,{flat:ban(60)}),draw(1)],[blk(.3,{flat:ban(80)}),draw(1)]);
 card('82112775',DD,'D.D.M. - Different Dimension Master','spell',2,'rare',[dmg(.6),give('vuln',2,T)],[dmg(.75),give('vuln',2,T)],dd({unlock:1}));
 card('50939127',DD,'Different Dimension Dragon','spell',2,'rare',[blk(.6),give('buffer',1)],[blk(.75),give('buffer',1)],dd({unlock:2}));
 card('40133511',DD,'Bazoo the Soul-Eater','spell',2,'rare',[dmg(.35,{flat:ban(120)})],[dmg(.45,{flat:ban(140)})],{unlock:1});
 card('30241314',DD,'Macro Cosmos','spell',1,'rare',[{op:'exhaustHand'},{op:'draw',n:4}],[{op:'exhaustHand'},{op:'draw',n:5}],{unlock:3,keywords:{exhaust:true}});
 relic('dd-return',{name:'Return from the Different Dimension',rarity:'starter',art:27174286,triggers:[{on:'exhausted',ops:[{op:'block',flat:120}]},{on:'victory',ops:[{op:'heal',n:400,target:S}]}],text:'Whenever you banish a card, gain 120 block. After each duel you win, gain 400 LP.'});
 relic('dd-burial',{unlock:2,name:'Burial from a Different Dimension',rarity:'uncommon',pool:[DD],art:48976825,triggers:[{on:'exhausted',every:3,reset:'turn',ops:[draw(1)]}],text:'Every third card you banish in a turn draws 1 card.'});
 relic('dd-lady',{unlock:4,name:'Dimension Gate',rarity:'rare',pool:[DD],art:7572887,triggers:[{on:'turnStart',ops:[{op:'damage',flat:ban(25),target:'randomFoe',noAttack:true}]}],text:'At the start of your turn, deal 25 damage to a random enemy per card banished this duel.'});
 C.heroes[DD]={name:'D.D. Warrior Lady',order:43,unlockRuns:11,lp:8000,atk:2400,def:2000,energy:3,draw:5,relic:'dd-return',
  text:'Different Dimension. D.D. cards are strong but banish themselves, then come back to your hand 2 turns later; other cards grow with everything you have banished.',
  deck:['37043180','37043180','37043180','37043180','37043180','48092532','48092532','48092532','48092532','11961740'],
  mechanics:[{name:'Dimension return',text:'D.D. cards banish themselves when played and return to your hand 2 turns later, so a small deck keeps cycling strong cards.',cards:['37043180','48092532','11961740','70074904','24508238','82112775','50939127']},
   {name:'Banished pile',text:'Banisher of the Light, Bazoo, D.D. Dynamite and Dimensional Alchemist grow with every card banished this duel; Borderline hits enemies on every banish.',cards:['61528025','40133511','8628798','36733451','60912752','81674782']}]};

 // ---- Cosmic Fortress Gol'gar: A-Counters ----
 const AL='68319538',ac=(n,target=T)=>give('aCounter',n,target),acn=n=>({per:'theirs',power:'aCounter',n}),hasA=k=>({is:'has',power:'aCounter',who:'target',min:k});
 C.powers.aCounter={name:'A-Counter',debuff:true,text:'Alien cards deal more to enemies with A-Counters; at 5 counters, Brainwashing Beam and the Overlord take over its attack.'};
 C.powers.alienRule={name:'Planet Pollutant',text:'At the start of your turn, every enemy with 5+ A-Counters loses 5 of them and cannot attack this turn.'};
 const brainwash=[when(hasA(5),[{op:'apply',power:'aCounter',n:-5,target:T},give('bound',1,T)])];
 card('97127906',AL,'Alien Shocktrooper','spell',1,'starter',[dmg(.3)],[dmg(.4)]);
 card('15475415',AL,'Alien Dog','spell',1,'starter',[blk(.3),ac(1,'randomFoe')],[blk(.4),ac(1,'randomFoe')]);
 card('62437709',AL,'Alien Grey','spell',1,'starter',[dmg(.15),ac(2)],[dmg(.2),ac(3)]);
 card('98719226',AL,'Alien Warrior','spell',1,'common',[dmg(.25,{flat:acn(100)})],[dmg(.3,{flat:acn(130)})]);
 card('62315111',AL,'Alien Hunter','spell',1,'common',[dmg(.15,{times:2}),ac(1)],[dmg(.2,{times:2}),ac(1)]);
 card('76573247',AL,'Alien Infiltrator','spell',0,'common',[ac(1),draw(1)],[ac(2),draw(1)]);
 card('64160836',AL,'Alien Kid','spell',1,'common',[ac(1,'foes'),blk(.2)],[ac(2,'foes'),blk(.25)]);
 card('91070115',AL,'Alien Telepath','spell',1,'common',[blk(.25,{flat:acn(80)})],[blk(.3,{flat:acn(100)})]);
 card('34541863',AL,'"A" Cell Breeding Device','power',1,'uncommon',[give('aBreed',1)],[give('aBreed',1),ac(2,'foes')]);
 C.powers.aBreed={name:'"A" Cell Breeding Device',text:'At the start of your turn, add 1 A-Counter to every enemy per stack.',triggers:[{on:'turnStart',ops:[{op:'apply',power:'aCounter',n:'stacks',target:'foes'}]}]};
 card('73262676',AL,'"A" Cell Scatter Burst','spell',1,'uncommon',[ac(2,'foes')],[ac(3,'foes')],{keywords:{exhaust:false}});
 card('59258334',AL,'Brainwashing Beam','spell',1,'uncommon',[...brainwash,dmg(.2)],[...brainwash,dmg(.3),draw(1)]);
 card('24104865',AL,'Alien Mother','spell',2,'uncommon',[dmg(.35,{flat:acn(120)}),...brainwash],[dmg(.45,{flat:acn(140)}),...brainwash]);
 card('91231901',AL,'"A" Cell Recombination Device','spell',0,'uncommon',[{op:'multiplyPower',power:'aCounter',x:2,target:T}],[{op:'multiplyPower',power:'aCounter',x:2,target:T},draw(1)],{keywords:{exhaust:true}});
 card('63253763',AL,'Alien Overlord','spell',2,'rare',[dmg(.3,{target:'foes',flat:acn(80)}),...brainwash],[dmg(.4,{target:'foes',flat:acn(100)}),...brainwash],{unlock:1});
 card('39163598',AL,'Planet Pollutant Virus','power',2,'rare',[give('alienRule',1)],[give('alienRule',1),ac(2,'foes')],{unlock:2});
 card('68319538',AL,"Cosmic Fortress Gol'gar",'spell',3,'rare',[dmg(.55,{flat:acn(200)}),{op:'removePower',power:'aCounter',target:T}],[dmg(.7,{flat:acn(230)}),{op:'removePower',power:'aCounter',target:T}],{unlock:3});
 C.powers.alienRule.triggers=[{on:'turnStart',ops:[{op:'eachFoe',ops:brainwash}]}];
 relic('al-incubator',{name:'"A" Cell Incubator',rarity:'starter',art:64163367,triggers:[{on:'combatStart',ops:[ac(2,'foes')]},{on:'victory',ops:[{op:'heal',n:400,target:S}]}],text:'At the start of each duel, add 2 A-Counters to every enemy. After each duel you win, gain 400 LP.'});
 relic('al-ammonite',{unlock:2,name:'Alien Ammonite',rarity:'uncommon',pool:[AL],art:652362,triggers:[{on:'attacked',ops:[ac(1,'attacker')]}],text:'Whenever you are attacked, add 1 A-Counter to the attacker.'});
 relic('al-psychic',{unlock:4,name:'Alien Psychic',rarity:'rare',pool:[AL],art:58012107,triggers:[{on:'turnStart',ops:[ac(1,'randomFoe'),{op:'block',flat:150}]}],text:'At the start of your turn, add 1 A-Counter to a random enemy and gain 150 block.'});
 C.heroes[AL]={name:"Cosmic Fortress Gol'gar",order:44,unlockRuns:16,lp:8000,atk:2400,def:2200,energy:3,draw:5,relic:'al-incubator',
  text:'Aliens. Spread A-Counters: Alien cards deal more to infected enemies, and at 5 counters you can brainwash one so it cannot attack.',
  deck:['97127906','97127906','97127906','97127906','97127906','15475415','15475415','15475415','15475415','62437709'],
  mechanics:[{name:'A-Counters',power:'aCounter',text:'A-Counters stay on enemies. Alien Warrior, Mother, Overlord, Telepath and Gol\'gar grow with the counters on the target; Gol\'gar spends them all.',cards:['62437709','98719226','24104865','63253763','91070115','68319538']},
   {name:'Brainwashing',text:'At 5+ A-Counters, Brainwashing Beam, Alien Mother and Alien Overlord spend 5 to stop that enemy from attacking next turn.',cards:['59258334','24104865','63253763','39163598','34541863','91231901']}]};

 // ---- Super Vehicroid Jumbo Drill: Roids ----
 const VR='36256625',roid=(x={})=>({tags:['Roid'],...x,keywords:{roid:true,...(x.keywords||{})}}),played=n=>({per:'plays',n});
 card('45945685',VR,'Cycroid','spell',1,'starter',[dmg(.25,{flat:played(100)})],[dmg(.35,{flat:played(100)})],roid());
 card('61538782',VR,'Truckroid','spell',1,'starter',[blk(.3,{flat:played(100)})],[blk(.4,{flat:played(100)})],roid());
 card('97705809',VR,'Supercharge','spell',0,'starter',[draw(2)],[draw(3)],{keywords:{exhaust:true}});
 card('18325492',VR,'Gyroid','spell',1,'common',[blk(.25),give('buffer',1)],[blk(.35),give('buffer',1)],roid({keywords:{exhaust:true}}));
 card('44729197',VR,'Steamroid','spell',2,'common',[dmg(.45,{flat:played(150)})],[dmg(.55,{flat:played(150)})],roid());
 card('71218746',VR,'Drillroid','spell',2,'common',[dmg(.4,{pierce:true,flat:played(120)})],[dmg(.5,{pierce:true,flat:played(150)})],roid());
 card('99861526',VR,'Submarineroid','spell',1,'common',[{op:'loseLp',n:{base:300,n:150,per:'plays'},target:T}],[{op:'loseLp',n:{base:400,n:180,per:'plays'},target:T}],roid());
 card('43697559',VR,'Jetroid','spell',1,'common',[dmg(.2,{times:2}),draw(1)],[dmg(.25,{times:2}),draw(1)],roid());
 card('24311595',VR,'Rescueroid','spell',1,'common',[{op:'fetch',from:'discard',n:1,choose:true,filter:{tag:'Roid'}}],[{op:'fetch',from:'discard',n:1,choose:true,filter:{tag:'Roid'}},draw(1)],{keywords:{exhaust:true}});
 card('36378213',VR,'Ambulanceroid','spell',2,'uncommon',[{op:'heal',n:{base:300,n:150,per:'plays'},target:S},blk(.3)],[{op:'heal',n:{base:400,n:200,per:'plays'},target:S},blk(.35)],roid());
 card('984114',VR,'Expressroid','spell',1,'uncommon',[draw(2),dmg(.15)],[draw(2),dmg(.25)],roid());
 card('25034083',VR,'Decoyroid','spell',1,'uncommon',[blk(.35,{flat:played(150)}),give('weak',1,'foes')],[blk(.45,{flat:played(150)}),give('weak',1,'foes')],roid());
 card('23299957',VR,'Vehicroid Connection Zone','power',1,'uncommon',[give('roidZone',1)],[give('roidZone',1),draw(1)]);
 C.powers.roidZone={name:'Vehicroid Connection Zone',text:'Whenever you play a Roid, gain 100 block per stack.',triggers:[{on:'cardPlayed',filter:{tag:'Roid'},ops:[{op:'block',flat:{n:100,per:'stacks'}}]}]};
 card('98049038',VR,'Stealthroid','spell',2,'rare',[dmg(.35,{target:'foes',flat:played(120)})],[dmg(.45,{target:'foes',flat:played(150)})],roid({unlock:1}));
 card('98927491',VR,'Ambulance Rescueroid','spell',2,'rare',[{op:'fetch',from:'discard',n:2,choose:true,filter:{tag:'Roid'},costZero:true}],[{op:'fetch',from:'discard',n:3,choose:true,filter:{tag:'Roid'},costZero:true}],{unlock:2,keywords:{exhaust:true}});
 card('36256625',VR,'Super Vehicroid Jumbo Drill','spell',3,'rare',[dmg(.6,{pierce:true,flat:played(250)})],[dmg(.75,{pierce:true,flat:played(300)})],roid({unlock:1}));
 card('3897065',VR,'Super Vehicroid - Stealth Union','spell',3,'rare',[dmg(.3,{times:3,flat:played(100)})],[dmg(.35,{times:3,flat:played(120)})],roid({unlock:3}));
 relic('vr-patroid',{name:'Patroid Siren',rarity:'starter',art:71930383,triggers:[{on:'cardPlayed',filter:{tag:'Roid'},every:3,reset:'turn',ops:[draw(1)]},{on:'victory',ops:[{op:'heal',n:400,target:S}]}],text:'Every third Roid you play in a turn draws 1 card. After each duel you win, gain 400 LP.'});
 relic('vr-armoroid',{unlock:2,name:'Armoroid',rarity:'uncommon',pool:[VR],art:73333463,triggers:[{on:'cardPlayed',filter:{tag:'Roid'},ops:[{op:'block',flat:80}]}],text:'Whenever you play a Roid, gain 80 block.'});
 relic('vr-weiler',{unlock:4,name:'Wroughtweiler',rarity:'rare',pool:[VR],art:6480253,triggers:[{on:'combatStart',ops:[energy(1)]}],text:'At the start of each duel, gain 1 energy.'});
 C.heroes[VR]={name:'Super Vehicroid Jumbo Drill',order:45,unlockRuns:22,lp:8000,atk:2500,def:2000,energy:3,draw:5,relic:'vr-patroid',
  text:'Vehicroids. Roids transform as the duel goes on: each one costs 1 less every time you play it and hits harder with every play.',
  deck:['45945685','45945685','45945685','45945685','45945685','61538782','61538782','61538782','61538782','97705809'],
  mechanics:[{name:'Transform',text:'Every Roid costs 1 less each time you play it this duel (down to 0), so the same cards get cheaper the longer a duel lasts.',cards:['45945685','61538782','44729197','71218746','984114','36256625']},
   {name:'Mileage',text:'Most Roids grow with how often that copy was played this duel; Rescueroid and Ambulance Rescueroid bring played Roids back for another run.',cards:['99861526','36378213','25034083','98049038','3897065','24311595','98927491']}]};
 for(const h of [SG,DD,AL,VR])fix(C.heroes[h]);
}
// Part 11b: balance after the first sims (D.D. 100%, Roids 98%, Shadow Ghoul 11%, Aliens 29% boss wins).
{
 const C=DEFAULT_CONTENT,each=(id,fn)=>{const d=C.cards[id];if(!d)return;for(const ops of [d.ops,d.up?.ops])for(const o of ops||[])fn(o)};
 const pct=(id,f)=>each(id,o=>{if(o.pct&&(o.op==='damage'||o.op==='block'))o.pct=Math.round(o.pct*f*100)/100});
 const flat=(id,f)=>each(id,o=>{for(const v of [o.flat,o.n])if(v&&typeof v==='object'&&v.per)v.n=Math.round(v.n*f/10)*10});
 // D.D.: returning cards are a little weaker, and the starting relic gives less block per banish.
 for(const id of ['37043180','48092532','70074904','3773196','82112775','50939127'])pct(id,.7);
 each('11961740',o=>{if(o.op==='draw')o.n-=1});
 const r=C.relics['dd-return'];r.triggers[0].ops[0].flat=60;r.text=r.text.replace('120 block','60 block');
 C.heroes['7572887'].lp=7500;
 // Roids: one cost step only (engine), smaller growth per play.
 for(const id of ['45945685','61538782','44729197','71218746','99861526','36378213','25034083','98049038','36256625','3897065'])flat(id,.6);
 C.heroes['36256625'].lp=7500;
 C.heroes['36256625'].mechanics[0].text='Every Roid costs 1 less after you have played it once this duel, so the deck speeds up as a duel goes on.';
 // Shadow Ghoul and Aliens: stronger payoffs.
 for(const id of ['57281778','23205979','53839837','30778711','5186893','71200730'])flat(id,1.8);
 C.heroes['30778711'].atk=2600;C.heroes['68319538'].atk=2600;
 for(const id of ['98719226','24104865','63253763','91070115','68319538'])flat(id,1.3);
}
// Part 11c: D.D. cards return after 3 turns (engine); Roids never drop below 1 energy (engine), so the 1-cost ones only grow.
{
 const C=DEFAULT_CONTENT,h=C.heroes['7572887'];h.text=h.text.replace('2 turns later','3 turns later');h.mechanics[0].text=h.mechanics[0].text.replace('2 turns later','3 turns later');
 C.heroes['36256625'].mechanics[0].text='Roids that cost 2 or more cost 1 less after you have played them once this duel; the cheap ones grow with every play instead.';
 C.heroes['36256625'].text='Vehicroids. Roids transform as the duel goes on: the big ones get cheaper after their first play and every Roid hits harder with each play.';
}
// Part 11d: D.D. Assailant locked enemies out of attacking every turn (it returns), so it weakens instead; Roid growth
// back up after the cost cap.
{
 const C=DEFAULT_CONTENT,each=(id,fn)=>{const d=C.cards[id];if(!d)return;for(const ops of [d.ops,d.up?.ops])for(const o of ops||[])fn(o)};
 each('70074904',o=>{if(o.op==='apply'&&o.power==='bound'){o.power='weak';o.n=2}});
 for(const id of ['45945685','61538782','44729197','71218746','99861526','36378213','25034083','98049038','36256625','3897065'])each(id,o=>{for(const v of [o.flat,o.n])if(v&&typeof v==='object'&&v.per==='plays')v.n=Math.round(v.n*2/10)*10});
 C.heroes['36256625'].lp=8000;
}
// Part 11e: the D.D. outliers (sims with 10 copies: Scout Plane 99%, Dimension Wall and D.D. Trap Hole 100%) and Roids up.
{
 const C=DEFAULT_CONTENT,each=(id,fn)=>{const d=C.cards[id];if(!d)return;for(const ops of [d.ops,d.up?.ops])for(const o of ops||[])fn(o)};
 C.cards['3773196'].cost=1;
 C.cards['67095270'].cost=2;
 C.cards['5606466'].trap={on:'attacked'};
 const vr=C.heroes['36256625'];vr.atk=2800;vr.def=2300;
 for(const id of ['45945685','61538782','44729197','71218746','43697559','984114','25034083'])each(id,o=>{if(o.pct&&(o.op==='damage'||o.op==='block'))o.pct=Math.round((o.pct+.05)*100)/100});
}

// Part 12 (batch 5 of the new heroes): King of the Skull Servants (copies of Skull Servant cards in the Graveyard),
// Ultimate Conductor Tyranno (Dinosaurs hunt wounded enemies and feed on kills), Dice Armadillo (dice rolls and loaded
// dice) and The Weather Painter Rainbow (Canvas weathers that replace each other; Painters match the weather).
{
 const C=DEFAULT_CONTENT,T='target',S='self';
 const dmg=(pct,x={})=>({op:'damage',pct,target:T,...x}),blk=(pct,x={})=>({op:'block',pct,...x});
 const give=(power,n,target=S)=>({op:'apply',power,n,target}),draw=n=>({op:'draw',n}),energy=n=>({op:'energy',n});
 const when=(cond,ops,els)=>({op:'if',cond,ops,...(els?{else:els}:{})});
 const ren={},card=(id,hero,name,type,cost,rarity,ops,up,x={})=>{let k=id;if(C.cards[k]){k=id+'-'+hero;ren[id]=k;x={art:Number(id),...x}}C.cards[k]={name,type,cost,rarity,pool:[hero],ops,up:{ops:up},...x}};
 const relic=(id,x)=>{C.relics[id]=x};
 const fix=h=>{h.deck=h.deck.map(k=>ren[k]||k);for(const m of h.mechanics||[])m.cards=m.cards.map(k=>ren[k]||k)};

 // ---- King of the Skull Servants: copies in the Graveyard ----
 const KS='36021814',sk=n=>({per:'graveTag',tag:'Skull',n}),skull=(x={})=>({tags:['Skull'],...x}),disc=n=>({op:'discard',n,choose:true});
 card('32274490',KS,'Skull Servant','spell',0,'starter',[dmg(.2)],[dmg(.3)],skull());
 card('40991587',KS,'The Lady in Wight','spell',1,'starter',[blk(.3,{flat:sk(60)})],[blk(.4,{flat:sk(70)})],skull());
 card('66835946',KS,'Pyramid of Wonders','spell',1,'starter',[disc(1),draw(2)],[disc(1),draw(3)]);
 card('57473560',KS,'Wightprince','spell',1,'common',[{op:'mill',n:3},dmg(.15)],[{op:'mill',n:4},dmg(.25)],skull({onDiscard:[{op:'mill',n:2}]}));
 card('90243945',KS,'Wightprincess','spell',1,'common',[give('weak',1,'foes'),blk(.2)],[give('weak',2,'foes'),blk(.25)],skull({onDiscard:[give('weak',1,'foes')]}));
 card('22339232',KS,'Wightmare','spell',1,'common',[dmg(.2,{flat:sk(80)})],[dmg(.25,{flat:sk(100)})],skull({onDiscard:[draw(1)]}));
 card('62782218',KS,'Skull Conductor','spell',1,'common',[{op:'mill',n:2},draw(1)],[{op:'mill',n:3},draw(1)],skull());
 card('5758500',KS,'Soul Release','spell',0,'common',[{op:'block',flat:sk(80)}],[{op:'block',flat:sk(100)},draw(1)]);
 card('77538567',KS,'Dark Bribe','trap',1,'common',[blk(.3),draw(1)],[blk(.4),draw(1)],{trap:{on:'attacked',negate:true}});
 card('6733059',KS,'Skull Lair','spell',1,'uncommon',[dmg(.1,{target:'foes',flat:sk(70)})],[dmg(.15,{target:'foes',flat:sk(90)})]);
 card('36021814',KS,'King of the Skull Servants','spell',2,'rare',[dmg(.3,{flat:sk(160)})],[dmg(.35,{flat:sk(200)})],skull({unlock:1}));
 card('57473560-ks2',KS,'Wight Parade','spell',1,'uncommon',[{op:'fetch',from:'draw',n:2,filter:{tag:'Skull'}},{op:'mill',n:2}],[{op:'fetch',from:'draw',n:3,filter:{tag:'Skull'}},{op:'mill',n:2}],{art:57473560,keywords:{exhaust:true}});
 card('32274490-ks2',KS,'Servant Horde','spell',2,'rare',[{op:'addCard',card:'32274490',n:3,to:'discard'},dmg(.25,{flat:sk(60)})],[{op:'addCard',card:'32274490',n:4,to:'discard'},dmg(.3,{flat:sk(70)})],{unlock:2,art:32274490});
 card('22339232-ks2',KS,'Grave of the Wights','power',2,'rare',[give('wightGrave',1)],[give('wightGrave',1),{op:'mill',n:3}],{unlock:3,art:6733059});
 C.powers.wightGrave={name:'Grave of the Wights',text:'At the end of your turn, deal 40 damage to all enemies per Skull card in your Graveyard, per stack.',triggers:[{on:'turnEnd',ops:[{op:'damage',flat:{n:40,per:'graveTag',tag:'Skull'},target:'foes',noAttack:true}]}]};
 relic('ks-crown',{name:'Skull Crown',rarity:'starter',art:36021814,triggers:[{on:'combatStart',ops:[{op:'mill',n:3}]},{on:'victory',ops:[{op:'heal',n:400,target:S}]}],text:'At the start of each duel, send the top 3 cards of your deck to the Graveyard. After each duel you win, gain 400 LP.'});
 relic('ks-pyramid',{unlock:2,name:'Pyramid Shard',rarity:'uncommon',pool:[KS],art:66835946,triggers:[{on:'milled',ops:[{op:'block',flat:{n:50,per:'graveTag',tag:'Skull'}}]}],text:'Whenever you send cards from your deck to the Graveyard, gain 50 block per Skull card in your Graveyard.'});
 relic('ks-bribe',{unlock:4,name:'Bone Bribe',rarity:'rare',pool:[KS],art:77538567,triggers:[{on:'turnStart',ops:[{op:'addCard',card:'32274490',n:1,to:'discard'}]}],text:'At the start of your turn, put a Skull Servant into your Graveyard.'});
 C.heroes[KS]={name:'King of the Skull Servants',order:46,unlockRuns:13,lp:8000,atk:2300,def:2100,energy:3,draw:5,relic:'ks-crown',
  text:'Skull Servants. Fill your Graveyard with Skull cards: every copy there makes Wightmare, Skull Lair and the King himself stronger.',
  deck:['32274490','32274490','32274490','32274490','32274490','40991587','40991587','40991587','40991587','66835946'],
  mechanics:[{name:'Skull copies',text:'Skull cards count the Skull cards in your Graveyard: the King deals 160 more for each one, Wightmare 80, Skull Lair hits all enemies.',cards:['36021814','22339232','6733059','40991587','5758500','22339232-ks2']},
   {name:'Burial',text:'Wightprince, Skull Conductor, Servant Horde and the Skull Crown send cards to the Graveyard; several Wights also act when discarded.',cards:['57473560','62782218','32274490-ks2','57473560-ks2','90243945','66835946']}]};

 // ---- Ultimate Conductor Tyranno: Dinosaurs ----
 const UT='18940556',dino=(x={})=>({tags:['Dinosaur'],...x}),wounded={is:'lpBelow',who:'target',pct:.5},fed={is:'killed'};
 C.powers.jurassic={name:'Jurassic World',text:'At the start of your turn, gain 150 Spell Power per stack (attacks deal more for the rest of the duel).',triggers:[{on:'turnStart',ops:[give('dmgUp',{n:150,per:'stacks'})]}]};
 card('36042004',UT,'Babycerasaurus','spell',1,'starter',[dmg(.3),when(fed,[energy(1)])],[dmg(.4),when(fed,[energy(1),draw(1)])],dino());
 card('82946847',UT,'Petiteranodon','spell',1,'starter',[blk(.35)],[blk(.45)],dino());
 card('84808313',UT,'Big Evolution Pill','spell',0,'starter',[{op:'atk',n:400,temp:true},draw(1)],[{op:'atk',n:600,temp:true},draw(1)],{keywords:{exhaust:true}});
 card('38572779',UT,'Miscellaneousaurus','spell',1,'common',[dmg(.3),when(wounded,[dmg(.2)])],[dmg(.35),when(wounded,[dmg(.3)])],dino());
 card('44335251',UT,'Souleating Oviraptor','spell',1,'common',[dmg(.25),when(fed,[draw(2)])],[dmg(.35),when(fed,[draw(2),energy(1)])],dino());
 card('45894482',UT,'Gilasaurus','spell',0,'common',[dmg(.25)],[dmg(.35)],dino());
 card('37265642',UT,'Sabersaurus','spell',1,'common',[dmg(.4)],[dmg(.5)],dino());
 card('11012887',UT,'Jurrac Guaiba','spell',2,'common',[dmg(.45),when(fed,[energy(2)])],[dmg(.55),when(fed,[energy(2),draw(1)])],dino());
 card('94119974',UT,'Two-Headed King Rex','spell',2,'uncommon',[dmg(.3,{times:2}),when(wounded,[dmg(.3)])],[dmg(.35,{times:2}),when(wounded,[dmg(.35)])],dino());
 card('42009836',UT,'Fossil Dyna Pachycephalo','spell',2,'uncommon',[blk(.55),give('weak',1,'foes')],[blk(.7),give('weak',2,'foes')],dino());
 card('10080320',UT,'Jurassic World','power',2,'uncommon',[give('jurassic',1)],[give('jurassic',1),give('dmgUp',150)]);
 card('23869735',UT,'Fossil Excavation','spell',0,'uncommon',[{op:'fetch',from:'discard',n:1,choose:true,filter:{tag:'Dinosaur'}}],[{op:'fetch',from:'discard',n:1,choose:true,filter:{tag:'Dinosaur'},costZero:true}],{keywords:{exhaust:true}});
 card('58272005',UT,'Survival of the Fittest','spell',1,'uncommon',[{op:'atk',n:300},blk(.2)],[{op:'atk',n:400},blk(.3)],{keywords:{exhaust:true}});
 card('38670435',UT,'Black Tyranno','spell',2,'rare',[dmg(.5,{pierce:true}),when(wounded,[dmg(.3,{pierce:true})])],[dmg(.6,{pierce:true}),when(wounded,[dmg(.35,{pierce:true})])],dino({unlock:1}));
 card('83235263',UT,'Tyranno Infinity','spell',3,'rare',[dmg(.7),when(fed,[energy(3),draw(2)])],[dmg(.85),when(fed,[energy(3),draw(2)])],dino({unlock:2}));
 card('85520851',UT,'Super Conductor Tyranno','spell',3,'rare',[dmg(.45,{target:'foes'}),when(fed,[energy(2)])],[dmg(.55,{target:'foes'}),when(fed,[energy(2)])],dino({unlock:3}));
 card('18940556',UT,'Ultimate Conductor Tyranno','spell',3,'rare',[dmg(.8),when(wounded,[dmg(.6)])],[dmg(.95),when(wounded,[dmg(.7)])],dino({unlock:1}));
 relic('ut-castle',{name:'Giganticastle Den',rarity:'starter',art:63422098,triggers:[{on:'kill',ops:[energy(1),draw(1)]},{on:'victory',ops:[{op:'heal',n:400,target:S}]}],text:'Whenever you destroy an enemy, gain 1 energy and draw 1 card. After each duel you win, gain 400 LP.'});
 relic('ut-force',{unlock:2,name:'Evo-Force',rarity:'uncommon',pool:[UT],art:5338223,triggers:[{on:'combatStart',ops:[{op:'atk',n:300,temp:true},energy(1)]}],text:'At the start of each duel, gain 1 energy and +300 ATK for the first turn.'});
 relic('ut-sentinel',{unlock:4,name:'Overlay Sentinel',rarity:'rare',pool:[UT],art:39229392,triggers:[{on:'turnStart',ops:[{op:'block',flat:250}]}],text:'At the start of your turn, gain 250 block.'});
 C.heroes[UT]={name:'Ultimate Conductor Tyranno',order:47,unlockRuns:17,lp:8500,atk:2800,def:1800,energy:3,draw:5,relic:'ut-castle',
  text:'Dinosaurs. Hunt: many Dinosaurs hit harder when the enemy is at half LP or less, and finishing an enemy refunds energy and cards.',
  deck:['36042004','36042004','36042004','36042004','36042004','82946847','82946847','82946847','82946847','84808313'],
  mechanics:[{name:'Hunt',text:'Miscellaneousaurus, Two-Headed King Rex, Black Tyranno and the Ultimate Conductor deal extra damage to enemies at 50% LP or less.',cards:['38572779','94119974','38670435','18940556']},
   {name:'Feeding',text:'Babycerasaurus, Souleating Oviraptor, Jurrac Guaiba, Tyranno Infinity and Super Conductor Tyranno refund energy and cards when they destroy an enemy, so a kill fuels the next one.',cards:['36042004','44335251','11012887','83235263','85520851','10080320']}]};

 // ---- Dice Armadillo: dice ----
 const DA='69893315',roll={op:'roll'},pip=n=>({per:'die',n}),six={is:'die',min:6},hi={is:'die',min:4},dice=(x={})=>({tags:['Dice'],...x});
 C.powers.loadedDie={name:'Loaded Die',mods:{diceMin:3},text:'Your dice never roll below 3.'};
 C.powers.diceReroll={name:'Lucky Roll',mods:{diceReroll:true},text:'Every die roll is rolled twice; the higher result counts.'};
 card('3549275',DA,'Dice Jar','spell',1,'starter',[roll,dmg(.1,{flat:pip(150)})],[roll,dmg(.15,{flat:pip(180)})],dice());
 card('66288028',DA,'Fortress Warrior','spell',1,'starter',[roll,blk(.15,{flat:pip(130)})],[roll,blk(.2,{flat:pip(160)})],dice());
 card('74137509',DA,'Graceful Dice','spell',0,'starter',[roll,{op:'atk',n:{base:0,n:60,per:'die'},temp:true}],[roll,{op:'atk',n:{base:0,n:90,per:'die'},temp:true}],dice({keywords:{exhaust:true}}));
 card('126218',DA,'Skull Dice','spell',1,'common',[roll,give('weak',1,T),when(hi,[give('vuln',1,T)])],[roll,give('weak',1,T),when(hi,[give('vuln',2,T)])],dice());
 card('3493058',DA,'Dicephoon','spell',1,'common',[roll,dmg(.1,{target:'foes',flat:pip(100)})],[roll,dmg(.15,{target:'foes',flat:pip(120)})],dice());
 card('88482761',DA,'Dice Roll Battle','spell',1,'common',[roll,dmg(.2),when(six,[dmg(.6)])],[roll,dmg(.3),when(six,[dmg(.7)])],dice());
 card('83241722',DA,'Dice Re-Roll','power',1,'uncommon',[give('diceReroll',1)],[give('diceReroll',1),draw(1)]);
 card('15744417',DA,'Orgoth the Relentless','spell',2,'uncommon',[roll,dmg(.2,{times:{base:0,n:1,per:'die'}})],[roll,dmg(.25,{times:{base:0,n:1,per:'die'}})],dice());
 card('25551951',DA,'Blowback Dragon','spell',2,'uncommon',[roll,when(hi,[dmg(.9)],[dmg(.3)])],[roll,when(hi,[dmg(1.05)],[dmg(.4)])],dice());
 card('29795530',DA,'Mischief of the Yokai','spell',0,'common',[roll,when(hi,[draw(2)],[draw(1)])],[roll,when(hi,[draw(3)],[draw(2)])],dice());
 card('97940434',DA,'Chaos Hunter','spell',1,'common',[roll,when(six,[energy(2),draw(1)],[dmg(.3)])],[roll,when(six,[energy(2),draw(2)],[dmg(.4)])],dice());
 card('55591586',DA,'Thunder Dragonduo','spell',2,'rare',[roll,dmg(.3,{times:2,flat:pip(100)})],[roll,dmg(.35,{times:2,flat:pip(120)})],dice({unlock:1}));
 card('69893315',DA,'Dice Armadillo','spell',1,'rare',[give('loadedDie',1),blk(.3)],[give('loadedDie',1),blk(.45)],{unlock:2,keywords:{exhaust:true}});
 card('3549275-da2',DA,'Jackpot','spell',2,'rare',[roll,when(six,[dmg(1.2)],[dmg(.2,{flat:pip(150)})])],[roll,when(six,[dmg(1.4)],[dmg(.25,{flat:pip(180)})])],dice({unlock:3,art:74137509}));
 relic('da-cup',{name:'Dice Cup',rarity:'starter',art:3549275,triggers:[{on:'rolled',cond:six,ops:[{op:'block',flat:300}]},{on:'victory',ops:[{op:'heal',n:400,target:S}]}],text:'Whenever you roll a 6, gain 300 block. After each duel you win, gain 400 LP.'});
 relic('da-loaded',{unlock:2,name:'Loaded Die',rarity:'uncommon',pool:[DA],art:88482761,triggers:[{on:'combatStart',ops:[give('loadedDie',1)]}],text:'Every duel starts with your dice loaded: they never roll below 3.'});
 relic('da-sevens',{unlock:4,name:'Lucky Sevens',rarity:'rare',pool:[DA],art:83241722,triggers:[{on:'rolled',cond:six,ops:[energy(1)]}],text:'Whenever you roll a 6, gain 1 energy.'});
 C.heroes[DA]={name:'Dice Armadillo',order:48,unlockRuns:19,lp:8000,atk:2400,def:2200,energy:3,draw:5,relic:'da-cup',
  text:'Dice. Most cards roll a die and scale with the result; rolling a 6 sets off big bonuses. Load your dice to tilt the odds.',
  deck:['3549275','3549275','3549275','3549275','3549275','66288028','66288028','66288028','66288028','74137509'],
  mechanics:[{name:'Roll',text:'Dice cards roll a die (1-6) and grow with the result: more damage, more block, more hits for Orgoth. A 6 sets off Dice Roll Battle, Chaos Hunter and Jackpot.',cards:['3549275','66288028','15744417','88482761','97940434','3549275-da2']},
   {name:'Loaded dice',text:'Dice Armadillo and the Loaded Die stop rolls below 3; Dice Re-Roll rolls twice and keeps the higher.',cards:['69893315','83241722']}]};

 // ---- The Weather Painter Rainbow: Canvas weathers ----
 const WP='54178659',sky={group:'weather',exclusive:true},seen=n=>({per:'seen',group:'weather',label:'weather',n}),is=p=>({is:'has',power:p});
 C.powers.wSunny={...sky,name:'Sunny Canvas',text:'Weather. Your attacks deal 200 more damage.',mods:{dealtFlatPerStack:200}};
 C.powers.wRainy={...sky,name:'Rainy Canvas',text:'Weather. Draw 1 more card each turn.',mods:{drawPerStack:1}};
 C.powers.wSnowy={...sky,name:'Snowy Canvas',text:'Weather. At the end of your turn, gain 400 block.',triggers:[{on:'turnEnd',ops:[{op:'block',flat:400}]}]};
 C.powers.wThundery={...sky,name:'Thundery Canvas',text:'Weather. At the end of your turn, deal 350 damage to a random enemy.',triggers:[{on:'turnEnd',ops:[{op:'damage',flat:350,target:'randomFoe',noAttack:true}]}]};
 C.powers.wCloudy={...sky,name:'Cloudy Canvas',text:'Weather. You take 20% less attack damage.',mods:{taken:.8}};
 C.powers.wAuroral={...sky,name:'Auroral Canvas',text:'Weather. At the start of your turn, heal 200 LP.',triggers:[{on:'turnStart',ops:[{op:'heal',n:200,target:S}]}]};
 const canvas=(id,name,p,extra,up)=>card(id,WP,name,'spell',1,'common',[give(p,1),...extra],[give(p,1),...up],{tags:['Canvas']});
 canvas('89355716','The Weather Sunny Canvas','wSunny',[dmg(.2)],[dmg(.35)]);
 canvas('27561302','The Weather Rainy Canvas','wRainy',[draw(1)],[draw(2)]);
 canvas('80577258','The Weather Snowy Canvas','wSnowy',[blk(.2)],[blk(.35)]);
 canvas('16849715','The Weather Thundery Canvas','wThundery',[dmg(.15,{target:'foes'})],[dmg(.25,{target:'foes'})]);
 canvas('53956001','The Weather Cloudy Canvas','wCloudy',[blk(.25)],[blk(.4)]);
 canvas('52834429','The Weather Auroral Canvas','wAuroral',[{op:'heal',n:300,target:S}],[{op:'heal',n:500,target:S}]);
 C.cards['89355716'].rarity='starter';
 card('54895237',WP,'The Weather Painter Sun','spell',1,'starter',[dmg(.3),when(is('wSunny'),[dmg(.2)])],[dmg(.4),when(is('wSunny'),[dmg(.25)])]);
 card('65017789',WP,'The Weather Painter Snow','spell',1,'starter',[blk(.35),when(is('wSnowy'),[blk(.2)])],[blk(.45),when(is('wSnowy'),[blk(.25)])]);
 card('92411493',WP,'The Weather Painter Rain','spell',0,'common',[draw(1),when(is('wRainy'),[energy(1)])],[draw(2),when(is('wRainy'),[energy(1)])]);
 card('91299846',WP,'The Weather Painter Thunder','spell',1,'common',[dmg(.25),when(is('wThundery'),[dmg(.25,{target:'foes'})])],[dmg(.3),when(is('wThundery'),[dmg(.3,{target:'foes'})])]);
 card('28806532',WP,'The Weather Painter Cloud','spell',1,'uncommon',[blk(.3),when(is('wCloudy'),[give('weak',2,'foes')])],[blk(.4),when(is('wCloudy'),[give('weak',2,'foes')])]);
 card('27784944',WP,'The Weather Painter Aurora','spell',1,'uncommon',[{op:'randomCard',n:1,filter:{tag:'Canvas'},costZero:true}],[{op:'randomCard',n:2,filter:{tag:'Canvas'},costZero:true}],{keywords:{exhaust:true}});
 card('74218258',WP,'The Weather Rainbowed Canvas','spell',2,'rare',[dmg(.3,{flat:seen(250)})],[dmg(.35,{flat:seen(300)})],{unlock:1});
 card('54178659',WP,'The Weather Painter Rainbow','spell',2,'rare',[dmg(.2,{target:'foes',flat:seen(150)}),{op:'block',flat:seen(150)}],[dmg(.25,{target:'foes',flat:seen(180)}),{op:'block',flat:seen(180)}],{unlock:2});
 card('54895237-wp2','WP','Change of Seasons','spell',0,'rare',[{op:'randomCard',n:1,filter:{tag:'Canvas'},costZero:true},draw(1)],[{op:'randomCard',n:1,filter:{tag:'Canvas'},costZero:true},draw(2)],{unlock:3,art:74218258});
 C.cards['54895237-wp2'].pool=[WP];
 relic('wp-palette',{name:'Painter\'s Palette',rarity:'starter',art:54178659,triggers:[{on:'combatStart',ops:[{op:'randomCard',n:1,filter:{tag:'Canvas'},costZero:true}]},{on:'victory',ops:[{op:'heal',n:400,target:S}]}],text:'At the start of each duel, add a random Canvas to your hand; it costs 0 this turn. After each duel you win, gain 400 LP.'});
 relic('wp-easel',{unlock:2,name:'Weather Easel',rarity:'uncommon',pool:[WP],art:53956001,triggers:[{on:'cardPlayed',filter:{tag:'Canvas'},ops:[{op:'block',flat:200}]}],text:'Whenever you play a Canvas, gain 200 block.'});
 relic('wp-forecast',{unlock:4,name:'Forecast',rarity:'rare',pool:[WP],art:27561302,triggers:[{on:'cardPlayed',filter:{tag:'Canvas'},ops:[draw(1)]}],text:'Whenever you play a Canvas, draw 1 card.'});
 C.heroes[WP]={name:'The Weather Painter Rainbow',order:49,unlockRuns:21,lp:8000,atk:2400,def:2200,energy:3,draw:5,relic:'wp-palette',
  text:'The Weather. Paint a Canvas to set the weather (a new one replaces the old); each Painter gets a bonus in its own weather, and Rainbow cards grow with every weather you painted.',
  deck:['54895237','54895237','54895237','54895237','54895237','65017789','65017789','65017789','65017789','89355716'],
  mechanics:[{name:'Weather',text:'Each Canvas sets a weather with its own passive: Sunny hits harder, Rainy draws, Snowy guards, Thundery strikes, Cloudy shields, Auroral heals. Only one weather at a time.',cards:['89355716','27561302','80577258','16849715','53956001','52834429']},
   {name:'Painters',text:'Each Painter does more in its own weather; Rainbowed Canvas and the Rainbow Painter grow with every different weather you painted this duel.',cards:['54895237','65017789','92411493','91299846','28806532','74218258','54178659']}]};

 for(const h of [KS,UT,DA,WP])fix(C.heroes[h]);
}
// Part 12b: balance after the first sims (Weather 1%, Dice 17%, Tyranno 71%; Shadow Ghoul still 21%).
{
 const C=DEFAULT_CONTENT,H=C.heroes,each=(id,fn)=>{const d=C.cards[id];if(!d)return;for(const ops of [d.ops,d.up?.ops])for(const o of ops||[])fn(o)};
 const add=(id,a)=>each(id,o=>{if(o.pct&&(o.op==='damage'||o.op==='block'))o.pct=Math.round((o.pct+a)*100)/100});
 Object.assign(H['54178659'],{atk:2700,lp:8500});for(const id of ['54895237','65017789','91299846','28806532'])add(id,.08);
 Object.assign(H['69893315'],{atk:2600,lp:8500});
 for(const id of ['3549275','66288028','3493058','55591586','3549275-da2'])each(id,o=>{if(o.flat?.per==='die')o.flat.n=Math.round(o.flat.n*1.35/10)*10});
 Object.assign(H['18940556'],{atk:2500,lp:7500});
 Object.assign(H['30778711'],{lp:8500,def:2300});add('63665875',.05);add('77044671',.05);
}

// Part 13 (user, 2026-12-09: "Bigger card pools, remove Dark Magician Girl as character"). Her cards were a debuff path
// (Weakened and Exposed, attacks that grow per debuff); they join Dark Magician as his Magician Girls path, her starters
// as commons, her relics in his pool. A run already started with her keeps its deck and finishes normally.
{
 const C=DEFAULT_CONTENT,DMG='38033121',DM='46986414';
 delete C.heroes[DMG];
 for(const c of Object.values(C.cards))if(Array.isArray(c.pool)&&c.pool.includes(DMG)){c.pool=c.pool.map(p=>p===DMG?DM:p);if(c.rarity==='starter')c.rarity='common'}
 for(const r of Object.values(C.relics))if(Array.isArray(r.pool)&&r.pool.includes(DMG))r.pool=r.pool.map(p=>p===DMG?DM:p);
 const robe=C.relics['dg-robe'];if(robe){robe.rarity='uncommon';robe.pool=[DM];robe.triggers=robe.triggers.filter(t=>t.on!=='victory');robe.text='At the start of your turn, apply 1 Weakened to a random enemy.'}
 C.heroes[DM].mechanics=[...(C.heroes[DM].mechanics||[]),{name:'Magician Girls',text:'Weaken and expose the enemy: the Magician Girls deal more for every debuff on the target, and Ebon Illusion debuffs every enemy each turn.',cards:['82627406','34318086','35191415','43892408','90960358','96471335']}];
}

// Part 14 (user, 2026-12-09: "go with those 10 + Roids, Ancient Gear, Tyranno, Cyber Dragon, Red Dragon Archfiend. Hide
// the rest from the game for now"). These 15 get 70-card pools (a shared engine and three paths each); every other hero
// stays in the content and the editor but is hidden from the hero list. The 15 unlock in era order: four from the start
// (Duel Monsters and GX), then one more per finished climb.
{
 const C=DEFAULT_CONTENT;
 const SHOWN=[['46986414',0],['89943723',0],['70095154',0],['27346636',0],['44508094',1],['63176202',2],['83104731',3],
  ['70902743',4],['57774843',5],['18940556',6],['9012916',7],['36256625',8],['93717133',9],['16178681',10],['16195942',11]];
 const keep=new Map(SHOWN.map(([id,runs],i)=>[id,{order:i+1,runs}]));
 for(const [id,h] of Object.entries(C.heroes)){const k=keep.get(id);if(!k){h.hidden=true;continue}h.order=k.order;if(k.runs)h.unlockRuns=k.runs;else delete h.unlockRuns}
}

// Part 15 (user, 2026-12-09: "Start batch 1"): 70-card pools for Dark Magician, Cyber Dragon and Gladiator Beast
// Heraklinos. Each hero keeps a shared engine and gets three build paths, built from real archetype cards.
{
 const C=DEFAULT_CONTENT,T='target',S='self';
 const dmg=(pct,x={})=>({op:'damage',pct,target:T,...x}),blk=(pct,x={})=>({op:'block',pct,...x});
 const give=(power,n,target=S)=>({op:'apply',power,n,target}),draw=n=>({op:'draw',n}),energy=n=>({op:'energy',n});
 const when=(cond,ops,els)=>({op:'if',cond,ops,...(els?{else:els}:{})});
 const fetch=(from,n,filter,x={})=>({op:'fetch',from,n,...(filter?{filter}:{}),...x}),add=(card,x={})=>({op:'addCard',card,...x});
 const ex={keywords:{exhaust:true}},keep={keywords:{retain:true}};
 const ren={},card=(id,hero,name,type,cost,rarity,ops,up,x={})=>{let k=id;if(C.cards[k]){k=id+'-'+hero;ren[id]=k;x={art:Number(id),...x}}C.cards[k]={name,type,cost,rarity,pool:[hero],ops,up:{ops:up},...x};return k};
 const relic=(id,x)=>{C.relics[id]=x};
 const per=(p,n,x={})=>({per:p,n,...x});

 // ======== Dark Magician: Dark Magic / Magician Girls / Illusion ========
 const DM='46986414',dmS=per('own',60,{power:'darkMagic'}),ill=n=>per('theirs',n,{power:'illusion'}),deb=n=>per('debuffs',n);
 C.powers.warlock={name:'Dark Eradicator Warlock',text:'Whenever you play a Spell, deal its stacks as damage to a random enemy.',triggers:[{on:'spellPlayed',ops:[{op:'damage',flat:'stacks',target:'randomFoe',noAttack:true}]}]};
 C.powers.ebonHigh={name:'Ebon High Magician',text:'At the start of your turn, add a random Spell to your hand per stack; it costs 0 this turn.',triggers:[{on:'turnStart',ops:[{op:'randomCard',n:'stacks',filter:{type:'spell'},costZero:true}]}]};
 C.powers.eternalSoul={name:'Eternal Soul',text:'At the start of your turn, gain its stacks as block and 1 Dark Magic.',triggers:[{on:'turnStart',ops:[{op:'block',flat:'stacks'},give('darkMagic',1)]}]};
 // Dark Magic path: build stacks, then cash them in.
 const doc=card('40737112',DM,'Dark Magician of Chaos','spell',2,'rare',[dmg(.45,{flat:dmS}),when({is:'killed'},[fetch('discard',1,{type:'spell'},{choose:true})])],[dmg(.55,{flat:dmS}),when({is:'killed'},[fetch('discard',2,{type:'spell'},{choose:true})])],{unlock:1});
 card('69542930',DM,'Dedication through Light and Darkness','spell',1,'uncommon',[add(doc,{costZero:true})],[add(doc,{costZero:true,up:true})],{...ex,unlock:2});
 card('47963370',DM,'Magician of Chaos','spell',1,'common',[dmg(.3),give('darkMagic',1)],[dmg(.35),give('darkMagic',2)]);
 card('79613121',DM,'Magician of Black Chaos MAX','spell',3,'rare',[dmg(.7,{flat:per('own',80,{power:'darkMagic'})}),give('weak',1,T)],[dmg(.85,{flat:per('own',90,{power:'darkMagic'})}),give('weak',2,T)],{unlock:3});
 card('92377303',DM,'Dark Sage','spell',2,'uncommon',[fetch('draw',1,{type:'spell'},{choose:true}),give('darkMagic',2)],[fetch('draw',2,{type:'spell'},{choose:true}),give('darkMagic',2)]);
 card('29436665',DM,'Dark Eradicator Warlock','power',2,'rare',[give('warlock',120)],[give('warlock',170)],{unlock:2});
 card('15256925',DM,'Chaos Scepter Blast','spell',2,'uncommon',[{op:'removePower',power:'buffs',target:T},dmg(.5,{flat:dmS})],[{op:'removePower',power:'buffs',target:T},dmg(.6,{flat:dmS})]);
 card('91819979',DM,'Magical Blast','spell',1,'common',[dmg(.15,{target:'foes',flat:per('spellsThisTurn',80)})],[dmg(.2,{target:'foes',flat:per('spellsThisTurn',110)})]);
 card('85551711',DM,'Ebon High Magician','power',3,'rare',[give('ebonHigh',1)],[give('ebonHigh',1),draw(1)],{unlock:4});
 card('36045450',DM,'Magicians Unite','spell',1,'uncommon',[{op:'atk',n:{per:'spellsThisTurn',n:250},temp:true},draw(1)],[{op:'atk',n:{per:'spellsThisTurn',n:350},temp:true},draw(1)]);
 card('80019195',DM,'Legendary Knight Timaeus','spell',2,'uncommon',[dmg(.4),give('timaeus',1)],[dmg(.5),give('timaeus',1)],{unlock:1});
 card('75380687',DM,'Amulet Dragon','spell',2,'uncommon',[dmg(.35,{flat:per('exhaust',90)})],[dmg(.4,{flat:per('exhaust',120)})]);
 card('98502113',DM,'Dark Paladin','spell',2,'uncommon',[dmg(.4,{flat:per('spellsThisTurn',150)})],[dmg(.5,{flat:per('spellsThisTurn',180)})]);
 card('73452089',DM,'Dark Cavalry','spell',2,'common',[dmg(.35,{flat:per('discard',35)})],[dmg(.45,{flat:per('discard',45)})]);
 // Magician Girls path: debuffs, and attacks that count them.
 card('96008713',DM,'Magical Arm Shield','trap',1,'common',[give('weak',2,'attacker'),blk(.3)],[give('weak',3,'attacker'),blk(.4)],{trap:{on:'attacked'}});
 card('72621670',DM,'Double Magical Arm Bind','trap',2,'uncommon',[give('weak',2,'foes'),give('vuln',2,'foes')],[give('weak',3,'foes'),give('vuln',2,'foes'),blk(.3)],{trap:{on:'attacked'}});
 card('71696014',DM,'Magician\'s Robe','spell',1,'common',[give('weak',1,'foes'),blk(.3)],[give('weak',1,'foes'),blk(.45)]);
 card('46128076',DM,'Ebon Magician Curran','spell',1,'common',[dmg(.2,{flat:deb(120)})],[dmg(.25,{flat:deb(160)})]);
 card('30603688',DM,'Apprentice Illusion Magician','spell',1,'uncommon',[{op:'discard',n:1,choose:true},dmg(.3,{flat:deb(150)})],[{op:'discard',n:1,choose:true},dmg(.4,{flat:deb(180)})]);
 // Illusion path: traps, Illusion and the Knights.
 card('18752707',DM,'Magical Star Illusion','spell',1,'common',[give('illusion',2,'foes'),blk(.2)],[give('illusion',3,'foes'),blk(.25)]);
 card('89448140',DM,'Magicians\' Defense','trap',1,'common',[blk(.6),give('illusion',1,'attacker')],[blk(.75),give('illusion',2,'attacker')],{trap:{on:'attacked'}});
 card('86509711',DM,'Magicians\' Combination','trap',2,'uncommon',[blk(.3),give('darkMagic',2),give('illusion',2,'attacker')],[blk(.4),give('darkMagic',3),give('illusion',2,'attacker')],{trap:{on:'attacked',negate:true}});
 card('48680970',DM,'Eternal Soul','power',2,'rare',[give('eternalSoul',300)],[give('eternalSoul',450)],{unlock:3});
 card('13722870',DM,'Dark Flare Knight','spell',1,'common',[blk(.3),dmg(.2,{flat:ill(100)})],[blk(.4),dmg(.25,{flat:ill(120)})]);
 const dmk=card('50725996',DM,'Dark Magician Knight','spell',2,'uncommon',[{op:'removePower',power:'buffs',target:T},dmg(.45,{flat:ill(150)})],[{op:'removePower',power:'buffs',target:T},dmg(.55,{flat:ill(180)})]);
 card('87210505',DM,'Knight\'s Title','spell',0,'uncommon',[add(dmk,{costZero:true})],[add(dmk,{costZero:true,up:true})],{...ex,unlock:1});
 card('40252269',DM,'Magician\'s Restage','spell',0,'common',[fetch('discard',1,null,{choose:true})],[fetch('discard',1,null,{choose:true}),draw(1)],ex);
 card('98494543',DM,'Magical Stone Excavation','spell',0,'common',[{op:'discard',n:2,choose:true},fetch('discard',1,{type:'spell'},{choose:true,costZero:true})],[{op:'discard',n:1,choose:true},fetch('discard',1,{type:'spell'},{choose:true,costZero:true})]);
 card('32723153',DM,'Magical Explosion','spell',2,'rare',[{op:'damage',flat:per('discard',40),target:'foes',noAttack:true}],[{op:'damage',flat:per('discard',55),target:'foes',noAttack:true}],{...ex,unlock:2});
 card('21840375',DM,'Hidden Spellbook','spell',1,'common',[fetch('discard',2,{type:'spell'}),{op:'discard',n:1,choose:true}],[fetch('discard',2,{type:'spell'})],ex);
 relic('dm-unite',{unlock:3,name:'Magicians Unite',rarity:'rare',pool:[DM],art:36045450,triggers:[{on:'spellPlayed',every:3,reset:'turn',ops:[give('darkMagic',1),{op:'block',flat:150}]}],text:'Every third Spell you play in a turn gives 1 Dark Magic and 150 block.'});
 C.heroes[DM].mechanics=[
  {name:'Dark Magic',text:'Spells build Dark Magic; Dark Magician of Chaos, Chaos Scepter Blast, Black Chaos MAX and Diffusion Wave-Motion cash it in. Warlock and Ebon High Magician reward long spell chains.',cards:['87880531','40737112','79613121','29436665','85551711','47222536']},
  {name:'Magician Girls',text:'Weaken and expose: the Magician Girls, Curran and Apprentice Illusion Magician deal more for every debuff on the target.',cards:['35191415','43892408','96471335','46128076','30603688','72621670']},
  {name:'Illusion',text:'Traps and Illusion keep you safe; Thousand Knives, Dark Flare Knight and Dark Magician Knight hit harder for every Illusion stack, Eternal Soul builds block each turn.',cards:['81210420','63391643','50725996','48680970','89448140','18752707']}];

 // ======== Cyber Dragon: Chain / Fortress / Cyberdark ========
 const CD='70095154',chain=n=>per('cardsThisTurn',n),cyber=(x={})=>({...x,tags:['Cyber',...(x.tags||[])]});
 for(const c of Object.values(C.cards))if(c.pool?.includes(CD)&&/^(Cyber|Proto-Cyber|Chimeratech)/.test(c.name))c.tags=[...new Set([...(c.tags||[]),'Cyber'])];
 C.powers.summonBlaster={name:'Cyber Summon Blaster',text:'Whenever you play a Cyber card, deal its stacks as damage to a random enemy.',triggers:[{on:'cardPlayed',filter:{tag:'Cyber'},ops:[{op:'damage',flat:'stacks',target:'randomFoe',noAttack:true}]}]};
 C.powers.cyberNetwork={name:'Cyber Network',text:'At the start of your turn, put a random Cyber card from your Graveyard into your hand per stack.',triggers:[{on:'turnStart',ops:[{op:'fetch',from:'discard',n:'stacks',filter:{tag:'Cyber'}}]}]};
 C.powers.overloadDark={name:'Cyberdark Inferno',text:'Whenever you banish a card, deal its stacks as damage to all enemies.',triggers:[{on:'exhausted',ops:[{op:'damage',flat:'stacks',target:'foes',noAttack:true}]}]};
 // Chain path: cheap Cyber cards, then finishers that count the chain.
 card('70095154',CD,'Cyber Dragon','spell',1,'common',[dmg(.35,{flat:chain(80)})],[dmg(.45,{flat:chain(100)})],cyber());
 card('1142880',CD,'Cyber Dragon Nachster','spell',0,'common',[dmg(.15),draw(1)],[dmg(.2),draw(1)],cyber(ex));
 card('33041277',CD,'Cyber Revsystem','spell',0,'common',[fetch('discard',1,{tag:'Cyber'},{choose:true,costZero:true})],[fetch('discard',1,{tag:'Cyber'},{choose:true,costZero:true}),draw(1)],ex);
 card('23171610',CD,'Limiter Removal','spell',1,'rare',[{op:'atk',n:{per:'cardsThisTurn',n:300},temp:true}],[{op:'atk',n:{per:'cardsThisTurn',n:400},temp:true}],{...ex,unlock:2});
 card('63995093',CD,'Machine Duplication','spell',1,'uncommon',[add('23893227',{n:2,costZero:true})],[add('23893227',{n:2,costZero:true,up:true})],ex);
 card('47594192',CD,'Three of a Kind','spell',1,'uncommon',[when({is:'cardsThisTurn',min:3},[dmg(.5,{target:'foes'})],[dmg(.2,{target:'foes'})])],[when({is:'cardsThisTurn',min:3},[dmg(.65,{target:'foes'})],[dmg(.25,{target:'foes'})])]);
 card('63477921',CD,'Cyber Summon Blaster','power',1,'rare',[give('summonBlaster',150)],[give('summonBlaster',220)],{unlock:1});
 card('55704856',CD,'Cyberload Fusion','spell',1,'rare',[add('1546123',{costZero:true})],[add('1546123',{costZero:true,up:true})],{...ex,unlock:3});
 card('24094653',CD,'Polymerization','spell',1,'common',[{op:'discover',n:3,filter:{tag:'Cyber'},costZero:true}],[{op:'discover',n:3,filter:{tag:'Cyber'},costZero:true,up:true}],ex);
 card('58069384',CD,'Cyber Dragon Nova','spell',2,'uncommon',[dmg(.4,{flat:chain(90)}),{op:'atk',n:150}],[dmg(.5,{flat:chain(110)}),{op:'atk',n:200}],cyber());
 card('46724542',CD,'Cyber Dragon Sieger','spell',1,'common',[dmg(.25,{flat:chain(60)}),{op:'atk',n:400,temp:true}],[dmg(.3,{flat:chain(80)}),{op:'atk',n:600,temp:true}],cyber());
 card('84058253',CD,'Chimeratech Rampage Dragon','spell',2,'uncommon',[dmg(.2,{flat:chain(50),target:'randomFoe',times:3})],[dmg(.25,{flat:chain(60),target:'randomFoe',times:3})],cyber());
 card('87116928',CD,'Chimeratech Megafleet Dragon','spell',3,'rare',[dmg(.35,{target:'foes',flat:chain(140)})],[dmg(.45,{target:'foes',flat:chain(170)})],cyber({unlock:2}));
 card('58199906',CD,'Cybernetic Fusion Support','spell',0,'uncommon',[{op:'loseLp',n:600,target:S},energy(2)],[{op:'loseLp',n:400,target:S},energy(2)],ex);
 card('18597560',CD,'Cybernetic Revolution','spell',1,'uncommon',[add('74157028',{costZero:true})],[add('74157028',{costZero:true,up:true})],ex);
 card('94163677',CD,'Infinite Cards','power',2,'uncommon',[give('drawUp',1)],[give('drawUp',1),draw(1)]);
 card('77565204',CD,'Future Fusion','spell',1,'common',[{op:'scry',n:4},draw(2)],[{op:'scry',n:5},draw(2)]);
 // Fortress path: block from every card, then hit with your block.
 card('67159705',CD,'Armored Cybern','spell',1,'common',[blk(.3,{flat:chain(70)})],[blk(.4,{flat:chain(90)})],cyber());
 card('29719112',CD,'Cyber Pharos','spell',0,'common',[blk(.2),draw(1)],[blk(.3),draw(1)],cyber());
 card('91989718',CD,'Attack Reflector Unit','trap',1,'common',[blk(.4),add('68774379')],[blk(.5),add('68774379',{up:true})],{trap:{on:'attacked'}});
 card('12670770',CD,'Cyber Network','power',2,'rare',[give('cyberNetwork',1)],[give('cyberNetwork',1),give('metallicize',200)],{unlock:3});
 card('92773018',CD,'Cybernetic Hidden Technology','trap',2,'uncommon',[blk(.3),dmg(.3,{target:'attacker'})],[blk(.4),dmg(.4,{target:'attacker'})],{trap:{on:'attacked',negate:true}});
 card('79229522',CD,'Chimeratech Fortress Dragon','spell',2,'rare',[dmg(.1,{flat:per('block',1)})],[dmg(.2,{flat:per('block',1)})],cyber({unlock:1}));
 card('82315403',CD,'Cyber Eternity Dragon','spell',2,'uncommon',[blk(.5),{op:'multiplyBlock',x:1.5}],[blk(.6),{op:'multiplyBlock',x:1.5}],cyber());
 card('3370104',CD,'Cyber Phoenix','spell',1,'uncommon',[blk(.35),give('artifact',1)],[blk(.45),give('artifact',1)],cyber());
 card('47295267',CD,'Cybernetic Zone','spell',1,'common',[blk(.45)],[blk(.6)],keep);
 card('76986005',CD,'Cyber Kirin','spell',0,'common',[blk(.25)],[blk(.35)],cyber());
 card('91668401',CD,'Cyber Angel Izana','spell',2,'uncommon',[blk(.45),{op:'heal',n:300,target:S}],[blk(.55),{op:'heal',n:450,target:S}],cyber({tags:['Angel']}));
 card('99427357',CD,'Cyber Angel Natasha','spell',1,'common',[{op:'heal',n:250,target:S},blk(.25)],[{op:'heal',n:350,target:S},blk(.3)],cyber({tags:['Angel']}));
 card('78316184',CD,'Cyber Angel Vrash','spell',3,'rare',[dmg(.4,{target:'foes'}),blk(.4)],[dmg(.5,{target:'foes'}),blk(.5)],cyber({tags:['Angel'],unlock:4}));
 card('28053106',CD,'Cyber Egg Angel','spell',0,'common',[fetch('draw',1,{tag:'Angel'})],[fetch('draw',1,{tag:'Angel'}),blk(.15)],cyber());
 card('64442155',CD,'Merciful Machine Angel','spell',1,'common',[draw(2),{op:'discard',n:1,choose:true}],[draw(3),{op:'discard',n:1,choose:true}]);
 // Cyberdark path: fill the Graveyard and banish it for big hits.
 card('41230939',CD,'Cyberdark Horn','spell',1,'common',[dmg(.3),{op:'mill',n:2}],[dmg(.4),{op:'mill',n:2}],cyber({tags:['Cyberdark']}));
 card('77625948',CD,'Cyberdark Edge','spell',1,'common',[dmg(.2,{flat:per('discard',25)})],[dmg(.25,{flat:per('discard',35)})],cyber({tags:['Cyberdark']}));
 card('3019642',CD,'Cyberdark Keel','spell',1,'common',[blk(.3),{op:'mill',n:2}],[blk(.4),{op:'mill',n:3}],cyber({tags:['Cyberdark']}));
 card('45078193',CD,'Cyberdark Cannon','spell',0,'common',[{op:'mill',n:3},draw(1)],[{op:'mill',n:4},draw(1)],cyber({tags:['Cyberdark']}));
 card('82562802',CD,'Cyberdark Claw','spell',1,'common',[fetch('discard',1,null,{choose:true}),dmg(.2)],[fetch('discard',1,null,{choose:true}),dmg(.3)],cyber({tags:['Cyberdark']}));
 const cdd=card('40418351',CD,'Cyberdark Dragon','spell',2,'uncommon',[dmg(.4,{flat:per('discard',35)})],[dmg(.5,{flat:per('discard',45)})],cyber({tags:['Cyberdark']}));
 card('80033124',CD,'Cyberdark Impact!','spell',1,'uncommon',[{op:'exhaust',n:2,choose:true},add(cdd,{costZero:true})],[{op:'exhaust',n:1,choose:true},add(cdd,{costZero:true,up:true})],ex);
 card('18967507',CD,'Cyberdarkness Dragon','spell',3,'rare',[dmg(.45,{flat:per('exhaust',150)})],[dmg(.55,{flat:per('exhaust',180)})],cyber({tags:['Cyberdark'],unlock:2}));
 card('44352516',CD,'Cyberdark Inferno','power',2,'rare',[give('overloadDark',150)],[give('overloadDark',220)],{unlock:4});
 card('3659803',CD,'Overload Fusion','spell',2,'uncommon',[dmg(.3,{flat:per('discard',40)}),{op:'mill',n:2}],[dmg(.4,{flat:per('discard',50)}),{op:'mill',n:2}],ex);
 card('33093439',CD,'Cyber Eltanin','spell',3,'rare',[dmg(.25,{target:'foes',flat:per('exhaust',110)})],[dmg(.3,{target:'foes',flat:per('exhaust',140)})],cyber({...ex,unlock:3}));
 card('30042158',CD,'Cyber Ouroboros','spell',0,'common',[draw(1)],[draw(1),blk(.15)],cyber({...ex,onExhaust:[draw(1)]}));
 card('82428674',CD,'Cybernetic Overflow','spell',1,'uncommon',[{op:'exhaust',n:2,choose:true},dmg(.3,{target:'foes'})],[{op:'exhaust',n:2,choose:true},dmg(.4,{target:'foes'})]);
 card('96428622',CD,'Cybernetic Cyclopean','spell',1,'common',[dmg(.3),when({is:'handSize',max:2},[dmg(.3)])],[dmg(.35),when({is:'handSize',max:3},[dmg(.35)])],cyber());
 card('18511384',CD,'Fusion Recovery','spell',1,'common',[fetch('discard',2,null,{choose:true})],[fetch('discard',2,null,{choose:true}),draw(1)],ex);
 relic('cd-revsystem',{unlock:3,name:'Cyber Revsystem',rarity:'uncommon',pool:[CD],art:33041277,triggers:[{on:'exhausted',ops:[{op:'block',flat:120}]}],text:'Whenever you banish a card, gain 120 block.'});
 relic('cd-angel',{unlock:2,name:'Machine Angel Absolute Ritual',rarity:'uncommon',pool:[CD],art:11398951,triggers:[{on:'turnEnd',cond:{is:'cardsThisTurn',min:5},ops:[{op:'heal',n:150,target:S}]}],text:'At the end of your turn, if you played 5 or more cards, gain 150 LP.'});
 C.heroes[CD].mechanics=[
  {name:'Chain',text:'Cheap Cyber cards first, then finishers that deal more for every card played this turn: Core, Zwei, End, Megafleet, Limiter Removal. Summon Blaster pings on every Cyber card.',cards:['23893227','5373478','1546123','87116928','23171610','63477921']},
  {name:'Fortress',text:'Infinity, Armored Cybern and the Cyber Angels stack block; Chimeratech Fortress Dragon hits for all of it, Cyber Eternity multiplies it.',cards:['10443957','67159705','79229522','82315403','91668401','68774379']},
  {name:'Cyberdark',text:'Mill with Horn, Keel and Cannon, then banish: Cyberdark Dragon counts your Graveyard, Cyberdarkness and Eltanin count banished cards, Cyberdark Inferno burns on every banish.',cards:['41230939','40418351','18967507','33093439','44352516','3659803']}];

 // ======== Gladiator Beast: Tag-out / Fusion bosses / Arena ========
 const GB='27346636',gl=(x={})=>({...x,tags:['Gladiator',...(x.tags||[])]}),tag=(x={})=>gl({...x,keywords:{tagOut:true,...(x.keywords||{})}}),plays=n=>per('plays',n),held=n=>per('tagged',n,{tag:'Gladiator'}),traps=n=>per('traps',n);
 C.powers.naumachia={name:'Gladiator Naumachia',text:'Whenever an enemy attacks you, it takes its stacks as damage.',triggers:[{on:'attacked',ops:[{op:'damage',flat:'stacks',target:'attacker',noAttack:true}]}]};
 // Tag-out path: cheap beasts that come back and grow.
 card('2067935',GB,'Gladiator Beast Lanista','spell',1,'common',[dmg(.2,{flat:plays(150)})],[dmg(.25,{flat:plays(190)})],tag());
 card('65984457',GB,'Gladiator Beast Torax','spell',0,'common',[dmg(.1,{flat:plays(90)})],[dmg(.15,{flat:plays(120)})],tag());
 card('2619149',GB,'Gladiator Beast Samnite','spell',1,'common',[dmg(.25,{flat:plays(110)}),when({is:'killed'},[draw(1)])],[dmg(.3,{flat:plays(140)}),when({is:'killed'},[draw(2)])],tag());
 card('16003979',GB,'Gladiator Beast Sagittarii','spell',1,'common',[{op:'discard',n:1,choose:true},draw(2)],[draw(2)],gl());
 card('52502677',GB,'Gladiator Beast Attorix','spell',1,'common',[blk(.25,{flat:plays(110)})],[blk(.3,{flat:plays(140)})],tag());
 card('50893987',GB,'Gladiator Beast Tygerius','spell',1,'uncommon',[dmg(.35),fetch('draw',1,{tag:'Gladiator'})],[dmg(.45),fetch('draw',1,{tag:'Gladiator'})],gl());
 card('29590752',GB,'Gladiator Beast Octavius','spell',2,'uncommon',[{op:'removePower',power:'buffs',target:T},dmg(.35,{flat:plays(200)})],[{op:'removePower',power:'buffs',target:T},dmg(.45,{flat:plays(240)})],tag());
 card('42592719',GB,'Gladiator Beast Alexander','spell',2,'uncommon',[dmg(.4,{flat:plays(180)})],[dmg(.5,{flat:plays(220)})],tag({unlock:1}));
 card('79580323',GB,'Gladiator Beast Spartacus','spell',2,'uncommon',[dmg(.2,{flat:plays(90),times:2})],[dmg(.25,{flat:plays(110),times:2})],tag());
 card('88996322',GB,'Gladiator Beast Vespasius','spell',2,'rare',[dmg(.45,{flat:plays(220)}),blk(.2,{flat:plays(100)})],[dmg(.55,{flat:plays(260)}),blk(.25,{flat:plays(120)})],tag({unlock:2}));
 card('92373006',GB,'Test Tiger','spell',0,'common',[fetch('draw',1,{tag:'Gladiator'})],[fetch('draw',1,{tag:'Gladiator'},{costZero:true})],ex);
 card('66863374',GB,'Test Panther','spell',1,'common',[fetch('draw',2,{tag:'Gladiator'},{choose:true})],[fetch('draw',2,{tag:'Gladiator'},{choose:true}),energy(1)],ex);
 card('3030892',GB,'Test Ape','trap',1,'common',[blk(.35),fetch('draw',1,{tag:'Gladiator'})],[blk(.45),fetch('draw',1,{tag:'Gladiator'})],{trap:{on:'attacked'}});
 card('67385964',GB,'Gladiator Beast Noxious','trap',1,'uncommon',[blk(.4),fetch('draw',1,{tag:'Gladiator'},{choose:true})],[blk(.5),fetch('draw',1,{tag:'Gladiator'},{choose:true,costZero:true})],gl({trap:{on:'attacked'}}));
 // Fusion path: bosses that count the Gladiator cards you hold.
 card('90957527',GB,'Gladiator Beast Gaiodiaz','spell',2,'uncommon',[dmg(.4,{flat:held(140)})],[dmg(.5,{flat:held(170)})],gl());
 card('29357956',GB,'Gladiator Beast Nerokius','spell',3,'rare',[dmg(.5,{flat:held(200),pierce:true})],[dmg(.6,{flat:held(240),pierce:true})],gl({unlock:1}));
 card('33652635',GB,'Gladiator Beast Domitianus','spell',3,'rare',[dmg(.3,{flat:held(110),times:2})],[dmg(.35,{flat:held(130),times:2})],gl({unlock:3}));
 card('3779662',GB,'Gladiator Beast Andabata','spell',2,'uncommon',[dmg(.35,{flat:held(110)}),give('weak',1,T)],[dmg(.45,{flat:held(130)}),give('weak',2,T)],gl());
 card('30864377',GB,'Gladiator Beast Tamer Editor','spell',2,'uncommon',[blk(.4,{flat:held(140)})],[blk(.5,{flat:held(170)})],gl());
 card('62000467',GB,'Gladiator Beast Dragases','spell',1,'common',[dmg(.15,{target:'foes',flat:held(70)})],[dmg(.2,{target:'foes',flat:held(90)})],gl());
 card('66290900',GB,'Gladiator Beast United','spell',1,'uncommon',[fetch('draw',2,{tag:'Gladiator'})],[fetch('draw',3,{tag:'Gladiator'})],ex);
 card('24285858',GB,'Gladiator\'s Return','spell',0,'common',[fetch('discard',1,{tag:'Gladiator'},{choose:true}),draw(1)],[fetch('discard',2,{tag:'Gladiator'},{choose:true}),draw(1)],ex);
 card('98891840',GB,'Gladiator Beast\'s Respite','spell',1,'common',[{op:'discard',n:2,choose:true},draw(3)],[{op:'discard',n:1,choose:true},draw(3)]);
 card('20201255',GB,'Gladiator Beast\'s Comeback','spell',0,'uncommon',[fetch('discard',1,{tag:'Gladiator'},{choose:true,costZero:true})],[fetch('discard',1,{tag:'Gladiator'},{choose:true,costZero:true}),draw(1)],ex);
 card('67223587',GB,'Double Tag Team','trap',1,'uncommon',[blk(.3),fetch('draw',2,{tag:'Gladiator'})],[blk(.4),fetch('draw',2,{tag:'Gladiator'})],{trap:{on:'attacked'}});
 // Arena path: traps, Colosseums and punishing attackers.
 card('28877100',GB,'Defensive Tactics','trap',1,'common',[blk(.3)],[blk(.4),draw(1)],{trap:{on:'attacked',negate:true}});
 card('26834022',GB,'Disarm','trap',1,'common',[give('weak',2,'attacker'),blk(.3)],[give('weak',3,'attacker'),blk(.35)],{trap:{on:'attacked',negate:true}});
 card('52228131',GB,'Parry','trap',1,'common',[blk(.25),draw(1)],[blk(.3),draw(2)],{trap:{on:'attacked',negate:true}});
 card('97234686',GB,'Gladiator Lash','trap',1,'common',[dmg(.35,{target:'attacker'}),blk(.2)],[dmg(.45,{target:'attacker'}),blk(.25)],{trap:{on:'attacked'}});
 card('52394047',GB,'Gladiator Naumachia','power',1,'uncommon',[give('naumachia',300)],[give('naumachia',450)]);
 card('16990348',GB,'Gladiator Beast Charge','spell',2,'uncommon',[dmg(.2,{target:'foes',flat:traps(220)})],[dmg(.25,{target:'foes',flat:traps(280)})]);
 card('35059553',GB,'Kaiser Colosseum','power',2,'rare',[give('metallicize',300)],[give('metallicize',420)],{unlock:2});
 card('32391631',GB,'Savage Colosseum','power',1,'uncommon',[give('colosseum',50),give('regen',2)],[give('colosseum',70),give('regen',3)]);
 card('93684009',GB,'Gladiator Rejection','spell',1,'uncommon',[give('artifact',1),blk(.3)],[give('artifact',2),blk(.35)]);
 card('9780364',GB,'Gladiator Taming','spell',1,'common',[give('weak',2,T),give('vuln',1,T)],[give('weak',2,T),give('vuln',2,T)]);
 card('76384284',GB,'Trojan Gladiator Beast','spell',1,'common',[draw(2),give('vuln',1,T)],[draw(2),give('vuln',2,T)]);
 card('55136228',GB,'Indomitable Gladiator Beast','spell',1,'common',[{op:'atk',n:500,temp:true},when({is:'traps',min:2},[energy(1)])],[{op:'atk',n:700,temp:true},when({is:'traps',min:2},[energy(1)])]);
 card('8730435',GB,'Gladiator Beast\'s Battle Archfiend Shield','spell',1,'common',[blk(.4,{flat:traps(120)})],[blk(.5,{flat:traps(150)})]);
 card('25407406',GB,'Gladiator Beast\'s Battle Gladius','spell',1,'uncommon',[{op:'atk',n:200},draw(1)],[{op:'atk',n:300},draw(1)],ex);
 relic('gb-proving',{unlock:3,name:'Gladiator Proving Ground',rarity:'uncommon',pool:[GB],art:35224440,triggers:[{on:'trapTriggered',ops:[{op:'damage',flat:200,target:'randomFoe',noAttack:true}]}],text:'Whenever one of your traps is triggered, deal 200 damage to a random enemy.'});
 C.heroes[GB].mechanics=[
  {name:'Tag-out',text:'Gladiator cards with Tag-out return to your hand and grow every time you play them this duel: Laquari, Lanista, Alexander, Vespasius.',cards:['78868776','2067935','42592719','88996322','gb-heraklinos','7573135']},
  {name:'Fusion',text:'Hold many Gladiator cards: Gaiodiaz, Nerokius, Domitianus and Tamer Editor count every Gladiator card in your hand. Test Panther and United fetch more.',cards:['90957527','29357956','33652635','30864377','66863374','66290900']},
  {name:'Arena',text:'Set traps and fight in the Colosseum: Gladiator Beast Charge and Battle Archfiend Shield count your set traps, Naumachia punishes every attack.',cards:['16990348','8730435','52394047','35059553','52518793','97234686']}];
 for(const h of [DM,CD,GB]){const H=C.heroes[h];H.deck=H.deck.map(k=>ren[k]||k);for(const m of H.mechanics)m.cards=m.cards.map(k=>ren[k]||k)}
}

// Part 15b: balance after the first sims (boss wins: Dark Magician 20%, Cyber Dragon 31%, Gladiator Beast 53%).
{
 const C=DEFAULT_CONTENT,bump=(k,d)=>{const c=C.cards[k];if(!c)return;for(const ops of [c.ops,c.up?.ops])for(const o of ops||[])if(o.op==='damage'&&o.pct)o.pct=Math.round((o.pct+d)*100)/100};
 for(const k of ['47963370','46128076','13722870','73452089','91819979','30603688','50725996','75380687','98502113','40737112','15256925'])bump(k,.1);
 for(const k of ['70095154-70095154','70095154','46724542','41230939','77625948','96428622','58069384','40418351','3659803','82428674'])bump(k,.08);
}

// Part 15c: Dark Magician fell from 44% to 23% boss wins once Dark Magician Girl's cards joined his pool. The Magician
// Girls now also weaken their target, and he gets the 8500 LP she had and 200 more DEF.
{
 const C=DEFAULT_CONTENT,T='target',set=(k,ops,up)=>{const c=C.cards[k];if(c){c.ops=ops;c.up={...(c.up||{}),ops:up}}};
 const dmg=pct=>({op:'damage',pct,target:T}),blk=pct=>({op:'block',pct}),give=(power,n)=>({op:'apply',power,n,target:T});
 set('80304126',[dmg(.3),give('weak',1)],[dmg(.4),give('weak',1)]);
 set('56132807',[blk(.4),give('weak',1)],[blk(.5),give('weak',2)]);
 set('82627406',[give('weak',2),give('vuln',1),blk(.15)],[give('weak',3),give('vuln',2),blk(.2)]);
 set('34318086',[dmg(.3),give('vuln',1),give('weak',1)],[dmg(.38),give('vuln',2),give('weak',1)]);
 C.heroes['46986414'].lp=8500;C.heroes['46986414'].def=2300;
}

// Part 16 (user, 2026-12-09: "Start batch 2"): 70-card pools for Elemental HERO Neos, Ancient Gear Golem and Ultimate
// Conductor Tyranno, each with a shared engine and three build paths from real archetype cards.
{
 const C=DEFAULT_CONTENT,T='target',S='self';
 const dmg=(pct,x={})=>({op:'damage',pct,target:T,...x}),blk=(pct,x={})=>({op:'block',pct,...x});
 const give=(power,n,target=S)=>({op:'apply',power,n,target}),draw=n=>({op:'draw',n}),energy=n=>({op:'energy',n});
 const when=(cond,ops,els)=>({op:'if',cond,ops,...(els?{else:els}:{})});
 const fetch=(from,n,filter,x={})=>({op:'fetch',from,n,...(filter?{filter}:{}),...x}),add=(card,x={})=>({op:'addCard',card,...x});
 const rand=(tag,n=1,x={})=>({op:'randomCard',n,filter:{tag},costZero:true,...x});
 const ex={keywords:{exhaust:true}},keep={keywords:{retain:true}};
 const ren={},card=(id,hero,name,type,cost,rarity,ops,up,x={})=>{let k=id;if(C.cards[k]){k=id+'-'+hero;ren[id]=k;x={art:Number(id),...x}}C.cards[k]={name,type,cost,rarity,pool:[hero],ops,up:{ops:up},...x};return k};
 const relic=(id,x)=>{C.relics[id]=x};
 const per=(p,n,x={})=>({per:p,n,...x}),tags=(t,x={})=>({...x,tags:[...t,...(x.tags||[])]});

 // ======== Elemental HERO Neos: HERO Fusion / Contact Fusion / Evil HERO ========
 const NE='89943723',sp=(t,x={})=>tags([t],{...x,keywords:{exhaust:true,...(x.keywords||{})}});
 const contact=when({is:'holding',tag:'Neos'},[rand('Contact Fusion')]);
 const burnT=n=>per('theirs',n,{power:'burn'});
 C.powers.fusionGate={name:'Fusion Gate',text:'At the start of your turn, add a random HERO Fusion card to your hand per stack (cost 0 this turn).',triggers:[{on:'turnStart',ops:[{op:'randomCard',n:'stacks',filter:{tag:'HERO Fusion'},costZero:true}]}]};
 C.powers.neoSpace={name:'Neo Space',text:'Whenever you play a Contact Fusion card, gain its stacks as Spell Power.',triggers:[{on:'cardPlayed',filter:{tag:'Contact Fusion'},ops:[{op:'apply',power:'dmgUp',n:'stacks',target:'self'}]}]};
 C.powers.supremeCastle={name:'Supreme King\'s Castle',text:'Whenever you play a Dark Fusion card, apply its stacks as Burning to all enemies.',triggers:[{on:'cardPlayed',filter:{tag:'Dark Fusion'},ops:[{op:'apply',power:'burn',n:'stacks',target:'foes'}]}]};
 // HERO Fusion cards (created by Fusion spells; they banish themselves).
 const hf=(id,name,cost,ops,up,x={})=>card(id,NE,name,'spell',cost,'special',ops,up,sp('HERO Fusion',x));
 hf('41436536','Elemental HERO Phoenix Enforcer',1,[blk(.4),dmg(.3)],[blk(.5),dmg(.35)]);
 hf('29343734','Elemental HERO Electrum',2,[dmg(.4,{flat:per('exhaust',90)})],[dmg(.5,{flat:per('exhaust',110)})]);
 hf('83121692','Elemental HERO Tempest',1,[dmg(.35),give('artifact',1)],[dmg(.45),give('artifact',1)]);
 hf('3642509','Elemental HERO Great Tornado',1,[dmg(.3,{target:'foes'}),give('weak',1,'foes')],[dmg(.35,{target:'foes'}),give('weak',2,'foes')]);
 hf('40854197','Elemental HERO Absolute Zero',1,[blk(.5),give('weak',1,'foes')],[blk(.6),give('weak',2,'foes')]);
 hf('1945387','Elemental HERO Nova Master',1,[dmg(.45),when({is:'killed'},[draw(1)])],[dmg(.55),when({is:'killed'},[draw(2)])]);
 hf('22061412','Elemental HERO The Shining',1,[dmg(.3,{flat:per('exhaust',60)})],[dmg(.35,{flat:per('exhaust',80)})]);
 hf('95486586','Elemental HERO Core',2,[dmg(.35,{times:2})],[dmg(.42,{times:2})]);
 hf('60493189','Elemental HERO Plasma Vice',1,[dmg(.45,{pierce:true})],[dmg(.55,{pierce:true})]);
 hf('52031567','Elemental HERO Mudballman',0,[blk(.55)],[blk(.7)]);
 // Contact Fusions (created by Neo-Spacians while you hold a Neos card).
 const cf=(id,name,cost,ops,up,x={})=>card(id,NE,name,'spell',cost,'special',ops,up,sp('Contact Fusion',x));
 cf('81566151','Elemental HERO Flare Neos',1,[dmg(.4,{flat:per('traps',150)})],[dmg(.5,{flat:per('traps',180)})]);
 cf('55171412','Elemental HERO Aqua Neos',1,[dmg(.3),draw(2)],[dmg(.4),draw(2)]);
 cf('28677304','Elemental HERO Dark Neos',1,[{op:'removePower',power:'buffs',target:T},dmg(.45)],[{op:'removePower',power:'buffs',target:T},dmg(.55)]);
 cf('85507811','Elemental HERO Glow Neos',1,[dmg(.35),energy(1)],[dmg(.45),energy(1)]);
 cf('48996569','Elemental HERO Grand Neos',1,[dmg(.3,{target:'foes'})],[dmg(.38,{target:'foes'})]);
 cf('11502550','Elemental HERO Air Neos',1,[dmg(.3,{flat:per('lpLostPct',15)})],[dmg(.35,{flat:per('lpLostPct',20)})]);
 cf('5128859','Elemental HERO Marine Neos',1,[blk(.4),dmg(.3)],[blk(.5),dmg(.35)]);
 cf('64655485','Elemental HERO Brave Neos',1,[dmg(.4),{op:'atk',n:100}],[dmg(.5),{op:'atk',n:150}]);
 cf('49352945','Elemental HERO Storm Neos',2,[{op:'removePower',power:'buffs',target:'foes'},dmg(.4,{target:'foes'})],[{op:'removePower',power:'buffs',target:'foes'},dmg(.5,{target:'foes'})]);
 cf('78512663','Elemental HERO Magma Neos',2,[dmg(.5,{flat:per('hand',100)})],[dmg(.6,{flat:per('hand',120)})]);
 cf('17032740','Elemental HERO Chaos Neos',2,[dmg(.3,{target:'foes'}),give('weak',2,'foes'),give('vuln',1,'foes')],[dmg(.38,{target:'foes'}),give('weak',2,'foes'),give('vuln',2,'foes')]);
 // Dark Fusions (Evil HEROes, created by Dark Fusion spells).
 const df=(id,name,cost,ops,up,x={})=>card(id,NE,name,'spell',cost,'special',ops,up,sp('Dark Fusion',x));
 df('22160245','Evil HERO Inferno Wing',1,[dmg(.35),give('burn',500,T)],[dmg(.45),give('burn',600,T)]);
 df('21947653','Evil HERO Lightning Golem',1,[dmg(.3,{target:'foes'}),give('burn',200,'foes')],[dmg(.35,{target:'foes'}),give('burn',300,'foes')]);
 df('50282757','Evil HERO Infernal Sniper',1,[give('burn',500,'foes'),blk(.3)],[give('burn',650,'foes'),blk(.35)]);
 df('13293158','Evil HERO Wild Cyclone',1,[{op:'removePower',power:'buffs',target:T},dmg(.3,{flat:burnT(.5)})],[{op:'removePower',power:'buffs',target:T},dmg(.4,{flat:burnT(.6)})]);
 df('86676862','Evil HERO Malicious Fiend',2,[dmg(.55,{flat:burnT(.6)})],[dmg(.65,{flat:burnT(.8)})]);
 df('58332301','Evil HERO Dark Gaia',1,[blk(.4,{flat:burnT(.5)})],[blk(.5,{flat:burnT(.6)})]);
 df('86165817','Evil HERO Malicious Bane',2,[dmg(.35,{target:'foes',flat:burnT(.4)})],[dmg(.42,{target:'foes',flat:burnT(.5)})]);
 // Engine: Elemental HEROes.
 const neos=card('89943723',NE,'Elemental HERO Neos','spell',2,'common',[dmg(.5)],[dmg(.62)],tags(['Neos'],keep));
 if(C.cards['69884162'])C.cards['69884162'].tags=[...new Set([...(C.cards['69884162'].tags||[]),'Neos'])];
 card('14124483',NE,'Elemental HERO Honest Neos','spell',0,'uncommon',[{op:'atk',n:800,temp:true},draw(1)],[{op:'atk',n:1100,temp:true},draw(1)],tags(['Neos'],{...ex,keywords:{exhaust:true}}));
 card('89312388',NE,'Elemental HERO Prisma','spell',1,'common',[{op:'scry',n:3},draw(1),blk(.2)],[{op:'scry',n:4},draw(1),blk(.3)]);
 card('45195443',NE,'Elemental HERO Solid Soldier','spell',1,'common',[dmg(.3),blk(.2)],[dmg(.38),blk(.25)]);
 card('75434695',NE,'Elemental HERO Woodsman','spell',1,'common',[blk(.35),fetch('draw',1,{tag:'Fusion'})],[blk(.45),fetch('draw',1,{tag:'Fusion'})]);
 card('37195861',NE,'Elemental HERO Ocean','spell',1,'common',[blk(.25),fetch('discard',1,null,{choose:true})],[blk(.35),fetch('discard',1,null,{choose:true})]);
 card('98266377',NE,'Elemental HERO Heat','spell',1,'common',[dmg(.25,{flat:per('cardsThisTurn',90)})],[dmg(.3,{flat:per('cardsThisTurn',120)})]);
 card('59793705',NE,'Elemental HERO Bladedge','spell',2,'uncommon',[dmg(.6,{pierce:true})],[dmg(.75,{pierce:true})]);
 card('86188410',NE,'Elemental HERO Wildheart','spell',1,'common',[dmg(.3),give('artifact',1)],[dmg(.4),give('artifact',1)]);
 card('44676200',NE,'Hero Barrier','trap',1,'common',[blk(.3)],[blk(.4),draw(1)],{trap:{on:'attacked',negate:true}});
 card('76442616',NE,'HERO\'s Bond','spell',1,'common',[draw(2),blk(.15)],[draw(3)]);
 card('8949584',NE,'A Hero Lives','spell',0,'uncommon',[{op:'loseLp',n:700,target:S},energy(2),draw(1)],[{op:'loseLp',n:500,target:S},energy(2),draw(1)],ex);
 // HERO Fusion path: Fusion spells and payoffs for banished Fusions.
 card('33550694',NE,'Fusion Gate','power',2,'rare',[give('fusionGate',1)],[give('fusionGate',1),draw(1)],{unlock:3});
 card('75141056',NE,'Hero Mask','spell',0,'common',[rand('HERO Fusion')],[rand('HERO Fusion',1,{up:true})],tags(['Fusion'],ex));
 card('191749',NE,'Hero Flash!!','spell',2,'uncommon',[dmg(.3,{flat:per('exhaust',100)})],[dmg(.35,{flat:per('exhaust',130)})]);
 card('58270977',NE,'Magistery Alchemist','spell',1,'uncommon',[fetch('exhaust',2,{tag:'HERO Fusion'},{choose:true})],[fetch('exhaust',2,{tag:'HERO Fusion'},{choose:true,costZero:true})],ex);
 card('55428811',NE,'Fifth Hope','spell',1,'common',[draw(2),blk(.2)],[draw(2),blk(.3)],ex);
 card('11881272',NE,'Favorite Hero','power',1,'uncommon',[give('dmgUp',120),give('artifact',1)],[give('dmgUp',180),give('artifact',1)],{unlock:1});
 // Contact Fusion path: Neo-Spacians fuse with a Neos you hold.
 const ns=(x={})=>tags(['Neo-Spacian'],x);
 card('17955766',NE,'Neo-Spacian Aqua Dolphin','spell',1,'common',[blk(.25),draw(1),contact],[blk(.3),draw(1),contact],ns());
 card('43237273',NE,'Neo-Spacian Dark Panther','spell',1,'common',[dmg(.25),give('vuln',1,T),contact],[dmg(.32),give('vuln',1,T),contact],ns());
 card('89621922',NE,'Neo-Spacian Flare Scarab','spell',1,'common',[dmg(.2,{flat:per('traps',120)}),contact],[dmg(.28,{flat:per('traps',150)}),contact],ns());
 card('17732278',NE,'Neo-Spacian Glow Moss','spell',0,'common',[blk(.2),contact],[blk(.3),contact],ns());
 for(const k of ['80344569','54959865'])if(C.cards[k]){const c=C.cards[k];c.tags=[...new Set([...(c.tags||[]),'Neo-Spacian'])];c.ops=[...c.ops,contact];c.up={...c.up,ops:[...(c.up?.ops||c.ops.slice(0,-1)),contact]}}
 card('85840608',NE,'Neo Space Connector','spell',1,'common',[fetch('draw',1,{tag:'Neo-Spacian'}),fetch('draw',1,{tag:'Neos'})],[fetch('draw',2,{tag:'Neo-Spacian'}),fetch('draw',1,{tag:'Neos'})],ex);
 card('19594506',NE,'Neo Space Pathfinder','spell',0,'common',[fetch('draw',1,{tag:'Neos'}),blk(.15)],[fetch('draw',1,{tag:'Neos'}),blk(.25)]);
 card('73146473',NE,'Cross Porter','spell',0,'common',[fetch('draw',1,{tag:'Neo-Spacian'})],[fetch('draw',1,{tag:'Neo-Spacian'},{costZero:true})],ex);
 card('41933425',NE,'Contact Gate','spell',1,'uncommon',[fetch('discard',2,{tag:'Neo-Spacian'},{choose:true})],[fetch('discard',2,{tag:'Neo-Spacian'},{choose:true,costZero:true})],ex);
 card('14088859',NE,'Neos Fusion','spell',1,'uncommon',[rand('Contact Fusion')],[rand('Contact Fusion',1,{up:true})],tags(['Fusion'],ex));
 card('35255456',NE,'Miracle Contact','spell',2,'rare',[rand('Contact Fusion',2)],[rand('Contact Fusion',2,{up:true})],tags(['Fusion'],{...ex,unlock:2}));
 card('42015635',NE,'Neo Space','power',1,'uncommon',[give('neoSpace',100)],[give('neoSpace',150)]);
 card('1539051',NE,'Space Gift','spell',1,'common',[draw(1),when({is:'holding',tag:'Neo-Spacian',min:1},[draw(1),energy(1)])],[draw(2),when({is:'holding',tag:'Neo-Spacian',min:1},[energy(1)])]);
 card('52098461',NE,'Wrath of Neos','spell',2,'rare',[when({is:'holding',tag:'Neos'},[dmg(.6,{target:'foes'})],[dmg(.3,{target:'foes'})])],[when({is:'holding',tag:'Neos'},[dmg(.75,{target:'foes'})],[dmg(.38,{target:'foes'})])],{...ex,unlock:1});
 card('5126490',NE,'Neos Wiseman','spell',3,'rare',[dmg(.6),{op:'heal',n:500,target:S}],[dmg(.75),{op:'heal',n:700,target:S}],tags(['Neos'],{unlock:3}));
 card('47274077',NE,'Neos Force','spell',1,'uncommon',[{op:'atk',n:250},when({is:'holding',tag:'Neos'},[draw(1)])],[{op:'atk',n:350},when({is:'holding',tag:'Neos'},[draw(1)])],ex);
 // Evil HERO path: Dark Fusion and Burning.
 card('94820406',NE,'Dark Fusion','spell',1,'common',[rand('Dark Fusion')],[rand('Dark Fusion',1,{up:true})],tags(['Fusion'],ex));
 card('12071500',NE,'Dark Calling','spell',2,'uncommon',[rand('Dark Fusion',2)],[rand('Dark Fusion',2,{up:true})],tags(['Fusion'],ex));
 card('72043279',NE,'Supreme King\'s Castle','power',2,'rare',[give('supremeCastle',300)],[give('supremeCastle',450)],{unlock:2});
 card('13650422',NE,'Evil HERO Adusted Gold','spell',1,'common',[dmg(.25),fetch('draw',1,{tag:'Fusion'})],[dmg(.32),fetch('draw',1,{tag:'Fusion'})]);
 card('95943058',NE,'Evil HERO Infernal Gainer','spell',1,'common',[dmg(.2,{times:2}),give('burn',200,T)],[dmg(.25,{times:2}),give('burn',250,T)]);
 card('50304345',NE,'Evil HERO Infernal Prodigy','spell',0,'common',[give('burn',300,T),draw(1)],[give('burn',400,T),draw(1)]);
 card('45659520',NE,'Evil HERO Sinister Necrom','spell',1,'uncommon',[fetch('discard',1,null,{choose:true}),give('burn',300,T)],[fetch('discard',1,null,{choose:true,costZero:true}),give('burn',300,T)]);
 card('58554959',NE,'Evil HERO Malicious Edge','spell',2,'uncommon',[dmg(.45,{flat:burnT(.5)})],[dmg(.55,{flat:burnT(.6)})]);
 card('18438874',NE,'Evil Mind','spell',1,'common',[give('burn',400,'foes')],[give('burn',550,'foes')]);
 relic('ne-castle',{unlock:3,name:'Instant Neo Space',rarity:'uncommon',pool:[NE],art:11913700,triggers:[{on:'combatStart',ops:[{op:'randomCard',n:1,filter:{tag:'Contact Fusion'}}]}],text:'At the start of each duel, add a random Contact Fusion card to your hand.'});
 C.heroes[NE].mechanics=[
  {name:'HERO Fusion',text:'Polymerization, Hero Mask and Fusion Gate create HERO Fusion cards that banish themselves; Electrum, Shining Flare Wingman and Hero Flash!! deal more for every banished card.',cards:['24094653','33550694','75141056','191749','29343734','48130397']},
  {name:'Contact Fusion',text:'Keep Elemental HERO Neos in your hand (it stays there at the end of your turn): every Neo-Spacian you play then adds a Contact Fusion. Neo Space makes each one hit harder.',cards:[neos,'17955766','43237273','14088859','42015635','52098461']},
  {name:'Evil HERO',text:'Dark Fusion creates Evil HEROes that set enemies on fire; Malicious Edge, Wild Cyclone and Malicious Fiend hit harder the more Burning the target has.',cards:['94820406','12071500','72043279','58554959','86676862','18438874']}];

 // ======== Ancient Gear Golem: Overheat / Gadgets / Machina ========
 const AG='83104731',oh=n=>per('overheat',n),gear=(x={})=>tags(['Ancient Gear'],{...x,keywords:{overheat:true,...(x.keywords||{})}});
 const gad=(x={})=>tags(['Gadget'],x),mac=(x={})=>tags(['Machina'],x),nextGad=fetch('draw',1,{tag:'Gadget'});
 C.powers.geartown={name:'Geartown',text:'Whenever you play an Ancient Gear card, gain its stacks as block.',triggers:[{on:'cardPlayed',filter:{tag:'Ancient Gear'},ops:[{op:'block',flat:'stacks'}]}]};
 C.powers.machinaArmor={name:'Machina Armored Unit',text:'Whenever you discard a card, deal its stacks as damage to a random enemy.',triggers:[{on:'discarded',ops:[{op:'damage',flat:'stacks',target:'randomFoe',noAttack:true}]}]};
 // Overheat path: big Ancient Gears.
 card('37663536',AG,'Ancient Gear Megaton Golem','spell',3,'rare',[dmg(.6,{flat:oh(300),pierce:true})],[dmg(.75,{flat:oh(350),pierce:true})],gear({unlock:2}));
 card('81269231',AG,'Ancient Gear Hydra','spell',2,'uncommon',[dmg(.25,{flat:oh(100),times:2})],[dmg(.3,{flat:oh(120),times:2})],gear());
 card('87182127',AG,'Ancient Gear Howitzer','spell',2,'uncommon',[dmg(.2,{target:'foes',flat:oh(150)}),give('artifact',1)],[dmg(.25,{target:'foes',flat:oh(180)}),give('artifact',1)],gear());
 card('86321248',AG,'Ancient Gear Gadjiltron Chimera','spell',2,'uncommon',[dmg(.45,{pierce:true})],[dmg(.55,{pierce:true})],gear());
 card('64061284',AG,'Ancient Gear Fusion','spell',1,'rare',[add('12652643',{costZero:true})],[add('12652643',{costZero:true,up:true})],{...ex,unlock:3});
 card('37457534',AG,'Ancient Gear Tank','spell',1,'common',[{op:'atk',n:200},dmg(.25)],[{op:'atk',n:300},dmg(.3)],ex);
 card('40830387',AG,'Ancient Gear Fist','spell',1,'common',[dmg(.3,{flat:oh(150)})],[dmg(.38,{flat:oh(180)})],gear());
 card('31557782',AG,'Ancient Gear','spell',0,'common',[dmg(.15),blk(.15)],[dmg(.2),blk(.2)],gear());
 card('1278431',AG,'Ancient Gear Frame','spell',1,'common',[{op:'discard',n:1,choose:true},fetch('draw',1,{tag:'Ancient Gear'},{choose:true})],[fetch('draw',1,{tag:'Ancient Gear'},{choose:true})],gear());
 card('10547580',AG,'Ancient Gear Ballista','spell',1,'uncommon',[dmg(.3),{op:'removePower',power:'overheat',target:S},draw(1)],[dmg(.4),{op:'removePower',power:'overheat',target:S},draw(1)],gear());
 card('37694547',AG,'Geartown','power',1,'uncommon',[give('geartown',150)],[give('geartown',220)]);
 card('47482043',AG,'Ancient Gear Reborn','trap',1,'common',[blk(.35),fetch('discard',1,{tag:'Ancient Gear'})],[blk(.45),fetch('discard',1,{tag:'Ancient Gear'})],{trap:{on:'attacked'}});
 card('44052074',AG,'Ancient Gear Catapult','spell',1,'uncommon',[dmg(.2,{flat:oh(250)})],[dmg(.25,{flat:oh(300)})]);
 card('56889',AG,'Cross-Dimensional Duel','spell',1,'uncommon',[blk(.3,{flat:oh(200)}),{op:'retainHand'}],[blk(.4,{flat:oh(250)}),{op:'retainHand'}]);
 // Gadget path: every Gadget brings the next one.
 card('41172955',AG,'Green Gadget','spell',1,'common',[dmg(.3),nextGad],[dmg(.4),nextGad],gad());
 card('86445415',AG,'Red Gadget','spell',1,'common',[blk(.35),nextGad],[blk(.45),nextGad],gad());
 card('13839120',AG,'Yellow Gadget','spell',1,'common',[dmg(.2),blk(.2),nextGad],[dmg(.25),blk(.25),nextGad],gad());
 card('55010259',AG,'Gold Gadget','spell',1,'uncommon',[dmg(.3),fetch('draw',1,{tag:'Gadget'},{costZero:true})],[dmg(.4),fetch('draw',1,{tag:'Gadget'},{costZero:true})],gad());
 card('29021114',AG,'Silver Gadget','spell',1,'uncommon',[blk(.3),fetch('draw',1,{tag:'Gadget'},{costZero:true})],[blk(.4),fetch('draw',1,{tag:'Gadget'},{costZero:true})],gad());
 card('86281779',AG,'Gadget Soldier','spell',2,'common',[dmg(.5),blk(.25)],[dmg(.6),blk(.3)],gad());
 card('54497620',AG,'Gadget Driver','spell',0,'common',[fetch('discard',2,{tag:'Gadget'})],[fetch('discard',2,{tag:'Gadget'}),draw(1)],ex);
 card('40216089',AG,'Platinum Gadget','spell',1,'uncommon',[dmg(.2,{flat:per('cardsThisTurn',90)}),nextGad],[dmg(.25,{flat:per('cardsThisTurn',110)}),nextGad],gad());
 card('18486927',AG,'Ancient Gear Gadget','spell',1,'common',[blk(.35),nextGad],[blk(.45),nextGad],gad(gear()));
 card('13316346',AG,'Boot-Up Soldier - Dread Dynamo','spell',1,'uncommon',[blk(.2,{flat:per('tagged',180,{tag:'Gadget'})})],[blk(.25,{flat:per('tagged',220,{tag:'Gadget'})})]);
 card('28912357',AG,'Gear Gigant X','spell',2,'uncommon',[dmg(.3,{flat:per('tagged',150,{tag:'Gadget'})}),nextGad],[dmg(.4,{flat:per('tagged',180,{tag:'Gadget'})}),nextGad]);
 card('19891310',AG,'Geargiagear Gigant XG','spell',3,'rare',[dmg(.3,{flat:per('cardsThisTurn',150),target:'foes'})],[dmg(.38,{flat:per('cardsThisTurn',180),target:'foes'})],{unlock:2});
 card('30190809',AG,'Gear Golem the Moving Fortress','spell',1,'common',[blk(.45),when({is:'holding',tag:'Gadget'},[draw(1)])],[blk(.55),when({is:'holding',tag:'Gadget'},[draw(1)])]);
 card('13955608',AG,'Stronghold the Moving Fortress','trap',1,'uncommon',[blk(.4,{flat:per('tagged',150,{tag:'Gadget'})})],[blk(.5,{flat:per('tagged',180,{tag:'Gadget'})})],{trap:{on:'attacked'}});
 // Machina path: discard Machinas for value, then hit hard.
 card('5556499',AG,'Machina Fortress','spell',2,'rare',[dmg(.55)],[dmg(.65)],mac({unlock:1,onDiscard:[{op:'damage',pct:.4,target:'randomFoe'}]}));
 card('86852702',AG,'Machina Redeployment','spell',1,'common',[{op:'discard',n:1,choose:true},draw(2)],[{op:'discard',n:1,choose:true},draw(3)]);
 card('42940404',AG,'Machina Gearframe','spell',1,'common',[blk(.3),fetch('draw',1,{tag:'Machina'})],[blk(.4),fetch('draw',1,{tag:'Machina'})],mac());
 card('60999392',AG,'Machina Soldier','spell',1,'common',[dmg(.35)],[dmg(.45)],mac({onDiscard:[draw(1)]}));
 card('23782705',AG,'Machina Sniper','spell',1,'common',[dmg(.3),give('vuln',1,T)],[dmg(.4),give('vuln',1,T)],mac({onDiscard:[give('vuln',1,'foes')]}));
 card('54563536',AG,'Machina Resavenger','spell',0,'common',[{op:'discard',n:1,choose:true},draw(1)],[{op:'discard',n:1,choose:true},draw(2)],mac({onDiscard:[blk(.3)]}));
 card('23469398',AG,'Machina Air Raider','spell',2,'uncommon',[dmg(.3,{target:'foes'})],[dmg(.38,{target:'foes'})],mac({onDiscard:[{op:'damage',pct:.2,target:'foes'}]}));
 card('50863093',AG,'Machina Irradiator','spell',2,'uncommon',[{op:'discard',n:1,choose:true},dmg(.55)],[{op:'discard',n:1,choose:true},dmg(.7)],mac());
 card('51617185',AG,'Machina Megaform','spell',2,'uncommon',[dmg(.45),fetch('discard',1,{tag:'Machina'},{choose:true})],[dmg(.55),fetch('discard',1,{tag:'Machina'},{choose:true})],mac());
 card('39284521',AG,'Machina Cannon','spell',2,'uncommon',[dmg(.3,{flat:per('discard',35)})],[dmg(.38,{flat:per('discard',45)})],mac());
 card('31828916',AG,'Machina Armored Unit','power',1,'rare',[give('machinaArmor',250)],[give('machinaArmor',350)],{unlock:2});
 card('87074380',AG,'Machina Citadel','spell',3,'rare',[blk(.6),dmg(.5)],[blk(.7),dmg(.6)],mac({unlock:3,onDiscard:[blk(.6)]}));
 card('58054262',AG,'Machina Force','spell',3,'rare',[dmg(.9)],[dmg(1.1)],mac({unlock:4}));
 relic('ag-gadget',{unlock:3,name:'Gadget Box',rarity:'uncommon',pool:[AG],art:60953949,triggers:[{on:'combatStart',ops:[{op:'fetch',from:'draw',n:1,filter:{tag:'Gadget'}}]}],text:'At the start of each duel, put a Gadget from your deck into your hand.'});
 C.heroes[AG].mechanics=[
  {name:'Overheat',text:'Ancient Gear cards can be played without enough energy, building Overheat. Reactor Dragon, Megaton Golem, Fist and Catapult deal more for every Overheat.',cards:['44874522','37663536','40830387','44052074','70147689','28002611']},
  {name:'Gadgets',text:'Every Gadget puts the next Gadget from your deck into your hand; Gear Gigant X, Dread Dynamo and Stronghold count the Gadgets you hold.',cards:['41172955','86445415','13839120','28912357','13316346','13955608']},
  {name:'Machina',text:'Machinas pay off when discarded: Machina Fortress fires, Soldier draws, Citadel blocks. Redeployment and Resavenger discard; Machina Armored Unit hits on every discard.',cards:['5556499','86852702','54563536','87074380','31828916','58054262']}];

 // ======== Ultimate Conductor Tyranno: Hunt / Jurrac / Evolution ========
 const UT='18940556',dino=(x={})=>tags(['Dinosaur'],x),wounded={is:'lpBelow',who:'target',pct:.5},fed={is:'killed'};
 C.powers.evoKarma={name:'Evo-Karma',text:'Whenever you play an Evolsaur card, draw 1 card per stack.',triggers:[{on:'cardPlayed',filter:{tag:'Evolsaur'},ops:[{op:'draw',n:'stacks'}]}]};
 // Hunt path: Dinowrestlers and big Dinosaurs finish wounded enemies.
 card('82385847',UT,'Dinowrestler Pankratops','spell',2,'uncommon',[dmg(.4),when(wounded,[dmg(.35)])],[dmg(.5),when(wounded,[dmg(.4)])],dino());
 card('29996433',UT,'Dinowrestler Capoeiraptor','spell',1,'common',[blk(.3),dmg(.2)],[blk(.4),dmg(.25)],dino());
 card('48372950',UT,'Dinowrestler Eskrimamenchi','spell',1,'common',[dmg(.3),when(wounded,[dmg(.25)])],[dmg(.38),when(wounded,[dmg(.3)])],dino());
 card('56980148',UT,'Dinowrestler Systegosaur','spell',1,'common',[dmg(.25),fetch('draw',1,{tag:'Dinosaur'})],[dmg(.32),fetch('draw',1,{tag:'Dinosaur'})],dino());
 card('77967790',UT,'Dinowrestler King T Wrextle','spell',3,'rare',[dmg(.6,{pierce:true}),when(wounded,[dmg(.4,{pierce:true})])],[dmg(.75,{pierce:true}),when(wounded,[dmg(.5,{pierce:true})])],dino({unlock:2}));
 card('22900219',UT,'Dinowrestler Chimera T Wrextle','spell',2,'uncommon',[dmg(.25,{target:'foes'}),when(wounded,[dmg(.25,{target:'foes'})])],[dmg(.3,{target:'foes'}),when(wounded,[dmg(.3,{target:'foes'})])],dino());
 card('58672736',UT,'Dinowrestler Giga Spinosavate','spell',2,'uncommon',[dmg(.25,{times:2}),when(wounded,[dmg(.25)])],[dmg(.3,{times:2}),when(wounded,[dmg(.3)])],dino());
 card('80831552',UT,'Dinowrestler Valeonyx','spell',0,'common',[dmg(.2),when(wounded,[draw(1)])],[dmg(.28),when(wounded,[draw(1)])],dino());
 card('6631034',UT,'Frostosaurus','spell',2,'common',[dmg(.6)],[dmg(.75)],dino());
 card('80280944',UT,'Giant Rex','spell',1,'common',[dmg(.45)],[dmg(.55)],dino({keywords:{exhaust:true}}));
 card('10532969',UT,'Hyper-Ancient Shark Megalodon','spell',2,'uncommon',[dmg(.5),when(wounded,[{op:'loseLp',n:600,target:T}])],[dmg(.6),when(wounded,[{op:'loseLp',n:800,target:T}])],dino());
 card('65430834',UT,'Jurassic Impact','spell',2,'rare',[dmg(.4,{target:'foes'}),when({is:'lpBelow',who:'self',pct:.5},[dmg(.3,{target:'foes'})])],[dmg(.5,{target:'foes'}),when({is:'lpBelow',who:'self',pct:.5},[dmg(.35,{target:'foes'})])],{...ex,unlock:3});
 card('47325505',UT,'Fossil Dig','spell',0,'common',[fetch('draw',1,{tag:'Dinosaur'},{choose:true})],[fetch('draw',1,{tag:'Dinosaur'},{choose:true,costZero:true})],ex);
 card('80186010',UT,'Destroyersaurus','spell',1,'common',[dmg(.3),fetch('draw',1,{type:'power'})],[dmg(.4),fetch('draw',1,{type:'power'})],dino());
 // Jurrac path: kills feed energy, cards and ATK.
 card('80727721',UT,'Jurrac Aeolo','spell',0,'common',[dmg(.15),when(fed,[energy(1),draw(1)])],[dmg(.22),when(fed,[energy(1),draw(1)])],dino());
 card('8594079',UT,'Jurrac Brachis','spell',1,'common',[blk(.35),when(fed,[energy(1)])],[blk(.45),when(fed,[energy(1)])],dino());
 card('17948378',UT,'Jurrac Dino','spell',1,'common',[dmg(.35),when(fed,[{op:'atk',n:150}])],[dmg(.45),when(fed,[{op:'atk',n:200}])],dino());
 card('43332022',UT,'Jurrac Gallim','spell',1,'common',[dmg(.3),when(fed,[draw(2)])],[dmg(.38),when(fed,[draw(2)])],dino());
 card('16111820',UT,'Jurrac Herra','spell',2,'uncommon',[dmg(.45),when(fed,[energy(2)])],[dmg(.55),when(fed,[energy(2)])],dino());
 card('71106375',UT,'Jurrac Iguanon','spell',1,'common',[dmg(.3),when(fed,[fetch('discard',1,{tag:'Dinosaur'},{choose:true})])],[dmg(.38),when(fed,[fetch('discard',1,{tag:'Dinosaur'},{choose:true})])],dino());
 card('80032567',UT,'Jurrac Giganoto','spell',2,'rare',[dmg(.5,{flat:per('own',1,{power:'dmgUp'})}),when(fed,[give('dmgUp',150)])],[dmg(.6,{flat:per('own',1,{power:'dmgUp'})}),when(fed,[give('dmgUp',200)])],dino({unlock:1}));
 card('5479217',UT,'Jurrac Impact','spell',3,'rare',[dmg(.5,{target:'foes'}),when(fed,[energy(2),draw(1)])],[dmg(.6,{target:'foes'}),when(fed,[energy(2),draw(1)])],{...ex,unlock:4});
 card('46924949',UT,'Beatraptor','spell',1,'common',[dmg(.3),{op:'removePower',power:'buffs',target:T}],[dmg(.4),{op:'removePower',power:'buffs',target:T}],dino());
 // Evolution path: Evoltiles evolve into Evolsaurs.
 const evo=(id,name,cost,ops,up,x={})=>card(id,UT,name,'spell',cost,'special',ops,up,tags(['Evolsaur','Dinosaur'],{...x,keywords:{exhaust:true,...(x.keywords||{})}}));
 evo('80651316','Evolsaur Cerato',1,[dmg(.45),when(fed,[draw(1)])],[dmg(.55),when(fed,[draw(1)])]);
 evo('39672388','Evolsaur Darwino',1,[dmg(.4),{op:'atk',n:100}],[dmg(.5),{op:'atk',n:150}]);
 evo('17045014','Evolsaur Diplo',1,[dmg(.3,{times:2})],[dmg(.35,{times:2})]);
 evo('23234094','Evolsaur Elias',1,[blk(.6)],[blk(.75)]);
 evo('16480084','Evolsaur Pelta',0,[blk(.4),give('weak',1,'foes')],[blk(.5),give('weak',1,'foes')]);
 evo('69633792','Evolsaur Terias',2,[dmg(.7,{pierce:true})],[dmg(.85,{pierce:true})]);
 evo('54266211','Evolsaur Vulcano',1,[dmg(.3,{target:'foes'})],[dmg(.38,{target:'foes'})]);
 const evolve=rand('Evolsaur'),et=(x={})=>tags(['Evoltile'],x);
 card('28877602',UT,'Evoltile Odonto','spell',1,'common',[blk(.2),evolve],[blk(.3),evolve],et());
 card('3283679',UT,'Evoltile Lagosucho','spell',1,'common',[dmg(.2),evolve],[dmg(.3),evolve],et());
 card('81873903',UT,'Evoltile Westlo','trap',1,'common',[blk(.35),evolve],[blk(.45),evolve],et({trap:{on:'attacked'}}));
 card('56240989',UT,'Evoltile Casinerio','spell',1,'common',[dmg(.3),when(fed,[evolve])],[dmg(.4),when(fed,[evolve])],et());
 card('91903221',UT,'Evoltile Elginero','spell',0,'common',[draw(1)],[draw(1),blk(.15)],et({onDiscard:[evolve]}));
 card('88095331',UT,'Evoltile Najasho','spell',1,'uncommon',[blk(.3),evolve,evolve],[blk(.4),evolve,evolve],et());
 card('13046291',UT,'Evoltile Megachirella','spell',0,'uncommon',[{op:'discard',n:1,choose:true},evolve],[evolve],et());
 card('88760522',UT,'Evo-Diversity','spell',0,'common',[fetch('draw',1,{tag:'Evoltile'},{choose:true})],[fetch('draw',1,{tag:'Evoltile'},{choose:true,costZero:true})],ex);
 card('24362891',UT,'Evo-Instant','trap',1,'uncommon',[blk(.3),rand('Evolsaur',1,{up:true})],[blk(.4),rand('Evolsaur',1,{up:true})],{trap:{on:'attacked'}});
 card('8632967',UT,'Evo-Karma','power',1,'uncommon',[give('evoKarma',1)],[give('evoKarma',1),evolve]);
 card('34026662',UT,'Evo-Miracle','spell',1,'uncommon',[fetch('exhaust',2,{tag:'Evolsaur'},{choose:true})],[fetch('exhaust',2,{tag:'Evolsaur'},{choose:true,costZero:true})],ex);
 card('74100225',UT,'Evo-Singularity','spell',2,'rare',[rand('Evolsaur',3)],[rand('Evolsaur',3,{up:true})],{...ex,unlock:2});
 card('38179121',UT,'Double Evolution Pill','spell',1,'rare',[{op:'atk',n:300},evolve,evolve],[{op:'atk',n:400},evolve,evolve],{...ex,unlock:1});
 relic('ut-evo',{unlock:3,name:'Evolutionary Bridge',rarity:'uncommon',pool:[UT],art:93504463,triggers:[{on:'combatStart',ops:[{op:'randomCard',n:1,filter:{tag:'Evolsaur'}}]}],text:'At the start of each duel, add a random Evolsaur card to your hand.'});
 C.heroes[UT].mechanics=[
  {name:'Hunt',text:'Dinowrestlers, Megalodon and the Tyrannos deal extra damage to enemies at 50% LP or less; King T Wrextle and Black Tyranno ignore block.',cards:['38572779','94119974','82385847','77967790','38670435','10532969']},
  {name:'Jurrac',text:'Kills feed you: Jurrac cards give energy, cards and ATK when they destroy their target, and Giganoto grows your Spell Power for good.',cards:['11012887','80727721','17948378','16111820','80032567','5479217']},
  {name:'Evolution',text:'Evoltiles create random Evolsaur cards that cost 0 this turn; Evo-Karma draws for each, Evo-Singularity and Double Evolution Pill create several.',cards:['28877602','3283679','88095331','8632967','74100225','38179121']}];
 for(const k of ['24094653','48130397','45906428','40044918'])if(C.cards[k])C.cards[k].tags=[...new Set([...(C.cards[k].tags||[]),'Fusion'])];
 for(const h of [NE,AG,UT]){const H=C.heroes[h];H.deck=H.deck.map(k=>ren[k]||k);for(const m of H.mechanics)m.cards=m.cards.map(k=>ren[k]||k)}
}

// Part 16c: balance. Ancient Gear's old 16-card pool was full of strong cards; with 60 cards the new ones must pull
// their weight. New Ancient Gear cards deal and block 30% more and he has 9000 LP; new Tyranno cards 20% more.
{
 const C=DEFAULT_CONTENT,scale=(keys,f,hero)=>{for(const k0 of keys){const c=C.cards[k0+'-'+hero]||(C.cards[k0]?.pool?.includes(hero)?C.cards[k0]:null);if(!c)continue;
  const walk=ops=>{for(const o of ops||[]){if((o.op==='damage'||o.op==='block')&&o.pct)o.pct=Math.round(o.pct*f*100)/100;if(o.ops)walk(o.ops);if(o.else)walk(o.else)}};walk(c.ops);walk(c.up?.ops);walk(c.onDiscard)}};
 scale(['37663536','81269231','87182127','86321248','64061284','37457534','40830387','31557782','1278431','10547580','37694547','47482043','44052074','56889','41172955','86445415','13839120','55010259','29021114','86281779','54497620','40216089','18486927','13316346','28912357','19891310','30190809','13955608','5556499','86852702','42940404','60999392','23782705','54563536','23469398','50863093','51617185','39284521','31828916','87074380','58054262',],1.3,'83104731');scale(['82385847','29996433','48372950','56980148','77967790','22900219','58672736','80831552','6631034','80280944','10532969','65430834','47325505','80186010','80727721','8594079','17948378','43332022','16111820','71106375','80032567','5479217','46924949','28877602','3283679','81873903','56240989','91903221','88095331','13046291','88760522','24362891','8632967','34026662','74100225','38179121',],1.2,'18940556');
 C.heroes['83104731'].lp=9000;
}

// Part 16d: the Gadget chain is the Gadget path's engine: the next Gadget arrives costing 0 this turn.
{
 const C=DEFAULT_CONTENT,AG='83104731';
 for(const c of Object.values(C.cards))if(c.pool?.includes(AG))for(const ops of [c.ops,c.up?.ops])for(const o of ops||[])if(o.op==='fetch'&&o.filter?.tag==='Gadget'&&o.from==='draw')o.costZero=true;
}

// Part 16e: Elemental HERO Neos was at 15% boss wins before this batch and 20% after it: he gets 9000 LP, and his new
// cards and Fusions deal and block 20% more.
{
 const C=DEFAULT_CONTENT,NE='89943723';
 for(const k0 of ['41436536','29343734','83121692','3642509','40854197','1945387','22061412','95486586','60493189','52031567','81566151','55171412','28677304','85507811','48996569','11502550','5128859','64655485','49352945','78512663','17032740','22160245','21947653','50282757','13293158','86676862','58332301','86165817','89943723','14124483','89312388','45195443','75434695','37195861','98266377','59793705','86188410','44676200','76442616','8949584','33550694','75141056','191749','58270977','55428811','11881272','17955766','43237273','89621922','17732278','85840608','19594506','73146473','41933425','14088859','35255456','42015635','1539051','52098461','5126490','47274077','94820406','12071500','72043279','13650422','95943058','50304345','45659520','58554959','18438874','37663536','81269231','87182127','86321248','64061284','37457534','40830387','31557782','1278431','10547580','37694547','47482043','44052074','56889','41172955','86445415','13839120','55010259','29021114','86281779','54497620','40216089','18486927','13316346','28912357','19891310','30190809','13955608','5556499','86852702','42940404','60999392','23782705','54563536','23469398','50863093','51617185','39284521','31828916','87074380','58054262','82385847','29996433','48372950','56980148','77967790','22900219','58672736','80831552','6631034','80280944','10532969','65430834','47325505','80186010','80727721','8594079','17948378','43332022','16111820','71106375','80032567','5479217','46924949','28877602','3283679','81873903','56240989','91903221','88095331','13046291','88760522','24362891','8632967','34026662','74100225','38179121',]){const c=C.cards[k0+'-'+NE]||(C.cards[k0]?.pool?.includes(NE)?C.cards[k0]:null);if(!c)continue;
  const walk=ops=>{for(const o of ops||[]){if((o.op==='damage'||o.op==='block')&&o.pct)o.pct=Math.round(o.pct*1.2*100)/100;if(o.ops)walk(o.ops);if(o.else)walk(o.else)}};walk(c.ops);walk(c.up?.ops)}
 C.heroes[NE].lp=9000;
}

// Part 17 (user, 2026-12-09: "Go on with batch 3"): 70-card pools for Stardust Dragon, Red Dragon Archfiend and
// Black-Winged Dragon. Shared Synchro engine: Tuners cost 0 and stay in your hand; Synchro cards count the Tuners held.
{
 const C=DEFAULT_CONTENT,T='target',S='self';
 const dmg=(pct,x={})=>({op:'damage',pct,target:T,...x}),blk=(pct,x={})=>({op:'block',pct,...x});
 const give=(power,n,target=S)=>({op:'apply',power,n,target}),draw=n=>({op:'draw',n}),energy=n=>({op:'energy',n});
 const when=(cond,ops,els)=>({op:'if',cond,ops,...(els?{else:els}:{})});
 const fetch=(from,n,filter,x={})=>({op:'fetch',from,n,...(filter?{filter}:{}),...x}),add=(card,x={})=>({op:'addCard',card,...x});
 const ex={keywords:{exhaust:true}};
 const ren={},card=(id,hero,name,type,cost,rarity,ops,up,x={})=>{let k=id;if(C.cards[k]){k=id+'-'+hero;ren[id]=k;x={art:Number(id),...x}}C.cards[k]={name,type,cost,rarity,pool:[hero],ops,up:{ops:up},...x};return k};
 const relic=(id,x)=>{C.relics[id]=x};
 const per=(p,n,x={})=>({per:p,n,...x}),tags=(t,x={})=>({...x,tags:[...t,...(x.tags||[])]});
 const tun=n=>per('tagged',n,{tag:'Tuner'}),tuner=(x={})=>tags(['Tuner'],{...x,keywords:{retain:true,...(x.keywords||{})}});
 const strip={op:'multiplyBlock',x:0,target:T},stripAll={op:'multiplyBlock',x:0,target:'foes'};

 // ======== Stardust Dragon: Junk / Stardust / Accel ========
 const SD='44508094',sd=(x={})=>tags(['Stardust'],x);
 C.powers.stardustWish={name:'Stardust Wish',text:'Whenever one of your traps is triggered, gain its stacks as block and deal them as damage to a random enemy.',triggers:[{on:'trapTriggered',ops:[{op:'block',flat:'stacks'},{op:'damage',flat:'stacks',target:'randomFoe',noAttack:true}]}]};
 // Junk path: Synchron Tuners, then Junk Synchros that count them.
 card('20932152',SD,'Quickdraw Synchron','spell',0,'common',[{op:'discard',n:1,choose:true},draw(1)],[draw(1)],tuner({tags:['Synchron']}));
 card('9742784',SD,'Jet Synchron','spell',0,'common',[blk(.15),fetch('discard',1,{tag:'Synchron'})],[blk(.25),fetch('discard',1,{tag:'Synchron'})],tuner({tags:['Synchron']}));
 card('56286179',SD,'Drill Synchron','spell',0,'common',[dmg(.15,{pierce:true})],[dmg(.22,{pierce:true})],tuner({tags:['Synchron']}));
 card('71971554',SD,'Road Synchron','spell',0,'uncommon',[{op:'atk',n:200,temp:true},draw(1)],[{op:'atk',n:300,temp:true},draw(1)],tuner({tags:['Synchron']}));
 card('40348946',SD,'Hyper Synchron','spell',0,'uncommon',[{op:'atk',n:400,temp:true}],[{op:'atk',n:600,temp:true}],tuner({tags:['Synchron']}));
 card('83295594',SD,'Steam Synchron','spell',0,'common',[blk(.25)],[blk(.35)],tuner({tags:['Synchron']}));
 card('19642774',SD,'Fleur Synchron','spell',0,'common',[give('weak',1,T)],[give('weak',1,T),draw(1)],tuner({tags:['Synchron']}));
 card('25148255',SD,'Junk Anchor','spell',0,'uncommon',[fetch('draw',1,{tag:'Tuner'})],[fetch('draw',2,{tag:'Tuner'})],tuner({tags:['Junk'],keywords:{exhaust:true}}));
 card('74860293',SD,'Junk Destroyer','spell',2,'uncommon',[stripAll,dmg(.25,{target:'foes',flat:tun(120)})],[stripAll,dmg(.32,{target:'foes',flat:tun(150)})],tags(['Junk']));
 card('59771339',SD,'Junk Berserker','spell',2,'uncommon',[dmg(.45,{flat:tun(180)})],[dmg(.55,{flat:tun(220)})],tags(['Junk']));
 card('37993923',SD,'Junk Gardna','spell',1,'common',[blk(.3,{flat:tun(120)})],[blk(.4,{flat:tun(150)})],tags(['Junk']));
 card('42810973',SD,'Junk Archer','spell',2,'uncommon',[dmg(.35,{flat:tun(120)}),{op:'removePower',power:'buffs',target:T}],[dmg(.45,{flat:tun(150)}),{op:'removePower',power:'buffs',target:T}],tags(['Junk']));
 card('77075360',SD,'Junk Speeder','spell',1,'uncommon',[fetch('draw',2,{tag:'Synchron'})],[fetch('draw',3,{tag:'Synchron'})],tags(['Junk'],ex));
 card('3429238',SD,'Drill Warrior','spell',2,'common',[dmg(.5,{pierce:true})],[dmg(.6,{pierce:true})]);
 card('2322421',SD,'Road Warrior','spell',3,'rare',[dmg(.5,{flat:tun(200)}),fetch('draw',1,{tag:'Tuner'})],[dmg(.6,{flat:tun(240)}),fetch('draw',1,{tag:'Tuner'})],{unlock:2});
 card('18013090',SD,'Nitro Warrior','spell',2,'uncommon',[dmg(.4,{flat:per('cardsThisTurn',100)})],[dmg(.5,{flat:per('cardsThisTurn',120)})]);
 card('51855378',SD,'Junk Blader','spell',1,'common',[dmg(.3,{flat:per('graveTag',60,{tag:'Junk'})})],[dmg(.38,{flat:per('graveTag',80,{tag:'Junk'})})],tags(['Junk']));
 card('11069680',SD,'Junk Converter','spell',0,'common',[{op:'discard',n:1,choose:true},fetch('draw',1,{tag:'Synchron'})],[fetch('draw',1,{tag:'Synchron'})],tags(['Junk']));
 card('56410040',SD,'Junk Forward','spell',1,'common',[blk(.4)],[blk(.5)],tags(['Junk']));
 // Stardust path: traps and protection that turn into damage.
 card('74892653',SD,'Stardust Warrior','spell',3,'rare',[dmg(.6),give('stardust',300)],[dmg(.75),give('stardust',400)],sd({unlock:3}));
 card('97792247',SD,'Stardust Assault Warrior','spell',1,'common',[dmg(.3),blk(.2)],[dmg(.4),blk(.25)],sd());
 card('64880894',SD,'Stardust Charge Warrior','spell',1,'common',[dmg(.25),draw(1)],[dmg(.32),draw(1)],sd());
 card('27196937',SD,'Stardust Flash','trap',1,'common',[blk(.4),give('stardust',100)],[blk(.5),give('stardust',150)],{trap:{on:'attacked'}});
 card('13556444',SD,'Stardust Mirage','trap',1,'uncommon',[blk(.3),fetch('discard',1,null,{choose:true})],[blk(.4),fetch('discard',1,null,{choose:true})],{trap:{on:'attacked',negate:true}});
 card('20590784',SD,'Stardust Re-Spark','trap',1,'uncommon',[dmg(.4,{target:'attacker'}),draw(1)],[dmg(.5,{target:'attacker'}),draw(1)],{trap:{on:'attacked',negate:true}});
 card('35129241',SD,'Stardust Wish','power',2,'rare',[give('stardustWish',250)],[give('stardustWish',350)],{unlock:2});
 card('95403418',SD,'Starduston','spell',0,'common',[blk(.2),give('stardust',80)],[blk(.3),give('stardust',100)],sd());
 card('80244114',SD,'Stardust Phantom','spell',1,'common',[blk(.3),fetch('discard',1,{tag:'Stardust'})],[blk(.4),fetch('discard',1,{tag:'Stardust'})],sd());
 card('89181369',SD,'Stardust Shimmer','spell',1,'uncommon',[fetch('discard',2,{tag:'Stardust'},{choose:true})],[fetch('discard',2,{tag:'Stardust'},{choose:true,costZero:true})],ex);
 card('89474727',SD,'Stardust Chronicle Spark Dragon','spell',2,'rare',[dmg(.35,{flat:per('own',1,{power:'stardust'})}),give('artifact',1)],[dmg(.45,{flat:per('own',1,{power:'stardust'})}),give('artifact',1)],sd({unlock:1}));
 card('26268488',SD,'Stardust Sifr Divine Dragon','spell',3,'rare',[blk(.5),dmg(.45,{target:'foes'})],[blk(.6),dmg(.55,{target:'foes'})],sd({unlock:4}));
 card('36521459',SD,'Malefic Stardust Dragon','spell',2,'uncommon',[{op:'loseLp',n:500,target:S},dmg(.65)],[{op:'loseLp',n:400,target:S},dmg(.8)],sd());
 card('61257789',SD,'Stardust Dragon/Assault Mode','spell',2,'uncommon',[dmg(.4,{flat:per('traps',200)})],[dmg(.5,{flat:per('traps',250)})],sd());
 card('21879581',SD,'Synchro Barrier','trap',2,'uncommon',[blk(.8)],[blk(1)],{trap:{on:'attacked',negate:true}});
 // Accel path: big Synchros and long turns.
 card('37675907',SD,'Accel Synchron','spell',1,'uncommon',[draw(2),{op:'discard',n:1,choose:true}],[draw(2)],tuner({keywords:{retain:false}}));
 card('68431965',SD,'Shooting Riser Dragon','spell',1,'uncommon',[dmg(.25,{flat:per('cardsThisTurn',90)})],[dmg(.3,{flat:per('cardsThisTurn',110)})]);
 card('21123811',SD,'Cosmic Blazar Dragon','spell',3,'rare',[dmg(.4,{flat:per('cardsThisTurn',150),target:'foes'})],[dmg(.5,{flat:per('cardsThisTurn',180),target:'foes'})],{unlock:3});
 card('50954680',SD,'Crystal Wing Synchro Dragon','spell',2,'rare',[{op:'removePower',power:'buffs',target:T},dmg(.5,{flat:tun(150)})],[{op:'removePower',power:'buffs',target:T},dmg(.6,{flat:tun(180)})],{unlock:1});
 const mstar=card('7841112',SD,'Majestic Star Dragon','spell',3,'special',[{op:'removePower',power:'buffs',target:'foes'},dmg(.8,{target:'foes'})],[{op:'removePower',power:'buffs',target:'foes'},dmg(1,{target:'foes'})],ex);
 card('21159309',SD,'Majestic Dragon','spell',0,'rare',[add(mstar,{costZero:true})],[add(mstar,{costZero:true,up:true})],tuner({unlock:2,keywords:{exhaust:true}}));
 card('98143165',SD,'Synchro Boost','spell',1,'common',[{op:'atk',n:200},draw(1)],[{op:'atk',n:300},draw(1)],ex);
 card('74741494',SD,'Level Tuning','spell',0,'common',[fetch('draw',1,{tag:'Tuner'}),draw(1)],[fetch('draw',1,{tag:'Tuner'}),draw(2)],ex);
 card('1003840',SD,'Starlight Junktion','power',1,'uncommon',[give('drawUp',1)],[give('drawUp',1),fetch('draw',1,{tag:'Tuner'})]);
 relic('sd-wish',{unlock:3,name:'Stardust Xiaolong',rarity:'uncommon',pool:[SD],art:68543408,triggers:[{on:'trapTriggered',ops:[{op:'draw',n:1}]}],text:'Whenever one of your traps is triggered, draw 1 card.'});
 C.heroes[SD].mechanics=[
  {name:'Junk',text:'Synchron Tuners cost 0 and stay in your hand; Junk Warrior, Berserker, Destroyer and Gardna count every Tuner you hold.',cards:['63977008','60800381','59771339','74860293','37993923','25148255']},
  {name:'Stardust',text:'Traps negate attacks and Stardust Dragon turns every attack into block; Stardust Wish and Chronicle Spark turn that defense into damage.',cards:['sd-stardust','58120309','35129241','89474727','20590784','61257789']},
  {name:'Accel',text:'Long turns: Accel Synchron and Formula Synchron draw, then Shooting Star, Nitro Warrior and Cosmic Blazar hit harder for every card played this turn.',cards:['37675907','50091196','24696097','18013090','21123811','21159309']}];

 // ======== Red Dragon Archfiend: Break block / Resonators / Powerforce ========
 const RD='70902743',res=(x={})=>tuner(tags(['Resonator'],x)),pf=n=>per('own',n,{power:'powerforce'});
 // Break block path: strip block, then hit hard.
 card('9753964',RD,'Hot Red Dragon Archfiend Abyss','spell',2,'uncommon',[strip,dmg(.55),when({is:'noBlock',who:'target'},[draw(1)])],[strip,dmg(.65),when({is:'noBlock',who:'target'},[draw(1)])]);
 card('36857073',RD,'Hot Red Dragon Archfiend Bane','spell',3,'rare',[stripAll,dmg(.5,{target:'foes'})],[stripAll,dmg(.6,{target:'foes'})],{unlock:2});
 card('62242678',RD,'Hot Red Dragon Archfiend King Calamity','spell',3,'rare',[strip,dmg(.7,{flat:tun(200)}),give('weak',2,T)],[strip,dmg(.85,{flat:tun(240)}),give('weak',2,T)],{unlock:4});
 card('16172067',RD,'Tyrant Red Dragon Archfiend','spell',3,'rare',[stripAll,dmg(.4,{target:'foes',flat:tun(120)})],[stripAll,dmg(.5,{target:'foes',flat:tun(150)})],{unlock:3});
 card('66141736',RD,'Red Rising Dragon','spell',1,'common',[dmg(.3),fetch('discard',1,{tag:'Resonator'})],[dmg(.4),fetch('discard',1,{tag:'Resonator'})]);
 card('67030233',RD,'Majestic Red Dragon','spell',3,'rare',[stripAll,{op:'removePower',power:'buffs',target:'foes'},dmg(.6,{target:'foes'})],[stripAll,{op:'removePower',power:'buffs',target:'foes'},dmg(.72,{target:'foes'})],{unlock:1});
 card('45815891',RD,'Scrap Archfiend','spell',2,'common',[dmg(.55)],[dmg(.68)]);
 card('36407615',RD,'Chaos King Archfiend','spell',2,'uncommon',[strip,dmg(.4),give('vuln',1,T)],[strip,dmg(.5),give('vuln',2,T)]);
 card('94664694',RD,'Mad Archfiend','spell',1,'common',[dmg(.35,{pierce:true})],[dmg(.45,{pierce:true})]);
 card('87614611',RD,'Red Dragon Vase','spell',1,'common',[draw(2),blk(.15)],[draw(3)]);
 card('23002292',RD,'Red Reboot','trap',1,'common',[blk(.3),{op:'removePower',power:'buffs',target:'attacker'}],[blk(.4),{op:'removePower',power:'buffs',target:'attacker'}],{trap:{on:'attacked',negate:true}});
 card('18634367',RD,'Red Screen','trap',2,'uncommon',[blk(.4),give('weak',2,'foes')],[blk(.5),give('weak',2,'foes')],{trap:{on:'attacked',negate:true}});
 card('24566654',RD,'Crimson Fire','trap',1,'common',[dmg(.4,{target:'attacker'}),blk(.2)],[dmg(.5,{target:'attacker'}),blk(.25)],{trap:{on:'attacked'}});
 card('35537860',RD,'Synchro Blast Wave','spell',1,'uncommon',[strip,dmg(.3,{flat:tun(100)})],[strip,dmg(.38,{flat:tun(120)})]);
 // Resonator path: Tuners that stay in your hand.
 card('89127526',RD,'Barrier Resonator','spell',0,'common',[blk(.3)],[blk(.4)],res());
 card('77087109',RD,'Clock Resonator','spell',0,'common',[blk(.2),draw(1)],[blk(.25),draw(1)],res({keywords:{retain:false}}));
 card('5780210',RD,'Creation Resonator','spell',0,'uncommon',[fetch('draw',1,{tag:'Resonator'})],[fetch('draw',2,{tag:'Resonator'})],res({keywords:{exhaust:true}}));
 card('34761841',RD,'Crimson Resonator','spell',0,'common',[dmg(.15),fetch('draw',1,{tag:'Resonator'})],[dmg(.22),fetch('draw',1,{tag:'Resonator'})],res({keywords:{retain:false}}));
 card('60832978',RD,'Double Resonator','spell',0,'uncommon',[{op:'atk',n:300,temp:true},fetch('discard',1,{tag:'Resonator'})],[{op:'atk',n:400,temp:true},fetch('discard',1,{tag:'Resonator'})],res());
 card('40583194',RD,'Force Resonator','spell',0,'common',[give('vuln',1,T)],[give('vuln',1,T),draw(1)],res());
 card('40159926',RD,'Mirror Resonator','spell',0,'uncommon',[{op:'removePower',power:'buffs',target:T}],[{op:'removePower',power:'buffs',target:T},draw(1)],res());
 card('77360173',RD,'Synkron Resonator','spell',0,'common',[draw(1)],[draw(1),blk(.15)],res({keywords:{retain:false}}));
 card('21142671',RD,'Red Nova','spell',0,'rare',[{op:'atk',n:150},draw(1)],[{op:'atk',n:200},draw(1)],res({unlock:1,keywords:{exhaust:true}}));
 card('45313993',RD,'Red Warg','spell',1,'common',[dmg(.25,{flat:tun(100)})],[dmg(.32,{flat:tun(120)})]);
 card('23008320',RD,'Resonator Call','spell',0,'common',[fetch('draw',1,{tag:'Resonator'},{choose:true})],[fetch('draw',1,{tag:'Resonator'},{choose:true}),draw(1)],ex);
 card('8559524',RD,'Resonator Command','spell',1,'common',[{op:'discard',n:1,choose:true},draw(2)],[draw(2)]);
 card('15576074',RD,'Resonator Engine','spell',1,'uncommon',[fetch('discard',2,{tag:'Resonator'},{choose:true})],[fetch('discard',2,{tag:'Resonator'},{choose:true}),draw(1)],ex);
 card('59593925',RD,'Resonant Destruction','spell',2,'uncommon',[dmg(.2,{target:'foes',flat:tun(130)})],[dmg(.25,{target:'foes',flat:tun(160)})]);
 card('41197012',RD,'Red Carpet','trap',1,'uncommon',[blk(.35),fetch('discard',2,{tag:'Resonator'})],[blk(.45),fetch('discard',2,{tag:'Resonator'})],{trap:{on:'attacked'}});
 // Powerforce path: Archfiends that burn every turn.
 card('79418153',RD,'Lancer Archfiend','spell',1,'common',[dmg(.3,{pierce:true}),give('powerforce',60)],[dmg(.4,{pierce:true}),give('powerforce',80)]);
 card('28601770',RD,'Mist Archfiend','spell',1,'common',[dmg(.4),{op:'loseLp',n:300,target:S}],[dmg(.5),{op:'loseLp',n:300,target:S}]);
 card('94283662',RD,'Trance Archfiend','spell',1,'common',[{op:'discard',n:1,choose:true},dmg(.35,{flat:pf(1)})],[{op:'discard',n:1,choose:true},dmg(.45,{flat:pf(1)})]);
 card('97803170',RD,'Call of the Archfiend','spell',1,'uncommon',[give('powerforce',150)],[give('powerforce',220)],ex);
 card('42956963',RD,'Nightmare Archfiends','spell',2,'uncommon',[dmg(.2,{target:'randomFoe',times:3,flat:pf(.5)})],[dmg(.25,{target:'randomFoe',times:3,flat:pf(.6)})]);
 card('29603180',RD,'Annihilator Archfiend','spell',2,'uncommon',[stripAll,dmg(.3,{target:'foes',flat:pf(1)})],[stripAll,dmg(.38,{target:'foes',flat:pf(1)})]);
 card('70780151',RD,'Thought Ruler Archfiend','spell',2,'uncommon',[dmg(.45),when({is:'killed'},[{op:'heal',n:500,target:S}])],[dmg(.55),when({is:'killed'},[{op:'heal',n:700,target:S}])]);
 card('28423537',RD,'Archfiend Emperor, the First Lord of Horror','spell',3,'rare',[give('powerforce',250),dmg(.4)],[give('powerforce',350),dmg(.5)],{unlock:3});
 relic('rd-vase',{unlock:3,name:'Red Dragon Vase',rarity:'uncommon',pool:[RD],art:87614611,triggers:[{on:'combatStart',ops:[{op:'apply',power:'powerforce',n:100,target:S}]}],text:'At the start of each duel, gain 100 Absolute Powerforce.'});
 C.heroes[RD].mechanics=[
  {name:'Break block',text:'Strip enemy block, then hit hard: Red Wyvern, Hot Red Abyss, Bane and King Calamity, Crimson Blader against an unblocked enemy.',cards:['76547525','9753964','36857073','62242678','80321197','39765958']},
  {name:'Resonators',text:'Resonators cost 0 and stay in your hand; Red Nova Dragon, Tyrant Red, Red Warg and Resonant Destruction count every Tuner you hold.',cards:['97489701','16172067','45313993','59593925','5780210','23008320']},
  {name:'Powerforce',text:'Absolute Powerforce strips every enemy\'s block and hits them each turn; Archfiends build it, Trance and Annihilator Archfiend hit harder with it.',cards:['77336644','97803170','28423537','79418153','29603180','94283662']}];

 // ======== Black-Winged Dragon: Streak / Black Feather / Assault Blackwing ========
 const BW='9012916',bw=(x={})=>tags(['Blackwing'],x),after={is:'streak',tag:'Blackwing',min:1},row=n=>per('streak',n,{tag:'Blackwing'}),bf=n=>per('own',n,{power:'blackFeather'}),feather=n=>give('blackFeather',n);
 // Streak path: Blackwings reward the Blackwing before them.
 card('31053337',BW,'Blackwing - Abrolhos the Megaquake','spell',2,'uncommon',[dmg(.5),when(after,[dmg(.2)])],[dmg(.6),when(after,[dmg(.25)])],bw());
 card('16516630',BW,'Blackwing - Boreas the Sharp','spell',1,'common',[dmg(.3,{pierce:true}),when(after,[draw(1)])],[dmg(.38,{pierce:true}),when(after,[draw(1)])],bw());
 card('52900379',BW,'Blackwing - Brisote the Tailwind','spell',1,'common',[dmg(.25,{flat:row(100)})],[dmg(.32,{flat:row(120)})],bw());
 card('88305978',BW,'Blackwing - Calima the Haze','spell',1,'common',[blk(.35),when(after,[give('weak',1,T)])],[blk(.45),when(after,[give('weak',1,T)])],bw());
 card('58131925',BW,'Blackwing - Damascus the Polar Night','spell',0,'common',[give('weak',1,T),when(after,[draw(1)])],[give('weak',1,T),draw(1)],bw());
 card('78564023',BW,'Blackwing - Etesian of Two Swords','spell',1,'common',[dmg(.2,{times:2}),when(after,[dmg(.2)])],[dmg(.25,{times:2}),when(after,[dmg(.25)])],bw());
 card('9109991',BW,'Blackwing - Fane the Steel Chain','spell',0,'common',[dmg(.2,{pierce:true})],[dmg(.28,{pierce:true})],bw());
 card('28190303',BW,'Blackwing - Gladius the Midnight Sun','spell',1,'common',[blk(.4),when(after,[blk(.15)])],[blk(.5),when(after,[blk(.2)])],bw());
 card('52869807',BW,'Blackwing - Gust the Backblast','spell',0,'common',[blk(.2),when({is:'handSize',max:2},[draw(2)])],[blk(.3),when({is:'handSize',max:3},[draw(2)])],bw());
 card('77152542',BW,'Blackwing - Harmattan the Dust','spell',0,'common',[draw(1),when(after,[energy(1)])],[draw(1),when(after,[energy(1)])],bw());
 card('87390067',BW,'Blackwing - Jetstream the Blue Sky','spell',0,'common',[blk(.25)],[blk(.35)],bw({keywords:{retain:true}}));
 card('81105204',BW,'Blackwing - Kris the Crack of Dawn','spell',1,'common',[dmg(.35),when(after,[dmg(.15)])],[dmg(.45),when(after,[dmg(.2)])],bw());
 card('73534250',BW,'Blackwing - Tornado the Reverse Wind','spell',1,'uncommon',[dmg(.3),{op:'removePower',power:'buffs',target:T},when(after,[draw(1)])],[dmg(.38),{op:'removePower',power:'buffs',target:T},when(after,[draw(1)])],bw());
 card('4068622',BW,'Blackwing - Aurora the Northern Lights','spell',2,'rare',[dmg(.3,{flat:row(200)})],[dmg(.4,{flat:row(250)})],bw({unlock:2}));
 // Black Feather path: take hits, gain Feathers, spend them.
 card('40279770',BW,'Black Feather Beacon','trap',1,'common',[feather(2),blk(.3)],[feather(3),blk(.35)],{trap:{on:'damaged'}});
 card('64952266',BW,'Against the Wind','spell',1,'uncommon',[{op:'loseLp',n:400,target:S},feather(2),fetch('discard',1,{tag:'Blackwing'},{choose:true})],[{op:'loseLp',n:300,target:S},feather(3),fetch('discard',1,{tag:'Blackwing'},{choose:true})],ex);
 card('72930878',BW,'Black Sonic','trap',2,'uncommon',[stripAll,dmg(.3,{target:'foes',flat:bf(80)})],[stripAll,dmg(.38,{target:'foes',flat:bf(100)})],{trap:{on:'attacked',negate:true}});
 card('52833089',BW,'Black Thunder','spell',1,'common',[dmg(.25,{flat:bf(120)})],[dmg(.3,{flat:bf(150)})]);
 card('9925982',BW,'Black Wing Revenge','trap',1,'common',[blk(.35),feather(1),draw(1)],[blk(.45),feather(1),draw(1)],{trap:{on:'attacked'}});
 card('44028461',BW,'Blackback','spell',0,'common',[fetch('discard',1,{tag:'Blackwing'},{choose:true}),feather(1)],[fetch('discard',1,{tag:'Blackwing'},{choose:true,costZero:true}),feather(1)],ex);
 card('89040386',BW,'Blackwing - Backlash','trap',1,'uncommon',[dmg(.2,{target:'foes',flat:bf(100)})],[dmg(.25,{target:'foes',flat:bf(130)})],{trap:{on:'attacked',negate:true}});
 card('43906884',BW,'Blackwing - Boobytrap','trap',1,'common',[dmg(.35,{target:'attacker'}),feather(1)],[dmg(.45,{target:'attacker'}),feather(1)],{trap:{on:'attacked'}});
 card('4168871',BW,'Cards for Black Feathers','spell',0,'uncommon',[{op:'exhaust',n:1,choose:true},draw(2),feather(1)],[{op:'exhaust',n:1,choose:true},draw(2),feather(2)]);
 card('22628574',BW,'Fake Feather','trap',1,'common',[blk(.3),feather(2)],[blk(.4),feather(2)],{trap:{on:'attacked',negate:true}});
 card('53860621',BW,'Glowing Crossbow','power',1,'uncommon',[give('dmgUp',100),feather(1)],[give('dmgUp',150),feather(2)]);
 card('67779172',BW,'Black-Winged Strafe','spell',1,'uncommon',[{op:'discard',n:1,choose:true},dmg(.3,{target:'foes',flat:bf(60)})],[{op:'discard',n:1,choose:true},dmg(.38,{target:'foes',flat:bf(80)})]);
 card('73018302',BW,'Hunter of Black Feathers','spell',1,'common',[dmg(.3,{flat:bf(80)})],[dmg(.4,{flat:bf(100)})]);
 card('94681654',BW,'Raptor Wing Strike','spell',2,'rare',[dmg(.5,{flat:bf(180)}),{op:'removePower',power:'blackFeather',target:S}],[dmg(.6,{flat:bf(220)}),{op:'removePower',power:'blackFeather',target:S}],{unlock:1});
 // Assault Blackwing path: Blackwing Tuners and Synchros.
 const bt=(x={})=>tuner(bw(x));
 card('89258906',BW,'Blackwing - Breeze the Zephyr','spell',0,'common',[draw(1)],[draw(1),blk(.15)],bt({keywords:{retain:false}}));
 card('19462747',BW,'Blackwing - Decay the Ill Wind','spell',0,'common',[give('weak',1,T)],[give('weak',1,T),blk(.15)],bt());
 card('3072808',BW,'Blackwing - Hillen the Tengu-wind','spell',0,'uncommon',[blk(.35)],[blk(.45)],bt());
 card('36442179',BW,'Blackwing - Hurricane the Tornado','spell',0,'uncommon',[fetch('draw',1,{tag:'Tuner'})],[fetch('draw',1,{tag:'Tuner'}),draw(1)],bt({keywords:{exhaust:true}}));
 card('38562933',BW,'Blackwing - Jin the Rain Shadow','spell',0,'common',[dmg(.15)],[dmg(.22)],bt());
 card('41902352',BW,'Blackwing - Kochi the Daybreak','spell',0,'common',[blk(.2)],[blk(.3),draw(1)],bt());
 card('49460512',BW,'Blackwing - Kogarashi the Wanderer','spell',1,'uncommon',[dmg(.4)],[dmg(.5)],bt({keywords:{retain:false}}));
 card('17377751',BW,'Blackwing - Gram the Shining Star','spell',1,'common',[dmg(.25,{flat:tun(100)}),fetch('draw',1,{tag:'Tuner'})],[dmg(.32,{flat:tun(120)}),fetch('draw',1,{tag:'Tuner'})],bw());
 card('95040215',BW,'Blackwing - Nothung the Starlight','spell',2,'uncommon',[dmg(.25,{target:'foes',flat:tun(100)})],[dmg(.32,{target:'foes',flat:tun(120)})],bw());
 card('33236860',BW,'Blackwing - Silverwind the Ascendant','spell',3,'rare',[dmg(.45,{flat:tun(200)}),feather(2)],[dmg(.55,{flat:tun(240)}),feather(2)],bw({unlock:3}));
 card('76913983',BW,'Blackwing Armed Wing','spell',2,'uncommon',[dmg(.45,{pierce:true,flat:tun(120)})],[dmg(.55,{pierce:true,flat:tun(150)})],bw());
 card('23338098',BW,'Assault Blackwing - Chidori the Rain Sprinkling','spell',2,'uncommon',[dmg(.35,{flat:tun(120)}),draw(1)],[dmg(.45,{flat:tun(150)}),draw(1)],bw());
 card('80773359',BW,'Assault Blackwing - Onimaru the Divine Thunder','spell',3,'rare',[dmg(.6,{flat:tun(220)})],[dmg(.75,{flat:tun(260)})],bw({unlock:4}));
 card('16051717',BW,'Assault Blackwing - Raikiri the Rain Shower','spell',2,'uncommon',[dmg(.2,{target:'randomFoe',times:3,flat:tun(60)})],[dmg(.25,{target:'randomFoe',times:3,flat:tun(70)})],bw());
 card('70456282',BW,'Assault Blackwing - Kunai the Drizzle','spell',1,'common',[dmg(.3),fetch('discard',1,{tag:'Tuner'})],[dmg(.38),fetch('discard',1,{tag:'Tuner'})],bw());
 card('53519297',BW,'Blackboost','spell',0,'uncommon',[{op:'exhaust',n:1,choose:true,filter:{tag:'Tuner'}},draw(2)],[{op:'exhaust',n:1,choose:true,filter:{tag:'Tuner'}},draw(3)]);
 relic('bw-boost',{unlock:3,name:'Blackwing - Gofu the Vague Shadow',rarity:'uncommon',pool:[BW],art:9929398,triggers:[{on:'combatStart',ops:[{op:'fetch',from:'draw',n:1,filter:{tag:'Tuner'}}]}],text:'At the start of each duel, put a Tuner from your deck into your hand.'});
 C.heroes[BW].mechanics=[
  {name:'Streak',text:'Blackwings get a bonus when the card played right before them was also a Blackwing; Sirocco, Brisote and Aurora grow with the length of the streak.',cards:['58820853','75498415','52900379','4068622','72714392','91351370']},
  {name:'Black Feather',text:'Take hits and play Feather cards to gain Black Feathers; Black-Winged Dragon, Raptor Wing Strike, Black Thunder and Black Sonic spend or count them.',cards:['9012916','94681654','52833089','72930878','40279770','80254726']},
  {name:'Assault Blackwing',text:'Blackwing Tuners cost 0 and stay in your hand; Silverwind, Armed Wing and the Assault Blackwings count every Tuner you hold.',cards:['33236860','76913983','80773359','23338098','36442179','53519297']}];
 for(const h of [SD,RD,BW]){const H=C.heroes[h];H.deck=H.deck.map(k=>ren[k]||k);for(const m of H.mechanics)m.cards=m.cards.map(k=>ren[k]||k)}
}

// Part 17b: balance after the first sims (boss wins: Black-Winged Dragon 58%, Stardust Dragon 30%, Red Dragon
// Archfiend 30%). New Black-Winged cards deal and block 10% less, new Stardust and Red Dragon Archfiend cards 12% more.
{
 const C=DEFAULT_CONTENT,H={SD:'44508094',RD:'70902743',BW:'9012916'},F={SD:1.12,RD:1.12,BW:.9};
 for(const [k0,h] of [['20932152','SD'],['9742784','SD'],['56286179','SD'],['71971554','SD'],['40348946','SD'],['83295594','SD'],['19642774','SD'],['25148255','SD'],['74860293','SD'],['59771339','SD'],['37993923','SD'],['42810973','SD'],['77075360','SD'],['3429238','SD'],['2322421','SD'],['18013090','SD'],['51855378','SD'],['11069680','SD'],['56410040','SD'],['74892653','SD'],['97792247','SD'],['64880894','SD'],['27196937','SD'],['13556444','SD'],['20590784','SD'],['35129241','SD'],['95403418','SD'],['80244114','SD'],['89181369','SD'],['89474727','SD'],['26268488','SD'],['36521459','SD'],['61257789','SD'],['21879581','SD'],['37675907','SD'],['68431965','SD'],['21123811','SD'],['50954680','SD'],['7841112','SD'],['21159309','SD'],['98143165','SD'],['74741494','SD'],['1003840','SD'],['9753964','RD'],['36857073','RD'],['62242678','RD'],['16172067','RD'],['66141736','RD'],['67030233','RD'],['45815891','RD'],['36407615','RD'],['94664694','RD'],['87614611','RD'],['23002292','RD'],['18634367','RD'],['24566654','RD'],['35537860','RD'],['89127526','RD'],['77087109','RD'],['5780210','RD'],['34761841','RD'],['60832978','RD'],['40583194','RD'],['40159926','RD'],['77360173','RD'],['21142671','RD'],['45313993','RD'],['23008320','RD'],['8559524','RD'],['15576074','RD'],['59593925','RD'],['41197012','RD'],['79418153','RD'],['28601770','RD'],['94283662','RD'],['97803170','RD'],['42956963','RD'],['29603180','RD'],['70780151','RD'],['28423537','RD'],['31053337','BW'],['16516630','BW'],['52900379','BW'],['88305978','BW'],['58131925','BW'],['78564023','BW'],['9109991','BW'],['28190303','BW'],['52869807','BW'],['77152542','BW'],['87390067','BW'],['81105204','BW'],['73534250','BW'],['4068622','BW'],['40279770','BW'],['64952266','BW'],['72930878','BW'],['52833089','BW'],['9925982','BW'],['44028461','BW'],['89040386','BW'],['43906884','BW'],['4168871','BW'],['22628574','BW'],['53860621','BW'],['67779172','BW'],['73018302','BW'],['94681654','BW'],['89258906','BW'],['19462747','BW'],['3072808','BW'],['36442179','BW'],['38562933','BW'],['41902352','BW'],['49460512','BW'],['17377751','BW'],['95040215','BW'],['33236860','BW'],['76913983','BW'],['23338098','BW'],['80773359','BW'],['16051717','BW'],['70456282','BW'],['53519297','BW'],]){const hero=H[h],c=C.cards[k0+'-'+hero]||(C.cards[k0]?.pool?.includes(hero)?C.cards[k0]:null);if(!c)continue;
  const walk=ops=>{for(const o of ops||[]){if((o.op==='damage'||o.op==='block')&&o.pct)o.pct=Math.round(o.pct*F[h]*100)/100;if(o.ops)walk(o.ops);if(o.else)walk(o.else)}};walk(c.ops);walk(c.up?.ops)}
}

// Part 18 (user, 2026-12-09: "Go on batch 4"): bigger pools for Galaxy-Eyes Photon Dragon, Dark Rebellion Xyz Dragon
// and Judgment Dragon. Shared Xyz engine: Xyz cards gain Overlay Units (+50 attack damage each); finishers spend them;
// Rank-Up-Magic creates the next, bigger Xyz for free.
{
 const C=DEFAULT_CONTENT,T='target',S='self';
 const dmg=(pct,x={})=>({op:'damage',pct,target:T,...x}),blk=(pct,x={})=>({op:'block',pct,...x});
 const give=(power,n,target=S)=>({op:'apply',power,n,target}),draw=n=>({op:'draw',n}),energy=n=>({op:'energy',n});
 const when=(cond,ops,els)=>({op:'if',cond,ops,...(els?{else:els}:{})});
 const fetch=(from,n,filter,x={})=>({op:'fetch',from,n,...(filter?{filter}:{}),...x}),add=(card,x={})=>({op:'addCard',card,...x});
 const ex={keywords:{exhaust:true}};
 const ren={},card=(id,hero,name,type,cost,rarity,ops,up,x={})=>{let k=id;if(C.cards[k]){k=id+'-'+hero;ren[id]=k;x={art:Number(id),...x}}C.cards[k]={name,type,cost,rarity,pool:[hero],ops,up:{ops:up},...x};return k};
 const relic=(id,x)=>{C.relics[id]=x};
 const per=(p,n,x={})=>({per:p,n,...x}),tags=(t,x={})=>({...x,tags:[...t,...(x.tags||[])]});
 const ou=n=>give('overlay',n),ouN=n=>per('own',n,{power:'overlay'}),spend={op:'removePower',power:'overlay',target:S},xyz=(x={})=>tags(['Xyz'],x);
 const rankUp=(k,x={})=>[add(k,{costZero:true,...x})];

 // ======== Galaxy-Eyes Photon Dragon: Photon energy / Galaxy X / Tachyon Xyz ========
 const GE='93717133',ph=(x={})=>tags(['Photon'],x),en=n=>give('energyUp',n);
 // Photon energy path: store energy for next turn.
 card('98881931',GE,'Photon Advancer','spell',0,'common',[blk(.15),en(1)],[blk(.25),en(1)],ph());
 card('2618045',GE,'Photon Chargeman','spell',1,'common',[{op:'atk',n:400,temp:true},en(1)],[{op:'atk',n:600,temp:true},en(1)],ph());
 card('64145892',GE,'Photon Circle','spell',1,'common',[blk(.45),en(1)],[blk(.55),en(1)],ph());
 card('13492423',GE,'Photon Caesar','spell',2,'uncommon',[dmg(.45),en(1)],[dmg(.55),en(1)],ph());
 card('28990150',GE,'Photon Cerberus','spell',1,'common',[dmg(.3),{op:'removePower',power:'buffs',target:T}],[dmg(.4),{op:'removePower',power:'buffs',target:T}],ph());
 card('80495985',GE,'Photon Sabre Tiger','spell',1,'common',[dmg(.3),fetch('draw',1,{tag:'Photon'})],[dmg(.4),fetch('draw',1,{tag:'Photon'})],ph());
 card('63223260',GE,'Photon Satellite','spell',0,'common',[en(1),draw(1)],[en(1),draw(1)],ph(ex));
 card('9718968',GE,'Photon Slasher','spell',1,'common',[dmg(.35)],[dmg(.45)],ph());
 card('55758589',GE,'Photon Wyvern','spell',2,'uncommon',[{op:'removePower',power:'buffs',target:'foes'},dmg(.3,{target:'foes'})],[{op:'removePower',power:'buffs',target:'foes'},dmg(.38,{target:'foes'})],ph());
 card('38757297',GE,'Photon Leo','spell',1,'common',[draw(2),en(1),{op:'discard',n:1,choose:true}],[draw(2),en(1)],ph());
 card('71233859',GE,'Photon Booster','spell',0,'common',[{op:'atk',n:300,temp:true},draw(1)],[{op:'atk',n:450,temp:true},draw(1)]);
 card('15520842',GE,'Photon Hand','spell',1,'uncommon',[{op:'loseLp',n:500,target:S},en(2),draw(1)],[{op:'loseLp',n:300,target:S},en(2),draw(1)],ex);
 card('29455728',GE,'Twin Photon Lizard','spell',1,'uncommon',[en(2)],[en(2),draw(1)],ph(ex));
 card('35112613',GE,'Kuriphoton','trap',0,'common',[blk(.4)],[blk(.5),en(1)],{trap:{on:'attacked'}});
 // Galaxy X path: X cards and their support.
 card('2530830',GE,'Galaxy-Eyes Cipher Blade Dragon','spell','X','rare',[{op:'removePower',power:'buffs',target:T},dmg(.3,{times:'X',flat:ouN(1)})],[{op:'removePower',power:'buffs',target:T},dmg(.36,{times:'X',flat:ouN(1)})],xyz({unlock:2}));
 card('63956833',GE,'Galaxy Trance','spell',0,'uncommon',[{op:'loseLp',n:600,target:S},energy(2)],[{op:'loseLp',n:400,target:S},energy(2)],ex);
 card('28770951',GE,'Galaxy Cleric','spell',1,'common',[fetch('discard',1,null,{choose:true}),en(1)],[fetch('discard',1,null,{choose:true,costZero:true}),en(1)]);
 card('92362073',GE,'Galaxy Satellite Dragon','spell','X','uncommon',[blk(.1,{flat:per('X',450)}),draw(1)],[blk(.15,{flat:per('X',550)}),draw(1)]);
 card('72044448',GE,'Photon Stream of Destruction','spell','X','uncommon',[dmg(.25,{target:'foes',times:'X'})],[dmg(.3,{target:'foes',times:'X'})]);
 card('3356494',GE,'Galaxy-Eyes Solflare Dragon','spell','X','rare',[dmg(.2,{flat:per('X',300)}),{op:'heal',n:{per:'X',n:200},target:S}],[dmg(.25,{flat:per('X',350)}),{op:'heal',n:{per:'X',n:250},target:S}],{unlock:1});
 card('51589188',GE,'Photon Trident','spell',1,'common',[{op:'atk',n:700,temp:true}],[{op:'atk',n:1000,temp:true}],ex);
 card('89789152',GE,'Tachyon Spiral Galaxy','trap',1,'uncommon',[blk(.3),en(2)],[blk(.4),en(2)],{trap:{on:'attacked',negate:true}});
 card('42925441',GE,'Photon Change','spell',1,'common',[fetch('draw',1,{type:'spell'},{choose:true}),en(1)],[fetch('draw',1,{type:'spell'},{choose:true,costZero:true}),en(1)],ex);
 // Tachyon Xyz path: Overlay Units and Rank-Up.
 const neoT=card('68396121',GE,'Number C107: Neo Galaxy-Eyes Tachyon Dragon','spell',3,'special',[{op:'removePower',power:'buffs',target:'foes'},dmg(.5,{target:'foes',flat:ouN(150)}),spend],[{op:'removePower',power:'buffs',target:'foes'},dmg(.6,{target:'foes',flat:ouN(180)}),spend],xyz(ex));
 const darkM=card('58820923',GE,'Number 95: Galaxy-Eyes Dark Matter Dragon','spell',3,'special',[dmg(.7,{flat:ouN(200)}),spend],[dmg(.85,{flat:ouN(240)}),spend],xyz(ex));
 card('8165596',GE,'Number 90: Galaxy-Eyes Photon Lord','spell',2,'uncommon',[blk(.4),ou(2)],[blk(.5),ou(3)],xyz());
 card('63767246',GE,'Number 38: Hope Harbinger Dragon Titanic Galaxy','spell',2,'rare',[dmg(.4),ou(2),draw(1)],[dmg(.5),ou(3),draw(1)],xyz({unlock:2}));
 card('12632096',GE,'Neo Galaxy-Eyes Cipher Dragon','spell',3,'rare',[dmg(.55,{flat:ouN(160)}),spend],[dmg(.65,{flat:ouN(190)}),spend],xyz({unlock:3}));
 card('40390147',GE,'Starliege Lord Galaxion','spell',1,'common',[dmg(.2),ou(1),fetch('draw',1,{tag:'Photon'})],[dmg(.28),ou(1),fetch('draw',1,{tag:'Photon'})],xyz());
 card('16643334',GE,'Starliege Photon Blast Dragon','spell',2,'common',[dmg(.4),ou(1)],[dmg(.5),ou(2)],xyz());
 card('92661479',GE,'Photon Strike Bounzer','spell',2,'uncommon',[dmg(.35),ou(1),give('weak',1,T)],[dmg(.45),ou(2),give('weak',1,T)],xyz());
 card('28150174',GE,'Photon Papilloperative','spell',1,'common',[ou(2),blk(.2)],[ou(2),blk(.3)],xyz());
 card('66523544',GE,'Superdimensional Robot Galaxy Destroyer','spell',3,'rare',[{op:'removePower',power:'buffs',target:'foes'},dmg(.45,{target:'foes',flat:ouN(100)})],[{op:'removePower',power:'buffs',target:'foes'},dmg(.55,{target:'foes',flat:ouN(120)})],xyz({unlock:4}));
 card('48333324',GE,'Rank-Up-Magic Numeron Force','spell',1,'rare',rankUp(neoT),rankUp(neoT,{up:true}),{...ex,unlock:1});
 card('94220427',GE,'Rank-Up-Magic Argent Chaos Force','spell',1,'uncommon',rankUp(darkM),rankUp(darkM,{up:true}),ex);
 card('82162616',GE,'Eternal Galaxy','trap',1,'uncommon',[blk(.3),ou(2)],[blk(.4),ou(3)],{trap:{on:'attacked'}});
 card('59650656',GE,'Tachyon Chaos Hole','trap',2,'uncommon',[blk(.3),dmg(.25,{target:'foes',flat:ouN(80)})],[blk(.4),dmg(.3,{target:'foes',flat:ouN(100)})],{trap:{on:'attacked',negate:true}});
 relic('ge-orbital',{unlock:3,name:'Orbital 7',rarity:'uncommon',pool:[GE],art:71071546,triggers:[{on:'combatStart',ops:[give('overlay',2)]}],text:'At the start of each duel, gain 2 Overlay Units.'});
 C.heroes[GE].mechanics=[
  {name:'Photon energy',text:'Photon cards store energy for next turn with Energized; Full Armor Photon Dragon, Photon Hand and Twin Photon Lizard give even more.',cards:['39030163','17418744','15520842','29455728','98881931','13492423']},
  {name:'Galaxy X',text:'Pour that energy into X cards: Tachyon Dragon, Neo Galaxy-Eyes, Cipher Blade, Solflare and Photon Stream of Destruction scale with every energy spent.',cards:['88177324','39272762','2530830','3356494','72044448','31801517']},
  {name:'Tachyon Xyz',text:'Xyz cards gain Overlay Units (each adds 50 attack damage). Rank-Up-Magic creates Neo Galaxy-Eyes Tachyon or Dark Matter Dragon for free; they and Neo Cipher spend every unit for a huge hit.',cards:['8165596','63767246','48333324','94220427','12632096','82162616']}];

 // ======== Dark Rebellion Xyz Dragon: Set traps / Rebellion / Raidraptor ========
 const DR='16195942',pk=(x={})=>tags(['Phantom Knights'],x),rr=(x={})=>tags(['Raidraptor'],x),trapN=n=>per('traps',n);
 // Set traps path: Phantom Knights that count your Set traps.
 card('24212820',DR,'The Phantom Knights of Dark Gauntlets','trap',1,'common',[blk(.4,{flat:trapN(100)})],[blk(.5,{flat:trapN(120)})],pk({trap:{on:'attacked'}}));
 card('36247316',DR,'The Phantom Knights of Lost Vambrace','trap',1,'common',[{op:'atk',n:-300,target:'attacker'},dmg(.3,{target:'attacker'})],[{op:'atk',n:-400,target:'attacker'},dmg(.4,{target:'attacker'})],pk({trap:{on:'attacked'}}));
 card('9336190',DR,'The Phantom Knights of Mist Claws','trap',1,'common',[blk(.3),fetch('discard',1,{tag:'Phantom Knights'})],[blk(.4),fetch('discard',1,{tag:'Phantom Knights'})],pk({trap:{on:'attacked'}}));
 card('77462146',DR,'The Phantom Knights of Shadow Veil','trap',1,'common',[blk(.45),give('weak',1,'attacker')],[blk(.55),give('weak',1,'attacker')],pk({trap:{on:'attacked'}}));
 card('51606429',DR,'The Phantom Knights of Tomb Shield','trap',1,'uncommon',[blk(.3),draw(1)],[blk(.4),draw(1)],pk({trap:{on:'attacked',negate:true}}));
 card('12219047',DR,'The Phantom Knights of Cursed Javelin','spell',1,'common',[{op:'atk',n:-300,target:T},dmg(.3),ou(1)],[{op:'atk',n:-400,target:T},dmg(.38),ou(1)],xyz(pk()));
 card('98153934',DR,'Phantom Knights\' Spear','spell',1,'uncommon',[dmg(.2,{target:'foes',flat:trapN(120)})],[dmg(.25,{target:'foes',flat:trapN(150)})]);
 card('42160203',DR,'Supreme King Dragon Dark Rebellion','spell',2,'uncommon',[{op:'atk',n:-300,target:T},dmg(.4,{flat:trapN(150)})],[{op:'atk',n:-400,target:T},dmg(.5,{flat:trapN(180)})],xyz());
 // Rebellion path: drain enemy ATK and turn it into damage.
 card('87567063',DR,'Rebellion','spell',1,'uncommon',[{op:'atk',n:-500,target:T},{op:'atk',n:300,temp:true}],[{op:'atk',n:-700,target:T},{op:'atk',n:400,temp:true}],ex);
 card('50501121',DR,'Darklord Rebellion','trap',1,'uncommon',[{op:'atk',n:-400,target:'attacker'},blk(.3)],[{op:'atk',n:-500,target:'attacker'},blk(.4)],{trap:{on:'attacked',negate:true}});
 card('74852810',DR,'Overlay Capture','spell',1,'common',[{op:'atk',n:-300,target:T},ou(2)],[{op:'atk',n:-400,target:T},ou(3)]);
 card('81816475',DR,'Overlay Eater','spell',0,'common',[ou(1),draw(1)],[ou(2),draw(1)],ex);
 card('59644958',DR,'Overlay Owl','spell',1,'common',[{op:'removePower',power:'buffs',target:T},give('weak',1,T),ou(1)],[{op:'removePower',power:'buffs',target:T},give('weak',2,T),ou(1)]);
 card('75214390',DR,'Overlay Booster','spell',1,'common',[dmg(.35),ou(1)],[dmg(.45),ou(1)]);
 card('39229392',DR,'Overlay Sentinel','spell',1,'common',[blk(.4),ou(1)],[blk(.5),ou(1)]);
 card('27068117',DR,'Overlay Regen','spell',0,'common',[ou(2)],[ou(3)]);
 card('97738431',DR,'Numbers Overlay Boost','trap',1,'uncommon',[blk(.3),ou(3)],[blk(.4),ou(4)],{trap:{on:'attacked'}});
 // Raidraptor path: Rank-Up chains.
 const satC=card('23603403',DR,'Raidraptor - Satellite Cannon Falcon','spell',3,'special',[{op:'atk',n:-500,target:'foes'},dmg(.5,{target:'foes',flat:ouN(150)}),spend],[{op:'atk',n:-600,target:'foes'},dmg(.6,{target:'foes',flat:ouN(180)}),spend],xyz(rr(ex)));
 const ultF=card('86221741',DR,'Raidraptor - Ultimate Falcon','spell',3,'special',[{op:'removePower',power:'buffs',target:'foes'},dmg(.6,{flat:ouN(200)}),spend],[{op:'removePower',power:'buffs',target:'foes'},dmg(.75,{flat:ouN(240)}),spend],xyz(rr(ex)));
 const revF=card('81927732',DR,'Raidraptor - Revolution Falcon','spell',2,'special',[dmg(.55,{flat:ouN(120)}),spend],[dmg(.65,{flat:ouN(150)}),spend],xyz(rr(ex)));
 card('73887236',DR,'Raidraptor - Rise Falcon','spell',1,'uncommon',[dmg(.2,{target:'foes'}),ou(1)],[dmg(.25,{target:'foes'}),ou(2)],xyz(rr()));
 card('73347079',DR,'Raidraptor - Force Strix','spell',1,'common',[blk(.35),ou(1),fetch('draw',1,{tag:'Raidraptor'})],[blk(.45),ou(1),fetch('draw',1,{tag:'Raidraptor'})],xyz(rr()));
 card('96592102',DR,'Raidraptor - Blade Burner Falcon','spell',1,'common',[dmg(.3),when({is:'lpBelow',who:'self',pct:.5},[dmg(.3)])],[dmg(.4),when({is:'lpBelow',who:'self',pct:.5},[dmg(.35)])],xyz(rr()));
 card('15092394',DR,'Raidraptor - Stranger Falcon','spell',2,'uncommon',[dmg(.45),ou(1)],[dmg(.55),ou(2)],xyz(rr()));
 card('5929801',DR,'Raidraptor - Fuzzy Lanius','spell',0,'common',[fetch('draw',1,{tag:'Raidraptor'})],[fetch('draw',1,{tag:'Raidraptor'}),ou(1)],rr(ex));
 card('60950180',DR,'Raidraptor - Sharp Lanius','spell',1,'common',[dmg(.3),ou(1)],[dmg(.4),ou(1)],rr());
 card('83236601',DR,'Raidraptor - Tribute Lanius','spell',1,'common',[{op:'mill',n:2},dmg(.3)],[{op:'mill',n:2},dmg(.4)],rr());
 card('53251824',DR,'Raidraptor - Vanishing Lanius','spell',0,'common',[blk(.2),ou(1)],[blk(.3),ou(1)],rr());
 card('10194329',DR,'Raidraptor - Avenge Vulture','trap',1,'common',[blk(.3),ou(2)],[blk(.4),ou(2)],rr({trap:{on:'damaged'}}));
 card('60508057',DR,'Raidraptor - Napalm Dragonius','spell',1,'common',[{op:'loseLp',n:600,target:T},ou(1)],[{op:'loseLp',n:800,target:T},ou(1)],rr());
 card('8559793',DR,'Raidraptor - Nest','spell',1,'common',[fetch('draw',2,{tag:'Raidraptor'})],[fetch('draw',2,{tag:'Raidraptor'}),ou(1)],ex);
 card('41201386',DR,'Rank-Up-Magic Raid Force','spell',1,'uncommon',rankUp(revF),rankUp(revF,{up:true}),ex);
 card('43476205',DR,'Rank-Up-Magic Revolution Force','spell',1,'rare',rankUp(satC),rankUp(satC,{up:true}),{...ex,unlock:2});
 card('58988903',DR,'Rank-Up-Magic Skip Force','spell',2,'rare',rankUp(ultF),rankUp(ultF,{up:true}),{...ex,unlock:3});
 card('47660516',DR,'Rank-Up-Magic Barian\'s Force','spell',1,'uncommon',[ou(3),draw(1)],[ou(4),draw(1)],ex);
 relic('dr-replica',{unlock:3,name:'Raidraptor Replica',rarity:'uncommon',pool:[DR],art:54423935,triggers:[{on:'trapTriggered',ops:[give('overlay',1)]}],text:'Whenever one of your traps is triggered, gain 1 Overlay Unit.'});
 C.heroes[DR].mechanics=[
  {name:'Set traps',text:'Phantom Knights count your Set traps: Ragged Gloves, Break Sword, Spear and Supreme King Dark Rebellion hit harder for each; Rank-Up-Magic Launch hits whenever a trap triggers.',cards:['63821877','62709239','98153934','42160203','3298689','24212820']},
  {name:'Rebellion',text:'Drain enemy ATK with Dark Rebellion, Dark Requiem, Cursed Javelin and Rebellion while Overlay cards pile up units for your attacks.',cards:['dr-treason','1621413','95685352','87567063','12219047','74852810']},
  {name:'Raidraptor',text:'Raidraptors gain Overlay Units; Rank-Up-Magic Raid, Revolution and Skip Force create Revolution, Satellite Cannon and Ultimate Falcon for free, which spend every unit.',cards:['73887236','41201386','43476205','58988903','73347079','8559793']}];

 // ======== Judgment Dragon: Mill / Twilightsworn / Graveyard ========
 const JD='57774843',ls=(x={})=>tags(['Lightsworn'],x),mill=n=>({op:'mill',n}),mil=n=>per('milled',n),ban=n=>per('exhaust',n),gy=n=>per('discard',n);
 // Mill path: more Lightsworn that mill and grow with it.
 card('7183277',JD,'Aurkus, Lightsworn Druid','spell',1,'common',[blk(.3),give('artifact',1),mill(2)],[blk(.4),give('artifact',1),mill(2)],ls());
 card('73176465',JD,'Felis, Lightsworn Archer','spell',1,'common',[dmg(.3),mill(3)],[dmg(.4),mill(3)],ls({onDiscard:[{op:'damage',pct:.3,target:'randomFoe'}]}));
 card('83725008',JD,'Jenis, Lightsworn Mender','spell',1,'common',[{op:'heal',n:200,target:S},blk(.25),mill(2)],[{op:'heal',n:300,target:S},blk(.3),mill(2)],ls());
 card('38815069',JD,'Rinyan, Lightsworn Rogue','spell',0,'common',[fetch('discard',1,{tag:'Lightsworn'})],[fetch('discard',1,{tag:'Lightsworn'}),mill(1)],ls());
 card('2420921',JD,'Shire, Lightsworn Spirit','spell',1,'common',[dmg(.2,{flat:per('graveTag',60,{tag:'Lightsworn'})})],[dmg(.25,{flat:per('graveTag',75,{tag:'Lightsworn'})})],ls());
 card('36099620',JD,'Realm of Light','power',1,'uncommon',[give('lightsworn',100)],[give('lightsworn',150)]);
 card('52665542',JD,'Lightsworn Sanctuary','spell',0,'common',[{op:'discard',n:1,choose:true},draw(1),mill(2)],[draw(1),mill(2)]);
 card('35577420',JD,'Light Spiral','power',1,'uncommon',[give('dmgUp',50),mill(3)],[give('dmgUp',80),mill(3)]);
 card('66194206',JD,'Lightsworn Judgment','spell',1,'rare',[mill(5),dmg(.2,{target:'foes',flat:mil(25)})],[mill(5),dmg(.25,{target:'foes',flat:mil(30)})],{unlock:2});
 card('41659072',JD,'Judgment, the Dragon of Heaven','spell',3,'rare',[{op:'removePower',power:'buffs',target:'foes'},dmg(.4,{target:'foes',flat:mil(40)})],[{op:'removePower',power:'buffs',target:'foes'},dmg(.5,{target:'foes',flat:mil(50)})],{unlock:3});
 card('22201234',JD,'Lightsworn Barrier','trap',1,'common',[blk(.35),mill(2)],[blk(.45),mill(2)],{trap:{on:'attacked',negate:true}});
 card('30100551',JD,'Minerva, the Exalted Lightsworn','spell',2,'uncommon',[mill(3),draw(2)],[mill(4),draw(2),blk(.2)],ls());
 // Twilightsworn path: banish your Graveyard for power.
 const banGy=n=>({op:'fetch',from:'discard',n,filter:{tag:'Lightsworn'}});
 card('84673417',JD,'Jain, Twilightsworn General','spell',2,'uncommon',[dmg(.45,{flat:ban(80)})],[dmg(.55,{flat:ban(100)})],ls({tags:['Twilightsworn']}));
 card('56166150',JD,'Lumina, Twilightsworn Shaman','spell',1,'common',[{op:'exhaust',n:1,choose:true},fetch('discard',1,{tag:'Lightsworn'},{choose:true})],[{op:'exhaust',n:1,choose:true},fetch('discard',1,{tag:'Lightsworn'},{choose:true,costZero:true})],ls({tags:['Twilightsworn']}));
 card('10071151',JD,'Lyla, Twilightsworn Enchantress','spell',1,'common',[{op:'removePower',power:'buffs',target:T},dmg(.25,{flat:ban(50)})],[{op:'removePower',power:'buffs',target:T},dmg(.32,{flat:ban(60)})],ls({tags:['Twilightsworn']}));
 card('83550869',JD,'Ryko, Twilightsworn Fighter','spell',1,'common',[dmg(.3),{op:'exhaust',n:1,choose:true},draw(1)],[dmg(.4),{op:'exhaust',n:1,choose:true},draw(1)],ls({tags:['Twilightsworn']}));
 card('83747250',JD,'Twilight Cloth','trap',1,'uncommon',[blk(.3,{flat:ban(60)})],[blk(.4,{flat:ban(75)})],{trap:{on:'attacked'}});
 card('57348141',JD,'Twilight Eraser','spell',2,'uncommon',[stripFoes(),dmg(.3,{target:'foes',flat:ban(60)})],[stripFoes(),dmg(.38,{target:'foes',flat:ban(75)})],ex);
 card('19959563',JD,'Punishment Dragon','spell',3,'rare',[dmg(.6,{flat:ban(120)})],[dmg(.72,{flat:ban(150)})],{unlock:1});
 card('60431417',JD,'Twilight Twin Dragons','spell',1,'rare',[add('ls-judgment',{costZero:true})],[add('ls-judgment',{costZero:true,up:true})],{...ex,unlock:4});
 card('24037702',JD,'March of the Dark Brigade','spell',1,'uncommon',[{op:'exhaust',n:2,choose:true},draw(2),energy(1)],[{op:'exhaust',n:1,choose:true},draw(2),energy(1)]);
 // Graveyard path: a big Graveyard as fuel.
 card('16255442',JD,'Beckoning Light','spell',2,'uncommon',[{op:'discardHand'},fetch('discard',4,{tag:'Lightsworn'})],[{op:'discardHand'},fetch('discard',5,{tag:'Lightsworn'})],ex);
 card('61962135',JD,'Glorious Illusion','trap',1,'common',[blk(.3),fetch('discard',1,{tag:'Lightsworn'},{costZero:true})],[blk(.4),fetch('discard',1,{tag:'Lightsworn'},{costZero:true})],{trap:{on:'attacked'}});
 card('44586426',JD,'Batteryman Solar','spell',1,'common',[mill(2),dmg(.2,{flat:gy(25)})],[mill(2),dmg(.25,{flat:gy(30)})]);
 card('91345518',JD,'The Agent of Judgment - Saturn','spell',2,'uncommon',[dmg(.3,{target:'foes',flat:gy(30)})],[dmg(.38,{target:'foes',flat:gy(35)})]);
 card('67443336',JD,'Balance of Judgment','spell',1,'uncommon',[draw(2),when({is:'handSize',max:4},[draw(1)])],[draw(2),when({is:'handSize',max:5},[draw(1)])]);
 card('44472639',JD,'Solar Ray','trap',1,'common',[dmg(.2,{target:'attacker',flat:per('graveTag',60,{tag:'Lightsworn'})})],[dmg(.25,{target:'attacker',flat:per('graveTag',75,{tag:'Lightsworn'})})],{trap:{on:'attacked'}});
 card('33911264',JD,'Solar Wind Jammer','spell',1,'common',[blk(.45)],[blk(.55)]);
 relic('jd-realm',{unlock:3,name:'Realm of Light',rarity:'uncommon',pool:[JD],art:36099620,triggers:[{on:'milled',ops:[{op:'block',flat:60}]}],text:'Whenever cards are sent from your deck to the Graveyard, gain 60 block.'});
 C.heroes[JD].mechanics=[
  {name:'Lightsworn mill',text:'Lightsworn cards send your own deck to the Graveyard; Wulf, Michael, Lightsworn Judgment and Judgment, the Dragon of Heaven grow with every card milled this duel.',cards:['59019082','58996430','4779823','66194206','41659072','36099620']},
  {name:'Twilightsworn',text:'Banish cards for value: Twilightsworn Jain, Lyla, Twilight Eraser and Punishment Dragon hit harder for every banished card.',cards:['84673417','10071151','57348141','19959563','56166150','24037702']},
  {name:'Graveyard',text:'A big Graveyard is fuel: Beckoning Light returns Lightsworn, Shire and Solar Ray count them, Saturn hits all enemies per card in it.',cards:['16255442','2420921','44472639','91345518','61962135','ls-judgment']}];
 function stripFoes(){return {op:'multiplyBlock',x:0,target:'foes'}}
 for(const h of [GE,DR,JD]){const H=C.heroes[h];H.deck=H.deck.map(k=>ren[k]||k);for(const m of H.mechanics)m.cards=m.cards.map(k=>ren[k]||k)}
}

// Part 18b: balance after the first sims (boss wins: Dark Rebellion 72%, Judgment Dragon 48%, Galaxy-Eyes 47%).
// New Dark Rebellion cards deal and block 20% less, and Dark Rebellion starts with 7000 LP instead of 8000.
{
 const C=DEFAULT_CONTENT,hero='16195942';C.heroes[hero].lp=7000;
 for(const k0 of ['24212820','36247316','9336190','77462146','51606429','12219047','98153934','42160203','87567063','50501121','74852810','81816475','59644958','75214390','39229392','27068117','97738431','23603403','86221741','81927732','73887236','73347079','96592102','15092394','5929801','60950180','83236601','53251824','10194329','60508057','8559793','41201386','43476205','58988903','47660516',]){const c=C.cards[k0+'-'+hero]||(C.cards[k0]?.pool?.includes(hero)?C.cards[k0]:null);if(!c)continue;
  const walk=ops=>{for(const o of ops||[]){if((o.op==='damage'||o.op==='block')&&o.pct)o.pct=Math.round(o.pct*.8*100)/100;if(o.ops)walk(o.ops);if(o.else)walk(o.else)}};walk(c.ops);walk(c.up?.ops)}
}

// Part 19 (user, 2026-12-09: "Go to batch 5"): bigger pools for Odd-Eyes Pendulum Dragon, Great Shogun Shien and
// Super Vehicroid Jumbo Drill, each with three paths built on their existing mechanics.
{
 const C=DEFAULT_CONTENT,T='target',S='self';
 const dmg=(pct,x={})=>({op:'damage',pct,target:T,...x}),blk=(pct,x={})=>({op:'block',pct,...x});
 const give=(power,n,target=S)=>({op:'apply',power,n,target}),draw=n=>({op:'draw',n}),energy=n=>({op:'energy',n});
 const when=(cond,ops,els)=>({op:'if',cond,ops,...(els?{else:els}:{})});
 const fetch=(from,n,filter,x={})=>({op:'fetch',from,n,...(filter?{filter}:{}),...x}),add=(card,x={})=>({op:'addCard',card,...x});
 const rand=(tag,n=1,x={})=>({op:'randomCard',n,filter:{tag},costZero:true,...x});
 const ex={keywords:{exhaust:true}},coins=n=>({op:'coins',n}),heal=n=>({op:'heal',n,target:S});
 const ren={},card=(id,hero,name,type,cost,rarity,ops,up,x={})=>{let k=id;if(C.cards[k]){k=id+'-'+hero;ren[id]=k;x={art:Number(id),...x}}C.cards[k]={name,type,cost,rarity,pool:[hero],ops,up:{ops:up},...x};return k};
 const relic=(id,x)=>{C.relics[id]=x};
 const per=(p,n,x={})=>({per:p,n,...x}),tags=(t,x={})=>({...x,tags:[...t,...(x.tags||[])]});

 // ======== Odd-Eyes Pendulum Dragon: Pendulum swing / Performapal show / Odd-Eyes ========
 const OE='16178681',pm=(x={})=>tags(['Performapal'],x),oe=(x={})=>tags(['Odd-Eyes'],x),pen=(x={})=>tags(['Pendulum'],x),gy=n=>per('discard',n),hits=n=>per('hitsThisTurn',n);
 const swing=[{op:'damage',pct:.2,target:'randomFoe'}];
 // Pendulum swing path: Magicians and Pendulum spells that come back from the Graveyard.
 card('76794549',OE,'Astrograph Sorcerer','spell',2,'rare',[dmg(.4),fetch('discard',2,null,{choose:true})],[dmg(.5),fetch('discard',2,null,{choose:true})],pen({unlock:2}));
 card('12289247',OE,'Chronograph Sorcerer','spell',1,'uncommon',[blk(.3),fetch('discard',1,null,{choose:true})],[blk(.4),fetch('discard',1,null,{choose:true,costZero:true})],pen());
 card('75672051',OE,'Black Fang Magician','spell',1,'common',[dmg(.3),give('weak',1,T)],[dmg(.4),give('weak',1,T)],pen({onDiscard:swing}));
 card('49684352',OE,'Double Iris Magician','spell',1,'common',[dmg(.2,{times:2})],[dmg(.26,{times:2})],pen({onDiscard:swing}));
 card('45667991',OE,'Dragoncaller Magician','spell',1,'common',[fetch('draw',1,{tag:'Odd-Eyes'}),blk(.15)],[fetch('draw',1,{tag:'Odd-Eyes'}),blk(.25)],pen());
 card('51531505',OE,'Dragonpit Magician','spell',1,'uncommon',[{op:'discard',n:1,choose:true},{op:'removePower',power:'buffs',target:T},dmg(.35)],[{op:'discard',n:1,choose:true},{op:'removePower',power:'buffs',target:T},dmg(.45)],pen({onDiscard:swing}));
 card('15146890',OE,'Dragonpulse Magician','spell',0,'common',[{op:'discard',n:1,choose:true},draw(2)],[{op:'discard',n:1,choose:true},draw(2),blk(.1)],pen());
 card('88935103',OE,'Nobledragon Magician','spell',0,'uncommon',[fetch('discard',1,{tag:'Odd-Eyes'})],[fetch('discard',1,{tag:'Odd-Eyes'},{costZero:true})],pen(ex));
 card('14920218',OE,'Oafdragon Magician','spell',1,'common',[blk(.35),fetch('discard',1,{tag:'Pendulum'})],[blk(.45),fetch('discard',1,{tag:'Pendulum'})],pen());
 card('73941492',OE,'Harmonizing Magician','spell',0,'common',[{op:'atk',n:300,temp:true}],[{op:'atk',n:450,temp:true}],pen({onDiscard:[draw(1)]}));
 card('88757791',OE,'Dharma-Eye Magician','spell',1,'common',[blk(.4)],[blk(.5)],pen({onDiscard:[{op:'block',pct:.2}]}));
 card('37469904',OE,'Duelist Alliance','spell',0,'common',[fetch('draw',1,{tag:'Pendulum'}),draw(1)],[fetch('draw',1,{tag:'Pendulum'}),draw(1)],ex);
 card('74926274',OE,'Pendulum Rising','spell',1,'uncommon',[{op:'discard',n:1,choose:true},fetch('discard',2,{tag:'Pendulum'},{choose:true})],[{op:'discard',n:1,choose:true},fetch('discard',2,{tag:'Pendulum'},{choose:true,costZero:true})],ex);
 card('77826734',OE,'Pendulum Reborn','trap',1,'uncommon',[blk(.3),fetch('discard',1,{tag:'Pendulum'},{costZero:true})],[blk(.4),fetch('discard',1,{tag:'Pendulum'},{costZero:true})],{trap:{on:'attacked'}});
 card('42378577',OE,'Pendulum Switch','trap',0,'common',[blk(.25),draw(1)],[blk(.35),draw(1)],{trap:{on:'attacked'}});
 card('96598015',OE,'Pot of Riches','spell',1,'uncommon',[draw(2),fetch('discard',1,{tag:'Pendulum'})],[draw(3),fetch('discard',1,{tag:'Pendulum'})],ex);
 card('83461421',OE,'Pendulum Storm','spell',2,'rare',[{op:'removePower',power:'buffs',target:'foes'},dmg(.25,{target:'foes',flat:gy(25)})],[{op:'removePower',power:'buffs',target:'foes'},dmg(.32,{target:'foes',flat:gy(30)})],{unlock:3});
 // Performapal show path: coins, heals and a crowd that grows.
 card('9000988',OE,'Performapal Coin Dragon','spell',1,'common',[dmg(.3),coins(8)],[dmg(.4),coins(10)],pm());
 card('17857780',OE,'Performapal Cheermole','spell',0,'common',[{op:'atk',n:200,temp:true},coins(3)],[{op:'atk',n:300,temp:true},coins(4)],pm());
 card('58092907',OE,'Performapal Celestial Magician','spell',1,'uncommon',[dmg(.25,{flat:per('tagged',120,{tag:'Performapal'})})],[dmg(.32,{flat:per('tagged',150,{tag:'Performapal'})})],pm(pen()));
 card('340002',OE,'Performapal Elephammer','spell',2,'uncommon',[dmg(.5),when({is:'holding',tag:'Performapal',min:2},[dmg(.2)])],[dmg(.6),when({is:'holding',tag:'Performapal',min:2},[dmg(.25)])],pm());
 card('64207696',OE,'Performapal Gold Fang','spell',1,'common',[dmg(.3),{op:'atk',n:200,temp:true}],[dmg(.4),{op:'atk',n:300,temp:true}],pm(pen()));
 card('9106362',OE,'Performapal Gongato','trap',0,'common',[blk(.35),coins(3)],[blk(.45),coins(4)],pm({trap:{on:'attacked'}}));
 card('67808837',OE,'Performapal King Bear','spell',2,'common',[dmg(.55)],[dmg(.68)],pm(pen()));
 card('69181753',OE,'Performapal Kuribohble','trap',0,'common',[blk(.3),draw(1)],[blk(.4),draw(1)],pm({trap:{on:'attacked',negate:true}}));
 card('44944304',OE,'Performapal Laugh Maker','spell',2,'rare',[dmg(.4,{flat:per('tagged',150,{tag:'Performapal'})}),heal(300)],[dmg(.5,{flat:per('tagged',180,{tag:'Performapal'})}),heal(400)],pm({unlock:1}));
 card('73130445',OE,'Performapal Lizardraw','spell',0,'common',[draw(1),coins(3)],[draw(1),coins(5),blk(.1)],pm());
 card('47075569',OE,'Performapal Pendulum Sorcerer','spell',1,'uncommon',[fetch('draw',2,{tag:'Performapal'})],[fetch('draw',2,{tag:'Performapal'}),blk(.15)],pm(pen(ex)));
 card('71863024',OE,'Performapal Radish Horse','spell',1,'common',[{op:'atk',n:-300,target:T},blk(.25)],[{op:'atk',n:-400,target:T},blk(.35)],pm());
 card('11481610',OE,'Performapal Popperup','spell',0,'common',[{op:'discard',n:2,choose:true},draw(2)],[{op:'discard',n:1,choose:true},draw(2)],pm());
 card('55553602',OE,'Performapal Dramatic Theater','power',1,'uncommon',[give('dmgUp',80),coins(5)],[give('dmgUp',120),coins(5)]);
 card('46066477',OE,'Performance Hurricane','spell',2,'uncommon',[{op:'removePower',power:'buffs',target:'foes'},{op:'multiplyBlock',x:0,target:'foes'},dmg(.25,{target:'foes'})],[{op:'removePower',power:'buffs',target:'foes'},{op:'multiplyBlock',x:0,target:'foes'},dmg(.32,{target:'foes'})]);
 card('36415522',OE,'Performapal Pinch Helper','trap',1,'common',[blk(.4),heal(200)],[blk(.5),heal(300)],{trap:{on:'attacked',negate:true}});
 // Odd-Eyes path: multi-hit dragons and Odd-Eyes Fusion.
 const fus=(id,name,ops,up,x={})=>card(id,OE,name,'spell',2,'special',ops,up,oe(tags(['Odd-Eyes Fusion'],{...ex,...x})));
 fus('53262004','Odd-Eyes Vortex Dragon',[{op:'removePower',power:'buffs',target:T},dmg(.3,{times:2})],[{op:'removePower',power:'buffs',target:T},dmg(.38,{times:2})]);
 fus('72378329','Beast-Eyes Pendulum Dragon',[dmg(.5),dmg(.25,{target:'foes'})],[dmg(.6),dmg(.32,{target:'foes'})]);
 fus('88305705','Brave-Eyes Pendulum Dragon',[{op:'atk',n:-500,target:'foes'},dmg(.4)],[{op:'atk',n:-600,target:'foes'},dmg(.5)]);
 fus('65029288','Performapal Odd-Eyes Metal Claw',[dmg(.25,{times:3})],[dmg(.3,{times:3})]);
 card('48144509',OE,'Odd-Eyes Fusion','spell',1,'uncommon',[rand('Odd-Eyes Fusion')],[rand('Odd-Eyes Fusion',1,{up:true})],ex);
 card('53025096',OE,'Odd-Eyes Dragon','spell',2,'common',[dmg(.5),when({is:'killed'},[draw(1)])],[dmg(.6),when({is:'killed'},[draw(1)])],oe());
 card('14105623',OE,'Odd-Eyes Arc Pendulum Dragon','spell',2,'uncommon',[dmg(.3,{times:2}),fetch('discard',1,{tag:'Odd-Eyes'})],[dmg(.36,{times:2}),fetch('discard',1,{tag:'Odd-Eyes'})],oe(pen()));
 card('61391302',OE,'Odd-Eyes Advance Dragon','spell',3,'rare',[dmg(.7,{flat:hits(150)})],[dmg(.85,{flat:hits(180)})],oe({unlock:2}));
 card('83347294',OE,'Odd-Eyes Lancer Dragon','spell',2,'common',[dmg(.45,{pierce:true})],[dmg(.55,{pierce:true})],oe());
 card('67754901',OE,'Odd-Eyes Mirage Dragon','spell',0,'common',[dmg(.12,{times:2})],[dmg(.16,{times:2})],oe(pen()));
 card('21250202',OE,'Odd-Eyes Persona Dragon','spell',1,'common',[dmg(.2,{times:2}),{op:'removePower',power:'buffs',target:T}],[dmg(.25,{times:2}),{op:'removePower',power:'buffs',target:T}],oe(pen()));
 card('21770839',OE,'Odd-Eyes Phantasma Dragon','spell',2,'uncommon',[dmg(.25,{times:2,flat:hits(60)})],[dmg(.3,{times:2,flat:hits(80)})],oe(pen()));
 card('93149655',OE,'Odd-Eyes Phantom Dragon','spell',2,'uncommon',[dmg(.4,{flat:hits(120)})],[dmg(.5,{flat:hits(150)})],oe(pen()));
 card('19221310',OE,'Odd-Eyes Saber Dragon','spell',2,'rare',[dmg(.3,{times:3})],[dmg(.36,{times:3})],oe({unlock:1}));
 card('85497611',OE,'Odd-Eyes Wizard Dragon','spell',1,'common',[dmg(.3),blk(.2)],[dmg(.4),blk(.25)],oe());
 card('23851033',OE,'Odd-Eyes Gravity Dragon','spell',3,'rare',[{op:'removePower',power:'buffs',target:'foes'},dmg(.25,{target:'foes',times:2})],[{op:'removePower',power:'buffs',target:'foes'},dmg(.3,{target:'foes',times:2})],oe({unlock:4}));
 card('16494704',OE,'Odd-Eyes Advent','spell',1,'uncommon',[fetch('draw',2,{tag:'Odd-Eyes'},{choose:true})],[fetch('draw',2,{tag:'Odd-Eyes'},{choose:true,costZero:true})],ex);
 relic('oe-alliance',{unlock:3,name:'Performapal Odd-Eyes Unicorn',rarity:'uncommon',pool:[OE],art:86157908,triggers:[{on:'cardPlayed',filter:{tag:'Odd-Eyes'},ops:[{op:'block',flat:100}]}],text:'Whenever you play an Odd-Eyes card, gain 100 block.'});
 C.heroes[OE].mechanics=[
  {name:'Pendulum swing',text:'Pendulum cards come back: Astrograph, Chronograph and Pendulum Rising return them from the Graveyard, Stargazer does it every turn, and discarded Magicians strike on their way down.',cards:['94415058','76794549','12289247','74926274','75672051','83461421']},
  {name:'Performapal show',text:'Performapals earn coins, heal and grow with every Performapal in your hand: Celestial Magician, Laugh Maker and Elephammer lead the show.',cards:['2099841','9000988','58092907','44944304','340002','55553602']},
  {name:'Odd-Eyes',text:'Odd-Eyes dragons hit two or three times; Phantom, Phantasma and Advance Dragon grow with every hit this turn, and Odd-Eyes Fusion creates a free Fusion dragon.',cards:['86238081','19221310','61391302','93149655','48144509','23851033']}];

 // ======== Great Shogun Shien: Samurai allies / United / Bushido ========
 const SH='63176202',six=(x={})=>tags(['Six Samurai'],x),sam={group:'samurai'},grp=n=>({base:0,n,per:'group',group:'samurai'}),g3={is:'group',group:'samurai',min:3};
 const bu=n=>per('own',n,{power:'bushido'}),spendBu={op:'removePower',power:'bushido',target:S};
 for(const c of Object.values(C.cards))if(c.pool?.includes(SH)&&/Six Samurai|Shien|Shi En/.test(c.name))c.tags=[...new Set([...(c.tags||[]),'Six Samurai'])];
 C.powers.mizuho={...sam,name:'Mizuho',text:'Samurai priestess: at the end of your turn, deals 250 damage per stack to a random enemy, ignoring block.',triggers:[{on:'turnEnd',ops:[{op:'damage',flat:{n:250,per:'stacks'},target:'randomFoe',noAttack:true,pierce:true}]}]};
 C.powers.shinai={...sam,name:'Shinai',text:'Samurai monk: at the start of your turn, gain 250 block per stack.',triggers:[{on:'turnStart',ops:[{op:'block',flat:{n:250,per:'stacks'}}]}]};
 C.powers.bushido={name:'Bushido Counter',text:'Counters from Six Samurai cards; Enishi, Shien\'s Daredevil and Great Shogun Shien spend them.'};
 C.powers.shienDojo={name:'Shien\'s Dojo',text:'Whenever you play a Six Samurai card, gain this many Bushido Counters.',triggers:[{on:'cardPlayed',filter:{tag:'Six Samurai'},ops:[{op:'apply',power:'bushido',n:'stacks',target:'self'}]}]};
 // Samurai allies path: more samurai who stay and act.
 card('74094021',SH,'Legendary Six Samurai - Mizuho','spell',1,'common',[give('mizuho',1),dmg(.15)],[give('mizuho',1),dmg(.25)],six());
 card('48505422',SH,'Legendary Six Samurai - Shinai','spell',1,'common',[give('shinai',1),blk(.15)],[give('shinai',1),blk(.25)],six());
 card('2511717',SH,'Legendary Six Samurai - Kageki','spell',1,'uncommon',[blk(.3),fetch('draw',1,{tag:'Six Samurai'})],[blk(.4),fetch('draw',1,{tag:'Six Samurai'},{costZero:true})],six());
 card('75116619',SH,'Legendary Six Samurai - Enishi','spell',2,'uncommon',[{op:'removePower',power:'buffs',target:T},dmg(.35,{flat:bu(80)}),spendBu],[{op:'removePower',power:'buffs',target:T},dmg(.45,{flat:bu(100)}),spendBu],six());
 card('78792195',SH,'Hand of the Six Samurai','spell',1,'common',[dmg(.3),when(g3,[{op:'multiplyBlock',x:0,target:T}])],[dmg(.4),when(g3,[{op:'multiplyBlock',x:0,target:T}])],six());
 card('61737116',SH,'Elder of the Six Samurai','spell',0,'common',[blk(.2),draw(1)],[blk(.3),draw(1)],six());
 card('44430454',SH,'Chamberlain of the Six Samurai','spell',1,'common',[blk(.45)],[blk(.55)],six());
 card('15327215',SH,'Legendary Secret of the Six Samurai','spell',1,'uncommon',[blk(.2,{flat:grp(120)})],[blk(.25,{flat:grp(150)})],six());
 card('98126725',SH,'Shien\'s Advisor','spell',0,'common',[fetch('discard',1,{tag:'Six Samurai'})],[fetch('discard',1,{tag:'Six Samurai'}),blk(.1)],six());
 card('99675356',SH,'Shien\'s Footsoldier','spell',1,'common',[dmg(.3)],[dmg(.4)],six({onDiscard:[{op:'draw',n:1}]}));
 card('21007444',SH,'Double-Edged Sword Technique','trap',2,'uncommon',[give('kizan',1),give('zanji',1),blk(.2)],[give('kizan',1),give('zanji',1),blk(.3)],{trap:{on:'attacked'}});
 card('77847678',SH,'Shien\'s Scheme','trap',1,'common',[blk(.3),give('irou',1)],[blk(.4),give('irou',1)],{trap:{on:'damaged'}});
 // United path: secret samurai that reward many different allies.
 card('70180284',SH,'Secret Six Samurai - Doji','spell',1,'common',[dmg(.25,{flat:grp(100)})],[dmg(.32,{flat:grp(120)})],six());
 card('71207871',SH,'Secret Six Samurai - Fuma','spell',0,'common',[blk(.2),when(g3,[draw(1)])],[blk(.3),when(g3,[draw(1)])],six());
 card('7291576',SH,'Secret Six Samurai - Genba','spell',1,'common',[blk(.3),when(g3,[energy(1)])],[blk(.4),when(g3,[energy(1)])],six());
 card('44686185',SH,'Secret Six Samurai - Hatsume','spell',1,'uncommon',[{op:'exhaust',n:1,choose:true},fetch('discard',1,{tag:'Six Samurai'},{choose:true,costZero:true})],[fetch('discard',1,{tag:'Six Samurai'},{choose:true,costZero:true})],six());
 card('6579928',SH,'Secret Six Samurai - Kizaru','spell',1,'common',[dmg(.3),when(g3,[give('weak',1,T)])],[dmg(.4),when(g3,[give('weak',1,T)])],six());
 card('33964637',SH,'Secret Six Samurai - Rihan','spell',2,'rare',[dmg(.35,{target:'foes',flat:grp(100)})],[dmg(.42,{target:'foes',flat:grp(120)})],six({unlock:2}));
 card('1828513',SH,'Shadow of the Six Samurai - Shien','spell',2,'rare',[dmg(.4,{flat:grp(150)}),when(g3,[draw(1)])],[dmg(.5,{flat:grp(180)}),when(g3,[draw(1)])],six({unlock:1}));
 card('74752631',SH,'Battle Shogun of the Six Samurai','spell',2,'uncommon',[dmg(.3,{times:2,flat:grp(50)})],[dmg(.36,{times:2,flat:grp(60)})],six());
 card('79968632',SH,'Secret Skills of the Six Samurai','spell',1,'uncommon',[fetch('discard',2,{tag:'Six Samurai'},{choose:true})],[fetch('discard',2,{tag:'Six Samurai'},{choose:true}),draw(1)],ex);
 card('96218085',SH,'Breakthrough!','trap',1,'common',[blk(.3),{op:'atk',n:-300,target:'attacker'}],[blk(.4),{op:'atk',n:-400,target:'attacker'}],{trap:{on:'attacked'}});
 card('32603633',SH,'Backs to the Wall','spell',1,'rare',[{op:'loseLp',n:800,target:S},give('yaichi',1),give('kamon',1),give('nisashi',1)],[{op:'loseLp',n:600,target:S},give('yaichi',1),give('kamon',1),give('nisashi',1)],{...ex,unlock:3});
 // Bushido path: build counters with Six Samurai cards, then spend them.
 card('47436247',SH,'Shien\'s Dojo','power',1,'uncommon',[give('shienDojo',1)],[give('shienDojo',1),give('bushido',2)]);
 card('98162021',SH,'Shien\'s Daredevil','spell',1,'common',[give('bushido',1),dmg(.25,{flat:bu(60)})],[give('bushido',1),dmg(.32,{flat:bu(80)})],six());
 card('38280762',SH,'Enishi, Shien\'s Chancellor','spell',2,'rare',[{op:'removePower',power:'buffs',target:T},dmg(.4,{flat:bu(150)}),spendBu],[{op:'removePower',power:'buffs',target:T},dmg(.5,{flat:bu(180)}),spendBu],six({unlock:2}));
 card('12324546',SH,'Legendary Ebon Steed','spell',1,'common',[give('bushido',2),blk(.25)],[give('bushido',3),blk(.3)]);
 card('11102908',SH,'Shien\'s Castle of Mist','power',1,'uncommon',[give('metallicize',120),give('bushido',1)],[give('metallicize',160),give('bushido',2)]);
 card('40509732',SH,'Samurai Destroyer','spell',2,'uncommon',[dmg(.45,{pierce:true,flat:bu(60)})],[dmg(.55,{pierce:true,flat:bu(80)})]);
 card('14344682',SH,'Samurai Sword Baron','spell',1,'common',[{op:'multiplyBlock',x:0,target:T},dmg(.3)],[{op:'multiplyBlock',x:0,target:T},dmg(.4)]);
 card('16222645',SH,'Sasuke Samurai','spell',0,'common',[dmg(.15,{flat:bu(40)})],[dmg(.2,{flat:bu(50)})]);
 card('84430950',SH,'Armed Samurai - Ben Kei','spell',1,'common',[dmg(.15,{times:2,flat:bu(30)})],[dmg(.2,{times:2,flat:bu(40)})]);
 card('64926005',SH,'Samurai of the Ice Barrier','spell',1,'common',[blk(.3),give('weak',1,T)],[blk(.4),give('weak',1,T)]);
 relic('sh-steed',{unlock:3,name:'Legendary Ebon Steed',rarity:'uncommon',pool:[SH],art:12324546,triggers:[{on:'combatStart',ops:[{op:'apply',power:'bushido',n:3,target:'self'}]}],text:'At the start of each duel, gain 3 Bushido Counters.'});
 C.heroes[SH].mechanics=[
  {name:'Samurai allies',text:'Each Six Samurai card calls a samurai who stays and acts every turn: Yaichi weakens, Zanji and Kamon hit, Mizuho pierces, Irou and Shinai guard, Nisashi draws, Kizan sharpens your attacks.',cards:['64398890','95519486','74094021','48505422','27782503','31904181']},
  {name:'United',text:'Finishers and draws grow with the number of different samurai at your side; Secret Six Samurai unlock bonuses with 3 different ones.',cards:['83039729','1828513','33964637','70180284','7291576','81426505']},
  {name:'Bushido',text:'Six Samurai cards build Bushido Counters with Shien\'s Dojo and Daredevil; Enishi and Shien\'s Chancellor spend them all for a huge hit.',cards:['47436247','98162021','38280762','75116619','12324546','40509732']}];

 // ======== Super Vehicroid Jumbo Drill: Transform / Mileage / Roid Fusion ========
 const VR='36256625',roid=(x={})=>tags(['Roid'],{...x,keywords:{roid:true,...(x.keywords||{})}}),played=n=>per('plays',n),sp=(x={})=>roid(tags(['Speedroid'],x));
 // Transform path: big Roids that get cheaper after the first play.
 card('7602840',VR,'UFOroid','spell',2,'common',[dmg(.45),when({is:'killed'},[fetch('draw',1,{tag:'Roid'})])],[dmg(.55),when({is:'killed'},[fetch('draw',1,{tag:'Roid'})])],roid());
 card('46848859',VR,'Carrierroid','spell',2,'common',[blk(.5),give('artifact',1)],[blk(.6),give('artifact',1)],roid());
 card('71340250',VR,'Mixeroid','spell',2,'uncommon',[blk(.35),fetch('draw',1,{tag:'Roid'},{choose:true})],[blk(.45),fetch('draw',1,{tag:'Roid'},{choose:true})],roid());
 card('71930383',VR,'Patroid','spell',2,'common',[dmg(.35),{op:'removePower',power:'buffs',target:T},draw(1)],[dmg(.45),{op:'removePower',power:'buffs',target:T},draw(1)],roid());
 card('73333463',VR,'Armoroid','spell',3,'rare',[blk(.6),dmg(.5)],[blk(.7),dmg(.6)],roid({unlock:1}));
 card('44139064',VR,'Megaroid City','power',1,'uncommon',[give('dmgUp',60),fetch('draw',1,{tag:'Roid'})],[give('dmgUp',100),fetch('draw',1,{tag:'Roid'})]);
 card('70628672',VR,'Emergeroid Call','trap',1,'uncommon',[blk(.3),fetch('discard',1,{tag:'Roid'},{costZero:true})],[blk(.4),fetch('discard',1,{tag:'Roid'},{costZero:true})],{trap:{on:'attacked',negate:true}});
 card('25518020',VR,'Machine Assembly Line','power',1,'common',[give('dmgUp',50),give('metallicize',80)],[give('dmgUp',70),give('metallicize',120)]);
 card('39890958',VR,'Heavy Mech Support Armor','spell',1,'common',[blk(.35),{op:'atk',n:200,temp:true}],[blk(.45),{op:'atk',n:300,temp:true}]);
 card('23265594',VR,'Heavy Mech Support Platform','spell',1,'common',[blk(.4)],[blk(.5),draw(1)]);
 card('91597389',VR,'Roll Out!','trap',0,'common',[blk(.25),fetch('discard',1,{tag:'Roid'})],[blk(.35),fetch('discard',1,{tag:'Roid'})],{trap:{on:'attacked'}});
 // Mileage path: cheap Speedroids that grow with every play.
 card('53054833',VR,'Speedroid Double Yoyo','spell',1,'common',[dmg(.15,{times:2,flat:played(60)})],[dmg(.2,{times:2,flat:played(70)})],sp());
 card('17328157',VR,'Speedroid Horse Stilts','spell',1,'common',[dmg(.25,{flat:played(100)}),fetch('draw',1,{tag:'Speedroid'})],[dmg(.32,{flat:played(120)}),fetch('draw',1,{tag:'Speedroid'})],sp());
 card('16947147',VR,'Speedroid Menko','spell',1,'common',[blk(.3,{flat:played(100)})],[blk(.4,{flat:played(120)})],sp());
 card('89326990',VR,'Speedroid Ohajikid','spell',0,'common',[dmg(.12,{flat:played(80)})],[dmg(.18,{flat:played(100)})],sp());
 card('85034450',VR,'Speedroid Pachingo-Kart','spell',1,'common',[{op:'discard',n:1,choose:true},dmg(.3,{flat:played(120)})],[{op:'discard',n:1,choose:true},dmg(.4,{flat:played(140)})],sp());
 card('80559548',VR,'Speedroid Razorang','spell',1,'common',[dmg(.3,{pierce:true,flat:played(80)})],[dmg(.38,{pierce:true,flat:played(100)})],sp());
 card('16725505',VR,'Speedroid Red-Eyed Dice','spell',0,'common',[draw(1),{op:'atk',n:{per:'plays',n:60},temp:true}],[draw(1),{op:'atk',n:{per:'plays',n:80},temp:true}],sp());
 card('8284390',VR,'Speedroid Rubberband Plane','spell',1,'common',[{op:'atk',n:-200,target:T},dmg(.25,{flat:played(80)})],[{op:'atk',n:-300,target:T},dmg(.32,{flat:played(100)})],sp());
 card('53932291',VR,'Speedroid Taketomborg','spell',0,'common',[fetch('draw',1,{tag:'Speedroid'})],[fetch('draw',1,{tag:'Speedroid'}),blk(.1)],sp());
 card('81275020',VR,'Speedroid Terrortop','spell',0,'common',[blk(.15,{flat:played(60)}),fetch('draw',1,{tag:'Speedroid'})],[blk(.2,{flat:played(80)}),fetch('draw',1,{tag:'Speedroid'})],sp());
 card('27660735',VR,'Speedroid Tri-Eyed Dice','trap',0,'common',[blk(.3),draw(1)],[blk(.4),draw(1)],{trap:{on:'attacked',negate:true}});
 card('5772618',VR,'Hi-Speedroid Kitedrake','spell',3,'rare',[dmg(.3,{target:'foes',flat:per('cardsThisTurn',100)})],[dmg(.38,{target:'foes',flat:per('cardsThisTurn',120)})],sp({unlock:2}));
 card('42110604',VR,'Hi-Speedroid Chanbara','spell',2,'uncommon',[dmg(.2,{times:2,flat:played(80)})],[dmg(.25,{times:2,flat:played(100)})],sp());
 card('97007933',VR,'Hi-Speedroid Kendama','spell',2,'uncommon',[dmg(.35,{flat:played(150)}),{op:'loseLp',n:300,target:T}],[dmg(.45,{flat:played(170)}),{op:'loseLp',n:400,target:T}],sp());
 card('15609017',VR,'Shock Surprise','spell',1,'uncommon',[{op:'exhaust',n:1,choose:true},dmg(.2,{target:'foes',times:2})],[{op:'exhaust',n:1,choose:true},dmg(.25,{target:'foes',times:2})]);
 card('88204302',VR,'Speed Recovery','spell',0,'common',[fetch('discard',1,{tag:'Speedroid'},{choose:true})],[fetch('discard',1,{tag:'Speedroid'},{choose:true,costZero:true})],ex);
 // Roid Fusion path: fuse into free Fusion Roids.
 const rf=(id,name,cost,ops,up,x={})=>card(id,VR,name,'spell',cost,'special',ops,up,roid(tags(['Roid Fusion'],x)));
 rf('5368615','Steam Gyroid',1,[dmg(.45),blk(.3)],[dmg(.55),blk(.4)]);
 rf('16114248','Pair Cycroid',1,[dmg(.25,{times:2,pierce:true})],[dmg(.32,{times:2,pierce:true})]);
 rf('32752319','UFOroid Fighter',2,[dmg(.7)],[dmg(.85)]);
 rf('17745969','Super Vehicroid - Mobile Base',2,[blk(.8),give('metallicize',150)],[blk(1),give('metallicize',200)]);
 rf('54702678','Barbaroid, the Ultimate Battle Machine',3,[{op:'multiplyBlock',x:0,target:'foes'},dmg(.6,{target:'foes',flat:played(150)})],[{op:'multiplyBlock',x:0,target:'foes'},dmg(.72,{target:'foes',flat:played(180)})]);
 card('76647978',VR,'Ultra Polymerization','spell',1,'rare',[{op:'loseLp',n:800,target:S},rand('Roid Fusion',2)],[{op:'loseLp',n:600,target:S},rand('Roid Fusion',2,{up:true})],{...ex,unlock:2});
 card('1845204',VR,'Instant Fusion','spell',1,'uncommon',[{op:'loseLp',n:400,target:S},rand('Roid Fusion')],[rand('Roid Fusion')],ex);
 card('66127916',VR,'Fusion Reserve','trap',1,'uncommon',[blk(.3),rand('Roid Fusion')],[blk(.4),rand('Roid Fusion')],{trap:{on:'attacked'}});
 card('26902560',VR,'Fusion Sage','spell',0,'common',[fetch('draw',1,{tag:'Roid Fusion'},{choose:true}),draw(1)],[fetch('draw',1,{tag:'Roid Fusion'},{choose:true}),draw(2)],ex);
 card('95286165',VR,'De-Fusion','spell',0,'common',[draw(2),blk(.15)],[draw(2),blk(.25)],ex);
 card('27967615',VR,'Fusion Weapon','spell',1,'common',[{op:'atk',n:500,temp:true},blk(.2)],[{op:'atk',n:700,temp:true},blk(.25)]);
 relic('vr-mobile',{unlock:3,name:'Super Vehicroid - Mobile Base',rarity:'uncommon',pool:[VR],art:17745969,triggers:[{on:'combatStart',ops:[{op:'randomCard',n:1,filter:{tag:'Roid Fusion'},costZero:true}]}],text:'At the start of each duel, add a random free Fusion Roid to your hand.'});
 C.heroes[VR].mechanics=[
  {name:'Transform',text:'Roids that cost 2 or more cost 1 less after you have played them once this duel: Jumbo Drill, Armoroid, UFOroid and Steamroid get cheaper and cheaper.',cards:['36256625','73333463','7602840','44729197','71930383','44139064']},
  {name:'Mileage',text:'Cheap Roids and Speedroids grow with how often that copy was played this duel; Rescueroid, Speed Recovery and Emergeroid Call bring them back for another run.',cards:['45945685','53054833','17328157','97007933','24311595','88204302']},
  {name:'Roid Fusion',text:'Ultra Polymerization, Instant Fusion and Fusion Reserve create free Fusion Roids: Steam Gyroid, Pair Cycroid, UFOroid Fighter, Mobile Base and Barbaroid.',cards:['76647978','1845204','66127916','54702678','5368615','26902560']}];
 for(const h of [OE,SH,VR]){const H=C.heroes[h];H.deck=H.deck.map(k=>ren[k]||k);for(const m of H.mechanics)m.cards=m.cards.map(k=>ren[k]||k)}
}

// Part 19b: balance after the first sims (boss wins: Jumbo Drill 69%, Shien 29%, Odd-Eyes 27%).
// New Jumbo Drill cards deal and block 20% less and it starts with 7500 LP; new Shien cards 25% more, new Odd-Eyes cards 20% more.
{
 const C=DEFAULT_CONTENT,H={OE:'16178681',SH:'63176202',VR:'36256625'},F={OE:1.2,SH:1.25,VR:.8};C.heroes[H.VR].lp=7500;
 for(const [k0,h] of [['76794549','OE'],['12289247','OE'],['75672051','OE'],['49684352','OE'],['45667991','OE'],['51531505','OE'],['15146890','OE'],['88935103','OE'],['14920218','OE'],['73941492','OE'],['88757791','OE'],['37469904','OE'],['74926274','OE'],['77826734','OE'],['42378577','OE'],['96598015','OE'],['83461421','OE'],['9000988','OE'],['17857780','OE'],['58092907','OE'],['340002','OE'],['64207696','OE'],['9106362','OE'],['67808837','OE'],['69181753','OE'],['44944304','OE'],['73130445','OE'],['47075569','OE'],['71863024','OE'],['11481610','OE'],['55553602','OE'],['46066477','OE'],['36415522','OE'],['53262004','OE'],['72378329','OE'],['88305705','OE'],['65029288','OE'],['48144509','OE'],['53025096','OE'],['14105623','OE'],['61391302','OE'],['83347294','OE'],['67754901','OE'],['21250202','OE'],['21770839','OE'],['93149655','OE'],['19221310','OE'],['85497611','OE'],['23851033','OE'],['16494704','OE'],['74094021','SH'],['48505422','SH'],['2511717','SH'],['75116619','SH'],['78792195','SH'],['61737116','SH'],['44430454','SH'],['15327215','SH'],['98126725','SH'],['99675356','SH'],['21007444','SH'],['77847678','SH'],['70180284','SH'],['71207871','SH'],['7291576','SH'],['44686185','SH'],['6579928','SH'],['33964637','SH'],['1828513','SH'],['74752631','SH'],['79968632','SH'],['96218085','SH'],['32603633','SH'],['47436247','SH'],['98162021','SH'],['38280762','SH'],['12324546','SH'],['11102908','SH'],['40509732','SH'],['14344682','SH'],['16222645','SH'],['84430950','SH'],['64926005','SH'],['7602840','VR'],['46848859','VR'],['71340250','VR'],['71930383','VR'],['73333463','VR'],['44139064','VR'],['70628672','VR'],['25518020','VR'],['39890958','VR'],['23265594','VR'],['91597389','VR'],['53054833','VR'],['17328157','VR'],['16947147','VR'],['89326990','VR'],['85034450','VR'],['80559548','VR'],['16725505','VR'],['8284390','VR'],['53932291','VR'],['81275020','VR'],['27660735','VR'],['5772618','VR'],['42110604','VR'],['97007933','VR'],['15609017','VR'],['88204302','VR'],['5368615','VR'],['16114248','VR'],['32752319','VR'],['17745969','VR'],['54702678','VR'],['76647978','VR'],['1845204','VR'],['66127916','VR'],['26902560','VR'],['95286165','VR'],['27967615','VR'],]){const hero=H[h],c=C.cards[k0+'-'+hero]||(C.cards[k0]?.pool?.includes(hero)?C.cards[k0]:null);if(!c)continue;
  const walk=ops=>{for(const o of ops||[]){if((o.op==='damage'||o.op==='block')&&o.pct)o.pct=Math.round(o.pct*F[h]*100)/100;if(o.ops)walk(o.ops);if(o.else)walk(o.else)}};walk(c.ops);walk(c.up?.ops)}
}

// Part 20 (user, 2026-12-09: "Start era acts"): era acts with their own opponents. Act 1 Duel Monsters, Act 2 GX,
// Act 3 5D's, Act 4 ZEXAL. Enemies are written on the Act 1 scale; the engine's ERAS multiply their LP and ATK per act.
{
 const C=DEFAULT_CONTENT,T='target',S='self';
 const d=(pct,times)=>({op:'damage',pct,target:T,...(times?{times}:{})}),b=pct=>({op:'block',pct});
 const ap=(power,n,target=T)=>({op:'apply',power,n,target}),up=n=>({op:'atk',n,target:S}),strip={op:'removePower',power:'buffs',target:T};
 const lose=n=>({op:'loseLp',n,target:T}),heal=n=>({op:'heal',n,target:S}),curse={op:'addCard',card:'84970821',n:1,to:'discard',target:T},illusion={op:'addCard',card:'13945283',n:1,to:'discard',target:T};
 const mv=(ops,name)=>({ops,...(name?{name}:{})});
 const E=(id,lp,atk,moves,x={})=>{const keys='abcdef'.slice(0,moves.length).split('');C.enemies[id]={lp,atk,moves:Object.fromEntries(moves.map((m,i)=>[keys[i],m])),ai:{mode:'cycle',order:keys,...(x.first?{first:x.first}:{})},...(x.powers?{powers:x.powers}:{}),...(x.boss?{boss:true}:{})}};
 const enc=(key,tier,act,enemies)=>{C.encounters[key]={tier,act,enemies}};

 // ---- Act 1 · Duel Monsters: the existing Battle City opponents, plus three new ones ----
 for(const k of ['ox','guardian','kishin','bugs','imp','mokey','goblins','skull','beasts','stone','mage','gaia','chimera','sword','chaos','fivehead'])if(C.encounters[k])C.encounters[k].act=1;
 E('91512835',[5200,5600],2200,[mv([b(.3),up(150)],'Hive'),mv([d(.45)]),mv([d(.2,3)],'Swarm')]);
 E('49217579',[8400,8800],2400,[mv([d(.5)]),mv([b(.4),illusion],'Mirage'),mv([d(.3,2),ap('weak',1)])]);
 E('63519819',[9000,9400],2000,[mv([strip,up(300)],'Absorb'),mv([d(.55)]),mv([ap('frail',2),ap('vuln',1)],'Thousand Eyes')],{powers:{artifact:1}});
 E('25833572',[20000,20000],2700,[mv([d(.3),ap('vuln',2)],'Sanga: Thunder'),mv([b(.5),ap('weak',2)],'Kazejin: Wind'),mv([d(.25,3)],'Suijin: Water'),mv([d(.7)]),mv([up(400)],'Triple Assault')],{boss:true,first:'a',powers:{metallicize:200,artifact:1}});
 enc('insect','hard',1,['91512835']);enc('mirage','elite',1,['49217579']);enc('restrict','elite',1,['63519819']);enc('gate','boss',1,['25833572']);

 // ---- Act 2 · GX: Duel Academy ----
 for(const k of ['ojamas','laquari','golem','darkarmed','gladiators','chaosgiant','gorz','armityle'])if(C.encounters[k])C.encounters[k].act=2;
 E('79979666',[3600,4000],1400,[mv([d(.5)]),mv([b(.7)],'Bubble Shield'),mv([d(.3,2)])]);
 E('86188410',[2600,3000],1500,[mv([d(.6)]),mv([b(.3),ap('thorns',100,S)],'Wild Heart')]);
 E('9411399',[1900,2200],1300,[mv([d(.55)]),mv([ap('weak',1),d(.3)],'Malicious Edge')]);
 E('69884162',[3800,4200],1900,[mv([d(.5)]),mv([ap('weak',1),b(.4)],'Alius')]);
 E('83965310',[5000,5400],2100,[mv([strip,d(.3)],'Absorb'),mv([d(.5)]),mv([b(.4),up(200)])]);
 E('22056710',[5400,5800],2200,[mv([d(.45),heal(400)],'Vampire Bite'),mv([ap('weak',2)],'Hell\'s Domain'),mv([d(.25,2)])]);
 E('91998119',[5200,5600],2300,[mv([d(.3,2)]),mv([b(.3),ap('metallicize',100,S)],'Combine'),mv([d(.6)])]);
 E('76263644',[8200,8600],2500,[mv([d(.55)]),mv([strip,ap('vuln',2)],'Destiny End'),mv([d(.3,2)]),mv([up(300),b(.3)],'D - Fusion')]);
 E('61441708',[7600,8000],2200,[mv([d(.45),ap('burn',150)],'Holy Flame'),mv([heal(1200),b(.3)],'Rebirth'),mv([d(.25,3)])]);
 E('79407975',[20000,20000],2900,[mv([d(.35),ap('frail',2)],'Rainbow Overdrive'),mv([d(.2,4)],'Seven Gems'),mv([b(.45),up(300)],'Dark Gems'),mv([d(.65)]),mv([ap('vuln',2),ap('weak',2)],'Over the Rainbow')],{boss:true,first:'a',powers:{artifact:1}});
 E('31764700',[21000,21000],2600,[mv([d(.35),curse],'Nightmare Pain'),mv([d(.25,3)]),mv([b(.5),ap('thorns',80,S)],'Spirit of Yubel'),mv([d(.6)])],{boss:true,first:'a',powers:{thorns:120,artifact:1}});
 enc('heroes','easy',2,['79979666','86188410']);enc('malicious','easy',2,['9411399','9411399']);enc('alius','easy',2,['69884162']);
 enc('plasma','hard',2,['83965310']);enc('vampire','hard',2,['22056710']);enc('cannon','hard',2,['91998119']);
 enc('dragoon','elite',2,['76263644']);enc('phoenix','elite',2,['61441708']);
 enc('rainbowdark','boss',2,['79407975']);enc('yubel','boss',2,['31764700']);

 // ---- Act 3 · 5D's: Neo Domino ----
 for(const k of ['blackwings','trishula','strikefighter'])if(C.encounters[k])C.encounters[k].act=3;
 E('68505803',[2400,2800],1400,[mv([d(.5)]),mv([b(.5),up(100)],'Genex Control')]);
 E('8233522',[2000,2400],1000,[mv([ap('weak',1),d(.3)],'Cycle Read'),mv([d(.6)])]);
 E('21454943',[3800,4200],1400,[mv([d(.5)]),mv([lose(300),ap('frail',1)],'Psychic Command'),mv([d(.3,2)])]);
 E('65277087',[1900,2200],1200,[mv([d(.6)]),mv([ap('weak',1),b(.3)],'Gust')]);
 E('22837504',[3900,4300],1700,[mv([d(.55)]),mv([strip,d(.2)],'Mist Valley Gale'),mv([b(.4)])]);
 E('92720564',[3600,4000],1300,[mv([d(.3,2)]),mv([b(.6),ap('thorns',80,S)],'Boombox')]);
 E('26593852',[5600,6000],2200,[mv([d(.5)]),mv([strip,ap('vuln',1)],'Annihilation'),mv([d(.3,2)])],{powers:{artifact:1}});
 E('99177923',[4400,4800],1800,[mv([d(.5)]),mv([b(.3),curse],'Infernity')]);
 E('47217354',[2600,3000],1300,[mv([d(.4)]),mv([ap('weak',1),d(.2)],'Fabled Wings')]);
 E('70583986',[5400,5800],2000,[mv([d(.45)]),mv([ap('frail',2),b(.4)],'Ice Barrier'),mv([d(.25,3)])]);
 E('40225398',[3200,3600],1600,[mv([d(.3,2)]),mv([b(.3),up(150)],'Twin Swords')]);
 E('72896720',[8400,8800],2600,[mv([d(.5)]),mv([lose(600)],'Doom Flame'),mv([d(.3,2),ap('weak',1)]),mv([b(.4),up(250)])]);
 E('41181774',[20000,20000],2600,[mv([lose(1200),heal(600)],'Life Drain'),mv([d(.25,3)]),mv([b(.5),ap('weak',2)],'Earthbound'),mv([d(.7)]),mv([up(400)],'Condor Line')],{boss:true,first:'a',powers:{artifact:1}});
 E('68140974',[21000,21000],2700,[mv([d(.3,2)],'Wisel Attack'),mv([strip,up(400)],'Synchro Absorb'),mv([b(.6)]),mv([d(.65),ap('frail',2)])],{boss:true,first:'a',powers:{metallicize:250,artifact:1}});
 E('15187079',[19500,19500],3000,[mv([d(.35),ap('weak',2)],'Spider Web'),mv([d(.3,2)]),mv([ap('thorns',200,S),b(.4)],'Nazca Lines'),mv([d(.75)]),mv([ap('vuln',3)])],{boss:true,first:'a',powers:{artifact:1}});
 enc('genex','easy',3,['68505803','8233522']);enc('psychic','easy',3,['21454943']);enc('gusto','easy',3,['65277087','65277087']);enc('mistvalley','easy',3,['22837504']);enc('boombox','easy',3,['92720564']);
 enc('catastor','hard',3,['26593852']);enc('infernity','hard',3,['99177923','47217354']);enc('dewloren','hard',3,['70583986']);enc('marauders','hard',3,['40225398','40225398']);
 enc('doomdragon','elite',3,['72896720']);
 enc('wiraqocha','boss',3,['41181774']);enc('meklord','boss',3,['68140974']);enc('uru','boss',3,['15187079']);

 // ---- Act 4 · ZEXAL: Heartland ----
 for(const k of ['exciton','zarc'])if(C.encounters[k])C.encounters[k].act=4;
 E('26082117',[2600,3000],1500,[mv([d(.55)]),mv([b(.4),up(100)],'Gagaga')]);
 E('97896503',[2400,2800],1600,[mv([d(.3,2)]),mv([ap('vuln',1),d(.2)],'Zubaba')]);
 E('83274244',[3800,4200],2300,[mv([d(.45)]),mv([ap('weak',1),b(.3)],'Dododo'),mv([d(.25,2)])]);
 E('39806198',[2000,2300],1000,[mv([d(.7)]),mv([ap('frail',1),b(.4)],'Magnet')]);
 E('89774530',[1900,2200],1700,[mv([d(.3,2)]),mv([b(.4)])]);
 E('37984162',[2000,2300],1200,[mv([d(.6)]),mv([ap('weak',1),ap('vuln',1)],'Gorgon Eyes')]);
 E('60645181',[5200,5600],2000,[mv([d(.45)]),mv([up(600)],'Overlay: Excalibur'),mv([d(.3,2)])]);
 E('29669359',[5000,5400],2500,[mv([d(.45)]),mv([lose(700)],'Magma Max'),mv([b(.35)])]);
 E('32003338',[5800,6200],1500,[mv([d(.4)]),mv([strip,ap('weak',1)],'Hack'),mv([b(.6)])],{powers:{metallicize:150}});
 E('88120966',[5400,5800],1800,[mv([d(.3,2)]),mv([lose(500),ap('frail',1)],'Destiny String'),mv([d(.5)])]);
 E('56840427',[8200,8600],2500,[mv([d(.5)]),mv([ap('weak',2),up(300)],'Rainbow Kick'),mv([d(.3,2)])]);
 E('81330115',[9200,9600],2800,[mv([d(.55)]),mv([ap('frail',2),ap('vuln',1)],'Acid Pool'),mv([d(.35,2)])]);
 E('80117527',[8000,8400],2400,[mv([strip,ap('weak',2)],'Eye Control'),mv([d(.5)]),mv([d(.3,2)])],{powers:{artifact:1}});
 E('1992816',[8800,9200],2600,[mv([b(.5)]),mv([d(.4,2)],'Dyson Sphere'),mv([d(.6)])],{powers:{metallicize:150}});
 E('57314798',[19000,19000],2700,[mv([strip,ap('vuln',2)],'Numeron Network'),mv([d(.25,3)]),mv([b(.5),up(300)],'Numeron Chaos'),mv([d(.65)])],{boss:true,first:'a',powers:{artifact:1}});
 E('97403510',[22000,22000],2800,[mv([d(.35),heal(800)],'Heart-eartH'),mv([d(.25,3)]),mv([b(.5),ap('thorns',200,S)]),mv([d(.7),ap('frail',2)]),mv([up(400)],'Chaos Xyz')],{boss:true,first:'a',powers:{artifact:1}});
 enc('gagaga','easy',4,['26082117','97896503']);enc('dododo','easy',4,['83274244']);enc('gimmick','easy',4,['39806198','39806198']);enc('heroic','easy',4,['89774530','89774530']);enc('gorgonic','easy',4,['37984162','37984162']);
 enc('excalibur','hard',4,['60645181']);enc('volcasaurus','hard',4,['29669359']);enc('terrorbyte','hard',4,['32003338']);enc('grinder','hard',4,['88120966']);
 enc('utopiaray','elite',4,['56840427']);enc('acidgolem','elite',4,['81330115']);enc('bigeye','elite',4,['80117527']);enc('dyson','elite',4,['1992816']);
 enc('numeron','boss',4,['57314798']);enc('hearth','boss',4,['97403510']);
}

// Part 21 (user, 2026-12-09: "I would like acts 5 and 6 for Labyrinth"): Act 5 ARC-V and Act 6 VRAINS. Written on the
// Act 1 scale like Part 20; the engine's ERAS multiply their LP and ATK. Supreme King Z-ARC moves to its own era.
{
 const C=DEFAULT_CONTENT,T='target',S='self';
 const d=(pct,times)=>({op:'damage',pct,target:T,...(times?{times}:{})}),b=pct=>({op:'block',pct});
 const ap=(power,n,target=T)=>({op:'apply',power,n,target}),up=n=>({op:'atk',n,target:S}),strip={op:'removePower',power:'buffs',target:T};
 const lose=n=>({op:'loseLp',n,target:T}),heal=n=>({op:'heal',n,target:S}),curse={op:'addCard',card:'84970821',n:1,to:'discard',target:T},illusion={op:'addCard',card:'13945283',n:1,to:'discard',target:T};
 const mv=(ops,name)=>({ops,...(name?{name}:{})});
 const E=(id,lp,atk,moves,x={})=>{const keys='abcdef'.slice(0,moves.length).split('');C.enemies[id]={lp,atk,moves:Object.fromEntries(moves.map((m,i)=>[keys[i],m])),ai:{mode:'cycle',order:keys,...(x.first?{first:x.first}:{})},...(x.powers?{powers:x.powers}:{}),...(x.boss?{boss:true}:{})}};
 const enc=(key,tier,act,enemies)=>{C.encounters[key]={tier,act,enemies}};

 // ---- Act 5 · ARC-V: the Arc League and the dimensions ----
 if(C.encounters.zarc)C.encounters.zarc.act=5;
 E('11317977',[1900,2200],1100,[mv([d(.55)]),mv([b(.4),up(100)],'Lunalight Fusion')]);
 E('3841833',[2400,2800],1200,[mv([d(.5)]),mv([b(.5)],'Fluffal Hug')]);
 E('30068120',[2200,2600],1500,[mv([d(.3,2)]),mv([ap('vuln',1),d(.2)],'Edge Imp')]);
 E('90432163',[1900,2200],1300,[mv([d(.55)]),mv([ap('weak',1),b(.3)],'Ancient Cloak')]);
 E('45533023',[3800,4200],1800,[mv([d(.5)]),mv([strip,d(.2)],'Blaze Falcon Raid'),mv([b(.4)])]);
 E('65247798',[2000,2300],1600,[mv([d(.3,2)],'Whirlwind'),mv([ap('weak',1),d(.25)])]);
 E('35272499',[2400,2800],1300,[mv([d(.5)]),mv([ap('frail',1),ap('burn',100)],'Predator Counter')]);
 E('19580308',[1800,2100],900,[mv([b(.5),heal(300)],'Lamia Revival'),mv([d(.6)])]);
 E('3117804',[6400,6800],1500,[mv([b(.7)],'Superheavy Guard'),mv([d(.5)]),mv([ap('metallicize',150,S),d(.25)],'Soulbreaker Armor')],{powers:{metallicize:150}});
 E('25629622',[5200,5600],2200,[mv([d(.45)]),mv([up(300),b(.3)],'Showtime'),mv([d(.3,2),ap('vuln',1)],'Grand Finale')]);
 E('11039171',[5000,5400],2000,[mv([d(.3,3)],'Frightfur Frenzy'),mv([b(.4),up(200)]),mv([d(.5)])]);
 E('63251695',[5400,5800],2300,[mv([d(.55)]),mv([d(.25,2),up(150)],'Dinomist Charge'),mv([b(.4)])]);
 E('15951532',[4800,5200],2100,[mv([d(.5)]),mv([ap('weak',2),b(.3)],'Amazoness Command'),mv([d(.3,2)])]);
 E('47198668',[8600,9000],2600,[mv([d(.55)]),mv([strip,ap('vuln',2)],'Doom Cry'),mv([d(.3,2)]),mv([b(.4),up(300)],'Contract with the Abyss')],{powers:{artifact:1}});
 E('24550676',[8000,8400],2400,[mv([d(.3,3)],'Leo Dance'),mv([b(.4),up(250)]),mv([d(.6)])]);
 E('41209827',[7600,8000],2400,[mv([strip,up(400)],'Predator Venom'),mv([d(.55)]),mv([d(.3,2),ap('weak',1)])],{powers:{artifact:1}});
 E('55885348',[8800,9200],2600,[mv([d(.5)]),mv([b(.5)],'Kozmo Shield'),mv([d(.4,2)],'Dark Destroyer')]);
 E('43387895',[20500,20500],2700,[mv([strip,up(400)],'Supreme Venom'),mv([d(.25,3)]),mv([b(.5),ap('weak',2)]),mv([d(.65),ap('vuln',2)],'Hungry Burst')],{boss:true,first:'a',powers:{artifact:1}});
 E('96733134',[22500,22500],2650,[mv([d(.35),ap('frail',2)],'Pendulum Swing'),mv([d(.25,3)]),mv([b(.5),up(350)],'Supreme Gate'),mv([d(.7)],'Spiral Strike')],{boss:true,first:'a',powers:{artifact:1,metallicize:150}});
 enc('lunalight','easy',5,['11317977','11317977']);enc('fluffal','easy',5,['3841833','30068120']);enc('phantomknights','easy',5,['90432163','90432163']);
 enc('yosenju','easy',5,['65247798','65247798']);enc('predaplant','easy',5,['35272499','19580308']);
 enc('raidraptor','hard',5,['45533023']);enc('superheavy','hard',5,['3117804']);enc('abyssactor','hard',5,['25629622']);enc('frightfur','hard',5,['11039171']);
 enc('dinomist','hard',5,['63251695']);enc('amazonessqueen','hard',5,['15951532']);
 enc('armageddon','elite',5,['47198668']);enc('leodancer','elite',5,['24550676']);enc('starvingvenom','elite',5,['41209827']);enc('kozmo','elite',5,['55885348']);
 enc('skvenom','boss',5,['43387895']);enc('skoddeyes','boss',5,['96733134']);

 // ---- Act 6 · VRAINS: Den City and the network ----
 E('26889158',[1900,2200],1300,[mv([d(.55)]),mv([b(.3),ap('burn',100)],'Salamangreat Flame')]);
 E('42790071',[2000,2300],1100,[mv([d(.5)]),mv([b(.5),illusion],'Multifaker')]);
 E('52927340',[3000,3400],900,[mv([b(.6)]),mv([ap('weak',1),d(.3)],'Kunquery Possession')]);
 E('61283655',[1900,2200],1400,[mv([lose(250),d(.3)],'Trickstar Light'),mv([d(.5)])]);
 E('97688360',[2000,2300],1500,[mv([d(.3,2)]),mv([up(150),b(.3)],'Gouki Grapple')]);
 E('24073068',[2000,2300],1600,[mv([d(.55)]),mv([b(.4)])]);
 E('68464358',[1900,2200],1500,[mv([d(.6)],'Rokket Shot'),mv([ap('vuln',1),b(.2)])]);
 E('36492575',[2200,2600],1100,[mv([b(.5)]),mv([d(.3,2)],'Marincess Wave')]);
 E('41999284',[1300,1500],600,[mv([ap('weak',1)],'Linkuriboh'),mv([d(.6)])]);
 E('2857636',[3000,3400],1700,[mv([d(.5)]),mv([strip,d(.2)],'Knightmare Flame')]);
 E('38342335',[3200,3600],1800,[mv([d(.45)]),mv([ap('frail',1),b(.3)],'Unicorn Charge')]);
 E('41463181',[5200,5600],2200,[mv([d(.5),ap('burn',150)],'Heatleo Flame'),mv([strip,b(.3)]),mv([d(.3,2)])]);
 E('67748760',[6000,6400],1600,[mv([b(.6)]),mv([d(.45)]),mv([ap('metallicize',150,S),d(.2)],'Absorb Route')],{powers:{metallicize:100}});
 E('32448765',[5000,5400],2000,[mv([lose(500),d(.25)],'Holy Angel Light'),mv([d(.45)]),mv([b(.4),heal(500)])]);
 E('47946130',[6200,6600],2400,[mv([d(.55)]),mv([b(.5),ap('thorns',100,S)],'Giant Grip'),mv([d(.3,2)])]);
 E('72529749',[8400,8800],2600,[mv([strip,ap('vuln',2)],'Topologic Wipe'),mv([d(.55)]),mv([d(.3,2)])],{powers:{artifact:1}});
 E('86066372',[8000,8400],2800,[mv([up(400)],'Access Link'),mv([d(.55)]),mv([d(.3,2),ap('frail',1)])]);
 E('21887175',[9000,9400],2500,[mv([d(.5)]),mv([b(.5),ap('artifact',1,S)],'Crusadia Link'),mv([d(.35,2)])]);
 E('85289965',[7600,8000],2500,[mv([d(.3,3)],'Borrel Rapid'),mv([strip,up(300)],'Halve the Enemy'),mv([d(.55)])]);
 E('31833038',[20000,20000],2600,[mv([d(.25,3)],'Rapid Fire'),mv([strip,up(400)],'Borreload Absorb'),mv([b(.5),ap('weak',2)]),mv([d(.7),ap('vuln',2)],'Revolver Shot')],{boss:true,first:'a',powers:{artifact:1}});
 E('5821478',[20000,20000],3000,[mv([lose(1000),ap('frail',2)],'Topologic Burst'),mv([d(.3,2)]),mv([b(.45),up(350)]),mv([d(.7)])],{boss:true,first:'a',powers:{artifact:1}});
 E('11738489',[22000,22000],2700,[mv([d(.35),heal(800)],'Ignis Arrival'),mv([d(.25,3)]),mv([b(.5),ap('thorns',150,S)],'Six Attributes'),mv([d(.65),ap('weak',2)]),mv([up(450)],'The Arrival')],{boss:true,first:'a',powers:{artifact:1}});
 enc('salamangreat','easy',6,['26889158','26889158']);enc('altergeist','easy',6,['42790071','52927340']);enc('trickstar','easy',6,['61283655','61283655']);
 enc('gouki','easy',6,['97688360','24073068']);enc('rokket','easy',6,['68464358','68464358']);enc('marincess','easy',6,['36492575','41999284']);
 enc('knightmare','hard',6,['2857636','38342335']);enc('heatleo','hard',6,['41463181']);enc('absorouter','hard',6,['67748760']);enc('hollyangel','hard',6,['32448765']);enc('giantogre','hard',6,['47946130']);
 enc('trisbaena','elite',6,['72529749']);enc('accesscode','elite',6,['86066372']);enc('avramax','elite',6,['21887175']);enc('borrelsword','elite',6,['85289965']);
 enc('borreload','boss',6,['31833038']);enc('topologic','boss',6,['5821478']);enc('arrival','boss',6,['11738489']);
}

// Part 22 (user, 2026-12-09: "more variety within the opponent pools. They also should have mechanics that make them
// feel unique"): enemy mechanics from the card game (Tuners, Overlay Units, Link Arrows, hand traps, tokens, piercing,
// Kaiju, Toons), a signature mechanic for most opponents of the era acts, a last-stand move for every boss below half LP,
// and new opponents and mixed groups in every act. Numbers are on the Act 1 scale; stacks grow by act.
{
 const C=DEFAULT_CONTENT,T='target',S='self';
 const d=(pct,times)=>({op:'damage',pct,target:T,...(times?{times}:{})}),b=pct=>({op:'block',pct});
 const pierce=pct=>({op:'damage',pct,target:T,pierce:true});
 const ap=(power,n,target=T)=>({op:'apply',power,n,target}),up=n=>({op:'atk',n,target:S}),strip={op:'removePower',power:'buffs',target:T};
 const lose=n=>({op:'loseLp',n,target:T}),heal=n=>({op:'heal',n,target:S}),illusion={op:'addCard',card:'13945283',n:1,to:'discard',target:T};
 const summon=(enemy,n=1)=>({op:'summon',enemy,n});
 const mv=(ops,name)=>({ops,...(name?{name}:{})});
 const E=(id,lp,atk,moves,x={})=>{const keys='abcdef'.slice(0,moves.length).split('');C.enemies[id]={lp,atk,moves:Object.fromEntries(moves.map((m,i)=>[keys[i],m])),ai:{mode:x.random?'random':'cycle',order:keys,...(x.random?{maxRepeat:1}:{}),...(x.first?{first:x.first}:{})},...(x.powers?{powers:x.powers}:{}),...(x.boss?{boss:true}:{})}};
 const enc=(key,tier,act,enemies)=>{C.encounters[key]={tier,act,enemies}};
 const sc=(act,n)=>Math.round(n*(1+.35*(act-1))/10)*10;  // power stacks grow with the act like LP and ATK

 // ---- Enemy mechanics ----
 Object.assign(C.powers,{
  tuner:{name:'Tuner',triggers:[{on:'death',ops:[{op:'atk',n:'stacks',target:'allies'}]}],text:'When destroyed, its allies gain ATK equal to its stacks (a Synchro Summon in waiting).'},
  enrage:{name:'Battle Fury',triggers:[{on:'damaged',ops:[{op:'atk',n:'stacks',target:'self'}]}],text:'Gains ATK equal to its stacks whenever it loses LP.'},
  overlay:{name:'Overlay Units',mods:{shield:true},text:'Detaches a unit to negate an attack: the next attack per stack deals no damage.'},
  linkGuard:{name:'Link Arrows',triggers:[{on:'turnEnd',ops:[{op:'block',flat:'stacks',target:'allies'}]}],text:'At the end of its turn, it and its allies gain its stacks as block.'},
  lifeDrain:{name:'Life Drain',triggers:[{on:'hit',ops:[{op:'heal',n:'stacks',target:'self'}]}],text:'Heals its stacks whenever its attack deals damage.'},
  spellBarrier:{name:'Spell Barrier',triggers:[{on:'foeSpell',ops:[{op:'block',flat:'stacks',target:'self'}]}],text:'Gains its stacks as block whenever its opponent plays a Spell.'},
  cardLimit:{name:'Card Limit',triggers:[{on:'foeCard',cond:{is:'cardsThisTurn',min:5},ops:[{op:'damage',pct:.15,target:'attacker',noAttack:true}]}],text:'From the 5th card its opponent plays in a turn, every card deals 15% of its ATK to them.'},
  lastWill:{name:'Flip Effect',triggers:[{on:'death',ops:[{op:'loseLp',n:'stacks',target:'foes'}]}],text:'When destroyed, its opponent loses LP equal to its stacks.'},
  parry:{name:'Guard',mods:{shield:true},text:'The next attack per stack deals no damage.'},
  toonWorld:{name:'Toon World',triggers:[{on:'turnEnd',ops:[{op:'removePower',power:'parry',target:'self'},{op:'apply',power:'parry',n:1,target:'self'}]}],text:'At the end of each of its turns it hides in Toon World: the next attack against it deals no damage.'},
  handTrap:{name:'Hand Trap',triggers:[{on:'turnEnd',ops:[{op:'removePower',power:'handTrapReady',target:'self'},{op:'apply',power:'handTrapReady',n:1,target:'self'}]}],text:'Readies its hand trap at the end of each of its turns.'},
  handTrapReady:{name:'Hand Trap (ready)',triggers:[{on:'foeSpell',ops:[{op:'damage',pct:.35,target:'attacker',noAttack:true},{op:'removePower',power:'handTrapReady',target:'self'}]}],text:'The first Spell its opponent plays answers with 35% of its ATK as damage.'},
  maxxC:{name:'Maxx "C"',triggers:[{on:'foeCard',ops:[{op:'block',flat:'stacks',target:'self'}]}],text:'Gains its stacks as block whenever its opponent plays a card.'},
  lavaBurn:{name:'Burning Body',triggers:[{on:'turnStart',ops:[{op:'damage',flat:'stacks',target:'foes',noAttack:true}]}],text:'At the start of its turn, deals its stacks as damage to its opponent.'},
  ratPack:{name:'Giant Rat',triggers:[{on:'death',ops:[summon('26202165')]}],text:'When destroyed, Special Summons a Sangan.'},
  sheepToken:{name:'Black Sheep',triggers:[{on:'death',ops:[summon('73915052')]}],text:'When destroyed, leaves a Sheep Token behind.'},
  fluffToken:{name:'Fluff Tokens',triggers:[{on:'death',ops:[summon('15341822',2)]}],text:'When destroyed, leaves two Fluff Tokens behind.'},
  chimeraSplit:{name:'Chimera',triggers:[{on:'death',ops:[summon('5818798')]}],text:'When destroyed, Gazelle the King of Mythical Beasts returns.'},
  kaiju:{name:'Kaiju',triggers:[{on:'foeCard',cond:{is:'cardsThisTurn',min:3},ops:[{op:'block',flat:'stacks',target:'self'}]}],text:'From the 3rd card its opponent plays in a turn, gains its stacks as block for every card.'},
 });
 // A signature mechanic for an existing opponent: powers added to its own, optionally random moves.
 const sig=(id,powers,x={})=>{const e=C.enemies[id];if(!e)return;e.powers={...(e.powers||{}),...powers};if(x.random){e.ai={...(e.ai||{}),mode:'random',maxRepeat:1}}};
 // A boss's last stand: one move once it falls to half LP.
 const last=(id,ops,name,pct=.5)=>{const e=C.enemies[id];if(!e)return;e.ai={...(e.ai||{})};if(!e.ai.order)e.ai.order=Object.keys(e.moves);e.moves.z={name,ops};e.ai.lowLp={move:'z',pct}};

 // ---- Act 1 · Duel Monsters ----
 sig('5053103',{enrage:60});sig('91152256',{parry:1});sig('15303296',{lifeDrain:80});sig('54652250',{lastWill:300});
 sig('41392891',{},{random:true});sig('27288416',{tuner:400});sig('70781052',{},{random:true});sig('6368038',{enrage:80});
 sig('4796100',{chimeraSplit:1});if(C.enemies['91512835'])C.enemies['91512835'].moves.a={name:'Hive',ops:[summon('54652250'),b(.2)]};
 E('26202165',[1800,2100],1000,[mv([d(.55)]),mv([b(.4)])],{powers:{tuner:300}});
 E('78010363',[2000,2300],1100,[mv([d(.5)]),mv([ap('weak',1),b(.3)],'Dark Forest')],{powers:{tuner:300}});
 E('97017120',[2400,2700],1400,[mv([d(.5)]),mv([d(.25,2)])],{powers:{ratPack:1}});
 E('65240384',[3000,3400],600,[mv([b(1.2)],'Big Shield'),mv([d(.8)])],{powers:{parry:2}});
 E('33508719',[1600,1900],700,[mv([illusion,d(.3)],'Morphing Jar'),mv([d(.6)])],{powers:{lastWill:400}});
 E('34124316',[1800,2100],900,[mv([d(.6)]),mv([b(.4)])],{powers:{lastWill:500}});
 E('31553716',[4600,5000],1900,[mv([pierce(.55)],'Piercing Breath'),mv([b(.3),up(150)]),mv([d(.3,2)])]);
 E('423705',[5200,5600],1800,[mv([strip,d(.35)],'Equip Breaker'),mv([d(.55)]),mv([b(.4)])],{powers:{artifact:2}});
 E('24317029',[3200,3600],1200,[mv([b(.6)]),mv([d(.5)])],{powers:{spellBarrier:150}});
 E('62473983',[4000,4400],1900,[mv([d(.5)]),mv([ap('frail',1),b(.3)],'Necrovalley')],{powers:{spellBarrier:150}});
 E('53183600',[8200,8600],2600,[mv([d(.55)]),mv([d(.3,2)],'Toon Burst'),mv([up(300),b(.3)])],{powers:{toonWorld:1,parry:1}});
 E('73915052',[900,1100],700,[mv([d(.6)]),mv([b(.5)])]);
 E('15341822',[500,700],400,[mv([d(.8)]),mv([b(.5)])]);
 E('25955164',[2600,3000],2000,[mv([d(.5)],'Thunder'),mv([b(.4)])]);E('62340868',[2400,2800],1800,[mv([b(.5)],'Wind'),mv([d(.5)])]);E('98434877',[2600,3000],1900,[mv([d(.25,2)],'Water'),mv([b(.4)])]);
 enc('jars','easy',1,['33508719','34124316']);enc('ratpack','easy',1,['97017120']);enc('gardna','easy',1,['65240384','78010363']);
 enc('spear','hard',1,['31553716']);enc('gearfried','hard',1,['423705','26202165']);enc('gravekeepers','hard',1,['24317029','62473983']);
 enc('toondragon','elite',1,['53183600']);
 last('25833572',[summon('98434877'),b(.3)],'Gate Split');
 last('30208479',[d(.35),ap('weak',1)],'Chaos Scepter Blast',.35);last('99267150',[d(.15,5)],'Five Elements');

 // ---- Act 2 · GX ----
 for(const id of ['42941100','12482652','79335209'])sig(id,{lastWill:sc(2,250)});sig('78868776',{enrage:80});sig('79979666',{parry:1});sig('9411399',{lastWill:sc(2,250)});
 sig('69884162',{spellBarrier:sc(2,150)});sig('83104731',{spellBarrier:sc(2,150)});sig('48156348',{enrage:sc(2,60)});sig('41470137',{enrage:sc(2,60)});
 sig('83965310',{lifeDrain:sc(2,100)});sig('22056710',{lifeDrain:sc(2,150)});sig('91998119',{},{random:true});sig('44330098',{thorns:sc(2,80)});
 sig('51788412',{spellBarrier:sc(2,200)});sig('76263644',{enrage:sc(2,60)});
 E('15341821',[1800,2100],800,[mv([d(.6)]),mv([b(.5)])],{powers:{fluffToken:1}});
 E('85087012',[2000,2300],1100,[mv([up(250),d(.3)],'Card Trooper'),mv([d(.55)])],{random:true});
 E('64268668',[2600,3000],1500,[mv([d(.5)]),mv([b(.3),up(150)],'Cyber Fusion')],{powers:{tuner:300}});
 E('102380',[6000,6400],2200,[mv([d(.45)]),mv([b(.4)]),mv([d(.3,2)])],{powers:{lavaBurn:sc(2,150)}});
 E('18036057',[4600,5000],2000,[mv([pierce(.55)],'Holy Pierce'),mv([b(.3),heal(400)]),mv([d(.3,2)])],{powers:{lifeDrain:sc(2,80)}});
 E('82301904',[8400,8800],2700,[mv([d(.55)]),mv([b(.4),up(300)]),mv([d(.3,2)])],{powers:{artifact:1}});
 E('48948935',[7800,8200],2500,[mv([d(.55)]),mv([strip,ap('weak',2)],'Mask of Restrict'),mv([d(.3,2)])],{powers:{lastWill:sc(2,600)}});
 last('82301904',[lose(1500),strip],'Chaos Inferno',.4);
 enc('dandylion','easy',2,['15341821','85087012']);enc('cyberogre','easy',2,['64268668','64268668']);enc('trooper','easy',2,['85087012','9411399']);
 enc('lavagolem','hard',2,['102380']);enc('parshath','hard',2,['18036057','85087012']);
 enc('ced','elite',2,['82301904']);enc('gardius','elite',2,['48948935']);
 last('43378048',[d(.25,3),ap('frail',2)],'Phantasm Spiral');last('79407975',[d(.15,6)],'Rainbow Refraction');last('31764700',[ap('parry',1,S),d(.3)],'Super Polymerization',.4);

 // ---- Act 3 · 5D's ----
 sig('68505803',{tuner:sc(3,200)});sig('65277087',{tuner:sc(3,150)});sig('2009101',{tuner:sc(3,200)});sig('47217354',{tuner:sc(3,150)});
 sig('49003716',{enrage:sc(3,50)});sig('70583986',{enrage:sc(3,50)});sig('40225398',{},{random:true});sig('22837504',{},{random:true});
 sig('8233522',{spellBarrier:sc(3,120)});sig('21454943',{cardLimit:1});sig('99177923',{lifeDrain:sc(3,80)});sig('32646477',{lifeDrain:sc(3,100)});
 E('67441435',[1600,1900],700,[mv([b(.5)]),mv([d(.6)])],{powers:{tuner:sc(3,250)}});
 E('97268402',[1800,2100],800,[mv([d(.5)]),mv([b(.4)])],{powers:{handTrap:1,handTrapReady:1}});
 E('71564252',[4200,4600],1900,[mv([d(.5)]),mv([b(.4),up(150)],'Thunder King'),mv([d(.3,2)])],{powers:{spellBarrier:sc(3,150)}});
 E('98777036',[8000,8400],2000,[mv([d(.5)]),mv([b(.4)]),mv([d(.3,2)])],{powers:{enrage:sc(3,80)}});
 enc('bulb','easy',3,['67441435','49003716']);enc('veiler','easy',3,['97268402','68505803']);enc('gustowing','easy',3,['65277087','2009101']);
 enc('raioh','hard',3,['71564252','67441435']);enc('justice','hard',3,['26593852','8233522']);
 enc('tragoedia','elite',3,['98777036']);
 last('41181774',[lose(1500),heal(1500)],'Earthbound Wrath');last('68140974',[strip,up(600)],'Meklord Absorb');last('15187079',[d(.2,3),ap('weak',1)],'Nazca Spider Web',.4);

 // ---- Act 4 · ZEXAL: Xyz opponents keep Overlay Units ----
 for(const [id,n] of [['60645181',2],['29669359',1],['32003338',1],['88120966',1],['56840427',2],['81330115',1],['80117527',1],['1992816',2],['46772449',2]])sig(id,{overlay:n});
 sig('26082117',{spellBarrier:sc(4,120)});sig('97896503',{enrage:sc(4,50)});sig('83274244',{enrage:sc(4,60)});sig('39806198',{lastWill:sc(4,300)});sig('89774530',{tuner:sc(4,150)});
 E('55727845',[1800,2100],1100,[mv([ap('weak',1),d(.3)],'Dark Mist'),mv([d(.55)])],{powers:{overlay:1}});
 E('47084486',[3600,4000],1800,[mv([d(.5)]),mv([b(.4)])],{powers:{cardLimit:1}});
 E('33746252',[3400,3800],1900,[mv([d(.55)]),mv([b(.3),up(150)])],{powers:{cardLimit:1}});
 E('55063751',[6400,6800],1700,[mv([b(.5)],'Kaiju Shell'),mv([d(.5)]),mv([d(.3,2)])],{powers:{kaiju:sc(4,120)}});
 E('93332803',[5600,6000],2600,[mv([d(.55)],'Mad Flame'),mv([up(300)]),mv([d(.35,2)])],{powers:{kaiju:sc(4,80)}});
 E('48739166',[5400,5800],2000,[mv([strip,d(.3)],'Silent Honor'),mv([d(.5)]),mv([b(.4)])],{powers:{overlay:2}});
 E('27204311',[8800,9200],2600,[mv([d(.5)]),mv([b(.4),up(250)]),mv([d(.3,2)])],{powers:{cardLimit:1,artifact:1}});
 enc('darkmist','easy',4,['55727845','26082117']);enc('fiends','easy',4,['47084486','33746252']);enc('mistgimmick','easy',4,['55727845','39806198']);
 enc('gameciel','hard',4,['55063751']);enc('dogoran','hard',4,['93332803']);enc('honorark','hard',4,['48739166']);
 enc('nibiru','elite',4,['27204311']);
 sig('57314798',{overlay:2});sig('97403510',{overlay:1});
 last('57314798',[d(.15,5)],'Numeron Storm');last('97403510',[heal(2500),up(400)],'Heart-eartH Chaos Xyz');

 // ---- Act 5 · ARC-V ----
 sig('11317977',{sheepToken:1});sig('3841833',{fluffToken:1});sig('30068120',{tuner:sc(5,150)});sig('90432163',{tuner:sc(5,150)});
 sig('65247798',{},{random:true});sig('19580308',{tuner:sc(5,200)});sig('3117804',{barricade:1});sig('25629622',{spellBarrier:sc(5,120)});
 sig('11039171',{enrage:sc(5,50)});sig('63251695',{},{random:true});sig('15951532',{parry:1});sig('45533023',{overlay:1});
 sig('47198668',{lifeDrain:sc(5,150)});sig('24550676',{enrage:sc(5,25)});sig('55885348',{spellBarrier:sc(5,150)});
 if(C.enemies['35272499'])C.enemies['35272499'].moves.b={name:'Predator Counter',ops:[ap('poison',sc(5,150)),ap('frail',1)]};
 if(C.enemies['41209827'])C.enemies['41209827'].moves.c={ops:[d(.3,2),ap('poison',sc(5,100))]};
 E('59438930',[1800,2100],900,[mv([d(.5)]),mv([b(.4)])],{powers:{handTrap:1,handTrapReady:1}});
 E('15308295',[2200,2500],1000,[mv([b(.5)],'Comic Relief'),mv([d(.5)])],{powers:{parry:1}});
 E('51028231',[2400,2700],1500,[mv([d(.5)]),mv([up(200)],'Sassy Rookie')],{powers:{tuner:sc(5,150)}});
 enc('ghostogre','easy',5,['59438930','90432163']);enc('abysscast','easy',5,['15308295','51028231']);enc('sheepfold','easy',5,['11317977','3841833']);
 enc('frightdance','hard',5,['11039171','30068120']);enc('superheavy2','hard',5,['3117804','65247798']);
 last('13331639',[d(.25,4)],'Supreme King\'s Wrath');last('43387895',[strip,heal(2000),up(300)],'Starving Feast');last('96733134',[ap('parry',2,S),d(.5)],'Pendulum Overlord');

 // ---- Act 6 · VRAINS: Link opponents raise Link Arrows ----
 for(const [id,n] of [['41999284',120],['2857636',150],['38342335',150],['41463181',200],['32448765',150],['47946130',150],['72529749',200],['86066372',150],['85289965',150]])sig(id,{linkGuard:sc(6,n)/2});
 sig('26889158',{tuner:sc(6,100)});sig('42790071',{handTrap:1,handTrapReady:1});sig('52927340',{spellBarrier:sc(6,100)});sig('61283655',{cardLimit:1});
 sig('97688360',{enrage:sc(6,40)});sig('24073068',{enrage:sc(6,40)});sig('68464358',{lastWill:sc(6,300)});sig('36492575',{parry:1});
 sig('67748760',{barricade:1});sig('21887175',{parry:2});
 E('14558127',[1800,2100],900,[mv([d(.5)]),mv([b(.4)])],{powers:{handTrap:1,handTrapReady:1}});
 E('23434538',[1600,1900],800,[mv([d(.55)]),mv([b(.3)])],{powers:{maxxC:sc(6,40)}});
 E('5043010',[8200,8600],2500,[mv([d(.5)]),mv([b(.5)],'Firewall'),mv([d(.3,2)])],{powers:{linkGuard:sc(6,100),artifact:1}});
 enc('handtraps','easy',6,['14558127','23434538']);enc('linkuribohs','easy',6,['41999284','26889158']);
 enc('linkrush','hard',6,['2857636','68464358','41999284']);enc('cyberse','hard',6,['32448765','61283655']);
 enc('firewall','elite',6,['5043010']);
 sig('31833038',{lifeDrain:sc(6,60)});sig('5821478',{cardLimit:1});sig('11738489',{linkGuard:sc(6,100)});
 last('31833038',[d(.15,5)],'Borreload Full Burst');last('5821478',[lose(800),ap('frail',1)],'Topologic Gumblar',.4);last('11738489',[summon('41999284'),heal(2000),up(300)],'Ignister Ascension');
}
