// Fire, dust, sand, sparks, light shafts and water. Everything small is pooled and drawn in one call per kind.
import * as THREE from '../lib/three.module.min.js';

const V = (x, y, z) => new THREE.Vector3(x, y, z), OUT = '\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n'; // colours below are light, not paint, so they go through the same curve as the rest
const HASH = 'float h1(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5);}float n1(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h1(i),h1(i+vec2(1,0)),f.x),mix(h1(i+vec2(0,1)),h1(i+vec2(1,1)),f.x),f.y);}';
const smooth = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
// Smooth noise in one dimension
const at = i => { const s = Math.sin(i * 127.1) * 43758.5; return s - Math.floor(s); }, wander = t => { const i = Math.floor(t), f = t - i; return at(i) + (at(i + 1) - at(i)) * f * f * (3 - 2 * f); };
// Closer to the target by the same share per second at any frame rate
export const damp = (k, dt) => 1 - Math.exp(-k * dt);

// ---------- Torches ----------
// One draught drives the flame's shape, its light and the way that light moves. Now and then a gust nearly blows it out.
export function breathe(t, time, calm) {
  const s = t.s; if (calm) { t.now = t.lit; t.lean = 0; return; }
  const gust = smooth(.8, .94, wander(time * .31 + s * 3.7)), f = .86 + wander(time * 6.2 + s) * .2 + (wander(time * 15 + s * 2) - .5) * .12;
  t.lean = (wander(time * 1.7 + s * 5) - .5) * .7 + gust * (Math.sin(time * 13 + s) * .35 + .8); t.now = t.lit * f * (1 - gust * .45) + (t.flare || 0);
}
export function makeFire(torches, small) {
  const g = new THREE.InstancedBufferGeometry(), p = new THREE.PlaneGeometry(1, 1), n = torches.length; g.index = p.index; g.setAttribute('position', p.attributes.position); g.setAttribute('uv', p.attributes.uv);
  g.setAttribute('at', new THREE.InstancedBufferAttribute(new Float32Array(torches.flatMap(t => [t.p.x, t.p.y, t.p.z, t.k])), 4)); g.setAttribute('sd', new THREE.InstancedBufferAttribute(new Float32Array(torches.map(t => t.s)), 1));
  const now = new THREE.InstancedBufferAttribute(new Float32Array(n * 2), 2); now.setUsage(THREE.DynamicDrawUsage); g.setAttribute('now', now); g.instanceCount = n;
  const fire = new THREE.Mesh(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { t: { value: 0 } },
    vertexShader: `attribute vec4 at;attribute float sd;attribute vec2 now;varying vec2 u;varying float s,far;varying vec2 v;void main(){u=uv;s=sd;v=now;vec4 c=viewMatrix*vec4(at.xyz,1.);far=smoothstep(60.,14.,-c.z);float cd=step(at.w,.3);
      c.xy+=position.xy*vec2(1.7,2.1)*(at.w<.3?.3:mix(.8,1.22,step(1.2,at.w)))+vec2(0.,.16*(1.-cd));gl_Position=now.x>.01?projectionMatrix*c:vec4(9.,9.,9.,1.);}`,
    fragmentShader: `uniform float t;varying vec2 u;varying float s,far;varying vec2 v;${HASH}
      void main(){vec2 p=(u-.5)*vec2(1.7,2.1);float halo=exp(-dot(p,p)*6.)*smoothstep(1.05,.5,length(p));p.y+=.36;float y=clamp(p.y/(.86*(.55+v.x*.45)),0.,1.);
        p.x-=v.y*y*y*.3;p.x+=(n1(vec2(p.x*5.+s,p.y*4.2-t*4.2+s))-.5)*.3*y+(n1(vec2(s*3.,p.y*9.-t*7.))-.5)*.1*y;
        float w=.185*pow(max(0.,1.-y),.62)*smoothstep(-.13,.1,p.y)*(1.+(n1(vec2(t*3.,s))-.5)*.2)+.001,d=abs(p.x)/w;
        float body=smoothstep(1.,.35,d)*smoothstep(1.,.5,y+n1(vec2(p.x*9.+s,p.y*6.-t*6.))*.32)*step(-.13,p.y),core=smoothstep(.75,.0,d)*smoothstep(.72,.1,y)*step(-.1,p.y),blue=smoothstep(.1,-.06,p.y)*body;
        vec3 c=mix(vec3(1.5,.2,.008),vec3(4.2,1.25,.12),body)*body+vec3(5.5,2.7,.62)*core*core;c=mix(c,vec3(.35,.55,1.6),blue*.45);
        gl_FragColor=vec4((c+vec3(1.,.36,.09)*halo*.2*far)*min(1.4,v.x),1.);${OUT}}` }));
  fire.frustumCulled = false;

  // Embers rise from every torch of any size. Each one's whole life is worked out from the clock.
  const big = torches.map((t, i) => [t, i]).filter(([t]) => t.k > .55), per = small ? 4 : 8, m = big.length * per, e = new THREE.BufferGeometry(), a = new Float32Array(m * 3), b = new Float32Array(m * 2), who = new Int32Array(m);
  for (let i = 0; i < m; i++) { const [t, j] = big[(i / per) | 0]; a.set([t.p.x, t.p.y, t.p.z], i * 3); b.set([Math.random(), 1], i * 2); who[i] = j; }
  e.setAttribute('position', new THREE.BufferAttribute(a, 3)); const live = new THREE.BufferAttribute(b, 2); live.setUsage(THREE.DynamicDrawUsage); e.setAttribute('sd', live);
  const embers = new THREE.Points(e, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { t: { value: 0 }, px: { value: 900 } },
    vertexShader: `attribute vec2 sd;uniform float t,px;varying float k;void main(){float q=sd.x*61.7,l=fract(t*(.22+fract(q)*.2)+q);float on=step(.45,fract(sin(floor(t*(.22+fract(q)*.2)+q)*12.9+q)*437.5))*sd.y;
      vec3 p=position+vec3(sin(q*9.+l*7.)*.16*l+sin(t*.7+q)*.2*l,.1+l*(1.1+fract(q*3.)*.9),cos(q*7.+l*6.)*.16*l);vec4 c=viewMatrix*vec4(p,1.);k=(1.-l)*smoothstep(0.,.08,l)*on;gl_Position=k>.001&&-c.z<26.?projectionMatrix*c:vec4(9.,9.,9.,1.);gl_PointSize=clamp(px*.012/-c.z,1.2,7.);}`,
    fragmentShader: `varying float k;void main(){float d=length(gl_PointCoord-.5);gl_FragColor=vec4(mix(vec3(3.,.5,.05),vec3(7.,2.6,.6),k)*smoothstep(.5,.05,d)*k,1.);${OUT}}` })); embers.frustumCulled = false;
  return { fire, embers, frame(time) { torches.forEach((t, i) => now.setXY(i, t.now, t.lean)); now.needsUpdate = true; fire.material.uniforms.t.value = embers.material.uniforms.t.value = time; for (let i = 0; i < m; i++) b[i * 2 + 1] = torches[who[i]].lit; live.needsUpdate = true; } };
}

