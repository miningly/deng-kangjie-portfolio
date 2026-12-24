(() => {
  const mark = document.querySelector('.particle-mark');
  const canvas = document.querySelector('.ink-field');
  const caption = document.querySelector('.shape-caption');
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const screens = [...document.querySelectorAll('.intro,.walkway,#about')];
  const count = matchMedia('(max-width: 740px)').matches ? 6200 : 14600;
  const cloud = new Float32Array(count * 4);
  const accents = ['#ff5025', '#e9532c', '#ed951a', '#ff4625', '#269a89'];
  const shapes = ['DK.', '一碗面', '哑铃', '场记板', '家'];
  const image = document.createElement('canvas');
  image.width = 640;
  image.height = 360;
  const paint = image.getContext('2d', { willReadFrequently: true });
  const random = Math.random;
  const noise = () => random() + random() + random() - 1.5;

  // Each monochrome shape is sampled once. The red channel marks accent particles.
  function drawShape(id) {
    paint.clearRect(0, 0, 640, 360);
    paint.save();
    paint.fillStyle = paint.strokeStyle = 'black';
    paint.lineCap = paint.lineJoin = 'round';
    function fill(path, accent = false) {
      paint.fillStyle = accent ? 'red' : 'black';
      paint.fill(new Path2D(path), 'evenodd');
    }
    function stroke(path, width, accent = false) {
      paint.lineWidth = width;
      paint.strokeStyle = accent ? 'red' : 'black';
      paint.stroke(new Path2D(path));
    }
    if (id === 0) {
      paint.transform(1, 0, -.18, 1, 71, 55);
      fill('M0 0H102C188 0 233 46 233 124C233 205 185 250 102 250H0Z M75 62V188H99C138 188 156 168 156 124C156 81 138 62 99 62Z');
      fill('M248 0H321V98L402 0H491L391 115L485 250H395L338 166L321 185V250H248Z');
      fill('M503 187H566V250H503Z', true);
    } else if (id === 1) {
      stroke('M160 168H480C461 264 411 302 320 302S179 264 160 168ZM261 322H379', 25);
      stroke('M241 119C280 78 208 72 242 32M320 119C359 78 287 72 321 32M399 119C438 78 366 72 400 32', 23, true);
    } else if (id === 2) {
      paint.translate(320,180);
      paint.rotate(-.54);
      stroke('M-184 0H184', 34);
      [-1,1].forEach(side => {
        stroke('M' + side*106 + ' -88v176', 48);
        stroke('M' + side*158 + ' -51v102', 32, true);
      });
    } else if (id === 3) {
      stroke('M167 144H473V280Q473 314 439 314H201Q167 314 167 280ZM167 144L154 86L452 22L465 80Z', 23);
      stroke('M234 125l34-65M334 104l34-65', 20);
      fill('M287 173L379 227L287 282Z', true);
    } else {
      stroke('M155 156L320 26L485 156M192 130V314H448V130', 25);
      stroke('M244 313V288A76 76 0 0 1 396 288V313', 20);
      fill('M320 105a42 42 0 1 0 .1 0', true);
    }
    paint.restore();
    const pixels = paint.getImageData(0, 0, 640, 360).data;
    const inside = [];
    for (let i = 0; i < pixels.length; i += 4) {
      if (pixels[i + 3] > 125) inside.push(i / 4);
    }
    const points = new Float32Array(count * 3);
    const fuzz = id === 0 ? 1 : .56;
    for (let i = 0; i < points.length; i += 3) {
      const pixel = inside[Math.floor(random() * inside.length)];
      const blur = (5 + 22 * random() ** 4 + 67 * random() ** 32) * fuzz;
      points[i] = pixel % 640 - 320 + noise() * blur;
      points[i + 1] = Math.floor(pixel / 640) - 180 + noise() * blur;
      points[i + 2] = pixels[pixel * 4] / 255;
    }
    return points;
  }

  // A single point buffer, with a Canvas 2D renderer for browsers without WebGL.
  function renderer() {
    const gl = canvas.getContext('webgl', { alpha: true, antialias: false, depth: false });
    if (!gl) {
      const ctx = canvas.getContext('2d');
      return palette => {
        const colors = [];
        for (let i = 0; i < palette.length; i += 3) {
          colors.push(`rgb(${palette[i]*255},${palette[i+1]*255},${palette[i+2]*255})`);
        }
        ctx.clearRect(0, 0, canvas.width, canvas.height);
        ctx.globalAlpha = .86;
        for (let i = 0; i < cloud.length; i += 4) {
          const size = cloud[i + 2];
          ctx.fillStyle = colors[cloud[i + 3]];
          ctx.fillRect(cloud[i] - size / 2, cloud[i + 1] - size / 2, size, size);
        }
      };
    }
    const program = gl.createProgram();
    function shader(type, source) {
      const part = gl.createShader(type);
      gl.shaderSource(part, source);
      gl.compileShader(part);
      gl.attachShader(program, part);
      gl.deleteShader(part);
    }
    shader(gl.VERTEX_SHADER, `
      attribute vec4 point;
      uniform vec2 dimensions;
      uniform vec3 palette[25];
      varying lowp vec3 color;
      void main() {
        vec2 xy = point.xy / dimensions * 2.0 - 1.0;
        gl_Position = vec4(xy.x,-xy.y,0.,1.);
        gl_PointSize = point.z;
        color = palette[int(point.w)];
      }`);
    shader(gl.FRAGMENT_SHADER, `
      precision mediump float;
      varying lowp vec3 color;
      void main() {
        float mask = 1.0 - smoothstep(.22, .5, length(gl_PointCoord - vec2(.5)));
        gl_FragColor = vec4(color,mask * .94);
      }`);
    gl.linkProgram(program);
    if (!gl.getProgramParameter(program, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(program));
    gl.useProgram(program);
    const location = gl.getAttribLocation(program, 'point');
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER, cloud.byteLength, gl.DYNAMIC_DRAW);
    gl.vertexAttribPointer(location, 4, gl.FLOAT, false, 0, 0);
    gl.enableVertexAttribArray(location);
    gl.enable(gl.BLEND);
    gl.blendFuncSeparate(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA, gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
    const dimensions = gl.getUniformLocation(program, 'dimensions');
    const swatches = gl.getUniformLocation(program, 'palette[0]');
    return palette => {
      gl.viewport(0, 0, canvas.width, canvas.height);
      gl.clear(gl.COLOR_BUFFER_BIT);
      gl.uniform2f(dimensions, canvas.width, canvas.height);
      gl.uniform3fv(swatches, palette);
      gl.bufferSubData(gl.ARRAY_BUFFER, 0, cloud);
      gl.drawArrays(gl.POINTS, 0, count);
    };
  }

  let draw = renderer();
  const targets = [drawShape(0)];
  const particles = Array.from({ length: count }, (_, i) => ({
    x: noise() * 1160, y: noise() * 750, z: noise() * 90,
    vx: 0, vy: 0, phase: random() * 6.28, turn: random() * Math.PI * 2,
    layer: i % 9, dust: random() < .055, jitter: noise() * 2.2,
    mass: .68 + random() * .64, size: 1.13 + random() ** 1.35 * 2.55
  }));
  const projects = createProjectScenes(particles);
  const dark = ['#ff78be', '#67ebe3', '#d9ed72', '#9684f6'];
  const light = ['#cc2857', '#127a79', '#af710c', '#5641c9'];
  let width, height, scale, dpr, frame, last = 0, id = 0;
  let orbit;
  const pointer = { x: Infinity, y: Infinity };
  const mascot = document.querySelector('.pal-slot');

  // Cache the paths in CSS pixels. Equal-distance samples keep the straight
  // sections and rounded corners of a frame equally dense.
  function buildGateway() {
    const compact = width <= 740;
    const landscape = height < 540 && width > height;

    const points = new Float32Array(count * 2);
    const ring = document.createElementNS('http://www.w3.org/2000/svg', 'path');
    for (let layer = 0; layer < 9; layer++) {
      const f = layer / 8;
      let w = Math.min(width * .32, height * .6) * (.56 + 1.28 * f ** 2);
      let h = w * .60;
      let r = w * .13;
      if (compact && !landscape) {
        w = width * (.295 + f*f*.36);
        h = Math.min(height * .32, width * .64) * (.42 + f*f*1.1);
        r = Math.min(35, h * .33);
      }
      if (landscape) {
        w = width * (.21 + f*.27);
        h = height * (.15 + .36*f);
        r = h * .26;
      }
      r = Math.min(w, h, r);
      ring.setAttribute('d', `M${-w+r} ${-h}H${w-r}Q${w} ${-h} ${w} ${-h+r}V${h-r}Q${w} ${h} ${w-r} ${h}H${-w+r}Q${-w} ${h} ${-w} ${h-r}V${-h+r}Q${-w} ${-h} ${-w+r} ${-h}Z`);
      const length = ring.getTotalLength();
      // Reuse a small lookup table instead of querying SVG for every point.
      const samples = Array.from({length: 192}, (_, n) => ring.getPointAtLength(length * n / 192));
      for (let i = layer; i < count; i += 9) {
        const p = particles[i];
        const k = p.turn / (2 * Math.PI) * samples.length;
        const from = samples[Math.floor(k)];
        const to = samples[(Math.floor(k)+1) % samples.length];
        const ratio = k % 1;
        points[2*i] = from.x + ratio * (to.x-from.x);
        points[2*i+1] = from.y + ratio * (to.y-from.y);
      }
    }
    return points;
  }

  let path;
  function resize() {
    width = canvas.clientWidth;
    height = canvas.clientHeight;
    dpr = Math.min(devicePixelRatio || 1, 2);
    canvas.width = Math.round(width * dpr);
    canvas.height = Math.round(height * dpr);
    scale = Math.min(width / (width <= 740 ? 785 : 1300), height / 790);
    path = buildGateway();
    const box = mascot.getBoundingClientRect();
    orbit = { x: box.left + box.width / 2 - width/2, y: box.top + scrollY + box.height / 2, r: box.width * .61 };
    request();
  }

  function request() {
    if (!document.hidden && !frame) frame = requestAnimationFrame(render);
  }

  const clamp = n => Math.max(0, Math.min(1, n));
  const smooth = n => n*n*(3-2*n);
  const mix = (a,b,f) => a + (b-a)*f;
  const first = new Float32Array(cloud.length);
  const second = new Float32Array(cloud.length);
  const palette = new Float32Array(25*3);
  const lastScreen = screens.length - 1;

  // Sample each live scene into a separate buffer before preparing its neighbour.
  // Both buffers use the same particle IDs throughout the scroll.
  function sample(index, buffer, t, dt, still) {
    const project = screens[index].dataset.project;
    const art = project && projects.prepare(project, width, height, t, dt, pointer, still);
    const points = targets[id];
    const compact = width <= 740;
    const baseSize = Math.max(.58, Math.min(1.55, scale)) * (count < 10000 ? 1.42 : 1);
    const tilt = Math.sin(t*.76)*.085;
    const orbitX = homeScroll.flight?.x ?? orbit.x;
    const orbitY = homeScroll.flight?.y ?? (orbit.y - scrollY - height/2);
    const orbitRadius = homeScroll.flight?.radius ?? orbit.r;
    const exit = smooth(clamp((-orbitY/height-.25)/.42));
    const layers = index === 1 && Array.from({length:9}, (_, n) => {
      const angle = Math.sin(t*.37+n*.25)*.11;
      const factor = 1 + .018*Math.sin(t + n*.5);
      return { cos: Math.cos(angle)*factor, sin: Math.sin(angle)*factor };
    });
    for (let i = 0; i < count; i++) {
      const p = particles[i];
      const b = i*4;
      if (art) {
        const point = art.sample(p, i);
        buffer[b] = point.x;
        buffer[b+1] = point.y;
        buffer[b+2] = point.size * p.size * (count < 10000 ? .96 : 1);
        buffer[b+3] = point.color;
        continue;
      }
      const motion = t * p.mass + p.phase;
      const wave = Math.sin(motion);
      const drift = Math.cos(motion * 1.4);
      if (index === 0) {
        const projection = scale * 1800 / (1800 - p.z);
        buffer[b] = (points[i*3] + wave*4 + p.z*tilt) * projection;
        buffer[b+1] = (points[i*3+1] + drift*4) * projection;
        buffer[b+2] = p.size * baseSize * (id ? .72 : 1) * (1 + .08*wave);
        buffer[b+3] = points[i*3+2];
      } else if (index === lastScreen) {
        const a = p.turn + t*.14;
        const r = orbitRadius * (1 + .06 * wave + p.z*.0018);
        const x = Math.cos(a)*r;
        buffer[b] = mix(orbitX+x, Math.cos(a)*width*.49, exit);
        buffer[b+1] = mix(orbitY+Math.sin(a)*r*.52-x*.22, Math.sin(a)*height*.49, exit);
        buffer[b+2] = i%6 === 0 ? p.size*.78 : 0;
        buffer[b+3] = p.layer%4 + 1;
      } else {
        const {cos,sin} = layers[p.layer];
        const u = path[i*2], v = path[i*2+1];
        buffer[b] = p.dust ? Math.sin(p.turn + t*.013)*width*.61 : u*cos - v*sin + p.jitter + wave*.85;
        buffer[b+1] = p.dust ? Math.sin(p.phase + t*.021)*height*.59 : u*sin + v*cos + p.jitter + drift*.85;
        buffer[b+2] = p.size * (.47 + p.layer*.041) * (compact ? .82 : 1) * (p.dust ? .8 : 1);
        buffer[b+3] = p.layer%4 + 1;
      }
    }
    const theme = art?.theme || [dark, light];
    const colors = new Float32Array(15);
    for (let i = 0; i < 5; i++) {
      const accent = index === 0 && i > 0 ? accents[id] : null;
      const day = parseInt((accent || theme[1][i-1] || '#10100f').slice(1),16);
      const night = parseInt((accent || theme[0][i-1] || '#faf9f5').slice(1),16);
      for (let j = 0; j < 3; j++) {
        const shift = 16 - j*8;
        colors[i*3+j] = mix((day>>shift)&255,(night>>shift)&255,homeScroll.night)/255;
      }
    }
    return colors;
  }

  function render(time) {
    frame = 0;
    const still = reduced.matches;
    const dt = Math.max(.08, Math.min(2, (time - last) / 16.67));
    last = time;
    const t = still ? 0 : time * .001;
    const damping = Math.pow(.765, dt);
    const position = homeScroll.position;
    const from = Math.floor(position);
    const to = Math.min(lastScreen, from+1);
    const phase = clamp((position-from-.12)/.76);
    const blending = phase > 0 && phase < 1;
    const weight = smooth(phase);
    const active = weight < .5 ? from : to;
    const project = screens[active].dataset.project;
    const start = sample(blending ? from : active, first, t, dt, still);
    const end = blending ? sample(to, second, t, dt, still) : start;
    // Blend each possible source/destination colour pair once, not per point.
    for (let a = 0; a < 5; a++) {
      for (let b = 0; b < 5; b++) {
        for (let j = 0; j < 3; j++) {
          palette[(a*5+b)*3+j] = mix(start[a*3+j],end[b*3+j],weight);
        }
      }
    }
    const compact = width <= 740;
    const radius = project === 'icons' ? (compact ? 5 : 11) : compact ? 18 : 28;
    const stream = blending && projects.bridge(screens[from].dataset.project, from, width, height, t, phase);
    for (let i = 0; i < count; i++) {
      const p = particles[i];
      const b = i*4;
      let x = first[b], y = first[b+1], size = first[b+2];
      const color = first[b+3]*5 + (blending ? second[b+3] : first[b+3]);
      if (blending) {
        // Individual strands leave and arrive slightly apart. The common
        // envelope reaches zero at both ends, also when scrolling backwards.
        const f = smooth(phase + (p.seed-.5)*.24*weight*(1-weight));
        const bend = 4*f*(1-f);
        const guide = stream(p,i);
        const cross = smooth(clamp((f-.28)/.44));
        x = mix(mix(x,second[b],cross),guide.x,bend);
        y = mix(mix(y,second[b+1],cross),guide.y,bend);
        size = mix(mix(size,second[b+2],f),p.size*.78,bend);
      }
      const wrapped = project === 'movie' && Math.abs(p.x-x)>width && p.x*x<0;
      if (still || wrapped) {
        p.x = x; p.y = y; p.vx = p.vy = 0;
      } else {
        const dx = p.x - pointer.x;
        const dy = p.y - pointer.y;
        const distance = dx*dx + dy*dy;
        if (distance < radius*radius) {
          const force = (1 - Math.sqrt(distance)/radius) ** 2 * .42 * dt;
          p.vx += (dx - dy*.18)*force;
          p.vy += (dy + dx*.18)*force;
        }
        const spring = project === 'movie' || project === 'bounce' ? .029 : .021 * p.mass;
        p.vx = (p.vx + (x-p.x) * spring * dt) * damping;
        p.vy = (p.vy + (y-p.y) * spring * dt) * damping;
        p.x += p.vx * dt;
        p.y += p.vy * dt;
      }
      cloud[b] = size*dpr > .38 ? (width*.5 + p.x) * dpr : -100;
      cloud[b+1] = (height*.5 + p.y) * dpr;
      cloud[b+2] = Math.max(1, size * dpr);
      cloud[b+3] = color;
    }
    draw(palette);
    if (!still) request();
  }
  function choose(index) {
    id = (index + shapes.length) % shapes.length;
    targets[id] ??= drawShape(id);
    clearPointer();
    caption.replaceChildren();
    const project = portfolioProjects[id-1];
    if (project) {
      const link = document.createElement('a');
      link.href = project.id + '.html';
      link.textContent = project.title + ' ↗';
      caption.append(link);
    }
    mark.setAttribute('aria-label', shapes[id] + '，点击切换到' + shapes[(id+1) % shapes.length]);
    request();
  }
  function clearPointer() { pointer.x = pointer.y = Infinity; }
  window.addEventListener('pointerdown', event => {
    if (reduced.matches || event.button !== 0 || event.target.closest('a, button, dialog')) return;
    const project = screens[Math.round(homeScroll.position)].dataset.project;
    if (project) projects.tap(event.clientX-width/2, event.clientY-height/2, project);
  });
  window.addEventListener('pointermove', event => {
    pointer.x = event.clientX - width / 2;
    pointer.y = event.clientY - height / 2;
  });
  window.addEventListener('pointerout', event => { if (!event.relatedTarget) clearPointer(); });
  window.addEventListener('pointerup', event => { if (event.pointerType !== 'mouse') clearPointer(); });
  window.addEventListener('scroll', request, {passive:true});
  window.addEventListener('pointercancel', clearPointer);
  mark.addEventListener('click', () => choose(id + 1));
  mark.addEventListener('keydown', event => {
    if (event.key === 'ArrowLeft' || event.key === 'ArrowRight') {
      event.preventDefault();
      choose(id + (event.key === 'ArrowLeft' ? -1 : 1));
    }
    if (event.key === 'Escape') choose(0);
  });
  const observer = new ResizeObserver(resize);
  observer.observe(canvas);
  observer.observe(mascot);
  new MutationObserver(request).observe(document.documentElement, {attributes:true, attributeFilter:["data-theme"]});
  reduced.addEventListener('change', request);
  document.addEventListener('visibilitychange', request);
  document.querySelector('.mode').addEventListener('click', request);
  canvas.addEventListener('webglcontextlost', event => event.preventDefault());
  canvas.addEventListener('webglcontextrestored', () => { draw = renderer(); request(); });
  resize();
  mark.disabled = false;
  mark.classList.add('ready');
})();
