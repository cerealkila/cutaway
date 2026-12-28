import { K, P, R, Y, B, O, G, T, S, svg, t, mid, ln, arr, r, c, p, wheel, person, foil, car } from './draw.js';
import { MORE, CHAPTERS as PLAN } from './lessons2.js';
// Words, pictures and questions. All drawings are original.
const FIRST = [
{ id: 'grip', title: 'Grip', color: '#b7cc9f', line: 'How hard the tyres can hold the road',
  lead: 'Everything a car does goes through the bit of rubber touching the road. That rubber can only hold so much. Add brake and turn above until the arrow leaves the ring.',
  cards: [
    ['A small patch does the work', 'A tyre is big, but only a flat patch at the bottom touches the road. Braking, turning and accelerating all go through it.',
      svg('A tyre standing on the road, and the small patch it leaves', r(0, 150, 340, 40, S) + wheel(98, 86, 66) + r(68, 146, 60, 7, R) + p('M205 40h92v110h-92z', T) + [0, 1, 2, 3].map(i => r(205, 52 + i * 26, 92, 3, S)).join('') + p('M213 78q38 -10 76 0v32q-38 10 -76 0z', R) + arr(200, 132, 142, 148, K, 4))],
    ['One suitcase, two packers', 'Think of grip as a suitcase. Braking wants space in it and so does turning. Fill it with one and there is no room left for the other.',
      svg('An open suitcase packed with braking on one side and turning on the other', r(50, 52, 240, 110, K, 'rx="12"') + r(60, 62, 220, 90, P, 'rx="5"') + ln('M140 52V36h60v16', K, 8) + r(66, 68, 128, 78, B, 'rx="4"') + r(200, 68, 74, 78, Y, 'rx="4"') + t(130, 113, 'braking', `${mid} fill="#fff"`) + t(237, 113, 'turning', mid))],
    ['Swap one for the other', 'A good corner is a smooth swap. The driver lets go of the brake while adding steering, then takes steering away while adding power.',
      svg('A corner with braking on the way in, turning in the middle and power on the way out', ln('M40 215C40 90 90 58 345 58', S, 62, 'stroke-linecap="butt"') + ln('M24 200C40 100 118 78 340 40', P, 3, 'stroke-dasharray="8 9"') + c(40, 138, 17, B) + c(98, 84, 17, Y) + c(262, 52, 17, R) + t(92, 156, 'brake') + t(134, 122, 'turn') + t(240, 116, 'power'))],
    ['The limit moves', 'Rain, cold tyres, dust or worn rubber all shrink the limit. A corner that was easy ten minutes ago may not be easy now.',
      svg('Three rings, large for dry, medium for wet and small for icy', [[78, 62, 'Dry'], [196, 42, 'Wet'], [286, 14, 'Icy']].map(([x, q, n]) => c(x, 82, q, 'none', `stroke="${P}" stroke-width="7"`) + c(x, 82, 5, K) + t(x, 174, n, mid)).join('') + arr(78, 82, 112, 58, K, 5) + arr(196, 82, 230, 58, K, 5) + arr(286, 82, 320, 58, R, 5))]
  ],
  quiz: [
    ['A driver is using all the grip to brake. What happens if they also turn the wheel?', ['The car turns as normal', 'The car slides wide', 'The brakes get stronger'], 1, 'All the grip is already spent on braking, so there is none left to turn with.'],
    ['Why do drivers ease off the brake as they turn in?', ['To free up grip for turning', 'To cool the engine', 'To save fuel'], 0, 'Less braking leaves more of the same limit for cornering.'],
    ['Which of these makes the limit smaller?', ['A louder engine', 'A dry track', 'A wet track'], 2, 'Water gets between rubber and road, so the tyre can hold less.']
  ] },
{ id: 'downforce', title: 'Downforce', color: '#9ccbe6', line: 'Using air to press the car down',
  lead: 'An F1 car uses the air to push itself into the road. The faster it goes, the harder it is pushed. Slide the speed up, then look at the wing slice.',
  cards: [
    ['An aeroplane wing, flipped', 'A plane’s wing is shaped to be pushed up. Turn that shape upside down and the push goes down instead. That is an F1 wing.',
      svg('A plane wing pushed up and an upside-down car wing pushed down', foil(28, 108, 'scale(1 -1)', P, `stroke="${K}" stroke-width="3"`) + arr(90, 62, 90, 22, B, 7) + foil(188, 92, '', R) + arr(246, 122, 246, 166, B, 7) + t(88, 166, 'plane', mid) + t(246, 50, 'F1 car', mid))],
    ['Fast air pushes less', 'Air squeezed under the wing speeds up, and its pressure drops. Slower air on top presses harder. The difference is the downforce.',
      svg('Slow air above a wing and fast air below it', foil(96, 86, 'scale(1.15)', P, `stroke="${K}" stroke-width="3"`) + [34, 50].map(y => ln(`M20 ${y}C100 ${y + 14} 200 ${y - 2} 320 ${y - 20}`, O, 5, 'stroke-dasharray="16 16"')).join('') + [0, 11, 22].map(k => ln(`M20 ${118 + k * 1.3}C90 ${128 + k} 170 ${140 + k * 0.7} 320 ${92 + k * 1.3}`, B, 5, 'stroke-dasharray="34 9"')).join('') + t(20, 22, 'slow, high pressure') + t(20, 178, 'fast, low pressure'))],
    ['Double the speed, four times the push', 'Downforce grows with speed multiplied by itself. In a slow hairpin there is very little. In a fast sweep there is a huge amount.',
      svg('One block of push at 100 kilometres an hour and four blocks at 200', r(62, 92, 48, 48, B) + [0, 1].map(i => [0, 1].map(j => r(196 + i * 52, 40 + j * 52, 48, 48, B)).join('')).join('') + t(86, 168, '100 km/h', mid) + t(246, 168, '200 km/h', mid))],
    ['A hand on the trolley', 'Load a trolley with bricks and its wheels press harder, but it gets slow to move and hard to stop. Lean on it with your hand and the wheels press harder with nothing added to haul about. Downforce is the hand.',
      svg('A trolley full of bricks next to a trolley with a hand pressing on it', [[22, 0], [198, 1]].map(([x, h]) => `<g transform="translate(${x} 0)">` + p('M10 70h104l-12 62h-78z', P, `stroke="${K}" stroke-width="4"`) + ln('M114 70l16 -14', K, 5) + ln('M30 132v14M98 132v14', K, 5) + c(30, 152, 9, T) + c(98, 152, 9, T) + (h ? p('M52 0h22v44h22q8 0 8 8t-8 8H30q-8 0 -8 -8t8 -8h22z', B) + arr(62, 82, 62, 118, B, 7) : [0, 1, 2].map(i => r(28 + i * 24, 98, 21, 14, R) + r(28 + i * 24, 114, 21, 14, R)).join('') + [0, 1].map(i => r(38 + i * 24, 82, 21, 14, R)).join('')) + '</g>').join(''))]
  ],
  quiz: [
    ['Speed goes from 100 to 300 km/h. Downforce becomes about…', ['3 times bigger', '6 times bigger', '9 times bigger'], 2, 'Three times the speed, multiplied by itself, is nine.'],
    ['Where is the air pressure lower on an F1 wing?', ['Underneath', 'On top', 'The same on both sides'], 0, 'Air speeds up underneath and its pressure falls, so the wing is pushed down.'],
    ['Why not just make the car heavier to press the tyres down?', ['Heavy cars are not allowed', 'Extra weight is hard to turn, stop and speed up', 'Tyres ignore weight'], 1, 'Weight loads the tyres too, but it also has to be hauled round every corner.']
  ] },
{ id: 'drag', title: 'Drag', color: '#d3dbe0', line: 'The air pushing back',
  lead: 'Air has to be shoved out of the way, and it shoves back. These three shapes are the same width, but the air treats them very differently.',
  cards: [
    ['Walking in a pool', 'Walk through chest-deep water and it pushes back on you. Try to run and it pushes back far more. Air does the same, but you need speed to notice.',
      svg('A person wading through water with the water pushing back', person(140, 150, Y, 1.6) + p('M0 96q21 -12 42 0t42 0t42 0t42 0t42 0t42 0t42 0t42 0t42 0V190H0Z', B, 'opacity=".82"') + arr(300, 128, 190, 128, P, 8) + arr(48, 60, 96, 60, K, 6))],
    ['The mess behind matters', 'A blunt back end leaves a pocket of churned, low-pressure air that pulls backwards. A long tail lets the air close up gently, so there is far less pull.',
      svg('A brick with swirling air behind it and a teardrop with smooth air behind it', r(56, 22, 52, 52, P, `stroke="${K}" stroke-width="3"`) + ln('M20 14H112C160 10 200 14 320 10M20 82H112C160 86 200 82 320 88', B, 4) + [[142, 36], [182, 56], [222, 38], [262, 58]].map(([x, y]) => ln(`M${x} ${y}a9 9 0 1 1 9 9a15 15 0 0 1 -15 -13`, R, 4)).join('') + p('M56 138C56 108 100 112 180 138C100 164 56 168 56 138Z', P, `stroke="${K}" stroke-width="3"`) + ln('M20 122C50 98 100 100 180 128Q240 134 320 132M20 154C50 178 100 176 180 148Q240 142 320 144', B, 4))],
    ['Speed gets expensive', 'Double the speed and drag is four times bigger. Beating the air at that speed takes eight times the power, because you are pushing harder and faster.',
      svg('Speed doubling, drag four times bigger and power eight times bigger', [['speed', 2, B], ['drag', 4, Y], ['power', 8, R]].map(([n, k, f], i) => Array.from({ length: k }, (_, j) => r(54 + i * 90, 144 - j * 16, 52, 13, f)).join('') + t(80 + i * 90, 178, n, mid) + t(80 + i * 90, 136 - k * 16 + 16, '×' + k, mid)).join(''))],
    ['Pick your wing for the track', 'Big wings press the car down but catch more air. A track with long straights suits slim wings. A twisty one suits big wings.',
      svg('A slim wing for a track with long straights and a big wing for a twisty track', ln('M30 60h92a14 14 0 0 1 0 30h-92a15 15 0 0 1 0 -30Z', S, 9) + r(38, 130, 84, 9, K) + r(32, 118, 6, 38, K) + r(122, 118, 6, 38, K) + ln('M210 40c40 -8 24 26 50 20s40 -24 46 2s-30 18 -26 34s-34 14 -40 0s-46 -4 -44 -20s-8 -32 14 -36Z', S, 9) + r(218, 114, 84, 32, K) + r(212, 110, 6, 48, K) + r(302, 110, 6, 48, K) + t(80, 180, 'slim', mid) + t(260, 180, 'big', mid))]
  ],
  quiz: [
    ['Which shape has the least drag here?', ['The brick', 'The teardrop', 'The ball'], 1, 'Its long tail lets the air close up again without a churned pocket.'],
    ['Double the speed and drag becomes…', ['Four times bigger', 'Twice as big', 'No different'], 0, 'Drag follows speed multiplied by itself, just like downforce.'],
    ['Why run a slim rear wing on a track with long straights?', ['It looks better', 'It gives more grip in corners', 'Less drag means a higher top speed'], 2, 'You give up some cornering grip to go faster on the straights.']
  ] },
{ id: 'load', title: 'Load transfer', color: '#f3c6a5', line: 'Why the car leans on some tyres more',
  lead: 'Brake, and the front tyres get pressed harder. Turn left, and the right side does. Drag the dot and watch the discs. A bigger disc means more load on that tyre.',
  cards: [
    ['A tray of drinks', 'Stop suddenly with a tray of drinks and the liquid climbs up the front of every glass. The drink wants to keep moving. So does the car.',
      svg('Glasses on a tray with the drink piling up at the front', r(40, 146, 250, 9, K) + [66, 146, 226].map(x => p(`M${x} 78h48l-5 68h-38z`, P, `stroke="${K}" stroke-width="4"`) + p(`M${x + 2.4} 116L${x + 46} 90L${x + 41.5} 143h-35z`, O)).join('') + arr(120, 40, 230, 40, B, 7) + t(40, 45, 'stopping'))],
    ['The weight stays put', 'The car weighs the same while it brakes, and that weight does not slide forward. What changes is how the four tyres share it.',
      svg('A car on two scales, reading 50 and 50, then 60 and 40 under braking', [[8, 0, '50', '50'], [176, 3, '60', '40']].map(([x, a, m, n]) => `<g transform="translate(${x} 0)"><g transform="rotate(${-a} 78 104)">` + car(8, 108, 0.78, P) + '</g>' + r(14, 112, 46, 34, a ? R : Y, 'rx="4"') + r(98, 112, 46, 34, Y, 'rx="4"') + t(37, 135, m, `${mid}${a ? ' fill="#fff"' : ''}`) + t(121, 135, n, mid) + t(79, 172, a ? 'braking' : 'steady', mid) + '</g>').join(''))],
    ['Low and wide wins', 'A tall van tips its load across more than a low, wide car does. That is why racing cars sit so close to the ground.',
      svg('A tall narrow van leaning next to a low wide racing car', `<g transform="rotate(7 80 146)">${r(46, 34, 68, 100, P, `stroke="${K}" stroke-width="4" rx="8"`)}${r(56, 46, 48, 30, B, 'rx="3"')}</g>` + r(44, 128, 16, 30, T, 'rx="4"') + r(102, 128, 16, 30, T, 'rx="4"') + p('M214 118h72l10 24h-92z', P, `stroke="${K}" stroke-width="4"`) + c(250, 112, 10, R) + r(176, 122, 28, 36, T, 'rx="5"') + r(296, 122, 28, 36, T, 'rx="5"') + r(0, 158, 340, 5, K))],
    ['Uneven sharing costs grip', 'Press a tyre twice as hard and it gives you less than twice the grip. So two tyres sharing evenly beat one working hard and one barely touching.',
      svg('Two evenly loaded tyres giving more total grip than two unevenly loaded ones', [[40, [50, 50], 92], [196, [82, 18], 78]].map(([x, l, tot]) => l.map((v, i) => r(x + i * 44, 118 - v, 34, v, i || v < 60 ? Y : R)).join('') + r(x, 118, 78, 4, K) + r(x, 134, tot, 16, B) + t(x, 172, l[0] === 50 ? 'even, more grip' : 'uneven, less')).join(''))]
  ],
  quiz: [
    ['The driver brakes hard. Which tyres are pressed harder?', ['The rear tyres', 'All four equally', 'The front tyres'], 2, 'The car wants to keep going, so it leans onto its front tyres.'],
    ['You lock the springs solid. Does load still move?', ['Yes, just the same', 'No, it stops', 'Only when turning'], 0, 'The lean goes away but the load still shifts. Braking and turning cause it, not soft springs.'],
    ['Which car shifts the least load in a corner?', ['Tall and narrow', 'Low and wide', 'Tall and wide'], 1, 'A low centre of gravity and wide wheels both cut the amount that moves across.']
  ] },
{ id: 'temperature', title: 'Tyre temperature', color: '#e3d3ea', line: 'Not too cold, not too hot',
  lead: 'Tyres only grip well in a band of temperatures. The skin heats in seconds, but the middle takes laps. Use the pace buttons to get both into the green and hold them there.',
  cards: [
    ['Cold chewing gum', 'Cold gum is stiff and will not stick to anything. Warm it up and it squashes into every little gap. Tyre rubber does the same with a rough road.',
      svg('Stiff cold rubber resting on top of bumps and warm rubber squashed into them', [[14, 0], [180, 1]].map(([x, w]) => `<g transform="translate(${x} 0)">` + p('M0 160V116l14 -16l14 18l18 -24l18 22l16 -14l18 20l16 -24l18 22l14 -10V160Z', S) + (w ? p('M0 56V116l14 -16l14 18l18 -24l18 22l16 -14l18 20l16 -24l18 22l14 -10V56Z', '#4fae6a') : r(4, 50, 138, 44, B, 'rx="8"')) + t(73, 34, w ? 'warm' : 'cold', mid) + '</g>').join(''))],
    ['A pie with a frozen middle', 'The skin of a tyre can be hot while the rubber below is still cold, like a pie taken out too soon. A driver who only warms the skin runs out of grip quickly.',
      svg('A slice of pie with a hot crust and a cold filling', p('M50 74Q170 30 290 74L270 142H70Z', O) + p('M74 88Q170 58 266 88L254 130H86Z', B) + ln('M50 74Q170 30 290 74', K, 5) + [130, 170, 210].map(x => ln(`M${x} 38c-8 -8 8 -14 0 -24`, R, 5)).join('') + t(170, 112, 'still cold', `${mid} fill="#fff"`) + r(40, 142, 260, 8, K))],
    ['Bending makes heat', 'Bend a paperclip back and forth and it gets warm. A tyre squashes and springs back every time it goes round, and that warms it from the inside. Sliding mostly heats the skin.',
      svg('A tyre squashing flat where it meets the road, with heat coming from inside', r(0, 152, 340, 38, S) + p('M100 88a70 70 0 1 1 140 0c0 34 -16 50 -34 64h-72c-18 -14 -34 -30 -34 -64Z', T) + p('M116 88a54 54 0 1 1 108 0c0 24 -12 40 -26 48h-56c-14 -8 -26 -24 -26 -48Z', O) + c(170, 84, 36, G) + c(170, 84, 9, K) + arr(66, 128, 108, 134, R, 6) + arr(274, 128, 232, 134, R, 6))],
    ['Slow laps let it leak away', 'Behind the safety car the tyres hardly work, so heat leaves faster than it arrives. That is why drivers weave and brake in short bursts before a restart.',
      svg('A weaving line behind a slow car and a cooling thermometer', ln('M10 120C40 70 60 70 84 118S130 168 156 118S196 82 214 104', P, 5, 'stroke-dasharray="10 9"') + `<g transform="translate(284 128) scale(-.42 .42)">${car(0, 0, 1, Y)}</g>` + r(306, 24, 18, 110, P, `rx="9" stroke="${K}" stroke-width="4"`) + c(315, 146, 17, B, `stroke="${K}" stroke-width="4"`) + r(311, 96, 8, 44, B) + arr(290, 40, 290, 92, K, 5))]
  ],
  quiz: [
    ['The skin is hot but the middle is cold. What should the driver expect?', ['Full grip straight away', 'Less grip than the skin suggests', 'A puncture'], 1, 'The rubber below still has to squash into the road, and cold rubber is too stiff.'],
    ['What warms a tyre from the inside?', ['Being squashed on every turn', 'The colour of the rubber', 'The air outside'], 0, 'Squashing and springing back turns some of the energy into heat.'],
    ['Tyres are too hot. What helps?', ['Pushing harder', 'Weaving', 'Backing off for a while'], 2, 'Less work means less heat going in, so the tyre can cool.']
  ] },
{ id: 'graining', title: 'Graining', color: '#c9cdbd', line: 'When a tyre goes bobbly',
  lead: 'Slide a tyre that is hot on the outside and cold inside, and the skin tears into tiny rolls that stick to it. Move through the laps and compare driving styles.',
  cards: [
    ['Like bobbles on a jumper', 'Rub a woolly jumper enough and loose fibres roll up into bobbles that cling to it. Graining is the same thing happening to rubber.',
      svg('A jumper with bobbles on its sleeves', p('M112 34q58 28 116 0l62 34l-24 74l-30 -12v52H104v-52l-30 12l-24 -74z', B) + ln('M134 42q36 16 72 0', P, 5) + [[72, 96], [84, 112], [92, 88], [66, 80], [252, 92], [266, 108], [262, 78], [244, 110], [150, 120], [168, 134], [186, 116], [160, 98]].map(([x, y]) => c(x, y, 6, P)).join(''))],
    ['Riding on the crumbs', 'The little rolls hold the rest of the tread off the road. The tyre has lost hardly any rubber, but much of it is no longer touching.',
      svg('Rubber held above the road by rolled-up crumbs', r(0, 134, 340, 56, S) + r(20, 44, 300, 62, T, 'rx="6"') + r(20, 98, 300, 8, R) + [58, 122, 186, 250, 298].map(x => c(x, 120, 14, T, `stroke="${P}" stroke-width="3"`)).join('') + [90, 154, 218].map(x => arr(x, 112, x, 131, Y, 3)).join(''))],
    ['How it starts', 'Push hard on fresh tyres and the skin gets soft while the rubber below stays cold and stiff. The soft layer drags across the road, stretches and tears.',
      svg('A soft hot layer tearing away from a stiff cold layer', r(30, 34, 280, 50, B) + p('M30 84h280v18l-18 10l-20 -8l-22 14l-24 -12l-24 16l-26 -14l-24 14l-26 -16l-24 14l-24 -14l-24 10l-24 -12z', O) + r(0, 142, 340, 48, S) + t(170, 66, 'cold and stiff', `${mid} fill="#fff"`) + arr(120, 126, 230, 126, R, 6) + t(238, 134, 'slide'))],
    ['It can clean itself up', 'If the driver calms down and stops the sliding, the rolls wear away and smooth rubber comes back. Easing in for a few laps can avoid most of it.',
      svg('A bobbly tyre surface becoming smooth again', [[14, 1], [192, 0]].map(([x, b]) => r(x, 60, 134, 70, T, 'rx="8"') + (b ? Array.from({ length: 15 }, (_, i) => c(x + 16 + (i % 5) * 25 + (i % 2) * 4, 74 + Math.floor(i / 5) * 21, 7, G)).join('') : ln(`M${x + 16} 78h70M${x + 16} 90h40`, S, 4))).join('') + arr(153, 95, 187, 95, K, 5) + t(81, 158, 'grained', mid) + t(259, 158, 'clean again', mid))]
  ],
  quiz: [
    ['Why does graining cost grip?', ['The tyre runs out of rubber', 'The air leaks out', 'The rolls keep the tread off the road'], 2, 'Very little rubber is lost. It is just being held away from the track.'],
    ['When is graining most likely?', ['Pushing hard on cold tyres', 'Driving slowly on warm ones', 'Sitting in the pits'], 0, 'A hot skin on a cold, stiff middle tears easily when it slides.'],
    ['Can a grained tyre get better?', ['No, it is ruined', 'Yes, if the sliding stops', 'Only if it rains'], 1, 'The rolls can wear off faster than new ones form.']
  ] }
];

