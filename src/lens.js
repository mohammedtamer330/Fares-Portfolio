// The opening picture. Outside the glass everyone is Fares behind a camera, inside it everyone is Fares in front of one.
// Both line-ups are painted as one panorama each, on the same spots, so the lens can be anywhere and still make sense.
import glyphs from './glyphs.js';

const VERT = `#version 300 es
in vec2 p; void main(){ gl_Position = vec4(p,0.,1.); }`;

const FRAG = `#version 300 es
precision highp float;
uniform vec2 res; uniform float dpr, time, open, focusBack, focusMan, zoom, dim, spin, lit, sweep;
uniform vec3 lens; uniform vec2 par;
uniform vec4 manBox, artBox;
uniform sampler2D words, man, behindArt, behindMap, frontArt, frontMap, ring;
out vec4 color;
const vec3 INK = vec3(.082), PAPER = vec3(.949,.922,.867), RED = vec3(.835,.169,.208), SHOW = vec3(1.,.6,.1);

float hash(vec2 v){ return fract(sin(dot(v, vec2(12.9898,78.233))) * 43758.5453); }
vec2 uvIn(vec4 box, vec2 p){ return (p - box.xy) / box.zw; }

// soft focus: seven taps on a disc, each from a smaller copy of the picture
vec4 soft(sampler2D t, vec2 uv, vec2 px, float r){
  float lod = max(0., log2(max(r, .001) * .55));
  if (r < .6) return texture(t, uv);
  vec4 s = textureLod(t, uv, lod);
  for (int i = 0; i < 6; i++) { float a = float(i) * 1.0472; s += textureLod(t, uv + vec2(cos(a), sin(a)) * r * px, lod); }
  return s / 7.;
}

// the map holds how near each person stands (r) and who covers the word behind them (g)
vec2 near(sampler2D map, vec2 q){
  vec2 pull = par * vec2(-30., -13.) * dpr;
  float d = texture(map, uvIn(artBox, q)).r;
  d = texture(map, uvIn(artBox, q + pull * d)).r;
  return uvIn(artBox, q + pull * d);
}

// how far a layer may wander: less on a small screen, where the words fill the width
#define drift (dpr * min(1., res.x / dpr / 1100.))
vec3 behind(vec2 p){
  vec2 c = manBox.xy + manBox.zw * vec2(.52, .42), q = c + (p - c) / zoom;
  vec2 a = near(behindMap, q);
  vec3 col = soft(behindArt, a, 1. / artBox.zw, focusBack * .8).rgb;
  // one light walks slowly along the line
  col *= .72 + .62 * exp(-pow((a.x - sweep) / .2, 2.)) + .06 * lit;
  col += RED * .10 * smoothstep(.55, 0., length((p - c) / res.y * vec2(.7, 1.)));
  float word = soft(words, (q + par * vec2(16., 9.) * drift) / res, 1. / res, focusBack).r;
  word *= 1. - textureLod(behindMap, a, focusBack > 1. ? 2. : 0.).g;
  vec2 mu = uvIn(manBox, q + par * vec2(-40., -17.) * drift);
  float shade = textureLod(man, mu + vec2(.03, -.02), 5.).a;
  col = mix(col, PAPER, word) * (1. - .55 * shade);
  vec4 m = vec4(0.);
  if (mu.x > 0. && mu.x < 1. && mu.y > -.05 && mu.y < 1.) m = soft(man, mu, 1. / manBox.zw, focusMan) * smoothstep(0., .006, mu.x);
  m.rgb *= .94 + .1 * lit;
  col = col * (1. - m.a) + m.rgb;
  return mix(col, PAPER, texture(words, (q + par * vec2(-52., -22.) * drift) / res).g);
}

vec3 infront(vec2 p){
  vec2 a = near(frontMap, p);
  vec3 col = texture(frontArt, clamp(a, .001, .999)).rgb;
  float word = texture(words, (p + par * vec2(16., 9.) * drift) / res).r * (1. - texture(frontMap, a).g);
  col = mix(col, SHOW, word);
  return mix(col, SHOW, texture(words, (p + par * vec2(-52., -22.) * drift) / res).g);
}

void main(){
  vec2 p = vec2(gl_FragCoord.x, res.y - gl_FragCoord.y);
  vec2 v = p - lens.xy; float R = lens.z, d = length(v) / max(R, 1.);
  vec3 col;
  if (d < 1. || open > .999) {
    float glass = 1. - open;
    float bend = mix(mix(.94, 1.2, smoothstep(.45, 1., d)), 1., open);
    float edge = pow(min(d, 1.), 7.) * .035 * glass;
    vec2 q = lens.xy + v * bend;
    if (edge > .001) col = vec3(infront(lens.xy + v * (bend + edge)).r, infront(q).g, infront(lens.xy + v * (bend - edge)).b);
    else col = infront(q);
    col *= 1. + .1 * glass;
    col *= 1. - .62 * smoothstep(.70, 1., d) * glass;
    vec2 n = v / max(R, 1.);
    float a = atan(n.y, n.x);
    // coatings: two arcs, a window high on the left, and a small ghost that slides against the movement
    col += glass * vec3(.55,.75,1.) * .22 * smoothstep(.03, 0., abs(d - .87)) * smoothstep(.45, 1., cos(a + 2.2));
    col += glass * vec3(1.,.5,.7) * .12 * smoothstep(.05, 0., abs(d - .75)) * smoothstep(.7, 1., cos(a - .9));
    col += glass * .13 * smoothstep(.17, .02, length((n - vec2(-.42, -.52)) * vec2(1., 1.5)));
    vec2 g = n - vec2(.34, .4) + par * .16;
    col += glass * vec3(.45,1.,.8) * .07 * smoothstep(.10, .085, length(g)) + glass * vec3(1.,.55,.3) * .06 * smoothstep(.055, .045, length(g * 1. + vec2(.14, .16)));
  } else {
    col = behind(p);
    // the barrel: an inner lip, the engraved scale, the rubber grip
    float w = 1.2;
    if (d < w && open < .999) {
      float a = atan(v.y, v.x), k = (d - 1.) / (w - 1.), light = .5 + .5 * cos(a + 2.2);
      float turn = fract(a / 6.28318 + spin * .16);
      vec3 metal = vec3(.045) + vec3(.05) * light;
      float knurl = smoothstep(.3, .5, abs(fract(a * 14.3239 + spin * 14.3239) - .5));
      metal = mix(metal, mix(vec3(.03), vec3(.2), knurl * (.35 + .65 * light)), smoothstep(.60, .64, k));
      vec4 eng = texture(ring, vec2(turn * 2., clamp((k - .1) / .46, 0., 1.)));
      metal = mix(metal, eng.rgb * (.55 + .45 * light), eng.a * step(.1, k) * step(k, .56));
      metal += vec3(.3) * smoothstep(.05, 0., abs(k - .03)) * light + vec3(.34) * smoothstep(.05, 0., abs(k - .98)) * light;
      col = mix(col, metal, smoothstep(w, w - 3. / max(R, 1.), d) * (1. - open));
    } else col *= 1. - .45 * smoothstep(1.75, 1.15, d) * (1. - open);
  }
  col += (hash(p + fract(time) * 91.) - .5) * .045;
  col = mix(col, INK, dim);
  color = vec4(col, 1.);
}`;

