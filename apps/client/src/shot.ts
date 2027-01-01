/** 素材檢查用：以網址參數指定模型、角度和時段，供自動截圖。 */
import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { dress } from './look.ts';
import { hours, Stage } from './stage.ts';

const q = new URLSearchParams(location.search);
const num = (k: string, d: number) => Number(q.get(k) ?? d);
const stage = new Stage(document.querySelector('canvas')!);
stage.resize(innerWidth, innerHeight);
const gltf = await new GLTFLoader().loadAsync(`/assets/${q.get('m')}.glb`);
const faces: Record<string, THREE.Texture> = {};
if (q.has('hair')) {
  for (const k of ['eyes', 'mouth']) {
    const t = await new THREE.TextureLoader().loadAsync(`/assets/${k === 'eyes' ? `eyes-${num('eyes', 0)}` : 'mouth'}.png`);
    const c = num(k === 'eyes' ? 'ex' : 'mo', num('ex', 0));
    t.colorSpace = THREE.SRGBColorSpace;
    t.flipY = false;
    t.offset.set((c % 2) / 2, Math.floor(c / 2) / 5);
    faces[k] = t;
  }
  dress(gltf.scene, { faces });
  const h = await new GLTFLoader().loadAsync(`/assets/hair-${num('hair', 0)}.glb`);
  dress(h.scene, { hair: `#${q.get('hc') ?? '8a3f2c'}` });
  gltf.scene.getObjectByName('head')!.add(h.scene);
} else dress(gltf.scene);
stage.scene.add(gltf.scene);
const clip = gltf.animations.find((a) => a.name === q.get('a'));
if (clip) {
  const mix = new THREE.AnimationMixer(gltf.scene);
  mix.clipAction(clip).play();
  mix.setTime(num('at', 0));
}
if (q.has('rx')) gltf.scene.rotation.z = num('rx', 0);
const box = new THREE.Box3().setFromObject(gltf.scene);
const size = box.getSize(new THREE.Vector3()).length() / 2;
const c = box.getCenter(new THREE.Vector3());
if (q.has('cy')) c.y = num('cy', 0);
if (q.has('cx')) c.x = num('cx', 0);
if (q.has('cz')) c.z = num('cz', 0);
const az = num('az', 30) * Math.PI / 180, el = num('el', 15) * Math.PI / 180, d = num('d', size * 3.2);
stage.camera.position.set(c.x + d * Math.sin(az) * Math.cos(el), c.y + d * Math.sin(el), c.z + d * Math.cos(az) * Math.cos(el));
stage.camera.lookAt(c);
stage.setHour(hours[num('h', 1)]!, size);
stage.draw(1, c);
document.title = 'ready';
