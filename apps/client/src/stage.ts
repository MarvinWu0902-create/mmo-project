import * as THREE from 'three';
import { setMood, setOutline } from './look.ts';

export interface Hour {
  name: string; key: string; power: number; dir: [number, number, number];
  sky: string; ground: string; fill: number; top: string; low: string; rim: string; glow: number; lamp: number;
}

export const hours: Hour[] = [
  { name: '初流', key: '#ffd2a8', power: 2.5, dir: [-7, 4.2, 6], sky: '#c9e0d8', ground: '#8f7a78', fill: 1.5, top: '#9ec3bd', low: '#f6d3ae', rim: '#ffe2bd', glow: 1.05, lamp: 3 },
  { name: '滿流', key: '#fff0d0', power: 3.0, dir: [5, 9, 6.5], sky: '#dcebe2', ground: '#a58d6c', fill: 1.6, top: '#8cc0bb', low: '#f7e6bd', rim: '#fff3d6', glow: 1.0, lamp: 0 },
  { name: '緩流', key: '#ffb47a', power: 2.7, dir: [8, 3.4, 5], sky: '#c3b0d0', ground: '#8a6068', fill: 1.5, top: '#6f6390', low: '#f3bd92', rim: '#ffc07a', glow: 1.25, lamp: 6 },
  { name: '凝', key: '#7fb0c4', power: 1.5, dir: [-5, 8, 4], sky: '#6a97ad', ground: '#4a3f5c', fill: 1.7, top: '#121f33', low: '#2f4f5c', rim: '#9fd6d8', glow: 1.55, lamp: 13 },
];

/** 場景、光線與天空。各展示頁與後續測試場共用。 */
export class Stage {
  readonly scene = new THREE.Scene();
  readonly camera = new THREE.PerspectiveCamera(32, 1, 0.01, 200);
  readonly renderer: THREE.WebGLRenderer;
  readonly lamps = new THREE.Group();
  private readonly sun = new THREE.DirectionalLight();
  private readonly hemi = new THREE.HemisphereLight();
  private readonly dome: THREE.Mesh<THREE.SphereGeometry, THREE.ShaderMaterial>;
  hour = hours[1]!;

  constructor(canvas: HTMLCanvasElement) {
    this.renderer = new THREE.WebGLRenderer({ canvas, antialias: true });
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFShadowMap;
    this.sun.castShadow = true;
    this.sun.shadow.mapSize.set(2048, 2048);
    this.dome = new THREE.Mesh(new THREE.SphereGeometry(90, 32, 20), new THREE.ShaderMaterial({
      side: THREE.BackSide, depthWrite: false, depthTest: false, fog: false,
      uniforms: { top: { value: new THREE.Color() }, low: { value: new THREE.Color() }, time: { value: 0 } },
      vertexShader: 'varying vec3 p; void main(){ p = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
      // 天空是上一層的樹根，根縫之間有琥珀流動。
      fragmentShader: `varying vec3 p; uniform vec3 top, low; uniform float time;
        float h(vec2 q){ return fract(sin(dot(q, vec2(41.3, 289.1))) * 43758.5); }
        float n(vec2 q){ vec2 i = floor(q), f = fract(q); f = f*f*(3.0-2.0*f);
          return mix(mix(h(i), h(i+vec2(1,0)), f.x), mix(h(i+vec2(0,1)), h(i+vec2(1,1)), f.x), f.y); }
        void main(){
          float k = smoothstep(-0.12, 0.62, p.y);
          vec3 c = mix(low, top, k);
          vec2 q = p.xz / max(p.y + 0.34, 0.16);
          float w = n(q * 0.8) * 1.5 + n(q * 2.3) * 0.35;
          float root = abs(sin(q.x * 2.6 + q.y * 0.9 + w * 1.7));
          float vein = smoothstep(0.16, 0.0, root) * smoothstep(-0.14, 0.3, p.y);
          float flow = 0.55 + 0.45 * sin(q.y * 5.0 + w * 3.0 - time * 0.5);
          c = mix(c, c * 0.82, smoothstep(0.35, 0.9, root) * smoothstep(-0.12, 0.4, p.y) * 0.7);
          c += low * vein * flow * 0.55;
          gl_FragColor = vec4(c, 1.0);
          #include <colorspace_fragment>
        }`,
    }));
    this.dome.renderOrder = -10;
    this.dome.frustumCulled = false;
    this.scene.add(this.sun, this.sun.target, this.hemi, this.dome, this.lamps);
  }

  setHour(h: Hour, radius = 1): void {
    this.hour = h;
    this.sun.color.set(h.key);
    this.sun.intensity = h.power;
    this.sun.position.set(...h.dir).normalize().multiplyScalar(radius * 4);
    const c = this.sun.shadow.camera;
    c.left = c.bottom = -radius * 1.5;
    c.right = c.top = radius * 1.5;
    c.near = radius * 0.5;
    c.far = radius * 9;
    c.updateProjectionMatrix();
    this.sun.shadow.bias = -0.0004;
    this.sun.shadow.normalBias = radius * 0.004;
    this.hemi.color.set(h.sky);
    this.hemi.groundColor.set(h.ground);
    this.hemi.intensity = h.fill;
    this.dome.material.uniforms.top!.value.set(h.top);
    this.dome.material.uniforms.low!.value.set(h.low);
    for (const l of this.lamps.children) (l as THREE.PointLight).intensity = h.lamp;
    setMood(h.rim, h.glow);
  }

  /** 光源跟著玩家走，影子永遠清楚。 */
  follow(x: number, y: number, z: number, radius: number): void {
    const size = (radius * 3) / this.sun.shadow.mapSize.x;
    // 對齊影子格點，移動時邊緣不會閃爍
    x = Math.round(x / size) * size; z = Math.round(z / size) * size;
    this.sun.target.position.set(x, y, z);
    this.sun.position.set(...this.hour.dir).normalize().multiplyScalar(radius * 4).add(this.sun.target.position);
  }

  shadows(size: number): void {
    this.sun.shadow.mapSize.set(size, size);
    this.sun.shadow.map?.dispose();
    this.sun.shadow.map = null;
  }

  resize(w: number, h: number, ratio = Math.min(devicePixelRatio, 2)): void {
    this.renderer.setPixelRatio(ratio);
    this.renderer.setSize(w, h, false);
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
  }

  draw(time: number, focus: THREE.Vector3, outline = 1): void {
    this.dome.material.uniforms.time!.value = time;
    this.dome.position.copy(this.camera.position);
    setOutline(this.camera.position.distanceTo(focus) * Math.tan((this.camera.fov * Math.PI) / 360) / 0.287, outline);
    this.renderer.render(this.scene, this.camera);
  }
}
