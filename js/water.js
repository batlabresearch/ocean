// 바닷물: 하나의 파도 식으로 수면·물그늘(커스틱)·빛줄기를 모두 만든다. 그래서 수면이 일렁이면 바닥의 빛 그물과 빛기둥이 함께 움직인다.
import * as THREE from 'three';
export const clock = { value: 0 }, near = { value: 18 }, caus = { value: null };
/** 카메라가 따라가는 동물 (xyz 자리, w 0이면 끔). 그 앞을 가리는 해초·산호·다른 동물은 비쳐 보이게 걷어 냄 */
export const focus = { value: new THREE.Vector4(0, 0, 0, 0) };
/** 따라가는 동물의 몸길이 절반. 이보다 가까운 것은 걷어 내지 않으므로 자기 몸은 비치지 않음 */
export const focusLen = { value: 1 };
export const SUN = new THREE.Vector3(-0.4, 1, 0.46).normalize(), TOP = 15.5, TILE = 12;
const k0 = (2 * Math.PI) / TILE, f = (x) => { const s = x.toFixed(5); return x < 0 ? `(${s})` : s; };
// [x 방향 물결 수, z 방향 물결 수, 높이]: 큰 너울부터 잔물결까지 열다섯 겹
const WAVES = [[1, 2, 0.06], [2, -1, 0.056], [-2, 2, 0.044], [3, 1, 0.034], [-1, 3, 0.033], [3, -3, 0.022], [4, 1, 0.02], [-4, 2, 0.018], [1, -5, 0.0145], [5, 3, 0.0115], [-5, -4, 0.0092], [6, -2, 0.0082], [2, 7, 0.0062], [-7, 3, 0.0056], [8, -4, 0.0036]]
  .map(([a, b, h], i) => ({ x: a * k0, z: b * k0, h, p: i * 2.399, w: Math.sqrt(Math.hypot(a, b) * k0 * 2.1) }));
const ph = (w) => `dot(p,vec2(${f(w.x)},${f(w.z)}))+${f(w.p)}-${f(w.w)}*uT`;
const GRAD = `vec2 waveG(vec2 p){vec2 s=vec2(0.);${WAVES.map((w) => `s+=cos(${ph(w)})*vec2(${f(w.x * w.h)},${f(w.z * w.h)});`).join('')}return s;}`;
const HESS = `vec3 waveJ(vec2 p){vec3 s=vec3(0.);${WAVES.map((w) => `s-=sin(${ph(w)})*vec3(${f(w.x * w.x * w.h)},${f(w.z * w.z * w.h)},${f(w.x * w.z * w.h)});`).join('')}return s;}`;
const HIGH = `float waveH(vec2 p){float s=0.;${WAVES.slice(0, 7).map((w) => `s+=${f(w.h)}*sin(${ph(w)});`).join('')}return s;}`;
const S2 = `vec2(${f(SUN.x / SUN.y)},${f(SUN.z / SUN.y)})`, SV = `vec3(${f(SUN.x)},${f(SUN.y)},${f(SUN.z)})`;

