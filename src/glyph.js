import * as THREE from 'three';

export const LAMPS = 8;                                  // how many lamps can light the letters at once

// ───────────────────────── 1. GLYPH ATLAS ─────────────────────────
// One row per material. Slots run dark to bright, 16 per row.
const RAMPS = {
  cloth: ' .:;++SSZZWWNNNN',
  stone: ' .::;rcciiuunnoe',
  wood:  ' .-;|/(){}[]IFEH',
  hair:  "..--==++++xx####",
  rim:   '////////////////',
  body:  ' .:;aceoausea#8@',
  water: ' .:+*oaeXX##HHGG',
  ink:   ' .,;*%%&&$$WWMM@',
  snow:  "  ..''`,:;~-+*%#",
  leaf:  "  .,'`+*xvYoX%&@",
  song:  'lalalalalala♪♫*o',
  laugh: 'HAHAHAHAhahaha!!',
  shout: 'STOP!STOP!STOP!!',
  type:  'BORWEDYAKMSTGHNX',
  steel: ' .-:;=+*xo%#XHBM',
  air:   '  ..,,::;;~~-+*>',
  fx:    "*#+^~()/'*#o@xs1",
};
const ROWS = Object.keys(RAMPS), COLS = 16, CELL = 64;
export const row = name => ROWS.indexOf(name);

function makeAtlas() {
  const c = document.createElement('canvas');
  c.width = COLS * CELL; c.height = ROWS.length * CELL;
  const g = c.getContext('2d');
  g.fillStyle = '#000'; g.fillRect(0, 0, c.width, c.height);
  g.fillStyle = '#fff'; g.textAlign = 'center'; g.textBaseline = 'middle';
  g.font = `bold ${CELL * 0.74}px Menlo, Consolas, monospace`;
  ROWS.forEach((r, y) => [...RAMPS[r]].forEach((ch, x) =>
    g.fillText(ch, (x + 0.5) * CELL, (y + 0.54) * CELL)));
  const t = new THREE.CanvasTexture(c);
  t.flipY = false;                       // row 0 is at v = 0
  t.minFilter = THREE.LinearMipmapLinearFilter;
  t.anisotropy = 8;
  return t;
}
export const atlas = makeAtlas();

// Uniform objects shared by every material: change once, all follow.
export const G = {
  uAtlas: { value: atlas },
  uTime:  { value: 0 },
  uCell:  { value: 1 },                                   // screen pixels per page pixel, for text on a flat grid
  uPx:    { value: 900 },                                 // how many screen pixels one metre covers, one metre away
  uMoon:  { value: new THREE.Vector3(-0.85, 0.42, 0.35).normalize() },
  uFire:  { value: new THREE.Vector3(0, 2, 0) },
  uPlayer:{ value: new THREE.Vector3() },
  uGlow:  { value: 1 },                                   // how strong the carried lantern is
  uAir:   { value: new THREE.Color().setRGB(.010, .013, .018) },   // colour of the distance
  uAmbient: { value: .03 },
  uLamps: { value: Array.from({ length: LAMPS }, () => new THREE.Vector3(0, -999, 0)) },
};

export const LIGHT_LIB = /* glsl */`
  uniform vec3 uFire, uPlayer, uLamps[${LAMPS}];
  /** Light from the stone lanterns. Pass n = 0 for things with no front, such as grass. */
  float lamps(vec3 p, vec3 n){
    float sum = 0.0, flat_ = step(dot(n,n), .01);
    for (int i = 0; i < ${LAMPS}; i++) { vec3 d = uLamps[i] - p; float q = dot(d,d);
      sum += (.35 + .65*max(max(dot(n, d)/sqrt(q + .001), 0.0), flat_*.6)) * .62/(1.0 + q*.8); }
    return sum; }
  /** 0..1: how much of the scenery here must part, so it never hides the player or fills the lens. */
  float cutAway(vec3 p){
    vec3 to = uPlayer + vec3(0.,.9,0.) - cameraPosition, d = p - cameraPosition; float t = clamp(dot(d,to)/dot(to,to), 0.0, 1.0);
    float side = length(d - to*t), near = 1.0 - smoothstep(1.6, 4.0, length(d));
    return max(near, (1.0 - smoothstep(.9, 2.3, side)) * (1.0 - smoothstep(.86, .95, t))); }`;

