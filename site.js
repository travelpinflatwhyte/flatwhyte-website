/* Flatwhyte home page. Plain JavaScript: no libraries and no build step. */

// Writes the page's changing values into elements marked data-text and data-set.
class View {
  setState(next) { Object.assign(this.state, next); this.render(); }
  render() {
    const all = this.values();
    const read = (path) => path.split('.').reduce((o, k) => o[k], all);
    this.slots = this.slots || [...document.querySelectorAll('[data-text],[data-set]')];
    for (const el of this.slots) {
      if (el.dataset.text) { const v = String(read(el.dataset.text)); if (el.textContent !== v) el.textContent = v; }
      if (el.dataset.set) for (const pair of el.dataset.set.split(';')) {
        const [name, path] = pair.split('=');
        const v = String(read(path));
        if (name[0] === '.') el.style.setProperty(name.slice(1), v);
        else if (el.getAttribute(name) !== v) el.setAttribute(name, v);
      }
    }
  }
}

// Land as a 2-degree grid, one bit per cell, 83N to 57S.
const LAND = 'AAAAAAAAf4AP/gAAAAAAAAAAAAAAAAAAAAAAAX/z///+AAAAAAAABAAAAAAAAAAAAAYd8P///wAA+AAAAAA8AAAAAAAAAAAwAnw////4AAIAAAAAAGAAAAAAAAAAADivwAf//wAAAAADAAf/wAHYAAAAAADoi3sAP//gAAAAAMAD///sAAAAgBgACfwz/AD/+gAAA4AEHf///+/8gBAP/7/nJdjwD/+AAAH/AA7f///////f4P//////h8H/gAAAf/6//f////////Mf/////9H4D8AeAA+ev///////////AP/////4A0B4AAAD5/////////////Af3////gHgA4AAAH5///////////LwAHgH///gHkAAAAAH4/////////+CIAABAB///4D+AAAAGCx/////////4A8AAIAAf///n/gAAAOCD/////////wA4AAAAAf///n/wAAAbP///////////AgAAAAAP/////wAAADf//////////9AAAAAAAF////0YAAAB///////////9AAAAAAAD////8EAAAB///////////5AAAAAAAD////2AAAAB/f5fP//////wAAAAAAAD////gAAAAfxnwPP//////jAAAAAAAD////AAAAAPCb3/n/////+CAAAAAAAD///8AAAAAfALf/n////+ECAAAAAAAB///8AAAAAGHQP/n/////mMAAAAAAAA///8AAAAAH+Ai///////E8AAAAAAAAf//wAAAAAP/AA///////BgAAAAAAAAP//gAAAAAf/73///////gAAAAAAAAAD/AQAAAAAf////f/////gAAAAAAAAAF+AQAAAAB///+/n/////AAAAAAAAAAC+AAAAAAB///+f0H////AAAAAAAAAAAeAwAAAAD////f/B///8gAAAAAAAAAAeGEAAAAH////v+B/z/AAAAAAAAAAAAPMAgAAAD////n+A/B+gAAAAAAAAAAAD8AAAAAD////n4AeB/AgAAAAAAAAAAAPAAAAAH////3gAcAfAgAAAAAAAAAAADAAAAAD////6AAcAfggAAAAAAAAAAABDwAAAD////8wAMATAIAAAAAAAAAAAAr/AAAB/////gAKASAAAAAAAAAAAAAAH/gAAA/////gACAAAIAAAAAAAAAAAAH/8AAAaH///AAAAsGAAAAAAAAAAAAAH/+AAAAB//+AAAAUOAAAAAAAAAAAAAP/+AAAAB//8AAAAYegAAAAAAAAAAAAP//gAAAD//4AAAAMeBgAAAAAAAAAAAP//8AAAB//wAAAAGdiuAAAAAAAAAAAf///AAAA//wAAAACAQHgAAAAAAAAAAP///gAAA//wAAAABwAHwgAAAAAAAAAH///AAAA//wAAAAACIDQIAAAAAAAAAH//+AAAAf/wAAAAAAAAAAAAAAAAAAAD//+AAAA//wgAAAAABxAAAAAAAAAAAD//+AAAA//wgAAAAAPxgBAAAAAAAAAA//8AAAA//jgAAAAAf5gAAAAAAAAAAAf/8AAAA//DgAAAAAf/gAAAAAAAAAAAf/8AAAAf/DAAAAAD//4CAAAAAAAAAAf/wAAAAf/DAAAAAH//4AAAAAAAAAAAf/AAAAAf+CAAAAAH//8AAAAAAAAAAAf/AAAAAP8AAAAAAH//+AAAAAAAAAAA/+AAAAAP8AAAAAAH//+AAAAAAAAAAA/+AAAAAH4AAAAAAD//+AAAAAAAAAAA/8AAAAAHwAAAAAADwf8AAAAAAAAAAA/gAAAAAAAAAAAAACAH4AIAAAAAAAAB/wAAAAAAAAAAAAAAAD4AEAAAAAAAAB+AAAAAAAAAAAAAAAAAAAGAAAAAAAAB6AAAAAAAAAAAAAAAAAwAMAAAAAAAAA8AAAAAAAAAAAAAAAAAQAYAAAAAAAAB4AAAAAAAAAAAAAAAAAAAwAAAAAAAAB4AAAAAAAAAAAAAAAAAAAAAAAAAAAADwAAAAAAAAAACAAAAAAAAAAAAAAAAADgAAAAAAAAAAAAAAAAAAAAAAAAAAAABwAAAAAAAAAAAAAAAAAAAAAAAAAAAAAwAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA=';
// Phones get half-size Earth images.
const SMALL = Math.min(screen.width, screen.height) < 700 ? '-small' : '';
const DAY = 'images/earth-day' + SMALL + '.webp';
const MAPS = 'images/earth-maps' + SMALL + '.jpg'; // red: city lights, green: height, blue: clouds
// Small Earth images that show first, while the full ones load.
const FIRST = ['images/earth-day-first.webp', 'images/earth-maps-first.jpg'];
const LIFT = 0.52; // keeps the plane high on the globe, where it shows first
const LEG = 11; // seconds for each trip
const HOME_NEWS = ['Landed. Mum knows.', 'Landed. Dad can sleep.', 'Landed. Your sister saw.', 'Landed. The kids know.', 'Landed. Everyone knows.', 'Landed. Home again.'];
const VERT = `#version 300 es
out vec2 p;
void main() { p = vec2(gl_VertexID == 1 ? 3. : -1., gl_VertexID == 2 ? 3. : -1.); gl_Position = vec4(p, 0., 1.); }`;
const FRAG = `#version 300 es
precision highp float;
in vec2 p;
out vec4 ink;
uniform sampler2D day, maps;
uniform vec4 turn;
uniform vec3 sun;
uniform float drift;
const float PI = 3.14159265;
void main() {
  vec2 q = p / 0.77907;
  float r = length(q), aa = fwidth(r);
  vec3 sv;
  float sx = sun.x * turn.x + sun.z * turn.y, sz = sun.z * turn.x - sun.x * turn.y;
  sv = vec3(sx, sun.y * turn.z - sz * turn.w, sun.y * turn.w + sz * turn.z);
  float side = dot(vec3(q / max(r, 0.001), 0.), sv);
  float halo = pow(clamp(1. - (r - 1.) / 0.2, 0., 1.), 2.8) * mix(0.12, 0.32, smoothstep(-0.4, 0.6, side));
  vec3 haze = vec3(1., 0.8, 0.45), gold = vec3(1., 0.74, 0.28);
  vec3 v = vec3(q, sqrt(max(0., 1. - r * r)));
  float z1 = v.z * turn.z - v.y * turn.w;
  vec3 n = vec3(v.x * turn.x - z1 * turn.y, v.y * turn.z + v.z * turn.w, v.x * turn.y + z1 * turn.x);
  float lon = atan(n.x, n.z), lat = asin(clamp(n.y, -1., 1.));
  vec2 uv = vec2(lon / (2. * PI) + 0.5, 0.5 - lat / PI);
  vec2 dx = dFdx(uv), dy = dFdy(uv);
  dx.x -= floor(dx.x + 0.5); dy.x -= floor(dy.x + 0.5);
  vec3 land = textureGrad(day, uv, dx, dy).rgb;
  vec3 map = textureGrad(maps, uv, dx, dy).rgb;
  vec2 cu = uv + vec2(drift, 0.);
  float cloud = smoothstep(0.06, 0.95, textureGrad(maps, cu, dx, dy).b);
  vec3 east = vec3(cos(lon), 0., -sin(lon)), north = cross(n, east);
  float e = 1. / 2048.;
  float hx = textureGrad(maps, uv + vec2(e, 0.), dx, dy).g - textureGrad(maps, uv - vec2(e, 0.), dx, dy).g;
  float hy = textureGrad(maps, uv - vec2(0., e), dx, dy).g - textureGrad(maps, uv + vec2(0., e), dx, dy).g;
  vec3 bump = normalize(n - 2.2 * (hx * east + hy * north));
  float up = dot(n, sun), lit = max(0., dot(bump, sun));
  float light = smoothstep(-0.1, 0.2, up);
  float sea = smoothstep(0.02, 0.16, land.b - land.r);
  float shade = smoothstep(0.1, 0.95, textureGrad(maps, cu + vec2(dot(sun, east), -dot(sun, north) * 2.) * 0.0022, dx, dy).b);
  vec3 ground = pow(land, vec3(0.82)) * vec3(1.06, 1.05, 1.08);
  ground = mix(vec3(dot(ground, vec3(0.3, 0.59, 0.11))), ground, 1.12);
  vec3 col = ground * (0.1 + 1.35 * pow(lit, 0.8)) * (1. - 0.45 * shade);
  float glint = pow(max(0., dot(reflect(-sv, v), vec3(0., 0., 1.))), 36.);
  col += sea * glint * vec3(1., 0.93, 0.8) * 0.5 * (1. - cloud);
  col = mix(col, vec3(1.) * (0.12 + 1.02 * pow(max(0., up), 0.7)), cloud * 0.86);
  float dusk = exp(-pow((up - 0.03) / 0.085, 2.));
  col *= mix(vec3(1.), vec3(1.35, 0.86, 0.62), dusk * 0.6);
  vec3 dark = ground * vec3(0.035, 0.05, 0.09) + vec3(0.008, 0.014, 0.032) + cloud * vec3(0.018, 0.024, 0.04);
  float lamps = smoothstep(0.03, 0.5, map.r);
  dark += (lamps * vec3(1.5, 1.02, 0.52) + pow(map.r, 0.6) * vec3(0.5, 0.28, 0.1)) * (1. - 0.6 * cloud);
  col = mix(dark, col, light);
  float rim = pow(1. - v.z, 2.6);
  col += haze * rim * (0.12 + 0.5 * smoothstep(-0.25, 0.5, up));
  float ball = 1. - smoothstep(1. - aa, 1. + aa, r);
  vec3 back = gold * halo;
  ink = vec4(mix(back, clamp(col, 0., 1.), ball), mix(halo, 1., ball));
}`;
class Page extends View {
  state = { i: 2, t: 0.5, leave: 1260, leg: 0, step: 0 };