/** 물속에서 보이는 색: 위는 밝은 청록, 아래로 갈수록 짙은 파랑 */
export const WATER = `vec3 waterCol(vec3 d){float u=d.y;vec3 c=mix(vec3(.004,.07,.19),vec3(.01,.24,.44),smoothstep(-.3,.07,u));c=mix(c,vec3(.07,.54,.72),smoothstep(.03,.5,u));return c+vec3(.1,.24,.24)*pow(max(dot(d,normalize(vec3(-.35,.55,-.75))),0.),7.);}`;
const CAUS = `uniform sampler2D uCaus;vec3 causAt(vec3 p,float b){vec2 q=(p.xz+${S2}*(${f(TOP)}-p.y))/${f(TILE)};return texture2D(uCaus,q,b).rgb*.62+texture2D(uCaus,mat2(.8,.6,-.6,.8)*q*.57+.31,b).rgb*.42;}`;
/** 너울: 물살이 밀려왔다 돌아가는 흐름. 해초·동물·부유물이 모두 같은 식을 쓴다 (swell 은 JS 쪽) */
export const SWELL = `vec3 swell(vec3 p){float a=uT*.62+p.x*.16+p.z*.11,b=uT*1.07+p.x*.31-p.z*.23+1.7;return vec3(sin(a)+.45*sin(b),.22*cos(a*1.3+.6),.5*cos(a*.9+.5)+.25*sin(b*1.1));}`;
export function swell(p, out) { const t = clock.value, a = t * 0.62 + p.x * 0.16 + p.z * 0.11, b = t * 1.07 + p.x * 0.31 - p.z * 0.23 + 1.7; return out.set(Math.sin(a) + 0.45 * Math.sin(b), 0.22 * Math.cos(a * 1.3 + 0.6), 0.5 * Math.cos(a * 0.9 + 0.5) + 0.25 * Math.sin(b * 1.1)); }

// ── 모든 재질에 물을 입힘: 햇빛에는 물그늘을 곱하고, 멀어질수록 붉은빛부터 사라지며 물색에 잠김
const K = THREE.ShaderChunk;
K.fog_pars_vertex = '#define UW\nvarying vec3 vUW;\nuniform float uT;\n' + SWELL;
K.fog_vertex = '';
K.project_vertex = `vec4 uwP=vec4(transformed,1.);
#ifdef USE_INSTANCING
uwP=instanceMatrix*uwP;
#endif
uwP=modelMatrix*uwP;
/*SWAY*/
#ifdef UW
vUW=uwP.xyz;
#endif
vec4 mvPosition=viewMatrix*uwP;gl_Position=projectionMatrix*mvPosition;`;
K.fog_pars_fragment = 'varying vec3 vUW;uniform float uT,uNear;\n' + WATER + CAUS;
K.fog_fragment = `{vec3 q=vUW-cameraPosition;float d=length(q),e=max(0.,d-uNear);gl_FragColor.rgb*=exp(-e*vec3(.02,.003,.002));gl_FragColor.rgb=mix(gl_FragColor.rgb,waterCol(q/d),1.-exp(-pow(e*.03,1.55)));gl_FragColor.rgb=min(max(gl_FragColor.rgb,vec3(0.)),vec3(24.));}`;
K.lights_pars_begin = K.lights_pars_begin.replace('light.color = directionalLight.color;', 'light.color = directionalLight.color*(.34+.8*causAt(vUW,.0));');
export const NOISE = `float h31(vec3 p){p=fract(p*.1031);p+=dot(p,p.zyx+31.32);return fract((p.x+p.y)*p.z);}
uniform highp sampler3D uN;float vn(vec3 p){vec3 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return texture(uN,(i+f+.5)/32.).r;}
float vh(vec3 p){vec3 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(mix(h31(i),h31(i+vec3(1,0,0)),f.x),mix(h31(i+vec3(0,1,0)),h31(i+vec3(1,1,0)),f.x),f.y),mix(mix(h31(i+vec3(0,0,1)),h31(i+vec3(1,0,1)),f.x),mix(h31(i+vec3(0,1,1)),h31(i+vec3(1,1,1)),f.x),f.y),f.z);}`;
/** 미리 구워 둔 32칸 잡음: 무늬마다 여덟 번 하던 계산을 한 번의 읽기로 줄임 */
const noise3 = (() => { const n = 32, a = new Uint16Array(n * n * n); for (let i = 0; i < a.length; i++) a[i] = THREE.DataUtils.toHalfFloat(Math.random()); const t = new THREE.Data3DTexture(a, n, n, n); t.format = THREE.RedFormat; t.type = THREE.HalfFloatType; t.wrapS = t.wrapT = t.wrapR = THREE.RepeatWrapping; t.minFilter = t.magFilter = THREE.LinearFilter; t.unpackAlignment = 1; t.needsUpdate = true; return { value: t }; })();
let serial = 0;
/**
 * 물속 재질. m: three 재질
 *  paint  무늬 (GLSL: vec3 c 색, vec3 p 물체 좌표, vec3 F = aF)      bump/amount 요철
 *  bend   물체 좌표에서의 흔들림 (GLSL: vec3 transformed, aF)         sway 세계 좌표에서의 흔들림 (GLSL: vec4 uwP, aF)
 *  rim    가장자리 빛      glow 빛 투과    uni 추가 유니폼     head 추가 함수
 */