export const GLYPH_LIB = /* glsl */`
  uniform sampler2D uAtlas;
  float hash(vec2 p){ p = fract(p*vec2(123.34,456.21)); p += dot(p,p+45.32); return fract(p.x*p.y); }
  float vnoise(vec2 p){ vec2 i=floor(p), f=fract(p); f=f*f*(3.-2.*f);
    return mix(mix(hash(i),hash(i+vec2(1,0)),f.x), mix(hash(i+vec2(0,1)),hash(i+1.),f.x), f.y); }
  // f: position in the cell, 0..1, y up. dx/dy: derivatives of the UNWRAPPED grid
  // coordinate, so mip selection does not break at cell borders.
  float glyph(float slot, float r, vec2 f, vec2 dx, vec2 dy){
    vec2 s = 1.0/vec2(${COLS}.0, ${ROWS.length}.0);
    f.x = (f.x-0.5)*0.62 + 0.5;                            // trim side bearing
    vec2 uv = (vec2(slot, r) + clamp(vec2(f.x, 1.0-f.y), 0.03, 0.97)) * s;
    return textureGrad(uAtlas, uv, dx*s*vec2(.62,1.), dy*s*vec2(.62,1.)).r;
  }`;

// Drawing a crowd in one batch: poses come from a texture (one row per animation frame),
// and each copy carries its own place, pose and state. See src/horde.js.
const CROWD_VERT = /* glsl */`
  attribute vec4 skinIndex, skinWeight, iPlace, iPose, iState;   // x z yaw seed | row, last row, mix | flash wound gone glow
  uniform highp sampler2D uPoses;
  flat varying vec4 vState; flat varying float vSeed;
  mat4 bone(float i, float row){ int x = int(i)*4, y = int(row);
    return mat4(texelFetch(uPoses,ivec2(x,y),0), texelFetch(uPoses,ivec2(x+1,y),0), texelFetch(uPoses,ivec2(x+2,y),0), texelFetch(uPoses,ivec2(x+3,y),0)); }
  mat4 pose(float row){
    mat4 m = bone(skinIndex.x,row)*skinWeight.x + bone(skinIndex.y,row)*skinWeight.y;
    if (skinWeight.z > 0.0) m += bone(skinIndex.z,row)*skinWeight.z + bone(skinIndex.w,row)*skinWeight.w;
    return m; }
  mat4 crowdMatrix(){
    vState = iState; vSeed = iPlace.w;
    mat4 m = pose(iPose.x); if (iPose.z > 0.0) m = m*(1.0-iPose.z) + pose(iPose.y)*iPose.z;
    float c = cos(iPlace.z), s = sin(iPlace.z);
    return mat4(c,0.,-s,0., 0.,1.,0.,0., s,0.,c,0., iPlace.x,0.,iPlace.y,1.) * m; }`;

