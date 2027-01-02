import type { Town } from '@hengmu/core';
import type * as THREE from 'three';
import type { Sound } from '../sound.ts';

/** 每一格交給各個部分的東西：要新增一種會動的畫面，在 town.ts 的清單加一行就好，不必碰更新迴圈。 */
export interface Moment { town: Town; /** 眼睛與腳的位置。 */ eye: THREE.Vector3; at: THREE.Vector3; yaw: number; /** 夜有多深、視野有多開。 */ night: number; open: number; sound: Sound; hear(n: string, g: number, p: THREE.Vector3, rate?: number): void; note(t: string): void; /** 做過就記住；第一次做才回傳 true。 */ once(deed: string): boolean; did(deed: string): boolean }
export interface Part { update(dt: number, s: Moment): void }
