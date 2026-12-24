// Project-specific destinations for the shared particle cloud. Coordinates are
// CSS pixels relative to the viewport centre. The host handles inertia and drawing.
function createProjectScenes(particles) {
  const tau = Math.PI * 2;
  const { sin, cos, abs, min, max, exp, sqrt } = Math;
  const clamp = x => max(0, min(1, x));
  const fract = x => x - Math.floor(x);
  const bell = x => exp(-x*x);
  const themes = {
    shiji: [['#89efe0','#36abab','#ff9962','#ffdf9d'], ['#18695d','#65a39e','#e65323','#af6a19']],
    bounce: [['#ffe981','#ffa21a','#f86a38','#fff9da'], ['#98520a','#db8104','#cf4020','#392d19']],
    movie: [['#ff694d','#d7324b','#ffbf84','#fff0cb'], ['#bb291b','#99253f','#cd6034','#7a3707']],
    icons: [['#8ae7da','#adaaff','#f5c480','#89bffd'], ['#107d70','#6553ab','#ad6212','#2764a4']]
  };
  // Sample the outlines once, so animation never needs to read pixels from a
  // file:// image or measure SVG paths during a frame.
  function outline(d, resolution = 350) {
    const path = document.createElementNS('http://www.w3.org/2000/svg', 'path');
    path.setAttribute('d', d);
    const length = path.getTotalLength();
    return Array.from({length: resolution}, (_, n) => path.getPointAtLength(length*n/resolution));
  }
  const pagoda = outline('M0 0V10M-4 6H4 M0 9Q8 16 22 15L16 19H-16L-22 15Q-8 16 0 9 M-14 19V26H14V19 M-14 25L-25 29L-19 32H19L25 29L14 25 M-16 32V39H16V32 M-16 38L-27 42L-21 45H21L27 42L16 38 M-18 45V52H18V45 M-18 51L-30 55L-23 58H23L30 55L18 51 M-20 58V65H20V58 M-20 64L-33 69L-26 72H26L33 69L20 64 M-22 72V87H22V72 M-30 88H30 M-34 92H34', 900);
  const tile = outline('M-29 -50H29Q50 -50 50 -29V29Q50 50 29 50H-29Q-50 50 -50 29V-29Q-50 -50 -29 -50Z');
  const glyphs = [
    'M-28 0H28Q26 21 11 21H-11Q-26 21 -28 0 M-16 21L-19 26 M16 21L19 26 M21 -1V-20L11 -26 M6 -24Q-4 -24 1 -14L12 -20Z M5 -12V-9 M10 -14V-11',
    'M-25 3H19Q16 20 -3 20Q-22 20 -25 3 M19 3L30 -7 M-26 24H24 M-12 -6L-20 -20Q-6 -25 -12 -6 M4 -10a4 4 0 1 0 .1 0 M13 -25L21 -21L16 -16Z',
    'M-9 13H-27V-22H27V13H9 M-9 8H-22V-17H22V8H9 M-7 3a7 7 0 1 0 14 0a7 7 0 1 0 -14 0 M-6 11H6L4 26H-4Z M-2 15H2V19H-2Z',
    'M-14 -3V-21Q-9 -30 -4 -21V-3 M-21 -3H3L8 21H-26Z M-17 19L-16 10 M-9 19V10 M-1 19L-2 10 M9 1H26 M13 9H20 M14 20H26',
    'M-9 -25A26 26 0 1 0 24 7A22 22 0 0 1 -9 -25 M8 -27L13 -19L23 -19L16 -11L18 -2L8 -7L-1 -2L1 -11L-6 -19L4 -19Z',
    'M-10 10L10 -10 M-26 3L-21 -2L2 21L-3 26Z M-28 13L-25 10L-10 25L-13 28Z M-2 -21L3 -26L26 -3L21 2Z M10 -25L13 -28L28 -13L25 -10Z',
    'M-28 0H28V20H-28Z M-24 0V-6Q-24 -16 -14 -16Q-4 -16 -4 -6V0 M-21 -23a7 7 0 1 0 14 0a7 7 0 1 0 -14 0 M3 0V-5Q11 -16 19 -5V0 M5 -17a6 6 0 1 0 12 0a6 6 0 1 0 -12 0',
    'M-10 -18a10 10 0 1 0 20 0a10 10 0 1 0 -20 0 M0 2Q-10 -6 -23 -4V19Q-11 17 0 25Q11 17 23 19V-4Q10 -6 0 2V25 M-23 3H-28V12H-23 M23 3H28V12H23',
    'M-29 -11L-14 -25L1 -11M-24 -15V0H-4V-15 M4 -19H22V-3M-21 5V19H-5 M5 5a7 7 0 1 0 14 0a7 7 0 1 0 -14 0 M0 26Q12 6 24 26',
    'M-29 -5L0 -29L29 -5 M-23 -9V24H23V-9 M-8 -6a8 8 0 1 0 16 0a8 8 0 1 0 -16 0 M-14 23Q0 -6 14 23'
  ].map(d => outline(d));
  particles.forEach(p => {
    p.u = p.turn/tau;
    p.v = p.phase/6.28;
    p.seed = (p.mass-.68)/.64;
  });

  let w, h, t, narrow, unit, mx, my, speed = 0, filmOffset = 0;
  let pulse = null, age, impact, waveX, waveY;
  const output = {};
  function plot(x, y, color, weight) {
    output.x = x;
    output.y = y;
    output.color = color;
    output.size = weight;
    return output;
  }
  function tap(x, y, project) {
    pulse = { x, y, project, time: performance.now() };
  }

  // The ridge, pagoda and setting sun share a skyline. The reflected sun
  // fragments into small horizontal strokes as the lake ripples outward.
  function shiji(p, i) {
    const bank = -.144*h;
    const sunX = -.177*w, sunY = bank - (narrow ? .092 : .112)*h;
    const radius = min(w*.061, h*.082);
    const u = p.u, v = p.v;
    if (i%12 === 0) {
      const r = sqrt(v) * radius;
      return plot(sunX + r*cos(p.turn), sunY + r*sin(p.turn), u > .54 ? 4 : 3, 1.08);
    }
    if (i%12 === 1) {
      const node = pagoda[Math.floor(u*pagoda.length)];
      const s = min(w/540, h/530);
      return plot(w*.196 + node.x*s + p.jitter*.48, bank + (node.y-111)*s + p.z*.012, node.y < 18 || (node.y % 13 < 3) ? 4 : 1, .9);
    }
    if (i%12 < 6) {
      const x = (u-.5)*w;
      const layer = i%12-2;
      const ridge = .02 + .06*layer/3 + .023*sin(17*u + layer + t*.11) + .034*cos(24*u + layer*.9) + .011*cos(51*u+t*.16);
      const summit = max(.015, ridge*(narrow ? .59 : .92), .057*bell((u-.696)*20));
      const y = bank - h*max(.001,summit) * (1-v**4) + p.jitter;
      return plot(x,y,layer < 2 ? 1 : 2, .56+.33*(1-v));
    }
    const row = Math.floor(v*32)/32;
    const x = (u-.5)*w;
    const y = h*(.137 + row*.248);
    const distance = impact && Math.hypot(x-waveX, (y-waveY)*2);
    const ripple = impact && impact * bell((distance-age*350)/58)*sin(distance*.075-age*22);
    const swell = 6*sin(x*.013 + t*1.07 + row*10) + 3*sin(x*.03 - t*1.4 + row*26);
    const reflection = abs(x-sunX + 15*sin(row*62+t)) < radius*(.42+row*.96);
    return plot(x + 5*sin(row*60+t), y + unit*(swell + ripple*30 + p.jitter), reflection ? (p.seed>.5 ? 3 : 4) : (v<.38 ? 1 : 2), (.98-.39*row) * (.7+.42*cos(row*81+u*22+t)) + .23);
  }

  // Broken activity rings, with a moving bright head and a spring impulse
  // travelling round each lane after a tap.
  const laneColors = [3,2,1,2];
  const beats = [];
  let hitAngle, ringRadius, stretch, lift;
  function prepareRings() {
    hitAngle = Math.atan2(waveY,waveX);
    ringRadius = min(w*(narrow ? .435 : w <= 860 ? .304 : .336),h*.388);
    stretch = narrow ? 1 : max(1,min(1.64, w*.295/ringRadius));
    lift = .042*sin(t*3.4);
    for (let i=0; i<4; i++) beats[i] = Math.pow(max(0,cos(t*3.4 - i*.57)),8);
  }
  function bounce(p, i) {
    const lane = i%4;
    const angle = p.turn + lane*1.92 + t*(.42+lane*.095);
    const gap = p.u < .085+lane*.036;
    const peak = exp(-p.u*16);
    const arc = impact && Math.acos(cos(angle-hitAngle));
    const thump = impact && impact * bell((arc-age*4.8)/.56);
    const beat = beats[lane];
    const r = ringRadius;
    const radial = r*(.69+lane*.098 + .03*beat + .12*thump);
    let x, y;
    if (gap) {
      const tick = Math.round(p.turn*17)/17 + lane*1.92 + t*(.42+lane*.095);
      const rr = radial + (p.v-.5)*r*.036;
      x = cos(tick)*rr;
      y = sin(tick)*rr;
    } else {
      const spread = (p.v-.5)*r*(.014+peak*.098)+p.jitter;
      x = cos(angle)*(radial + spread);
      y = sin(angle)*(radial + spread);
    }
    const weight = gap ? .55 : .79 + peak*.6 + beat*.18;
    return plot(x*stretch*(1-lift), y*(1+lift) + x*.075, peak>.17 || thump>.48 ? 4 : laneColors[lane], weight);
  }

  // Counter-moving film bands. The perforations and frame dividers share
  // the same film pitch so they stay registered as the film advances.
  function movie(p, i) {
    const sign = i%2 ? 1 : -1;
    const breadth = min(h*.177,w*.235);
    const pitch = breadth*1.52;
    const range = w + pitch*2;
    const n = Math.ceil(range/pitch);
    const frame = Math.floor(p.u*n);
    const offset = sign>0 ? filmOffset : -filmOffset;
    const part = Math.floor(i/2)%10;
    let x, y;
    let color = sign < 0 ? 1 : 2;
    if (part < 3) {
      x = p.v;
      y = p.seed > .5 ? .5 : -.5;
    } else if (part < 7) {
      const hole = Math.floor(p.v*8);
      const edge = fract(p.v*8)*4;
      const s = p.seed > .5 ? 1 : -1;
      x = (hole + .5)/8 + (edge < 1 ? edge-.5 : edge < 2 ? .5 : edge < 3 ? 2.5-edge : -.5)*.072;
      y = s*.409 + (edge < 1 ? -.5 : edge < 2 ? edge-1.5 : edge < 3 ? .5 : 3.5-edge)*.078;
      color = 3;
    } else {
      x = part === 7 ? 0 : p.v;
      y = part === 7 ? (p.v-.5)*.63 : (part===8 ? .315 : -.315);
    }
    const u = fract((frame+x+offset)/n+.5)-.5;
    const xx = u*n*pitch;
    const curve = sin(xx/w*5.6+t*.32+sign*.6);
    const center = narrow && sign < 0 ? min(h*.245, h*.466 - 108 - breadth*.565) : h*.245;
    const yy = sign*(center + h*.034*curve) + y*breadth*(1+.13*curve);
    const shine = bell((xx/w-.45*sin(t*.75+sign))/ .105);
    return plot(xx+p.jitter*.55, yy+p.z*.017, shine>.77 ? 4 : color, .85+.4*shine);
  }

  const cells = [];
  function layoutIcons() {
    const tablet = w > 740 && w <= 960;
    const size = min(narrow ? w*.216 : w*.126, h*(narrow ? .098 : .208));
    for (let i=0; i<10; i++) {
      const side = i >= 8;
      const a = i%4 - 1.5;
      let x = side ? (i===8 ? -1 : 1)*w*(tablet ? .257 : .288) : a*size*1.23;
      let y = side ? 0 : (i<4 ? -1 : 1)*(h*.245+size*.042*a*a);
      if (narrow) {
        const pair = i%5 >= 3;
        x = pair ? (i%5===3 ? -1 : 1)*w*.32 : (i%5-1)*w*.28;
        y = (i<5 ? -1 : 1)*h*(pair ? .12 : .243);
      }
      const distance = Math.hypot(mx-x, my-y);
      const hover = clamp(1-distance/(size*1.45));
      const pulse = impact*bell((Math.hypot(waveX-x,waveY-y)-age*530)/122);
      const glow = max(hover, pulse, Math.pow(.5+.5*cos(t*1.65-i*.86),6));
      const tilt = .075*sin(i*3.4+t*.58)*(1-hover);
      const s = size/100*(1+.105*glow)*(tablet && side ? .86 : 1);
      cells[i] = {x: x + sin(i+1.1*t)*size*.03, y:y + cos(i*.9+t)*size*.046, c:cos(tilt)*s, s:sin(tilt)*s, glow};
    }
  }
  function icons(p, i) {
    const index = i%10;
    const cell = cells[index];
    const border = p.seed < .45;
    const path = border ? tile : glyphs[index];
    const node = path[Math.floor(p.u*path.length)];
    const weight = (border ? .62+.4*cell.glow : 1.04+.24*cell.glow)*(narrow ? .82 : 1);
    const color = border || cell.glow > .75 ? 1+index%4 : 0;
    return plot(cell.x + node.x*cell.c-node.y*cell.s + p.jitter*.55, cell.y + node.y*cell.c+node.x*cell.s + p.z*.014, color, weight);
  }
  const scenes = {shiji, bounce, movie, icons};
  function prepare(project, width, height, time, dt, pointer, still) {
    w = width;
    h = height;
    t = time;
    narrow = w <= 740 && h > w;
    unit = min(h/720, w/720);
    mx = still ? Infinity : pointer.x;
    my = still ? Infinity : pointer.y;
    age = pulse && pulse.project === project && !still ? time - pulse.time/1000 : 10;
    impact = clamp(1-age*.76);
    waveX = pulse?.x ?? 0;
    waveY = pulse?.y ?? 0;
    if (project==='bounce') prepareRings();
    if (project==='icons') layoutIcons();
    if (project==='movie') {
      const target = Number.isFinite(mx) ? mx/w*1.75 + .17 : .17;
      speed += (target-speed)*.095*dt;
      filmOffset = still ? 0 : filmOffset + (speed+impact*1.4)*dt/60;
    }
    return { sample: scenes[project], theme: themes[project] };
  }
  // At the midpoint of each morph the cloud follows a continuous curve.
  // Phase controls its twist, so reversing the scroll retraces the same arc.
  function bridge(project, index, width, height, time, phase) {
    const turn = (phase-.5)*2.4;
    const radius = min(width*.405, height*.39);
    const stretch = min(1.65, width*.348/radius);
    const spin = turn + time*.115;
    const trail = {};
    return (p,i) => {
      const a = p.turn + spin;
      const lane = (p.layer-4)/4;
      const spread = lane + p.jitter*.025;
      let x, y;
      if (index === 1 || project === 'bounce' || project === 'movie') {
        // The gateway flattens into the lake, then the running track unspools
        // into film and its two edges fold into the icon grid.
        const side = i%2 ? 1 : -1;
        const u = p.u-.5;
        const wave = u*tau + side*.7 + turn;
        const curl = sin(wave*1.5+time*.53);
        const twist = cos(wave-time*.28);
        x = u*width*1.05;
        if (index === 1) {
          y = side*.208 + curl*.055 + spread*(.056+.045*twist);
        } else if (project === 'bounce') {
          x *= .88+.1*cos(wave);
          y = side*(.205+.10*twist) + spread*(.052+.042*curl);
        } else {
          x *= .78;
          y = side*(.222+.057*cos(wave*2+time*.48)) + spread*.073*twist;
        }
        y *= height;
      } else {
        // Peel the monogram into a vortex, wind the lake into lanes, then
        // draw the icons together around the little computer in About.
        const closing = project === 'icons';
        const r = radius*(.79+.105*sin(3*a+spin) + spread*(.116+.083*cos(2*a+time*.27)));
        const angle = a+lane*.33;
        x = cos(angle)*r*stretch;
        y = sin(angle)*r;
        if (index === 0) y += x*.16*sin(spin);
        if (project === 'shiji') y += radius*.14*sin(a*2+time*.37);
        if (closing) {
          x = x*.84 + width*.12*phase;
          y = y*.68 - x*.25;
        }
      }
      trail.x = x + p.jitter;
      trail.y = y + p.z*.035;
      return trail;
    };
  }
  return {prepare, tap, bridge};
}