  isLand(lat, lon) {
    const r = Math.round((83 - lat) / 2);
    if (r < 0 || r > 70) return false;
    const c = ((Math.round((lon + 179) / 2) % 180) + 180) % 180;
    const k = r * 180 + c;
    return (this.bits.charCodeAt(k >> 3) & (128 >> (k & 7))) !== 0;
  }

  start() {
    this.bits = atob(LAND);
    this.quiet = window.matchMedia('(prefers-reduced-motion: reduce)');
    const vec = (lat, lon) => {
      const a = lat * Math.PI / 180, o = lon * Math.PI / 180;
      return [Math.cos(a) * Math.sin(o), Math.sin(a), Math.cos(a) * Math.cos(o)];
    };
    this.dots = [];
    for (let lat = 83; lat >= -57; lat -= 2.1) {
      const n = Math.round(360 * Math.cos(lat * Math.PI / 180) / 2.1);
      for (let j = 0; j < n; j++) {
        const lon = -180 + 360 * j / n;
        if (this.isLand(lat, lon)) this.dots.push(vec(lat, lon));
      }
    }
    // One traveller, round the world, one leg at a time.
    const stops = [['Delhi', 28.6, 77.2], ['London', 51.5, -0.1], ['New York', 40.7, -74], ['San Francisco', 37.8, -122.4], ['Tokyo', 35.7, 139.7], ['Singapore', 1.35, 103.8]];
    this.legs = stops.map((a, k) => {
      const b = stops[(k + 1) % stops.length], p0 = vec(a[1], a[2]), p1 = vec(b[1], b[2]);
      const w = Math.acos(p0[0] * p1[0] + p0[1] * p1[1] + p0[2] * p1[2]);
      const pts = [];
      for (let s = 0; s <= 72; s++) {
        const f = s / 72, p = Math.sin((1 - f) * w) / Math.sin(w), q = Math.sin(f * w) / Math.sin(w);
        const h = 1.004 + 0.1 * w * Math.sin(Math.PI * f);
        pts.push([0, 1, 2].map((d) => (p0[d] * p + p1[d] * q) * h));
      }
      return { from: a[0], to: b[0], pts };
    });
    this.nudge = 0;
    this.rest = 9;
    this.aim(0.45, 1);
    this.clock = this.quiet.matches ? LEG * 0.5 : 0;
    this.last = 0;
    this.seen = true;
    this.frame = this.frame.bind(this);
    this.wake = () => {
      cancelAnimationFrame(this.raf);
      this.last = 0;
      this.drawGlobe();
      if (!this.quiet.matches && this.seen) this.raf = requestAnimationFrame(this.frame);
    };
    this.quiet.addEventListener('change', this.wake);
    const g = this.globe;
    if (g) {
      this.watch = new IntersectionObserver((e) => { this.seen = e[e.length - 1].isIntersecting; this.wake(); });
      this.watch.observe(g);
      this.down = (e) => { this.drag = e.clientX; g.setPointerCapture(e.pointerId); g.style.cursor = 'grabbing'; };
      this.move = (e) => {
        if (this.drag == null) return;
        this.nudge += (e.clientX - this.drag) * 0.005;
        this.drag = e.clientX;
        if (this.quiet.matches) this.drawGlobe();
      };
      this.up = () => { this.drag = null; this.rest = 0; g.style.cursor = 'grab'; };
      g.addEventListener('pointerdown', this.down);
      g.addEventListener('pointermove', this.move);
      g.addEventListener('pointerup', this.up);
      g.addEventListener('pointercancel', this.up);
    }
    this.size = new ResizeObserver(() => this.drawMap());
    if (this.map) this.size.observe(this.map);
    this.drawMap();
    this.wake();
    this.loadEarth();
  }

