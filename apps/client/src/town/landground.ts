import { type Biome, RING } from '@hengmu/core';
import type * as THREE from 'three';
import { ground } from '../look.ts';

/** 八片地的地表花樣：接在野外地面材質後面，只乘在頂點色上，不另外占繪製次數。每片地只算自己那一段。 */
const CRACK = `vec3 crack(vec2 p) { vec2 c = floor(p), f = fract(p); float a = 9.0, b = 9.0, id = 0.0; for (int i = -1; i <= 1; i++) for (int j = -1; j <= 1; j++) { vec2 o = vec2(float(i), float(j)), q = o + 0.5 + 0.38 * (vec2(hh(c + o), hh(c + o + 31.0)) - 0.5) * 2.0 - f; float d = dot(q, q); if (d < a) { b = a; a = d; id = hh(c + o + 7.0); } else if (d < b) b = d; } return vec3(sqrt(a), sqrt(b) - sqrt(a), id); }
  /* 散在地上的小片：回傳到中心的距離（片內小於 1）、編號、長邊位置。 */
  vec3 flake(vec2 p, float lean) { vec2 c = floor(p), f = fract(p) - 0.5; float id = hh(c), t = hh(c + 9.0) * 6.283; vec2 q = f - 0.28 * (vec2(hh(c + 3.0), hh(c + 5.0)) - 0.5) * 2.0; q = vec2(cos(t) * q.x - sin(t) * q.y, sin(t) * q.x + cos(t) * q.y); return vec3(length(q * vec2(1.0, lean)) * 3.4, id, q.x * 3.4); }`;