const NS = 'http://www.w3.org/2000/svg';
export function drawWord(svg, key) {
  const g = glyphs[key];
  svg.setAttribute('viewBox', `0 0 ${g.w} ${g.h}`);
  svg.replaceChildren(...g.d.map((d) => { const p = document.createElementNS(NS, 'path'); p.setAttribute('d', d); return p; }));
}
export const cut = () => (innerWidth / innerHeight < 0.9 ? 'tall' : 'wide');
const upright = matchMedia('(max-aspect-ratio: 62/100)'), scene = () => (upright.matches ? 'tall' : 'wide'); // the same question the stylesheet asks
const load = (src) => new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = no; i.src = src; });

// the scale engraved on the barrel: distances, a red index mark and his name
function engrave() {
  const c = document.createElement('canvas'); c.width = 2048; c.height = 64;
  const x = c.getContext('2d'); x.textBaseline = 'middle'; x.textAlign = 'center';
  for (let i = 0; i < 96; i++) { x.fillStyle = i % 8 ? '#8b867c' : '#f2ebdd'; x.fillRect(i * (2048 / 96), i % 8 ? 48 : 42, i % 8 ? 2 : 3, i % 8 ? 16 : 22); }
  x.font = '700 30px "Archivo Variable", sans-serif'; x.fillStyle = '#f2ebdd';
  ['0.5', '0.7', '1', '1.5', '2', '3', '5', '10', '\u221e'].forEach((t, i) => x.fillText(t, 90 + i * 118, 22));
  x.fillText('FARES ELSBAEY  1:1.4  24', 1500, 22);
  x.fillStyle = '#ff3b47'; x.fillText('m', 1160, 22); x.fillRect(1900, 0, 12, 64);
  return c;
}