// Marks that lie flat on something: smoke above torches, and the soft dark where a thing touches the floor
export function stamps(map, list, opacity = 1) { // list of { p, q (quaternion), w, h }
  const m = new THREE.InstancedMesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ map, color: 0x050302, transparent: true, opacity, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }), list.length), o = new THREE.Object3D();
  list.forEach((s, i) => { o.position.copy(s.p); o.quaternion.copy(s.q); o.scale.set(s.w, s.h, 1); o.updateMatrix(); m.setMatrixAt(i, o.matrix); }); m.renderOrder = -1; return m;
}

// ---------- A shaft of light, and the dust that drifts through it ----------
export function makeShaft(count) {
  const beam = { at: V(0, 0, 0), dir: V(0, -1, 0), r: new THREE.Vector2(.45, 1.9), len: { value: 8 }, k: { value: 0 }, tint: new THREE.Color(1, .8, .52) }, u = { t: { value: 0 }, at: { value: beam.at }, dir: { value: beam.dir }, r: { value: beam.r }, len: beam.len, k: beam.k, tint: { value: beam.tint }, px: { value: 900 } };
  const cone = new THREE.Mesh(new THREE.CylinderGeometry(1, 1, 1, 40, 10, true), new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, uniforms: u,
    vertexShader: `uniform vec2 r;varying float y;varying vec3 n,v,w;void main(){y=uv.y;vec3 p=position;p.xz*=mix(r.y,r.x,uv.y)*1.12;vec4 a=modelMatrix*vec4(p,1.);w=a.xyz;vec4 q=viewMatrix*a;n=normalize(normalMatrix*normal);v=normalize(-q.xyz);gl_Position=projectionMatrix*q;}`,
    fragmentShader: `uniform float t,k;uniform vec3 tint;varying float y;varying vec3 n,v,w;${HASH}
      void main(){float f=abs(dot(normalize(n),normalize(v)));f=pow(smoothstep(.0,1.,f),2.6);float s=n1(w.xz*.9+vec2(t*.09,w.y*.35-t*.05))*.6+n1(w.xy*2.1+vec2(-t*.07,t*.04)+w.z)*.4;
        float a=atan(w.z,w.x);float e=smoothstep(0.,.16,y)*(.25+.75*y*y)*smoothstep(1.,.93,y);gl_FragColor=vec4(tint*f*e*(.2+s*1.1)*k*.085,1.);${OUT}}` }));
  cone.frustumCulled = false;
  const g = new THREE.BufferGeometry(), a = new Float32Array(count * 3); for (let i = 0; i < a.length; i++) a[i] = Math.random() * 14; g.setAttribute('position', new THREE.BufferAttribute(a, 3));
  // Specks wander in a box that follows the camera, and shine where the shaft catches them
  const dust = new THREE.Points(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { ...u, eye: { value: V(0, 0, 0) }, amb: { value: new THREE.Color(.5, .34, .18) } },
    vertexShader: `uniform float t,px,len,k;uniform vec3 eye,at,dir;uniform vec2 r;varying float b;varying float s;void main(){float q=dot(position,vec3(.37,.71,.13));vec3 p=position+vec3(sin(t*.21+q*5.)*.5,t*(.03+fract(q)*.05),cos(t*.17+q*3.)*.5);p=mod(p-eye+7.,14.)+eye-7.;
      float d=dot(p-at,dir),R=mix(r.x,r.y,clamp(d/len,0.,1.));b=smoothstep(R,R*.55,length(p-at-dir*d))*step(0.,d)*step(d,len)*k;vec4 c=viewMatrix*vec4(p,1.);s=.45+.55*sin(t*(1.+fract(q*7.))+q*40.);s*=smoothstep(.4,1.2,-c.z)*smoothstep(9.,4.,-c.z);gl_Position=projectionMatrix*c;gl_PointSize=clamp(px*.0075/-c.z*(1.+b*.6),1.,5.);}`,
    fragmentShader: `uniform vec3 tint,amb;varying float b,s;void main(){float d=length(gl_PointCoord-.5);gl_FragColor=vec4((amb*.5+tint*b*2.6)*s*smoothstep(.5,.0,d),1.);${OUT}}` })); dust.frustumCulled = false;
  const down = V(0, 1, 0);
  return { cone, dust, beam, uniforms: u,
    aim(from, to, r0, r1) { beam.at.copy(from); beam.dir.copy(to).sub(from); beam.len.value = beam.dir.length(); beam.dir.normalize(); beam.r.set(r0, r1); cone.position.copy(from).addScaledVector(beam.dir, beam.len.value / 2); cone.scale.set(1, beam.len.value, 1); cone.quaternion.setFromUnitVectors(down, V(0, 0, 0).copy(beam.dir).negate()); } };
}

