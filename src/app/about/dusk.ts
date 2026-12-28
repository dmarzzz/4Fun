// The dusk landscape behind the glass, as on the Helm screens: eight ridgelines under a low sun, drawn in dots.
// startDusk paints it on a canvas and keeps it drifting. light(false) turns the sky down to night; light(true) brings the dusk back.

// Each row describes a skyline, from the distant peaks to the foreground.
const PROFILES = [
    [.38,.345,.40,.415,.39,.41,.37,.34,.38,.45,.43,.415,.405,.46,.502,.51,.44],
    [.47,.44,.43,.45,.43,.45,.47,.46,.44,.485,.47,.45,.47,.50,.51,.505,.474],
    [.42,.45,.50,.52,.505,.54,.555,.49,.48,.53,.515,.54,.535,.52,.545,.53,.46],
    [.51,.525,.56,.53,.55,.585,.575,.575,.595,.58,.57,.56,.49,.51,.57,.59,.55],
    [.6,.58,.56,.625,.68,.64,.625,.655,.68,.63,.62,.60,.58,.61,.665,.66,.64],
    [.65,.68,.72,.745,.73,.76,.79,.755,.74,.77,.75,.69,.68,.70,.71,.65,.58],
    [.71,.74,.82,.87,.86,.875,.9,.89,.8,.81,.82,.84,.82,.75,.72,.78,.74],
    [.80,.84,.89,.93,.955,.99,.97,.955,.975,.94,.92,.88,.90,.895,.87,.84,.80]
  ];

const VERTEX = `
    attribute vec2 position;
    void main() { gl_Position = vec4(position, 0., 1.); }
  `

const FRAGMENT = `
    precision highp float;
    uniform vec2 size;
    uniform float pixel, time, lightX, cap, lit;
    uniform sampler2D terrain;
    const vec3 night = vec3(7.,7.,13.);
    const vec3 indigo = vec3(64.,96.,255.);
    const vec3 violet = vec3(176.,84.,255.);
    const vec3 teal = vec3(60.,255.,230.);
    const vec3 warm = vec3(242.,182.,97.);
    const vec3 pink = vec3(247.,58.,143.);

    float bayer2(vec2 p) {
      vec2 v = mod(floor(p),2.);
      return 2.*abs(v.x-v.y)+v.y;
    }
    float bayer8(vec2 p) {
      return (16.*bayer2(p) + 4.*bayer2(p/2.) + bayer2(p/4.) + .5)/64.;
    }
    vec2 heights(float x, float row) {
      vec4 h = texture2D(terrain,vec2(x,(row+.5)/4.));
      return (h.rb * 256. + h.ga) / 257.;
    }
    vec3 ridge(vec3 under, vec3 edge, float y, float top) {
      float d = max(0., y-top);
      vec3 shade = mix(edge, night, .42*smoothstep(0.,.16,d));
      return mix(under,shade,smoothstep(-.0009,.0009,y-top));
    }
    void main() {
      vec2 xy = vec2(gl_FragCoord.x, size.y-gl_FragCoord.y);
      vec2 uv = xy/size;
      vec2 cell = xy/(3.*pixel);
      vec2 center = floor(cell)+.5;
      float threshold = bayer8(cell);
      float y = uv.y;
      float x = uv.x;
      float aspect = size.x/size.y;
      vec2 sun = vec2(lightX,.453);
      vec2 delta = (uv-sun)*vec2(aspect,1.);
      float dist = length(delta);
      float opening = smoothstep(.855,.91,x);
      float glow = exp(-6.*dist) * (.18+.82*opening);
      float mist = .5+.5*sin(x*5.5+time*.017);
      float t = y + .012*mist;
      vec3 sky = mix(night,indigo, (.14+.06*mist)*smoothstep(.035,.31,t));
      sky = mix(sky,violet, (.16+.28*glow)*smoothstep(.25,.49,t));
      sky += indigo*.05*exp(-28.*abs(t-.325)) + violet*.12*exp(-22.*abs(t-.375)-8.*x);
      sky += warm * (.09*glow+.46*opening*exp(-34.*dist));
      sky = mix(sky,teal,.65*opening*exp(-145.*abs(y-.489)));
      sky += teal*.14*opening*exp(-45.*abs(y-.489));

      float drift = sin(time*.011)*.009;
      vec2 a = heights(x+drift,.0);
      vec2 b = heights(x+drift*1.4,1.);
      vec2 c = heights(x+drift*1.8,2.);
      vec2 d = heights(x+drift*2.2,3.);
      vec3 col = ridge(sky,vec3(39.,34.,84.),y,a.x);
      col = ridge(col,vec3(30.,25.,68.),y,a.y);
      col = ridge(col,vec3(38.,34.,86.),y,b.x);
      col = ridge(col,vec3(26.,22.,60.),y,b.y);
      col = ridge(col,vec3(33.,29.,74.),y,c.x);
      col = ridge(col,vec3(17.,16.,40.),y,c.y);
      col = ridge(col,vec3(25.,22.,57.),y,d.x);
      col = ridge(col,vec3(9.,9.,21.),y,d.y);
      col += indigo*.09*exp(-12.*abs(y-.63)) * smoothstep(.18,.5,abs(x-.5));
      float strength = clamp((max(col.b,col.r)-13.)/110.,.0,1.);
      float radius = .14 + .17*strength + (threshold-.5)*.45;
      float dotInk = 1.-smoothstep(radius-.105,radius+.105,length(cell-center));
      col += (dotInk-.31)*(col-night)*.35;
      // Keep the brightest part of the horizon in the gap beyond the glass.
      float luma = dot(col, vec3(.213,.715,.072));
      col *= mix(min(1.,44./luma),min(1.,cap/luma),opening);
      vec3 before = col;
      float r = clamp(.011,5.*pixel/size.y,10.*pixel/size.y);
      float sunDisc = 1.-smoothstep(r-.0007,r+.0007,dist);
      col = mix(col,warm,sunDisc*(1.-step(a.x,y)));
      // Lights off: the same land at night, the sun gone, a little pink left on the horizon.
      vec3 dark = night + (before-night)*.34 + pink*.03*exp(-24.*abs(y-.5));
      col = mix(dark,col,lit);
      gl_FragColor = vec4(col/255.,1.);
    }
  `