const NAME = ['草原', '密林', '沼澤', '高地', '遺跡', '髓道山', '捲皮谷', '蜜階'];
/** 草原：風一波一波推過去，草色跟著亮；草也用同一條式子，才會連成一片。 */
export const GUST = '(smoothstep(0.35, 1.0, sin(dot(vAt.xz, vec2(0.052, 0.031)) - TIME * 0.85 + 2.2 * sin(dot(vAt.xz, vec2(-0.013, 0.027)))) * (0.75 + 0.25 * sin(dot(vAt.xz, vec2(0.11, -0.19)) - TIME * 0.5))))';
const BODY: string[] = [
  `float gust = ${GUST.replaceAll('TIME', 'uTime')}; c *= 0.95 + 0.2 * gust * mid;
   /* 乾掉的水窪留下一圈一圈的痕 */ vec3 w = crack(g / 27.0); float r = w.x * 27.0, on = step(0.62, w.z) * smoothstep(0.05, 0.5, vHollow) * mid; c = mix(c, c * vec3(1.16, 1.14, 1.2), on * smoothstep(8.5, 7.5, r) * 0.7); c *= 1.0 - 0.2 * on * smoothstep(0.24, 0.0, abs(abs(r - 6.6) - 1.0)) * near;`,
  `float litter = smoothstep(0.42, 0.62, soft(g * 0.16 + 5.0)), cush = smoothstep(0.5, 0.72, soft(g * 0.9) * 0.6 + soft(g * 2.3) * 0.4); c = mix(c, c * vec3(1.25, 1.42, 0.9), cush * (1.0 - litter * 0.7) * mid * 0.8);
   /* 隆起的根：深色的長線，上緣亮 */ float root = abs(soft(g * 0.1 + 40.0) + 0.16 * soft(g * 0.55) - 0.58), thick = 0.011 + 0.01 * soft(g * 0.3); c = mix(c, vec3(0.13, 0.085, 0.05), smoothstep(thick + 0.006, thick, root) * mid); c += vec3(0.07, 0.055, 0.03) * smoothstep(0.004, 0.0, abs(root - thick * 0.4)) * near;
   if (near > 0.01) for (int i = 0; i < LAYERS; i++) { vec3 f = flake(g * (2.3 + float(i) * 0.9) + float(i) * 13.0, 2.1); float leaf = smoothstep(1.0, 0.86, f.x) * step(1.0 - 0.75 * litter - 0.1, f.y) * near; vec3 tone = f.y > 0.93 ? vec3(0.36, 0.11, 0.03) : f.y > 0.8 ? vec3(0.34, 0.2, 0.06) : vec3(0.19, 0.12, 0.05); c = mix(c, tone * (0.8 + 0.35 * step(0.0, f.z)), leaf); }
   /* 葉隙漏下來的光，只有幾塊，慢慢晃 */ float spot = smoothstep(0.66, 0.74, soft(g * 0.21 + 0.12 * vec2(sin(uTime * 0.31), cos(uTime * 0.23)))) * (1.0 - uVein); c *= 1.0 + 0.85 * spot * mid;`,
  `float film = smoothstep(0.585, 0.625, soft(g * 0.14 + 3.0) * 0.7 + soft(g * 0.7) * 0.3) , bend = 3.5 * soft(g * 0.22) + 0.7 * soft(g * 1.1), rip = sin(dot(g, vec2(1.5, 3.4)) * 1.6 + bend * 2.2);
   /* 退水留在泥上的波紋 */ c *= 1.0 + (0.3 * smoothstep(0.25, 0.95, rip) - 0.26 * smoothstep(-0.2, -0.95, rip)) * mid * (1.0 - film); c = mix(c, vec3(0.16, 0.25, 0.07) * (0.85 + 0.4 * soft(g * 3.0)), film * 0.72);
   /* 濕泥映著天：看得越平越亮 */ float shine = pow(1.0 - saturate(dot(normalize(cameraPosition - vAt), vec3(0.0, 1.0, 0.0))), 4.0) * (1.0 - film * 0.7), wet = smoothstep(0.35, 0.6, soft(g * 0.33 + 20.0)); totalEmissiveRadiance += uSky * (shine * (0.16 + 0.26 * wet) + 0.05 * wet * smoothstep(0.5, 1.0, rip) * near) * flat1;`,
  `/* 裸露的木紋：一圈一圈的年輪，沿著地勢彎 */ float f = vAt.y * 0.85 + 7.0 * soft(g * 0.028) + 1.1 * soft(g * 0.17) + 0.16 * soft(g * 1.1), aa = fwidth(f), k = fract(f), line = smoothstep(0.1 + aa, 0.03, min(k, 1.0 - k)) * smoothstep(0.75, 0.25, aa); c *= mix(1.0, 0.86 + 0.26 * k, smoothstep(0.9, 0.3, aa)); c = mix(c, c * vec3(0.52, 0.42, 0.4), line * 0.8);
   float fine = fract(f * 6.0 + 0.5 * soft(g * 3.0)); c *= 1.0 - 0.16 * near * smoothstep(0.2, 0.0, abs(fine - 0.5)) ;
   /* 乾裂：橫過年輪的深縫 */ vec3 w = crack(vec2(g.x * 0.13 + 0.5 * soft(g * 0.5), g.y * 0.05)); c *= 1.0 - 0.5 * smoothstep(0.03, 0.0, w.y) * near * step(0.55, w.z);`,
  `/* 破石板：大小不一，縫裡是苔；有的整塊不見了 */ vec3 w = crack(g / 1.75), q = crack(g / 0.62 + 9.0); float rag = 0.05 * soft(g * 4.0), gap = smoothstep(0.05 + rag, 0.1 + rag, w.y), gone = smoothstep(0.66, 0.78, soft(g * 0.15 + 70.0) + (w.z - 0.5) * 0.5), worn = step(0.72, w.z) * smoothstep(0.05, 0.02, q.y); vec3 mossy = vec3(0.12, 0.155, 0.095) * (0.8 + 0.5 * soft(g * 2.6));
   vec3 slab = c * (0.84 + 0.34 * fract(w.z * 7.0)) * (0.93 + 0.14 * soft(g * 5.0)); slab *= 1.0 - 0.4 * worn; slab += 0.05 * smoothstep(0.24, 0.12, w.y) * near; slab = mix(slab, slab * vec3(0.74, 0.86, 0.68), smoothstep(0.62, 0.8, soft(g * 0.7)) * 0.6);
   /* 刻線：以舊環為圓心，一圈一圈，每圈只刻一段 */ vec2 o = g - vec2(-70.0, -290.0); float r = length(o), lane = floor(r / 4.6), arc = fract(atan(o.y, o.x) * 0.95 + hh(vec2(lane, 4.0))), cut = smoothstep(0.16, 0.08, abs(fract(r / 4.6) - 0.5) * 4.6) * step(arc, 0.62), tick = smoothstep(0.09, 0.05, abs(fract(atan(o.y, o.x) * 11.46) - 0.5) * r / 11.46) * step(fract(r / 4.6), 0.72) * step(0.5, hh(vec2(lane, 9.0))); slab *= 1.0 - 0.5 * max(cut, tick * 0.8); 
   c = mix(c * 0.93, mix(mossy, slab, gap * (1.0 - gone)), mid); totalEmissiveRadiance += vec3(0.5, 0.32, 0.75) * uVein * cut * gap * (1.0 - gone) * 0.35;`,
  `/* 心材：纖維全都朝著塔，越近越密 */ vec2 o = g - vec2(130.0, -462.0); float r = length(o), a = atan(o.y, o.x), bundle = soft(vec2(a * 46.0, r * 0.045)), fibre = soft(vec2(a * 150.0 + 3.0 * soft(g * 0.1), r * 0.16)), thread = soft(vec2(a * r * 7.0, r * 0.5)); c *= 0.68 + 0.42 * bundle + 0.32 * fibre; c *= 1.0 + 0.3 * (thread - 0.5) * near;
   float pale = smoothstep(0.7, 0.78, fibre); c = mix(c, c * vec3(1.5, 1.3, 1.25), pale * 0.6);
   /* 白天也看得到的琥珀脈，每九秒跟著心跳亮一下 */ float v = VEIN(g * 1.35 + 60.0), run = length(vec2(VEIN((g + vec2(0.5, 0.0)) * 1.35 + 60.0) - v, VEIN((g + vec2(0.0, 0.5)) * 1.35 + 60.0) - v)) * 2.0, gap = abs(fract(v) - 0.5) / max(0.05, run), lit = smoothstep(0.1 + d1 * 0.007, 0.03, gap) * (0.6 + 0.4 * soft(g * 0.4)) + 0.16 * smoothstep(0.7, 0.05, gap), beat = fract(uTime / 9.0 - r * 0.0016), pulse = exp(-beat * 14.0) + 0.6 * exp(-abs(beat - 0.055) * 40.0); totalEmissiveRadiance += vec3(1.0, 0.42, 0.07) * lit * (0.5 + 0.9 * pulse) * mid;`,
  `/* 樹皮屑：長長的薄片疊著薄片，每片有一邊翹起來 */ float drift = soft(g * 0.13 + 90.0); for (int i = 0; i < LAYERS; i++) { float s = i == 0 ? 1.7 : 3.4; vec3 f = flake(g * s + float(i) * 17.0, 3.6); float on = step(0.28 + 0.3 * drift, f.y) * mid, in1 = smoothstep(1.0, 0.93, f.x); vec3 tone = c * (f.y > 0.86 ? vec3(0.62, 0.5, 0.44) : f.y > 0.6 ? vec3(1.12, 1.08, 1.05) : vec3(0.9, 0.84, 0.8)); c = mix(c, c * 0.66, smoothstep(1.3, 1.0, f.x) * (1.0 - in1) * on * (i == 0 ? 1.0 : near)); c = mix(c, tone * (1.0 + 0.16 * smoothstep(0.2, 0.9, f.z)), in1 * on * (i == 0 ? 1.0 : near)); }
   /* 皮孔：一小橫一小橫的深線 */ vec2 p = vec2(g.x * 2.4 + 1.5 * soft(g * 0.3), g.y * 8.5 + 2.0 * soft(g * 0.9)); vec2 cc = floor(p), ff = fract(p); float half1 = 0.16 + 0.26 * hh(cc + 2.0), ex = abs(ff.x - 0.5) / half1; c *= 1.0 - 0.42 * step(0.72, hh(cc)) * smoothstep(1.0, 0.55, ex * ex + pow(abs(ff.y - 0.5 - 0.1 * sin(ff.x * 9.0 + hh(cc) * 20.0)) / 0.17, 2.0)) * near;`,
  `/* 一階一階的池：邊緣結殼，池裡透著光；白天慢慢流，夜裡凝住 */ float flow = 1.0 - min(1.0, uVein), t = vAt.y / 1.7 + 1.1 * soft(g * 0.05 + 12.0) + 0.3 * soft(g * 0.3 + flow * uTime * 0.02), aa = fwidth(t), k = fract(t), sharp = smoothstep(0.9, 0.3, aa), rise = aa / max(1e-4, length(fwidth(g))), edge1 = max(0.84, 1.0 - 1.1 * rise), lip = smoothstep(edge1, edge1 + 0.28 * (1.0 - edge1), k) * smoothstep(1.0, 0.99 - min(aa, 0.1), k), under = smoothstep(0.2, 0.0, k); vec3 pool = c * mix(0.66, 1.12, smoothstep(0.1, 0.72, k));
   float swirl = soft(g * 0.55 + vec2(0.0, flow * uTime * 0.05) + 1.6 * soft(g * 0.22)); pool *= 0.84 + 0.3 * swirl; c = mix(c, mix(pool * (1.0 - 0.45 * under), vec3(0.86, 0.6, 0.27) * (0.8 + 0.35 * soft(g * 3.2)), lip), sharp);
   vec3 eye = normalize(cameraPosition - vAt); float gloss = pow(1.0 - saturate(eye.y), 3.0) * (1.0 - lip); totalEmissiveRadiance += (vec3(0.5, 0.2, 0.02) * (0.06 + 0.16 * swirl) * (1.0 - lip * sharp) + uSky * vec3(1.0, 0.82, 0.55) * gloss * (0.1 + 0.22 * flow)) * flat1;
   vec3 b = flake(g * 1.6, 1.0); float bub = step(0.72, b.y) * (1.0 - lip) * near; totalEmissiveRadiance += vec3(0.9, 0.55, 0.18) * bub * smoothstep(0.16, 0.0, abs(b.x - 0.75)) * 0.35;`,
];
/** 年輪壁四面不同：北有直裂縫、東有一排排巢孔、南有水痕與細瀑、西掛長苔。遠遠看一眼就知道方向。 */
const WALL = `float far1 = distance(g, vec2(${RING.x}.0, ${RING.z}.0)); if (far1 > ${RING.r - 30}.0) {
    vec2 o = (g - vec2(${RING.x}.0, ${RING.z}.0)) / far1; float wall = smoothstep(${RING.r - 24}.0, ${RING.r - 6}.0, far1), a = atan(o.y, o.x), u = (abs(o.x) > abs(o.y) ? atan(o.y, abs(o.x)) : atan(o.x, abs(o.y))) * ${RING.r}.0, v = vAt.y;
    float north = smoothstep(0.62, 0.78, -o.y) * wall, south = smoothstep(0.62, 0.78, o.y) * wall, east = smoothstep(0.62, 0.78, o.x) * wall, west = smoothstep(0.62, 0.78, -o.x) * wall;
    if (north > 0.01) { float q = u / 43.0, c0 = floor(q), h = hh(vec2(c0, 2.0)), x = (fract(q) - 0.5 - 0.22 * (h - 0.5)) * 43.0 + 7.0 * (soft(vec2(c0 * 9.0, v * 0.045)) - 0.5) + 2.0 * (soft(vec2(c0 * 5.0, v * 0.21)) - 0.5), wide = (1.2 + 4.2 * h) * smoothstep(150.0 - 60.0 * h, 20.0, v), in1 = smoothstep(wide + 0.9, wide - 0.5, abs(x)); base = mix(base, vec3(0.085, 0.05, 0.065), in1 * 0.86 * north); base = mix(base, base * 1.28, smoothstep(2.6, 0.0, abs(x - wide - 1.6)) * (1.0 - in1) * north); }
    if (east > 0.01) { float row = floor((v - 6.0) / 12.0), y = fract((v - 6.0) / 12.0) * 12.0 - 6.0, q = u / 9.5 + 0.5 * mod(row, 2.0) + 0.2 * hh(vec2(row, 1.0)), c0 = floor(q), h = hh(vec2(c0, row + 40.0)), x = (fract(q) - 0.5) * 9.5, on = step(0.3, h) * step(0.34, hh(vec2(floor(c0 / 7.0), row))) * step(1.0, row) * step(row, 9.0), d = length(vec2(x, (y - 0.4) * 0.72)) / (1.25 + 0.95 * h); base = mix(base, base * 1.3, on * smoothstep(1.45, 1.25, d) * step(y, 0.4) * east); base = mix(base, vec3(0.1, 0.055, 0.04), on * smoothstep(1.06, 0.94, d) * 0.9 * east); base = mix(base, base * 1.22, on * step(y, 0.0) * smoothstep(0.9, 0.3, abs(x)) * smoothstep(-6.0, -1.0, y) * 0.6 * east); totalEmissiveRadiance += vec3(1.0, 0.55, 0.18) * on * smoothstep(0.9, 0.5, d) * step(0.72, h) * uVein * 0.8 * east; }
    if (south > 0.01) { float stain = soft(vec2(u * 0.16, v * 0.012)) * 0.65 + soft(vec2(u * 0.55, v * 0.02)) * 0.35; base = mix(base, base * vec3(0.5, 0.56, 0.62), smoothstep(0.5, 0.66, stain) * 0.85 * south); float q = u / 74.0, c0 = floor(q), h = hh(vec2(c0, 6.0)), x = (fract(q) - 0.5 - 0.5 * (h - 0.5)) * 74.0 + 3.0 * (soft(vec2(c0, v * 0.05)) - 0.5), wide = 0.9 + 1.5 * h + 1.6 * smoothstep(40.0, 4.0, v), run = soft(vec2(x * 2.4 + c0, v * 0.11 + uTime * 1.9)), fall = smoothstep(wide, wide - 0.8, abs(x)) * step(0.34, h) * smoothstep(0.24, 0.46, run + 0.14); base = mix(base, vec3(0.8, 0.88, 0.9), fall * 0.9 * south); totalEmissiveRadiance += uSky * fall * 0.22 * south; }
    if (west > 0.01) { float tuft = 0.0; for (int i = 0; i < 2; i++) { float s = i == 0 ? 13.0 : 5.5, q = u / s + float(i) * 3.7, c0 = floor(q), h = hh(vec2(c0, 11.0 + float(i))), x = abs(fract(q) - 0.5) * 2.0, top = 34.0 + 110.0 * hh(vec2(c0, 17.0 + float(i))), low1 = top - (26.0 + 62.0 * h); tuft = max(tuft, smoothstep(0.0, 0.08, 1.0 - x - 0.9 * smoothstep(top - 20.0, low1, v)) * step(low1, v) * smoothstep(top + 5.0, top - 2.0, v + 4.0 * x) * step(0.22, h)); } base = mix(base, mix(vec3(0.2, 0.27, 0.1), vec3(0.1, 0.17, 0.08), soft(vec2(u * 1.3, v * 0.05))), tuft * 0.88 * west); }
  }`;
