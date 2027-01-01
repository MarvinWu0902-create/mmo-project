/** 每一區只有一座的東西，遠遠看到就知道自己在哪裡。solids：中心 x、z，半寬、半深，高。look：細看的位置。 */
export interface Landmark { id: string; name: string; x: number; y: number; z: number; yaw: number; w: number; d: number; solids: [number, number, number, number, number][]; look: [number, number, number]; fixed?: string; water?: boolean }
export const LANDMARKS: Omit<Landmark, 'y' | 'yaw'>[] = [
  { id: 'clock', name: '慢一刻鐘樓', x: 44, z: 3, w: 5, d: 5, solids: [[0, 0, 2.1, 2.1, 17]], look: [0, 2.3, 1.5] },
  { id: 'furnace', name: '老紅爐', x: 62, z: -24, w: 9, d: 8, solids: [[0, -0.8, 2.6, 2.6, 9], [-3.5, 0.6, 0.9, 1.6, 2], [3.4, -0.6, 0.9, 2.2, 1.4]], look: [0, 2.3, 1.4] },
  { id: 'crooked', name: '歪樓', x: 200, z: 2, w: 7, d: 7, solids: [[0, 0, 2.7, 2.7, 20]], look: [0, 3, 1.5] },
  { id: 'giant', name: '麥先生', x: 26, z: 62, w: 8, d: 8, solids: [[0, -1.2, 2.0, 1.7, 6], [-1.3, 1.2, 0.7, 1.7, 1.3], [1.3, 1.2, 0.7, 1.7, 1.3]], look: [0, 3, 1.4] },
  { id: 'dye', name: '晾布場', x: 150, z: 97, w: 11, d: 8, solids: [[-4.6, -2.2, 0.2, 0.2, 8], [4.6, -2.2, 0.2, 0.2, 8], [-3.2, 2.2, 0.95, 0.95, 1.1], [0, 2.4, 0.95, 0.95, 1.1], [3.2, 2.2, 0.95, 0.95, 1.1]], look: [0, 2.9, 1.2] },
  { id: 'arch', name: '彎腰的根', x: 0, z: 0, w: 0, d: 0, solids: [[-4.1, 0, 1.0, 1.0, 9], [4.1, 0.4, 1.1, 1.1, 9]], look: [-3.0, 0.4, 1.5], fixed: '落葉巷' },
  { id: 'wheel', name: '汲水輪', x: 0, z: 49, w: 0, d: 0, solids: [], look: [3.2, 0, 1.4], water: true },
];