export function startDusk(canvas: HTMLCanvasElement): { light: (on: boolean) => void; stop: () => void } {
  const idle = { light: () => {}, stop: () => {} }
  const gl = canvas.getContext("webgl", { alpha: false, antialias: false, depth: false })
  if (!gl) return idle

  const shader = (type: number, source: string) => {
    const s = gl.createShader(type) as WebGLShader
    gl.shaderSource(s, source)
    gl.compileShader(s)
    return s
  }
  const program = gl.createProgram() as WebGLProgram
  gl.attachShader(program, shader(gl.VERTEX_SHADER, VERTEX))
  gl.attachShader(program, shader(gl.FRAGMENT_SHADER, FRAGMENT))
  gl.linkProgram(program)
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
    // no picture: the page falls back to the still gradient in about.css
    canvas.style.visibility = "hidden"
    if (canvas.parentElement) canvas.parentElement.dataset.nogl = "1"
    return idle
  }
  gl.useProgram(program)
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer())
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW)
  const position = gl.getAttribLocation(program, "position")
  gl.enableVertexAttribArray(position)
  gl.vertexAttribPointer(position, 2, gl.FLOAT, false, 0, 0)

  // Bake the fine rock contours once. Two 16-bit heights per texel.
  const width = 2048
  const data = new Uint8Array(width * 4 * 4)
  let seed = 14
  const random = () => (seed = (seed * 16807) % 2147483647) / 2147483647 - 0.5
  PROFILES.forEach((profile, layer) => {
    const heights = new Float32Array(width + 1)
    profile.forEach((y, i) => (heights[i * 128] = y))
    for (let step = 64; step >= 1; step /= 2) {
      for (let i = step; i < width; i += 2 * step) {
        const slope = heights[i + step] - heights[i - step]
        const detail = 0.028 * Math.pow(step / 64, 0.73)
        heights[i] = heights[i - step] + slope * 0.5 + random() * detail
      }
    }
    for (let x = 0; x < width; x++) {
      const i = (Math.floor(layer / 2) * width + x) * 4 + (layer % 2) * 2
      const h = Math.round(65535 * heights[x])
      data[i] = h >> 8
      data[i + 1] = h & 255
    }
  })
  gl.bindTexture(gl.TEXTURE_2D, gl.createTexture())
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, width, 4, 0, gl.RGBA, gl.UNSIGNED_BYTE, data)
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR)
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE)

  const uniform = (name: string) => gl.getUniformLocation(program, name)
  const clock = uniform("time")
  const lamp = uniform("lit")
  const motion = window.matchMedia("(prefers-reduced-motion: reduce)")
  let timer = 0
  let frame = 0
  let seconds = 0
  let previous = 0
  let painted = false
  let litNow = 1
  let litWant = 1

  const paint = (now: number) => {
    if (document.hidden) return
    const passed = previous ? Math.min((now - previous) / 1000, 0.25) : 0
    if (!motion.matches) seconds += passed
    previous = now
    const gap = litWant - litNow
    litNow = motion.matches || !painted ? litWant : litNow + Math.sign(gap) * Math.min(Math.abs(gap), Math.min(passed, 0.05) / 0.16)
    gl.uniform1f(clock, seconds)
    gl.uniform1f(lamp, litNow)
    gl.drawArrays(gl.TRIANGLES, 0, 3)
    painted = true
    if (litNow !== litWant) frame = requestAnimationFrame(paint)
    else if (!motion.matches) timer = window.setTimeout(() => (frame = requestAnimationFrame(paint)), 75)
  }
  const halt = () => {
    window.clearTimeout(timer)
    cancelAnimationFrame(frame)
  }
  const refresh = () => {
    halt()
    previous = 0
    if (document.hidden) return
    const w = canvas.clientWidth
    const h = canvas.clientHeight
    const ratio = Math.min(window.devicePixelRatio, 2)
    const pw = Math.round(w * ratio)
    const ph = Math.round(h * ratio)
    if (painted && motion.matches && canvas.width === pw && canvas.height === ph && litNow === litWant) return
    canvas.width = pw
    canvas.height = ph
    gl.viewport(0, 0, pw, ph)
    gl.uniform2f(uniform("size"), pw, ph)
    gl.uniform1f(uniform("pixel"), ratio)
    gl.uniform1f(uniform("lightX"), w < 960 ? Math.min(0.94, 1 - 34 / w) : 0.94)
    gl.uniform1f(uniform("cap"), w < 960 ? 255 : 80)
    paint(performance.now())
  }
  motion.addEventListener("change", refresh)
  document.addEventListener("visibilitychange", refresh)
  window.addEventListener("resize", refresh)
  refresh()

  return {
    light: (on: boolean) => {
      litWant = on ? 1 : 0
      halt()
      frame = requestAnimationFrame(paint)
    },
    stop: () => {
      halt()
      motion.removeEventListener("change", refresh)
      document.removeEventListener("visibilitychange", refresh)
      window.removeEventListener("resize", refresh)
    },
  }
}