const CODE = (low: boolean) => `{ vec3 n1 = normalize(cross(dFdx(vAt), dFdy(vAt))); float flat1 = smoothstep(0.58, 0.82, abs(n1.y)), d1 = distance(vAt, cameraPosition), near = 1.0 - smoothstep(14.0, ${low ? 34 : 55}.0, d1), mid = 1.0 - smoothstep(60.0, ${low ? 150 : 240}.0, d1); vec2 g = vAt.xz; vec3 base = diffuseColor.rgb;
  float lay[8]; lay[1] = vLandA.x; lay[2] = vLandA.y; lay[3] = vLandA.z; lay[4] = vLandA.w; lay[5] = vLandB.x; lay[6] = vLandB.y; lay[7] = vLandB.z; lay[0] = vLandB.w;
  vec3 sum = base;
  ${BODY.map((b, i) => `/* ${NAME[i]} */ if (lay[${i}] > 0.01) { vec3 c = base; ${b} sum = mix(sum, c, lay[${i}] * ${i === 5 || i === 7 ? '(0.35 + 0.65 * flat1)' : i === 3 ? '(0.2 + 0.8 * flat1)' : 'flat1'}); }`).join('\n  ')}
  base = sum;
  ${WALL}
  diffuseColor.rgb = base; }`;