// ---------- Puffs and sparks ----------
export function makePuffs(scene, small) {
  const make = (n, additive, frag) => {
    const g = new THREE.InstancedBufferGeometry(), q = new THREE.PlaneGeometry(1, 1); g.index = q.index; g.setAttribute('position', q.attributes.position); g.setAttribute('uv', q.attributes.uv);
    const a = new THREE.InstancedBufferAttribute(new Float32Array(n * 4), 4), b = new THREE.InstancedBufferAttribute(new Float32Array(n * 4), 4); a.setUsage(THREE.DynamicDrawUsage); b.setUsage(THREE.DynamicDrawUsage); g.setAttribute('at', a); g.setAttribute('look', b); g.instanceCount = 0;
    const m = new THREE.Mesh(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: additive ? THREE.AdditiveBlending : THREE.NormalBlending, uniforms: { tint: { value: new THREE.Color(.3, .2, .11) } },
      vertexShader: `attribute vec4 at,look;varying vec2 u;varying vec4 l;void main(){u=uv;l=look;vec4 c=viewMatrix*vec4(at.xyz,1.);${additive ? 'vec3 d=(viewMatrix*vec4(look.yzw,0.)).xyz;vec2 e=normalize(d.xy+1e-4);float L=clamp(length(d.xy)*.035,.02,.3);c.xy+=e*position.y*L+vec2(-e.y,e.x)*position.x*at.w;' : 'float a=look.y;c.xy+=mat2(cos(a),-sin(a),sin(a),cos(a))*position.xy*at.w;'}gl_Position=projectionMatrix*c;}`, fragmentShader: 'uniform vec3 tint;varying vec2 u;varying vec4 l;' + HASH + frag }));
    m.frustumCulled = false; scene.add(m); return { m, g, a, b, n, list: Array.from({ length: n }, () => ({ life: 0, p: V(0, 0, 0), v: V(0, 0, 0) })), next: 0 };
  };
  const dust = make(small ? 60 : 140, false, `void main(){vec2 p=u-.5;float d=length(p),n=n1(p*5.+l.y*9.)*.6+n1(p*11.+l.y*5.)*.4;float a=smoothstep(.5,.08,d+(n-.5)*.34)*l.x;gl_FragColor=vec4(tint*(.75+n*.5),a*.5);${OUT}}`);
  const spark = make(small ? 40 : 110, true, `void main(){float a=smoothstep(.5,0.,abs(u.x-.5))*smoothstep(0.,.4,u.y)*smoothstep(1.,.8,u.y);gl_FragColor=vec4(mix(vec3(4.,.7,.08),vec3(9.,5.,1.8),l.x)*a*l.x,1.);${OUT}}`);
  const born = (S, p, spread, v, wild, life, size) => { const q = S.list[S.next]; S.next = (S.next + 1) % S.n; const r = () => Math.random() * 2 - 1; q.p.set(p.x + r() * spread, p.y + r() * spread * .3, p.z + r() * spread); q.v.set(v.x + r() * wild, v.y + r() * wild * .6, v.z + r() * wild); q.life = q.full = life * (.6 + Math.random() * .7); q.size = size * (.6 + Math.random() * .8); q.a = Math.random() * 6; };
  const zero = V(0, .25, 0);
  return {
    // Dust thrown up around a point
    dust(p, n = 6, { spread = .2, wild = .5, size = .5, life = 1.6, v = zero } = {}) { for (let i = 0; i < (small ? Math.ceil(n / 2) : n); i++) born(dust, p, spread, v, wild, life, size); },
    sparks(p, n, v, wild = 1.6) { for (let i = 0; i < n; i++) born(spark, p, .04, v, wild, .5, .022); },
    tint: dust.m.material.uniforms.tint.value,
    frame(dt) {
      for (const S of [dust, spark]) {
        let k = 0; for (const q of S.list) {
          if (q.life <= 0) continue; q.life -= dt; if (q.life <= 0) continue; const f = q.life / q.full, hot = S === spark;
          if (hot) q.v.y -= 9 * dt; else { q.v.multiplyScalar(Math.exp(-2.2 * dt)); q.v.y += .05 * dt; } q.p.addScaledVector(q.v, dt);
          S.a.setXYZW(k, q.p.x, q.p.y, q.p.z, hot ? q.size : q.size * (1.9 - f * 1.3)); hot ? S.b.setXYZW(k, f, q.v.x, q.v.y, q.v.z) : S.b.setXYZW(k, Math.min(1, (1 - f) * 7) * f, q.a + (1 - f) * .6, 0, 0); k++;
        }
        S.g.instanceCount = k; S.m.visible = k > 0; if (k) S.a.needsUpdate = S.b.needsUpdate = true;
      }
    },
  };
}