// ───────────────────── 2. SURFACE GLYPH MATERIAL ─────────────────────
// Characters live on the surface, in rest-pose space, and pick themselves by light.
// Letters keep a readable size on screen: `px` is the height to aim for, and the grid halves or doubles to stay near it.
// The surface under them is almost black, so what you see is the text. Thin parts keep some fill or they would vanish.
export function glyphMaterial({ ramp, px = 14, color = 0xffffff, density = 18, thin = density >= 12 || ramp === 'rim', useUV = false, fill = 0.05, side = THREE.FrontSide,
                         emissive = 0, gain = 1, infect = 1, noise = 0, skin = 0x8a7060, poses = null, map = null, scenery = false, cut = scenery, scroll = 0 }) {
  return new THREE.ShaderMaterial({ side,
    uniforms: { ...G,
      uRow: { value: row(ramp) }, uColor: { value: new THREE.Color(color) },
      uSkin: { value: new THREE.Color(skin) }, uDensity: { value: density },
      uFill: { value: fill * (thin ? .28 : .10) }, uSize: { value: px }, uEmissive: { value: emissive }, uGain: { value: gain },
      uInfect: { value: infect }, uNoise: { value: noise },
      uFlash: { value: 0 }, uWound: { value: 0 }, uGone: { value: 0 }, uPoses: { value: poses }, uMap: { value: map }, uScroll: { value: scroll } },
    defines: { ...(map && { PICTURE: 1 }), ...(scenery && { SCENERY: 1 }), ...(cut && { CUT: 1 }), ...(useUV && { USE_GLYPH_UV: 1 }), ...(poses && { CROWD: 1 }) },
    vertexShader: /* glsl */`
      #include <common>
      #include <skinning_pars_vertex>
      varying vec3 vRest, vRestN, vWorld, vN; varying vec2 vG; uniform float uScroll, uTime;
      #ifdef PICTURE
        varying vec2 vPic;
        #ifdef USE_GLYPH_UV
          attribute vec2 uv1;                              // the file stores letters first, picture second
        #else
          #define uv1 uv
        #endif
      #endif
      #ifdef CROWD
        ${CROWD_VERT}
      #endif
      void main(){
        vRest = position; vRestN = normal; vG = uv;        // BEFORE skinning: glyphs stick
        #ifdef PICTURE
          vPic = uv1;
        #endif
        #include <beginnormal_vertex>
        #include <skinbase_vertex>
        #include <skinnormal_vertex>
        #include <begin_vertex>
        #include <skinning_vertex>
        mat4 m = modelMatrix;
        #ifdef CROWD
          m = crowdMatrix();
        #endif
        #ifdef USE_INSTANCING
          m = modelMatrix * instanceMatrix;
          vRest.xz += instanceMatrix[3].xz * 7.3;          // vary letters per instance
        #endif
        vec4 w = m * vec4(transformed, 1.0);
        vRest.z -= uScroll*uTime;                           // a moving belt carries its letters
        vWorld = w.xyz; vN = mat3(m) * objectNormal;
        gl_Position = projectionMatrix * viewMatrix * w;
      }`,
    fragmentShader: /* glsl */`
      uniform float uTime,uPx,uSize,uRow,uDensity,uFill,uEmissive,uGain,uInfect,uNoise,uFlash,uWound,uGone;
      uniform vec3 uMoon,uColor,uSkin,uAir; uniform float uGlow,uAmbient;
      varying vec3 vRest, vRestN, vWorld, vN; varying vec2 vG;
      #ifdef PICTURE
        uniform sampler2D uMap; varying vec2 vPic;
      #endif
      #ifdef CROWD
        flat varying vec4 vState; flat varying float vSeed;
        #define FLASH vState.x
        #define WOUND vState.y
        #define GONE vState.z
        #define GLOW (uEmissive > 1.0 ? vState.w : uEmissive)
        #define SEED vSeed
      #else
        #define FLASH uFlash
        #define WOUND uWound
        #define GONE uGone
        #define GLOW uEmissive
        #define SEED 0.0
      #endif
      ${GLYPH_LIB}
      ${LIGHT_LIB}
      vec2 surfaceCoord(){
        #ifdef USE_GLYPH_UV
          return vG;
        #else                                              // hard triplanar, no blending
          vec3 a = abs(vRestN), p = vRest;
          if (a.y > a.x && a.y > a.z) return vec2(p.x, -p.z*.62);   // stretched away from the camera, so floor text is not squashed flat
          if (a.x > a.z) return vec2(-p.z*sign(vRestN.x), p.y);
          return vec2(p.x*sign(vRestN.z), p.y);
        #endif
      }
      void main(){
        vec3 n = normalize(vN) * (gl_FrontFacing ? 1.0 : -1.0);
        float moon = max(dot(n,uMoon),0.0);
        vec3  toF  = uFire - vWorld;
        float fire = (0.35+0.65*max(dot(n,normalize(toF)),0.0)) * 0.95*uGlow/(1.0+dot(toF,toF)*0.55);
        fire *= 0.85 + 0.15*sin(uTime*13.0);
        float lit = lamps(vWorld, n); fire += lit;
        float L = uAmbient + 0.80*moon*moon + fire;
        L *= 1.0 + uNoise*(vnoise(vWorld.xz*1.3) + 0.5*vnoise(vWorld.xz*4.1) - 0.75)*1.6;

        vec3 paint = uColor;
        #ifdef PICTURE                                     // colour and shade the letters from the model's own picture
          vec3 pic = texture2D(uMap, vPic, 1.5).rgb; float top = max(pic.r, max(pic.g, pic.b));
          paint = pic/(top+0.03) * (0.42+0.85*sqrt(top)) * uColor; L *= 0.55 + 1.1*sqrt(top);
        #endif

        vec2 s0 = surfaceCoord() * uDensity * vec2(1.65, 1.0), sx = dFdx(s0), sy = dFdy(s0);
        // Which size of letter? Ask at the middle of a big cell, so its whole block agrees and no letter is cut where the size changes.
        float want = log2(uPx / (uDensity * uSize * max(distance(vWorld, cameraPosition), .5))), big = exp2(floor(want)), turn = sx.x*sy.y - sy.x*sx.y;
        if (abs(turn) > 1e-9) { vec2 d = (floor(s0*big) + .5)/big - s0; want += clamp(dot(vec2(dFdx(want), dFdy(want)), vec2(sy.y*d.x - sy.x*d.y, -sx.y*d.x + sx.x*d.y)/turn), -.5, .5); }
        float lod = big * (want - log2(big) > .5 ? 2.0 : 1.0); vec2 g = s0 * lod;
        vec2 cell = floor(g), f = g - cell, gx = sx * lod, gy = sy * lod;

        // One character must see ONE light value. Extrapolate L to the cell centre.
        float det = gx.x*gy.y - gy.x*gx.y, Lc = L;
        if (abs(det) > 1e-7) {
          vec2 d = vec2(0.5) - f;
          vec2 px = vec2(gy.y*d.x - gy.x*d.y, -gx.y*d.x + gx.x*d.y)/det;
          Lc = L + clamp(dFdx(L)*px.x + dFdy(L)*px.y, -0.25, 0.25);
        }
        float h = hash(cell + SEED);
        if (h < GONE) discard;                            // dissolve letter by letter
        #ifdef CUT
          if (h < cutAway(vWorld)) discard;
        #endif
        float lum = clamp(pow(max(Lc,0.0),0.7)*uGain + (h-0.5)*0.26, 0.0, 0.999);
        float ink = glyph(floor(lum*16.0), uRow, f, gx, gy) * step(WOUND, fract(h*7.31));

        vec3 tint = paint * mix(vec3(0.80,0.88,1.0), vec3(1.0,0.62,0.30), clamp(fire/(moon+fire+.1),0.,1.));
        vec3 col = tint*uFill*L*0.4 + tint*ink*(0.16 + lum*1.25 + GLOW*1.15)*(.8 + .4*fract(h*17.3));

        // Infection: each cell flips once the front passes it. Edge cells burn red.
        float front = uInfect*1.5 - 0.25 - vRest.y*0.12;
        float k = h*0.35;
        if (uInfect < 1.0 && front < k) col = uSkin*(0.15+L);
        else if (front < k+0.10 && uInfect < 1.0) col = vec3(1.6,0.08,0.05)*(0.2+ink);

        col += FLASH*(0.12 + ink*1.3);

        #ifdef SCENERY
          float fog = smoothstep(24.0, 96.0, distance(vWorld, uFire));                 // landmarks show from further off
        #else
          float fog = smoothstep(9.0, 26.0, distance(vWorld, uFire));
        #endif
        fog *= 1.0 - clamp(lit*2.0 + GLOW, 0.0, .8);       // lantern light carries
        gl_FragColor = vec4(mix(col, uAir, fog), 1.0);
      }`,
  });
}