export function wet(m, { paint = '', bump = '', amount = 0.05, bend = '', sway = '', rim = 0.35, rimColor = '#bff4ff', glow = 0, uni = {}, head = '', vhead = '', last = '', solid = false } = {}) {
  const id = paint + bump + bend + sway + head + vhead + last + glow, rc = new THREE.Color(rimColor).multiplyScalar(rim), decl = Object.entries(uni).map(([k, u]) => `uniform ${u.value?.isColor || u.value?.isVector3 ? 'vec3' : u.value?.isTexture ? 'sampler2D' : 'float'} ${k};`).join('');
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, { uT: clock, uNear: near, uCaus: caus, uN: noise3, uFoc: focus, uFocL: focusLen, uRim: { value: rc }, uAmt: { value: amount } }, uni);
    s.vertexShader = s.vertexShader.replace('#include <common>', `#include <common>\nattribute vec3 aF;varying vec3 vO,vF;varying mat3 vNM;${decl}`).replace('#include <fog_pars_vertex>', '#include <fog_pars_vertex>\n' + vhead)
      .replace('#include <begin_vertex>', `#include <begin_vertex>\nvO=position;vF=aF;vNM=normalMatrix;\n${bend}`).replace('#include <project_vertex>', K.project_vertex.replace('/*SWAY*/', sway));
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\nvarying vec3 vO,vF;varying mat3 vNM;uniform vec3 uRim;uniform float uAmt;uniform vec4 uFoc;uniform float uFocL;${decl}${NOISE}`).replace('#include <fog_pars_fragment>', `#include <fog_pars_fragment>\n${head}${bump ? `float bumpH(vec3 p){return ${bump};}` : ''}`)
      .replace('#include <color_fragment>', `#include <color_fragment>\n${solid ? '' : 'if(uFoc.w>0.){vec3 a=uFoc.xyz-cameraPosition,q=vUW-cameraPosition;float L=length(a),s=dot(q,a/L),r=length(q-a/L*s);float k=(1.-smoothstep(uFoc.w*.92,uFoc.w*1.12,r*L/max(s,1.)*.8))*smoothstep(L-uFocL,L-uFocL-.45,s);if(k>fract(52.9829*fract(dot(gl_FragCoord.xy,vec2(.06711,.00584)))))discard;}'}\n${paint ? `{vec3 c=diffuseColor.rgb,p=vO,F=vF;${paint}diffuseColor.rgb=c;}` : ''}`)
      .replace('#include <normal_fragment_maps>', '#include <normal_fragment_maps>\n' + (bump ? '{vec3 fw=fwidth(vO);float e=max(.004,max(fw.x,max(fw.y,fw.z))*.8);float H=bumpH(vO);vec3 gr=vec3(bumpH(vO+vec3(e,0,0))-H,bumpH(vO+vec3(0,e,0))-H,bumpH(vO+vec3(0,0,e))-H)/e*uAmt;vec3 gv=vNM*gr;gv/=max(1.,length(gv)/1.6);normal=normalize(normal-(gv-dot(gv,normal)*normal)*.8);diffuseColor.rgb*=.78+.44*clamp(H,0.,1.);}' : ''))
      .replace('#include <opaque_fragment>', `outgoingLight+=uRim*(diffuseColor.rgb+.06)*pow(1.-saturate(dot(normal,normalize(vViewPosition))),3.)*(.6+.4*normalize(vNM*vec3(0,1,0)+normal).y);${glow ? `outgoingLight+=diffuseColor.rgb*${f(glow)}*(.55+.45*causAt(vUW,1.));` : ''}${last}\n#include <opaque_fragment>`);
  };
  const key = 'w' + solid + id + Object.keys(uni).join(); m.customProgramCacheKey = () => key; m.userData.n = serial++; return m;
}
export const matte = (o = {}, x = {}) => wet(new THREE.MeshStandardMaterial({ roughness: 0.75, vertexColors: true, ...o }), x);