export function createLens({ set, canvas, layers, state }) {
  const $ = (s) => layers.querySelector(s);
  const el = { fares: $('.fares'), elsbaey: $('.elsbaey'), man: $('.man'), art: $('.art.back'), front: $('.art.front') };
  const words = () => { drawWord(el.fares, `${cut()}FARES`); drawWord(el.elsbaey, `${cut()}ELSBAEY`); };
  words();
  const box = (n) => { const a = n.getBoundingClientRect(), b = set.getBoundingClientRect(); return [a.left - b.left, a.top - b.top, a.width, a.height]; };

  // the lens itself: position, size, and how far it is opened up over the whole picture
  const lens = { x: 0, y: 0, r: 0, tx: 0, ty: 0, open: 0, spin: 0 };
  let W = 0, H = 0, gl, prog, u = {}, tex = {}, ratio = 1, ok = false, last = -9, slow = 0, shown = '', home = { x: 0, y: 0 };
  const UNITS = ['words', 'man', 'behindArt', 'behindMap', 'frontArt', 'frontMap', 'ring'];

  async function art() {
    const want = scene(); if (shown === want) return;
    const [a, b, c, d] = await Promise.all([`behind-${want}`, `behind-${want}-map`, `front-${want}`, `front-${want}-map`].map((n) => load(`/media/${n}.webp`)));
    if (want !== scene()) return art();
    upload(2, tex.behindArt, a); upload(3, tex.behindMap, b); upload(4, tex.frontArt, c); upload(5, tex.frontMap, d);
    shown = want;
  }
  async function start() {
    gl = canvas.getContext('webgl2', { antialias: false, alpha: false, powerPreference: 'high-performance' });
    if (!gl) throw new Error('no WebGL2');
    const shader = (type, src) => { const s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s); if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s)); return s; };
    prog = gl.createProgram();
    gl.attachShader(prog, shader(gl.VERTEX_SHADER, VERT)); gl.attachShader(prog, shader(gl.FRAGMENT_SHADER, FRAG));
    gl.linkProgram(prog); gl.useProgram(prog);
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    const at = gl.getAttribLocation(prog, 'p'); gl.enableVertexAttribArray(at); gl.vertexAttribPointer(at, 2, gl.FLOAT, false, 0, 0);
    for (const n of ['res', 'dpr', 'time', 'open', 'focusBack', 'focusMan', 'zoom', 'dim', 'spin', 'lit', 'sweep', 'lens', 'par', 'manBox', 'artBox', ...UNITS]) u[n] = gl.getUniformLocation(prog, n);
    UNITS.forEach((n, i) => { tex[n] = gl.createTexture(); gl.uniform1i(u[n], i); });
    const [man] = await Promise.all([load(el.man.currentSrc || el.man.src), art(), document.fonts?.load('700 30px "Archivo Variable"').catch(() => {})]);
    upload(1, tex.man, man, true); upload(6, tex.ring, engrave(), false, gl.REPEAT);
    ok = true;
    resize();
    canvas.addEventListener('webglcontextlost', (e) => { e.preventDefault(); ok = false; set.classList.remove('gl'); });
    set.classList.add('gl');
  }
  function upload(unit, t, src, alpha, wrap = gl.CLAMP_TO_EDGE) {
    gl.activeTexture(gl.TEXTURE0 + unit); gl.bindTexture(gl.TEXTURE_2D, t);
    gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, !!alpha);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, src);
    gl.generateMipmap(gl.TEXTURE_2D);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, wrap); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
  }
  function resize() {
    W = set.clientWidth; H = set.clientHeight;
    if (!W || !H) return;
    words();
    const m = box(el.man); home = { x: m[0] + m[2] * 0.53, y: m[1] + m[3] * 0.45 };
    if (!lens.r) Object.assign(lens, { x: home.x, y: home.y, tx: home.x, ty: home.y });
    if (!ok) return;
    if (shown !== scene()) art().catch(() => {});
    // the drawing always has the exact shape of its box, one scale for both directions: a circle can only be a circle
    ratio = Math.min(devicePixelRatio || 1, W < 700 ? 1.75 : 1.5) * (slow > 40 ? 0.7 : 1);
    canvas.width = Math.round(W * ratio); canvas.height = Math.round(H * ratio);
    canvas.style.width = `${canvas.width / ratio}px`; canvas.style.height = `${canvas.height / ratio}px`;
    gl.viewport(0, 0, canvas.width, canvas.height);
    // both words on one texture: the first in red, the second in green
    const c = document.createElement('canvas'); c.width = canvas.width; c.height = canvas.height;
    const x = c.getContext('2d'); x.globalCompositeOperation = 'lighter';
    for (const [n, key, fill] of [['fares', 'FARES', '#f00'], ['elsbaey', 'ELSBAEY', '#0f0']]) {
      const b = box(el[n]).map((v) => v * ratio), g = glyphs[cut() + key], s = b[2] / g.w;
      x.setTransform(s, 0, 0, s, b[0], b[1]); x.fillStyle = fill;
      g.d.forEach((d) => x.fill(new Path2D(d)));
    }
    upload(0, tex.words, c);
    gl.uniform2f(u.res, canvas.width, canvas.height); gl.uniform1f(u.dpr, ratio);
    gl.uniform4f(u.manBox, ...m.map((v) => v * ratio)); gl.uniform4f(u.artBox, ...box(el.art).map((v) => v * ratio));
  }

  let prev = 0;
  function frame(t) {
    if (set.clientWidth !== W || set.clientHeight !== H) resize();
    const dt = Math.min(0.05, t - prev); prev = t;
    const tall = W < H * 0.9, size = tall ? Math.min(W * 0.3, H * 0.19) : Math.min(W, H) * 0.205;
    if (state.touching || state.pointer) { lens.tx = state.px; lens.ty = state.py - (state.touching ? size * 0.35 : 0); }
    else if (state.motion && t - state.last > 2.5) {
      // left alone it walks the line: from face to face on a wide screen, around the man himself on a tall one, clear of his name
      const a = t - (state.t0 ?? t);
      if (tall) { lens.tx = W * 0.55 + Math.sin(a * 0.5) * W * 0.17; lens.ty = H * 0.47 + Math.cos(a * 0.36) * H * 0.07; }
      else { lens.tx = home.x + Math.sin(a * 0.3) * Math.min(W * 0.33, H * 0.62); lens.ty = home.y + Math.sin(a * 0.6) * size * 0.22; }
    }
    if (tall) { // on a phone the whole barrel stays in the picture
      const edge = size * 1.2 + 6;
      lens.tx = Math.min(W - edge, Math.max(edge, lens.tx)); lens.ty = Math.min(H - edge, Math.max(edge, lens.ty));
    }
    const ease = 1 - Math.pow(state.touching ? 0.00005 : 0.002, dt), ox = lens.x, oy = lens.y;
    lens.x += (lens.tx - lens.x) * ease; lens.y += (lens.ty - lens.y) * ease;
    lens.spin += (lens.x - ox + (lens.y - oy) * 0.5) * 0.006;
    lens.open += (state.open - lens.open) * (1 - Math.pow(0.004, dt));
    if (Math.abs(state.open - lens.open) < 0.002) lens.open = state.open;
    lens.r = size * state.grow + lens.open * Math.hypot(W, H);
    if (!ok) {
      set.style.setProperty('--lx', `${lens.x}px`); set.style.setProperty('--ly', `${lens.y}px`); set.style.setProperty('--lr', `${lens.r}px`);
      return;
    }
    if (t - last > 0.028 && last > 0) slow += t - last > 0.1 ? 4 : t - last > 0.045 ? 1 : 0;
    last = t;
    if (slow > 40 && slow < 99) { slow = 99; resize(); }
    gl.uniform1f(u.time, t % 1000); gl.uniform1f(u.open, lens.open);
    gl.uniform1f(u.focusBack, state.focusBack * ratio); gl.uniform1f(u.focusMan, state.focusMan * ratio);
    gl.uniform1f(u.zoom, state.zoom); gl.uniform1f(u.dim, state.dim); gl.uniform1f(u.spin, lens.spin);
    gl.uniform1f(u.lit, state.motion ? Math.sin(t * 1.7) * 0.5 + Math.sin(t * 5.3) * 0.2 : 0);
    gl.uniform1f(u.sweep, state.motion ? 0.5 + Math.sin(t * 0.23) * 0.42 : 0.5);
    gl.uniform3f(u.lens, lens.x * ratio, lens.y * ratio, lens.r * ratio);
    gl.uniform2f(u.par, state.parX, state.parY);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  }
  new ResizeObserver(resize).observe(set);
  resize();
  return { start, frame, resize, lens, get live() { return ok; } };
}