  frame(now) {
    const dt = this.last ? Math.min(60, now - this.last) / 1000 : 0;
    this.last = now;
    if (this.gl || this.dotted) this.clock += dt;
    if (this.drag == null) {
      this.rest += dt;
      if (this.rest > 2.5) this.nudge *= Math.exp(-dt * 1.4);
    }
    const flight = this.trip();
    this.aim(flight.f, 1 - Math.exp(-dt * 1.5));
    this.drawGlobe();
    this.raf = requestAnimationFrame(this.frame);
  }

  // Where the current leg has got to: f is the share flown, step is the news to show.
  trip() {
    const n = Math.floor(this.clock / LEG), u = this.clock / LEG - n, leg = n % this.legs.length;
    const x = Math.min(1, Math.max(0, (u - 0.2) / 0.58)), f = x * x * (3 - 2 * x);
    const step = u < 0.11 ? 0 : u < 0.23 ? 1 : u < 0.79 ? 2 : 3;
    if (this.state.leg !== leg || this.state.step !== step) this.setState({ leg, step });
    this.leg = leg;
    return { leg, f };
  }

  // Turn the Earth so the plane stays in view, a little above the middle.
  aim(f, k) {
    const pts = this.legs[this.leg || 0].pts, p = pts[Math.round(f * (pts.length - 1))], r = Math.hypot(p[0], p[1], p[2]);
    const lon = Math.atan2(p[0], p[2]), lat = Math.asin(p[1] / r);
    let d = (-lon - this.spin) % (2 * Math.PI);
    if (d > Math.PI) d -= 2 * Math.PI;
    if (d < -Math.PI) d += 2 * Math.PI;
    this.spin += (this.spin === undefined ? 0 : d) * k;
    if (Number.isNaN(this.spin)) this.spin = -lon;
    this.tilt = (this.tilt || 0) + (lat - LIFT - (this.tilt || 0)) * k;
  }

