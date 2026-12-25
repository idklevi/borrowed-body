import * as THREE from 'three';
import { G, GLYPH_LIB, LIGHT_LIB, row } from './glyph.js';

const rnd = Math.random;

// ───────────────────────── 5. GLYPH PARTICLES ─────────────────────────
export function flame({ count = 260, radius = .41, height = .75, size = .17, vel }) {
  const N=count, geo=new THREE.InstancedBufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute([-.5,-.5,0,.5,-.5,0,-.5,.5,0,.5,.5,0],3));
  geo.setIndex([0,1,2,2,1,3]);
  const s=new Float32Array(N*4).map(()=>rnd()); geo.setAttribute('aS',new THREE.InstancedBufferAttribute(s,4)); geo.instanceCount=N;
  const fire=new THREE.Mesh(geo,new THREE.ShaderMaterial({ transparent:true, depthWrite:false, side:THREE.DoubleSide,
    uniforms:{...G,uVel:{value:vel}, uShape:{value:new THREE.Vector3(radius,height,size)}},
    vertexShader:/* glsl */`
      attribute vec4 aS; uniform float uTime; uniform vec3 uFire,uVel,uShape; varying vec2 vF; varying float vA,vS;
      void main(){
        float life=.5+.7*aS.y, a=fract(uTime/life+aS.x); vA=a; vF=position.xy+.5;
        vS=floor(fract(aS.w*31.0+floor(uTime*7.0)*.137)*8.0);     // letters flicker
        float th=aS.z*6.283; vec3 o=vec3(cos(th),0.,sin(th))*(uShape.x*(1.0-a*.55));
        o.y=a*a*uShape.y+.02; o.x+=sin(uTime*6.0+aS.x*40.0)*.17*uShape.x*a; o-=uVel*a*life*.8;
        vec4 mv=viewMatrix*vec4(uFire+o,1.0);
        float r=(aS.w-.5)*1.4, c=cos(r), n=sin(r);
        mv.xy+=mat2(c,n,-n,c)*position.xy*(uShape.z*(1.0-a*.65));
        gl_Position=projectionMatrix*mv;
      }`,
    fragmentShader:/* glsl */`
      varying vec2 vF; varying float vA,vS; ${GLYPH_LIB}
      void main(){
        float ink=glyph(vS,${row('fx')}.0,vF,dFdx(vF),dFdy(vF)); if(ink<.4) discard;
        vec3 c=mix(vec3(1.35,.72,.16),vec3(.75,.13,.015),smoothstep(.05,.75,vA));
        gl_FragColor=vec4(c,1.0-smoothstep(.7,1.,vA));
      }`}));
  fire.frustumCulled=false; return fire;
}

// Letters thrown from hits. A fixed ring of quads: spawning only writes attributes, the GPU moves them.
export function letterBurst(max = 5000, ramp = 'ink') {
  const geo = new THREE.InstancedBufferGeometry(), buf = {};
  geo.setAttribute('position', new THREE.Float32BufferAttribute([-.5,-.5,0,.5,-.5,0,-.5,.5,0,.5,.5,0], 3));
  geo.setIndex([0,1,2,2,1,3]); geo.instanceCount = max;
  for (const n of ['aFrom', 'aVel', 'aInk']) {
    buf[n] = new THREE.InstancedBufferAttribute(new Float32Array(max * 4), 4).setUsage(THREE.DynamicDrawUsage); geo.setAttribute(n, buf[n]);
  }
  const mesh = new THREE.Mesh(geo, new THREE.ShaderMaterial({ side: THREE.DoubleSide, uniforms: { ...G },
    vertexShader: /* glsl */`
      attribute vec4 aFrom, aVel, aInk;                    // xyz+birth, xyz+life, colour+slot
      uniform float uTime; varying vec2 vF; varying vec3 vC; varying float vS;
      void main(){
        float t = uTime - aFrom.w, a = t / max(aVel.w, 1e-3);
        if (aVel.w <= 0.0 || a >= 1.0) { gl_Position = vec4(2.0,2.0,2.0,1.0); return; }
        float drag = (1.0 - exp(-2.2*t)) / 2.2;            // air slows them
        vec3 p = aFrom.xyz + vec3(aVel.x*drag, aVel.y*t - 4.9*t*t, aVel.z*drag);
        p.y = max(p.y, 0.05);                              // then they lie on the ground
        vF = position.xy + .5; vS = aInk.w; vC = aInk.rgb * (1.0 - a*a);
        vec4 mv = viewMatrix * vec4(p, 1.0);
        float r = aFrom.x*40.0 + min(t, .8)*aVel.x*3.0, c = cos(r), n = sin(r);
        mv.xy += mat2(c,n,-n,c) * position.xy * .105 * (1.0 - a*a*.7);
        gl_Position = projectionMatrix * mv;
      }`,
    fragmentShader: /* glsl */`
      varying vec2 vF; varying vec3 vC; varying float vS; ${GLYPH_LIB}
      void main(){ if (glyph(vS, ${row(ramp)}.0, vF, dFdx(vF), dFdy(vF)) < .4) discard; gl_FragColor = vec4(vC, 1.0); }` }));
  mesh.frustumCulled = false;
  let next = 0; const p = new THREE.Vector3(), c = new THREE.Color();
  /** Throw n letters. point(out) gives each start; dir {x,z} biases them away from the blow. */
  mesh.emit = ({ n, point, dir = { x: 0, z: 0 }, push = 2, spread = 1.6, up = 2.2, color = 0xff4a38, life = 1.1 }) => {
    c.set(color);
    for (let i = 0; i < n; i++, next = (next + 1) % max) {
      point(p);
      buf.aFrom.setXYZW(next, p.x, p.y, p.z, G.uTime.value);
      const k = rnd() * push;
      buf.aVel.setXYZW(next, dir.x * k + (rnd() - .5) * spread * 2, up * (.2 + rnd()), dir.z * k + (rnd() - .5) * spread * 2, life * (.6 + rnd() * .8));
      const b = .6 + rnd() * .8; buf.aInk.setXYZW(next, c.r * b, c.g * b, c.b * b, 4 + Math.floor(rnd() * 12));
    }
    for (const k in buf) buf[k].needsUpdate = true;
  };
  return mesh;
}