/** 把八片地的強弱寫成兩組頂點資料；小路上少一點花樣，才看得出是路。 */
export function lay(b: Biome, meadow: number, path: number, out: number[]): void { const k = 255 * (1 - path * 0.8); out.push(b.forest * k, b.marsh * k, b.high * k, b.ruin * k, b.pith * k, b.curl * k, b.honey * k, meadow * k); }
export function landGround(low: boolean): THREE.MeshToonMaterial {
  const m = ground(), inner = m.onBeforeCompile;
  m.onBeforeCompile = (s, r) => {
    inner.call(m, s, r);
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec4 landA, landB; varying vec4 vLandA, vLandB;').replace('vec3 transformed = position;', 'vec3 transformed = position; vHollow = hollow; vLandA = landA; vLandB = landB;');
    // 雜訊函式由原本的地面材質提供，這裡的函式要接在它後面
    s.fragmentShader = s.fragmentShader.replace('#define VEIN(p)', `varying vec4 vLandA, vLandB;\n#define LAYERS ${low ? 1 : 2}\n${CRACK}\n#define VEIN(p)`).replace('#include <color_fragment>', `#include <color_fragment>\n${CODE(low)}`);
  };
  m.customProgramCacheKey = () => `lands${low ? '-low' : ''}`;
  return m;
}