// The full course in order. Each chapter lists its lessons.
const BY = Object.fromEntries([...FIRST, ...MORE].map(l => [l.id, l]));
const TONES = ['#b7cc9f', '#9ccbe6', '#f3c6a5', '#d3dbe0', '#e3d3ea', '#f4d98a', '#c9cdbd', '#a9d6c8'];
export const CHAPTERS = PLAN.map(ch => ({ ...ch, lessons: ch.ids.map(id => BY[id]) }));
export const LESSONS = CHAPTERS.flatMap(ch => ch.lessons.map(l => Object.assign(l, { chapter: ch.id })));
LESSONS.forEach((l, i) => { l.color = l.color || TONES[(i * 3) % 8]; });

// Every part you can tap in the garage. `lesson` opens a lesson.
export const PARTS = {
  frontWing: ['Front wing', 'The first part to meet the air. It presses the front tyres down and steers air around the wheels.', 'frontwing'],
  nose: ['Nose', 'Carries the front wing. In a head-on crash it crushes on purpose, to soak up the hit.', 'nose'],
  tyreCut: ['Front tyre, cut open', 'Behind the tread is a thinner, tougher body, then the wheel and its brake disc.', 'brakes'],
  tyreFront: ['Front tyre', 'Does the steering and a large share of the braking.', 'grip'],
  suspension: ['Suspension', 'Thin arms that hold the wheels and let them move over bumps.', 'suspension'],
  halo: ['Halo', 'A titanium hoop that keeps large objects away from the driver’s head.', 'halo'],
  cell: ['Survival cell', 'A very strong carbon fibre shell around the driver. The rest of the car bolts onto it.', 'cell'],
  podL: ['Sidepods', 'Air goes in at the front and through radiators that cool the engine.', 'sidepods'],
  podR: ['Sidepods', 'Air goes in at the front and through radiators that cool the engine.', 'sidepods'],
  cover: ['Engine cover', 'A light shell that keeps air flowing smoothly to the rear wing. The red edge shows where we cut it.', 'anatomy'],
  engine: ['Engine', 'A small turbo V6 sitting behind the driver. An electric motor helps it out.', 'engine'],
  gearbox: ['Gearbox', 'Passes the engine’s turning force to the rear wheels.', 'gearbox'],
  floor: ['Floor', 'Air squeezed under here speeds up and sucks the car down. It makes a large share of the downforce.', 'floor'],
  rearWing: ['Rear wing', 'Presses the rear tyres down, and catches a lot of air while doing it.', 'rearwing'],
  tyreRear: ['Rear tyres', 'Wider than the fronts, because all the engine’s push goes through them.', 'traction']
};
export const PART_ORDER = ['frontWing', 'nose', 'tyreCut', 'tyreFront', 'suspension', 'halo', 'cell', 'podL', 'cover', 'engine', 'gearbox', 'floor', 'rearWing', 'tyreRear'];
