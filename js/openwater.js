// 숨 쉬기 놀이의 넓은 바다: 물 위 하늘까지 보이는 옆모습. 수조 대신 이 배경을 세운다.
import * as THREE from 'three';
import { TOP, clock } from './water.js';
import { dress } from './geom.js';
import { makeThing } from './things.js';
const { sin, max } = Math;
export const LINE = TOP - 0.45, BACK = -9;
export function makeOpen(root, box, sand) {
  const g = new THREE.Group(), U = { uT: clock, top: { value: LINE }, low: { value: 7 } }; g.visible = false; root.add(g);
  const NOISE = 'float h1(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}float n2(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h1(i),h1(i+vec2(1,0)),f.x),mix(h1(i+vec2(0,1)),h1(i+vec2(1,1)),f.x),f.y);}';
  const far = new THREE.Mesh(new THREE.PlaneGeometry(90, 50), new THREE.ShaderMaterial({ uniforms: U, vertexShader: 'varying vec3 w;void main(){w=(modelMatrix*vec4(position,1.)).xyz;gl_Position=projectionMatrix*viewMatrix*vec4(w,1.);}', fragmentShader: `uniform float uT,top,low;varying vec3 w;${NOISE}void main(){float y=w.y-top;vec3 c;
    if(y>0.){float k=clamp(y/5.,0.,1.);c=mix(vec3(.55,1.15,1.7),vec3(.02,.42,1.7),k);vec2 q=vec2(w.x*.16+uT*.012,y*.5);float f=n2(q*2.)*.6+n2(q*5.)*.28+n2(q*11.)*.12;c=mix(c,vec3(2.5,2.8,3.2),smoothstep(.52,.74,f)*smoothstep(.1,.8,y)*.95);}
    else{float d=clamp(-y/(top-low),0.,1.2);c=mix(vec3(.1,.66,.8),vec3(.015,.2,.42),smoothstep(0.,1.1,d));float s=0.;for(int i=0;i<6;i++){float f=float(i),x=w.x-y*.42-(f-2.5)*7.+.8*sin(uT*.19+f*2.);s+=smoothstep(1.5+.35*f,0.,abs(x))*(.55+.45*sin(uT*.45+f*1.9));}c+=vec3(.3,.52,.46)*s*pow(max(0.,1.-d),1.6)*.42;
      float hy=1.-d;for(int i=0;i<2;i++){float f=float(1-i),h=.24+.1*f+.17*n2(vec2(w.x*.15+f*31.,f))+.04*n2(vec2(w.x*.8+f*9.,3.));c=mix(c,mix(vec3(.015,.24,.44),vec3(.04,.4,.6),f),smoothstep(.012,-.012,hy-h)*.7);}}
    gl_FragColor=vec4(c,1.);}` })); far.position.set(0, TOP - 6, BACK); g.add(far);
  // 물 위 면: 거의 옆에서 보이므로 앞 가장자리에 하얀 물결을 그린다
  const face = new THREE.Mesh(new THREE.PlaneGeometry(70, 12, 260, 14).rotateX(-Math.PI / 2), new THREE.ShaderMaterial({ uniforms: U, side: THREE.DoubleSide, transparent: true, depthWrite: false, vertexShader: 'uniform float uT;varying float h;varying vec3 w;void main(){w=(modelMatrix*vec4(position,1.)).xyz;h=sin(w.x*1.3+uT*1.6)*.5+sin(w.x*2.3-uT*1.2+w.z*1.8)*.3+sin(w.z*2.6+uT*1.9)*.2;w.y+=h*.09;gl_Position=projectionMatrix*viewMatrix*vec4(w,1.);}', fragmentShader: 'varying float h;varying vec3 w;void main(){gl_FragColor=vec4(mix(vec3(.3,.82,.93),vec3(1.1,1.35,1.5),smoothstep(-.3,.9,h)),.6);}' })); face.position.set(0, LINE, -3); g.add(face);
  const rim = new THREE.Mesh(new THREE.PlaneGeometry(70, 1, 320, 1), new THREE.ShaderMaterial({ uniforms: U, transparent: true, depthWrite: false, vertexShader: 'uniform float uT;varying vec2 u;varying float h;void main(){u=uv;vec3 w=(modelMatrix*vec4(position,1.)).xyz;h=sin(w.x*1.3+uT*1.6)*.5+sin(w.x*2.3-uT*1.2+w.z*1.8)*.3+sin(w.z*2.6+uT*1.9)*.2;w.y=(uv.y>.5?0.:-1.5)+modelMatrix[3].y+h*.09;gl_Position=projectionMatrix*viewMatrix*vec4(w,1.);}', fragmentShader: 'varying vec2 u;varying float h;void main(){float d=(1.-u.y)*1.5;float a=smoothstep(.12,.05,d)*.95+.34*exp(-d*3.2);gl_FragColor=vec4(mix(vec3(.4,.95,1.1),vec3(2.2,2.5,2.8),smoothstep(.13,.03,d)),a);}' })); rim.position.set(0, LINE, 3); rim.renderOrder = 9; g.add(rim);
  const ground = new THREE.Mesh(new THREE.BufferGeometry(), sand); ground.receiveShadow = true; g.add(ground);
  // 바위와 산호, 해초: 놀이를 가리지 않게 뒤쪽과 가장자리에만
  const SPOT = [['rock', -0.46, -4.6, 1.5], ['coral', -0.37, -3.6, 1.2], ['weed', -0.52, -4.2, 1.5], ['fan', -0.28, -4.8, 1.2], ['tube', -0.2, -4.2, 1], ['tube', -0.12, -5.4, 0.8], ['brain', -0.04, -4.2, 1.1], ['plate', 0.08, -4.8, 1.2], ['lettuce', 0.15, -4.6, 1.1], ['coral', 0.27, -4.1, 1.25], ['fan', 0.36, -5, 1.2], ['rock', 0.45, -4.4, 1.6], ['wakame', 0.53, -3.9, 1.4], ['lettuce', 0.21, -3.4, 1], ['lettuce', -0.43, -3, 1], ['tube', 0.4, -3.4, 1.1]]; let plants = null;
  const bed = (x, z) => box.bed(x, max(z, -0.6)) - 0.25 + max(0, -z - 0.6) * 0.09;
  return { g, far, fit() { U.low.value = box.floor; const p = new THREE.PlaneGeometry(46, 19, 116, 44).rotateX(-Math.PI / 2).translate(0, 0, 0.5), a = p.attributes.position; for (let i = 0; i < a.count; i++) a.setY(i, bed(a.getX(i), a.getZ(i))); p.computeVertexNormals(); ground.geometry.dispose(); ground.geometry = dress(p, '#ffffff'); for (const q of plants ?? []) q.position.set(q.userData.x * (box.w + 5), bed(q.userData.x * (box.w + 5), q.position.z) - 0.08, q.position.z); },
    show(on) { g.visible = on; if (on && !plants) { plants = SPOT.map(([k, x, z, s], i) => { const q = makeThing(k, i); q.userData.x = x; q.position.z = z; q.scale.setScalar(s * 0.9); g.add(q); return q; }); this.fit(); } },
    lean(t) { plants?.forEach((q, i) => { if (['weed', 'wakame', 'lettuce'].includes(q.userData.kind)) q.rotation.z = 0.05 * sin(t * 0.8 + i * 2); }); } };
}