// A circle of letters on the ground. With fill 0..1 it is a warning that closes in; with fill -1 it is only the edge.
export function groundMark(color) {
  const u = { ...G, uAt: { value: new THREE.Vector4() }, uWay: { value: new THREE.Vector3(0, 1, -1) }, uInk: { value: new THREE.Color(color) } };
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(2, 2).rotateX(-Math.PI / 2), new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: u,
    vertexShader: /* glsl */`
      uniform vec4 uAt; varying vec2 vP;                   // x, z, radius, fill
      void main(){ vP = position.xz * (uAt.z + .3); gl_Position = projectionMatrix * viewMatrix * vec4(uAt.x + vP.x, .09, uAt.y + vP.y, 1.0); }`,
    fragmentShader: /* glsl */`
      uniform vec4 uAt; uniform vec3 uInk, uWay; uniform float uTime; varying vec2 vP; ${GLYPH_LIB}      // uWay: direction, and the cosine of half the angle
      void main(){
        vec2 g = vec2(vP.x, -vP.y) * vec2(1.65, 1.0) * 5.0, cell = floor(g), f = g - cell;
        float d = length((cell + .5) / vec2(1.65, 1.0) / 5.0), h = hash(cell);      // one distance per letter
        float edge = 1.0 - smoothstep(.10, .26, abs(d - uAt.z)), inside = step(d, uAt.z * uAt.w);
        float k = uAt.w < 0.0 ? edge : max(edge, inside * .55);
        if (k < .05 || (d > .3 && dot(normalize(vP), uWay.xy) < uWay.z)) discard;
        float ink = glyph(floor(fract(h + floor(uTime*9.0)*.173)*12.0) + 4.0, ${row('ink')}.0, f, dFdx(g), dFdy(g)); if (ink < .4) discard;
        gl_FragColor = vec4(uInk * (.5 + k * 1.3), k);
      }` }));
  mesh.frustumCulled = false; mesh.visible = false;
  mesh.show = at => { mesh.visible = !!at; if (!at) return; u.uAt.value.set(at.x, at.z, at.r, at.fill); if (at.yaw === undefined) u.uWay.value.set(0, 1, -2); else u.uWay.value.set(Math.sin(at.yaw), Math.cos(at.yaw), Math.cos(at.half)); };
  return mesh;
}