// Sand running over the dunes in the wind. `height(x, z)` is the ground.
export function makeSandWind(count) {
  const g = new THREE.InstancedBufferGeometry(), q = new THREE.PlaneGeometry(1, 1), a = new Float32Array(count * 4); g.index = q.index; g.setAttribute('position', q.attributes.position); g.setAttribute('uv', q.attributes.uv); for (let i = 0; i < a.length; i++) a[i] = Math.random();
  g.setAttribute('sd', new THREE.InstancedBufferAttribute(a, 4)); g.instanceCount = count;
  const m = new THREE.Mesh(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { t: { value: 0 }, eye: { value: V(0, 0, 0) }, base: { value: 0 } },
    vertexShader: `attribute vec4 sd;uniform float t,base;uniform vec3 eye;varying vec2 u;varying float k,s;void main(){u=uv;s=sd.w;float big=step(.86,sd.w);vec3 p=vec3(sd.x*70.+t*(5.+sd.z*5.),base+.05+sd.z*sd.z*mix(.7,.4,big),sd.y*70.);p.xz=mod(p.xz-eye.xz+35.,70.)+eye.xz-35.;p.y+=sin(p.x*.4+sd.y*20.)*.1;
      float gust=smoothstep(.35,.8,sin(t*.35+p.x*.04+p.z*.03)*.5+.5);vec4 c=viewMatrix*vec4(p,1.);vec3 d=(viewMatrix*vec4(1.,0.,.12,0.)).xyz;vec2 e=normalize(d.xy+1e-4);c.xy+=e*position.x*mix(.5,7.,big)+vec2(-e.y,e.x)*position.y*mix(.016,.9,big);
      k=(big>.5?.07:.4)*gust*smoothstep(35.,22.,length(p.xz-eye.xz))*smoothstep(1.5,5.,-c.z);gl_Position=projectionMatrix*c;}`,
    fragmentShader: `uniform float t;varying vec2 u;varying float k,s;${HASH}void main(){float a=smoothstep(0.,.4,u.x)*smoothstep(1.,.6,u.x)*smoothstep(.5,.0,abs(u.y-.5));a*=s>.86?.4+n1(vec2(u.x*7.-t,u.y*4.+s*50.)):1.;gl_FragColor=vec4(vec3(1.15,.66,.34),a*k);${OUT}}` }));
  m.frustumCulled = false; return m;
}

