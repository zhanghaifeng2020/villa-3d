import * as THREE from "three";
import type {
  BuiltApartment,
  BuiltStormSimulation,
  InteractiveDoor,
  StormSimLabel,
} from "../types";
import { createVillaMaterials } from "./materials";
import { FV } from "./floorplan";

function makeHardwoodTex() {
  const c = document.createElement("canvas");
  c.width = 512;
  c.height = 512;
  const ctx = c.getContext("2d")!;
  ctx.fillStyle = "#7a3f22";
  ctx.fillRect(0, 0, 512, 512);
  const planks = 8;
  const pw = 512 / planks;
  const shades = ["#7e4324", "#6d381d", "#894b29", "#733d20"];
  for (let i = 0; i < planks; i++) {
    ctx.fillStyle = shades[i % shades.length];
    ctx.fillRect(i * pw + 1, 0, pw - 2, 512);
    ctx.fillStyle = "rgba(42,18,8,0.24)";
    ctx.fillRect(i * pw, 0, 2, 512);
    for (let y = 0; y < 512; y += 6) {
      ctx.fillStyle = "rgba(255,215,175,0.045)";
      ctx.fillRect(i * pw + 3, y, pw - 6, 2);
    }
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(3.5, 5.5);
  return tex;
}

function makePlaqueTex(text: string) {
  const c = document.createElement("canvas");
  c.width = 256;
  c.height = 96;
  const ctx = c.getContext("2d")!;
  ctx.fillStyle = "#b82924";
  ctx.fillRect(0, 0, 256, 96);
  ctx.strokeStyle = "#e8c468";
  ctx.lineWidth = 6;
  ctx.strokeRect(6, 6, 244, 84);
  ctx.fillStyle = "#f7dc88";
  ctx.font = "bold 46px serif";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText(text, 128, 50);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function makeLandscapePaintingTex() {
  const c = document.createElement("canvas");
  c.width = 512;
  c.height = 256;
  const ctx = c.getContext("2d")!;
  const sky = ctx.createLinearGradient(0, 0, 0, 170);
  sky.addColorStop(0, "#bcd4dc");
  sky.addColorStop(1, "#e8efd8");
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, 512, 256);
  // 远近青绿群山（还原二楼走道西墙大幅山水画）
  const peaks = [
    { color: "#6e8e7e", pts: [[0, 165], [90, 95], [180, 145], [290, 75], [400, 130], [512, 90], [512, 256], [0, 256]] },
    { color: "#3d6b48", pts: [[0, 185], [70, 125], [150, 175], [240, 108], [335, 168], [440, 118], [512, 165], [512, 256], [0, 256]] },
  ];
  for (const layer of peaks) {
    ctx.fillStyle = layer.color;
    ctx.beginPath();
    layer.pts.forEach(([px, py], idx) => (idx === 0 ? ctx.moveTo(px, py) : ctx.lineTo(px, py)));
    ctx.closePath();
    ctx.fill();
  }
  ctx.fillStyle = "#8ab0ab";
  ctx.fillRect(0, 196, 512, 60);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function makeDiamondMirrorTex() {
  const c = document.createElement("canvas");
  c.width = 512;
  c.height = 256;
  const ctx = c.getContext("2d")!;
  const g = ctx.createLinearGradient(0, 0, 512, 256);
  g.addColorStop(0, "#f4f1e8");
  g.addColorStop(0.5, "#ffffff");
  g.addColorStop(1, "#e6e2d6");
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 512, 256);
  ctx.strokeStyle = "#b8b4aa";
  ctx.lineWidth = 3;
  for (let i = -256; i <= 512; i += 86) {
    ctx.beginPath();
    ctx.moveTo(i, 0);
    ctx.lineTo(i + 256, 256);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(i + 256, 0);
    ctx.lineTo(i, 256);
    ctx.stroke();
  }
  ctx.strokeStyle = "#a6a29a";
  ctx.lineWidth = 14;
  ctx.strokeRect(7, 7, 498, 242);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function makeStainedScreenTex() {
  const c = document.createElement("canvas");
  c.width = 256;
  c.height = 512;
  const ctx = c.getContext("2d")!;
  ctx.fillStyle = "#d9cfa8";
  ctx.fillRect(0, 0, 256, 512);
  ctx.strokeStyle = "#7a5e2f";
  ctx.lineWidth = 10;
  ctx.strokeRect(12, 12, 232, 488);
  for (const [cx, cy, r, col] of [
    [128, 150, 58, "#88a47c"],
    [96, 280, 44, "#c89b54"],
    [156, 360, 52, "#6f9284"],
  ] as const) {
    ctx.fillStyle = col;
    ctx.beginPath();
    ctx.arc(cx, cy, r, 0, Math.PI * 2);
    ctx.fill();
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function makeCheckeredCurtainTex() {
  const c = document.createElement("canvas");
  c.width = 256;
  c.height = 256;
  const ctx = c.getContext("2d")!;
  // 还原 2楼北主卧标志性蓝白大格拼色窗帘
  ctx.fillStyle = "#ebe9e2";
  ctx.fillRect(0, 0, 256, 256);
  ctx.fillStyle = "#263c6e";
  ctx.fillRect(0, 0, 128, 96);
  ctx.fillRect(128, 96, 128, 160);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function makeFrontYardTileTex() {
  const c = document.createElement("canvas");
  c.width = 512;
  c.height = 512;
  const ctx = c.getContext("2d")!;
  ctx.fillStyle = "#cfd2d0";
  ctx.fillRect(0, 0, 512, 512);
  const step = 64;
  for (let y = 0; y < 512; y += step) {
    for (let x = 0; x < 512; x += step) {
      ctx.fillStyle = (x + y) % 128 === 0 ? "#d8dbd9" : "#c5c9c7";
      ctx.fillRect(x + 2, y + 2, step - 4, step - 4);
      if ((x / step + y / step) % 2 === 0) {
        ctx.fillStyle = "#3f4348";
        ctx.fillRect(x + step - 15, y + step - 15, 22, 22);
      }
    }
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(3.2, 2.4);
  return tex;
}

function makeBackYardTileTex() {
  const c = document.createElement("canvas");
  c.width = 512;
  c.height = 512;
  const ctx = c.getContext("2d")!;
  ctx.fillStyle = "#d9cdb6";
  ctx.fillRect(0, 0, 512, 512);
  const step = 64;
  for (let y = 0; y < 512; y += step) {
    for (let x = 0; x < 512; x += step) {
      ctx.fillStyle = (x + y) % 128 === 0 ? "#e2d6c0" : "#cfc0a4";
      ctx.fillRect(x + 2, y + 2, step - 4, step - 4);
      ctx.strokeStyle = "rgba(128,108,82,0.35)";
      ctx.lineWidth = 2;
      ctx.strokeRect(x + 2, y + 2, step - 4, step - 4);
    }
  }
  for (const [cx, cy] of [
    [128, 128],
    [384, 384],
  ]) {
    ctx.strokeStyle = "#9c754d";
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.arc(cx, cy, 44, 0, Math.PI * 2);
    ctx.stroke();
    ctx.fillStyle = "#c8a378";
    ctx.beginPath();
    ctx.arc(cx, cy, 24, 0, Math.PI * 2);
    ctx.fill();
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(3.0, 2.0);
  return tex;
}

function makeWhiteSlatTex() {
  const c = document.createElement("canvas");
  c.width = 256;
  c.height = 256;
  const ctx = c.getContext("2d")!;
  ctx.fillStyle = "#ecebe6";
  ctx.fillRect(0, 0, 256, 256);
  for (let y = 0; y < 256; y += 14) {
    ctx.fillStyle = "rgba(150,148,140,0.32)";
    ctx.fillRect(0, y, 256, 2);
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(2, 2);
  return tex;
}

function makeDarkLatticeTex() {
  const c = document.createElement("canvas");
  c.width = 256;
  c.height = 256;
  const ctx = c.getContext("2d")!;
  ctx.fillStyle = "#3f2e24";
  ctx.fillRect(0, 0, 256, 256);
  ctx.strokeStyle = "#6c5242";
  ctx.lineWidth = 5;
  for (let i = -256; i < 512; i += 28) {
    ctx.beginPath();
    ctx.moveTo(i, 0);
    ctx.lineTo(i + 256, 256);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(i + 256, 0);
    ctx.lineTo(i, 256);
    ctx.stroke();
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(2, 1.5);
  return tex;
}

export function buildFullVilla(): BuiltApartment {
  const m = createVillaMaterials();
  const extra = {
    hardwood: new THREE.MeshStandardMaterial({ map: makeHardwoodTex(), roughness: 0.42 }),
    slabGrey: new THREE.MeshStandardMaterial({ color: "#cbc6bc", roughness: 0.92 }),
    warmWall: new THREE.MeshStandardMaterial({ color: "#ece3cf", roughness: 0.86 }),
    creamCab: new THREE.MeshStandardMaterial({ color: "#f5f0e4", roughness: 0.38 }),
    quartzTop: new THREE.MeshStandardMaterial({ color: "#faf8f2", roughness: 0.22 }),
    darkAlum: new THREE.MeshStandardMaterial({ color: "#343b42", roughness: 0.42, metalness: 0.35 }),
    applianceBlack: new THREE.MeshStandardMaterial({ color: "#191c20", roughness: 0.18, metalness: 0.4 }),
    brownStone: new THREE.MeshStandardMaterial({ color: "#8c7566", roughness: 0.72 }),
    mahogany: new THREE.MeshStandardMaterial({ color: "#683024", roughness: 0.42 }),
    darkWood: new THREE.MeshStandardMaterial({ color: "#522b18", roughness: 0.46 }),
    goldFrame: new THREE.MeshStandardMaterial({ color: "#b69148", roughness: 0.34, metalness: 0.55 }),
    mirrorGlass: new THREE.MeshStandardMaterial({ color: "#dce6ec", roughness: 0.08, metalness: 0.82 }),
    stairRiser: new THREE.MeshStandardMaterial({ color: "#edeae2", roughness: 0.65 }),
    creamSofa: new THREE.MeshStandardMaterial({ color: "#eae3d4", roughness: 0.65 }),
    tanLeather: new THREE.MeshStandardMaterial({ color: "#b99a74", roughness: 0.55 }),
    teddyPlush: new THREE.MeshStandardMaterial({ color: "#f4efe6", roughness: 0.92 }),
    yogaPurple: new THREE.MeshStandardMaterial({ color: "#6b3fa0", roughness: 0.42 }),
    fuRed: new THREE.MeshStandardMaterial({ color: "#c92420", roughness: 0.45 }),
    fridgeWhite: new THREE.MeshStandardMaterial({ color: "#f2f4f6", roughness: 0.24, metalness: 0.2 }),
    crystal: new THREE.MeshStandardMaterial({
      color: "#fff8e8",
      emissive: "#ffe4a8",
      emissiveIntensity: 0.85,
      roughness: 0.15,
    }),
    plaque: new THREE.MeshStandardMaterial({ map: makePlaqueTex("五福临门"), roughness: 0.4 }),
    landscapeArt: new THREE.MeshStandardMaterial({ map: makeLandscapePaintingTex(), roughness: 0.52 }),
    diamondMirror: new THREE.MeshStandardMaterial({ map: makeDiamondMirrorTex(), roughness: 0.14, metalness: 0.25 }),
    stainedScreen: new THREE.MeshStandardMaterial({
      map: makeStainedScreenTex(),
      roughness: 0.28,
      transparent: true,
      opacity: 0.92,
    }),
    blueCheckCurtain: new THREE.MeshStandardMaterial({ map: makeCheckeredCurtainTex(), roughness: 0.86 }),
    purpleCurtain: new THREE.MeshStandardMaterial({ color: "#6f4e67", roughness: 0.85 }),
    warmCurtain: new THREE.MeshStandardMaterial({ color: "#d8ccb8", roughness: 0.85 }),
    sheerCurtain: new THREE.MeshStandardMaterial({
      color: "#f8f7f2",
      roughness: 0.8,
      transparent: true,
      opacity: 0.68,
    }),
    screenDark: new THREE.MeshStandardMaterial({ color: "#1d2229", roughness: 0.28 }),
    washerSilver: new THREE.MeshStandardMaterial({ color: "#bcc3cb", roughness: 0.32, metalness: 0.5 }),
    clothesBlue: new THREE.MeshStandardMaterial({ color: "#364f73", roughness: 0.82 }),
    clothesCoat: new THREE.MeshStandardMaterial({ color: "#4d433d", roughness: 0.82 }),
    clothesLight: new THREE.MeshStandardMaterial({ color: "#dcd5c9", roughness: 0.82 }),
    greenAccent: new THREE.MeshStandardMaterial({ color: "#6aa84f", roughness: 0.5 }),
    frontYardTile: new THREE.MeshStandardMaterial({ map: makeFrontYardTileTex(), roughness: 0.72 }),
    backYardTile: new THREE.MeshStandardMaterial({ map: makeBackYardTileTex(), roughness: 0.75 }),
    whiteSlat: new THREE.MeshStandardMaterial({ map: makeWhiteSlatTex(), roughness: 0.72 }),
    darkLattice: new THREE.MeshStandardMaterial({ map: makeDarkLatticeTex(), roughness: 0.76 }),
    redGranite: new THREE.MeshStandardMaterial({ color: "#9b5d49", roughness: 0.38 }),
    greyStone: new THREE.MeshStandardMaterial({ color: "#b6bab8", roughness: 0.78 }),
    foliageGreen: new THREE.MeshStandardMaterial({ color: "#3d6b3c", roughness: 0.85 }),
    foliagePurple: new THREE.MeshStandardMaterial({ color: "#693549", roughness: 0.85 }),
    flowerPink: new THREE.MeshStandardMaterial({ color: "#c95898", roughness: 0.75 }),
    flowerRed: new THREE.MeshStandardMaterial({ color: "#d6453a", roughness: 0.75 }),
    terracottaPot: new THREE.MeshStandardMaterial({ color: "#8e4a32", roughness: 0.72 }),
    bluePot: new THREE.MeshStandardMaterial({ color: "#2d4c85", roughness: 0.45 }),
    darkFence: new THREE.MeshStandardMaterial({ color: "#2f2e2d", roughness: 0.72 }),
    tealBin: new THREE.MeshStandardMaterial({ color: "#4c8e91", roughness: 0.55 }),
    soilDark: new THREE.MeshStandardMaterial({ color: "#52463a", roughness: 0.95 }),
    roofRidge: new THREE.MeshStandardMaterial({ color: "#b95035", roughness: 0.62 }),
  };

  const root = new THREE.Group();
  const ceilingGroup = new THREE.Group();
  const roofContextGroup = new THREE.Group();
  const sunPatchGroup = new THREE.Group();
  const floorMeshes: THREE.Object3D[] = [];
  const stairClickMeshes: THREE.Object3D[] = [];
  const floorMeshesByFloor: Record<string, THREE.Object3D[]> = { b1: [], f1: [], f2: [], f3: [] };
  const floorGroups: Record<string, THREE.Group> = {
    b1: new THREE.Group(),
    f1: new THREE.Group(),
    f2: new THREE.Group(),
    f3: new THREE.Group(),
  };
  const floorCeilings: Record<string, THREE.Group> = {
    b1: new THREE.Group(),
    f1: new THREE.Group(),
    f2: new THREE.Group(),
    f3: new THREE.Group(),
  };
  const interiorLights: THREE.PointLight[] = [];
  const doors: InteractiveDoor[] = [];
  const doorClickTargets: THREE.Object3D[] = [];
  const ledMaterials: THREE.MeshStandardMaterial[] = [extra.crystal];
  const xrayExemptObjects: THREE.Object3D[] = [];

  root.add(
    floorGroups.b1,
    floorGroups.f1,
    floorGroups.f2,
    floorGroups.f3,
    ceilingGroup,
    roofContextGroup,
    sunPatchGroup,
  );
  for (const fid of ["b1", "f1", "f2", "f3"] as const) {
    floorGroups[fid].add(floorCeilings[fid]);
  }

  const ET = FV.EXT_T;
  const IT = FV.INT_T;
  const W = FV.X_E; // 6.06m

  function box(
    parent: THREE.Object3D,
    x0: number,
    y0: number,
    z0: number,
    x1: number,
    y1: number,
    z1: number,
    mat: THREE.Material,
    castShadow = true,
    receiveShadow = true,
  ) {
    const mesh = new THREE.Mesh(
      new THREE.BoxGeometry(Math.abs(x1 - x0), Math.abs(y1 - y0), Math.abs(z1 - z0)),
      mat,
    );
    mesh.position.set((x0 + x1) * 0.5, (y0 + y1) * 0.5, (z0 + z1) * 0.5);
    mesh.castShadow = castShadow;
    mesh.receiveShadow = receiveShadow;
    parent.add(mesh);
    return mesh;
  }

  function addFloorPlane(
    fid: "b1" | "f1" | "f2" | "f3",
    x0: number,
    z0: number,
    x1: number,
    z1: number,
    y: number,
    mat: THREE.Material,
  ) {
    const mesh = new THREE.Mesh(new THREE.PlaneGeometry(x1 - x0, z1 - z0), mat);
    mesh.rotation.x = -Math.PI / 2;
    mesh.position.set((x0 + x1) * 0.5, y, (z0 + z1) * 0.5);
    mesh.receiveShadow = true;
    mesh.userData.floorId = fid;
    floorGroups[fid].add(mesh);
    floorMeshes.push(mesh);
    floorMeshesByFloor[fid].push(mesh);
    return mesh;
  }

  /**
   * 在南北朝向墙体 (Z 方向厚度 z0..z1) 上精准开真窗洞，并生成深灰铝合金窗框、分格竖梃、透明玻璃及外立面石材窗套！
   */
  function addWindowWallZ(
    parent: THREE.Object3D,
    wallX0: number,
    wallX1: number,
    wallY0: number,
    wallY1: number,
    z0: number,
    z1: number,
    winX0: number,
    winX1: number,
    winY0: number,
    winY1: number,
    wallMat: THREE.Material,
    panels = 3,
    stoneTrimSide: "north" | "south" | "none" = "north",
  ) {
    if (winX0 > wallX0 + 0.01) box(parent, wallX0, wallY0, z0, winX0, wallY1, z1, wallMat);
    if (wallX1 > winX1 + 0.01) box(parent, winX1, wallY0, z0, wallX1, wallY1, z1, wallMat);
    if (winY0 > wallY0 + 0.01) box(parent, winX0, wallY0, z0, winX1, winY0, z1, wallMat);
    if (wallY1 > winY1 + 0.01) box(parent, winX0, winY1, z0, winX1, wallY1, z1, wallMat);

    const zMid = (z0 + z1) * 0.5;
    // 窗台石
    box(parent, winX0 - 0.04, winY0 - 0.035, z0 - 0.03, winX1 + 0.04, winY0 + 0.015, z1 + 0.03, m.stoneCoping);
    // 外立面一圈浅灰石材窗套（还原外景实拍砖墙白石窗框！）
    if (stoneTrimSide !== "none") {
      const tz0 = stoneTrimSide === "north" ? z0 - 0.045 : z1 - 0.01;
      const tz1 = stoneTrimSide === "north" ? z0 + 0.01 : z1 + 0.045;
      box(parent, winX0 - 0.08, winY1, tz0, winX1 + 0.08, winY1 + 0.08, tz1, m.stoneCoping);
      box(parent, winX0 - 0.08, winY0 - 0.04, tz0, winX0, winY1, tz1, m.stoneCoping);
      box(parent, winX1, winY0 - 0.04, tz0, winX1 + 0.08, winY1, tz1, m.stoneCoping);
    }

    // 深灰铝合金外框 + 竖向分扇梃 + 横向气窗梃
    const ft = 0.042;
    box(parent, winX0, winY0, zMid - 0.035, winX1, winY0 + ft, zMid + 0.035, extra.darkAlum);
    box(parent, winX0, winY1 - ft, zMid - 0.035, winX1, winY1, zMid + 0.035, extra.darkAlum);
    box(parent, winX0, winY0, zMid - 0.035, winX0 + ft, winY1, zMid + 0.035, extra.darkAlum);
    box(parent, winX1 - ft, winY0, zMid - 0.035, winX1, winY1, zMid + 0.035, extra.darkAlum);
    for (let i = 1; i < panels; i++) {
      const mx = winX0 + ((winX1 - winX0) / panels) * i;
      box(parent, mx - 0.018, winY0, zMid - 0.03, mx + 0.018, winY1, zMid + 0.03, extra.darkAlum);
    }
    if (winY1 - winY0 > 0.95) {
      const ty = winY0 + (winY1 - winY0) * 0.28;
      box(parent, winX0, ty - 0.015, zMid - 0.028, winX1, ty + 0.015, zMid + 0.028, extra.darkAlum);
    }

    const glass = new THREE.Mesh(
      new THREE.BoxGeometry(winX1 - winX0 - 0.04, winY1 - winY0 - 0.04, 0.024),
      m.windowGlass,
    );
    glass.position.set((winX0 + winX1) * 0.5, (winY0 + winY1) * 0.5, zMid);
    parent.add(glass);
  }

  /** 添加可点击/按 E 开合的白色室内平开门 */
  function addSwingDoor(
    parent: THREE.Object3D,
    id: string,
    label: string,
    floorId: string,
    hingeX: number,
    y: number,
    hingeZ: number,
    width: number,
    height: number,
    axis: "x" | "z",
    closedAngle: number,
    openAngle: number,
    defaultOpen = true,
    doorMat: THREE.Material = m.whiteDoor,
    hasGlassInsert = false,
  ) {
    const pivot = new THREE.Group();
    pivot.position.set(hingeX, y + 0.01, hingeZ);
    const leaf = new THREE.Mesh(
      new THREE.BoxGeometry(axis === "x" ? width : 0.044, height, axis === "z" ? width : 0.044),
      doorMat,
    );
    leaf.position.set(axis === "x" ? width * 0.5 : 0, height * 0.5, axis === "z" ? width * 0.5 : 0);
    leaf.castShadow = true;
    leaf.userData.doorId = id;
    pivot.add(leaf);
    doorClickTargets.push(leaf);

    if (hasGlassInsert) {
      const gl = new THREE.Mesh(
        new THREE.BoxGeometry(axis === "x" ? width * 0.62 : 0.052, height * 0.68, axis === "z" ? width * 0.62 : 0.052),
        m.sunroomGlass,
      );
      gl.position.set(axis === "x" ? width * 0.5 : 0, height * 0.55, axis === "z" ? width * 0.5 : 0);
      gl.userData.doorId = id;
      pivot.add(gl);
      doorClickTargets.push(gl);
    }

    const initVal = defaultOpen ? openAngle : closedAngle;
    pivot.rotation.y = initVal;
    parent.add(pivot);
    doors.push({
      id,
      label,
      pivot,
      type: "swing",
      floorId,
      open: defaultOpen,
      closedVal: closedAngle,
      openVal: openAngle,
      currentVal: initVal,
      worldPos: new THREE.Vector3(hingeX, y + 1.0, hingeZ),
    });
  }

  /** 添加地面黑色大理石波打线框（严格错缝无重叠，杜绝闪烁） */
  function addMarbleBorderRect(
    parent: THREE.Object3D,
    x0: number,
    z0: number,
    x1: number,
    z1: number,
    y: number,
    bw = 0.1,
  ) {
    const b1 = box(parent, x0, y + 0.002, z0, x1, y + 0.005, z0 + bw, m.emperadorBorder, false, true);
    const b2 = box(parent, x0, y + 0.002, z1 - bw, x1, y + 0.005, z1, m.emperadorBorder, false, true);
    const b3 = box(parent, x0, y + 0.002, z0 + bw, x0 + bw, y + 0.005, z1 - bw, m.emperadorBorder, false, true);
    const b4 = box(parent, x1 - bw, y + 0.002, z0 + bw, x1, y + 0.005, z1 - bw, m.emperadorBorder, false, true);
    xrayExemptObjects.push(b1, b2, b3, b4);
  }

  function addLight(parent: THREE.Object3D, x: number, y: number, z: number, intensity = 0.85) {
    const l = new THREE.PointLight("#fffaf0", intensity, 10.5, 1.5);
    l.position.set(x, y, z);
    parent.add(l);
    interiorLights.push(l);
  }

  /**
   * 精准构建逆时针三跑回字形中空楼梯
   */
  function addUStaircase(
    parent: THREE.Object3D,
    yLower: number,
    yUpper: number,
    treadMat: THREE.Material,
    upperFloorId: string,
    isTwoFlightB1 = false,
  ) {
    const dy = yUpper - yLower;
    const tagStair = (mesh: THREE.Mesh) => {
      mesh.userData.stairDestFloor = upperFloorId;
      stairClickMeshes.push(mesh);
      return mesh;
    };

    if (isTwoFlightB1) {
      const n1 = 5;
      const ySE = yLower + dy * 0.28;
      for (let i = 0; i < n1; i++) {
        const x0 = 4.2 + (0.96 / n1) * i;
        const x1 = 4.2 + (0.96 / n1) * (i + 1);
        const sy1 = yLower + ((ySE - yLower) / n1) * (i + 1);
        box(parent, x0, sy1 - 0.16, 8.78, x1, sy1 - 0.035, 9.66, extra.stairRiser);
        tagStair(box(parent, x0, sy1 - 0.035, 8.78, x1 + 0.015, sy1, 9.66, treadMat));
      }
      tagStair(box(parent, 5.16, ySE - 0.12, 8.78, 6.06, ySE, 9.66, treadMat));

      const n2 = 11;
      for (let i = 0; i < n2; i++) {
        const z1 = 8.78 - (2.16 / n2) * i;
        const z0 = 8.78 - (2.16 / n2) * (i + 1);
        const sy1 = ySE + ((yUpper - ySE) / n2) * (i + 1);
        box(parent, 5.16, sy1 - 0.17, z0, 6.06, sy1 - 0.035, z1, extra.stairRiser);
        tagStair(box(parent, 5.16, sy1 - 0.035, z0 - 0.015, 6.06, sy1, z1, treadMat));
      }
      tagStair(box(parent, 4.2, yUpper - 0.14, 6.0, 6.06, yUpper - 0.003, 6.62, treadMat));

      // B1 楼梯南起步实木扶手与白色雕花立柱（还原 2327 00:20, 00:54！）
      const rS = new THREE.Mesh(new THREE.BoxGeometry(0.98, 0.055, 0.055), extra.darkWood);
      rS.position.set(4.68, (yLower + ySE) * 0.5 + 0.86, 8.78);
      rS.rotation.z = Math.atan2(ySE - yLower, 0.96);
      parent.add(rS);
      for (let bx = 4.26; bx <= 5.1; bx += 0.22) {
        const by = yLower + ((bx - 4.2) / 0.96) * (ySE - yLower);
        box(parent, bx - 0.016, by, 8.76, bx + 0.016, by + 0.84, 8.8, m.whiteDoor);
      }
      const railE = new THREE.Mesh(new THREE.BoxGeometry(0.055, 0.06, 2.2), extra.darkWood);
      railE.position.set(5.16, (ySE + yUpper) * 0.5 + 0.88, 7.7);
      railE.rotation.x = Math.atan2(yUpper - ySE, 2.16);
      parent.add(railE);
      return;
    }

    const ySE = yLower + dy * 0.26;
    const yNE = yLower + dy * 0.74;

    const n1 = 5;
    for (let i = 0; i < n1; i++) {
      const x0 = 4.2 + (0.96 / n1) * i;
      const x1 = 4.2 + (0.96 / n1) * (i + 1);
      const sy1 = yLower + ((ySE - yLower) / n1) * (i + 1);
      box(parent, x0, sy1 - 0.17, 8.78, x1, sy1 - 0.035, 9.66, extra.stairRiser);
      tagStair(box(parent, x0, sy1 - 0.035, 8.78, x1 + 0.015, sy1, 9.66, treadMat));
    }
    tagStair(box(parent, 5.16, ySE - 0.12, 8.78, 6.06, ySE, 9.66, treadMat));

    const n2 = 8;
    for (let i = 0; i < n2; i++) {
      const z1 = 8.78 - (1.9 / n2) * i;
      const z0 = 8.78 - (1.9 / n2) * (i + 1);
      const sy1 = ySE + ((yNE - ySE) / n2) * (i + 1);
      box(parent, 5.16, sy1 - 0.18, z0, 6.06, sy1 - 0.035, z1, extra.stairRiser);
      tagStair(box(parent, 5.16, sy1 - 0.035, z0 - 0.015, 6.06, sy1, z1, treadMat));
    }
    tagStair(box(parent, 5.16, yNE - 0.12, 6.0, 6.06, yNE, 6.88, treadMat));

    const n3 = 5;
    for (let i = 0; i < n3; i++) {
      const x1 = 5.16 - (0.96 / n3) * i;
      const x0 = 5.16 - (0.96 / n3) * (i + 1);
      const sy1 = yNE + ((yUpper - yNE) / n3) * (i + 1);
      const topY = i === n3 - 1 ? yUpper - 0.003 : sy1;
      box(parent, x0, topY - 0.17, 6.0, x1, topY - 0.035, 6.88, extra.stairRiser);
      const treadX0 = i === n3 - 1 ? 4.205 : x0 - 0.015;
      tagStair(box(parent, treadX0, topY - 0.035, 6.0, x1, topY, 6.88, treadMat));
    }

    const rS = new THREE.Mesh(new THREE.BoxGeometry(0.98, 0.055, 0.055), extra.darkWood);
    rS.position.set(4.68, (yLower + ySE) * 0.5 + 0.86, 8.78);
    rS.rotation.z = Math.atan2(ySE - yLower, 0.96);
    parent.add(rS);
    const rE = new THREE.Mesh(new THREE.BoxGeometry(0.055, 0.055, 1.94), extra.darkWood);
    rE.position.set(5.16, (ySE + yNE) * 0.5 + 0.86, 7.83);
    rE.rotation.x = Math.atan2(yNE - ySE, 1.9);
    parent.add(rE);
    const rN = new THREE.Mesh(new THREE.BoxGeometry(0.98, 0.055, 0.055), extra.darkWood);
    rN.position.set(4.68, (yNE + yUpper) * 0.5 + 0.86, 6.88);
    rN.rotation.z = -Math.atan2(yUpper - yNE, 0.96);
    parent.add(rN);
    for (let bz = 7.0; bz <= 8.7; bz += 0.28) {
      const t = (8.78 - bz) / 1.9;
      const by = ySE + (yNE - ySE) * t;
      box(parent, 5.14, by, bz - 0.015, 5.18, by + 0.84, bz + 0.015, m.whiteDoor);
    }
    for (let bx = 4.28; bx <= 5.08; bx += 0.24) {
      const byS = yLower + ((bx - 4.2) / 0.96) * (ySE - yLower);
      box(parent, bx - 0.015, byS, 8.76, bx + 0.015, byS + 0.84, 8.8, m.whiteDoor);
      const byN = yUpper - ((bx - 4.2) / 0.96) * (yUpper - yNE);
      box(parent, bx - 0.015, byN, 6.86, bx + 0.015, byN + 0.84, 6.9, m.whiteDoor);
    }
  }

  // =========================================================================
  // LEVEL B1 — 地下室 (y = -3.00, H = 2.76, 100% 按实拍视频做成全打通无隔墙大空间！)
  // =========================================================================
  {
    const g = floorGroups.b1;
    const y = FV.Y_B1;
    const H = FV.H_B1;

    const slab = box(g, -ET, y - 0.2, -ET, W + ET, y - 0.01, FV.Z_BAY_WIN_S, extra.slabGrey, false, true);
    xrayExemptObjects.push(slab);

    // 全打通浅米色瓷砖地面（无重叠分区 + 实拍黑色大理石波打线框！）
    addFloorPlane("b1", 0, 0, FV.X_MID_E, FV.Z_SOUTH, y, m.beigeDiagFloor);
    addFloorPlane("b1", 0.88, FV.Z_SOUTH, 3.08, 15.1, y, m.beigeStraightFloor); // 南采光窗凹区
    addFloorPlane("b1", FV.X_MID_E, FV.Z_NE_WALL_S, W, FV.Z_STAIR_N, y, m.beigeStraightFloor); // 东北储藏间
    addFloorPlane("b1", FV.X_MID_E, FV.Z_STAIR_N, W, 8.78, y, m.beigeStraightFloor); // 楼梯下储物间
    addFloorPlane("b1", FV.X_MID_E, FV.Z_BAY4_N, W, FV.Z_EAST_S, y, m.beigeDiagFloor); // 东南敞开小熊单人床凹区！
    addMarbleBorderRect(g, 0.35, 0.45, 3.82, 5.55, y);
    addMarbleBorderRect(g, 0.35, 6.08, 3.82, 9.52, y);
    addMarbleBorderRect(g, 0.35, 10.05, 3.82, 14.15, y);

    // B1 外围混凝土墙（含北侧双扇采光高窗 + 南侧 2200 采光凸窗！）
    box(g, -ET, y, -ET, 0, y + H, FV.Z_OUT_S, m.wallWhite); // 西外墙
    // 北外墙：精准开地下室北侧双扇横推采光高窗（还原 地下室4.JPG & 2327 00:40！）
    addWindowWallZ(g, 0, FV.X_MID_E, y, y + H, -ET, 0, 1.05, 2.85, y + 1.98, y + 2.54, m.wallWhite, 2, "none");
    box(g, FV.X_MID_W, y, 0, FV.X_MID_E, y + H, FV.Z_NE_WALL_S, m.wallWhite);
    box(g, FV.X_MID_E, y, FV.Z_NE_IN, W + ET, y + H, FV.Z_NE_WALL_S, m.wallWhite);
    box(g, W, y, FV.Z_NE_IN, W + ET, y + H, FV.Z_EAST_S + ET, m.wallWhite); // 东外墙
    box(g, FV.X_MID_W, y, FV.Z_EAST_S, W + ET, y + H, FV.Z_EAST_S + ET, m.wallWhite); // 东南凹区南墙
    box(g, FV.X_MID_W, y, FV.Z_EAST_S, FV.X_MID_E, y + H, FV.Z_OUT_S, m.wallWhite);
    // 南外墙 + 2200 采光高窗井 + 白纱帘（还原 2327 00:00！）
    box(g, 0, y, FV.Z_SOUTH, 0.88, y + H, FV.Z_OUT_S, m.wallWhite);
    box(g, 3.08, y, FV.Z_SOUTH, FV.X_MID_E, y + H, FV.Z_OUT_S, m.wallWhite);
    box(g, 0.64, y, FV.Z_SOUTH, 0.88, y + H, 15.34, m.wallWhite);
    box(g, 3.08, y, FV.Z_SOUTH, 3.32, y + H, 15.34, m.wallWhite);
    addWindowWallZ(g, 0.88, 3.08, y, y + H, 15.1, 15.34, 0.94, 3.02, y + 1.38, y + 2.48, m.wallWhite, 3, "none");
    box(g, 0.88, y + 1.34, 14.82, 3.08, y + 1.39, 15.14, m.stoneCoping); // 宽窗台
    box(g, 0.96, y + 1.42, 15.02, 2.98, y + 2.45, 15.06, extra.sheerCurtain);

    // === 实拍全打通结构：西跨与东南床区零隔墙！仅保留两根独立白方柱 + 顶梁 + 东侧储藏间墙 ===
    box(g, 3.94, y, 5.74, 4.22, y + H, 6.02, m.wallWhite); // 中北独立白方柱 (2327 00:22, 00:34)
    box(g, 3.94, y, 9.64, 4.22, y + H, 9.92, m.wallWhite); // 中南独立白方柱 (2327 00:52)
    box(g, 0, y + H - 0.24, 5.76, FV.X_MID_E, y + H, 6.0, m.wallWhite); // 顶横梁1
    box(g, 0, y + H - 0.24, 9.66, W, y + H, 9.9, m.wallWhite); // 顶横梁2

    // 东侧仅有的两处封闭小空间：1) 东北储藏间 (Z: 1.50..5.76)  2) 楼梯下斜顶杂物间 (Z: 6.00..8.78)
    box(g, FV.X_MID_W, y, FV.Z_NE_WALL_S, FV.X_MID_E, y + H, 4.05, m.wallWhite);
    box(g, FV.X_MID_W, y, 4.92, FV.X_MID_E, y + H, 5.74, m.wallWhite);
    box(g, FV.X_MID_W, y + 2.12, 4.05, FV.X_MID_E, y + H, 4.92, m.wallWhite);
    box(g, FV.X_MID_E, y, FV.Z_BAY2_S, W, y + H, FV.Z_STAIR_N, m.wallWhite);
    // 楼梯下杂物间西墙 + 小白门（还原 2327 00:26, 00:28！）
    box(g, FV.X_MID_W, y, 6.02, FV.X_MID_E, y + H, 6.32, m.wallWhite);
    box(g, FV.X_MID_W, y, 7.12, FV.X_MID_E, y + H, 8.76, m.wallWhite);
    box(g, FV.X_MID_W, y + 2.05, 6.32, FV.X_MID_E, y + H, 7.12, m.wallWhite);
    addSwingDoor(g, "b1-understair", "地下室楼梯下储物门", "b1", 4.18, y, 6.34, 0.76, 2.02, "z", 0, 1.15, false);
    // 楼梯南侧墙（仅包住楼梯南缘 Z=9.66..9.90, X=4.22..6.06，其南侧即敞开小熊单人床凹区！）
    box(g, 4.22, y, FV.Z_STAIR_S, W, y + H, FV.Z_BAY4_N, m.wallWhite);

    // === B1 实拍家具与陈设（逐帧对照 2327 00:02 ~ 00:52！） ===
    // 1) 东南敞开凹区：实木单人床 + 条纹床品 + 大白泰迪熊 (2327 00:06, 00:12, 00:14) + 黑白抽屉收纳柜
    box(g, 4.95, y, 10.12, 5.98, y + 0.34, 12.2, m.honeyWood);
    box(g, 4.95, y, 10.08, 5.98, y + 0.78, 10.18, m.honeyWood); // 床头板
    box(g, 4.98, y + 0.34, 10.18, 5.95, y + 0.52, 12.16, m.mattressCream);
    // 泰迪熊（身体+头+双耳+四肢）
    const bearX = 5.45;
    const bearZ = 10.48;
    const bearBody = new THREE.Mesh(new THREE.SphereGeometry(0.19, 14, 12), extra.teddyPlush);
    bearBody.position.set(bearX, y + 0.67, bearZ);
    g.add(bearBody);
    const bearHead = new THREE.Mesh(new THREE.SphereGeometry(0.15, 14, 12), extra.teddyPlush);
    bearHead.position.set(bearX, y + 0.92, bearZ + 0.03);
    g.add(bearHead);
    for (const side of [-1, 1]) {
      const ear = new THREE.Mesh(new THREE.SphereGeometry(0.055, 10, 10), extra.teddyPlush);
      ear.position.set(bearX + side * 0.12, y + 1.04, bearZ + 0.02);
      g.add(ear);
      const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.055, 0.24, 10), extra.teddyPlush);
      leg.rotation.x = Math.PI / 2;
      leg.position.set(bearX + side * 0.11, y + 0.58, bearZ + 0.2);
      g.add(leg);
    }
    box(g, 4.25, y, 12.35, 4.72, y + 1.28, 12.88, extra.applianceBlack); // 多层抽屉柜 (00:08)
    for (let dy = 0.12; dy <= 1.05; dy += 0.24) {
      box(g, 4.23, y + dy, 12.38, 4.26, y + dy + 0.18, 12.85, m.whiteDoor);
    }

    // 2) 南中段：双联白腿办公电脑桌 + 3台黑色显示器 + 机箱 + 转椅 + 西墙海景画 (f_0027, 00:04, 00:16, 00:18)
    box(g, 1.38, y + 0.72, 10.22, 3.52, y + 0.77, 11.02, extra.creamCab);
    for (const lx of [1.42, 2.45, 3.48]) {
      box(g, lx - 0.03, y, 10.25, lx + 0.03, y + 0.72, 10.31, m.whiteDoor);
      box(g, lx - 0.03, y, 10.93, lx + 0.03, y + 0.72, 10.99, m.whiteDoor);
    }
    for (const mx of [1.78, 2.48, 3.12]) {
      box(g, mx - 0.28, y + 0.86, 10.58, mx + 0.28, y + 1.22, 10.63, extra.screenDark);
      box(g, mx - 0.04, y + 0.77, 10.59, mx + 0.04, y + 0.88, 10.63, extra.darkAlum);
      box(g, mx - 0.2, y + 0.775, 10.75, mx + 0.2, y + 0.79, 10.9, extra.applianceBlack);
    }
    box(g, 1.52, y + 0.02, 10.4, 1.74, y + 0.44, 10.85, extra.applianceBlack); // PC 主机箱
    box(g, 0.01, y + 1.35, 8.2, 0.05, y + 1.98, 9.35, extra.goldFrame);
    box(g, 0.05, y + 1.4, 8.26, 0.065, y + 1.93, 9.29, extra.landscapeArt);

    // 3) 中北段：米白单人电动沙发躺椅 (00:24, 00:50) + 黑色移动挂衣架与行李箱 + 西墙书架 + 北端电视/健身瑜伽球 (00:38, 00:40)
    box(g, 2.42, y, 6.88, 3.22, y + 0.45, 7.68, extra.creamSofa);
    box(g, 2.42, y + 0.45, 6.88, 2.66, y + 0.96, 7.68, extra.creamSofa);
    box(g, 2.42, y + 0.35, 6.84, 3.2, y + 0.58, 6.96, extra.creamSofa);
    box(g, 2.42, y + 0.35, 7.6, 3.2, y + 0.58, 7.72, extra.creamSofa);
    // 移动挂衣架 + 行李箱
    box(g, 1.15, y + 1.42, 7.2, 1.2, y + 1.46, 8.45, extra.applianceBlack);
    box(g, 1.15, y, 7.22, 1.2, y + 1.44, 7.27, extra.applianceBlack);
    box(g, 1.15, y, 8.38, 1.2, y + 1.44, 8.43, extra.applianceBlack);
    box(g, 1.28, y, 7.45, 1.62, y + 0.56, 7.82, extra.applianceBlack);
    box(g, 1.3, y, 7.92, 1.6, y + 0.5, 8.25, extra.clothesBlue);
    // 西墙与北端白色多层储物书架 + 紫色瑜伽球 + 电视
    for (const sz of [1.5, 2.9, 4.3]) {
      box(g, 0.04, y, sz, 0.56, y + 1.85, sz + 1.2, m.whiteDoor);
      for (let sy = 0.45; sy <= 1.55; sy += 0.45) {
        box(g, 0.06, y + sy, sz + 0.04, 0.54, y + sy + 0.04, sz + 1.16, extra.slabGrey);
      }
    }
    const yogaBall = new THREE.Mesh(new THREE.SphereGeometry(0.32, 16, 14), extra.yogaPurple);
    yogaBall.position.set(1.35, y + 0.32, 2.65);
    g.add(yogaBall);
    box(g, 1.55, y, 0.18, 2.75, y + 0.55, 0.56, extra.darkWood);
    box(g, 1.7, y + 0.58, 0.28, 2.6, y + 1.15, 0.34, extra.screenDark);
    // 东北储藏间内货架与纸箱 (00:42-00:48)
    box(g, 5.45, y, 1.6, 6.02, y + 1.9, 3.65, extra.creamCab);
    box(g, 4.4, y, 1.65, 5.05, y + 0.52, 2.2, extra.terracottaPot);

    // B1 -> 1F 双跑逆时针楼梯
    addUStaircase(g, y, FV.Y_F1, m.stoneCoping, "f1", true);

    // B1 顶板（严格控制在 -0.24 .. -0.06，距离 1F 地面 0.00 留足 6cm 间距，绝不共面闪烁！楼梯井留空！）
    box(floorCeilings.b1, -ET, y + H, -ET, FV.X_MID_E, FV.Y_F1 - 0.06, FV.Z_OUT_S, m.ceilingWhite, false, false);
    box(floorCeilings.b1, FV.X_MID_E, y + H, FV.Z_NE_IN, W + ET, FV.Y_F1 - 0.06, FV.Z_STAIR_N, m.ceilingWhite, false, false);
    box(floorCeilings.b1, FV.X_MID_E, y + H, FV.Z_STAIR_S, W + ET, FV.Y_F1 - 0.06, FV.Z_EAST_S + ET, m.ceilingWhite, false, false);

    addLight(g, 2.1, y + H - 0.2, 12.0, 0.95);
    addLight(g, 2.2, y + H - 0.2, 7.2, 0.95);
    addLight(g, 2.0, y + H - 0.2, 2.2, 0.85);
  }

  // =========================================================================
  // LEVEL 1F — 一楼 + 内退厨房全套厨具 + 直拐进卫 + 南北双院 (y = 0.00, H = 2.96)
  // =========================================================================
  {
    const g = floorGroups.f1;
    const y = FV.Y_F1;
    const H = FV.H_F1;
    const yLiv = FV.Y_F1_LIVING;

    // 1F 结构底衬板（y - 0.055 .. y - 0.005，绝不触碰 y=0.00 地面；留空楼梯井与下沉客厅！）
    const f1Sub1 = box(g, 0, y - 0.055, 0, FV.X_MID_E, y - 0.005, FV.Z_BAY4_N, extra.slabGrey, false, false);
    const f1Sub2 = box(g, FV.X_MID_E, y - 0.055, FV.Z_NE_WALL_S, W, y - 0.005, FV.Z_STAIR_N, extra.slabGrey, false, false);
    const f1Sub3 = box(g, FV.X_MID_E, y - 0.055, FV.Z_BAY4_N, W, y - 0.005, FV.Z_EAST_S, extra.slabGrey, false, false);
    xrayExemptObjects.push(f1Sub1, f1Sub2, f1Sub3);

    // 1F 地面（严格互不重叠！）
    addFloorPlane("f1", 0, 0, FV.X_MID_W, 2.56, y, m.beigeStraightFloor); // 内退封闭厨房地面 (Z: 0..2.56)
    addFloorPlane("f1", 0, 2.56, FV.X_MID_E, FV.Z_BAY4_N, y, m.beigeDiagFloor); // 敞开餐边区 + 餐厅地面 (含厨房门前 1.06m 宽右拐通道！)
    addFloorPlane("f1", FV.X_MID_W, FV.Z_NE_WALL_S, FV.X_MID_E, 2.56, y, m.beigeStraightFloor); // 后门厅西侧衔接带
    addFloorPlane("f1", FV.X_MID_E, FV.Z_NE_WALL_S, W, FV.Z_STAIR_N, y, m.beigeStraightFloor); // 后门厅 + 1F卫生间
    addFloorPlane("f1", FV.X_MID_E, FV.Z_BAY4_N, W, FV.Z_EAST_S, y, m.beigeDiagFloor); // 南门厅
    addMarbleBorderRect(g, 0.78, 0.78, 3.12, 2.34, y, 0.07); // 厨房波打线 (f_0052, f_0054)
    addMarbleBorderRect(g, 0.86, 3.05, 3.72, 5.62, y, 0.1); // 餐边敞开区波打线 (2327 02:42, 2328 f_0075)
    addMarbleBorderRect(g, 0.55, 6.2, 3.72, 9.45, y, 0.1); // 餐厅波打线
    addMarbleBorderRect(g, 4.32, 1.74, 5.44, 3.48, y, 0.08); // 后门厅波打线 (2327 01:51 实拍！)

    // 下沉客厅地坪 (y = -0.18) + 西侧白立柱矮栏杆 + 东侧两级弧形木踏步（还原 2327 01:20, 01:28！）
    const livBase = box(g, 0, yLiv - 0.08, FV.Z_BAY4_N, FV.X_MID_E, yLiv - 0.004, FV.Z_SOUTH, extra.slabGrey, false, true);
    xrayExemptObjects.push(livBase);
    addFloorPlane("f1", 0, FV.Z_BAY4_N, FV.X_MID_E, FV.Z_SOUTH, yLiv, m.beigeDiagFloor);
    addMarbleBorderRect(g, 0.95, 10.35, 3.45, 13.85, yLiv, 0.1);
    // 东侧两级下沉木踏步 (X: 2.82..4.18)
    box(g, 2.82, yLiv, 9.88, 4.18, y - 0.09, 10.22, extra.darkWood, false, true);
    box(g, 2.82, y - 0.09, 9.82, 4.18, y - 0.002, 10.0, extra.darkWood, false, true);
    // 西侧客餐厅之间白色雕花矮护栏 + 实木压顶 (X: 0..2.82, Z=9.86)
    box(g, 0, yLiv, 9.8, 2.82, y + 0.04, 9.94, m.wallWhite);
    box(g, 0, y + 0.78, 9.81, 2.84, y + 0.84, 9.93, extra.darkWood);
    for (let rx = 0.16; rx <= 2.74; rx += 0.2) {
      box(g, rx - 0.016, y + 0.04, 9.85, rx + 0.016, y + 0.78, 9.89, m.whiteDoor);
    }

    // === 1F 外墙（含北侧厨房三扇真窗 + 后门及门顶亮窗！） ===
    box(g, -ET, yLiv, -ET, 0, y + H, FV.Z_OUT_S, m.exteriorBrick); // 西外墙
    // 1F 厨房北外墙：精准开出水槽正上方三扇深灰铝合金大窗（外带石材窗套，直望北后院！f_0050, f_0054！）
    addWindowWallZ(g, 0, FV.X_MID_E, y, y + H, -ET, 0, 0.95, 2.95, y + 0.94, y + 2.3, m.exteriorBrick, 3, "north");
    box(g, FV.X_MID_W, y, 0, FV.X_MID_E, y + H, FV.Z_NE_WALL_S, m.exteriorBrick);

    // 1F 后门厅北外墙 (Z=1.26..1.50)：贴红福字深红棕后院门 + 门上方双格玻璃亮窗（2327 02:06, 02:12！）
    box(g, FV.X_MID_E, y, FV.Z_NE_IN, 4.55, y + H, FV.Z_NE_WALL_S, m.exteriorBrick);
    box(g, 5.55, y, FV.Z_NE_IN, W + ET, y + H, FV.Z_NE_WALL_S, m.exteriorBrick);
    addWindowWallZ(g, 4.55, 5.55, y + 2.14, y + H, FV.Z_NE_IN, FV.Z_NE_WALL_S, 4.58, 5.52, y + 2.18, y + 2.62, m.exteriorBrick, 2, "north");
    addSwingDoor(g, "f1-back-door", "1楼北向后院门", "f1", 4.56, y, 1.38, 0.96, 2.12, "x", 0, -1.25, false, extra.mahogany);
    // 后门红底“福”字菱形贴
    const fu = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.22, 0.06), extra.fuRed);
    fu.position.set(5.04, y + 1.32, 1.41);
    fu.rotation.z = Math.PI / 4;
    g.add(fu);

    // 东外墙 (Z=1.26 .. 12.96)
    box(g, W, y, FV.Z_NE_IN, W + ET, y + H, FV.Z_EAST_S + ET, m.exteriorBrick);

    // 南门厅（五福临门）南外墙 (Z=12.96)
    box(g, FV.X_MID_W, y, FV.Z_EAST_S, 4.48, y + H, FV.Z_EAST_S + ET, extra.brownStone);
    box(g, 5.68, y, FV.Z_EAST_S, W + ET, y + H, FV.Z_EAST_S + ET, extra.brownStone);
    box(g, 4.35, y + 2.48, FV.Z_EAST_S, 5.85, y + 3.08, FV.Z_EAST_S + 0.38, extra.brownStone);
    const plaque = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.25, 0.04), extra.plaque);
    plaque.position.set(5.08, y + 2.38, FV.Z_EAST_S + 0.3);
    g.add(plaque);
    box(g, 4.48, y, FV.Z_EAST_S + 0.08, 5.68, y + 2.24, FV.Z_EAST_S + 0.15, extra.mahogany);
    const entryGlass = new THREE.Mesh(new THREE.BoxGeometry(0.76, 1.86, 0.09), m.sunroomGlass);
    entryGlass.position.set(5.16, y + 1.06, FV.Z_EAST_S + 0.12);
    g.add(entryGlass);
    box(g, FV.X_MID_W, yLiv, FV.Z_EAST_S, FV.X_MID_E, y + H, FV.Z_OUT_S, extra.brownStone);

    // 客厅南外墙 + 八角凸飘窗
    box(g, 0, yLiv, FV.Z_SOUTH, 0.48, y + H, FV.Z_OUT_S, extra.brownStone);
    box(g, 3.48, yLiv, FV.Z_SOUTH, FV.X_MID_E, y + H, FV.Z_OUT_S, extra.brownStone);
    box(g, 0.45, yLiv, FV.Z_SOUTH, 3.52, yLiv + 0.48, 15.3, extra.brownStone);
    box(g, 0.42, y + 2.48, FV.Z_SOUTH, 3.55, y + 2.74, 15.36, extra.brownStone);
    const bayGlass = new THREE.Mesh(new THREE.BoxGeometry(2.96, 2.15, 0.04), m.windowGlass);
    bayGlass.position.set(1.98, y + 1.38, 15.24);
    g.add(bayGlass);

    // === 1F 室内真实隔墙与门洞：厨房更深内退至 Z=2.56，与 Z=3.68 卫生间墙之间留出 1.06m 宽敞右拐通道（还原 2327 01:51 实拍！） ===
    // 1) 内退封闭厨房东隔墙 (X=3.84..3.96, Z=1.50..2.62) + 南隔断 (Z=2.50..2.62)：四扇白框透明玻璃推拉门
    box(g, 3.84, y, FV.Z_NE_WALL_S, FV.X_MID_W, y + H, 2.62, extra.warmWall);
    box(g, 0, y, 2.5, 0.72, y + H, 2.62, extra.warmWall);
    box(g, 3.72, y, 2.5, 3.86, y + H, 2.62, extra.warmWall);
    box(g, 0.72, y + 2.28, 2.5, 3.72, y + H, 2.62, extra.warmWall);
    // 固定左右两扇白框玻璃门 + 中间可推拉白框玻璃门
    for (const fx of [1.1, 3.34]) {
      box(g, fx - 0.38, y, 2.54, fx + 0.38, y + 0.06, 2.59, m.whiteDoor);
      box(g, fx - 0.38, y + 2.2, 2.54, fx + 0.38, y + 2.26, 2.59, m.whiteDoor);
      box(g, fx - 0.38, y, 2.54, fx - 0.32, y + 2.26, 2.59, m.whiteDoor);
      box(g, fx + 0.32, y, 2.54, fx + 0.38, y + 2.26, 2.59, m.whiteDoor);
      box(g, fx - 0.35, y + 1.1, 2.54, fx + 0.35, y + 1.14, 2.59, m.whiteDoor);
      const fg = new THREE.Mesh(new THREE.BoxGeometry(0.66, 2.16, 0.02), m.windowGlass);
      fg.position.set(fx, y + 1.13, 2.565);
      g.add(fg);
    }
    const kSlidePivot = new THREE.Group();
    kSlidePivot.position.set(0.76, y + 0.01, 2.58);
    const kSlideLeaf = new THREE.Mesh(new THREE.BoxGeometry(0.8, 2.22, 0.03), m.sunroomGlass);
    kSlideLeaf.position.set(0.4, 1.11, 0);
    kSlideLeaf.userData.doorId = "f1-kitchen-door";
    kSlidePivot.add(kSlideLeaf);
    doorClickTargets.push(kSlideLeaf);
    g.add(kSlidePivot);
    doors.push({
      id: "f1-kitchen-door",
      label: "1楼厨房玻璃推拉门",
      pivot: kSlidePivot,
      type: "slide",
      slideAxis: "x",
      floorId: "f1",
      open: true,
      closedVal: 1.5,
      openVal: 0.76,
      currentVal: 0.76,
      worldPos: new THREE.Vector3(2.22, y + 1.1, 2.58),
    });

    // 2) 餐厅东北独立方柱 (X=3.94..4.22, Z=5.74..6.02) + 1F卫生间西墙（Z=3.68..5.76，挂三幅金框花卉油画 + 黑色踢脚取暖器！f_0050！）
    // 关键实拍还原：厨房南玻璃门(Z=2.62) 与 卫生间北墙(Z=3.68) 之间拥有足足 1.06m 宽敞东西向走廊（2327 01:51 实拍！）
    box(g, 3.94, y, 5.74, 4.22, y + H, 6.02, extra.warmWall);
    box(g, 4.08, y, 3.68, 4.22, y + H, 5.76, extra.warmWall);
    for (const pz of [4.08, 4.68, 5.28]) {
      box(g, 4.04, y + 1.32, pz - 0.22, 4.08, y + 1.82, pz + 0.22, extra.goldFrame);
      box(g, 4.03, y + 1.37, pz - 0.17, 4.045, y + 1.77, pz + 0.17, extra.flowerPink);
    }
    box(g, 3.92, y + 0.02, 4.18, 4.06, y + 0.18, 5.38, extra.applianceBlack); // 黑色踢脚电暖器 (f_0050)

    // 3) 1F 卫生间北门墙 (Z=3.68..3.82, X=4.08..6.06) + 向卫生间内部平开的白色玻璃芯门（还原 f_0081，绝不外翻挡道！） + 南墙
    box(g, 4.08, y, 3.68, 4.34, y + H, 3.82, extra.warmWall);
    box(g, 5.12, y, 3.68, W, y + H, 3.82, extra.warmWall);
    box(g, 4.34, y + 2.12, 3.68, 5.12, y + H, 3.82, extra.warmWall);
    addSwingDoor(g, "f1-bath-door", "1楼卫生间门", "f1", 4.35, y, 3.8, 0.74, 2.1, "x", 0, -1.48, true, m.whiteDoor, true);
    box(g, 4.2, y, FV.Z_BAY2_S, W, y + H, FV.Z_STAIR_N, extra.warmWall);

    // 4) 南门厅正北彩绘雕花艺术玻璃屏风（东西向摆放在 Z=9.78，正对着南侧“五福临门”入户大门！f_0045, f_0085, v2328/f_0053！）
    //    而南门厅西侧 (X=3.96..4.20, Z=10.02..12.80) 为敞开大门洞直通下沉客厅！
    box(g, 3.94, y, FV.Z_STAIR_S, 4.24, y + H, 10.02, extra.warmWall); // 门厅西北独立方柱
    box(g, FV.X_MID_W, y + 2.38, 10.02, FV.X_MID_E, y + H, FV.Z_EAST_S, extra.warmWall); // 门厅通客厅门洞顶过梁
    // 屏风矮墙基座 + 深色石材台面 + 顶部过梁 + 右侧墙垛 (全部沿东西向 Z=9.68..9.88，正对五福临门入户门！)
    box(g, 4.24, y, 9.68, 5.74, y + 0.44, 9.88, extra.warmWall);
    box(g, 4.24, y + 0.44, 9.66, 5.74, y + 0.48, 9.91, m.emperadorBorder);
    box(g, 4.24, y + 2.42, 9.68, W, y + H, 9.88, extra.warmWall);
    box(g, 5.72, y, 9.68, W, y + 2.42, 9.88, extra.warmWall);
    const artScreen = new THREE.Mesh(new THREE.BoxGeometry(1.48, 1.94, 0.06), extra.stainedScreen);
    artScreen.position.set(4.98, y + 1.45, 9.78);
    g.add(artScreen);

    // === 1F 内退厨房全套真实厨具与吊柜（逐帧对照 f_0052, f_0054 & 2327 01:46, 01:48，适配 Z=0..2.50 内退深度！） ===
    // U 型白色模压下柜 + 白色石英石台面 (西台 + 北水槽台 + 东电器台)
    box(g, 0.02, y, 0.02, 0.64, y + 0.84, 2.46, extra.creamCab); // 西下柜
    box(g, 0.02, y + 0.84, 0.02, 0.66, y + 0.88, 2.48, extra.quartzTop);
    box(g, 0.64, y, 0.02, 3.84, y + 0.84, 0.64, extra.creamCab); // 北水槽下柜
    box(g, 0.64, y + 0.84, 0.02, 3.84, y + 0.88, 0.66, extra.quartzTop);
    box(g, 3.24, y, 0.64, 3.84, y + 0.84, 2.46, extra.creamCab); // 东电器下柜 (01:48)
    box(g, 3.22, y + 0.84, 0.64, 3.84, y + 0.88, 2.48, extra.quartzTop);
    // 橱柜抽屉拉手细节
    for (let dz = 0.82; dz <= 2.25; dz += 0.56) {
      for (const hy of [0.25, 0.52, 0.74]) {
        box(g, 0.64, y + hy, dz - 0.08, 0.67, y + hy + 0.025, dz + 0.08, m.stainlessSteel);
      }
    }
    // 西墙黑色钢化玻璃双眼燃气灶 + 铁炒锅 + 黑色斜吸式抽油烟机 + 白色四门吊柜 (f_0054！)
    box(g, 0.14, y + 0.88, 1.25, 0.56, y + 0.905, 2.02, extra.applianceBlack); // 燃气灶面板
    for (const bz of [1.46, 1.82]) {
      const burner = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.1, 0.03, 14), m.stainlessSteel);
      burner.position.set(0.35, y + 0.915, bz);
      g.add(burner);
    }
    const wok = new THREE.Mesh(new THREE.SphereGeometry(0.17, 14, 10, 0, Math.PI * 2, Math.PI * 0.5, Math.PI * 0.5), extra.darkAlum);
    wok.position.set(0.35, y + 1.04, 1.82);
    g.add(wok);
    // 斜吸式黑色抽油烟机
    const hood = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.52, 0.84), extra.applianceBlack);
    hood.position.set(0.24, y + 1.56, 1.64);
    hood.rotation.z = 0.28;
    g.add(hood);
    box(g, 0.02, y + 1.72, 0.04, 0.38, y + 2.38, 2.46, extra.creamCab); // 西墙整排白色吊柜
    // 北墙左右玻璃门转角吊柜（避开中间 0.95..2.95 北大窗！f_0054 & 01:48）
    box(g, 0.38, y + 1.55, 0.02, 0.92, y + 2.38, 0.38, extra.creamCab);
    box(g, 2.98, y + 1.55, 0.02, 3.84, y + 2.38, 0.38, extra.creamCab);
    box(g, 3.46, y + 1.55, 0.38, 3.84, y + 2.38, 2.46, extra.creamCab); // 东墙吊柜与高柜
    // 北台面不锈钢双槽洗菜盆 + 高弯鹅颈水龙头 + 绿色砧板刀架调味瓶 (f_0054！)
    box(g, 1.48, y + 0.85, 0.14, 2.36, y + 0.89, 0.54, m.stainlessSteel);
    box(g, 1.53, y + 0.72, 0.18, 1.9, y + 0.87, 0.5, extra.darkAlum);
    box(g, 1.95, y + 0.72, 0.18, 2.31, y + 0.87, 0.5, extra.darkAlum);
    const faucetStem = new THREE.Mesh(new THREE.CylinderGeometry(0.016, 0.02, 0.28, 10), m.stainlessSteel);
    faucetStem.position.set(1.92, y + 1.02, 0.13);
    g.add(faucetStem);
    box(g, 1.9, y + 1.14, 0.13, 1.94, y + 1.17, 0.29, m.stainlessSteel);
    box(g, 1.05, y + 0.88, 0.12, 1.32, y + 1.12, 0.2, extra.greenAccent); // 绿色菜板架 (f_0054)
    // 东台面真实小家电：黑色微波炉 + 电饭煲 + 电水壶 + 红色保温壶 (01:48！)
    box(g, 3.34, y + 0.88, 1.58, 3.78, y + 1.18, 2.12, extra.applianceBlack); // 黑色微波炉
    const riceCooker = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.14, 0.22, 14), extra.fridgeWhite);
    riceCooker.position.set(3.52, y + 0.99, 1.24);
    g.add(riceCooker);
    const kettle = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.11, 0.22, 12), extra.applianceBlack);
    kettle.position.set(3.52, y + 0.99, 0.95);
    g.add(kettle);
    const thermos = new THREE.Mesh(new THREE.CylinderGeometry(0.065, 0.075, 0.3, 12), extra.fuRed);
    thermos.position.set(3.45, y + 1.03, 0.74);
    g.add(thermos);

    // === 1F 敞开餐边区、后门厅、1F卫生间、餐厅、客厅真实家具 ===
    // 1) 敞开餐边区西墙：白色双开门大冰箱(紧贴厨房南墙 Z=2.70..3.64) + 白色四门餐边柜与玻璃吊柜 (Z=3.74..5.56！f_0082！)
    box(g, 0.04, y, 2.7, 0.72, y + 1.86, 3.64, extra.fridgeWhite);
    box(g, 0.71, y + 0.9, 3.16, 0.74, y + 1.55, 3.19, m.stainlessSteel); // 双门冰箱分缝与拉手
    box(g, 0.04, y, 3.74, 0.62, y + 0.88, 5.56, extra.creamCab); // 餐边四门下柜
    box(g, 0.04, y + 0.88, 3.74, 0.64, y + 0.91, 5.56, extra.quartzTop);
    box(g, 0.04, y + 1.56, 3.74, 0.38, y + 2.36, 5.56, extra.creamCab); // 餐边玻璃格子吊柜
    for (let gz = 3.96; gz <= 5.36; gz += 0.44) {
      box(g, 0.37, y + 1.64, gz - 0.14, 0.395, y + 2.26, gz + 0.14, m.windowGlass);
    }

    // 2) 后门厅东墙：顶天立地四门白色储物高柜（Z=1.54..3.62，正对厨房门前宽敞走廊！还原 2327 01:51 实拍！）
    box(g, 5.58, y, 1.54, 6.04, y + 2.42, 3.62, extra.creamCab);

    // 3) 1F 卫生间内部：东南角弧形玻璃淋浴房 + 西南欧式白雕花浴室柜与大镜 + 东墙坐便器（f_0062, f_0080, f_0081！）
    box(g, 5.14, y, 4.86, 6.04, y + 0.08, 5.74, m.stoneCoping); // 淋浴挡水基座
    const shGlassW = new THREE.Mesh(new THREE.BoxGeometry(0.03, 1.98, 0.86), m.sunroomGlass);
    shGlassW.position.set(5.16, y + 1.05, 5.3);
    g.add(shGlassW);
    const shGlassN = new THREE.Mesh(new THREE.BoxGeometry(0.88, 1.98, 0.03), m.sunroomGlass);
    shGlassN.position.set(5.6, y + 1.05, 4.88);
    g.add(shGlassN);
    box(g, 4.26, y, 5.14, 5.04, y + 0.84, 5.72, extra.creamCab); // 欧式浴室柜
    box(g, 4.34, y + 1.02, 5.68, 4.98, y + 1.86, 5.73, extra.mirrorGlass); // 雕花梳妆镜
    box(g, 5.44, y, 4.02, 6.0, y + 0.44, 4.48, m.ceramicWhite); // 东墙马桶（留空西侧供门内开！还原 f_0080！）
    box(g, 5.82, y + 0.44, 4.04, 6.02, y + 0.82, 4.46, m.ceramicWhite);

    // 4) 1F 餐厅：欧式米白长方形六人餐桌椅 + 桌面插花瓶 + 西实墙菱格装饰镜（移除此前餐桌南侧悬空如电视般的误放镜面！v2328/f_0056, f_0068！）
    box(g, 1.25, y + 0.74, 7.05, 2.55, y + 0.8, 8.55, extra.creamCab); // 白色长餐桌面
    for (const [lx, lz] of [
      [1.33, 7.13],
      [2.47, 7.13],
      [1.33, 8.47],
      [2.47, 8.47],
    ]) {
      box(g, lx - 0.045, y, lz - 0.045, lx + 0.045, y + 0.74, lz + 0.045, extra.creamCab);
    }
    for (const cz of [7.38, 8.18]) {
      for (const [cx, bx] of [
        [1.02, 0.88],
        [2.78, 2.92],
      ]) {
        box(g, cx - 0.18, y + 0.44, cz - 0.18, cx + 0.18, y + 0.49, cz + 0.18, extra.creamCab);
        box(g, bx - 0.03, y + 0.45, cz - 0.17, bx + 0.03, y + 0.96, cz + 0.17, extra.creamCab);
      }
    }
    // 餐桌中央插花花瓶（还原 v2328/f_0068）
    const vase = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.05, 0.18, 12), m.windowGlass);
    vase.position.set(1.9, y + 0.89, 7.8);
    g.add(vase);
    const bouquet = new THREE.Mesh(new THREE.DodecahedronGeometry(0.13, 1), extra.flowerPink);
    bouquet.position.set(1.9, y + 1.03, 7.8);
    g.add(bouquet);
    // 西侧实墙平贴浅亮色菱格装饰镜（X=0.01..0.04，紧贴西墙绝不悬空，绝不像电视！）
    box(g, 0.01, y + 1.14, 7.0, 0.038, y + 1.94, 8.6, extra.diamondMirror);
    const dinChand = new THREE.Mesh(new THREE.OctahedronGeometry(0.24, 1), extra.crystal);
    dinChand.position.set(1.9, y + H - 0.48, 7.8);
    g.add(dinChand);

    // 5) 1F 客厅：西墙实木沙发榻(蓝白靠垫) + 西南角按摩椅 + 飘窗单人皮沙发 + 东侧中式深木茶椅组 + 南门厅整墙鞋柜（2328 01:01-01:03！）
    box(g, 0.08, yLiv, 10.95, 0.95, yLiv + 0.44, 13.45, extra.darkWood);
    box(g, 0.08, yLiv + 0.44, 10.95, 0.22, yLiv + 0.92, 13.45, extra.darkWood);
    box(g, 0.22, yLiv + 0.44, 11.05, 0.9, yLiv + 0.56, 13.35, extra.clothesBlue);
    box(g, 0.01, y + 1.25, 11.4, 0.05, y + 1.95, 12.95, extra.goldFrame);
    box(g, 0.05, y + 1.3, 11.46, 0.065, y + 1.9, 12.89, extra.landscapeArt);
    // 西南角浅棕按摩椅
    box(g, 0.15, yLiv, 13.6, 0.92, yLiv + 0.92, 14.32, extra.tanLeather);
    // 飘窗东南角米白单人皮沙发（已移除东侧标红框的两个深色茶椅木块！）
    box(g, 3.05, yLiv, 13.45, 3.85, yLiv + 0.85, 14.28, extra.creamSofa);
    const chand = new THREE.Mesh(new THREE.OctahedronGeometry(0.3, 1), extra.crystal);
    chand.position.set(2.0, y + H - 0.55, 12.2);
    g.add(chand);
    // 南门厅整墙白色进门鞋柜（还原《进门鞋柜立面图》与 2327 01:14！）
    box(g, 5.6, y, 10.0, 6.04, y + 2.35, 12.75, extra.creamCab);

    // 1F -> 2F 逆时针三跑回字中空实木楼梯
    addUStaircase(g, y, FV.Y_F2, extra.darkWood, "f2", false);

    // *** 关键闪烁修复：1F 顶板严格控制在 2.96 .. 3.04（比 2F 地面 y=3.10 低整整 6cm！彻底根除二楼共面闪烁！） ***
    box(floorCeilings.f1, -ET, y + H, -ET, FV.X_MID_E, FV.Y_F2 - 0.06, FV.Z_OUT_S, m.ceilingWhite, false, false);
    box(floorCeilings.f1, FV.X_MID_E, y + H, FV.Z_NE_IN, W + ET, FV.Y_F2 - 0.06, FV.Z_STAIR_N, m.ceilingWhite, false, false);
    box(floorCeilings.f1, FV.X_MID_E, y + H, FV.Z_STAIR_S, W + ET, FV.Y_F2 - 0.06, FV.Z_EAST_S + ET, m.ceilingWhite, false, false);

    // 1F 外墙环绕石材腰线
    box(g, -ET - 0.06, y + H - 0.04, -ET - 0.06, W + ET + 0.06, y + H + 0.12, -ET + 0.02, m.stoneCoping);
    box(g, -ET - 0.06, y + H - 0.04, FV.Z_OUT_S - 0.02, FV.X_MID_E + 0.06, y + H + 0.12, FV.Z_OUT_S + 0.06, m.stoneCoping);
    box(g, FV.X_MID_E, y + H - 0.04, FV.Z_EAST_S + ET - 0.02, W + ET + 0.06, y + H + 0.12, FV.Z_EAST_S + ET + 0.06, m.stoneCoping);
    box(g, -ET - 0.06, y + H - 0.04, -ET, -ET + 0.02, y + H + 0.12, FV.Z_OUT_S, m.stoneCoping);
    box(g, W + ET - 0.02, y + H - 0.04, FV.Z_NE_IN, W + ET + 0.06, y + H + 0.12, FV.Z_EAST_S + ET, m.stoneCoping);

    // === 南向入户前院 ===
    const fyY = -0.44;
    const frontGround = box(g, -0.85, fyY - 0.24, FV.Z_EAST_S, W + 0.85, fyY, FV.Z_FRONTYARD_S, extra.frontYardTile, false, true);
    frontGround.userData.floorId = "f1";
    floorMeshes.push(frontGround);
    floorMeshesByFloor.f1.push(frontGround);
    xrayExemptObjects.push(frontGround);
    for (let s = 0; s < 3; s++) {
      box(
        g,
        4.22,
        fyY + (2 - s) * 0.145,
        FV.Z_EAST_S + 0.18 + s * 0.36,
        5.98,
        fyY + (3 - s) * 0.145,
        FV.Z_EAST_S + 0.56 + s * 0.36,
        extra.greyStone,
      );
    }
    box(g, 0.12, fyY, FV.Z_OUT_S, 3.95, fyY + 0.6, 15.55, extra.brownStone);
    for (const [px, pz, pMat, fMat] of [
      [0.7, 15.35, extra.terracottaPot, extra.foliageGreen],
      [1.45, 15.38, extra.bluePot, extra.flowerRed],
      [2.25, 15.35, extra.terracottaPot, extra.foliageGreen],
      [3.05, 15.38, extra.bluePot, extra.flowerPink],
      [3.68, 15.72, extra.darkFence, extra.flowerPink],
    ] as const) {
      const pot = new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.11, 0.28, 12), pMat);
      pot.position.set(px, fyY + 0.72, pz);
      g.add(pot);
      const bush = new THREE.Mesh(new THREE.DodecahedronGeometry(0.24, 1), fMat);
      bush.position.set(px, fyY + 0.98, pz);
      g.add(bush);
    }
    box(g, 5.72, fyY, 14.8, 6.72, fyY + 0.25, 18.8, extra.soilDark);
    for (let hz = 15.15; hz <= 18.45; hz += 0.65) {
      const shrub = new THREE.Mesh(
        new THREE.DodecahedronGeometry(0.42, 1),
        hz < 17.0 ? extra.foliagePurple : extra.foliageGreen,
      );
      shrub.position.set(6.2, fyY + 0.56, hz);
      g.add(shrub);
    }
    box(g, -0.85, fyY, FV.Z_OUT_S, -0.68, fyY + 1.1, 19.22, extra.darkFence);
    box(g, W + 0.68, fyY, FV.Z_EAST_S, W + 0.85, fyY + 1.1, 19.22, extra.darkFence);

    // === 北向后院花园 ===
    const byY = -0.52;
    const backGround = box(g, -0.85, byY - 0.24, FV.Z_BACKYARD_N, W + 0.85, byY, 0.0, extra.backYardTile, false, true);
    backGround.userData.floorId = "f1";
    floorMeshes.push(backGround);
    floorMeshesByFloor.f1.push(backGround);
    xrayExemptObjects.push(backGround);
    for (let s = 0; s < 4; s++) {
      box(
        g,
        4.38,
        byY + (3 - s) * 0.13,
        1.02 - s * 0.34,
        5.58,
        byY + (4 - s) * 0.13,
        1.34 - s * 0.34,
        extra.greyStone,
      );
    }
    box(g, 4.18, byY, -0.05, 4.38, byY + 0.44, 1.34, extra.redGranite);
    box(g, 5.58, byY, -0.05, 5.78, byY + 0.44, 1.34, extra.redGranite);
    box(g, 5.52, byY, -2.4, 6.62, byY + 1.88, -0.45, extra.whiteSlat);
    for (const side of [-1, 1]) {
      const sr = new THREE.Mesh(new THREE.BoxGeometry(0.74, 0.06, 2.1), extra.darkFence);
      sr.position.set(6.07 + side * 0.3, byY + 2.08, -1.42);
      sr.rotation.z = -side * 0.56;
      g.add(sr);
    }
    box(g, -0.62, byY, -2.35, 1.5, byY + 1.82, -0.18, extra.darkLattice);
    const pavR = new THREE.Mesh(new THREE.BoxGeometry(2.3, 0.08, 2.35), extra.darkFence);
    pavR.position.set(0.44, byY + 1.98, -1.26);
    pavR.rotation.x = -0.16;
    g.add(pavR);
    box(g, 1.58, byY, -0.78, 1.98, byY + 0.62, -0.35, extra.tealBin);
    for (const px of [0.55, 2.3, 4.05, 5.65]) {
      box(g, px, byY, -3.75, px + 0.12, byY + 2.3, -3.63, extra.darkWood);
    }
    box(g, 0.35, byY + 2.25, -3.82, 5.9, byY + 2.38, -3.56, extra.darkWood);
    for (let gx = 0.2; gx <= 5.8; gx += 0.75) {
      const bush = new THREE.Mesh(
        new THREE.DodecahedronGeometry(0.38, 1),
        gx % 1.5 < 0.75 ? extra.foliageGreen : extra.flowerRed,
      );
      bush.position.set(gx, byY + 0.52, -3.9);
      g.add(bush);
    }
    box(g, -0.85, byY, -4.28, W + 0.85, byY + 1.15, -4.16, extra.darkFence);
    box(g, -0.85, byY, -4.28, -0.68, byY + 1.15, 0, extra.darkFence);
    box(g, W + 0.68, byY, -4.28, W + 0.85, byY + 1.15, 1.3, extra.darkFence);

    box(g, -0.85, FV.Y_B1 - 0.2, -4.28, -ET, fyY, 19.22, extra.slabGrey, false, true);
    box(g, W + ET, FV.Y_B1 - 0.2, -4.28, W + 0.85, fyY, 19.22, extra.slabGrey, false, true);

    addLight(g, 2.0, y + H - 0.25, 12.2, 1.05);
    addLight(g, 2.0, y + H - 0.25, 7.2, 0.95);
    addLight(g, 2.0, y + H - 0.25, 1.8, 0.95);
  }

  // =========================================================================
  // LEVEL 2F — 二楼 (y = 3.10, H = 2.86, 彻底修复闪烁 + 走道山水画实墙 + 衣帽间连通南主卧 + 北立面双真窗！)
  // =========================================================================
  {
    const g = floorGroups.f2;
    const y = FV.Y_F2;
    const H = FV.H_F2;

    // 2F 结构底衬板（3.045 .. 3.095，与地面 y=3.10 严格错开 5mm，留空楼梯井，零 Z-fighting！）
    const f2Sub1 = box(g, 0, y - 0.055, 0, FV.X_MID_E, y - 0.005, FV.Z_SOUTH, extra.slabGrey, false, false);
    const f2Sub2 = box(g, FV.X_MID_E, y - 0.055, 0, W, y - 0.005, FV.Z_STAIR_N, extra.slabGrey, false, false);
    const f2Sub3 = box(g, FV.X_MID_E, y - 0.055, FV.Z_STAIR_S, W, y - 0.005, FV.Z_SOUTH, extra.slabGrey, false, false);
    xrayExemptObjects.push(f2Sub1, f2Sub2, f2Sub3);

    // 2F 地面（严格互不重叠，留空楼梯井 X:4.20..6.06, Z:6.00..9.66！）
    addFloorPlane("f2", 0, 0, FV.X_MID_E, FV.Z_SOUTH, y, extra.hardwood);
    addFloorPlane("f2", FV.X_MID_E, 0, W, FV.Z_STAIR_N, y, m.beigeStraightFloor);
    addFloorPlane("f2", FV.X_MID_E, FV.Z_STAIR_S, W, FV.Z_SOUTH, y, m.beigeStraightFloor);

    // === 2F 外墙（含北侧北主卧三扇大窗 + 北卫淋浴窗 + 南主卧三扇大窗 + 南阳台门！） ===
    box(g, -ET, y, -ET, 0, y + H, FV.Z_OUT_S, m.exteriorBrick);
    box(g, W, y, -ET, W + ET, y + H, FV.Z_EAST_S + ET, m.exteriorBrick);

    // 2F 北外墙西跨：北主卧三扇深灰铝合金大窗 + 石材窗套 + 蓝白拼色大窗帘（还原 2327 03:06, 03:12, 二层敲墙尺寸图！）
    addWindowWallZ(g, 0, FV.X_MID_E, y, y + H, -ET, 0, 0.78, 3.18, y + 0.74, y + 2.34, m.exteriorBrick, 3, "north");
    box(g, 0.42, y + 0.08, 0.04, 1.05, y + 2.52, 0.12, extra.blueCheckCurtain);
    box(g, 2.9, y + 0.08, 0.04, 3.55, y + 2.52, 0.12, extra.blueCheckCurtain);

    // 2F 北外墙东跨：2F 北卫生间淋浴区北向采光窗 + 石材窗套（还原 2327 03:22, 03:24, 03:26！）
    addWindowWallZ(g, FV.X_MID_E, W + ET, y, y + H, -ET, 0, 4.72, 5.56, y + 1.02, y + 2.24, m.exteriorBrick, 2, "north");

    // 2F 南主卧南外墙：三扇大窗 + 石材窗套 + 紫白窗帘（还原 2楼外景.png & 2327 03:46！）
    addWindowWallZ(g, 0, FV.X_MID_E, y, y + H, FV.Z_SOUTH, FV.Z_OUT_S, 0.75, 3.2, y + 0.72, y + 2.35, m.exteriorBrick, 3, "south");
    box(g, 0.35, y + 0.1, FV.Z_SOUTH - 0.1, 0.85, y + 2.48, FV.Z_SOUTH - 0.03, extra.purpleCurtain);
    box(g, 3.1, y + 0.1, FV.Z_SOUTH - 0.1, 3.6, y + 2.48, FV.Z_SOUTH - 0.03, extra.purpleCurtain);

    // 2F 南主卫南墙 (Z=12.96) + 窄高玻璃门 + 1260mm 深南铁艺小阳台（还原 2楼外景.png & 2327 04:08！）
    addWindowWallZ(
      g,
      FV.X_MID_E,
      W + ET,
      y,
      y + H,
      FV.Z_EAST_S,
      FV.Z_TERR_N,
      4.78,
      5.46,
      y + 0.04,
      y + 2.32,
      m.exteriorBrick,
      1,
      "south",
    );
    box(g, FV.X_MID_E, y + 0.96, FV.Z_SOUTH + 0.06, W + 0.1, y + 1.01, FV.Z_SOUTH + 0.11, m.wroughtIron);
    for (let rx = 4.28; rx <= 6.02; rx += 0.16) {
      box(g, rx, y, FV.Z_SOUTH + 0.07, rx + 0.02, y + 0.97, FV.Z_SOUTH + 0.1, m.wroughtIron);
    }
    box(g, W + 0.05, y + 0.96, FV.Z_TERR_N, W + 0.1, y + 1.01, FV.Z_SOUTH + 0.11, m.wroughtIron);
    for (let rz = 13.28; rz <= 14.44; rz += 0.16) {
      box(g, W + 0.06, y, rz, W + 0.09, y + 0.97, rz + 0.02, m.wroughtIron);
    }

    // === 2F 室内真实墙体与全部房门位置（100% 按实拍视频逐扇核对！） ===
    // 1) 走道西墙 (X = 3.06..3.20, Z = 6.00..9.66)：完整封闭实墙（绝无开门！）+ 白色护墙线条 + 大幅青绿山水画（f_0015, 2328 00:14, 00:26！）
    box(g, FV.X_CLOSET2_E, y, FV.Z_STAIR_N, FV.X_CLOSET2_E + IT, y + H, FV.Z_STAIR_S, extra.warmWall);
    box(g, FV.X_CLOSET2_E + IT, y + 0.25, 6.3, FV.X_CLOSET2_E + IT + 0.02, y + 2.38, 9.35, m.whiteDoor); // 白色护墙线框
    box(g, FV.X_CLOSET2_E + IT + 0.02, y + 1.02, 6.82, FV.X_CLOSET2_E + IT + 0.06, y + 1.98, 8.84, extra.goldFrame);
    box(g, FV.X_CLOSET2_E + IT + 0.06, y + 1.08, 6.88, FV.X_CLOSET2_E + IT + 0.075, y + 1.92, 8.78, extra.landscapeArt);

    // 2) 北主卧南隔墙 (Z = 5.76..6.00)：西段与衣帽间完全隔断；仅走道北端 (X = 3.20..3.96) 开一扇白门进北主卧（2328 00:30, 00:31！）
    box(g, 0, y, FV.Z_BAY2_S, 3.2, y + H, FV.Z_STAIR_N, extra.warmWall);
    box(g, 3.96, y, FV.Z_BAY2_S, FV.X_MID_E, y + H, FV.Z_STAIR_N, extra.warmWall);
    box(g, 3.2, y + 2.15, FV.Z_BAY2_S, 3.96, y + H, FV.Z_STAIR_N, extra.warmWall);
    addSwingDoor(g, "f2-north-bed-door", "2楼北主卧房门", "f2", 3.94, y, 5.82, 0.74, 2.12, "x", Math.PI, Math.PI * 0.52, true);

    // 3) 南主卧北隔墙 (Z = 9.66..9.90)：
    //    - 东端走道南口 (X = 3.20..3.96) 开一扇白门从走道进入南主卧（f_0015, 2327 03:42！）
    //    - 西中段 (X = 0.92..2.58) 开宽门洞装【两扇风景画推拉门】，把南主卧与中间步入式衣帽间直接连成一体（f_0115, 2327 03:48, 03:52！）
    box(g, 0, y, FV.Z_STAIR_S, 0.92, y + H, FV.Z_BAY4_N, extra.warmWall);
    box(g, 2.58, y, FV.Z_STAIR_S, 3.2, y + H, FV.Z_BAY4_N, extra.warmWall);
    box(g, 3.96, y, FV.Z_STAIR_S, FV.X_MID_E, y + H, FV.Z_BAY4_N, extra.warmWall);
    box(g, 0.92, y + 2.25, FV.Z_STAIR_S, 2.58, y + H, FV.Z_BAY4_N, extra.warmWall);
    box(g, 3.2, y + 2.15, FV.Z_STAIR_S, 3.96, y + H, FV.Z_BAY4_N, extra.warmWall);
    addSwingDoor(g, "f2-south-bed-door", "2楼南主卧房门", "f2", 3.22, y, 9.88, 0.74, 2.12, "x", 0, 1.45, true);
    // 南主卧北墙两扇风景画推拉门（连通中间衣帽间！）
    const closetFixed = new THREE.Mesh(new THREE.BoxGeometry(0.84, 2.22, 0.035), extra.landscapeArt);
    closetFixed.position.set(1.34, y + 1.12, 9.76);
    g.add(closetFixed);
    const closetSlidePivot = new THREE.Group();
    closetSlidePivot.position.set(1.02, y + 0.01, 9.81);
    const closetSlideLeaf = new THREE.Mesh(new THREE.BoxGeometry(0.84, 2.22, 0.035), extra.landscapeArt);
    closetSlideLeaf.position.set(0.42, 1.11, 0);
    closetSlideLeaf.userData.doorId = "f2-closet-slide";
    closetSlidePivot.add(closetSlideLeaf);
    doorClickTargets.push(closetSlideLeaf);
    g.add(closetSlidePivot);
    doors.push({
      id: "f2-closet-slide",
      label: "2楼南主卧衣帽间推拉门",
      pivot: closetSlidePivot,
      type: "slide",
      slideAxis: "x",
      floorId: "f2",
      open: true,
      closedVal: 1.74,
      openVal: 1.02,
      currentVal: 1.02,
      worldPos: new THREE.Vector3(1.75, y + 1.1, 9.8),
    });

    // 4) 北主卧东墙 & 东衣柜间 & 2F北卫隔墙（北主卧 -> 东衣柜间 -> 北卫 串联动线！f_0035, 2327 03:16-03:36！）
    box(g, FV.X_MID_W, y, 0, FV.X_MID_E, y + H, 4.15, extra.warmWall); // 北卫与北主卧之间完整实墙！
    box(g, FV.X_MID_W, y, 4.95, FV.X_MID_E, y + H, FV.Z_STAIR_N, extra.warmWall);
    box(g, FV.X_MID_W, y + 2.15, 4.15, FV.X_MID_E, y + H, 4.95, extra.warmWall);
    addSwingDoor(g, "f2-nwardrobe-door", "2楼东衣柜间门", "f2", 4.18, y, 4.17, 0.76, 2.12, "z", 0, -1.4, true);
    // 东衣柜间与 2F 北卫之间隔墙 (Z = 3.16..3.40)，开白色玻璃格子门进北卫
    box(g, FV.X_MID_E, y, FV.Z_BAY1_S, 4.35, y + H, FV.Z_BAY2_N, extra.warmWall);
    box(g, 5.12, y, FV.Z_BAY1_S, W, y + H, FV.Z_BAY2_N, extra.warmWall);
    box(g, 4.35, y + 2.15, FV.Z_BAY1_S, 5.12, y + H, FV.Z_BAY2_N, extra.warmWall);
    addSwingDoor(g, "f2-nbath-door", "2楼北卫生间门", "f2", 5.1, y, 3.2, 0.75, 2.12, "x", Math.PI, Math.PI * 1.45, true, m.whiteDoor, true);
    box(g, FV.X_MID_E, y, FV.Z_BAY2_S, W, y + H, FV.Z_STAIR_N, extra.warmWall);

    // 5) 南主卧与 2F 南主卫/南阳台之间完整东墙 (X = 3.96..4.20)：
    //    - Z = 9.90..12.96 与南主卫相隔（在 Z = 10.05..10.85 开门）
    //    - Z = 12.96..14.70 与户外南阳台之间为完整封闭实墙（内侧暖墙 + 外侧外墙砖）！
    box(g, FV.X_MID_E, y, FV.Z_STAIR_S, W, y + H, FV.Z_BAY4_N, extra.warmWall);
    box(g, FV.X_MID_W, y, FV.Z_BAY4_N, FV.X_MID_E, y + H, 10.05, extra.warmWall);
    box(g, FV.X_MID_W, y, 10.85, FV.X_MID_E, y + H, FV.Z_EAST_S, extra.warmWall);
    box(g, FV.X_MID_W, y, FV.Z_EAST_S, FV.X_MID_W + 0.06, y + H, FV.Z_SOUTH, extra.warmWall);
    box(g, FV.X_MID_W + 0.06, y, FV.Z_EAST_S, FV.X_MID_E, y + H, FV.Z_OUT_S, m.exteriorBrick);
    box(g, FV.X_MID_W, y + 2.15, 10.05, FV.X_MID_E, y + H, 10.85, extra.warmWall);
    addSwingDoor(g, "f2-sbath-door", "2楼南主卫门", "f2", 4.18, y, 10.07, 0.76, 2.12, "z", 0, 1.38, true, m.whiteDoor, true);

    // 2F 走道东侧楼梯天井防坠护栏
    box(g, 4.16, y + 0.92, 6.88, 4.22, y + 0.98, 8.78, extra.darkWood);
    for (let bz = 6.96; bz <= 8.7; bz += 0.24) {
      box(g, 4.17, y, bz - 0.015, 4.21, y + 0.92, bz + 0.015, m.whiteDoor);
    }

    // === 2F 全套实拍家具（逐帧对照 2327 03:06 ~ 04:18！） ===
    // 1) 南主卧：白色欧式大床 + 东南梳妆台 + 北侧矮斗柜
    box(g, 0.08, y, 11.45, 2.12, y + 0.54, 13.42, m.mattressCream);
    box(g, 0.06, y, 11.42, 0.18, y + 1.18, 13.45, extra.creamCab);
    box(g, 3.25, y, 13.55, 3.9, y + 0.78, 14.32, extra.creamCab); // 白色梳妆台 (04:02)
    box(g, 0.08, y, 9.95, 0.82, y + 0.82, 10.48, extra.creamCab);

    // 2) 南主卧套内步入式衣帽间：U 型白色敞开挂衣柜 + 满挂衣物 + 抽屉柜（还原 2327 03:54 ~ 04:00！）
    box(g, 0.06, y, 6.06, 3.0, y + 2.42, 6.62, extra.creamCab); // 北排顶天立地柜
    box(g, 0.06, y, 6.62, 0.58, y + 2.42, 9.35, extra.creamCab); // 西排挂衣柜
    box(g, 2.48, y, 6.62, 3.02, y + 2.42, 9.35, extra.creamCab); // 东排挂衣柜+抽屉
    // 挂满的深浅大衣与衬衫几何体
    for (let cz = 6.85; cz <= 9.05; cz += 0.24) {
      const cMat = cz % 0.72 < 0.24 ? extra.clothesBlue : cz % 0.72 < 0.48 ? extra.clothesCoat : extra.clothesLight;
      box(g, 0.14, y + 0.85, cz - 0.08, 0.54, y + 1.72, cz + 0.08, cMat);
      box(g, 2.52, y + 0.92, cz - 0.08, 2.92, y + 1.75, cz + 0.08, cMat);
    }

    // 3) 2F 南主卫：欧式白色双台盆大浴室柜+雕花大镜 + 坐便器 + 北端玻璃淋浴房与波轮洗衣机（2327 04:06-04:16！）
    box(g, 5.32, y, 10.85, 6.04, y + 0.84, 12.68, extra.creamCab);
    box(g, 5.98, y + 1.0, 10.95, 6.04, y + 1.92, 12.58, extra.mirrorGlass);
    box(g, 5.45, y, 12.35, 5.98, y + 0.44, 12.88, m.ceramicWhite);
    const s2ShGlass = new THREE.Mesh(new THREE.BoxGeometry(1.15, 1.98, 0.03), m.sunroomGlass);
    s2ShGlass.position.set(5.45, y + 1.02, 10.72);
    g.add(s2ShGlass);
    box(g, 4.26, y, 9.94, 4.86, y + 0.92, 10.54, extra.washerSilver); // 波轮洗衣机 (04:14, 04:16)

    // 4) 北主卧：白色大床 + 白色电脑学习桌（已移除东南角门口多余棕色木柜块！）
    box(g, 0.08, y, 1.15, 2.12, y + 0.54, 3.05, m.mattressCream);
    box(g, 0.06, y, 1.12, 0.18, y + 1.15, 3.08, extra.creamCab);
    box(g, 0.12, y + 0.72, 3.25, 0.78, y + 0.76, 4.35, extra.creamCab); // 白色学习桌

    // 5) 2F 东侧整墙白衣柜间 + 2F 北卫（欧式台盆 + 马桶 + 北端淋浴玻璃隔断！f_0035, 2327 03:20-03:34！）
    box(g, 5.42, y, 3.45, 6.04, y + 2.45, 5.72, extra.creamCab); // 东墙整排拱门白衣柜
    box(g, 4.25, y, 5.2, 5.42, y + 2.45, 5.72, extra.creamCab); // 南墙转角白衣柜
    box(g, 5.32, y, 1.55, 6.04, y + 0.84, 2.75, extra.creamCab); // 北卫欧式台盆柜
    box(g, 5.98, y + 1.0, 1.65, 6.04, y + 1.85, 2.65, extra.mirrorGlass);
    box(g, 5.38, y, 0.98, 5.96, y + 0.44, 1.44, m.ceramicWhite); // 北卫马桶
    const n2ShGlass = new THREE.Mesh(new THREE.BoxGeometry(1.82, 1.98, 0.03), m.sunroomGlass);
    n2ShGlass.position.set(5.13, y + 1.02, 0.92);
    g.add(n2ShGlass);

    // 2F -> 3F 逆时针三跑回字中空实木楼梯
    addUStaircase(g, y, FV.Y_F3, extra.darkWood, "f3", false);

    // 2F 顶板（严格控制在 5.96 .. 6.14，比 3F 地面 6.20 低 6cm，绝不共面闪烁！）
    box(floorCeilings.f2, -ET, y + H, -ET, FV.X_MID_E, FV.Y_F3 - 0.06, FV.Z_OUT_S, m.ceilingWhite, false, false);
    box(floorCeilings.f2, FV.X_MID_E, y + H, -ET, W + ET, FV.Y_F3 - 0.06, FV.Z_STAIR_N, m.ceilingWhite, false, false);
    box(floorCeilings.f2, FV.X_MID_E, y + H, FV.Z_STAIR_S, W + ET, FV.Y_F3 - 0.06, FV.Z_OUT_S, m.ceilingWhite, false, false);

    // 2F 外墙环绕石材腰线
    box(g, -ET - 0.06, y + H - 0.04, -ET - 0.06, W + ET + 0.06, y + H + 0.12, -ET + 0.02, m.stoneCoping);
    box(g, -ET - 0.06, y + H - 0.04, FV.Z_OUT_S - 0.02, W + ET + 0.06, y + H + 0.12, FV.Z_OUT_S + 0.06, m.stoneCoping);
    box(g, -ET - 0.06, y + H - 0.04, -ET, -ET + 0.02, y + H + 0.12, FV.Z_OUT_S, m.stoneCoping);
    box(g, W + ET - 0.02, y + H - 0.04, -ET, W + ET + 0.06, y + H + 0.12, FV.Z_EAST_S + ET, m.stoneCoping);

    addLight(g, 2.0, y + H - 0.22, 12.1, 0.95);
    addLight(g, 1.6, y + H - 0.22, 7.8, 0.75);
    addLight(g, 2.0, y + H - 0.22, 2.6, 0.95);
  }

  // =========================================================================
  // LEVEL 3F — 三楼 + 北侧双真窗与封窗洗衣小阳台 + 阳光房 + 红陶瓦大坡屋顶 (y = 6.20, H = 2.76)
  // =========================================================================
  let stormSim: BuiltStormSimulation | undefined;
  {
    const g = floorGroups.f3;
    const y = FV.Y_F3;
    const H = FV.H_F3;

    // 3F 结构底衬板（6.145 .. 6.195，留空楼梯井）
    const f3Sub1 = box(g, 0, y - 0.055, 0, FV.X_MID_E, y - 0.005, FV.Z_EAST_S, extra.slabGrey, false, false);
    const f3Sub2 = box(g, FV.X_MID_E, y - 0.055, 0, W, y - 0.005, FV.Z_STAIR_N, extra.slabGrey, false, false);
    const f3Sub3 = box(g, FV.X_MID_E, y - 0.055, FV.Z_STAIR_S, W, y - 0.005, FV.Z_EAST_S, extra.slabGrey, false, false);
    xrayExemptObjects.push(f3Sub1, f3Sub2, f3Sub3);

    // 3F 地面（严格互不重叠，留空楼梯井 X:4.20..6.06, Z:6.00..9.66！）
    addFloorPlane("f3", 0, 0, FV.X_MID_W, FV.Z_BAY2_S, y, extra.hardwood); // 北主人房
    addFloorPlane("f3", FV.X_MID_W, 0, W, FV.Z_NE_WALL_S, y, m.beigeStraightFloor); // 3F东北封窗玻璃顶洗衣阳台
    addFloorPlane("f3", FV.X_MID_W, FV.Z_NE_WALL_S, W, FV.Z_STAIR_N, y, m.beigeStraightFloor); // 3F北卫 + 敞开干区
    addFloorPlane("f3", FV.X_BED3_E, FV.Z_BAY2_S, FV.X_MID_E, FV.Z_BAY4_N, y, extra.hardwood); // 3F走道
    addFloorPlane("f3", 0, FV.Z_STAIR_N, FV.X_BED3_E, FV.Z_STAIR_S, y, m.beigeDiagFloor); // 3F休闲室
    addFloorPlane("f3", 0, FV.Z_BAY4_N, FV.X_SUN3_E, FV.Z_EAST_S, y, m.beigeDiagFloor); // 3F玻璃阳光房(阳台)
    addFloorPlane("f3", FV.X_SUN3_E, FV.Z_BAY4_N, W, FV.Z_EAST_S, y, extra.hardwood); // 3F东南次卧/书房
    addFloorPlane("f3", 0, FV.Z_EAST_S, 5.25, FV.Z_SOUTH, y - 0.01, m.terraceTileFloor); // 3F南向通宽大露台
    const eastStep = box(g, 5.25, y - 0.015, FV.Z_TERR_N, W, y + 0.075, FV.Z_SOUTH, m.terraceTileFloor, false, true);
    eastStep.userData.floorId = "f3";
    floorMeshes.push(eastStep);
    floorMeshesByFloor.f3.push(eastStep);
    xrayExemptObjects.push(eastStep);

    // 3F 楼梯井回廊实木栏杆 + 双螺旋长条水晶吊灯（还原 2328 00:01, 00:02！）
    box(g, 4.16, y + 0.92, 6.88, 4.22, y + 0.98, 9.66, extra.darkWood);
    box(g, 4.16, y + 0.92, 9.62, 6.04, y + 0.98, 9.68, extra.darkWood);
    for (let bz = 6.96; bz <= 9.56; bz += 0.24) {
      box(g, 4.17, y, bz - 0.015, 4.21, y + 0.92, bz + 0.015, m.whiteDoor);
    }
    for (let s = 0; s < 16; s++) {
      const ang = s * 0.55;
      const orb = new THREE.Mesh(new THREE.SphereGeometry(0.055, 10, 10), extra.crystal);
      orb.position.set(4.68 + Math.cos(ang) * 0.16, y + 2.35 - s * 0.11, 7.83 + Math.sin(ang) * 0.16);
      g.add(orb);
    }

    // 3F 休闲室 & 阳光房 大理石波打线 + 黑色过门石
    addMarbleBorderRect(g, 0.26, 6.32, 2.58, 9.39, y, 0.11);
    addMarbleBorderRect(g, 0.26, 10.3, 2.7, 12.59, y, 0.11);
    const threshold = box(g, 0.28, y, FV.Z_STAIR_S - 0.02, 2.68, y + 0.006, FV.Z_BAY4_N + 0.02, m.blackThreshold, false, true);
    xrayExemptObjects.push(threshold);

    // === 3F 外墙与北立面全部真窗 + 东北封窗玻璃顶洗衣小阳台（还原 f_0147, 2327 04:42 ~ 05:46！） ===
    box(g, -ET, y, -ET, 0, y + H, FV.Z_BAY4_N, m.exteriorBrick); // 西外墙
    box(g, -ET, y, FV.Z_BAY4_N, 0, y + 2.48, FV.Z_EAST_S, m.sunroomWhiteTile); // 阳光房白砖西墙
    box(g, W, y, FV.Z_NE_WALL_S, W + ET, y + H + 0.15, FV.Z_EAST_S, m.exteriorBrick); // 东外墙

    // 1) 3F 北主人房北外墙 (Z=-0.24..0)：开三扇深灰铝合金大窗 + 石材窗套 + 花纹窗帘（2327 04:42, 04:46！）
    addWindowWallZ(g, 0, FV.X_MID_E, y, y + H, -ET, 0, 0.55, 2.55, y + 0.76, y + 2.28, m.exteriorBrick, 3, "north");
    box(g, 0.2, y + 0.1, 0.04, 0.65, y + 2.45, 0.11, extra.warmCurtain);
    box(g, 2.48, y + 0.1, 0.04, 2.95, y + 2.45, 0.11, extra.warmCurtain);

    // 2) 3F 东北封窗玻璃顶洗衣小阳台 (X: 3.96..6.06, Z: 0.00..1.38)：
    //    - 北主人房东侧深灰框玻璃门通入 (X=3.96..4.20, Z=0.25..1.12, f_0147！)
    //    - 北面与东面：0.86m 高外墙砖矮墙 + 深灰铝合金转角封窗 + 磨砂玻璃斜顶 + 银色滚筒洗衣机！
    box(g, FV.X_MID_W, y, 0, FV.X_MID_E, y + H, 0.25, m.exteriorBrick);
    box(g, FV.X_MID_W, y, 1.12, FV.X_MID_E, y + H, FV.Z_NE_WALL_S, m.exteriorBrick);
    box(g, FV.X_MID_W, y + 2.22, 0.25, FV.X_MID_E, y + H, 1.12, m.exteriorBrick);
    addSwingDoor(g, "f3-ne-balc-door", "3楼北阳台玻璃门", "f3", 4.18, y, 0.27, 0.82, 2.18, "z", 0, 1.32, true, extra.darkAlum, true);
    // 北阳台矮墙 + 北向四扇封窗 + 东向两扇封窗
    addWindowWallZ(g, FV.X_MID_E, W + ET, y, y + 2.52, -ET, 0, 4.24, 6.04, y + 0.86, y + 2.44, m.exteriorBrick, 3, "north");
    box(g, W, y, 0, W + ET, y + 0.86, FV.Z_NE_WALL_S, m.exteriorBrick);
    box(g, W - 0.02, y + 0.84, 0, W + ET + 0.02, y + 0.89, FV.Z_NE_WALL_S, m.stoneCoping);
    box(g, W + 0.08, y + 0.89, 0.04, W + 0.14, y + 2.44, 0.09, extra.darkAlum);
    box(g, W + 0.08, y + 0.89, 0.72, W + 0.14, y + 2.44, 0.77, extra.darkAlum);
    box(g, W + 0.08, y + 0.89, 1.35, W + 0.14, y + 2.44, 1.4, extra.darkAlum);
    const neEastGlass = new THREE.Mesh(new THREE.BoxGeometry(0.025, 1.52, 1.32), m.windowGlass);
    neEastGlass.position.set(W + 0.11, y + 1.66, 0.7);
    g.add(neEastGlass);
    const neSkylight = new THREE.Mesh(new THREE.BoxGeometry(2.18, 0.03, 1.68), m.sunroomGlass);
    neSkylight.position.set(5.16, y + 2.54, 0.65);
    neSkylight.rotation.x = -0.12;
    g.add(neSkylight);
    // 北阳台内银色滚筒洗衣机 + 蓝色洗衣盆 (f_0147, 2327 05:04！)
    box(g, 5.38, y, 0.76, 6.0, y + 0.85, 1.34, extra.washerSilver);
    const blueBasin = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.15, 0.16, 14), extra.bluePot);
    blueBasin.position.set(4.65, y + 0.08, 1.05);
    g.add(blueBasin);

    // 3) 3F 北卫生间北外墙 (Z=1.36..1.52)：精准开出石材窗套淋浴北窗（2327 05:00, 05:04, 05:42-05:46！）
    addWindowWallZ(g, FV.X_MID_E, W, y, y + H, 1.36, 1.52, 4.72, 5.54, y + 1.04, y + 2.22, m.exteriorBrick, 2, "north");

    // === 3F 室内隔墙与房门 ===
    // 北主人房南墙 + 进门白门 + 南墙整排四扇推拉门大衣柜（f_0157, 2327 05:12, 05:16！）
    box(g, 0, y, FV.Z_BAY2_S, 3.04, y + H, FV.Z_STAIR_N, extra.warmWall);
    box(g, 3.82, y, FV.Z_BAY2_S, 3.96, y + H, FV.Z_STAIR_N, extra.warmWall);
    box(g, 3.04, y + 2.15, FV.Z_BAY2_S, 3.82, y + H, FV.Z_STAIR_N, extra.warmWall);
    addSwingDoor(g, "f3-master-door", "3楼北主人房门", "f3", 3.8, y, 5.8, 0.74, 2.12, "x", Math.PI, Math.PI * 0.52, true);
    box(g, 0.08, y, 5.16, 2.98, y + 2.38, 5.76, extra.creamCab); // 南墙整排四扇白色推拉门衣柜！
    for (let wx = 0.8; wx <= 2.3; wx += 0.72) {
      box(g, wx - 0.015, y + 0.05, 5.14, wx + 0.015, y + 2.34, 5.17, extra.slabGrey);
    }

    // 3F 敞开干区 + 内侧独立北卫生间（2327 05:22 ~ 05:54！）
    box(g, 3.84, y, FV.Z_NE_WALL_S, 3.98, y + H, 5.76, extra.warmWall); // 北主人房与干区/卫隔墙（留出干区南口通走道）
    box(g, 3.98, y, 3.36, 4.44, y + H, 3.5, extra.warmWall);
    box(g, 5.18, y, 3.36, W, y + H, 3.5, extra.warmWall);
    box(g, 4.44, y + 2.12, 3.36, 5.18, y + H, 3.5, extra.warmWall);
    addSwingDoor(g, "f3-bath-door", "3楼卫生间门", "f3", 4.46, y, 3.4, 0.72, 2.1, "x", 0, -1.38, true, m.whiteDoor, true);
    box(g, FV.X_MID_E, y, FV.Z_BAY2_S, W, y + H, FV.Z_STAIR_N, extra.warmWall);

    // 休闲室东隔墙 (X=2.86, 中间双扇白门通走道 2327 04:34, 06:22)
    box(g, FV.X_BED3_E, y, FV.Z_STAIR_N, FV.X_BED3_E + IT, y + H, 7.25, m.wallWhite);
    box(g, FV.X_BED3_E, y, 8.55, FV.X_BED3_E + IT, y + H, FV.Z_STAIR_S, m.wallWhite);
    box(g, FV.X_BED3_E, y + 2.15, 7.25, FV.X_BED3_E + IT, y + H, 8.55, m.wallWhite);

    // 休闲室南墙（四扇拱形白玻璃推拉门通阳光房）
    box(g, 0, y, FV.Z_STAIR_S, 0.32, y + H, FV.Z_BAY4_N, m.wallWhite);
    box(g, 2.68, y, FV.Z_STAIR_S, 3.18, y + H, FV.Z_BAY4_N, m.wallWhite);
    box(g, 0.32, y + 2.22, FV.Z_STAIR_S, 2.68, y + H, FV.Z_BAY4_N, m.wallWhite);
    const slidePivot = new THREE.Group();
    slidePivot.position.set(0.38, y + 0.01, FV.Z_STAIR_S + 0.12);
    const sLeaf = new THREE.Mesh(new THREE.BoxGeometry(1.18, 2.18, 0.04), m.sunroomGlass);
    sLeaf.position.set(0.59, 1.09, 0);
    sLeaf.userData.doorId = "f3-slide-door";
    slidePivot.add(sLeaf);
    doorClickTargets.push(sLeaf);
    g.add(slidePivot);
    doors.push({
      id: "f3-slide-door",
      label: "3楼阳光房推拉门",
      pivot: slidePivot,
      type: "slide",
      slideAxis: "x",
      floorId: "f3",
      open: true,
      closedVal: 1.45,
      openVal: 0.38,
      currentVal: 0.38,
      worldPos: new THREE.Vector3(1.5, y + 1.1, FV.Z_BAY4_N),
    });

    // 3F 东南次卧/书房北门墙 + 与阳光房之间落地玻璃门窗 + 南墙双扇窗（还原 2327 06:00-06:18 & 3楼外景2.png！）
    box(g, 3.92, y, FV.Z_STAIR_S, W, y + H, FV.Z_BAY4_N, extra.warmWall);
    box(g, 3.18, y + 2.15, FV.Z_STAIR_S, 3.92, y + H, FV.Z_BAY4_N, extra.warmWall);
    addSwingDoor(g, "f3-study-door", "3楼东南房门", "f3", 3.9, y, 9.88, 0.72, 2.12, "x", Math.PI, Math.PI * 0.55, true);
    box(g, FV.X_SUN3_E, y, FV.Z_BAY4_N, 3.1, y + 0.45, FV.Z_EAST_S, m.sunroomWhiteTile);
    box(g, FV.X_SUN3_E, y + 2.28, FV.Z_BAY4_N, 3.1, y + 2.48, FV.Z_EAST_S, m.wallWhite);
    const sunEastWin = new THREE.Mesh(new THREE.BoxGeometry(0.03, 1.82, 2.45), m.windowGlass);
    sunEastWin.position.set(FV.X_SUN3_E + 0.07, y + 1.36, 11.43);
    g.add(sunEastWin);
    addWindowWallZ(g, FV.X_SUN3_E, W + ET, y, y + 2.8, FV.Z_EAST_S, FV.Z_TERR_N, 3.55, 4.78, y + 0.65, y + 2.28, m.exteriorBrick, 2, "none");

    // 阳光房南门槛 + 白色对开玻璃门（落水管归入原状/改造顶棚组精准对比！）
    box(g, 0, y, FV.Z_EAST_S, FV.X_SUN3_E, y + 0.18, FV.Z_TERR_N - 0.04, m.beigeStraightFloor);
    const sunFrontGlass = new THREE.Mesh(new THREE.BoxGeometry(FV.X_SUN3_E - 0.08, 2.24, 0.04), m.sunroomGlass);
    sunFrontGlass.position.set(FV.X_SUN3_E * 0.5, y + 1.3, FV.Z_EAST_S + 0.08);
    g.add(sunFrontGlass);

    // === 3F 实拍家具 ===
    // 1) 北主人房：深红木大床 + 西北红木书桌 + 东墙白电视柜（2327 04:42, 04:50, 05:12！）
    box(g, 0.08, y, 2.15, 2.12, y + 0.52, 4.1, m.mattressCream);
    box(g, 0.06, y, 2.12, 0.2, y + 1.16, 4.14, extra.mahogany);
    box(g, 0.08, y + 0.72, 0.6, 0.68, y + 0.77, 1.8, extra.mahogany); // 书桌
    box(g, 3.42, y, 2.2, 3.82, y + 0.56, 3.7, extra.creamCab); // 白色电视柜 + 电视
    box(g, 3.55, y + 0.58, 2.55, 3.62, y + 1.12, 3.35, extra.screenDark);

    // 2) 敞开干区 + 北卫：欧式白台盆柜+雕花镜 + 洗衣机 + 内卫马桶与淋浴隔断（2327 05:22-05:50！）
    box(g, 5.34, y, 3.65, 6.02, y + 0.84, 4.6, extra.creamCab);
    box(g, 5.98, y + 1.0, 3.75, 6.04, y + 1.82, 4.5, extra.mirrorGlass);
    box(g, 5.38, y, 4.72, 6.02, y + 0.85, 5.42, extra.washerSilver);
    box(g, 5.38, y, 2.45, 5.96, y + 0.44, 2.92, m.ceramicWhite); // 3F卫马桶
    const n3ShGlass = new THREE.Mesh(new THREE.BoxGeometry(1.82, 1.98, 0.03), m.sunroomGlass);
    n3ShGlass.position.set(5.13, y + 1.02, 2.28);
    g.add(n3ShGlass);

    // 3) 休闲室：实木栅栏床 + 五斗柜 + 西墙木书桌（2327 06:26-06:34！）
    box(g, 0.06, y, 6.08, 1.56, y + 0.34, 7.9, m.honeyWood);
    box(g, 0.08, y + 0.34, 6.12, 1.52, y + 0.62, 7.86, m.mattressCream);
    box(g, 0.06, y, 7.86, 1.56, y + 0.64, 7.94, m.honeyWood);
    box(g, 1.85, y, 6.08, 2.55, y + 0.92, 6.56, m.honeyWood); // 木五斗柜 (06:26)
    box(g, 0.04, y + 0.72, 8.08, 0.58, y + 0.76, 9.15, m.honeyWood);

    // 4) 东南次卧/书房：双人床 + 东墙经典红木四玻璃门大书柜（还原 2327 06:04 ~ 06:12！）
    box(g, 3.22, y, 10.9, 4.92, y + 0.52, 12.6, m.mattressCream);
    box(g, 5.42, y, 10.02, 6.02, y + 2.22, 12.35, extra.mahogany); // 红木四门大书柜
    for (let bz = 10.32; bz <= 12.05; bz += 0.56) {
      box(g, 5.4, y + 0.88, bz - 0.2, 5.43, y + 2.04, bz + 0.2, m.windowGlass);
    }
    const rackBar = new THREE.Mesh(new THREE.CylinderGeometry(0.016, 0.016, 1.8, 10), m.stainlessSteel);
    rackBar.rotation.x = Math.PI / 2;
    rackBar.position.set(0.65, y + 1.38, 11.4);
    g.add(rackBar);

    // === 3F 南向通宽大露台 ===
    const terraceCurb = box(g, 0, y - 0.01, FV.Z_TERR_N - 0.05, 4.75, y + 0.11, FV.Z_TERR_N + 0.16, m.stoneCoping);
    xrayExemptObjects.push(terraceCurb);
    box(g, -ET, y - 0.18, FV.Z_SOUTH, 1.05, y + 1.02, FV.Z_OUT_S, m.exteriorBrickParapet);
    box(g, 3.35, y - 0.18, FV.Z_SOUTH, W + ET, y + 1.02, FV.Z_OUT_S, m.exteriorBrickParapet);
    box(g, 1.05, y - 0.18, FV.Z_SOUTH, 3.35, y + 0.24, FV.Z_OUT_S, m.exteriorBrickParapet);
    box(g, 1.05, y + 0.98, FV.Z_SOUTH + 0.09, 3.35, y + 1.03, FV.Z_SOUTH + 0.14, m.wroughtIron);
    for (let rx = 1.14; rx <= 3.26; rx += 0.15) {
      box(g, rx, y + 0.28, FV.Z_SOUTH + 0.1, rx + 0.022, y + 0.99, FV.Z_SOUTH + 0.125, m.wroughtIron);
    }
    box(g, W, y - 0.18, FV.Z_TERR_N, W + ET, y + 1.08, FV.Z_SOUTH, m.exteriorBrickParapet);
    box(g, 5.65, y + 0.075, 13.68, 5.94, y + 0.74, 13.96, m.ceramicWhite);
    box(g, 5.48, y + 0.74, 13.56, 6.04, y + 0.9, 14.08, m.ceramicWhite);
    box(g, -ET, y - 0.18, FV.Z_EAST_S, 0, y + 1.06, FV.Z_SOUTH, m.exteriorBrickParapet);
    const slopeCopingLen = Math.hypot(1.5, 1.25);
    const slopeCoping = new THREE.Mesh(new THREE.BoxGeometry(ET + 0.08, 0.12, slopeCopingLen), m.stoneCoping);
    slopeCoping.position.set(-ET * 0.5, y + 1.72, 13.72);
    slopeCoping.rotation.x = Math.atan2(1.25, 1.5);
    g.add(slopeCoping);
    const tinyScupper = new THREE.Mesh(
      new THREE.CylinderGeometry(0.042, 0.042, 0.24, 12),
      new THREE.MeshStandardMaterial({ color: "#5e3a28", roughness: 0.7 }),
    );
    tinyScupper.rotation.x = Math.PI / 2;
    tinyScupper.position.set(0.32, y - 0.14, FV.Z_OUT_S + 0.06);
    g.add(tinyScupper);
    box(g, 2.84, y + 0.12, 14.12, 3.26, y + 0.26, 14.38, extra.flowerPink);
    const yPot = new THREE.Mesh(
      new THREE.CylinderGeometry(0.1, 0.08, 0.18, 12),
      new THREE.MeshStandardMaterial({ color: "#d6a419", roughness: 0.55 }),
    );
    yPot.position.set(4.15, y + 0.17, 14.18);
    g.add(yPot);

    // === 3F 阳光房真实顶棚结构（1:1 对照实拍俯瞰全景：左侧水泥平顶 + 宽平金属边槽 + 偏右凸起人字尖顶 + 红褐压脊 + 前挑双格白框平雨棚） ===
    const originalSunRoofGroup = new THREE.Group();
    g.add(originalSunRoofGroup);

    const concreteFlatMat = new THREE.MeshStandardMaterial({ color: "#b6bbb6", roughness: 0.86 });
    const concreteFasciaMat = new THREE.MeshStandardMaterial({ color: "#cfd4cf", roughness: 0.78 });
    const zincTroughMat = new THREE.MeshStandardMaterial({ color: "#c5cdd2", roughness: 0.3, metalness: 0.62 });
    const silverRafterMat = new THREE.MeshStandardMaterial({ color: "#cfd6dc", roughness: 0.32, metalness: 0.58 });
    const ridgeCapBrownMat = new THREE.MeshStandardMaterial({ color: "#9b5c4d", roughness: 0.58, metalness: 0.16 });
    const creamCorniceMat = new THREE.MeshStandardMaterial({ color: "#dddac8", roughness: 0.72 });

    // 1) 左边（西侧紧邻位 Z: 9.88..13.16）真实水泥平顶（保留在 3F 主组，现状与改造对比均可见）+ 前檐小圆排水管头
    box(g, -1.52, y + 2.32, 9.88, -0.26, y + 2.48, 13.14, concreteFlatMat);
    box(g, -1.54, y + 2.28, 13.06, -0.24, y + 2.49, 13.18, concreteFasciaMat);
    const leftSlabSpout = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.032, 0.16, 12), m.pvcWhite);
    leftSlabSpout.rotation.x = Math.PI / 2;
    leftSlabSpout.position.set(-1.12, y + 2.36, 13.22);
    g.add(leftSlabSpout);

    // 2) 西侧黑色卷材分隔矮埂 + 阳光房左侧 ~60cm 宽水平金属边台/天沟 (X: -0.14 .. +0.46)
    box(originalSunRoofGroup, -0.27, y + 2.38, 9.88, -0.13, y + 2.58, 13.06, m.sbsBlackMembrane);
    box(originalSunRoofGroup, -0.13, y + 2.42, 9.88, 0.46, y + 2.48, 13.04, zincTroughMat);
    for (const seamZ of [10.88, 11.92]) {
      box(originalSunRoofGroup, -0.12, y + 2.48, seamZ - 0.015, 0.44, y + 2.495, seamZ + 0.015, silverRafterMat);
    }

    // 3) 凸起人字尖顶玻璃顶（西檐起自 X=0.44 宽平边槽内缘，东檐止于 X=2.94 东坡红瓦口；脊中 X=1.69 明显高于后方平地！）
    const gableLeftX = 0.44;
    const gableRightX = 2.94;
    const ridgeX = (gableLeftX + gableRightX) * 0.5; // 1.69m（在下方两格雨棚中梃 1.45m 略偏右，100% 吻合实拍！）
    const halfSpan = (gableRightX - gableLeftX) * 0.5; // 1.25m
    const eaveY = y + 2.48;
    const ridgeY = y + 3.56; // 比后方 y+2.84 的大平地高出约 72cm，横挡在后方平地南口
    const gSlopeLen = Math.hypot(halfSpan, ridgeY - eaveY);
    const gSlopeAng = Math.atan2(ridgeY - eaveY, halfSpan);
    const glassZ0 = FV.Z_BAY4_N; // 9.90
    const glassZ1 = FV.Z_EAST_S + 0.02; // 12.98
    const glassLenZ = glassZ1 - glassZ0;
    const glassMidZ = (glassZ0 + glassZ1) * 0.5;

    for (const side of [-1, 1] as const) {
      const cx = ridgeX + side * halfSpan * 0.5;
      const cy = (eaveY + ridgeY) * 0.5;
      const gs = new THREE.Mesh(new THREE.BoxGeometry(gSlopeLen, 0.024, glassLenZ), m.sunroomGlass);
      gs.position.set(cx, cy, glassMidZ);
      gs.rotation.z = -side * gSlopeAng;
      originalSunRoofGroup.add(gs);

      for (let i = 0; i <= 6; i++) {
        const rz = glassZ0 + 0.04 + (i / 6) * (glassLenZ - 0.08);
        const rafter = new THREE.Mesh(new THREE.BoxGeometry(gSlopeLen, 0.046, 0.044), silverRafterMat);
        rafter.position.set(cx, cy + 0.012, rz);
        rafter.rotation.z = -side * gSlopeAng;
        originalSunRoofGroup.add(rafter);
      }

      // 脊顶红褐色压脊披水板（还原照片中人字顶脊线宽红褐色盖板）
      const capWing = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.018, glassLenZ + 0.05), ridgeCapBrownMat);
      capWing.position.set(
        ridgeX + side * 0.095 * Math.cos(gSlopeAng),
        ridgeY + 0.014 - 0.095 * Math.sin(gSlopeAng),
        glassMidZ,
      );
      capWing.rotation.z = -side * gSlopeAng;
      originalSunRoofGroup.add(capWing);
    }

    // 南端正面白色粗框人字三角山墙 + 深色三角玻璃
    const darkGableGlassMat = new THREE.MeshStandardMaterial({
      color: "#17232a",
      roughness: 0.18,
      metalness: 0.25,
      transparent: true,
      opacity: 0.84,
    });
    const gableTri = new THREE.Shape();
    gableTri.moveTo(gableLeftX + 0.05, eaveY + 0.02);
    gableTri.lineTo(gableRightX - 0.05, eaveY + 0.02);
    gableTri.lineTo(ridgeX, ridgeY - 0.04);
    gableTri.closePath();
    const southGableGlass = new THREE.Mesh(
      new THREE.ExtrudeGeometry(gableTri, { depth: 0.028, bevelEnabled: false }),
      darkGableGlassMat,
    );
    southGableGlass.position.set(0, 0, FV.Z_EAST_S - 0.01);
    originalSunRoofGroup.add(southGableGlass);

    // 正面人字白粗斜框 + 底横梁
    for (const side of [-1, 1] as const) {
      const barge = new THREE.Mesh(new THREE.BoxGeometry(gSlopeLen + 0.06, 0.082, 0.075), m.whiteAlum);
      barge.position.set(ridgeX + side * halfSpan * 0.5, (eaveY + ridgeY) * 0.5, FV.Z_EAST_S + 0.02);
      barge.rotation.z = -side * gSlopeAng;
      originalSunRoofGroup.add(barge);
    }
    box(originalSunRoofGroup, gableLeftX - 0.02, eaveY - 0.035, FV.Z_EAST_S - 0.02, gableRightX + 0.02, eaveY + 0.04, FV.Z_EAST_S + 0.06, m.whiteAlum);

    // 北端背立面三角封端（凸出在后方大平地南缘 Z=9.90 处）
    const northGableGlass = new THREE.Mesh(
      new THREE.ExtrudeGeometry(gableTri, { depth: 0.028, bevelEnabled: false }),
      darkGableGlassMat,
    );
    northGableGlass.position.set(0, 0, glassZ0 - 0.01);
    originalSunRoofGroup.add(northGableGlass);
    for (const side of [-1, 1] as const) {
      const nBarge = new THREE.Mesh(new THREE.BoxGeometry(gSlopeLen + 0.04, 0.06, 0.06), silverRafterMat);
      nBarge.position.set(ridgeX + side * halfSpan * 0.5, (eaveY + ridgeY) * 0.5, glassZ0);
      nBarge.rotation.z = -side * gSlopeAng;
      originalSunRoofGroup.add(nBarge);
    }

    // 4) 正面通宽两格白框平玻璃悬挑雨棚（X: -0.06 .. 2.96，覆盖左侧宽边槽与人字门头全宽！）
    const awnX0 = -0.06;
    const awnX1 = 2.96;
    const awnMidX = (awnX0 + awnX1) * 0.5; // 1.45m
    const awnW = awnX1 - awnX0;
    const awnDepth = 0.78;
    const awnZ = FV.Z_EAST_S + 0.43;
    const awning = new THREE.Mesh(new THREE.BoxGeometry(awnW, 0.024, awnDepth), m.sunroomGlass);
    awning.position.set(awnMidX, y + 2.35, awnZ);
    awning.rotation.x = 0.09;
    originalSunRoofGroup.add(awning);
    for (const ax of [awnX0 + 0.025, awnMidX, awnX1 - 0.025]) {
      const aBar = new THREE.Mesh(new THREE.BoxGeometry(0.055, 0.055, awnDepth + 0.04), m.whiteAlum);
      aBar.position.set(ax, y + 2.36, awnZ);
      aBar.rotation.x = 0.09;
      originalSunRoofGroup.add(aBar);
    }
    box(originalSunRoofGroup, awnX0, y + 2.36, FV.Z_EAST_S + 0.01, awnX1, y + 2.42, FV.Z_EAST_S + 0.07, m.whiteAlum);
    box(originalSunRoofGroup, awnX0, y + 2.29, FV.Z_EAST_S + 0.78, awnX1, y + 2.35, FV.Z_EAST_S + 0.84, m.whiteAlum);

    // 雨棚左下方双 90° 弯头白色 PVC 落水管 + 左右立管
    const pvcDrop1 = new THREE.Mesh(new THREE.CylinderGeometry(0.036, 0.036, 0.34, 10), m.pvcWhite);
    pvcDrop1.position.set(-0.02, y + 2.24, FV.Z_EAST_S - 0.02);
    originalSunRoofGroup.add(pvcDrop1);
    const pvcHoriz = new THREE.Mesh(new THREE.CylinderGeometry(0.036, 0.036, 0.24, 10), m.pvcWhite);
    pvcHoriz.rotation.z = Math.PI / 2;
    pvcHoriz.position.set(0.08, y + 2.08, FV.Z_EAST_S - 0.02);
    originalSunRoofGroup.add(pvcHoriz);
    for (const px of [0.18, FV.X_SUN3_E - 0.12]) {
      const pvc = new THREE.Mesh(new THREE.CylinderGeometry(0.038, 0.038, 2.08, 12), m.pvcWhite);
      pvc.position.set(px, y + 1.04, FV.Z_EAST_S + 0.04);
      originalSunRoofGroup.add(pvc);
    }

    // === 真实屋面系统：阳光房后方大块黑色防水平顶 (Z: 5.90..9.90) + 北侧主坡红瓦 + 左后四坡斜脊红瓦 + 东侧长坡红瓦 ===
    /** 构造瓦垄严格顺坡朝下的真实厚瓦坡面（四边形：pBL->pBR 为水平檐口，pTL->pTR 为屋脊） */
    const addSlopedTileQuad = (
      pTL: [number, number, number],
      pTR: [number, number, number],
      pBL: [number, number, number],
      pBR: [number, number, number],
      thick = 0.13,
    ) => {
      let tl = new THREE.Vector3(...pTL);
      let tr = new THREE.Vector3(...pTR);
      let bl = new THREE.Vector3(...pBL);
      let br = new THREE.Vector3(...pBR);
      if (br.clone().sub(bl).cross(tl.clone().sub(bl)).y < 0) {
        [tl, tr] = [tr, tl];
        [bl, br] = [br, bl];
      }
      const eaveDir = br.clone().sub(bl).normalize();
      const upSlope = tl.clone().sub(bl);
      const n = eaveDir.clone().cross(upSlope).normalize();
      const slopeDir = n.clone().cross(eaveDir).normalize();
      const drop = n.clone().multiplyScalar(-thick);

      const verts = [tl, tr, bl, br, tl.clone().add(drop), tr.clone().add(drop), bl.clone().add(drop), br.clone().add(drop)];
      const uvOf = (pt: THREE.Vector3): [number, number] => {
        const d = pt.clone().sub(bl);
        return [d.dot(eaveDir) / 4.2, d.dot(slopeDir) / 3.8];
      };
      const idx = [
        0, 2, 1, 1, 2, 3, // 顶坡瓦面
        4, 5, 6, 5, 7, 6, // 底面
        2, 6, 3, 3, 6, 7, // 檐口立面
        0, 1, 4, 1, 5, 4, // 脊口立面
        0, 4, 2, 2, 4, 6, // 左侧面
        1, 3, 5, 3, 7, 5, // 右侧面
      ];
      const posArr = new Float32Array(idx.length * 3);
      const uvArr = new Float32Array(idx.length * 2);
      for (let i = 0; i < idx.length; i++) {
        const v = verts[idx[i]];
        posArr[i * 3] = v.x;
        posArr[i * 3 + 1] = v.y;
        posArr[i * 3 + 2] = v.z;
        const [u, vv] = uvOf(v);
        uvArr[i * 2] = u;
        uvArr[i * 2 + 1] = vv;
      }
      const geo = new THREE.BufferGeometry();
      geo.setAttribute("position", new THREE.BufferAttribute(posArr, 3));
      geo.setAttribute("uv", new THREE.BufferAttribute(uvArr, 2));
      geo.computeVertexNormals();
      const mesh = new THREE.Mesh(geo, m.terracottaRoof);
      mesh.castShadow = true;
      mesh.receiveShadow = true;
      roofContextGroup.add(mesh);
      return mesh;
    };

    const addRidgeCylinder = (p1: [number, number, number], p2: [number, number, number], rad = 0.115, withEndCap = false) => {
      const a = new THREE.Vector3(...p1);
      const b = new THREE.Vector3(...p2);
      const len = a.distanceTo(b);
      const cyl = new THREE.Mesh(new THREE.CylinderGeometry(rad, rad, len, 14), extra.roofRidge);
      cyl.position.copy(a).add(b).multiplyScalar(0.5);
      cyl.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), b.clone().sub(a).normalize());
      roofContextGroup.add(cyl);
      if (withEndCap) {
        const cap = new THREE.Mesh(new THREE.SphereGeometry(rad * 1.12, 12, 12), extra.roofRidge);
        cap.position.copy(b);
        roofContextGroup.add(cap);
      }
    };

    const snowGuardMat = new THREE.MeshStandardMaterial({ color: "#aeb6bc", roughness: 0.35, metalness: 0.72 });
    const addSnowGuard = (p1: [number, number, number], p2: [number, number, number]) => {
      const a = new THREE.Vector3(...p1);
      const b = new THREE.Vector3(...p2);
      const len = a.distanceTo(b);
      const bar = new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.014, len, 8), snowGuardMat);
      bar.position.copy(a).add(b).multiplyScalar(0.5);
      bar.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), b.clone().sub(a).normalize());
      roofContextGroup.add(bar);
    };

    // 1) 阳光房正后方（3楼休闲室顶面 Z: 5.96..9.90, X: -0.24..3.26）的大块黑色防水卷材平顶（“后面很大一块平地”！）
    const backFlatTopY = y + 2.84;
    box(roofContextGroup, -0.24, y + 2.75, 5.96, 3.26, backFlatTopY, 9.9, m.sbsBlackMembrane);
    // 后方平顶横向防水卷材搭接缝 + 南口与阳光房低檐之间的立面收口
    const seamDarkMat = new THREE.MeshStandardMaterial({ color: "#222427", roughness: 0.88 });
    for (const sz of [6.74, 7.56, 8.38, 9.18]) {
      box(roofContextGroup, -0.18, backFlatTopY, sz - 0.02, 3.22, backFlatTopY + 0.012, sz + 0.02, seamDarkMat);
    }
    box(roofContextGroup, -0.26, y + 2.48, 9.84, 2.94, backFlatTopY, 9.9, m.sbsBlackMembrane);

    // 2) 北侧主坡红陶瓦大屋顶（覆盖北1+北2跨 Z: -0.34..6.04，东西两侧斜天沟严丝合缝交汇于后方大平地北口两角！）
    const mainRidgeY = y + 4.66;
    const mainRidgeZ = 2.88;
    const northEaveY = y + 2.78;
    const southFlatEaveY = y + 2.86;

    // 北主屋顶南坡（梯形坡面：上脊 X:-1.52..4.98 -> 下檐精准收于后方大平地北口 X:-0.14..3.22，左右两条斜天沟零缝隙闭合！）
    addSlopedTileQuad(
      [-1.52, mainRidgeY, mainRidgeZ],
      [4.98, mainRidgeY, mainRidgeZ],
      [-0.14, southFlatEaveY, 6.04],
      [3.22, southFlatEaveY, 6.04],
    );
    addSnowGuard([-0.12, southFlatEaveY + 0.2, 5.76], [3.18, southFlatEaveY + 0.2, 5.76]);

    // 北主屋顶北坡西段（Z: 2.88 -> -0.34，檐口 y+2.78 高于 3F 北主卧大窗 y+2.28）
    addSlopedTileQuad(
      [3.98, mainRidgeY, mainRidgeZ],
      [-1.52, mainRidgeY, mainRidgeZ],
      [3.98, northEaveY, -0.34],
      [-1.52, northEaveY, -0.34],
    );
    // 北主屋顶北坡东段（停在 Z=1.42，完整露出 3F 东北封窗玻璃顶小阳台与北卫采光窗）
    const neCutZ = 1.42;
    const neCutY = mainRidgeY - (mainRidgeY - northEaveY) * ((mainRidgeZ - neCutZ) / (mainRidgeZ + 0.34));
    addSlopedTileQuad(
      [W + 0.62, mainRidgeY, mainRidgeZ],
      [3.98, mainRidgeY, mainRidgeZ],
      [W + 0.62, neCutY, neCutZ],
      [3.98, neCutY, neCutZ],
    );
    addRidgeCylinder([-1.52, mainRidgeY + 0.04, mainRidgeZ], [W + 0.62, mainRidgeY + 0.04, mainRidgeZ], 0.12);

    // 北主跨东山墙面
    const northGableE = new THREE.Shape();
    northGableE.moveTo(1.42, y + H);
    northGableE.lineTo(5.5, y + H);
    northGableE.lineTo(mainRidgeZ, mainRidgeY);
    northGableE.closePath();
    const sgE = new THREE.Mesh(new THREE.ExtrudeGeometry(northGableE, { depth: ET, bevelEnabled: false }), m.exteriorBrick);
    sgE.rotation.y = -Math.PI / 2;
    sgE.position.set(W + ET, 0, 0);
    roofContextGroup.add(sgE);

    // 3) 左后方（西邻位 Z: 2.88..9.88, X: -1.52..-0.08）四坡斜脊红陶瓦屋面（北接斜天沟零缺口，南接左边水泥平顶！）
    const hipRidgeNorth: [number, number, number] = [-1.52, mainRidgeY, mainRidgeZ];
    const hipApex: [number, number, number] = [-1.52, y + 3.92, 6.18];
    const hipTip: [number, number, number] = [-0.08, y + 2.74, 9.84];
    // 朝东斜瓦面（上脊 hipRidgeNorth->hipApex，下沿西北斜天沟->hipTip，排入我方后方大块黑色平地西侧）
    addSlopedTileQuad(hipRidgeNorth, hipApex, [-0.14, southFlatEaveY, 6.04], hipTip, 0.12);
    // 朝南三角斜瓦面（檐口落在左边水泥平顶北缘 Z=9.88）
    addSlopedTileQuad(hipApex, hipApex, [-1.52, y + 2.62, 9.88], hipTip, 0.12);
    addRidgeCylinder(hipApex, hipTip, 0.11, true);
    addSnowGuard([-1.46, y + 2.8, 9.62], [-0.24, y + 2.84, 9.62]);

    // 4) 东侧全长坡屋顶（Z: 3.09..13.32，东北斜天沟与北屋面无缝闭合，西坡同时汇入后方大平地与阳光房东檐！）
    const ePeakX = 4.88;
    const ePeakY = y + 4.54;
    // 西坡北段 (Z: 3.09..9.90)：北缘沿东北斜天沟 (4.88,y+4.54,3.09)->(3.22,y+2.86,6.04) 严丝合缝闭合，下檐落在后方大块平地东侧
    addSlopedTileQuad(
      [ePeakX, ePeakY, 3.09],
      [ePeakX, ePeakY, 9.9],
      [3.22, southFlatEaveY, 6.04],
      [3.22, southFlatEaveY, 9.9],
    );
    // 西坡南段 (Z: 9.90..13.32)：顺同一坡角继续下探两排瓦至阳光房东玻璃檐口 (X=2.88, Y=y+2.50)，1:1 还原照片右侧瓦口外探台阶！
    addSlopedTileQuad(
      [ePeakX, ePeakY, 9.9],
      [ePeakX, ePeakY, 13.32],
      [2.88, y + 2.5, 9.9],
      [2.88, y + 2.5, 13.32],
    );
    // 东外坡 (Z: 2.88..13.32)
    addSlopedTileQuad(
      [ePeakX, ePeakY, 13.32],
      [ePeakX, mainRidgeY, mainRidgeZ],
      [W + 0.62, y + 2.52, 13.32],
      [W + 0.62, y + 2.52, mainRidgeZ],
    );
    addRidgeCylinder([ePeakX, ePeakY + 0.04, 3.05], [ePeakX, ePeakY + 0.04, 13.34], 0.12, true);
    addSnowGuard([3.02, y + 2.7, 13.18], [ePeakX - 0.08, ePeakY + 0.08, 13.18]);

    // 东南次卧山墙面 + 照片右侧标志性米白色檐口挑头包箱
    const eastFrontTri = new THREE.Shape();
    eastFrontTri.moveTo(FV.X_SUN3_E, y + 2.48);
    eastFrontTri.lineTo(W + ET, y + 2.48);
    eastFrontTri.lineTo(ePeakX, ePeakY);
    eastFrontTri.closePath();
    const eastGableWall = new THREE.Mesh(
      new THREE.ExtrudeGeometry(eastFrontTri, { depth: 0.24, bevelEnabled: false }),
      m.exteriorBrick,
    );
    eastGableWall.position.set(0, 0, FV.Z_EAST_S);
    roofContextGroup.add(eastGableWall);
    box(roofContextGroup, 2.92, y + 2.24, FV.Z_EAST_S - 0.02, 3.42, y + 2.52, 13.3, creamCorniceMat);

    for (const [vx, vz] of [
      [2.45, 3.3],
      [5.45, 3.4],
    ]) {
      const vent = new THREE.Mesh(new THREE.CylinderGeometry(0.065, 0.065, 0.52, 10), m.pvcWhite);
      vent.position.set(vx, mainRidgeY + 0.15, vz);
      roofContextGroup.add(vent);
    }

    // 3F 室内天花板（第一人称可见，留出东北玻璃顶小阳台采光！）
    box(floorCeilings.f3, -ET, y + H, -ET, FV.X_MID_E, y + H + 0.06, FV.Z_BAY4_N, m.ceilingWhite, false, false);
    box(floorCeilings.f3, FV.X_MID_E, y + H, FV.Z_NE_WALL_S, W + ET, y + H + 0.06, FV.Z_BAY4_N, m.ceilingWhite, false, false);
    box(floorCeilings.f3, FV.X_SUN3_E, y + H, FV.Z_BAY4_N, W + ET, y + H + 0.06, FV.Z_EAST_S, m.ceilingWhite, false, false);

    addLight(g, 1.5, y + H - 0.22, 7.8, 1.0);
    addLight(g, 2.0, y + H - 0.22, 2.6, 0.9);
    addLight(g, 4.6, y + H - 0.22, 11.4, 0.85);

    // =========================================================================
    // 3F 真实屋顶暴雨汇流积水模拟 & “拆凸起人字顶 → 改北高南低顺水单坡玻璃顶+通长外挂大天沟”改造模型
    // =========================================================================
    const remodeledSunRoofGroup = new THREE.Group();
    remodeledSunRoofGroup.visible = false;
    g.add(remodeledSunRoofGroup);

    const tpoGreyMat = new THREE.MeshStandardMaterial({ color: "#cfd8df", roughness: 0.48, metalness: 0.08 });
    const stainlessFlashingMat = new THREE.MeshStandardMaterial({ color: "#d6dee5", roughness: 0.26, metalness: 0.78 });
    const darkAlumBeamMat = new THREE.MeshStandardMaterial({ color: "#3b4652", roughness: 0.36, metalness: 0.62 });
    const monoGlassMat = new THREE.MeshStandardMaterial({
      color: "#bce6f7",
      roughness: 0.1,
      metalness: 0.12,
      transparent: true,
      opacity: 0.56,
    });

    // A) 改造后 1：后方大平地 (Z: 5.98..9.86, X: -0.22..3.22) 轻质顺水找坡层 + 一体化 TPO 高分子防水层（北 y+2.95 -> 南 y+2.85，2.6% 正向排水坡度）
    {
      const rZ0 = 5.98;
      const rZ1 = 9.86;
      const rLen = rZ1 - rZ0;
      const rY0 = y + 2.95;
      const rY1 = y + 2.85;
      const rAng = Math.atan2(rY0 - rY1, rLen);
      const rSlopeLen = Math.hypot(rLen, rY0 - rY1);
      const slopedRear = new THREE.Mesh(new THREE.BoxGeometry(3.44, 0.055, rSlopeLen), tpoGreyMat);
      slopedRear.position.set(1.5, (rY0 + rY1) * 0.5 - 0.02, (rZ0 + rZ1) * 0.5);
      slopedRear.rotation.x = rAng;
      remodeledSunRoofGroup.add(slopedRear);
      xrayExemptObjects.push(slopedRear);
    }

    // B) 改造后 2：后平地南口 -> 单坡阳光房顶通宽 304 不锈钢跌水顺水披水板（从 y+2.85 平滑顺接至单坡玻璃上沿 y+2.49，高低落差 36cm 彻底杜绝倒灌！）
    {
      const apZ0 = 9.78;
      const apZ1 = 10.06;
      const apY0 = y + 2.855;
      const apY1 = y + 2.495;
      const apLen = Math.hypot(apZ1 - apZ0, apY0 - apY1);
      const apAng = Math.atan2(apY0 - apY1, apZ1 - apZ0);
      const apron = new THREE.Mesh(new THREE.BoxGeometry(3.06, 0.022, apLen), stainlessFlashingMat);
      apron.position.set(1.38, (apY0 + apY1) * 0.5, (apZ0 + apZ1) * 0.5);
      apron.rotation.x = apAng;
      remodeledSunRoofGroup.add(apron);
      xrayExemptObjects.push(apron);
    }

    // C) 改造后 3：全宽北高南低顺水单坡钢化夹胶玻璃顶 (X: -0.14..2.90, Z: 9.96..13.24, 北 y+2.49 -> 南 y+2.31)
    //    - 整体低于东侧红陶瓦下檐 (X=2.88, Y=y+2.50)，无需切割共用红陶瓦即可让东坡雨水自然顺落南排！
    //    - 仅设顺水纵向断桥铝龙骨，顶面零横向挡水压条，直伸出南门外 28cm 落入外挂大天沟！
    {
      const mX0 = -0.14;
      const mX1 = 2.9;
      const mW = mX1 - mX0;
      const mMidX = (mX0 + mX1) * 0.5;
      const mZ0 = 9.96;
      const mZ1 = 13.24;
      const mY0 = y + 2.49;
      const mY1 = y + 2.31;
      const mSlopeLen = Math.hypot(mZ1 - mZ0, mY0 - mY1);
      const mAng = Math.atan2(mY0 - mY1, mZ1 - mZ0);

      const glassPlane = new THREE.Mesh(new THREE.BoxGeometry(mW, 0.026, mSlopeLen), monoGlassMat);
      glassPlane.position.set(mMidX, (mY0 + mY1) * 0.5, (mZ0 + mZ1) * 0.5);
      glassPlane.rotation.x = mAng;
      remodeledSunRoofGroup.add(glassPlane);
      xrayExemptObjects.push(glassPlane);

      // 7 根纵向顺水断桥铝主梁（梁在玻璃下方承重，顶面仅微露 6mm 结构胶条，绝不挡水）
      for (let i = 0; i <= 6; i++) {
        const rx = mX0 + 0.04 + (i / 6) * (mW - 0.08);
        const beam = new THREE.Mesh(new THREE.BoxGeometry(0.048, 0.068, mSlopeLen - 0.04), darkAlumBeamMat);
        beam.position.set(rx, (mY0 + mY1) * 0.5 - 0.036, (mZ0 + mZ1) * 0.5);
        beam.rotation.x = mAng;
        remodeledSunRoofGroup.add(beam);
        xrayExemptObjects.push(beam);
      }
      // 玻璃下方横向加强副梁（不露在玻璃上表面，零积垢）
      for (const cz of [10.75, 11.82, 12.88]) {
        const t = (cz - mZ0) / (mZ1 - mZ0);
        const cy = mY0 + (mY1 - mY0) * t - 0.068;
        const purlin = box(remodeledSunRoofGroup, mX0 + 0.04, cy - 0.04, cz - 0.025, mX1 - 0.04, cy, cz + 0.025, darkAlumBeamMat);
        xrayExemptObjects.push(purlin);
      }

      // D) 改造后 4：东侧 304 不锈钢宽幅瓦下泛水顺水导流槽（立边插入东红瓦底部 20cm，把东坡瓦水顺直引向南外挂大天沟）
      const eastFlashing = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.018, mSlopeLen + 0.04), stainlessFlashingMat);
      eastFlashing.position.set(2.86, (mY0 + mY1) * 0.5 + 0.012, (mZ0 + mZ1) * 0.5);
      eastFlashing.rotation.x = mAng;
      eastFlashing.rotation.z = 0.14;
      remodeledSunRoofGroup.add(eastFlashing);
      xrayExemptObjects.push(eastFlashing);

      // 西侧不锈钢一体包顶泛水压边（完整包覆与左水泥平顶交界的矮埂）
      const westCap = box(remodeledSunRoofGroup, -0.29, y + 2.38, 9.86, -0.11, y + 2.61, 13.18, stainlessFlashingMat);
      xrayExemptObjects.push(westCap);

      // E) 改造后 5：借鉴隔壁不积水户型的“南前檐通长敞口外挂加宽金属大天沟 (宽220×深140mm) + 左右双 DN110 直落大立管”
      const gX0 = -0.18;
      const gX1 = 2.98;
      const gBottom = box(remodeledSunRoofGroup, gX0, y + 2.17, 13.18, gX1, y + 2.2, 13.41, darkAlumBeamMat);
      const gBack = box(remodeledSunRoofGroup, gX0, y + 2.17, 13.17, gX1, y + 2.33, 13.2, darkAlumBeamMat);
      // 外唇故意比内侧低 2.5cm：即便遇百年特大暴雨超载也只向外安全溢流，绝不向室内反水！
      const gFront = box(remodeledSunRoofGroup, gX0, y + 2.17, 13.39, gX1, y + 2.295, 13.42, darkAlumBeamMat);
      xrayExemptObjects.push(gBottom, gBack, gFront);

      for (const dpx of [0.04, 2.86]) {
        const hopper = new THREE.Mesh(new THREE.CylinderGeometry(0.085, 0.058, 0.14, 12), darkAlumBeamMat);
        hopper.position.set(dpx, y + 2.11, 13.3);
        remodeledSunRoofGroup.add(hopper);
        const riser = new THREE.Mesh(new THREE.CylinderGeometry(0.056, 0.056, 2.12, 14), m.pvcWhite);
        riser.position.set(dpx, y + 1.04, 13.3);
        remodeledSunRoofGroup.add(riser);
        xrayExemptObjects.push(hopper, riser);
      }
    }

    // === 暴雨流体粒子、积水死水区与渗漏热点 3D 动态系统 ===
    const stormGroup = new THREE.Group();
    stormGroup.visible = false;
    root.add(stormGroup);

    // 1) 漫天暴雨斜雨丝 (260 条动态雨线)
    const RAIN_COUNT = 260;
    const rainPosArr = new Float32Array(RAIN_COUNT * 6);
    const rainSeeds: { x: number; y: number; z: number; speed: number }[] = [];
    for (let i = 0; i < RAIN_COUNT; i++) {
      const rx = -1.65 + ((i * 73) % 1000) * 0.0074;
      const rz = 2.1 + ((i * 137) % 1000) * 0.0124;
      const ry = y + 2.3 + ((i * 211) % 1000) * 0.0052;
      const sp = 6.8 + (i % 7) * 0.45;
      rainSeeds.push({ x: rx, y: ry, z: rz, speed: sp });
    }
    const rainGeo = new THREE.BufferGeometry();
    rainGeo.setAttribute("position", new THREE.BufferAttribute(rainPosArr, 3));
    const rainMat = new THREE.LineBasicMaterial({
      color: "#d8eeff",
      transparent: true,
      opacity: 0.56,
    });
    const rainLines = new THREE.LineSegments(rainGeo, rainMat);
    stormGroup.add(rainLines);
    xrayExemptObjects.push(rainLines);

    // 2) 现状积水池与渗漏红色警示区 (originalWaterGroup) vs 改造后顺水畅排流线 (improvedWaterGroup)
    const originalWaterGroup = new THREE.Group();
    const improvedWaterGroup = new THREE.Group();
    improvedWaterGroup.visible = false;
    stormGroup.add(originalWaterGroup, improvedWaterGroup);

    const poolWaterMat = new THREE.MeshStandardMaterial({
      color: "#0284c7",
      emissive: "#0369a1",
      emissiveIntensity: 0.35,
      roughness: 0.12,
      metalness: 0.18,
      transparent: true,
      opacity: 0.72,
    });
    const dangerGlowMat = new THREE.MeshBasicMaterial({
      color: "#ef4444",
      transparent: true,
      opacity: 0.72,
      side: THREE.DoubleSide,
    });
    const dangerDropMat = new THREE.MeshBasicMaterial({
      color: "#f97316",
      transparent: true,
      opacity: 0.9,
    });
    const rushDropMat = new THREE.MeshBasicMaterial({
      color: "#38bdf8",
      transparent: true,
      opacity: 0.92,
    });
    const cleanDropMat = new THREE.MeshBasicMaterial({
      color: "#10b981",
      transparent: true,
      opacity: 0.92,
    });

    // 积水区 ①：后方 14㎡ 黑卷材大平地被凸起 72cm 人字顶横截形成的深积水池 (Z: 6.04..9.88, X: -0.20..3.20)
    const pondRearFlat = new THREE.Mesh(new THREE.BoxGeometry(3.4, 0.085, 3.84), poolWaterMat);
    pondRearFlat.position.set(1.5, backFlatTopY + 0.044, 7.96);
    originalWaterGroup.add(pondRearFlat);
    // 阳光房北三角背墙根部“拦河坝”红色高压渗漏带 + 卷材横向搭接缝渗漏线
    const damLeakStrip = new THREE.Mesh(new THREE.BoxGeometry(3.36, 0.09, 0.14), dangerGlowMat);
    damLeakStrip.position.set(1.5, backFlatTopY + 0.075, 9.83);
    originalWaterGroup.add(damLeakStrip);
    for (const sz of [7.56, 8.38, 9.18]) {
      const seamLeak = new THREE.Mesh(new THREE.BoxGeometry(3.26, 0.024, 0.075), dangerGlowMat);
      seamLeak.position.set(1.5, backFlatTopY + 0.088, sz);
      originalWaterGroup.add(seamLeak);
    }

    // 积水区 ②：阳光房东侧“红瓦西坡 × 玻璃东坡”V形对冲死谷积水带 (X: 2.75..3.04, Z: 9.92..12.95)
    const pondEastValley = new THREE.Mesh(new THREE.BoxGeometry(0.29, 0.07, 3.03), poolWaterMat);
    pondEastValley.position.set(2.89, y + 2.515, 11.43);
    originalWaterGroup.add(pondEastValley);
    const eastValleyLeak = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.085, 3.02), dangerGlowMat);
    eastValleyLeak.position.set(2.91, y + 2.545, 11.43);
    originalWaterGroup.add(eastValleyLeak);

    // 积水区 ③：西侧 60cm 无坡水平金属边槽积水满溢 + 前左双 90° 细管瓶颈红色气塞圈 (X: -0.13..0.45, Z: 9.88..13.04)
    const pondWestTrough = new THREE.Mesh(new THREE.BoxGeometry(0.58, 0.068, 3.15), poolWaterMat);
    pondWestTrough.position.set(0.16, y + 2.512, 11.46);
    originalWaterGroup.add(pondWestTrough);
    const westFrameLeak = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.075, 3.06), dangerGlowMat);
    westFrameLeak.position.set(0.44, y + 2.535, 11.45);
    originalWaterGroup.add(westFrameLeak);
    const chokeRing = new THREE.Mesh(new THREE.TorusGeometry(0.19, 0.036, 10, 24), dangerGlowMat);
    chokeRing.rotation.x = Math.PI / 2;
    chokeRing.position.set(0.05, y + 2.38, 13.02);
    originalWaterGroup.add(chokeRing);

    // 积水区 ④：左水泥平顶东南交界矮埂串水区 & 西斜矮墙破损压顶渗水带
    const pondLeftCorner = new THREE.Mesh(new THREE.BoxGeometry(1.18, 0.042, 2.15), poolWaterMat);
    pondLeftCorner.position.set(-0.86, y + 2.502, 11.98);
    originalWaterGroup.add(pondLeftCorner);
    const curbLeakStrip = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.07, 3.16), dangerGlowMat);
    curbLeakStrip.position.set(-0.2, y + 2.59, 11.48);
    originalWaterGroup.add(curbLeakStrip);
    const slopeWallLeak = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.07, 1.48), dangerGlowMat);
    slopeWallLeak.position.set(-0.12, y + 1.82, 13.68);
    slopeWallLeak.rotation.x = Math.atan2(1.25, 1.5);
    originalWaterGroup.add(slopeWallLeak);

    // 室内顶板向下渗漏水滴（直观展示后平地与两侧死谷积水穿透楼板/胶缝滴向下方）
    const seepDrops: { mesh: THREE.Mesh; baseX: number; baseZ: number; topY: number; phase: number }[] = [];
    const seepCoords: [number, number, number][] = [
      [0.85, 9.55, y + 2.72],
      [1.68, 9.72, y + 2.72],
      [2.48, 9.48, y + 2.72],
      [1.42, 8.38, y + 2.72],
      [2.84, 10.95, y + 2.44],
      [2.84, 12.15, y + 2.44],
      [0.38, 11.25, y + 2.42],
      [-0.06, 12.85, y + 2.38],
    ];
    seepCoords.forEach(([sx, sz, sy], idx) => {
      const dm = new THREE.Mesh(new THREE.SphereGeometry(0.052, 8, 8), dangerDropMat);
      dm.scale.set(0.8, 1.45, 0.8);
      originalWaterGroup.add(dm);
      seepDrops.push({ mesh: dm, baseX: sx, baseZ: sz, topY: sy, phase: idx * 0.37 });
    });

    // 动态屋面径流粒子路径生成器
    interface StreamParticle {
      mesh: THREE.Mesh;
      p0: THREE.Vector3;
      p1: THREE.Vector3;
      p2?: THREE.Vector3;
      speed: number;
      phase: number;
    }
    const origStreams: StreamParticle[] = [];
    const impStreams: StreamParticle[] = [];
    const dropGeo = new THREE.SphereGeometry(0.055, 8, 8);

    const addStreamSet = (
      targetGroup: THREE.Group,
      list: StreamParticle[],
      mat: THREE.Material,
      p0: [number, number, number],
      p1: [number, number, number],
      count: number,
      speed: number,
      p2?: [number, number, number],
    ) => {
      for (let i = 0; i < count; i++) {
        const mesh = new THREE.Mesh(dropGeo, mat);
        mesh.scale.set(0.85, 0.55, 1.65);
        targetGroup.add(mesh);
        list.push({
          mesh,
          p0: new THREE.Vector3(...p0),
          p1: new THREE.Vector3(...p1),
          p2: p2 ? new THREE.Vector3(...p2) : undefined,
          speed,
          phase: i / count,
        });
      }
    };

    // --- 现状径流：三面约 60㎡ 红瓦坡急流全部冲入后平地 + 东侧两坡对撞 + 挤向西侧 60cm 窄槽 ---
    for (const nx of [0.35, 1.15, 1.95, 2.75]) {
      addStreamSet(
        originalWaterGroup,
        origStreams,
        rushDropMat,
        [nx, y + 4.55, 3.08],
        [nx, backFlatTopY + 0.08, 6.08],
        4,
        0.72,
        [nx * 0.35 + 0.05, backFlatTopY + 0.09, 9.72],
      );
    }
    for (const wz of [4.6, 6.4, 8.2]) {
      addStreamSet(
        originalWaterGroup,
        origStreams,
        rushDropMat,
        [-1.42, y + 3.85, wz],
        [-0.16, backFlatTopY + 0.08, Math.min(9.6, wz + 0.9)],
        3,
        0.68,
        [0.14, y + 2.55, 12.88],
      );
    }
    for (const ez of [4.8, 6.8, 8.6]) {
      addStreamSet(
        originalWaterGroup,
        origStreams,
        rushDropMat,
        [4.78, y + 4.48, ez],
        [3.2, backFlatTopY + 0.08, ez + 0.35],
        3,
        0.72,
        [1.6, backFlatTopY + 0.09, 9.76],
      );
    }
    // 东坡南段冲向阳光房东玻璃坡迎头对撞
    for (const ez of [10.45, 11.45, 12.45]) {
      addStreamSet(originalWaterGroup, origStreams, rushDropMat, [4.78, y + 4.48, ez], [2.91, y + 2.56, ez], 3, 0.78);
      addStreamSet(originalWaterGroup, origStreams, rushDropMat, [1.72, y + 3.54, ez], [2.87, y + 2.56, ez], 2, 0.75);
    }
    // 阳光房西玻璃坡冲入西侧 60cm 平槽
    for (const wz of [10.45, 11.55, 12.55]) {
      addStreamSet(
        originalWaterGroup,
        origStreams,
        rushDropMat,
        [1.66, y + 3.54, wz],
        [0.24, y + 2.55, wz],
        2,
        0.74,
        [0.06, y + 2.55, 12.96],
      );
    }

    // --- 改造后径流：三面红瓦来水 -> 顺找坡后平地 -> 全宽滑上北高南低单坡玻璃顶 & 东不锈钢泛水沟 -> 南敞口大天沟 -> 左右双 DN110 直落管 ---
    for (const nx of [0.22, 0.98, 1.74, 2.5]) {
      addStreamSet(
        improvedWaterGroup,
        impStreams,
        cleanDropMat,
        [nx, y + 4.55, 3.08],
        [nx, y + 2.94, 6.1],
        5,
        0.86,
        [nx, y + 2.34, 13.26],
      );
    }
    // 东坡瓦水落入瓦下 304 不锈钢顺水侧沟直接向南排入前大天沟
    for (const ez of [5.2, 7.8, 10.6, 12.0]) {
      const midY = ez < 9.9 ? y + 2.89 : y + 2.45;
      addStreamSet(
        improvedWaterGroup,
        impStreams,
        cleanDropMat,
        [4.78, y + 4.48, ez],
        [2.84, midY, ez],
        3,
        0.88,
        [2.84, y + 2.28, 13.3],
      );
    }
    // 南外挂敞口大天沟汇流并沿左右双根 DN110 大立管高速垂直排走
    addStreamSet(improvedWaterGroup, impStreams, cleanDropMat, [1.38, y + 2.24, 13.3], [0.04, y + 2.22, 13.3], 4, 0.92, [0.04, y + 0.15, 13.3]);
    addStreamSet(improvedWaterGroup, impStreams, cleanDropMat, [1.48, y + 2.24, 13.3], [2.86, y + 2.22, 13.3], 4, 0.92, [2.86, y + 0.15, 13.3]);

    stormGroup.traverse((obj) => {
      if ((obj as THREE.Mesh).isMesh) xrayExemptObjects.push(obj);
    });

    const stormLabels: StormSimLabel[] = [
      {
        text: "① 后平地拦水死水区：三面60㎡红瓦水被凸起人字顶堵死渗漏",
        shortText: "① 后平地死水",
        mode: "original",
        severity: "danger",
        pos: new THREE.Vector3(1.48, y + 3.72, 7.45),
      },
      {
        text: "② 东侧对冲死谷：红瓦急流撞玻璃坡+米白挑檐堵口倒灌",
        shortText: "② 东对冲死谷",
        mode: "original",
        severity: "danger",
        pos: new THREE.Vector3(3.38, y + 3.12, 11.15),
      },
      {
        text: "③ 西60cm平槽瓶颈：全顶水挤窄槽+双90°细管气塞漫溢",
        shortText: "③ 西窄槽气塞",
        mode: "original",
        severity: "danger",
        pos: new THREE.Vector3(0.32, y + 2.88, 12.28),
      },
      {
        text: "④ 左平顶矮埂与西斜墙缝：窄槽满溢串水渗入墙腔砂浆层",
        shortText: "④ 左矮埂斜墙",
        mode: "original",
        severity: "danger",
        pos: new THREE.Vector3(-0.74, y + 2.88, 10.95),
      },
      {
        text: "✓ 拆人字顶改顺水单坡玻璃：后平地找坡上压玻璃，全宽直排",
        shortText: "✓ 顺水单坡玻璃",
        mode: "improved",
        severity: "ok",
        pos: new THREE.Vector3(1.42, y + 3.45, 7.75),
      },
      {
        text: "✓ 东侧304不锈钢瓦下顺水沟：无需切瓦，引流向南零对冲",
        shortText: "✓ 东不锈钢顺水沟",
        mode: "improved",
        severity: "ok",
        pos: new THREE.Vector3(3.25, y + 3.02, 11.1),
      },
      {
        text: "✓ 隔壁同款南檐通长敞口大天沟 + 左右双DN110直落立管",
        shortText: "✓ 南通长天沟双立管",
        mode: "improved",
        severity: "ok",
        pos: new THREE.Vector3(1.42, y + 2.68, 13.56),
      },
    ];

    let isStormActive = false;
    let isRemodeled = false;
    const syncRoofAndStormGroups = () => {
      stormGroup.visible = isStormActive;
      const showRemodel = isStormActive && isRemodeled;
      originalSunRoofGroup.visible = !showRemodel;
      remodeledSunRoofGroup.visible = showRemodel;
      originalWaterGroup.visible = isStormActive && !isRemodeled;
      improvedWaterGroup.visible = showRemodel;
    };

    const tmpPos = new THREE.Vector3();
    stormSim = {
      labels: stormLabels,
      focusPos: [-0.85, y + 9.15, 20.35],
      focusTarget: [1.5, y + 2.68, 9.75],
      setActive: (active: boolean) => {
        isStormActive = active;
        syncRoofAndStormGroups();
      },
      setRemodeledRoof: (remodeled: boolean) => {
        isRemodeled = remodeled;
        syncRoofAndStormGroups();
      },
      update: (elapsed: number, dt: number) => {
        // 更新斜雨线
        const minY = y + 2.25;
        const spanY = 5.2;
        for (let i = 0; i < RAIN_COUNT; i++) {
          const s = rainSeeds[i];
          s.y -= s.speed * dt;
          if (s.y < minY) s.y += spanY;
          const base = i * 6;
          rainPosArr[base] = s.x;
          rainPosArr[base + 1] = s.y;
          rainPosArr[base + 2] = s.z;
          rainPosArr[base + 3] = s.x + 0.07;
          rainPosArr[base + 4] = s.y + 0.44;
          rainPosArr[base + 5] = s.z - 0.05;
        }
        rainGeo.attributes.position.needsUpdate = true;

        const pulse = 0.5 + 0.5 * Math.sin(elapsed * 4.2);
        if (!isRemodeled) {
          pondRearFlat.position.y = backFlatTopY + 0.042 + Math.sin(elapsed * 2.8) * 0.008;
          dangerGlowMat.opacity = 0.46 + pulse * 0.42;
          chokeRing.scale.setScalar(0.92 + pulse * 0.24);
          for (const sd of seepDrops) {
            const t = (elapsed * 0.75 + sd.phase) % 1;
            sd.mesh.position.set(sd.baseX, sd.topY - t * 0.88, sd.baseZ);
            sd.mesh.scale.setScalar(1 - t * 0.35);
          }
          for (const sp of origStreams) {
            const t = (elapsed * sp.speed + sp.phase) % 1;
            if (sp.p2) {
              if (t < 0.52) tmpPos.lerpVectors(sp.p0, sp.p1, t / 0.52);
              else tmpPos.lerpVectors(sp.p1, sp.p2, (t - 0.52) / 0.48);
            } else {
              tmpPos.lerpVectors(sp.p0, sp.p1, t);
            }
            sp.mesh.position.copy(tmpPos);
          }
        } else {
          for (const sp of impStreams) {
            const t = (elapsed * sp.speed + sp.phase) % 1;
            if (sp.p2) {
              if (t < 0.48) tmpPos.lerpVectors(sp.p0, sp.p1, t / 0.48);
              else tmpPos.lerpVectors(sp.p1, sp.p2, (t - 0.48) / 0.52);
            } else {
              tmpPos.lerpVectors(sp.p0, sp.p1, t);
            }
            sp.mesh.position.copy(tmpPos);
          }
        }
      },
    };
  }

  return {
    root,
    floorMeshes,
    floorGroups,
    floorCeilings,
    floorMeshesByFloor,
    stairClickMeshes,
    ceilingGroup,
    roofContextGroup,
    sunPatchGroup,
    interiorLights,
    doors,
    doorClickTargets,
    ledMaterials,
    xrayExemptObjects,
    stormSim,
  };
}
