import * as THREE from "three";
import type { BuiltOverlay, OverlayNodeLabel } from "../types";
import { FV } from "./floorplan";

type Pt3 = [number, number, number];
type LayerKey = "hvac" | "cold" | "hot" | "power" | "net" | "drain";

/**
 * 整栋 4 层别墅 100% 基于 2015 年 8 段水电隐蔽工程实拍视频逐帧还原：
 *  - power (红)：强电 PVC 穿线管 + 地面沿墙走管 + 垂直墙槽 + 86 暗盒 + 顶面八角灯盒 + 3 处配电箱
 *  - net   (蓝)：弱电/网线/电视信号蓝色穿线管束（含 B1 标志性 7 管并排主干束、2F/3F 穿梁与过门蓝管束、弱电箱）
 *  - cold  (绿)：皮尔萨绿色 PPR 冷水给水管 + 各卫浴/厨房/阳台洗衣机角阀立管
 *  - hot   (橙+黑保温套环)：黑色保温套包覆 PPR 热水给水管（含 1F 地面走边、2F 南卫走顶下垂、2F 北卫与 3F 干区绕柱）
 *  - hvac  (紫+白冷凝管+白管卡)：全屋 8 台暗装中央空调风管机 + 黑色双保温铜管 + 白色 PVC 冷凝水管与双联白管卡
 *  - drain (灰白)：东北卫浴 4 立管群(含检查口+存水弯) + 厨房 3 立管 + 2F 南卫立管 + 马桶/台盆/淋浴/洗衣机排水口
 */