// ---------- Water ----------
// Ripples, a view-dependent shine and a reflection. The best tier gets a true mirror image; the others get a
// reflection painted from the room's own colours.
const WATER = `uniform float t,heat,mirror,size;uniform sampler2D seen;uniform vec3 deep,shallow,roof,flame;varying vec3 w;varying vec4 m;varying vec2 l;${HASH}
  float hgt(vec2 p){return n1(p*1.7+vec2(t*.22,-t*.17))*.6+n1(p*3.9-vec2(t*.31,t*.2))*.3+n1(p*8.5+vec2(-t*.5,t*.4))*.1;}`;
export function waterMaterial(o, extra, body) {
  return new THREE.ShaderMaterial({ transparent: true, uniforms: { t: { value: 0 }, heat: { value: 0 }, mirror: { value: 0 }, size: { value: 1 }, seen: { value: null }, view: { value: new THREE.Matrix4() }, deep: { value: new THREE.Color(o.deep) }, shallow: { value: new THREE.Color(o.shallow) }, roof: { value: new THREE.Color(o.roof) }, flame: { value: new THREE.Color(o.flame) } },
    vertexShader: 'uniform mat4 view;varying vec3 w;varying vec4 m;varying vec2 l;void main(){l=position.xy;vec4 a=modelMatrix*vec4(position,1.);w=a.xyz;m=view*a;gl_Position=projectionMatrix*viewMatrix*a;}',
    fragmentShader: `${WATER}${extra || ''}
      void main(){float e=.05,a=hgt(w.xz);vec3 n=normalize(vec3((a-hgt(w.xz+vec2(e,0.)))*WAVE,e*4.,(a-hgt(w.xz+vec2(0.,e)))*WAVE));vec3 v=normalize(cameraPosition-w);
        ${body}
        float f=.03+.97*pow(1.-max(dot(n,v),0.),5.);vec3 R=reflect(-v,n);vec3 sky=roof*(.4+.6*R.y)+flame*(pow(max(0.,1.-abs(R.y-.32)*2.4),6.)*smoothstep(.55,.95,n1(vec2(atan(R.z,R.x)*5.,2.)))*1.6);
        if(mirror>.5){vec2 q=m.xy/m.w+n.xz*.09;sky=texture2D(seen,q).rgb;}
        c=mix(c,sky,clamp(f*1.25+.05,0.,1.));gl_FragColor=vec4(c,edge);${OUT}}`.replace(/WAVE/g, (o.wave || 1).toFixed(2)) });
}
// Draws the room upside down for one surface at a time
export function makeMirror(renderer) {
  const lens = new THREE.PerspectiveCamera(), rt = new THREE.WebGLRenderTarget(512, 512, { type: THREE.HalfFloatType, samples: 0 }), bias = new THREE.Matrix4().set(.5, 0, 0, .5, 0, .5, 0, .5, 0, 0, .5, .5, 0, 0, 0, 1), up = V(0, 0, 0), aim = V(0, 0, 0), plane = new THREE.Plane(), clip = new THREE.Vector4(), q = new THREE.Vector4();
  return { rt, draw(scene, camera, water) {
    const y = water.getWorldPosition(aim).y; camera.getWorldDirection(aim); lens.position.set(camera.position.x, 2 * y - camera.position.y, camera.position.z); up.set(0, 1, 0).applyQuaternion(camera.quaternion); lens.up.set(up.x, -up.y, up.z); aim.y *= -1; lens.lookAt(aim.add(lens.position)); lens.updateMatrixWorld(); lens.projectionMatrix.copy(camera.projectionMatrix); // looking up from as far under the water as the eye is above it
    // Skew the near plane onto the water so nothing below it is drawn
    plane.set(up.set(0, 1, 0), -y + .02).applyMatrix4(lens.matrixWorldInverse); clip.set(plane.normal.x, plane.normal.y, plane.normal.z, plane.constant); const P = lens.projectionMatrix.elements; q.set((Math.sign(clip.x) + P[8]) / P[0], (Math.sign(clip.y) + P[9]) / P[5], -1, (1 + P[10]) / P[14]); clip.multiplyScalar(2 / clip.dot(q)); P[2] = clip.x; P[6] = clip.y; P[10] = clip.z + 1; P[14] = clip.w; lens.projectionMatrixInverse.copy(lens.projectionMatrix).invert();
    water.visible = false; const s = renderer.shadowMap.autoUpdate; renderer.shadowMap.autoUpdate = false; renderer.setRenderTarget(rt); renderer.render(scene, lens); renderer.setRenderTarget(null); renderer.shadowMap.autoUpdate = s; water.visible = true;
    const u = water.material.uniforms; u.view.value.multiplyMatrices(bias, lens.projectionMatrix).multiply(lens.matrixWorldInverse); u.seen.value = rt.texture; u.mirror.value = 1;
  } };
}