/** 물그늘: 촘촘한 그물이 파도에 꺾여 모이고 흩어지는 것을 실제로 그려, 빛이 모인 곳이 밝은 줄이 된다 */
export function makeCaustics(r) {
  const rt = new THREE.WebGLRenderTarget(512, 512, { type: THREE.HalfFloatType, wrapS: THREE.RepeatWrapping, wrapT: THREE.RepeatWrapping, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter, magFilter: THREE.LinearFilter, depthBuffer: false });
  rt.texture.anisotropy = 4; caus.value = rt.texture; const F = '2.7', s = new THREE.Scene(), c = new THREE.Camera();
  const q = new THREE.Mesh(new THREE.PlaneGeometry(1.36, 1.36, 190, 190), new THREE.ShaderMaterial({ uniforms: { uT: clock }, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor, depthTest: false, depthWrite: false, side: THREE.DoubleSide,
    vertexShader: `uniform float uT;varying vec2 vP;${GRAD}void main(){vec2 p=position.xy*${f(TILE)};vP=p;gl_Position=vec4((p+${F}*waveG(p))/${f(TILE)}*2.,0.,1.);}`,
    fragmentShader: `uniform float uT;varying vec2 vP;${HESS}void main(){vec3 h=waveJ(vP),F=${F}*vec3(.955,1.,1.045);vec3 j=abs((1.+F*h.x)*(1.+F*h.y)-F*F*h.z*h.z);gl_FragColor=vec4(1./max(j,vec3(.075)),1.);}` }));
  q.frustumCulled = false; s.add(q);
  return () => { const old = r.getRenderTarget(), ac = r.autoClear; r.autoClear = true; r.setRenderTarget(rt); r.setClearColor(0, 0); r.render(s, c); r.setRenderTarget(old); r.autoClear = ac; };
}

