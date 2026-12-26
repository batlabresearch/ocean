// 낚싯줄 끝의 물방울. 줄은 수면에서 내려오고, 바늘은 없다.
import * as THREE from 'three';
import { clock, TOP } from './water.js';
const BALL = new THREE.SphereGeometry(1, 56, 40);
/** 물방울 하나: r 크기, wob 출렁임, milk 뿌연 정도(그림자 맞히기), glow 테두리 빛(당길 때) */
export function makeBubble(scene) {
  const u = { uT: clock, wob: { value: 0 }, milk: { value: 0 }, glow: { value: 0 }, sq: { value: 0 }, a: { value: 1 } };
  const m = new THREE.Mesh(BALL, new THREE.ShaderMaterial({ uniforms: u, transparent: true, depthWrite: false, depthTest: false,
    vertexShader: `uniform float uT,wob,sq;varying vec3 n,v,o;void main(){vec3 p=position;float w=.012+wob*.09;p*=1.+w*(sin(p.y*4.+uT*7.)+.8*sin(p.x*5.-uT*8.6)+.6*sin(p.z*6.+uT*6.1));p.y*=1.+sq;p.xz*=1.-sq*.45;n=normalize(normalMatrix*normal);o=normal;vec4 q=modelViewMatrix*vec4(p,1.);v=-normalize(q.xyz);gl_Position=projectionMatrix*q;}`,
    fragmentShader: `uniform float uT,milk,glow,a;varying vec3 n,v,o;void main(){vec3 N=normalize(n);float c=max(dot(N,v),0.),f=pow(1.-c,1.7);vec3 ir=.5+.5*cos(6.283*(c*1.5+.12*sin(o.y*5.+uT*.7)+vec3(0.,.33,.67)));
      vec2 q=N.xy;float ra=length(q),an=atan(q.y,q.x);float h=smoothstep(.05,.02,abs(ra-.78))*smoothstep(.42,.2,abs(an-2.25))+.8*smoothstep(.06,.035,length(q-vec2(-.2,.74)))+.45*smoothstep(.04,.015,abs(ra-.82))*smoothstep(.3,.1,abs(an+.85));vec3 col=mix(vec3(.62,.93,1.),ir,.35)*(f*1.05+.22)+vec3(1.)*h+vec3(1.,.82,.25)*glow*(f*1.5+.1);
      col=mix(col,vec3(.55,.83,.9)+f*.3+h,milk);gl_FragColor=vec4(col,clamp(.13+f*1.05+h+glow*f*.6+milk*.12,0.,1.)*a);}` }));
  m.renderOrder = 9; m.frustumCulled = false; scene.add(m);
  // 그림자 맞히기: 방울 안쪽 뒷면을 밝게 채워 친구의 윤곽이 또렷하게 보이게 함
  const back = new THREE.Mesh(BALL, new THREE.ShaderMaterial({ uniforms: u, transparent: true, depthWrite: false, side: THREE.BackSide, vertexShader: 'varying vec3 n,v;void main(){vec4 q=modelViewMatrix*vec4(position*.985,1.);n=normalize(normalMatrix*normal);v=normalize(q.xyz);gl_Position=projectionMatrix*q;}', fragmentShader: 'uniform float milk;varying vec3 n,v;void main(){float c=max(dot(normalize(n),v),0.);gl_FragColor=vec4(mix(vec3(.5,.86,.95),vec3(.93,1.,.98),c*c),milk*smoothstep(0.,.25,c));}' }));
  back.renderOrder = 8; back.visible = false; m.add(back);
  // 줄: 원통 하나를 셰이더에서 휘게 함. 물살에 살짝 흔들리고, 당기면 팽팽해진다
  const lu = { uT: clock, A: { value: new THREE.Vector3() }, B: { value: new THREE.Vector3() }, slack: { value: 1 }, a: { value: 1 } };
  const line = new THREE.Mesh(new THREE.CylinderGeometry(1, 1, 1, 6, 40, true).translate(0, 0.5, 0), new THREE.ShaderMaterial({ uniforms: lu, transparent: true,
    vertexShader: `uniform float uT,slack;uniform vec3 A,B;varying float k;varying float s;void main(){k=position.y;vec3 p=mix(B,A,k);float w=sin(k*3.1416)*slack;p.x+=w*(.35*sin(uT*.8+k*4.)+.1*sin(uT*2.1+k*9.));p.z+=w*.18*sin(uT*.6+k*3.);p.xz+=position.xz*.034;s=normal.x*.5+.5;gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);}`,
    fragmentShader: 'uniform float a;varying float k,s;void main(){gl_FragColor=vec4(mix(vec3(1.,.97,.86),vec3(.75,.85,.85),s*.5)*1.05,a*(1.-.55*k));}' }));
  line.frustumCulled = false; line.renderOrder = 5; scene.add(line);
  const knot = new THREE.Mesh(new THREE.TorusGeometry(0.2, 0.065, 12, 32), new THREE.MeshStandardMaterial({ color: '#ffc62e', roughness: 0.35, emissive: '#a35a00', emissiveIntensity: 0.35 })); scene.add(knot);
  const B = { p: new THREE.Vector3(0, 6, 2.5), r: 0.95, u, slack: 1, line: true, mesh: m, top: new THREE.Vector3(),
    update(dt) { m.position.copy(B.p); m.scale.setScalar(B.r); m.visible = B.r > 0.02; back.visible = u.milk.value > 0.01; const h = B.r * (1 + u.sq.value); knot.visible = line.visible = B.line && m.visible; knot.position.set(B.p.x, B.p.y + h + 0.17, B.p.z); lu.B.value.set(B.p.x, B.p.y + h + 0.37, B.p.z); B.top.set(B.p.x * 0.92, TOP, B.p.z - 0.4); lu.A.value.copy(B.top); lu.slack.value += (B.slack - lu.slack.value) * Math.min(1, 9 * dt); u.wob.value *= Math.exp(-2.2 * dt); } };
  return B;
}
