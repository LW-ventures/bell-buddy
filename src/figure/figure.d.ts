import type { Group, Mesh, PerspectiveCamera, ShaderMaterial } from 'three';

export interface Pose {
  bell?: { p: number[]; dir: number[]; axis: number[]; size?: number };
  [key: string]: unknown;
}
export interface Meta { at: number[]; size: number[]; yaw: number; seconds?: number }
export interface FigureData { readonly geometry: unknown; readonly head: unknown }
export function loadFigureData(url: string): Promise<FigureData>;
export class Figure {
  constructor(data: FigureData);
  group: Group;
  bell: Mesh;
  material: ShaderMaterial;
  pose(pose: Pose): void;
  setHeat(heat: Record<string, number>): void;
  dispose(): void;
}
export function fitCamera(cam: PerspectiveCamera, meta: Meta, w: number, h: number, top: number, bottom: number, zoom?: number): void;
