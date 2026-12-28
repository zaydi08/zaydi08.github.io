// The last step before the screen: glow around anything brighter than white, soft shade in the corners of
// things (best computers only), a gentle grade and a vignette. The picture stays in linear light until the
// very end, where three.js applies the same film curve it uses when drawing straight to the screen.
import * as THREE from '../lib/three.module.min.js';

const VERT = 'varying vec2 u;void main(){u=uv;gl_Position=vec4(position.xy,0.,1.);}', LEVELS = 5;
const pass = (uniforms, fragmentShader, ex) => new THREE.ShaderMaterial({ uniforms: Object.fromEntries(Object.entries(uniforms).map(([k, value]) => [k, { value }])), vertexShader: VERT, fragmentShader: 'varying vec2 u;\n' + fragmentShader, depthTest: false, depthWrite: false, toneMapped: false, ...ex });

export function makePost(renderer) {
  renderer.toneMapping = THREE.AgXToneMapping; // rolls bright flames off to white the way film does, instead of to flat orange
  const V2 = () => new THREE.Vector2(), quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2)), lens = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1), stage = new THREE.Scene(); quad.frustumCulled = false; stage.add(quad);
  const half = (w, h) => new THREE.WebGLRenderTarget(Math.max(1, w), Math.max(1, h), { type: THREE.HalfFloatType, depthBuffer: false });
  // On a small screen the glow starts from a quarter of the size, which saves two passes nobody would miss
  let main = null, chain = [], shade = null, from = 1, opts = { samples: 4, ao: false }, W = 1, H = 1;

  // Keeps what is brighter than the paint could be. The weights stop single hot pixels from flickering.
  const pick = pass({ map: null, px: V2() }, `uniform sampler2D map;uniform vec2 px;
    vec4 one(vec2 o){vec3 c=min(texture2D(map,u+o*px).rgb,vec3(24.));float l=max(c.r,max(c.g,c.b)),k=max(0.,l-1.5);k=k*k/(k+1.2);return vec4(c*k/max(l,1e-3),1.)/(1.+l);}
    void main(){vec4 s=one(vec2(-1.,-1.))+one(vec2(1.,-1.))+one(vec2(-1.,1.))+one(vec2(1.,1.));gl_FragColor=vec4(s.rgb/s.a,1.);}`);
  const down = pass({ map: null, px: V2() }, `uniform sampler2D map;uniform vec2 px;void main(){vec3 c=texture2D(map,u).rgb*4.;for(int i=0;i<4;i++){vec2 o=vec2(i<2?-1.:1.,(i==0||i==2)?-1.:1.);c+=texture2D(map,u+o*px).rgb;}gl_FragColor=vec4(c/8.,1.);}`);
  const rise = pass({ map: null, px: V2(), k: 1 }, `uniform sampler2D map;uniform vec2 px;uniform float k;void main(){vec3 c=vec3(0.);for(int x=-1;x<2;x++)for(int y=-1;y<2;y++){float w=(x==0?2.:1.)*(y==0?2.:1.);c+=texture2D(map,u+vec2(x,y)*px).rgb*w;}gl_FragColor=vec4(c/16.*k,1.);}`, { blending: THREE.AdditiveBlending, transparent: true });
  // Shade where surfaces meet, worked out from depth alone
  const corners = pass({ depth: null, px: V2(), near: .08, far: 900, tanX: 1, tanY: 1 }, `uniform sampler2D depth;uniform vec2 px;uniform float near,far,tanX,tanY;
    float z(vec2 q){float d=texture2D(depth,q).x;return near*far/(far-d*(far-near));}
    vec3 at(vec2 q){float d=z(q);return vec3((q*2.-1.)*vec2(tanX,tanY)*d,-d);}
    void main(){vec3 p=at(u);if(-p.z>60.){gl_FragColor=vec4(1.);return;}
      vec3 r=at(u+vec2(px.x,0.))-p,l=p-at(u-vec2(px.x,0.)),t=at(u+vec2(0.,px.y))-p,b=p-at(u-vec2(0.,px.y));
      vec3 n=normalize(cross(abs(r.z)<abs(l.z)?r:l,abs(t.z)<abs(b.z)?t:b));
      float a=fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))))*6.283,R=.55,sum=0.;
      for(int i=0;i<12;i++){float f=(float(i)+.5)/12.;float g=a+float(i)*2.3999;vec2 o=vec2(cos(g),sin(g))*sqrt(f)*R/-p.z/vec2(tanX,tanY)*.5;vec3 v=at(u+o)-p;float d=length(v);sum+=max(0.,dot(v,n)/max(d,1e-4)-.12)*smoothstep(R*1.6,R*.2,d);}
      gl_FragColor=vec4(vec3(clamp(1.-sum/12.*2.4,0.,1.)),1.);}`);
  const last = pass({ map: null, glow: null, shade: null, hasShade: 0, px: V2(), bloom: .1, tint: new THREE.Color(), light: new THREE.Color(), lift: .1, bright: 1, edge: .36, sat: 1.12, contrast: 1.12, time: 0 }, `uniform sampler2D map,glow,shade;uniform vec2 px;uniform vec3 tint,light;uniform float bloom,hasShade,lift,bright,edge,sat,contrast,time;
    void main(){vec3 c=texture2D(map,u).rgb;
      if(hasShade>.5){float s=0.;for(int x=0;x<4;x++)for(int y=0;y<4;y++)s+=texture2D(shade,u+(vec2(x,y)-1.5)*px).r;s/=16.;float l=dot(c,vec3(.3,.6,.1));c*=mix(s,1.,smoothstep(.5,2.2,l));}
      c+=texture2D(glow,u).rgb*bloom;
      float l=dot(c,vec3(.2126,.7152,.0722));c+=tint*lift*exp(-l*7.);c*=mix(vec3(1.),light,smoothstep(.05,.9,l))*bright;c=mix(vec3(l),c,sat);c=max(c,0.);c=.18*pow(c/.18,vec3(contrast));
      vec2 q=(u-vec2(.5,.52))*vec2(1.,.92);c*=1.-edge*smoothstep(.12,.62,dot(q,q)*1.35);
      gl_FragColor=vec4(max(c,0.),1.);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
      gl_FragColor.rgb+=(fract(52.9829189*fract(dot(gl_FragCoord.xy+fract(time)*61.,vec2(.06711056,.00583715))))-.5)*.016;}`, { toneMapped: true });

  const draw = (m, to, keep) => { quad.material = m; renderer.setRenderTarget(to); renderer.autoClear = !keep; renderer.render(stage, lens); renderer.autoClear = true; };
  function free() { main?.depthTexture?.dispose(); main?.dispose(); shade?.dispose(); chain.forEach(t => t.dispose()); main = shade = null; chain = []; }
  function build() {
    free(); main = new THREE.WebGLRenderTarget(W, H, { type: THREE.HalfFloatType, samples: opts.samples }); if (opts.ao) { main.depthTexture = new THREE.DepthTexture(W, H); shade = new THREE.WebGLRenderTarget(W >> 1, H >> 1, { depthBuffer: false }); }
    from = Math.min(W, H) < 800 ? 2 : 1; for (let i = from; i <= LEVELS; i++) chain.push(half(W >> i, H >> i));
  }
  return {
    free, get target() { return main; },
    setup(o) { opts = o; if (main) build(); },
    size(w, h) { if (w === W && h === H && main) return; W = w; H = h; build(); },
    render(scene, camera, mood, time) {
      if (!main) build(); renderer.setRenderTarget(main); renderer.render(scene, camera); const calls = { ...renderer.info.render };
      pick.uniforms.map.value = main.texture; pick.uniforms.px.value.set(1 / W, 1 / H); draw(pick, chain[0]);
      for (let i = 1; i < chain.length; i++) { down.uniforms.map.value = chain[i - 1].texture; down.uniforms.px.value.set(1 / chain[i - 1].width, 1 / chain[i - 1].height); draw(down, chain[i]); }
      for (let i = chain.length - 1; i > 0; i--) { rise.uniforms.map.value = chain[i].texture; rise.uniforms.px.value.set(1 / chain[i].width, 1 / chain[i].height); draw(rise, chain[i - 1], true); }
      if (shade) { const q = corners.uniforms, t = Math.tan(camera.fov * Math.PI / 360); q.depth.value = main.depthTexture; q.px.value.set(1 / W, 1 / H); q.near.value = camera.near; q.far.value = camera.far; q.tanY.value = t; q.tanX.value = t * camera.aspect; draw(corners, shade); }
      const q = last.uniforms; q.map.value = main.texture; q.glow.value = chain[0].texture; q.hasShade.value = shade ? 1 : 0; q.shade.value = shade?.texture || null; if (shade) q.px.value.set(1 / shade.width, 1 / shade.height);
      q.bloom.value = (from > 1 ? .1 : .085) * mood.bloom; q.tint.value.copy(mood.shade); q.light.value.copy(mood.light); q.lift.value = mood.lift; q.bright.value = mood.bright; q.time.value = time % 7; draw(last, null); return calls;
    },
  };
}
