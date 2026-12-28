// The opening picture. Outside the glass Fares is behind the camera, inside it he is in front of it.
// Two scenes are composed in one shader, and a lens that follows the pointer (or drifts) shows the second one.
import glyphs from './glyphs.js';

const VERT = `#version 300 es
in vec2 p; void main(){ gl_Position = vec4(p,0.,1.); }`;

const FRAG = `#version 300 es
precision highp float;
uniform vec2 res; uniform float dpr, time, open, focusBack, focusMan, zoom, dim, spin, lit;
uniform vec3 lens; uniform vec2 par;
uniform vec4 manBox, photoBox;
uniform sampler2D words, man, photo, night;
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

vec3 behind(vec2 p, float chroma){
  vec2 c = manBox.xy + manBox.zw * vec2(.52, .42), q = c + (p - c) / zoom;
  vec3 lights = textureLod(night, vec2(.5) + (p / res - .5) * vec2(.8,.5) + par * .02 + vec2(sin(time*.11), cos(time*.09)) * .02, 4.2).rgb;
  float glow = dot(lights, vec3(.35,.4,.25));
  // the street behind him, out of focus, seen only in red
  vec3 col = INK * .55 + RED * pow(glow, 2.1) * 1.15;
  vec2 st = (p - manBox.xy - manBox.zw * vec2(.62, .52)) / res.y;
  col += RED * .34 * smoothstep(.95, 0., length(st * vec2(.62, 1.)) + .05 * par.x);
  vec2 pb = q + par * vec2(18., 10.) * dpr;
  float word = soft(words, pb / res, 1. / res, focusBack).r;
  vec2 mu = uvIn(manBox, q + par * vec2(-14., -7.) * dpr);
  float shade = textureLod(man, mu + vec2(.03, -.02), 5.).a;
  col = mix(col, PAPER * (1. - .55 * shade), word);
  vec4 m = vec4(0.);
  if (mu.x > 0. && mu.x < 1. && mu.y > -.05 && mu.y < 1.) m = soft(man, mu, 1. / manBox.zw, focusMan) * smoothstep(0., .006, mu.x);
  m.rgb *= .94 + .1 * lit;
  col = col * (1. - m.a) + m.rgb;
  float front = texture(words, (q + par * vec2(-18., -9.) * dpr) / res).g;
  return mix(col, PAPER, front);
}

vec3 infront(vec2 p){
  // through the glass he is the same size as the man outside it, opened up he fills the frame
  vec2 face = photoBox.xy + photoBox.zw * vec2(.502, .372);
  vec2 u = uvIn(photoBox, face + (p + par * vec2(-10., -6.) * dpr - face) / mix(.83, 1., open));
  vec3 col = texture(photo, clamp(abs(u), .002, .998)).rgb; // the sky mirrors upwards if the frame needs more of it
  col = pow(col, vec3(.92)) * vec3(1.08, 1.02, .96);
  float front = texture(words, (p + par * vec2(-18., -9.) * dpr) / res).g;
  return mix(col, SHOW, front);
}

void main(){
  vec2 p = vec2(gl_FragCoord.x, res.y - gl_FragCoord.y);
  vec2 v = p - lens.xy; float R = lens.z, d = length(v) / max(R, 1.);
  vec3 col;
  if (d < 1. || open > .999) {
    float bend = mix(mix(.95, 1.2, smoothstep(.45, 1., d)), 1., open);
    float edge = pow(min(d, 1.), 7.) * .035 * (1. - open);
    vec2 q = lens.xy + v * bend;
    if (edge > .001) col = vec3(infront(lens.xy + v * (bend + edge)).r, infront(q).g, infront(lens.xy + v * (bend - edge)).b);
    else col = infront(q);
    float glass = 1. - open;
    col *= 1. - .55 * smoothstep(.72, 1., d) * glass;
    vec2 n = v / max(R, 1.);
    float a = atan(n.y, n.x);
    col += glass * vec3(.55,.75,1.) * .20 * smoothstep(.03, 0., abs(d - .86)) * smoothstep(.5, 1., cos(a + 2.2));
    col += glass * vec3(1.,.5,.7) * .12 * smoothstep(.05, 0., abs(d - .74)) * smoothstep(.7, 1., cos(a - .9));
    col += glass * vec3(1.) * .10 * smoothstep(.16, 0., length(n - vec2(-.42, -.5)));
  } else {
    col = behind(p, 0.);
    // the focus ring around the glass
    float w = 1.13;
    if (d < w && open < .999) {
      float a = atan(v.y, v.x), k = (d - 1.) / (w - 1.);
      float knurl = smoothstep(.35, .5, abs(fract(a * 9.549 + spin) - .5));
      vec3 metal = mix(vec3(.05), vec3(.17), knurl * smoothstep(.3, .42, k) * (.55 + .45 * cos(a + 2.2)));
      metal += vec3(.32) * smoothstep(.1, 0., abs(k - .97)) * (.4 + .6 * max(0., cos(a + 2.2)));
      float mark = smoothstep(.022, .012, abs(mod(a - spin * .6 + 3.14159, 6.28318) - 3.14159)) * step(k, .36) * step(.06, k);
      metal = mix(metal, RED * 1.15, mark);
      col = mix(col, metal, smoothstep(w, w - .012, d) * (1. - open));
    } else col *= 1. - .35 * smoothstep(1.7, 1.1, d) * (1. - open);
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
const load = (src) => new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = no; i.src = src; });

export function createLens({ set, canvas, layers, state }) {
  const el = { fares: layers.querySelector('.fares'), elsbaey: layers.querySelector('.elsbaey'), man: layers.querySelector('.man'), photo: layers.querySelector('.other img') };
  const words = () => { drawWord(el.fares, `${cut()}FARES`); drawWord(el.elsbaey, `${cut()}ELSBAEY`); };
  words();
  const box = (n) => { const a = n.getBoundingClientRect(), b = set.getBoundingClientRect(); return [a.left - b.left, a.top - b.top, a.width, a.height]; };

  // the lens itself: position, size, and how far it is opened up over the whole picture
  const lens = { x: 0, y: 0, r: 0, tx: 0, ty: 0, open: 0, spin: 0 };
  let W = 0, H = 0, gl, prog, u = {}, tex = {}, ratio = 1, ok = false, last = -9, slow = 0;
  const home = () => { const m = box(el.man); return { x: m[0] + m[2] * 0.53, y: m[1] + m[3] * 0.45 }; };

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
    for (const n of ['res', 'dpr', 'time', 'open', 'focusBack', 'focusMan', 'zoom', 'dim', 'spin', 'lit', 'lens', 'par', 'manBox', 'photoBox', 'words', 'man', 'photo', 'night']) u[n] = gl.getUniformLocation(prog, n);
    const [man, photo, night] = await Promise.all([load(el.man.currentSrc || el.man.src), load(el.photo.currentSrc || el.photo.src), load('/media/night.webp')]);
    ['words', 'man', 'photo', 'night'].forEach((n, i) => { tex[n] = gl.createTexture(); gl.uniform1i(u[n], i); });
    upload(1, tex.man, man, true); upload(2, tex.photo, photo); upload(3, tex.night, night);
    ok = true;
    resize();
    canvas.addEventListener('webglcontextlost', (e) => { e.preventDefault(); ok = false; set.classList.remove('gl'); });
    set.classList.add('gl');
  }
  function upload(unit, t, src, alpha) {
    gl.activeTexture(gl.TEXTURE0 + unit); gl.bindTexture(gl.TEXTURE_2D, t);
    gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, !!alpha);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, src);
    gl.generateMipmap(gl.TEXTURE_2D);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
  }
  function resize() {
    W = set.clientWidth; H = set.clientHeight;
    words();
    if (!lens.r) { const h = home(); Object.assign(lens, { x: h.x, y: h.y, tx: h.x, ty: h.y }); }
    if (!ok) return;
    ratio = Math.min(devicePixelRatio || 1, W < 700 ? 1.75 : 1.5) * (slow > 40 ? 0.7 : 1);
    canvas.width = Math.round(W * ratio); canvas.height = Math.round(H * ratio);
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
    const mb = box(el.man).map((v) => v * ratio), pb = box(el.photo).map((v) => v * ratio);
    gl.uniform2f(u.res, canvas.width, canvas.height); gl.uniform1f(u.dpr, ratio);
    gl.uniform4f(u.manBox, ...mb); gl.uniform4f(u.photoBox, ...pb);
  }

  let prev = 0;
  function frame(t) {
    const dt = Math.min(0.05, t - prev); prev = t;
    const h = home(), size = Math.min(W, H) * (W < 700 ? 0.27 : 0.21);
    const near = size * 1.7;
    if (state.pointer && !state.touching) { lens.tx = state.px; lens.ty = state.py; }
    else if (!state.touching && state.motion && t - state.last > 2.5) {
      // left alone, it drifts across his face and away again
      const a = t - (state.t0 ?? t); lens.tx = h.x + Math.sin(a * 0.42) * near; lens.ty = h.y + Math.sin(a * 0.84) * near * 0.28;
    } else if (state.touching) { lens.tx = state.px; lens.ty = state.py; }
    const ease = 1 - Math.pow(0.002, dt), ox = lens.x;
    lens.x += (lens.tx - lens.x) * ease; lens.y += (lens.ty - lens.y) * ease;
    lens.spin += (lens.x - ox) * 0.012;
    lens.open += (state.open - lens.open) * (1 - Math.pow(0.004, dt));
    if (Math.abs(state.open - lens.open) < 0.002) lens.open = state.open;
    lens.r = size * state.grow + lens.open * Math.hypot(W, H);
    if (!ok) {
      set.style.setProperty('--lx', `${lens.x}px`); set.style.setProperty('--ly', `${lens.y}px`); set.style.setProperty('--lr', `${lens.r}px`);
      return;
    }
    if (t - last > 0.028 && last > 0) slow += t - last > 0.045 ? 1 : 0;
    last = t;
    if (slow === 41) { slow = 99; resize(); }
    gl.uniform1f(u.time, t % 1000); gl.uniform1f(u.open, lens.open);
    gl.uniform1f(u.focusBack, state.focusBack * ratio); gl.uniform1f(u.focusMan, state.focusMan * ratio);
    gl.uniform1f(u.zoom, state.zoom); gl.uniform1f(u.dim, state.dim); gl.uniform1f(u.spin, lens.spin);
    gl.uniform1f(u.lit, state.motion ? Math.sin(t * 1.7) * 0.5 + Math.sin(t * 5.3) * 0.2 : 0);
    gl.uniform3f(u.lens, lens.x * ratio, lens.y * ratio, lens.r * ratio);
    gl.uniform2f(u.par, state.parX, state.parY);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  }
  new ResizeObserver(resize).observe(set);
  resize();
  return { start, frame, resize, get live() { return ok; } };
}