  async loadEarth() {
    const cv = this.earth, gl = cv && cv.getContext('webgl2', { alpha: true, premultipliedAlpha: true, antialias: false });
    if (!gl) { this.useDots(); return; }
    try {
      const get = async (src) => {
        const res = await fetch(src);
        if (!res.ok) throw new Error('image ' + res.status);
        return createImageBitmap(await res.blob());
      };
      const load = (list) => Promise.all(list.map(get));
      const pics = await load(FIRST);
      const make = (type, src) => {
        const o = gl.createShader(type);
        gl.shaderSource(o, src); gl.compileShader(o);
        if (!gl.getShaderParameter(o, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(o));
        return o;
      };
      const pr = gl.createProgram();
      gl.attachShader(pr, make(gl.VERTEX_SHADER, VERT));
      gl.attachShader(pr, make(gl.FRAGMENT_SHADER, FRAG));
      gl.linkProgram(pr);
      if (!gl.getProgramParameter(pr, gl.LINK_STATUS)) throw new Error('link');
      gl.useProgram(pr);
      const most = gl.getExtension('EXT_texture_filter_anisotropic');
      const put = (pic, k) => {
        gl.activeTexture(gl.TEXTURE0 + k);
        gl.bindTexture(gl.TEXTURE_2D, gl.createTexture());
        gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, pic);
        gl.generateMipmap(gl.TEXTURE_2D);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.REPEAT);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
        if (most) gl.texParameterf(gl.TEXTURE_2D, most.TEXTURE_MAX_ANISOTROPY_EXT, 8);
        gl.uniform1i(gl.getUniformLocation(pr, k ? 'maps' : 'day'), k);
        pic.close();
      };
      pics.forEach(put);
      this.gl = gl;
      this.set = { turn: gl.getUniformLocation(pr, 'turn'), sun: gl.getUniformLocation(pr, 'sun'), drift: gl.getUniformLocation(pr, 'drift') };
      cv.addEventListener('webglcontextlost', () => { this.gl = null; this.useDots(); });
      this.reveal();
      // Now the sharp images. If they fail, the first ones stay.
      load([DAY, MAPS]).then((full) => { if (this.gl) { full.forEach(put); this.drawGlobe(); } }).catch(() => {});
    } catch (e) {
      this.gl = null;
      this.useDots();
    }
  }

  // Only for browsers that can't draw the real Earth.
  useDots() { this.dotted = true; this.reveal(); }

  reveal() {
    this.drawGlobe();
    this.earth.style.opacity = 1;
    this.globe.style.opacity = 1;
  }

  // The point on Earth with the sun straight overhead right now.
  sun() {
    const d = new Date(), day = (Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate()) - Date.UTC(d.getUTCFullYear(), 0, 0)) / 864e5;
    const hrs = d.getUTCHours() + d.getUTCMinutes() / 60, b = 2 * Math.PI * (day - 81) / 365;
    const late = 9.87 * Math.sin(2 * b) - 7.53 * Math.cos(b) - 1.5 * Math.sin(b);
    const lat = 0.4093 * Math.sin(b), lon = (12 - hrs - late / 60) * Math.PI / 12;
    return [Math.cos(lat) * Math.sin(lon), Math.sin(lat), Math.cos(lat) * Math.cos(lon)];
  }

  drawGlobe() {
    const cv = this.globe;
    if (!cv || !this.legs || !(this.gl || this.dotted)) return;
    const css = cv.clientWidth || 860, S = 860, px = Math.min(1800, Math.round(css * Math.min(2, window.devicePixelRatio || 1)));
    if (cv.width !== px) { cv.width = px; cv.height = px; }
    const c = cv.getContext('2d'), R = 335, m = S / 2, size = S / css;
    c.setTransform(px / S, 0, 0, px / S, 0, 0);
    c.clearRect(0, 0, S, S);
    const spin = this.spin + this.nudge;
    const cs = Math.cos(spin), sn = Math.sin(spin), ct = Math.cos(this.tilt), st = Math.sin(this.tilt);
    const turn = (p) => {
      const x = p[0] * cs + p[2] * sn, z = p[2] * cs - p[0] * sn;
      return [m + R * x, m - R * (p[1] * ct - z * st), p[1] * st + z * ct];
    };
    const gl = this.gl;
    if (gl) {
      const e = this.earth;
      if (e.width !== px) { e.width = px; e.height = px; }
      gl.viewport(0, 0, px, px);
      gl.uniform4f(this.set.turn, cs, sn, ct, st);
      gl.uniform3fv(this.set.sun, this.sun());
      gl.uniform1f(this.set.drift, this.clock * 0.00012);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    } else {
      const glow = c.createRadialGradient(m, m, R * 0.9, m, m, R * 1.22);
      glow.addColorStop(0, 'rgba(255,189,72,0.28)'); glow.addColorStop(0.4, 'rgba(255,190,80,0.08)'); glow.addColorStop(1, 'rgba(255,196,90,0)');
      c.fillStyle = glow; c.fillRect(0, 0, S, S);
      c.fillStyle = '#0a0e18';
      c.beginPath(); c.arc(m, m, R, 0, 6.2832); c.fill();
      c.fillStyle = '#a3aec8';
      c.beginPath();
      for (const p of this.dots) { const q = turn(p); if (q[2] > 0.05) { c.moveTo(q[0] + 2, q[1]); c.arc(q[0], q[1], 2, 0, 6.2832); } }
      c.fill();
    }
    const now = this.trip(), leg = this.legs[now.leg], q = leg.pts.map(turn), last = q.length - 1;
    const past = (o) => Math.hypot(o[0] - m, o[1] - m) > R;
    const shown = (o) => o[2] > 0 || past(o);
    const at = now.f * last, a = Math.min(last - 1, Math.floor(at)), u = at - a;
    const pos = [0, 1, 2].map((d) => q[a][d] + (q[a + 1][d] - q[a][d]) * u);
    c.lineCap = 'round';
    const line = (from, to, wide, inner, outer) => {
      for (const out of [false, true]) {
        c.strokeStyle = out ? outer : inner; c.lineWidth = wide * size;
        c.beginPath();
        for (let s = from; s < to; s++) if (shown(q[s]) && shown(q[s + 1]) && past(q[s + 1]) === out) { c.moveTo(q[s][0], q[s][1]); c.lineTo(q[s + 1][0], q[s + 1][1]); }
        c.stroke();
      }
    };
    line(0, last, 1.6, 'rgba(255,255,255,0.45)', 'rgba(11,98,214,0.35)');
    line(0, a, 3, '#ffffff', '#0b62d6');
    if (shown(pos) && shown(q[a])) { c.strokeStyle = past(pos) ? '#0b62d6' : '#ffffff'; c.beginPath(); c.moveTo(q[a][0], q[a][1]); c.lineTo(pos[0], pos[1]); c.stroke(); }
    c.font = '600 ' + 15 * size + 'px Raleway, sans-serif';
    c.textAlign = 'center';
    [[q[0], leg.from], [q[last], leg.to]].forEach(([o, name]) => {
      if (o[2] < 0.12) return;
      c.fillStyle = '#ffffff';
      c.shadowColor = 'rgba(0,5,20,0.9)'; c.shadowBlur = 8 * size;
      c.beginPath(); c.arc(o[0], o[1], 5 * size, 0, 6.2832); c.fill();
      c.fillText(name, o[0], o[1] + 25 * size);
      c.fillText(name, o[0], o[1] + 25 * size);
      c.shadowBlur = 0; c.shadowColor = 'transparent';
    });
    if (shown(pos)) {
      const g = 13 * size;
      c.save();
      c.translate(pos[0], pos[1]);
      c.rotate(Math.atan2(q[a + 1][1] - q[a][1], q[a + 1][0] - q[a][0]));
      c.fillStyle = past(pos) ? '#0b62d6' : '#ffffff';
      c.shadowColor = 'rgba(0,5,20,0.6)'; c.shadowBlur = past(pos) ? 0 : 7 * size;
      c.beginPath();
      [[1.25, 0], [1.05, -0.15], [0.4, -0.17], [-0.3, -1.1], [-0.6, -1.1], [-0.2, -0.17], [-0.8, -0.14], [-1.08, -0.48], [-1.28, -0.48], [-1.1, 0], [-1.28, 0.48], [-1.08, 0.48], [-0.8, 0.14], [-0.2, 0.17], [-0.6, 1.1], [-0.3, 1.1], [0.4, 0.17], [1.05, 0.15]].forEach((o, k) => c[k ? 'lineTo' : 'moveTo'](o[0] * g, o[1] * g));
      c.closePath(); c.fill();
      c.restore();
    }
    const chip = this.chip;
    if (chip && chip.offsetParent) {
      const room = chip.offsetParent.clientWidth, w = chip.offsetWidth, h = chip.offsetHeight;
      const x = room / 2 - css / 2 + pos[0] / size, y = pos[1] / size;
      chip.style.transform = 'translate(' + Math.max(12, Math.min(room - w - 12, x - w / 2)).toFixed(1) + 'px,' + (room < 600 && now.leg < 4 ? y + 48 : Math.max(4, y - h - 26)).toFixed(1) + 'px)';
      chip.style.opacity = shown(pos) ? 1 : 0;
    }
  }

  drawMap() {
    const cv = this.map;
    if (!cv || !cv.clientWidth) return;
    const W = cv.clientWidth, H = W / 2.3, dpr = Math.min(2, window.devicePixelRatio || 1);
    cv.width = W * dpr; cv.height = H * dpr;
    const c = cv.getContext('2d');
    c.scale(dpr, dpr);
    const k = W / 330, X = (lon) => (lon + 150) * k, Y = (lat) => (80 - lat) * k * 1.08;
    c.fillStyle = '#b9bcc4';
    const step = 4;
    for (let lat = 77; lat > -57; lat -= step / 1.08) for (let lon = -148; lon < 180; lon += step) {
      if (this.isLand(lat, lon)) { c.beginPath(); c.arc(X(lon), Y(lat), k * 1.3, 0, 6.2832); c.fill(); }
    }
    const s = Math.max(7, W / 62);
    [[28.6, 77.2], [51.5, -0.1], [1.35, 103.8], [-33.9, 151.2], [40.7, -74], [-13.2, -72.5], [-1.3, 36.8]].forEach((p) => {
      const x = X(p[1]), y = Y(p[0]);
      c.fillStyle = '#0b62d6';
      c.beginPath(); c.moveTo(x, y);
      c.bezierCurveTo(x - s * 0.3, y - s * 0.7, x - s, y - s, x - s, y - s * 1.8);
      c.arc(x, y - s * 1.8, s, Math.PI, 0);
      c.bezierCurveTo(x + s, y - s, x + s * 0.3, y - s * 0.7, x, y);
      c.fill();
      c.fillStyle = '#ffffff'; c.beginPath(); c.arc(x, y - s * 1.8, s * 0.38, 0, 6.2832); c.fill();
    });
  }

  go(n) {
    cancelAnimationFrame(this.hop);
    const from = this.state.t, to = n / 4;
    if (!this.quiet || this.quiet.matches) { this.setState({ i: n, t: to }); return; }
    this.setState({ i: n });
    let start = 0;
    const tick = (now) => {
      if (!start) start = now;
      const u = Math.min(1, (now - start) / 550), e = 1 - Math.pow(1 - u, 3);
      this.setState({ t: from + (to - from) * e });
      if (u < 1) this.hop = requestAnimationFrame(tick);
    };
    this.hop = requestAnimationFrame(tick);
  }

  values() {
    const data = [
      ['In the cab', 'They’ve left for the airport.'],
      ['At the airport', 'They’ve reached the airport.'],
      ['Security done', 'They’re through security.'],
      ['On board', 'They’re on the plane. Follow it on the live map.'],
      ['Landed', 'They’ve landed.']
    ];
    const { i, t, leave, leg, step } = this.state;
    const trips = ['Delhi to London', 'London to New York', 'New York to San Francisco', 'San Francisco to Tokyo', 'Tokyo to Singapore', 'Singapore to Delhi'];
    // Example trip: departs 11:55 PM (1435), check-in closes 11:10 PM (1390), 45 minute drive.
    const clock = (m) => ((Math.floor(m / 60) + 11) % 12 + 1) + ':' + String(m % 60).padStart(2, '0');
    const arrive = leave + 45, spare = 1435 - arrive, slack = 1390 - arrive;
    const feel = slack >= 80 ? ['Relaxed. No rushing.', '#a9caff'] : slack >= 40 ? ['Comfortable.', '#a9caff'] : slack >= 0 ? ['Tight. Check-in closes at 11:10.', '#ffc56b'] : ['Too late. Check-in has closed.', '#ff8f7d'];
    const share = (m) => (m / 205 * 100) + '%';
    const at = (u) => ({ x: 20 + 600 * u, y: 230 * (1 - u) * (1 - u) - 340 * u * (1 - u) + 230 * u * u });
    const p = at(t);
    return {
      tripName: trips[leg],
      tripNews: ['Through security', 'On board', 'In the air', HOME_NEWS[leg]][step],
      leave,
      leaveAt: clock(leave),
      arriveAt: clock(arrive),
      spare: Math.floor(spare / 60) + 'h ' + (spare % 60) + 'm',
      mood: feel[0],
      moodInk: feel[1],
      wWait: share(leave - 1230),
      wDrive: share(45),
      wBuffer: share(spare),
      message: data[i][1],
      px: p.x,
      py: p.y,
      trail: 'M20 230Q' + (20 + 300 * t) + ' ' + (230 - 400 * t) + ' ' + p.x + ' ' + p.y,
      nodes: data.map((d, n) => ({ ...at(n / 4), fill: n / 4 <= t + 0.001 ? '#0b62d6' : '#c9cbd1' })),
      steps: data.map((d, n) => ({
        label: d[0],
        on: n === i,
        ink: n === i ? '#ffffff' : '#1d1d1f',
        fill: n === i ? '#1d1d1f' : 'transparent'
      }))
    };
  }
}

const page = new Page();
page.globe = document.getElementById('globe');
page.earth = document.getElementById('earth');
page.chip = document.getElementById('trip-news');
page.map = document.getElementById('pin-map');
page.scene = document.getElementById('journey');
page.stage = document.getElementById('journey-stage');
page.card = document.getElementById('journey-news');
document.querySelectorAll('[data-step]').forEach((b) => b.addEventListener('click', () => page.go(Number(b.dataset.step))));
document.getElementById('leave').addEventListener('input', (e) => {
  page.setState({ leave: Number(e.target.value) });
  e.target.setAttribute('aria-valuetext', page.values().leaveAt + ' PM');
});
page.start();