// Thin broken outline: the hull drawn inside-out, slightly inflated.
export function outlineMaterial(poses = null) {
  return new THREE.ShaderMaterial({ side: THREE.BackSide,
    uniforms: { uPoses: { value: poses } }, defines: poses ? { CROWD: 1 } : {},
    vertexShader: /* glsl */`
      #include <common>
      #include <skinning_pars_vertex>
      #ifdef CROWD
        ${CROWD_VERT}
      #endif
      void main(){
        #include <beginnormal_vertex>
        #include <skinbase_vertex>
        #include <skinnormal_vertex>
        #include <begin_vertex>
        transformed += objectNormal*0.007;
        #include <skinning_vertex>
        #ifdef CROWD
          gl_Position = projectionMatrix*viewMatrix*(crowdMatrix()*vec4(transformed,1.0));
          if (iState.z > 0.0) gl_Position = vec4(2.0,2.0,2.0,1.0);   // no outline while forming or falling apart
        #else
          gl_Position = projectionMatrix*modelViewMatrix*vec4(transformed,1.0);
        #endif
      }`,
    fragmentShader: `void main(){ float d = step(0.35, fract((gl_FragCoord.x+gl_FragCoord.y)*0.11));
      gl_FragColor = vec4(vec3(0.16)*d, 1.0); }` });
}