/** 물 밖에서 내려다보는 것이 아니라, 물속에서 올려다본 수면과 빛기둥·부유물 */
export function buildWater(scene) {
  const U = { uT: clock, uNear: near, uCaus: caus }, fogTail = 'vec3 q=vW-cameraPosition;float d=length(q),e=max(0.,d-uNear);';
  const dome = new THREE.Mesh(new THREE.SphereGeometry(150, 32, 20), new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, vertexShader: 'varying vec3 d;void main(){d=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: `varying vec3 d;${WATER}void main(){gl_FragColor=vec4(waterCol(normalize(d)),1.);}` })); dome.renderOrder = -5; dome.onBeforeRender = (r, s, c) => { dome.position.copy(c.position); dome.updateMatrixWorld(); }; dome.frustumCulled = false; scene.add(dome);
  // 수면: 꺾여 들어온 하늘빛과, 비스듬한 곳에서 거울처럼 비치는 바다색이 파도를 따라 갈라진다
  const top = new THREE.Mesh(new THREE.PlaneGeometry(190, 120, 150, 110).rotateX(Math.PI / 2), new THREE.ShaderMaterial({ uniforms: U, side: THREE.DoubleSide,
    vertexShader: `uniform float uT;varying vec3 vW;${HIGH}void main(){vec4 w=modelMatrix*vec4(position,1.);w.y+=waveH(w.xz*.5)*4.2+waveH(w.xz)*1.6;vW=w.xyz;gl_Position=projectionMatrix*viewMatrix*w;}`,
    fragmentShader: `uniform float uT,uNear;varying vec3 vW;${GRAD}${WATER}void main(){${fogTail}vec3 v=q/d;vec2 g=waveG(vW.xz)*.95+waveG(vW.zx*.37+5.)*1.5;vec3 n=normalize(vec3(g.x,-1.,g.y));vec3 r=refract(v,n,1.33);float o=step(.01,dot(r,r));
      vec3 m=reflect(v,n),deep=waterCol(normalize(vec3(m.x,m.y*.6+.1,m.z)))*.82+vec3(.0,.03,.05);float tilt=clamp(-dot(v,n)*2.1-.25,0.,1.);vec3 sky=mix(vec3(.12,.6,.8),vec3(.5,.92,1.),clamp(r.y*1.5,0.,1.));sky+=vec3(1.,.93,.75)*pow(max(dot(normalize(r+1e-4),normalize(vec3(-.45,.5,-.7))),0.),26.)*2.6;
      vec3 c=mix(deep,sky,max(o*.85,tilt*tilt*.8));c*=.72+.75*clamp(length(g)*1.3,0.,1.);c+=vec3(.5,.9,.9)*pow(clamp(length(g)*1.2,0.,1.),4.)*.6;gl_FragColor=vec4(mix(c,waterCol(v),1.-exp(-pow(e*.0135,1.8))),1.);}` }));
  top.position.set(0, TOP, -38); scene.add(top);
  // 빛기둥: 수면에서 빛이 모인 자리를 햇살 방향으로 따라 내려옴
  const shaft = new THREE.ShaderMaterial({ uniforms: U, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, vertexShader: 'varying vec3 vW;void main(){vec4 w=modelMatrix*vec4(position,1.);vW=w.xyz;gl_Position=projectionMatrix*viewMatrix*w;}',
    fragmentShader: `uniform float uT;uniform sampler2D uCaus;varying vec3 vW;void main(){float h=${f(TOP)}-vW.y;vec2 s=(vW.xz+${S2}*h)/${f(TILE)};float a=texture2D(uCaus,s*vec2(.34,.2),3.2).g,b=texture2D(uCaus,s*vec2(.85,.4)+.4,3.6).g;float k=smoothstep(.72,1.75,a)*.75+smoothstep(.8,1.6,b)*.35;k*=exp(-h*.105)*smoothstep(0.,2.2,h)*smoothstep(.0,3.,vW.y+1.);gl_FragColor=vec4(vec3(.4,.85,.85)*k*.2,1.);}` });
  for (const z of [-24, -15, -8.5, -3, 3.5]) { const m = new THREE.Mesh(new THREE.PlaneGeometry(90, TOP + 1), shaft); m.position.set(0, TOP / 2, z); m.renderOrder = 6; scene.add(m); }
  // 물에 떠다니는 부유물
  const N = 700, a = new Float32Array(N * 3), sd = new Float32Array(N); for (let i = 0; i < N; i++) { a.set([Math.random() * 40, Math.random() * 14, Math.random() * 26], i * 3); sd[i] = Math.random(); } const mg = new THREE.BufferGeometry(); mg.setAttribute('position', new THREE.BufferAttribute(a, 3)); mg.setAttribute('s', new THREE.BufferAttribute(sd, 1));
  const motes = new THREE.Points(mg, new THREE.ShaderMaterial({ uniforms: { ...U, px: { value: 700 } }, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, vertexShader: `uniform float uT,px;attribute float s;varying float a;${SWELL}void main(){vec3 p=position;p.x+=uT*(.07+.1*s);p.y-=uT*(.02+.05*s);p=mod(p,vec3(40.,14.,26.))+vec3(-20.,.2,-14.);p+=swell(p)*(.3+.3*s)+.12*vec3(sin(uT*.9+s*60.),cos(uT*.7+s*90.),sin(uT*.8+s*30.));vec4 m=viewMatrix*vec4(p,1.);a=(.25+.5*s)*smoothstep(1.,5.,-m.z);gl_PointSize=px*(.02+.035*s*s)/-m.z;gl_Position=projectionMatrix*m;}`, fragmentShader: 'varying float a;void main(){float d=length(gl_PointCoord-.5)*2.;gl_FragColor=vec4(vec3(.6,.95,.9)*a*pow(max(0.,1.-d),1.6),1.);}' })); motes.frustumCulled = false; motes.renderOrder = 7; scene.add(motes);
  return { motes };
}

// ── 물방울과 모래 먼지: 한 번 뿌리면 GPU 가 끝까지 움직임
const pools = {};
function pool(scene, n, vs, fs, opt) {
  const g = new THREE.BufferGeometry(), at = { position: new THREE.BufferAttribute(new Float32Array(n * 3), 3), vel: new THREE.BufferAttribute(new Float32Array(n * 3), 3), inf: new THREE.BufferAttribute(new Float32Array(n * 4).fill(-99), 4) }; for (const k in at) { at[k].setUsage(THREE.DynamicDrawUsage); g.setAttribute(k, at[k]); }
  const u = { uT: clock, px: { value: 700 }, uCaus: caus }, m = new THREE.Points(g, new THREE.ShaderMaterial({ uniforms: u, transparent: true, depthWrite: false, vertexShader: vs, fragmentShader: fs, ...opt })); m.frustumCulled = false; m.renderOrder = 8; scene.add(m); let i = 0, dirty = false;
  return { u, m, add(p, v, life, size, seed = Math.random()) { at.position.setXYZ(i, p.x, p.y, p.z); at.vel.setXYZ(i, v[0], v[1], v[2]); at.inf.setXYZW(i, clock.value, life, size, seed); i = (i + 1) % n; dirty = true; }, flush() { if (dirty) for (const k in at) at[k].needsUpdate = true; dirty = false; } };
}
export function buildParticles(scene) {
  const head = 'uniform float uT,px;attribute vec3 vel;attribute vec4 inf;varying float k,sd;';
  pools.air = pool(scene, 420, `${head}void main(){float a=uT-inf.x;sd=inf.w;k=a<0.||a>inf.y?0.:min(1.,a*6.)*min(1.,(inf.y-a)*4.);float rise=(.95+inf.z*3.)*(a-.35*(1.-exp(-a*3.)));vec3 p=position+vel*(1.-exp(-a*2.4))/2.4;p.y+=rise;float w=.05+.12*min(a,1.5);p.x+=sin(a*(5.+sd*3.)+sd*40.)*w*(.5+inf.z*2.);p.z+=cos(a*(4.4+sd*3.)+sd*70.)*w*.6;if(p.y>${f(TOP - 0.3)})k=0.;vec4 m=viewMatrix*vec4(p,1.);gl_PointSize=k>0.?px*inf.z*(1.+a*.05)/-m.z:0.;gl_Position=projectionMatrix*m;}`,
    'varying float k,sd;void main(){vec2 q=(gl_PointCoord-.5)*2.;q.x*=1.+.12*sin(sd*50.);float d=length(q);if(d>1.||k<=0.)discard;float rim=smoothstep(.55,.95,d)*smoothstep(1.,.93,d);float hi=smoothstep(.26,.05,length(q-vec2(-.36,-.42)))+.45*smoothstep(.16,.04,length(q-vec2(.36,.4)));gl_FragColor=vec4(mix(vec3(.45,.85,.95),vec3(1.),clamp(hi+rim*.4,0.,1.)),(.1+rim*.65+hi*.95)*k);}', {});
  pools.dust = pool(scene, 520, `${head}varying float ca;uniform sampler2D uCaus;void main(){float a=uT-inf.x;sd=inf.w;float l=clamp(a/inf.y,0.,1.);k=a<0.||a>inf.y?0.:min(1.,a*9.)*pow(1.-l,1.5);vec3 p=position+vel*(1.-exp(-a*2.2))/2.2;p.y-=a*a*.045;p.x+=sin(uT*.62+p.x*.16)*a*.12;ca=1.;vec4 m=viewMatrix*vec4(p,1.);gl_PointSize=k>0.?px*inf.z*(.5+1.7*sqrt(l))/-m.z:0.;gl_Position=projectionMatrix*m;}`,
    'varying float k,sd,ca;void main(){vec2 q=(gl_PointCoord-.5)*2.;float d=length(q);if(d>1.||k<=0.)discard;float n=.7+.3*sin(q.x*7.+sd*30.)*sin(q.y*6.+sd*50.);gl_FragColor=vec4(mix(vec3(.62,.55,.4),vec3(.95,.86,.64),sd),pow(1.-d,1.3)*.6*k*n);}', {});
  pools.ink = pool(scene, 120, `${head}void main(){float a=uT-inf.x;sd=inf.w;float l=clamp(a/inf.y,0.,1.);k=a<0.||a>inf.y?0.:min(1.,a*2.)*(1.-l);vec3 p=position+vel*(1.-exp(-a*1.2))+vec3(sin(a*1.3+sd*20.)*.15,a*.12,0.);vec4 m=viewMatrix*vec4(p,1.);gl_PointSize=k>0.?px*inf.z*(.6+l)/-m.z:0.;gl_Position=projectionMatrix*m;}`,
    'varying float k,sd;void main(){vec2 q=(gl_PointCoord-.5)*2.;float d=length(q);if(d>1.||k<=0.)discard;float n=.65+.35*sin(q.x*6.+sd*30.)*sin(q.y*5.+sd*50.);gl_FragColor=vec4(vec3(.012,.016,.05),pow(1.-d,1.1)*.75*k*n);}', {});
}
const rnd = (a, b) => a + Math.random() * (b - a);
/** 문제가 생긴 집 위로 피어오르는 먹물 */
export function ink(p, s = 1) { const a = Math.random() * 6.283; pools.ink.add({ x: p.x + Math.cos(a) * 0.5 * s, y: p.y + rnd(-0.2, 0.2), z: p.z + Math.sin(a) * 0.4 * s }, [Math.cos(a) * rnd(0.1, 0.5), rnd(0.05, 0.3), Math.sin(a) * rnd(0.1, 0.4)], rnd(2, 3.6), rnd(0.7, 1.3) * s); }
export const particles = { to(scene) { for (const k in pools) scene.add(pools[k].m); }, flush(px) { for (const k in pools) { pools[k].flush(); pools[k].u.px.value = px; } } };
/** 물방울 n 개 */
export function bubbles(p, n = 4, size = 0.09, spread = 0.12, v = [0, 0, 0]) { for (let i = 0; i < n; i++) pools.air.add({ x: p.x + rnd(-1, 1) * spread, y: p.y + rnd(-1, 1) * spread, z: p.z + rnd(-1, 1) * spread }, [v[0] + rnd(-0.3, 0.3), v[1] + rnd(-0.1, 0.4), v[2] + rnd(-0.3, 0.3)], rnd(3.5, 9), size * rnd(0.45, 1.3)); }
/** 모래 먼지 n 뭉치 */
export function sand(p, n = 5, size = 0.4, push = 0.6, v = [0, 0, 0]) { for (let i = 0; i < n; i++) { const a = Math.random() * 6.283; pools.dust.add({ x: p.x + Math.cos(a) * size * 0.3, y: p.y + 0.04, z: p.z + Math.sin(a) * size * 0.3 }, [v[0] + Math.cos(a) * push * rnd(0.3, 1), v[1] + rnd(0.15, 0.7) * push, v[2] + Math.sin(a) * push * rnd(0.3, 1)], rnd(0.9, 2.2), size * rnd(0.6, 1.3)); } }