export function buildFullVillaOverlay(): BuiltOverlay {
  const root = new THREE.Group();
  root.visible = false;

  const layers: Record<LayerKey, THREE.Group> = {
    hvac: new THREE.Group(),
    cold: new THREE.Group(),
    hot: new THREE.Group(),
    power: new THREE.Group(),
    net: new THREE.Group(),
    drain: new THREE.Group(),
  };
  (Object.values(layers) as THREE.Group[]).forEach((g) => root.add(g));

  const mats = {
    hvac: new THREE.MeshStandardMaterial({
      color: "#8b5cf6",
      emissive: "#5b21b6",
      emissiveIntensity: 0.42,
      roughness: 0.3,
    }),
    hvacCopperBlack: new THREE.MeshStandardMaterial({
      color: "#3b2e58",
      emissive: "#4c1d95",
      emissiveIntensity: 0.38,
      roughness: 0.36,
    }),
    hvacCondensate: new THREE.MeshStandardMaterial({
      color: "#e2e8f0",
      emissive: "#64748b",
      emissiveIntensity: 0.22,
      roughness: 0.3,
    }),
    hvacGalvanized: new THREE.MeshStandardMaterial({
      color: "#a78bfa",
      emissive: "#5b21b6",
      emissiveIntensity: 0.35,
      roughness: 0.25,
      metalness: 0.6,
    }),
    cold: new THREE.MeshStandardMaterial({
      color: "#16a34a",
      emissive: "#15803d",
      emissiveIntensity: 0.46,
      roughness: 0.28,
    }),
    hot: new THREE.MeshStandardMaterial({
      color: "#f97316",
      emissive: "#c2410c",
      emissiveIntensity: 0.48,
      roughness: 0.28,
    }),
    hotSleeve: new THREE.MeshStandardMaterial({
      color: "#27272a",
      emissive: "#7c2d12",
      emissiveIntensity: 0.25,
      roughness: 0.55,
    }),
    power: new THREE.MeshStandardMaterial({
      color: "#ef4444",
      emissive: "#b91c1c",
      emissiveIntensity: 0.5,
      roughness: 0.28,
    }),
    powerPanel: new THREE.MeshStandardMaterial({
      color: "#991b1b",
      emissive: "#7f1d1d",
      emissiveIntensity: 0.45,
      roughness: 0.35,
      metalness: 0.4,
    }),
    net: new THREE.MeshStandardMaterial({
      color: "#2563eb",
      emissive: "#1d4ed8",
      emissiveIntensity: 0.52,
      roughness: 0.28,
    }),
    netPanel: new THREE.MeshStandardMaterial({
      color: "#1e40af",
      emissive: "#2563eb",
      emissiveIntensity: 0.6,
      roughness: 0.3,
      metalness: 0.4,
    }),
    drain: new THREE.MeshStandardMaterial({
      color: "#94a3b8",
      emissive: "#475569",
      emissiveIntensity: 0.35,
      roughness: 0.35,
    }),
    clampWhite: new THREE.MeshStandardMaterial({
      color: "#f8fafc",
      emissive: "#94a3b8",
      emissiveIntensity: 0.3,
      roughness: 0.3,
    }),
  };

  const labels: OverlayNodeLabel[] = [];
  const upVec = new THREE.Vector3(0, 1, 0);

  function addPipe(
    layerKey: LayerKey,
    pts: Pt3[],
    radius = 0.018,
    customMat?: THREE.Material,
    withSleeveRings = false,
  ) {
    const mat = customMat ?? mats[layerKey];
    for (let i = 0; i < pts.length - 1; i++) {
      const a = new THREE.Vector3(...pts[i]);
      const b = new THREE.Vector3(...pts[i + 1]);
      const dir = b.clone().sub(a);
      const len = dir.length();
      if (len < 0.001) continue;
      const dirNorm = dir.clone().normalize();
      const cyl = new THREE.Mesh(new THREE.CylinderGeometry(radius, radius, len, 8), mat);
      cyl.position.copy(a).add(b).multiplyScalar(0.5);
      cyl.quaternion.setFromUnitVectors(upVec, dirNorm);
      layers[layerKey].add(cyl);

      const joint = new THREE.Mesh(new THREE.SphereGeometry(radius * 1.18, 7, 7), mat);
      joint.position.copy(a);
      layers[layerKey].add(joint);
      if (i === pts.length - 2) {
        const endJoint = new THREE.Mesh(new THREE.SphereGeometry(radius * 1.18, 7, 7), mat);
        endJoint.position.copy(b);
        layers[layerKey].add(endJoint);
      }

      // 还原实拍热水 PPR 管外的黑色橡塑保温套管分段质感
      if (withSleeveRings && len > 0.35) {
        const sleeveLen = Math.max(0.12, len - 0.14);
        const sleeve = new THREE.Mesh(
          new THREE.CylinderGeometry(radius * 1.32, radius * 1.32, sleeveLen, 8),
          mats.hotSleeve,
        );
        sleeve.position.copy(a).add(b).multiplyScalar(0.5);
        sleeve.quaternion.setFromUnitVectors(upVec, dirNorm);
        layers[layerKey].add(sleeve);
      }
    }
  }

  /** 还原实拍并排多根线管束（如 B1 七根并排蓝色网线管、强电三联主干管） */
  function addParallelBundle(
    layerKey: LayerKey,
    pts: Pt3[],
    count: number,
    spacing: number,
    offsetAxis: "x" | "z" | "y",
    radius = 0.013,
  ) {
    const half = (count - 1) * 0.5;
    for (let k = 0; k < count; k++) {
      const delta = (k - half) * spacing;
      const shifted: Pt3[] = pts.map(([x, y, z]) =>
        offsetAxis === "x"
          ? [x + delta, y, z]
          : offsetAxis === "z"
            ? [x, y, z + delta]
            : [x, y + delta, z],
      );
      addPipe(layerKey, shifted, radius);
    }
  }

  /** 还原实拍中央空调「双黑保温铜管 + 白PVC冷凝水管 + 白色双联管卡」组合管束 */
  function addHvacTripleLine(pts: Pt3[]) {
    const p1: Pt3[] = pts.map(([x, y, z]) => [x, y + 0.024, z]);
    const p2: Pt3[] = pts.map(([x, y, z]) => [x, y - 0.024, z]);
    const pCond: Pt3[] = pts.map(([x, y, z]) => [x + 0.032, y - 0.052, z + 0.02]);
    addPipe("hvac", p1, 0.02, mats.hvac);
    addPipe("hvac", p2, 0.016, mats.hvacCopperBlack);
    addPipe("hvac", pCond, 0.013, mats.hvacCondensate);

    // 每隔 ~0.85m 生成实拍同款白色固定管卡
    for (let i = 0; i < pts.length - 1; i++) {
      const a = new THREE.Vector3(...pts[i]);
      const b = new THREE.Vector3(...pts[i + 1]);
      const segLen = a.distanceTo(b);
      const nClamps = Math.max(1, Math.floor(segLen / 0.85));
      for (let c = 1; c <= nClamps; c++) {
        const t = c / (nClamps + 1);
        const cp = a.clone().lerp(b, t);
        const clamp = new THREE.Mesh(new THREE.BoxGeometry(0.068, 0.095, 0.042), mats.clampWhite);
        clamp.position.copy(cp);
        layers.hvac.add(clamp);
      }
    }
  }

  function addBox(
    layerKey: LayerKey,
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    d: number,
    customMat?: THREE.Material,
  ) {
    const mesh = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), customMat ?? mats[layerKey]);
    mesh.position.set(x, y, z);
    layers[layerKey].add(mesh);
    return mesh;
  }

  /** 还原实拍墙面 86 型红/蓝暗盒 + 从地面主管垂直开槽上墙的支管 */
  function addWallOutletChase(
    layerKey: "power" | "net",
    x: number,
    floorY: number,
    z: number,
    boxHeightFromFloor = 0.36,
    gangs = 1,
    wallAxis: "x" | "z" = "x",
  ) {
    addPipe(layerKey, [
      [x, floorY + 0.025, z],
      [x, floorY + boxHeightFromFloor, z],
    ], 0.013);
    for (let g = 0; g < gangs; g++) {
      const shift = (g - (gangs - 1) * 0.5) * 0.11;
      const bx = wallAxis === "z" ? x + shift : x;
      const bz = wallAxis === "x" ? z + shift : z;
      addBox(
        layerKey,
        bx,
        floorY + boxHeightFromFloor,
        bz,
        wallAxis === "x" ? 0.055 : 0.09,
        0.09,
        wallAxis === "z" ? 0.055 : 0.09,
      );
    }
  }

  /** 还原实拍顶面红色八角分线灯盒 */
  function addCeilingOctagonBox(x: number, ceilY: number, z: number) {
    const oct = new THREE.Mesh(new THREE.CylinderGeometry(0.058, 0.058, 0.045, 8), mats.power);
    oct.position.set(x, ceilY, z);
    layers.power.add(oct);
  }

  /** 还原实拍排污立管检查口与地漏接口 */
  function addDrainCleanout(x: number, y: number, z: number, radius = 0.058) {
    const ring = new THREE.Mesh(
      new THREE.CylinderGeometry(radius * 1.32, radius * 1.32, 0.08, 12),
      mats.clampWhite,
    );
    ring.position.set(x, y, z);
    layers.drain.add(ring);
  }

  function addFloorDrain(x: number, floorY: number, z: number, radius = 0.045) {
    const fd = new THREE.Mesh(
      new THREE.CylinderGeometry(radius, radius * 0.85, 0.09, 12),
      mats.drain,
    );
    fd.position.set(x, floorY + 0.035, z);
    layers.drain.add(fd);
  }

  const YB = FV.Y_B1; // -3.00
  const Y1 = FV.Y_F1; // 0.00
  const Y1L = FV.Y_F1_LIVING; // -0.18 (1F 下沉客厅地坪)
  const Y2 = FV.Y_F2; // 3.10
  const Y3 = FV.Y_F3; // 6.20

  // =========================================================================
  // 一、地下室 B1 实拍水电·网络·空调完整还原（对照《地下室电线、网线图.mov》56帧！）
  // =========================================================================
  {
    // 1) B1 东南墙强电总/分配电箱 + 10根红色强电穿线管垂直束入地（b1_elec #002, #003！）
    addBox("power", 5.05, YB + 1.78, 12.88, 0.46, 0.36, 0.14, mats.powerPanel);
    addParallelBundle("power", [[5.05, YB + 1.62, 12.88], [5.05, YB + 0.03, 12.88]], 7, 0.032, "x", 0.013);
    // 配电箱左下方 4 联红+蓝强弱电暗盒组（b1_elec #002, #003）
    addWallOutletChase("power", 4.55, YB, 12.88, 0.36, 2, "z");
    addWallOutletChase("net", 4.78, YB, 12.88, 0.36, 2, "z");

    // 2) B1 西主跨 14.46m 全长沿墙地面强电红管环线 + 南采光窗井立管 + 北高窗底红管（b1_elec #001~#036）
    addPipe("power", [
      [5.05, YB + 0.025, 12.88],
      [4.12, YB + 0.025, 12.88],
      [3.12, YB + 0.025, 14.38],
      [0.1, YB + 0.025, 14.38],
      [0.1, YB + 0.025, 0.12],
      [3.88, YB + 0.025, 0.12],
      [3.88, YB + 0.025, 4.45],
      [5.75, YB + 0.025, 4.45],
      [5.75, YB + 0.025, 1.68],
    ], 0.015);
    // B1 南采光窗井立管（b1_elec #005, #006）
    addPipe("power", [
      [1.02, YB + 0.025, 14.38],
      [1.02, YB + 0.025, 15.02],
      [1.02, YB + 1.38, 15.02],
      [1.45, YB + 1.38, 15.02],
      [1.45, YB + 2.45, 15.02],
    ], 0.013);
    // B1 中轴横向地面强电连接支管（b1_elec #010）
    addPipe("power", [
      [4.12, YB + 0.025, 9.8],
      [0.1, YB + 0.025, 9.8],
    ], 0.014);
    addPipe("power", [
      [3.88, YB + 0.025, 5.85],
      [0.1, YB + 0.025, 5.85],
    ], 0.014);
    // B1 西墙全排强电插座暗盒立管 + 中柱双联开关暗盒（b1_elec #008, #014, #017, #019, #022, #033, #050）
    for (const wz of [13.2, 11.4, 9.6, 7.6, 5.2, 2.8, 0.85]) {
      addWallOutletChase("power", 0.08, YB, wz, 0.36, wz > 9.0 ? 2 : 1, "x");
    }
    addWallOutletChase("power", 4.08, YB, 9.78, 1.32, 2, "z");
    addPipe("power", [[4.08, YB + 1.32, 9.78], [4.08, YB + 2.68, 9.78], [2.1, YB + 2.68, 11.5]], 0.013);
    addCeilingOctagonBox(2.1, YB + 2.68, 11.5);
    addWallOutletChase("power", 4.08, YB, 5.88, 1.32, 2, "z");
    addPipe("power", [[4.08, YB + 1.32, 5.88], [4.08, YB + 2.68, 5.88], [2.1, YB + 2.68, 5.88], [2.1, YB + 2.68, 2.4]], 0.013);
    addCeilingOctagonBox(2.1, YB + 2.68, 5.88);
    addCeilingOctagonBox(2.1, YB + 2.68, 2.4);

    // 3) B1 标志性「7 根并排蓝色弱电/网线主干束」+ 东北储藏间过门蓝管弧束（b1_elec #003, #004, #011, #025, #026, #048, #049！）
    addBox("net", 5.88, YB + 1.55, 3.65, 0.14, 0.48, 0.42, mats.netPanel); // B1 东北弱电汇总交换机箱
    // 过东北储藏间门头 7 管并排蓝色网线束（b1_elec #025, #026, #048, #049）
    addParallelBundle(
      "net",
      [
        [5.85, YB + 1.55, 3.65],
        [5.85, YB + 2.38, 3.65],
        [4.12, YB + 2.38, 4.45],
        [3.92, YB + 2.15, 4.88],
        [3.92, YB + 0.03, 5.15],
        [3.85, YB + 0.03, 10.6],
        [1.2, YB + 0.03, 12.6],
        [0.12, YB + 0.03, 12.8],
      ],
      6,
      0.028,
      "x",
      0.012,
    );
    // B1 办公三屏电脑桌 + 西墙影音三处弱电网口（红强电+蓝网口并排！b1_elec #008, #009, #013）
    for (const nz of [12.98, 11.58, 9.42]) {
      addPipe("net", [[1.8, YB + 0.03, 11.8], [0.1, YB + 0.03, nz]], 0.013);
      addWallOutletChase("net", 0.08, YB, nz, 0.36, 2, "x");
    }
    addPipe("net", [[3.85, YB + 0.03, 10.6], [2.45, YB + 0.03, 10.6], [2.45, YB + 0.65, 10.6]], 0.015); // 三屏办公桌网口束

    // 4) B1 两台顶装中央空调风管机 + 西墙顶全长黑色双保温铜管与白管卡（b1_elec #015, #016, #021~#024, #032~#034！）
    addBox("hvac", 0.56, YB + 2.54, 10.35, 0.52, 0.25, 1.22); // B1 南中段顶装风管机 (#015, #016)
    addBox("hvac", 0.56, YB + 2.54, 2.55, 0.52, 0.25, 1.18); // B1 北高窗左侧顶装风管机 (#023, #024)
    addHvacTripleLine([
      [4.02, YB + 2.58, 3.55],
      [0.14, YB + 2.58, 3.55],
      [0.14, YB + 2.58, 2.55],
      [0.48, YB + 2.56, 2.55],
    ]);
    addHvacTripleLine([
      [0.14, YB + 2.58, 3.55],
      [0.14, YB + 2.58, 12.85],
    ]);
    addHvacTripleLine([
      [0.14, YB + 2.58, 10.35],
      [0.48, YB + 2.56, 10.35],
    ]);

    labels.push(
      { text: "B1强电配电箱 + 10根红管垂直入地主干", layer: "power", floorId: "b1", pos: new THREE.Vector3(5.05, YB + 1.95, 12.85) },
      { text: "B1标志性7管并排蓝色网线主干束(过门头→影音/三屏桌)", layer: "net", floorId: "b1", pos: new THREE.Vector3(2.85, YB + 0.35, 11.4) },
      { text: "B1双顶装中央空调内机 + 西墙顶全长保温铜管(白管卡)", layer: "hvac", floorId: "b1", pos: new THREE.Vector3(0.65, YB + 2.48, 6.8) },
    );
  }

  // =========================================================================
  // 二、全栋贯通核心主立管井（B1 ↔ 1F ↔ 2F ↔ 3F）
  //     对照 f1_bath #005~#008, f1_all #055~#057, f2_north #017~#028, f3_bath #018~#022！
  // =========================================================================
  {
    // 1) 东北卫浴 4 立管核心束 (X=5.88, Z=3.88..4.35)：双 DN110 排污废水立管(带检查口) + DN75 通气立管 + DN50 冷凝副管
    for (const [rz, rad, hasCleanout] of [
      [3.92, 0.056, true],
      [4.12, 0.056, true],
      [4.28, 0.038, false],
      [4.42, 0.028, false],
    ] as const) {
      addPipe("drain", [[5.9, YB + 0.1, rz], [5.9, Y3 + 2.7, rz]], rad);
      if (hasCleanout) {
        for (const fy of [Y1, Y2, Y3]) addDrainCleanout(5.9, fy + 0.96, rz, rad);
      }
    }
    // 地下室顶板排污横干管（b1_elec #002, #040, #046）
    addPipe("drain", [
      [5.9, YB + 2.52, 3.92],
      [5.9, YB + 2.52, 12.75],
    ], 0.055);
    // 厨房东北角 3 根白色 PVC 排水/雨水立管束（还原 f1_all #055, #057！）
    for (const [kx, kz, kr] of [
      [3.78, 0.18, 0.052],
      [3.78, 0.36, 0.042],
      [3.78, 0.52, 0.032],
    ] as const) {
      addPipe("drain", [[kx, YB + 0.2, kz], [kx, Y3 + 2.65, kz]], kr);
    }
    // 东南 2F 南主卫专用排污立管 (X=5.92, Z=12.75，从 2F 直排至 B1 顶横干管)
    addPipe("drain", [[5.92, YB + 2.52, 12.75], [5.92, Y2 + 1.2, 12.75]], 0.054);
    addDrainCleanout(5.92, Y1 + 1.05, 12.75, 0.054);

    // 2) 全屋绿色 PPR 冷水主立管 + 黑色保温套 PPR 热水主立管（紧贴东北立管群 f2_north #017, #020, #021！）
    addPipe("cold", [
      [0.15, YB + 2.42, 3.72],
      [5.78, YB + 2.42, 3.72],
      [5.78, Y3 + 2.35, 3.72],
    ], 0.022);
    addPipe("hot", [
      [0.45, Y1 + 1.48, 0.25], // 1F 厨房燃气热水器起点
      [0.45, Y1 + 2.58, 0.25],
      [3.72, Y1 + 2.58, 0.25],
      [3.72, Y1 + 2.58, 3.62],
      [5.68, Y1 + 2.58, 3.62],
      [5.68, Y3 + 2.3, 3.62],
    ], 0.02, undefined, true);

    // 3) 全屋中央空调冷媒主立管井 (X=4.02, Z=3.55) + 强弱电垂直桥架立管 (X=4.08, Z=3.75 / 5.88)
    addHvacTripleLine([
      [4.02, YB + 2.58, 3.55],
      [4.02, Y3 + 2.58, 3.55],
    ]);
    addParallelBundle("power", [[4.12, YB + 1.8, 3.75], [4.12, Y3 + 1.75, 3.75]], 3, 0.03, "z", 0.015);
    addParallelBundle("net", [[4.05, YB + 1.8, 4.45], [4.05, Y3 + 1.75, 4.45]], 4, 0.026, "z", 0.013);
  }

  // =========================================================================
  // 三、一楼 1F 全层 + 1楼厕所 + 内退厨房 实拍还原
  //     对照《一楼水电、空调管道图.mov》60帧 & 《1楼厕所水电.MOV》25帧！
  // =========================================================================
  {
    // 1) 1F 强电配电箱（f1_all #001）+ 餐厅中柱 3 根通顶红色强电立管（f1_all #018, #019！）
    addBox("power", 4.14, Y1 + 1.68, 3.74, 0.14, 0.36, 0.42, mats.powerPanel);
    addParallelBundle("power", [[4.08, Y1 + 0.03, 5.88], [4.08, Y1 + 2.86, 5.88]], 3, 0.034, "x", 0.014);

    // 2) 1F 下沉客厅地面三联红色强电主干 + 影音墙 4 联暗盒 + 顶面沿飘窗红色照明环线与八角灯盒（f1_all #003~#016！）
    addParallelBundle(
      "power",
      [
        [4.12, Y1 + 0.025, 3.75],
        [3.78, Y1 + 0.025, 3.75],
        [3.78, Y1 + 0.025, 9.85],
        [3.78, Y1L + 0.025, 10.25],
        [3.78, Y1L + 0.025, 14.25],
      ],
      3,
      0.032,
      "x",
      0.013,
    );
    addPipe("power", [
      [3.78, Y1L + 0.025, 14.25],
      [0.12, Y1L + 0.025, 14.25],
      [0.12, Y1L + 0.025, 10.12],
      [2.82, Y1L + 0.025, 10.12],
    ], 0.014);
    // 客厅西墙与东墙强弱电插座组（f1_all #007）
    for (const lz of [10.65, 12.15, 13.75]) {
      addWallOutletChase("power", 0.08, Y1L, lz, 0.38, 2, "x");
    }
    addWallOutletChase("power", 3.88, Y1L, 12.15, 0.42, 3, "x");
    addPipe("net", [
      [4.05, Y1 + 0.03, 4.45],
      [3.62, Y1 + 0.03, 4.45],
      [3.62, Y1L + 0.03, 12.35],
      [0.1, Y1L + 0.03, 12.35],
    ], 0.013);
    addWallOutletChase("net", 3.88, Y1L, 12.48, 0.42, 2, "x");
    addWallOutletChase("net", 0.08, Y1L, 12.38, 0.38, 1, "x");

    // 1F 客厅与餐厅顶面红色照明管线 + 八角灯盒（还原 f1_all #008~#016, #020！）
    addPipe("power", [
      [4.08, Y1 + 2.86, 5.88],
      [1.92, Y1 + 2.86, 5.88],
      [1.92, Y1 + 2.86, 7.8],
    ], 0.013);
    addCeilingOctagonBox(1.92, Y1 + 2.86, 7.8); // 餐厅吊灯八角盒
    addPipe("power", [
      [4.08, Y1 + 2.86, 5.88],
      [4.08, Y1 + 2.86, 10.1],
      [0.18, Y1 + 2.86, 10.1],
      [0.18, Y1 + 2.86, 14.35],
      [3.82, Y1 + 2.86, 14.35],
      [3.82, Y1 + 2.86, 10.1],
    ], 0.013);
    addPipe("power", [[0.18, Y1 + 2.86, 12.2], [2.0, Y1 + 2.86, 12.2]], 0.013);
    addCeilingOctagonBox(2.0, Y1 + 2.86, 12.2); // 客厅水晶主灯八角盒
    addPipe("power", [[4.08, Y1 + 2.86, 10.1], [5.1, Y1 + 2.86, 11.4]], 0.013);
    addCeilingOctagonBox(5.1, Y1 + 2.86, 11.4); // 南玄关顶灯盒

    // 1F 餐边区冰箱/餐边柜插座 & 厨房全套水电（f1_all #034, #040, #052, #054~#057！）
    addPipe("power", [
      [3.78, Y1 + 0.025, 3.75],
      [0.12, Y1 + 0.025, 3.75],
      [0.12, Y1 + 0.025, 5.35],
    ], 0.014);
    addWallOutletChase("power", 0.08, Y1, 3.18, 0.45, 1, "x"); // 双门冰箱专用插座
    addWallOutletChase("power", 0.08, Y1, 4.65, 1.12, 2, "x"); // 餐边柜台面插座
    // 厨房台面电器暗盒 + 抽油烟机高插座 + 顶面弧形双红管（f1_all #052, #054）
    addPipe("power", [
      [3.78, Y1 + 0.025, 2.35],
      [3.72, Y1 + 0.025, 0.75],
      [0.14, Y1 + 0.025, 0.75],
      [0.14, Y1 + 0.025, 2.25],
    ], 0.014);
    addWallOutletChase("power", 3.78, Y1, 1.85, 1.15, 2, "x"); // 东台面微波炉/电饭煲双联插座
    addWallOutletChase("power", 3.78, Y1, 1.05, 1.15, 2, "x");
    addWallOutletChase("power", 0.08, Y1, 1.65, 2.12, 1, "x"); // 西墙油烟机高插座
    addWallOutletChase("power", 1.92, Y1, 0.08, 0.52, 1, "z"); // 北水槽下净水器/小厨宝插座
    addPipe("power", [[3.78, Y1 + 2.84, 2.45], [1.95, Y1 + 2.84, 1.35]], 0.013);
    addCeilingOctagonBox(1.95, Y1 + 2.84, 1.35);
    // 厨房北窗下双槽水槽冷热水管 + 东墙立管角阀（f1_all #034, #056）
    addPipe("cold", [
      [3.75, Y1 + 2.52, 3.72],
      [3.75, Y1 + 0.52, 0.35],
      [0.45, Y1 + 0.52, 0.12],
      [0.45, Y1 + 1.48, 0.25],
    ], 0.018);
    addPipe("cold", [[2.02, Y1 + 0.52, 0.12], [2.02, Y1 + 0.68, 0.12]], 0.016);
    addPipe("hot", [
      [0.45, Y1 + 1.38, 0.25],
      [0.45, Y1 + 0.46, 0.14],
      [1.84, Y1 + 0.46, 0.14],
      [1.84, Y1 + 0.68, 0.14],
    ], 0.017, undefined, true);
    addFloorDrain(1.92, Y1, 0.28, 0.038);

    // 3) 1F 卫生间全套水电排污 1:1 还原（对照《1楼厕所水电.MOV》#001~#025 & overall #001~#013！）
    // - 门口三根垂直红管通顶浴霸与三联开关（f1_bath #001, #002）
    addWallOutletChase("power", 4.24, Y1, 3.72, 1.32, 2, "z");
    addParallelBundle("power", [[4.24, Y1 + 1.32, 3.84], [4.24, Y1 + 2.82, 3.84]], 3, 0.026, "x", 0.012);
    addPipe("power", [[4.24, Y1 + 2.82, 3.84], [5.15, Y1 + 2.82, 4.85]], 0.013);
    addCeilingOctagonBox(5.15, Y1 + 2.82, 4.85);
    // - 1F 卫生间地面沿墙并排「绿PPR冷水 + 黑保温套PPR热水」双管环绕（f1_bath #009~#018！）
    addPipe("cold", [
      [5.78, Y1 + 0.03, 3.78],
      [5.94, Y1 + 0.03, 3.78],
      [5.94, Y1 + 0.03, 5.66],
      [4.58, Y1 + 0.03, 5.66],
    ], 0.017);
    addPipe("hot", [
      [5.68, Y1 + 0.03, 3.78],
      [5.84, Y1 + 0.03, 3.78],
      [5.84, Y1 + 0.03, 5.56],
      [4.74, Y1 + 0.03, 5.56],
    ], 0.017, undefined, true);
    // - ① 1楼马桶（东墙 Z=4.25）：冷水角阀 + DN110 排污口 + 智能马桶盖旁红色强电插座（overall #005, f1_bath #009, #010）
    addPipe("cold", [[5.94, Y1 + 0.03, 4.25], [5.94, Y1 + 0.3, 4.25]], 0.015);
    addFloorDrain(5.68, Y1, 4.25, 0.055);
    addPipe("power", [[4.24, Y1 + 0.025, 3.88], [5.94, Y1 + 0.025, 3.88], [5.94, Y1 + 0.025, 4.48]], 0.013);
    addWallOutletChase("power", 5.96, Y1, 4.48, 0.42, 1, "x");
    // - ② 1楼淋浴房（东南角）：冷热双立管并排上墙至混水阀 + 淋浴地漏（overall #007, f1_bath #014, #015）
    addPipe("cold", [[5.68, Y1 + 0.03, 5.66], [5.68, Y1 + 1.15, 5.68]], 0.016);
    addPipe("hot", [[5.52, Y1 + 0.03, 5.56], [5.52, Y1 + 1.15, 5.68]], 0.016, undefined, true);
    addFloorDrain(5.78, Y1, 5.42, 0.042);
    // - ③ 1楼欧式洗脸盆（西南墙）：冷热双角阀 + DN50 立排管 + 台盆旁红管插座与镜前灯（overall #009, f1_bath #016~#021）
    addPipe("cold", [[4.58, Y1 + 0.03, 5.66], [4.58, Y1 + 0.54, 5.68]], 0.015);
    addPipe("hot", [[4.74, Y1 + 0.03, 5.56], [4.74, Y1 + 0.54, 5.68]], 0.015, undefined, true);
    addPipe("drain", [[5.9, Y1 - 0.15, 4.12], [4.66, Y1 - 0.15, 5.6], [4.66, Y1 + 0.46, 5.6]], 0.028);
    addPipe("power", [[4.24, Y1 + 0.025, 3.88], [4.28, Y1 + 0.025, 5.66], [4.92, Y1 + 0.025, 5.66]], 0.013);
    addWallOutletChase("power", 4.92, Y1, 5.68, 1.38, 1, "z");
    // - 1F 卫生间天花板下方承接 2F 北卫排污横支管与存水弯（还原 f1_bath #003, #004！）
    addPipe("drain", [
      [5.9, Y1 + 2.68, 3.92],
      [5.45, Y1 + 2.74, 2.15],
      [5.45, Y2 + 0.05, 2.15],
    ], 0.048);

    // 4) 1F 两台顶装中央空调内机（蓝色防尘膜风管机）+ 东西双路黑色双铜管与白管卡（f1_all #015, #017, #029, #035, #044~#046！）
    addBox("hvac", 3.38, Y1 + 2.68, 10.45, 0.52, 0.25, 1.28); // 1F 客厅暗装风管机
    addBox("hvac", 3.38, Y1 + 2.68, 6.45, 0.5, 0.25, 1.15); // 1F 餐厅暗装风管机
    addHvacTripleLine([
      [4.02, Y1 + 2.74, 3.55],
      [3.9, Y1 + 2.74, 10.45],
      [3.48, Y1 + 2.7, 10.45],
    ]);
    addHvacTripleLine([
      [3.9, Y1 + 2.74, 6.45],
      [3.48, Y1 + 2.7, 6.45],
    ]);
    // 西墙顶同步冷媒连接管（还原 f1_all #032, #035, #044）
    addHvacTripleLine([
      [4.02, Y1 + 2.74, 3.55],
      [0.14, Y1 + 2.74, 3.55],
      [0.14, Y1 + 2.74, 9.8],
    ]);

    labels.push(
      { text: "1F中柱3根通顶强电红管 + 客餐厅顶面红管灯环", layer: "power", floorId: "f1", pos: new THREE.Vector3(3.95, Y1 + 1.85, 5.88) },
      { text: "1F客餐厅双中央空调风管机 + 黑色双铜管(白双联管卡)", layer: "hvac", floorId: "f1", pos: new THREE.Vector3(3.38, Y1 + 2.62, 10.45) },
      { text: "1F卫浴四立管束(带检查口) + 地面并排绿PPR冷热双管", layer: "drain", floorId: "f1", pos: new THREE.Vector3(5.82, Y1 + 1.45, 4.15) },
      { text: "1F厨房燃气热水器 → 全屋黑色保温套PPR热水起点", layer: "hot", floorId: "f1", pos: new THREE.Vector3(0.65, Y1 + 1.65, 0.35) },
    );
  }

  // =========================================================================
  // 四、二楼 2F 南主卧(男卧)+南主卫 & 北主卧+东衣柜间+北卫 实拍还原
  //     对照《二楼男卧室厕所水电图.mov》35帧 & 《二楼北卧室厕所水电.mov》31帧！
  // =========================================================================
  {
    // 1) 2F 核心立管穿梁区（f2_north #022~#028）：东北顶梁处白PVC排污存水弯 + 黑双铜管 + 4根蓝网线管 + 红强电管同框穿梁！
    addHvacTripleLine([
      [4.02, Y2 + 2.66, 3.55],
      [3.48, Y2 + 2.66, 3.15],
    ]);
    addHvacTripleLine([
      [4.02, Y2 + 2.66, 3.55],
      [3.92, Y2 + 2.66, 11.45],
      [3.48, Y2 + 2.64, 11.45],
    ]);
    addBox("hvac", 3.42, Y2 + 2.62, 3.15, 0.48, 0.24, 1.15); // 2F 北主卧风管机
    addBox("hvac", 3.42, Y2 + 2.62, 11.45, 0.48, 0.24, 1.18); // 2F 南主卧风管机

    // 2) 2F 南主卫（男卧室厕所）标志性「冷热水管走顶穿梁下垂」实拍工艺（f2_south #001~#024 & overall #014~#027！）
    // - 绿PPR冷水 + 粗黑保温套PPR热水从东北主立管沿走道顶穿进南主卫天花板，再沿淋浴房北墙垂直下垂！
    addPipe("cold", [
      [5.78, Y2 + 2.68, 3.72],
      [5.78, Y2 + 2.68, 10.02],
      [5.52, Y2 + 2.68, 10.02],
      [5.52, Y2 + 1.15, 9.96], // 2楼南淋浴房混水阀右口 (#004, #006)
      [5.52, Y2 + 0.03, 9.96],
    ], 0.017);
    addPipe("hot", [
      [5.68, Y2 + 2.64, 3.62],
      [5.68, Y2 + 2.64, 10.06],
      [5.36, Y2 + 2.64, 10.06],
      [5.36, Y2 + 1.15, 9.96], // 2楼南淋浴房混水阀左口 (#004, #006)
      [5.36, Y2 + 0.03, 9.96],
    ], 0.018, undefined, true);
    addFloorDrain(5.78, Y2, 10.35, 0.042); // 2楼南淋浴房地漏
    // - 2楼南洗衣机（西北角 X=4.52, Z=9.98，overall #014, #026）：高水嘴 + 高位红色防水插座 + 立式洗衣机排水管！
    addPipe("cold", [
      [5.52, Y2 + 0.03, 9.96],
      [4.55, Y2 + 0.03, 9.96],
      [4.55, Y2 + 1.16, 9.96],
    ], 0.015);
    addPipe("power", [
      [4.24, Y2 + 0.025, 10.05],
      [4.42, Y2 + 0.025, 9.96],
      [4.42, Y2 + 1.32, 9.96],
    ], 0.013);
    addBox("power", 4.42, Y2 + 1.32, 9.96, 0.09, 0.09, 0.055);
    addPipe("drain", [[4.68, Y2 - 0.05, 10.04], [4.68, Y2 + 0.36, 10.04]], 0.026);
    // - 2楼南洗脸盆（双台盆，东墙 Z=11.15..12.15，overall #023, f2_south #018, #019）
    addPipe("cold", [
      [5.52, Y2 + 0.03, 9.96],
      [5.96, Y2 + 0.03, 9.96],
      [5.96, Y2 + 0.03, 12.62],
    ], 0.016);
    addPipe("hot", [
      [5.36, Y2 + 0.03, 9.96],
      [5.86, Y2 + 0.03, 9.96],
      [5.86, Y2 + 0.03, 12.15],
    ], 0.016, undefined, true);
    for (const vz of [11.25, 12.02]) {
      addPipe("cold", [[5.96, Y2 + 0.03, vz], [5.98, Y2 + 0.54, vz]], 0.014);
      addPipe("hot", [[5.86, Y2 + 0.03, vz + 0.12], [5.98, Y2 + 0.54, vz + 0.12]], 0.014, undefined, true);
      addPipe("drain", [[5.92, Y2 - 0.12, 12.75], [5.92, Y2 - 0.12, vz + 0.06], [5.92, Y2 + 0.44, vz + 0.06]], 0.026);
    }
    // - 2楼南马桶（东南角 Z=12.62，overall #021, f2_south #015, #016）：冷水角阀 + DN110 排污 + 墙根双红管与插座 + 通南小阳台线管
    addPipe("cold", [[5.96, Y2 + 0.03, 12.62], [5.98, Y2 + 0.3, 12.62]], 0.014);
    addFloorDrain(5.72, Y2, 12.62, 0.055);
    addParallelBundle("power", [[4.24, Y2 + 0.025, 10.9], [4.24, Y2 + 0.025, 12.88], [5.85, Y2 + 0.025, 12.88]], 2, 0.028, "z", 0.012);
    addWallOutletChase("power", 5.65, Y2, 12.88, 0.4, 1, "z");
    addPipe("power", [[5.05, Y2 + 0.025, 12.88], [5.05, Y2 + 0.025, 13.85]], 0.012); // 通南阳台照明/插座
    // - 2F 南卫顶面穿梁红管 + 八角灯盒（f2_south #009~#012）
    addPipe("power", [[4.12, Y2 + 2.74, 9.85], [5.15, Y2 + 2.74, 11.45]], 0.013);
    addCeilingOctagonBox(5.15, Y2 + 2.74, 11.45);

    // 3) 2F 北卫生间 + 东衣柜间全套水电排污（对照《二楼北卧室厕所水电.mov》#001~#028 & overall #028~#032！）
    // - 门旁三联开关盒 + 3根垂直红管直通顶面八角分线盒（f2_north #004, #005）
    addWallOutletChase("power", 5.25, Y2, 3.28, 1.32, 3, "z");
    addParallelBundle("power", [[5.25, Y2 + 1.32, 3.22], [5.25, Y2 + 2.74, 3.22]], 3, 0.028, "x", 0.012);
    addPipe("power", [[5.25, Y2 + 2.74, 3.22], [5.15, Y2 + 2.74, 1.85]], 0.013);
    addCeilingOctagonBox(5.15, Y2 + 2.74, 1.85);
    // - 东墙根并排「绿PPR冷水 + 灰黑保温套PPR热水」供应北卫洗脸盆、马桶、淋浴房（f2_north #001, #005~#009！）
    addPipe("cold", [[5.78, Y2 + 0.03, 3.15], [5.96, Y2 + 0.03, 3.15], [5.96, Y2 + 0.03, 0.42]], 0.016);
    addPipe("hot", [[5.68, Y2 + 0.03, 3.15], [5.86, Y2 + 0.03, 3.15], [5.86, Y2 + 0.03, 0.42]], 0.016, undefined, true);
    // 2楼北洗脸盆 (Z=2.15)
    addPipe("cold", [[5.96, Y2 + 0.03, 2.08], [5.98, Y2 + 0.54, 2.08]], 0.014);
    addPipe("hot", [[5.86, Y2 + 0.03, 2.22], [5.98, Y2 + 0.54, 2.22]], 0.014, undefined, true);
    addPipe("drain", [[5.9, Y2 - 0.1, 3.05], [5.92, Y2 - 0.1, 2.15], [5.92, Y2 + 0.45, 2.15]], 0.028);
    // 2楼北马桶 (Z=1.22) + 智能马桶红管插座 (#007)
    addPipe("cold", [[5.96, Y2 + 0.03, 1.22], [5.98, Y2 + 0.3, 1.22]], 0.014);
    addFloorDrain(5.68, Y2, 1.22, 0.055);
    addPipe("power", [[5.25, Y2 + 0.025, 3.16], [5.94, Y2 + 0.025, 3.16], [5.94, Y2 + 0.025, 1.45]], 0.013);
    addWallOutletChase("power", 5.96, Y2, 1.45, 0.4, 1, "x");
    // 2楼北淋浴房 (Z=0.42，北采光窗旁双高立管 #006)
    addPipe("cold", [[5.96, Y2 + 0.03, 0.52], [5.98, Y2 + 1.16, 0.52]], 0.015);
    addPipe("hot", [[5.86, Y2 + 0.03, 0.38], [5.98, Y2 + 1.16, 0.38]], 0.015, undefined, true);
    addFloorDrain(5.45, Y2, 0.48, 0.042);

    // 4) 2F 南北两间主卧 + 套内衣帽间 地面红蓝并排强弱电管网（还原 f2_north #010~#015 & f2_south #027~#035！）
    // 北主卧过衣柜间门洞红+蓝双管并排弯头（f2_north #010~#013！）
    addPipe("power", [
      [4.12, Y2 + 0.025, 4.55],
      [3.86, Y2 + 0.025, 4.55],
      [3.86, Y2 + 0.025, 0.14],
      [0.12, Y2 + 0.025, 0.14],
      [0.12, Y2 + 0.025, 4.65],
    ], 0.014);
    addPipe("net", [
      [4.05, Y2 + 0.03, 4.42],
      [3.76, Y2 + 0.03, 4.42],
      [3.76, Y2 + 0.03, 2.05],
      [0.14, Y2 + 0.03, 2.05],
      [0.14, Y2 + 0.03, 3.85],
    ], 0.013);
    for (const bz of [0.85, 3.25, 3.95]) addWallOutletChase("power", 0.08, Y2, bz, 0.42, 2, "x");
    addWallOutletChase("net", 0.08, Y2, 3.85, 0.42, 1, "x"); // 北主卧书桌网口
    addWallOutletChase("power", 3.9, Y2, 2.05, 0.45, 2, "x"); // 北主卧电视墙强弱电 (#014, #031)
    addWallOutletChase("net", 3.9, Y2, 2.25, 0.45, 2, "x");

    // 南主卧 + 套内衣帽间 强弱电回路与门口双控开关盒（f2_south #027~#035）
    addWallOutletChase("power", 3.18, Y2, 9.85, 1.32, 2, "z");
    addPipe("power", [
      [4.12, Y2 + 0.025, 9.82],
      [3.86, Y2 + 0.025, 9.82],
      [3.86, Y2 + 0.025, 14.32],
      [0.12, Y2 + 0.025, 14.32],
      [0.12, Y2 + 0.025, 6.25],
      [2.92, Y2 + 0.025, 6.25],
    ], 0.014);
    for (const sz of [11.15, 13.68, 10.2]) addWallOutletChase("power", 0.08, Y2, sz, 0.42, 2, "x");
    addWallOutletChase("power", 3.9, Y2, 12.35, 0.45, 2, "x");
    addPipe("net", [
      [4.05, Y2 + 0.03, 4.45],
      [3.55, Y2 + 0.03, 9.95],
      [3.88, Y2 + 0.03, 12.55],
    ], 0.013);
    addWallOutletChase("net", 3.9, Y2, 12.55, 0.45, 2, "x"); // 南主卧电视网口
    addPipe("power", [[3.18, Y2 + 2.74, 9.85], [1.95, Y2 + 2.74, 12.35], [1.55, Y2 + 2.74, 7.85]], 0.013);
    addCeilingOctagonBox(1.95, Y2 + 2.74, 12.35);
    addCeilingOctagonBox(1.55, Y2 + 2.74, 7.85);
    addPipe("power", [[3.55, Y2 + 2.74, 5.85], [1.95, Y2 + 2.74, 2.25]], 0.013);
    addCeilingOctagonBox(1.95, Y2 + 2.74, 2.25);

    labels.push(
      { text: "2F南卫冷热水走顶穿梁下垂 → 淋浴/双台盆/高位洗衣机龙头", layer: "hot", floorId: "f2", pos: new THREE.Vector3(5.35, Y2 + 2.48, 10.15) },
      { text: "2F东北核心穿梁区：排污存水弯+黑双铜管+4蓝网线+红电管同框", layer: "drain", floorId: "f2", pos: new THREE.Vector3(5.65, Y2 + 2.45, 3.25) },
      { text: "2F南北主卧双风管机 + 地面红强电/蓝网线并排过门环网", layer: "net", floorId: "f2", pos: new THREE.Vector3(3.65, Y2 + 0.42, 4.45) },
    );
  }

  // =========================================================================
  // 五、三楼 3F 全层 + 敞开干区/北卫 + 封窗洗衣阳台 + 阳光房 实拍还原
  //     对照《3楼水电网络空调图.MOV》37帧 & 《3楼厕所水电图.MOV》32帧！
  // =========================================================================
  {
    // 1) 3F 走道分配电/发光蓝灯弱电暗箱（还原 f3_all #022！）
    addBox("power", 3.92, Y3 + 1.72, 5.65, 0.12, 0.3, 0.34, mats.powerPanel);
    addBox("net", 3.92, Y3 + 1.28, 5.65, 0.12, 0.28, 0.34, mats.netPanel);

    // 2) 3F 标志性「干区红砖门垛三系统并排绕柱沟槽」（还原 f3_bath #004~#009, overall #035, #036！）
    //    绿PPR冷水管 + 黑保温套PPR热水管 + 3根并排蓝色网线管 紧贴干区与北卫之间砖垛 (Z=3.42, X=3.95..4.48) 地面90°绕行！
    addPipe("cold", [
      [5.78, Y3 + 0.03, 3.68],
      [5.96, Y3 + 0.03, 3.68],
      [5.96, Y3 + 0.03, 5.15], // 供应 3F 干区洗脸盆 + 干区洗衣机
    ], 0.016);
    addPipe("cold", [
      [5.78, Y3 + 0.03, 3.68],
      [4.5, Y3 + 0.03, 3.62],
      [3.9, Y3 + 0.03, 3.62],
      [3.9, Y3 + 0.03, 3.25],
      [5.96, Y3 + 0.03, 3.25],
      [5.96, Y3 + 0.03, 0.95], // 供应 3F 北卫马桶/淋浴 + 东北封窗洗衣小阳台！
    ], 0.016);
    addPipe("hot", [
      [5.68, Y3 + 0.03, 3.58],
      [5.88, Y3 + 0.03, 3.58],
      [5.88, Y3 + 0.03, 4.18], // 3F 干区洗脸盆热水
    ], 0.016, undefined, true);
    addPipe("hot", [
      [5.68, Y3 + 0.03, 3.58],
      [3.82, Y3 + 0.03, 3.54],
      [3.82, Y3 + 0.03, 3.18],
      [5.88, Y3 + 0.03, 3.18],
      [5.88, Y3 + 0.03, 1.82], // 3F 北卫淋浴混水阀热水
    ], 0.016, undefined, true);
    // 3F 干区洗脸盆（overall #034, f3_bath #002, #003）+ 干区洗衣机 + 东北封窗阳台滚筒洗衣机水电
    addPipe("cold", [[5.96, Y3 + 0.03, 4.05], [5.98, Y3 + 0.54, 4.05]], 0.014);
    addPipe("hot", [[5.88, Y3 + 0.03, 4.18], [5.98, Y3 + 0.54, 4.18]], 0.014, undefined, true);
    addPipe("drain", [[5.9, Y3 - 0.08, 3.88], [5.92, Y3 - 0.08, 4.12], [5.92, Y3 + 0.45, 4.12]], 0.028);
    addWallOutletChase("power", 5.98, Y3, 4.32, 1.28, 1, "x");
    addPipe("cold", [[5.96, Y3 + 0.03, 5.05], [5.98, Y3 + 1.12, 5.05]], 0.014); // 干区洗衣机龙头
    addWallOutletChase("power", 5.98, Y3, 5.18, 1.25, 1, "x");
    addFloorDrain(5.78, Y3, 5.05, 0.04);
    // 3F 东北封窗玻璃顶小阳台洗衣机冷水管+地漏+双红插座（f3_all #023, #024）
    addPipe("cold", [[5.96, Y3 + 0.03, 0.95], [5.96, Y3 + 0.98, 0.95]], 0.014);
    addFloorDrain(5.65, Y3, 0.95, 0.04);
    addPipe("power", [[3.88, Y3 + 0.025, 1.2], [5.88, Y3 + 0.025, 1.2]], 0.013);
    addWallOutletChase("power", 5.88, Y3, 1.22, 1.08, 2, "z");
    // 3F 北卫内部：淋浴双高绿PPR立管 (Z=1.88) + 马桶角阀与旁侧红管防水插座 (Z=2.68)（还原 f3_bath #016, #017, #026！）
    addPipe("cold", [[5.96, Y3 + 0.03, 1.98], [5.98, Y3 + 1.16, 1.98]], 0.015);
    addPipe("hot", [[5.88, Y3 + 0.03, 1.82], [5.98, Y3 + 1.16, 1.82]], 0.015, undefined, true);
    addFloorDrain(5.52, Y3, 1.88, 0.042);
    addPipe("cold", [[5.96, Y3 + 0.03, 2.68], [5.98, Y3 + 0.3, 2.68]], 0.014);
    addFloorDrain(5.68, Y3, 2.68, 0.055);
    addPipe("power", [[4.18, Y3 + 0.025, 3.3], [5.94, Y3 + 0.025, 3.3], [5.94, Y3 + 0.025, 2.92]], 0.013);
    addWallOutletChase("power", 5.96, Y3, 2.92, 0.42, 1, "x");
    // 干区砖门垛双根垂直红开关线管 + 越过红砖隔墙顶部的蓝/红过墙线管（f3_bath #005, #006, #022, #027, #028！）
    addParallelBundle("power", [[4.18, Y3 + 0.03, 3.52], [4.18, Y3 + 2.48, 3.52]], 2, 0.14, "x", 0.013);
    addPipe("power", [[4.18, Y3 + 2.48, 3.52], [5.15, Y3 + 2.65, 2.45]], 0.013);
    addCeilingOctagonBox(5.15, Y3 + 2.65, 2.45);
    // 3F 南大露台东侧立柱洗手盆冷水管（沿东墙暗敷至 Z=13.8）
    addPipe("cold", [
      [5.96, Y3 + 0.03, 5.15],
      [5.96, Y3 + 0.03, 13.82],
      [5.96, Y3 + 0.78, 13.82],
    ], 0.014);

    // 3) 3F 三管并排蓝色网线束（绕干区砖垛 → 沿主人房东墙直走 + 分支进休闲室与东南书房！f3_bath #006~#009, #032！）
    addParallelBundle(
      "net",
      [
        [3.92, Y3 + 1.28, 5.65],
        [3.92, Y3 + 0.03, 5.65],
        [4.55, Y3 + 0.03, 3.72],
        [3.74, Y3 + 0.03, 3.72],
        [3.74, Y3 + 0.03, 0.85],
      ],
      3,
      0.026,
      "x",
      0.012,
    );
    addWallOutletChase("net", 3.8, Y3, 2.85, 0.45, 2, "x"); // 3F 主人房电视墙网口
    addPipe("net", [[3.74, Y3 + 0.03, 0.85], [0.12, Y3 + 0.03, 0.85]], 0.012);
    addWallOutletChase("net", 0.08, Y3, 1.15, 0.42, 1, "x"); // 3F 主人房书桌网口
    // 往南分支至 3F 休闲室与东南书房网口（f3_all #034）
    addPipe("net", [
      [3.92, Y3 + 0.03, 5.65],
      [3.52, Y3 + 0.03, 8.65],
      [0.12, Y3 + 0.03, 8.65],
    ], 0.012);
    addWallOutletChase("net", 0.08, Y3, 8.65, 0.42, 1, "x");
    addPipe("net", [
      [3.52, Y3 + 0.03, 8.65],
      [3.52, Y3 + 0.03, 12.75],
      [5.88, Y3 + 0.03, 12.75],
    ], 0.012);
    addWallOutletChase("net", 5.92, Y3, 12.55, 0.42, 1, "x");

    // 4) 3F 北主人房北墙标志性「U型上墙横向红色强电管环」+ 休闲室/东南房/玻璃阳光房强电红管（f3_bath #012~#015 & f3_all #004~#008, #032~#037！）
    addPipe("power", [
      [3.92, Y3 + 0.025, 5.65],
      [3.78, Y3 + 0.025, 0.14],
      [1.82, Y3 + 0.025, 0.14],
      [1.82, Y3 + 0.72, 0.08], // 北窗下实拍横向 U 型红管门框环 (#013, #014, #015)！
      [0.42, Y3 + 0.72, 0.08],
      [0.42, Y3 + 0.025, 0.14],
      [0.12, Y3 + 0.025, 0.14],
      [0.12, Y3 + 0.025, 4.35],
    ], 0.014);
    addWallOutletChase("power", 0.08, Y3, 1.92, 0.45, 2, "x");
    addWallOutletChase("power", 0.08, Y3, 4.25, 0.45, 2, "x");
    addWallOutletChase("power", 3.8, Y3, 2.65, 0.45, 2, "x");
    // 3F 休闲室 + 玻璃阳光房矮墙根红管（f3_all #004, #007, #008, #033, #034！）+ 东南书房红管
    addPipe("power", [
      [3.92, Y3 + 0.025, 5.65],
      [3.65, Y3 + 0.025, 7.85],
      [2.76, Y3 + 0.025, 7.85],
      [2.76, Y3 + 0.025, 9.55],
      [0.12, Y3 + 0.025, 9.55],
      [0.12, Y3 + 0.025, 6.18],
      [2.55, Y3 + 0.025, 6.18],
    ], 0.014);
    addWallOutletChase("power", 0.08, Y3, 8.45, 0.42, 2, "x");
    addWallOutletChase("power", 2.78, Y3, 6.95, 1.3, 2, "x");
    // 玻璃阳光房东矮墙根红色强电管（1:1 还原 f3_all #004！）
    addPipe("power", [
      [2.76, Y3 + 0.025, 9.55],
      [2.9, Y3 + 0.025, 10.05],
      [2.9, Y3 + 0.025, 12.85],
    ], 0.014);
    addWallOutletChase("power", 2.92, Y3, 12.75, 0.35, 1, "x");
    // 3F 东南次卧/书房地面沿墙红管（f3_all #032~#034）
    addPipe("power", [
      [3.65, Y3 + 0.025, 7.85],
      [3.65, Y3 + 0.025, 12.82],
      [5.92, Y3 + 0.025, 12.82],
      [5.92, Y3 + 0.025, 10.05],
    ], 0.014);
    addWallOutletChase("power", 3.55, Y3, 12.85, 0.42, 2, "z");
    addWallOutletChase("power", 5.94, Y3, 12.35, 0.42, 2, "x");
    // 3F 顶面红色照明分线管（还原 f3_all #019 & f3_bath #024, #025）
    addPipe("power", [[3.8, Y3 + 2.66, 5.65], [1.95, Y3 + 2.66, 2.85]], 0.013);
    addCeilingOctagonBox(1.95, Y3 + 2.66, 2.85);
    addPipe("power", [[3.8, Y3 + 2.66, 5.65], [1.45, Y3 + 2.66, 7.85], [4.55, Y3 + 2.66, 11.4]], 0.013);
    addCeilingOctagonBox(1.45, Y3 + 2.66, 7.85);
    addCeilingOctagonBox(4.55, Y3 + 2.66, 11.4);

    // 5) 3F 三台镀锌铁皮暗装中央空调风管机 + 黑色双保温铜管（还原 f3_all #001, #002！）
    addBox("hvac", 3.38, Y3 + 2.52, 2.95, 0.52, 0.24, 1.25, mats.hvacGalvanized); // 3F 北主人房镀锌风管机 (#002)
    addBox("hvac", 2.42, Y3 + 2.52, 7.65, 0.48, 0.24, 1.08, mats.hvacGalvanized); // 3F 休闲室镀锌风管机
    addBox("hvac", 3.55, Y3 + 2.52, 10.35, 0.48, 0.24, 1.08, mats.hvacGalvanized); // 3F 东南书房镀锌风管机
    addHvacTripleLine([
      [4.02, Y3 + 2.56, 3.55],
      [3.48, Y3 + 2.54, 2.95],
    ]);
    addHvacTripleLine([
      [4.02, Y3 + 2.56, 3.55],
      [3.88, Y3 + 2.56, 7.65],
      [2.52, Y3 + 2.54, 7.65],
    ]);
    addHvacTripleLine([
      [3.88, Y3 + 2.56, 7.65],
      [3.88, Y3 + 2.56, 10.35],
      [3.62, Y3 + 2.54, 10.35],
    ]);

    labels.push(
      { text: "3F干区砖垛地面三系统绕柱：绿冷PPR + 黑保温热PPR + 3蓝网线束", layer: "cold", floorId: "f3", pos: new THREE.Vector3(4.15, Y3 + 0.35, 3.58) },
      { text: "3F镀锌铁皮暗装中央空调风管机 + 保温铜管", layer: "hvac", floorId: "f3", pos: new THREE.Vector3(3.35, Y3 + 2.5, 2.95) },
      { text: "3F主人房北窗下U型强电红管 + 走道强/弱电双暗箱", layer: "power", floorId: "f3", pos: new THREE.Vector3(1.15, Y3 + 0.85, 0.25) },
    );
  }

  return {
    root,
    layers,
    labels,
  };
}