// Letters adrift in the air: a box of them that wraps round the player, so a few hundred seem to be everywhere.
export function drift({ count, color, size, fall, box = [26, 6, 24], glow = 0 }) {
  const geo = new THREE.InstancedBufferGeometry(), s = new Float32Array(count * 4).map(() => rnd());
  geo.setAttribute('position', new THREE.Float32BufferAttribute([-.5,-.5,0,.5,-.5,0,-.5,.5,0,.5,.5,0], 3)); geo.setIndex([0,1,2,2,1,3]);
  geo.setAttribute('aS', new THREE.InstancedBufferAttribute(s, 4)); geo.instanceCount = count;
  const mesh = new THREE.Mesh(geo, new THREE.ShaderMaterial({ side: THREE.DoubleSide,
    uniforms: { ...G, uBox: { value: new THREE.Vector3(...box) }, uInk: { value: new THREE.Color(color) }, uHow: { value: new THREE.Vector3(size, fall, glow) } },
    vertexShader: /* glsl */`
      attribute vec4 aS; uniform float uTime; uniform vec3 uBox, uInk, uHow, uAir; varying vec2 vF; varying vec3 vC; varying float vS; ${LIGHT_LIB}
      void main(){
        float t = uTime + aS.w*90.0; vec3 p = aS.xyz*uBox;
        p += vec3(.55*uTime*uHow.y + sin(t*.9)*.5, -uTime*uHow.y*(.6+.6*aS.w), sin(t*.7+aS.x*9.0)*.6);
        vec3 from = vec3(uPlayer.x, 0.0, uPlayer.z - 4.0) - vec3(uBox.x*.5, 0.0, uBox.z*.5); p = from + mod(p - from, uBox); p.y += .06;
        vec3 f = uFire - p; float blink = smoothstep(.1, .9, sin(t*1.7));
        float light = mix(.16 + .9/(1.0+dot(f,f)*.4) + lamps(p, vec3(0.0)), blink*1.5, uHow.z);
        vC = mix(uInk*light, uAir, smoothstep(9.0, 15.0, length(f)));
        vF = position.xy + .5; vS = 4.0 + floor(aS.w*12.0); float r = t*(1.2 - uHow.z), c = cos(r), n = sin(r);
        vec4 mv = viewMatrix*vec4(p, 1.0); mv.xy += mat2(c,n,-n,c)*position.xy*vec2(1.0, mix(.45 + .55*abs(sin(t*2.1)), 1.0, uHow.z))*uHow.x*mix(1.0, blink, uHow.z);
        gl_Position = -mv.z < 4.5 ? vec4(2.0,2.0,2.0,1.0) : projectionMatrix*mv;      // none in your face
      }`,
    fragmentShader: /* glsl */`
      varying vec2 vF; varying vec3 vC; varying float vS; ${GLYPH_LIB}
      void main(){ if (glyph(vS, ${row('leaf')}.0, vF, dFdx(vF), dFdy(vF)) < .35) discard; gl_FragColor = vec4(vC, 1.0); }` }));
  mesh.frustumCulled = false; return mesh;
}

// A rectangle of warning letters on the floor. With fill 0..1 the letters close in from both long sides; with fill -1 only the edge shows.
export function laneMark(color = 0xff5a34) {
  const u = { ...G, uAt: { value: new THREE.Vector4() }, uHow: { value: new THREE.Vector4() }, uInk: { value: new THREE.Color(color) } };
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(2, 2).rotateX(-Math.PI / 2), new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: u,
    vertexShader: /* glsl */`
      uniform vec4 uAt, uHow; varying vec2 vP;             // x, z, half width, half length | sin, cos of the turn, fill, glow
      void main(){ vP = vec2(position.x*uAt.z, position.z*uAt.w); gl_Position = projectionMatrix * viewMatrix * vec4(uAt.x + vP.x*uHow.y + vP.y*uHow.x, .085, uAt.y - vP.x*uHow.x + vP.y*uHow.y, 1.0); }`,
    fragmentShader: /* glsl */`
      uniform vec4 uAt, uHow; uniform vec3 uInk; uniform float uTime; varying vec2 vP; ${GLYPH_LIB}
      void main(){
        vec2 g = vec2(vP.x, -vP.y) * vec2(1.65, 1.0) * 3.6, cell = floor(g), f = g - cell, c = abs((cell + .5) / vec2(1.65, 1.0) / 3.6); float h = hash(cell);
        float edge = 1.0 - smoothstep(.12, .34, min(uAt.z - c.x, uAt.w - c.y)), in_ = step(1.0 - uHow.z, c.x / uAt.z), k = uHow.z < 0.0 ? edge : max(edge, .16 + in_*.6); if (k < .05) discard;
        float ink = glyph(floor(fract(h + floor(uTime*8.0)*.173)*12.0) + 4.0, ${row('ink')}.0, f, dFdx(g), dFdy(g)); if (ink < .4) discard;
        gl_FragColor = vec4(uInk * (.45 + k*1.2) * uHow.w, k);
      }` }));
  mesh.frustumCulled = false; mesh.visible = false;
  /** q: x, z (middle), w, l (full size), yaw, k (fill), color, glow */
  mesh.show = q => { mesh.visible = !!q; if (!q) return; u.uAt.value.set(q.x, q.z, q.w / 2, q.l / 2); u.uHow.value.set(Math.sin(q.yaw ?? 0), Math.cos(q.yaw ?? 0), q.k ?? -1, q.glow ?? 1); u.uInk.value.set(q.color ?? color); };
  return mesh;
}
