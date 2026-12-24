import * as THREE from "three";

export interface Rect {
  x0: number;
  z0: number;
  x1: number;
  z1: number;
}

export interface RoomDef {
  id: string;
  name: string;
  area: string;
  subtitle: string;
  floorId?: string;
  spawn: { x: number; z: number; yaw: number };
  labelPos: { x: number; z: number };
  bounds: Rect;
}

export interface RouteWaypoint {
  x: number;
  z: number;
  /** 可选：到达或进入该路径段时切换到的楼梯段或楼层 */
  stairRunId?: string | null;
  floorId?: string;
}

export interface StairPortal {
  runId: string;
  end: "lower" | "upper";
  /** 踏入此矩形即从平层进入楼梯段 */
  triggerRect: Rect;
  /** 自动寻路接近楼梯口时的平层接驳点 */
  approachPt: { x: number; z: number };
  /** 走出楼梯回到平层时的落点 */
  exitPt: { x: number; z: number };
}

export interface StairRunDef {
  id: string;
  lowerFloorId: string;
  upperFloorId: string;
  yLower: number;
  yUpper: number;
  /** 在楼梯段上移动碰撞后返回新 (x,z) 以及是否走出下口/上口 */
  moveOnStair: (
    x: number,
    z: number,
    dx: number,
    dz: number,
  ) => { x: number; z: number; exit?: "lower" | "upper" };
  /** 根据楼梯段内 (x, z) 计算精确踏步高度 Y */
  evalY: (x: number, z: number) => number;
  /** 从下口走到上口（或反向）的中心折线路径点 */
  centerlineUp: { x: number; z: number }[];
}

export interface MultiFloorStairSystem {
  runs: StairRunDef[];
  portalsByFloor: Record<string, StairPortal[]>;
  /** 跨楼层自动寻路：支持从任意楼层房间沿楼梯连续走到另一楼层目标点 */
  findMultiFloorPath: (
    startFloorId: string,
    startRunId: string | null,
    sx: number,
    sz: number,
    goalFloorId: string,
    gx: number,
    gz: number,
  ) => RouteWaypoint[];
}

export interface FloorDef {
  id: string;
  label: string;
  shortLabel: string;
  elevation: number;
  ceilingHeight: number;
  getGroundY?: (x: number, z: number) => number;
  defaultSpawn: { x: number; z: number; yaw: number };
  minimapViewBox: string;
  minimapSvg: string;
  minimapFoot: string;
  planHint: string;
  dollhousePos: [number, number, number];
  dollhouseTarget: [number, number, number];
  planPos: [number, number, number];
  planTarget: [number, number, number];
  roomAt: (x: number, z: number) => RoomDef;
  moveWithCollision: (x: number, z: number, dx: number, dz: number, radius?: number) => { x: number; z: number };
  findPath: (sx: number, sz: number, gx: number, gz: number) => { x: number; z: number }[];
}

export interface InteractiveDoor {
  id: string;
  label: string;
  pivot: THREE.Object3D;
  type: "swing" | "slide";
  open: boolean;
  closedVal: number;
  openVal: number;
  currentVal: number;
  worldPos: THREE.Vector3;
  slideAxis?: "x" | "z";
  floorId?: string;
}

export interface StormSimLabel {
  text: string;
  shortText?: string;
  mode: "original" | "improved";
  severity: "danger" | "ok";
  pos: THREE.Vector3;
}

export interface BuiltStormSimulation {
  setActive: (active: boolean) => void;
  setRemodeledRoof: (remodeled: boolean) => void;
  update: (elapsed: number, dt: number) => void;
  labels: StormSimLabel[];
  focusPos: [number, number, number];
  focusTarget: [number, number, number];
}

export interface BuiltApartment {
  root: THREE.Group;
  floorMeshes: THREE.Object3D[];
  floorGroups?: Record<string, THREE.Group>;
  floorCeilings?: Record<string, THREE.Group>;
  floorMeshesByFloor?: Record<string, THREE.Object3D[]>;
  stairClickMeshes?: THREE.Object3D[];
  ceilingGroup: THREE.Group;
  roofContextGroup?: THREE.Group;
  sunPatchGroup: THREE.Group;
  interiorLights: THREE.PointLight[];
  doors: InteractiveDoor[];
  doorClickTargets: THREE.Object3D[];
  ledMaterials: THREE.MeshStandardMaterial[];
  xrayExemptObjects?: THREE.Object3D[];
  stormSim?: BuiltStormSimulation;
}

export interface OverlayLayerMeta {
  key: string;
  label: string;
  color: string;
  defaultOn?: boolean;
}

export interface OverlayNodeLabel {
  text: string;
  layer: string;
  pos: THREE.Vector3;
  floorId?: string;
}

export interface BuiltOverlay {
  root: THREE.Group;
  layers: Record<string, THREE.Group>;
  labels: OverlayNodeLabel[];
  update?: (elapsed: number, dt: number) => void;
}

export interface OverlayConfig {
  buttonLabel: string;
  buttonIcon: string;
  buttonTooltip: string;
  panelTitle: string;
  panelSub: string;
  theme: "amber" | "blue";
  sliderLabel: string;
  defaultOpacity: number;
  toastOn: string;
  toastOff: string;
  layers: OverlayLayerMeta[];
  build: () => BuiltOverlay;
}

export interface CameraPresets {
  center: { x: number; z: number };
  labelHeight: number;
  dollhousePos: [number, number, number];
  dollhouseTarget: [number, number, number];
  planPos: [number, number, number];
  planTarget: [number, number, number];
  sunPos: [number, number, number];
  maxDistance: number;
}

export interface PropertyModule {
  id: string;
  mark: string;
  name: string;
  subLabel: string;
  metaLine: string;
  areaBadge: string;
  cardDesc: string;
  tags: string[];
  accentColor?: string;
  defaultSpawn: { x: number; z: number; yaw: number };
  rooms: RoomDef[];
  floors?: FloorDef[];
  stairSystem?: MultiFloorStairSystem;
  defaultFloorId?: string;
  camera: CameraPresets;
  minimapViewBox: string;
  minimapSvg: string;
  minimapFoot: string;
  planHint: string;
  defaultOverlayOn?: boolean;
  roomAt: (x: number, z: number) => RoomDef;
  moveWithCollision: (x: number, z: number, dx: number, dz: number, radius?: number) => { x: number; z: number };
  findPath: (sx: number, sz: number, gx: number, gz: number) => { x: number; z: number }[];
  buildScene: () => BuiltApartment;
  hasStormSim?: boolean;
  overlay?: OverlayConfig;
}
