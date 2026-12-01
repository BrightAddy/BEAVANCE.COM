// One transparent canvas adds moving light to the rendered optical tower.
type Render = (
  t: number,
  x: number,
  y: number,
  ax: number,
  ay: number,
  dpr: number,
) => void;
export function mountBeam(canvas: HTMLCanvasElement) {
  const media = matchMedia("(prefers-reduced-motion: reduce)");
  const mobile = matchMedia("(max-width:639px)");
  const touch = matchMedia("(pointer:coarse)").matches;
  const threads = navigator.hardwareConcurrency || 4;
  let count = touch || threads < 5 ? 800 : 1200;
  let seed = 331;
  const random = () => {
    seed = (seed * 1664525 + 1013904223) >>> 0;
    return seed / 4294967296;
  };
  const stars = new Float32Array(count * 3);
  for (let i = 0; i < stars.length; i++) stars[i] = random();
  let surface = canvas,
    draw: Render;
  try {
    draw = gpu(surface, stars);
  } catch {
    const next = canvas.cloneNode(false) as HTMLCanvasElement;
    canvas.replaceWith(next);
    surface = next;
    draw = cpu(surface, stars);
  }
  let dpr = 1,
    ax = 0.72,
    ay = 0.23,
    visible = false,
    running = 0,
    time = 0,
    last = 0,
    px = 0,
    py = 0,
    x = 0,
    y = 0;
  const resize = () => {
    const w = surface.clientWidth,
      h = surface.clientHeight;
    dpr = Math.min(devicePixelRatio || 1, touch ? 1.4 : 2);
    surface.width = Math.max(1, Math.round(w * dpr));
    surface.height = Math.max(1, Math.round(h * dpr));
    const mw = mobile.matches ? 1223 : 1983,
      mh = 793;
    const srcX = mobile.matches ? (1410 - 760) / 1223 : 1410 / 1983;
    const fx = mobile.matches ? 0.5 : innerWidth <= 1023 ? 0.64 : 0.6,
      fy = mobile.matches ? 0.56 : 0.48;
    const scale = Math.max(w / mw, h / mh);
    ax = (mw * scale * srcX + (w - mw * scale) * fx) / w;
    ay = (mh * scale * 0.226 + (h - mh * scale) * fy) / h;
    if (visible) draw(time, x, y, ax, ay, dpr);
  };
  function frame(now: number) {
    const delta = last ? Math.min(now - last, 50) : 0;
    last = now;
    time += delta / 1000;
    x += (px - x) * 0.035;
    y += (py - y) * 0.035;
    draw(time, x, y, ax, ay, dpr);
    running = requestAnimationFrame(frame);
  }
  function sync() {
    if (running) cancelAnimationFrame(running);
    running = 0;
    last = 0;
    if (!visible || document.hidden) return;
    draw(time, x, y, ax, ay, dpr);
    if (
      !document.documentElement.classList.contains("motion-off") &&
      !media.matches
    )
      running = requestAnimationFrame(frame);
  }
  if (!touch)
    surface.parentElement?.parentElement?.addEventListener(
      "pointermove",
      (e) => {
        const ev = e as PointerEvent;
        px = ev.clientX / innerWidth - 0.5;
        py = ev.clientY / innerHeight - 0.5;
      },
      { passive: true },
    );
  new ResizeObserver(resize).observe(surface);
  new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting;
    sync();
  }).observe(surface);
  document.addEventListener("visibilitychange", sync);
  window.addEventListener("beavance-motion", sync);
  media.addEventListener("change", sync);
  resize();
}
function gpu(canvas: HTMLCanvasElement, stars: Float32Array): Render {
  const gl = canvas.getContext("webgl", {
    alpha: true,
    premultipliedAlpha: false,
    antialias: false,
    depth: false,
    powerPreference: "low-power",
  });
  if (!gl) throw Error("WebGL unavailable");
  function shader(type: number, source: string) {
    const s = gl!.createShader(type)!;
    gl!.shaderSource(s, source);
    gl!.compileShader(s);
    if (!gl!.getShaderParameter(s, gl!.COMPILE_STATUS))
      throw Error("Shader unavailable");
    return s;
  }
  function program(v: string, f: string) {
    const p = gl!.createProgram()!,
      vert = shader(gl!.VERTEX_SHADER, v),
      frag = shader(gl!.FRAGMENT_SHADER, f);
    gl!.attachShader(p, vert);
    gl!.attachShader(p, frag);
    gl!.linkProgram(p);
    gl!.deleteShader(vert);
    gl!.deleteShader(frag);
    if (!gl!.getProgramParameter(p, gl!.LINK_STATUS))
      throw Error("Program unavailable");
    return p;
  }
  const light = program(
    "attribute vec2 a;varying vec2 uv;void main(){uv=vec2(a.x*.5+.5,.5-a.y*.5);gl_Position=vec4(a,0.,1.);}",
    `precision mediump float;varying vec2 uv;uniform vec2 origin;uniform float tilt;uniform float t;
  void main(){vec2 q=uv-origin;float axis=q.y-q.x*tilt;float cone=exp(-abs(axis)/(.008+abs(q.x)*.25))*smoothstep(-.015,.01,q.x)*exp(-max(q.x,0.)*1.4);
  float opening=clamp(t/1.1,0.,1.);float sweep=exp(-abs(q.y-q.x*mix(.3,-.55,opening))/(.009+abs(q.x)*.10))*step(q.x,0.)*(1.-smoothstep(.68,1.,opening));cone+=sweep*.60;
  float floorY=max(uv.y-.61,0.);float grid=0.;if(floorY>.018){float dep=.4/(floorY+.055);float a=abs(fract((uv.x-.58)*dep*17.)-.5);float b=abs(fract(dep*1.3-t*.045)-.5);grid=(1.-smoothstep(.006,.022,min(a,b)))*smoothstep(.018,.22,floorY);}
  float aurora=exp(-9.*abs(uv.y-.56-.055*sin(uv.x*6.+t*.09)))*uv.x*.042;vec3 hue=mix(vec3(1.,.65,.22),vec3(.28,.78,1.),smoothstep(.08,.8,q.x));
  gl_FragColor=vec4(mix(vec3(.25,.54,.95),hue,clamp(cone*3.,0.,1.)),cone*.16+grid*(.035+.10*cone)+aurora);}`,
  );
  const points = program(
    `attribute vec3 data;uniform float t;uniform vec2 shift;uniform vec2 origin;uniform float tilt;uniform float scale;varying float alpha;varying float lit;
  void main(){vec2 p=vec2(fract(data.x+.009*sin(t*.08+data.z*9.)+shift.x*data.z*.018),fract(data.y-t*(.0015+data.z*.002)+shift.y*.01));vec2 q=p-origin;lit=exp(-abs(q.y-q.x*tilt)/(.02+abs(q.x)*.23))*step(-.16,q.x);
  alpha=(.045+.15*data.z+.48*lit)*(.5+.5*smoothstep(.32,.7,p.x));gl_Position=vec4(p.x*2.-1.,1.-p.y*2.,0.,1.);gl_PointSize=(.75+1.0*data.z+lit)*scale;}`,
    "precision mediump float;varying float alpha;varying float lit;void main(){float d=length(gl_PointCoord-.5)*2.;gl_FragColor=vec4(mix(vec3(.45,.67,.93),vec3(1.,.79,.48),lit),alpha*(1.-smoothstep(.05,1.,d)));}",
  );
  function buffer(data: Float32Array) {
    const b = gl!.createBuffer();
    gl!.bindBuffer(gl!.ARRAY_BUFFER, b);
    gl!.bufferData(gl!.ARRAY_BUFFER, data, gl!.STATIC_DRAW);
    return b;
  }
  const quad = buffer(new Float32Array([-1, -1, 3, -1, -1, 3])),
    dust = buffer(stars);
  const a = gl.getAttribLocation(light, "a"),
    b = gl.getAttribLocation(points, "data");
  const uniforms = (p: WebGLProgram) =>
    Object.fromEntries(
      ["t", "tilt", "origin", "shift", "scale"].map((k) => [
        k,
        gl.getUniformLocation(p, k),
      ]),
    );
  const lu = uniforms(light),
    pu = uniforms(points);
  gl.enable(gl.BLEND);
  gl.blendFuncSeparate(
    gl.SRC_ALPHA,
    gl.ONE_MINUS_SRC_ALPHA,
    gl.ONE,
    gl.ONE_MINUS_SRC_ALPHA,
  );
  return (t, x, y, ox, oy, dpr) => {
    gl.viewport(0, 0, canvas.width, canvas.height);
    gl.clearColor(0, 0, 0, 0);
    gl.clear(gl.COLOR_BUFFER_BIT);
    const tilt = Math.sin(t * 0.22) * 0.16 + y * 0.23;
    gl.useProgram(light);
    gl.bindBuffer(gl.ARRAY_BUFFER, quad);
    gl.enableVertexAttribArray(a);
    gl.vertexAttribPointer(a, 2, gl.FLOAT, false, 0, 0);
    gl.uniform1f(lu.t, t);
    gl.uniform2f(lu.origin, ox, oy);
    gl.uniform1f(lu.tilt, tilt);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
    gl.disableVertexAttribArray(a);
    gl.useProgram(points);
    gl.bindBuffer(gl.ARRAY_BUFFER, dust);
    gl.enableVertexAttribArray(b);
    gl.vertexAttribPointer(b, 3, gl.FLOAT, false, 0, 0);
    gl.uniform1f(pu.t, t);
    gl.uniform2f(pu.origin, ox, oy);
    gl.uniform2f(pu.shift, x, y);
    gl.uniform1f(pu.tilt, tilt);
    gl.uniform1f(pu.scale, dpr);
    gl.drawArrays(gl.POINTS, 0, stars.length / 3);
    gl.disableVertexAttribArray(b);
  };
}
function cpu(canvas: HTMLCanvasElement, stars: Float32Array): Render {
  const ctx = canvas.getContext("2d");
  if (!ctx) return () => {};
  return (t, px, py, ox, oy, dpr) => {
    const w = canvas.width,
      h = canvas.height,
      cx = ox * w,
      cy = oy * h,
      slope = (Math.sin(t * 0.22) * 0.15 + py * 0.2) * h;
    ctx.clearRect(0, 0, w, h);
    const g = ctx.createLinearGradient(cx, cy, w, cy + slope);
    g.addColorStop(0, "rgba(255,184,77,.19)");
    g.addColorStop(1, "rgba(81,202,255,.02)");
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.moveTo(cx, cy);
    ctx.lineTo(w, cy + slope - h * 0.09);
    ctx.lineTo(w, cy + slope + h * 0.09);
    ctx.closePath();
    ctx.fill();
    const limit = Math.min(stars.length, 800 * 3);
    ctx.fillStyle = "rgb(173 195 222)";
    for (let i = 0; i < limit; i += 3) {
      const x = ((stars[i] + px * 0.008 + 1) % 1) * w,
        y =
          ((((stars[i + 1] - t * (0.001 + stars[i + 2] * 0.002)) % 1) + 1) %
            1) *
          h;
      ctx.globalAlpha =
        0.05 +
        stars[i + 2] * 0.12 +
        (x > cx && Math.abs(y - cy - ((x - cx) * slope) / w) < h * 0.04
          ? 0.22
          : 0);
      ctx.fillRect(x, y, dpr, dpr);
    }
    ctx.globalAlpha = 1;
  };
}