// ───────────────────── 3. TYPE BLOCKS ─────────────────────
// Living things and loose matter are made of cast type: small metal blocks with one letter on each face. All are one draw call.
export function blockField(max = 1400) {
  const box = new THREE.BoxGeometry(1, 1, 1), geo = new THREE.InstancedBufferGeometry(), buf = {}; geo.index = box.index; for (const n of ['position', 'normal', 'uv']) geo.setAttribute(n, box.attributes[n]);
  for (const n of ['iPos', 'iQuat', 'iInk', 'iMore']) geo.setAttribute(n, buf[n] = new THREE.InstancedBufferAttribute(new Float32Array(max * 4), 4).setUsage(THREE.DynamicDrawUsage));
  const mesh = new THREE.Mesh(geo, new THREE.ShaderMaterial({ uniforms: { ...G },
    vertexShader: /* glsl */`
      attribute vec4 iPos, iQuat, iInk, iMore; varying vec2 vF; varying vec3 vN, vW, vC; flat varying vec2 vS;       // place+size | turn | colour+letter | glow
      vec3 turn(vec3 v){ return v + 2.0*cross(iQuat.xyz, cross(iQuat.xyz, v) + iQuat.w*v); }
      void main(){ vF = uv; vN = turn(normal); vW = iPos.xyz + turn(position)*iPos.w; vC = iInk.rgb; vS = vec2(iInk.w, iMore.x); gl_Position = projectionMatrix*viewMatrix*vec4(vW, 1.0); }`,
    fragmentShader: /* glsl */`
      varying vec2 vF; varying vec3 vN, vW, vC; flat varying vec2 vS; uniform vec3 uMoon, uAir; uniform float uAmbient, uGlow;
      ${GLYPH_LIB}
      ${LIGHT_LIB}
      void main(){
        vec3 n = normalize(vN), f = uFire - vW; float moon = max(dot(n, uMoon), 0.0), lit = lamps(vW, n), fire = (.4 + .6*max(dot(n, normalize(f)), 0.0))*.5*uGlow/(1.0 + dot(f, f)*.7);
        float L = uAmbient*1.5 + .75*moon + .35*max(n.y, 0.0) + lit + fire; vec2 e = min(vF, 1.0 - vF); float rim = 1.0 - smoothstep(.05, .10, min(e.x, e.y));
        float ink = glyph(vS.x, ${row('type')}.0, (vF - .5)*1.02 + .5, dFdx(vF)*1.02, dFdy(vF)*1.02);
        vec3 body = vC*(.045 + rim*.13), face = mix(vC, vec3(1.0), .16)*1.25, col = mix(body, face, ink)*(min(L, 1.0) + .16) + vC*vS.y*(.12 + ink*1.3);
        float fog = smoothstep(12.0, 34.0, distance(vW, uFire)); gl_FragColor = vec4(mix(col, uAir, fog*(1.0 - clamp(vS.y, 0.0, .8))), 1.0);
      }` }));
  mesh.frustumCulled = false; let n = 0;
  mesh.begin = () => { n = 0; };
  mesh.put = (x, y, z, size, q, c, letter, glow = 0) => { if (n >= max) return; buf.iPos.setXYZW(n, x, y, z, size); buf.iQuat.setXYZW(n, q.x, q.y, q.z, q.w); buf.iInk.setXYZW(n, c.r, c.g, c.b, letter); buf.iMore.setX(n, glow); n++; };
  mesh.end = () => { geo.instanceCount = n; for (const k in buf) { buf[k].clearUpdateRanges(); buf[k].addUpdateRange(0, n * 4); buf[k].needsUpdate = true; } return n; };
  return mesh;
}
