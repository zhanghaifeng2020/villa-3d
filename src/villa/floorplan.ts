import { createNavigator } from "../navigation";
import type {
  FloorDef,
  MultiFloorStairSystem,
  Rect,
  RoomDef,
  RouteWaypoint,
  StairPortal,
  StairRunDef,
} from "../types";

/**
 * 整栋 4 层别墅严格按《1:100 CAD 轴网尺寸》+《IMG_2327.mov & IMG_2328.mov 全屋逐帧实拍视频》1:1 真实还原
 * 1 unit = 1.000 米；+X 向东，+Z 向南（五福临门入户前院），-Z 向北（后门厅/后院花园），+Y 向上
 *
 * CAD 轴网总尺寸核对（毫米级零误差）：
 *   东西总外宽：240 + 3960 (西跨) + 240 (中柱轴) + 1860 (东跨楼梯/卫浴/门厅) + 240 = 6540 mm (轴线 6060 mm)
 *   南北总外长：240 + 3160 (北1跨) + 240 + 2360 (北2跨) + 240 + 3660 (中3跨楼梯间) + 240 + 4560 (南4跨) + 240 = 14940 mm (轴线 14460 mm)
 *
 * 结合实拍视频逐帧修正的真实格局：
 *   1. 地下室 B1：西主跨全长 + 东南 3060 凹区全部打通无隔墙（仅保留两根独立白方柱），仅东侧设东北储藏间与楼梯下储物间；南北两端均有采光高窗。
 *   2. 一楼 1F：封闭厨房内退至北1跨 3160 内（配四扇白框玻璃推拉门、U型白橱柜、烟机灶具、水槽、微波炉电饭煲、北向三扇大窗）；门前敞开无中岛阻挡，直接右拐进后门厅与1楼卫生间！
 *   3. 二楼 2F：走道西墙为挂大幅山水画的完整实墙（无门），走道仅南北两端开门进南主卧与北主卧；中间步入式衣帽间与南主卧连为一体（两扇风景画推拉门开在南主卧北墙）！北主卧与北卫北墙均开实景窗户。
 *   4. 三楼 3F：北主人房设北向三扇大窗、南墙整排四扇推拉门衣柜，东门通封窗玻璃顶东北洗衣小阳台；北卫生间淋浴区设北窗；休闲室 + 阳光房 + 东南房 + 南大露台。
 */
export const FV = {
  EXT_T: 0.24,
  INT_T: 0.14,

  // 垂直层高标高
  Y_B1: -3.0,
  H_B1: 2.76,
  Y_F1: 0.0,
  H_F1: 2.96,
  Y_F1_LIVING: -0.18, // 1F客厅下沉两步台阶
  Y_F2: 3.1,
  H_F2: 2.86,
  Y_F3: 6.2,
  H_F3: 2.76,

  // X 轴关键坐标（西 -> 东）
  X_OUT_W: -0.24,
  X_W: 0.0, // 西主跨西内皮
  X_CLOSET2_E: 3.06, // 2F南主卧套内衣帽间东实墙（走道宽 ~1.10m，挂大幅山水画）
  X_BED3_E: 2.86, // 3F休闲室东隔墙
  X_SUN3_E: 2.96, // 3F玻璃阳光房(阳台)东墙
  X_MID_W: 3.96, // 西主跨东内皮 (3960mm)
  X_MID_E: 4.2, // 东跨西内皮 (3960 + 240)
  X_STAIR_MID: 5.16, // 三跑楼梯中空天井东缘 / 东长跑西缘
  X_E: 6.06, // 东跨东内皮 (4200 + 1860 = 6060mm)
  X_OUT_E: 6.3, // 东外皮 (6540mm 总宽)

  // Z 轴关键坐标（北 -> 南）
  Z_BACKYARD_N: -4.2,
  Z_OUT_N: -0.24,
  Z_N: 0.0, // 北1跨北内皮
  Z_NE_IN: 1.26, // 东北退台 1260mm
  Z_NE_WALL_S: 1.5, // 1F后门厅北外墙 / 3F北卫北外墙
  Z_BAY1_S: 3.16, // 北1跨南内皮 (3160mm -> 1F内退封闭厨房玻璃推拉门位置！)
  Z_BAY2_N: 3.4, // 北2跨北内皮 (3160 + 240 -> 1F卫生间北门墙位置！)
  Z_BAY2_S: 5.76, // 北2跨南内皮 (3400 + 2360 = 5760mm)
  Z_STAIR_N: 6.0, // 中3跨(楼梯间)北内皮 (5760 + 240 = 6000mm)
  Z_STAIR_WELL_N: 6.88, // 北短跑南缘
  Z_STAIR_WELL_S: 8.78, // 南短跑北缘
  Z_STAIR_S: 9.66, // 中3跨(楼梯间)南内皮 (6000 + 3660 = 9660mm)
  Z_BAY4_N: 9.9, // 南4跨北内皮 (9660 + 240 = 9900mm)
  Z_EAST_S: 12.96, // 东跨南4跨南内皮 (1F五福临门入户门 / 2F南卫阳台门 / 3F阳光房与东南房南墙)
  Z_TERR_N: 13.2, // 2F南阳台 & 3F南大露台北内缘
  Z_SOUTH: 14.46, // 南4跨西主跨南内皮 & 3F南露台南栏杆内缘
  Z_OUT_S: 14.7, // 南外皮
  Z_BAY_WIN_S: 15.35, // 1F客厅八角凸飘窗 & B1南采光井外缘
  Z_FRONTYARD_S: 19.2, // 南向入户前院南围墙
} as const;

// =========================================================================
// 三跑逆时针回字形中空楼梯系统（B1 <-> 1F <-> 2F <-> 3F 全程丝滑无闪烁连续可走！）
// =========================================================================
function createUStairRun(
  id: string,
  lowerFloorId: string,
  upperFloorId: string,
  yLower: number,
  yUpper: number,
  isTwoFlightB1 = false,
): StairRunDef {
  function evalY(x: number, z: number): number {
    let t = 0;
    if (isTwoFlightB1) {
      if (z >= 8.78) {
        t = x < 5.16 ? Math.max(0, Math.min(1, (x - 4.2) / 0.96)) * 0.28 : 0.28;
      } else if (z >= 6.62 && x >= 5.12) {
        t = 0.28 + Math.max(0, Math.min(1, (8.78 - z) / 2.16)) * 0.72;
      } else {
        t = 1.0;
      }
    } else {
      if (z >= 8.78) {
        t = x < 5.16 ? Math.max(0, Math.min(1, (x - 4.2) / 0.96)) * 0.26 : 0.26;
      } else if (z > 6.88) {
        t = 0.26 + Math.max(0, Math.min(1, (8.78 - z) / 1.9)) * 0.48;
      } else {
        t = x >= 5.16 ? 0.74 : 0.74 + Math.max(0, Math.min(1, (5.16 - x) / 0.96)) * 0.26;
      }
    }
    return yLower + (yUpper - yLower) * Math.max(0, Math.min(1, t));
  }

  function moveOnStair(x: number, z: number, dx: number, dz: number) {
    let nx = Math.max(3.92, Math.min(5.94, x + dx));
    let nz = Math.max(6.1, Math.min(9.56, z + dz));

    // 中央天井禁区 AABB 顺滑绕行
    const wellX = 5.28;
    const wellZ0 = 6.78;
    const wellZ1 = 8.88;
    if (nx < wellX && nz > wellZ0 && nz < wellZ1) {
      const penEast = wellX - nx;
      const penNorth = nz - wellZ0;
      const penSouth = wellZ1 - nz;
      if (z >= wellZ1 - 0.05 && penSouth <= penEast + 0.15) {
        nz = wellZ1;
      } else if (z <= wellZ0 + 0.05 && penNorth <= penEast + 0.15) {
        nz = wellZ0;
      } else {
        nx = wellX;
      }
    }

    // 走出下口（留足与 triggerRect.x0=4.30 的回差缓冲区，彻底杜绝楼梯口反复进出闪烁！）
    if (nz >= 8.76 && nx < 4.14) {
      return { x: 3.96, z: nz, exit: "lower" as const };
    }
    // 走出上口
    const upperExitX = isTwoFlightB1 ? 4.64 : 4.14;
    if (nz <= 6.9 && nx < upperExitX) {
      return { x: isTwoFlightB1 ? 4.38 : 3.96, z: nz, exit: "upper" as const };
    }
    return { x: nx, z: nz };
  }

  const centerlineUp = isTwoFlightB1
    ? [
        { x: 4.32, z: 9.22 },
        { x: 5.6, z: 9.22 },
        { x: 5.6, z: 6.44 },
        { x: 4.55, z: 6.44 },
      ]
    : [
        { x: 4.32, z: 9.22 },
        { x: 5.6, z: 9.22 },
        { x: 5.6, z: 6.44 },
        { x: 4.18, z: 6.44 },
      ];

  return {
    id,
    lowerFloorId,
    upperFloorId,
    yLower,
    yUpper,
    moveOnStair,
    evalY,
    centerlineUp,
  };
}

const RUN_B1_F1 = createUStairRun("b1_f1", "b1", "f1", FV.Y_B1, FV.Y_F1, true);
const RUN_F1_F2 = createUStairRun("f1_f2", "f1", "f2", FV.Y_F1, FV.Y_F2, false);
const RUN_F2_F3 = createUStairRun("f2_f3", "f2", "f3", FV.Y_F2, FV.Y_F3, false);

const PORTALS_BY_FLOOR: Record<string, StairPortal[]> = {
  b1: [
    {
      runId: "b1_f1",
      end: "lower",
      triggerRect: { x0: 4.3, z0: 8.78, x1: 5.15, z1: 9.65 },
      approachPt: { x: 3.9, z: 9.22 },
      exitPt: { x: 3.92, z: 9.22 },
    },
  ],
  f1: [
    {
      runId: "b1_f1",
      end: "upper",
      triggerRect: { x0: 4.82, z0: 6.01, x1: 5.85, z1: 6.87 },
      approachPt: { x: 4.38, z: 6.44 },
      exitPt: { x: 4.38, z: 6.44 },
    },
    {
      runId: "f1_f2",
      end: "lower",
      triggerRect: { x0: 4.3, z0: 8.78, x1: 5.15, z1: 9.65 },
      approachPt: { x: 3.9, z: 9.22 },
      exitPt: { x: 3.92, z: 9.22 },
    },
  ],
  f2: [
    {
      runId: "f1_f2",
      end: "upper",
      triggerRect: { x0: 4.3, z0: 6.01, x1: 5.15, z1: 6.87 },
      approachPt: { x: 3.68, z: 6.44 },
      exitPt: { x: 3.68, z: 6.44 },
    },
    {
      runId: "f2_f3",
      end: "lower",
      triggerRect: { x0: 4.3, z0: 8.78, x1: 5.15, z1: 9.65 },
      approachPt: { x: 3.68, z: 9.22 },
      exitPt: { x: 3.68, z: 9.22 },
    },
  ],
  f3: [
    {
      runId: "f2_f3",
      end: "upper",
      triggerRect: { x0: 4.3, z0: 6.01, x1: 5.15, z1: 6.87 },
      approachPt: { x: 3.62, z: 6.44 },
      exitPt: { x: 3.62, z: 6.44 },
    },
  ],
};

// =========================================================================
// 各楼层房间清单（100% 对应实拍视频真实格局与动线）
// =========================================================================
export const B1_ROOMS: RoomDef[] = [
  {
    id: "b1-hall",
    floorId: "b1",
    name: "地下室全打通中北大厅",
    area: "约 41㎡",
    subtitle: "南北全贯通无隔墙 · 独立白方柱 · 躺椅书架与健身区 · 北采光高窗",
    spawn: { x: 2.55, z: 7.5, yaw: Math.PI * 0.1 },
    labelPos: { x: 2.0, z: 5.4 },
    bounds: { x0: 0, z0: 0, x1: 4.2, z1: 9.66 },
  },
  {
    id: "b1-office",
    floorId: "b1",
    name: "地下室南段办公与小熊床区",
    area: "约 26㎡",
    subtitle: "与大厅完全打通 · 三屏电脑桌 + 东南敞开泰迪熊单人床区 + 南采光窗",
    spawn: { x: 2.35, z: 12.2, yaw: Math.PI * 0.15 },
    labelPos: { x: 2.1, z: 12.2 },
    bounds: { x0: 0, z0: 9.66, x1: 6.06, z1: 15.2 },
  },
  {
    id: "b1-storage",
    floorId: "b1",
    name: "地下室东侧储藏间",
    area: "约 10㎡",
    subtitle: "东北储物间(货架箱包) + 楼梯下斜顶杂物间",
    spawn: { x: 5.05, z: 4.3, yaw: 0.0 },
    labelPos: { x: 5.13, z: 3.6 },
    bounds: { x0: 4.2, z0: 1.5, x1: 6.06, z1: 5.76 },
  },
];

export const F1_ROOMS: RoomDef[] = [
  {
    id: "f1-living",
    floorId: "f1",
    name: "1楼下沉客厅",
    area: "约 19㎡",
    subtitle: "两级弧形下沉台阶 · 矮栏杆隔断 · 南凸飘窗 · 实木沙发与按摩椅",
    spawn: { x: 2.2, z: 12.1, yaw: Math.PI * 0.12 },
    labelPos: { x: 1.98, z: 12.2 },
    bounds: { x0: 0, z0: 9.9, x1: 3.96, z1: 14.46 },
  },
  {
    id: "f1-foyer",
    floorId: "f1",
    name: "1楼南门厅(玄关)",
    area: "约 5.7㎡",
    subtitle: "五福临门双开门 · 彩绘艺术玻璃屏风 · 整墙白色进门鞋柜",
    spawn: { x: 5.05, z: 11.45, yaw: 0.0 },
    labelPos: { x: 5.13, z: 11.45 },
    bounds: { x0: 4.2, z0: 9.9, x1: 6.06, z1: 12.96 },
  },
  {
    id: "f1-dining",
    floorId: "f1",
    name: "1楼餐厅与敞开餐边区",
    area: "约 26㎡",
    subtitle: "欧式白长餐桌+大镜面 · 白色餐边柜+双门冰箱 · 厨房门前宽敞直拐进厕所",
    spawn: { x: 3.1, z: 6.8, yaw: -0.15 },
    labelPos: { x: 2.1, z: 7.2 },
    bounds: { x0: 0, z0: 2.62, x1: 4.2, z1: 9.66 },
  },
  {
    id: "f1-kitchen",
    floorId: "f1",
    name: "1楼内退封闭厨房",
    area: "约 10.2㎡",
    subtitle: "内退至北端2.56m · 四扇白框玻璃移门 · U型白橱柜/烟机灶具/水槽/北向大窗",
    spawn: { x: 1.98, z: 1.55, yaw: 0.05 },
    labelPos: { x: 1.95, z: 1.38 },
    bounds: { x0: 0, z0: 0, x1: 3.92, z1: 2.56 },
  },
  {
    id: "f1-bath",
    floorId: "f1",
    name: "1楼后门厅与卫生间",
    area: "约 7.8㎡",
    subtitle: "厨房门前1.06m宽通道右拐直达 · 顶天立地白储物柜 · 贴福字后门 · 欧式淋浴客卫",
    spawn: { x: 4.85, z: 2.65, yaw: Math.PI },
    labelPos: { x: 5.13, z: 4.45 },
    bounds: { x0: 4.08, z0: 1.5, x1: 6.06, z1: 5.76 },
  },
  {
    id: "f1-frontyard",
    floorId: "f1",
    name: "南向入户前院",
    area: "约 28㎡",
    subtitle: "跳色方格石材 · 五福临门三级石阶 · 飘窗花台与绿篱",
    spawn: { x: 4.95, z: 16.4, yaw: 0.05 },
    labelPos: { x: 3.2, z: 16.8 },
    bounds: { x0: -0.6, z0: 13.0, x1: 6.6, z1: 19.2 },
  },
  {
    id: "f1-backyard",
    floorId: "f1",
    name: "北向后院花园",
    area: "约 26㎡",
    subtitle: "后门四级石阶 · 白色人字顶储物木屋 · 格栅木棚与花架",
    spawn: { x: 3.3, z: -2.2, yaw: Math.PI * 0.9 },
    labelPos: { x: 3.1, z: -2.3 },
    bounds: { x0: -0.6, z0: -4.2, x1: 6.6, z1: 0.0 },
  },
];

export const F2_ROOMS: RoomDef[] = [
  {
    id: "f2-masterA",
    floorId: "f2",
    name: "2楼南主卧室",
    area: "约 18㎡",
    subtitle: "走道南门进入 · 北墙风景推拉门直通套内衣帽间 · 东通双台盆主卫",
    spawn: { x: 2.75, z: 11.8, yaw: 0.1 },
    labelPos: { x: 2.1, z: 12.2 },
    bounds: { x0: 0, z0: 9.9, x1: 3.96, z1: 14.46 },
  },
  {
    id: "f2-closet",
    floorId: "f2",
    name: "2楼南主卧套内衣帽间",
    area: "约 11.2㎡",
    subtitle: "与南主卧连为一体(门开在南主卧北墙) · U型敞开挂衣柜 · 走道侧为实墙",
    spawn: { x: 1.65, z: 8.1, yaw: 0.0 },
    labelPos: { x: 1.5, z: 7.85 },
    bounds: { x0: 0, z0: 6.0, x1: 3.06, z1: 9.66 },
  },
  {
    id: "f2-sbath",
    floorId: "f2",
    name: "2楼南主卫与南阳台",
    area: "约 8㎡",
    subtitle: "欧式双台盆大镜柜 · 淋浴房+洗衣机 · 窄高玻璃门通南铁艺小阳台",
    spawn: { x: 4.95, z: 11.4, yaw: Math.PI },
    labelPos: { x: 5.13, z: 11.5 },
    bounds: { x0: 4.2, z0: 9.9, x1: 6.06, z1: 14.46 },
  },
  {
    id: "f2-hall",
    floorId: "f2",
    name: "2楼走道(山水画长廊)",
    area: "约 4.2㎡",
    subtitle: "西侧完整实墙挂大幅山水画(无门) · 仅南北两端开门进南北主卧",
    spawn: { x: 3.62, z: 7.85, yaw: Math.PI },
    labelPos: { x: 3.62, z: 7.85 },
    bounds: { x0: 3.06, z0: 6.0, x1: 4.2, z1: 9.66 },
  },
  {
    id: "f2-masterB",
    floorId: "f2",
    name: "2楼北主卧室",
    area: "约 22.8㎡",
    subtitle: "通长北主卧 · 北墙蓝白拼色窗帘三扇大窗 · 东门进衣柜间再通北卫",
    spawn: { x: 2.75, z: 3.2, yaw: 0.08 },
    labelPos: { x: 1.98, z: 2.6 },
    bounds: { x0: 0, z0: 0, x1: 3.96, z1: 5.76 },
  },
  {
    id: "f2-nbath",
    floorId: "f2",
    name: "2楼东衣柜间与北卫",
    area: "约 10.2㎡",
    subtitle: "整墙白衣柜过渡间 → 北侧淋浴卫生间(带北向采光窗)",
    spawn: { x: 4.95, z: 2.2, yaw: 0.0 },
    labelPos: { x: 5.13, z: 2.0 },
    bounds: { x0: 4.2, z0: 0, x1: 6.06, z1: 5.76 },
  },
];

export const F3_ROOMS: RoomDef[] = [
  {
    id: "f3-leisure",
    floorId: "f3",
    name: "3楼休闲室",
    area: "约 10.5㎡",
    subtitle: "2860×3660 · 斜铺地砖配大理石波打线 · 南通阳光房四扇拱格推拉门",
    spawn: { x: 1.52, z: 8.4, yaw: 0.04 },
    labelPos: { x: 1.45, z: 7.85 },
    bounds: { x0: 0, z0: 6.0, x1: 2.86, z1: 9.66 },
  },
  {
    id: "f3-sunroom",
    floorId: "f3",
    name: "3楼玻璃阳光房(阳台)",
    area: "约 9.1㎡",
    subtitle: "2960×3060 · 凸起人字坡玻璃顶+前挑双格雨棚 · 西侧宽平边槽",
    spawn: { x: 1.48, z: 11.4, yaw: Math.PI },
    labelPos: { x: 1.48, z: 11.4 },
    bounds: { x0: 0, z0: 9.9, x1: 2.96, z1: 12.96 },
  },
  {
    id: "f3-terrace",
    floorId: "f3",
    name: "3楼南向大露台",
    area: "约 7.6㎡",
    subtitle: "6060×1260通宽 · 铁艺观景栏杆 · 东侧户外立柱洗手盆",
    spawn: { x: 1.65, z: 13.85, yaw: -Math.PI * 0.42 },
    labelPos: { x: 2.9, z: 13.85 },
    bounds: { x0: 0, z0: 13.2, x1: 6.06, z1: 14.46 },
  },
  {
    id: "f3-study",
    floorId: "f3",
    name: "3楼东南次卧/书房",
    area: "约 9.1㎡",
    subtitle: "实木地板 · 双人床+红木四门大书柜 · 西通阳光房/南望露台",
    spawn: { x: 4.45, z: 11.4, yaw: Math.PI * 0.15 },
    labelPos: { x: 4.58, z: 11.4 },
    bounds: { x0: 3.1, z0: 9.9, x1: 6.06, z1: 12.96 },
  },
  {
    id: "f3-master",
    floorId: "f3",
    name: "3楼北主人房与封窗北阳台",
    area: "约 21㎡",
    subtitle: "北墙三扇大窗 · 南墙整排四扇推拉门衣柜 · 东通封窗玻璃顶洗衣阳台",
    spawn: { x: 2.45, z: 2.8, yaw: 0.1 },
    labelPos: { x: 1.98, z: 2.5 },
    bounds: { x0: 0, z0: 0, x1: 6.06, z1: 1.45 },
  },
  {
    id: "f3-bath",
    floorId: "f3",
    name: "3楼敞开干区与北卫",
    area: "约 8.2㎡",
    subtitle: "敞开干区(欧式洗手台+洗衣机) + 内侧独立淋浴卫生间(带北向采光窗)",
    spawn: { x: 4.85, z: 4.6, yaw: 0.0 },
    labelPos: { x: 5.13, z: 3.6 },
    bounds: { x0: 4.2, z0: 1.5, x1: 6.06, z1: 5.76 },
  },
];

export const ALL_VILLA_ROOMS: RoomDef[] = [
  ...F3_ROOMS,
  ...F2_ROOMS,
  ...F1_ROOMS,
  ...B1_ROOMS,
];

// =========================================================================
// 各平层可行走区域 + 楼梯接驳口 + 碰撞障碍物（100% 匹配实拍墙体与门洞！）
// =========================================================================
function makeFloorNav(
  walkableZones: Rect[],
  obstacles: Rect[],
  minX = -0.2,
  minZ = -0.2,
  maxX = 6.3,
  maxZ = 15.0,
) {
  return createNavigator({
    walkableZones,
    obstacles,
    minX,
    minZ,
    maxX,
    maxZ,
    cellSize: 0.16,
  });
}

// B1 平层导航：整个西主跨 (0..14.46m) + 东南小熊床区 (4.20..6.06, 9.90..12.96) 完全打通无隔墙！
const navB1 = makeFloorNav(
  [
    { x0: 0, z0: 0, x1: 4.18, z1: 14.46 }, // 全打通西主跨（南办公 -> 中厅 -> 北健身书架区！）
    { x0: 0.88, z0: 14.3, x1: 3.08, z1: 15.1 }, // 南采光窗下凹区
    { x0: 4.1, z0: 9.9, x1: 6.06, z1: 12.96 }, // 东南敞开泰迪熊单人床凹区（无隔墙直通！）
    { x0: 4.0, z0: 8.65, x1: 5.35, z1: 9.76 }, // B1上1F楼梯南起步口
    { x0: 3.9, z0: 4.0, x1: 4.45, z1: 5.0 }, // 进东北储藏间门洞
    { x0: 4.2, z0: 1.5, x1: 6.06, z1: 5.76 }, // 东北储藏间
  ],
  [
    { x0: 3.92, z0: 5.72, x1: 4.24, z1: 6.04 }, // 中北独立白方柱
    { x0: 3.92, z0: 9.62, x1: 4.24, z1: 9.94 }, // 中南独立白方柱
    { x0: 1.35, z0: 10.15, x1: 3.55, z1: 11.1 }, // 南中三屏电脑办公桌组
    { x0: 4.92, z0: 10.1, x1: 6.04, z1: 12.25 }, // 东南凹区泰迪熊单人床
    { x0: 2.35, z0: 6.8, x1: 3.25, z1: 7.75 }, // 中厅米白单人电动躺椅
    { x0: 0.02, z0: 1.2, x1: 0.62, z1: 5.2 }, // 西墙置物书架
    { x0: 5.4, z0: 1.6, x1: 6.04, z1: 3.8 }, // 东北储藏间货架
  ],
);

// 1F 平层导航：厨房内退至 Z=0..2.56；门前与 Z=3.68 卫生间墙之间留足 1.06m 宽敞右拐通道进后门厅与厕所！
const navF1 = makeFloorNav(
  [
    { x0: 0.68, z0: 0.68, x1: 3.2, z1: 2.46 }, // 内退封闭厨房内部可行走区（U型橱柜围合）
    { x0: 1.35, z0: 2.35, x1: 3.05, z1: 2.85 }, // 厨房四扇白框玻璃推拉门通道
    { x0: 0, z0: 2.64, x1: 4.18, z1: 9.66 }, // 敞开餐边区 + 餐厅（无中岛阻挡！）
    { x0: 3.4, z0: 1.55, x1: 5.54, z1: 3.66 }, // 厨房门前 1.06m 宽敞走廊直接右拐进后门厅（还原 01:51 实拍！）
    { x0: 4.35, z0: 3.52, x1: 5.1, z1: 3.98 }, // 后门厅进1楼卫生间门洞
    { x0: 4.24, z0: 3.84, x1: 6.02, z1: 5.74 }, // 1楼卫生间内部
    { x0: 4.1, z0: 5.9, x1: 5.8, z1: 7.0 }, // 1F北口下地下室平台触发区
    { x0: 4.0, z0: 8.65, x1: 5.35, z1: 9.76 }, // 1F南口上2楼起步触发区
    { x0: 2.85, z0: 9.55, x1: 4.45, z1: 10.25 }, // 餐厅-门厅-客厅弧形台阶交汇口
    { x0: 3.75, z0: 10.1, x1: 4.45, z1: 12.75 }, // 南门厅直接向西步入下沉客厅敞开门洞！
    { x0: 0, z0: 9.95, x1: 3.96, z1: 14.46 }, // 1F下沉客厅
    { x0: 4.2, z0: 9.9, x1: 6.06, z1: 12.96 }, // 1F南门厅
    { x0: 4.45, z0: 12.8, x1: 5.65, z1: 14.7 }, // 五福临门入户门与台阶通道
    { x0: -0.5, z0: 14.5, x1: 6.5, z1: 19.15 }, // 南向入户前院（南口敞开无矮石）
    { x0: 4.45, z0: -1.4, x1: 5.45, z1: 1.65 }, // 后门厅出后院台阶通道
    { x0: -0.5, z0: -3.9, x1: 6.5, z1: -1.15 }, // 北向后院花园
  ],
  [
    { x0: 3.92, z0: 5.72, x1: 4.24, z1: 6.02 }, // 餐厅东北独立方柱
    { x0: 0, z0: 2.68, x1: 0.72, z1: 5.58 }, // 敞开区西墙双开门白冰箱 + 白色餐边柜
    { x0: 1.05, z0: 6.95, x1: 2.75, z1: 8.65 }, // 欧式白色长方形六人餐桌椅组
    { x0: 0, z0: 9.72, x1: 2.8, z1: 9.98 }, // 客餐厅之间矮护栏隔断
    { x0: 0.05, z0: 10.95, x1: 0.98, z1: 13.55 }, // 客厅西墙实木沙发榻
    { x0: 0.08, z0: 13.55, x1: 0.95, z1: 14.35 }, // 客厅西南角按摩椅
    { x0: 5.55, z0: 10.0, x1: 6.06, z1: 12.7 }, // 南门厅进门鞋柜
    { x0: 5.55, z0: 1.52, x1: 6.06, z1: 3.64 }, // 后门厅整墙白储物柜
    { x0: 5.1, z0: 4.84, x1: 6.06, z1: 5.76 }, // 1F卫生间弧形淋浴房
    { x0: 0.0, z0: 14.5, x1: 4.05, z1: 15.65 }, // 前院飘窗花台
    { x0: 5.7, z0: 14.8, x1: 6.6, z1: 18.6 }, // 前院东绿篱
    { x0: -0.5, z0: -2.4, x1: 1.55, z1: -0.1 }, // 后院西木格栅棚
    { x0: 5.45, z0: -2.5, x1: 6.6, z1: -0.4 }, // 后院东白色木屋
  ],
  -0.8,
  -4.4,
  6.8,
  19.4,
);

// 2F 平层导航：走道西侧实墙无门！必须进南主卧再从南主卧北墙推拉门进中间衣帽间；北主卧进东衣柜间再通北卫！
const navF2 = makeFloorNav(
  [
    { x0: 3.2, z0: 5.95, x1: 4.18, z1: 9.7 }, // 2F走道（西墙 X=3.06..3.20 为挂山水画实墙，与衣帽间完全隔断！）
    { x0: 4.0, z0: 5.9, x1: 5.35, z1: 7.0 }, // 2F北口下1F楼梯触发区
    { x0: 4.0, z0: 8.65, x1: 5.35, z1: 9.76 }, // 2F南口上3F楼梯触发区
    { x0: 3.25, z0: 9.55, x1: 3.92, z1: 10.05 }, // 走道南端进南主卧门洞
    { x0: 0, z0: 9.9, x1: 3.96, z1: 14.46 }, // 2F南主卧室
    { x0: 1.05, z0: 9.55, x1: 2.45, z1: 10.05 }, // 南主卧北墙风景画推拉门 -> 直通套内中间衣帽间！
    { x0: 0.1, z0: 6.05, x1: 3.0, z1: 9.62 }, // 2F南主卧套内衣帽间（仅与南主卧连通！）
    { x0: 3.82, z0: 10.05, x1: 4.35, z1: 10.85 }, // 南主卧进2F南主卫门洞
    { x0: 4.2, z0: 9.9, x1: 6.06, z1: 12.96 }, // 2F南主卫
    { x0: 4.75, z0: 12.82, x1: 5.48, z1: 13.35 }, // 南主卫通南小阳台窄门洞
    { x0: 4.2, z0: 13.2, x1: 6.06, z1: 14.46 }, // 2F南铁艺小阳台
    { x0: 3.25, z0: 5.65, x1: 3.92, z1: 6.12 }, // 走道北端进北主卧门洞
    { x0: 0, z0: 0, x1: 3.96, z1: 5.76 }, // 2F北主卧室
    { x0: 3.82, z0: 4.15, x1: 4.35, z1: 4.95 }, // 北主卧东门 -> 进东侧整墙白衣柜间
    { x0: 4.2, z0: 3.4, x1: 6.06, z1: 5.76 }, // 2F东侧白衣柜过渡间
    { x0: 4.35, z0: 3.05, x1: 5.1, z1: 3.52 }, // 衣柜间北玻璃格子门 -> 进2F北卫
    { x0: 4.2, z0: 0, x1: 6.06, z1: 3.16 }, // 2F北卫生间
  ],
  [
    { x0: 0.05, z0: 11.4, x1: 2.15, z1: 13.45 }, // 南主卧大床
    { x0: 0.1, z0: 6.05, x1: 2.95, z1: 6.65 }, // 衣帽间北排敞开衣柜
    { x0: 0.05, z0: 6.65, x1: 0.62, z1: 9.2 }, // 衣帽间西排挂衣柜
    { x0: 2.45, z0: 6.65, x1: 3.02, z1: 9.2 }, // 衣帽间东排挂衣柜与抽屉
    { x0: 0.05, z0: 0.95, x1: 2.15, z1: 2.95 }, // 北主卧大床
    { x0: 5.38, z0: 3.45, x1: 6.06, z1: 5.74 }, // 2F东衣柜间整墙白衣柜
    { x0: 5.25, z0: 10.7, x1: 6.06, z1: 12.7 }, // 2F南卫双台盆柜
    { x0: 5.2, z0: 1.1, x1: 6.06, z1: 2.85 }, // 2F北卫台盆与马桶
  ],
);

// 3F 平层导航：含北主人房 + 东门通封窗玻璃顶东北洗衣小阳台 + 敞开干区进北卫 + 休闲室 + 阳光房 + 东南房 + 南大露台
const navF3 = makeFloorNav(
  [
    { x0: 0, z0: 0, x1: 3.96, z1: 5.15 }, // 3F北主人房（南墙 5.15..5.76 为整排四扇推拉门大衣柜）
    { x0: 3.02, z0: 5.05, x1: 3.85, z1: 5.95 }, // 走道进北主人房门通道
    { x0: 3.82, z0: 0.25, x1: 4.35, z1: 1.12 }, // 北主人房进封窗东北洗衣阳台玻璃门
    { x0: 4.2, z0: 0.05, x1: 6.02, z1: 1.36 }, // 3F东北封窗玻璃顶洗衣阳台
    { x0: 4.2, z0: 3.48, x1: 6.06, z1: 5.95 }, // 3F敞开干区
    { x0: 4.42, z0: 3.25, x1: 5.18, z1: 3.62 }, // 干区进3F北卫门洞
    { x0: 4.2, z0: 1.52, x1: 6.06, z1: 3.42 }, // 3F北卫生间
    { x0: 2.95, z0: 5.65, x1: 4.22, z1: 9.85 }, // 3F走道
    { x0: 4.0, z0: 5.9, x1: 5.35, z1: 7.0 }, // 3F北口下2F楼梯触发区
    { x0: 2.72, z0: 7.25, x1: 3.08, z1: 8.55 }, // 走道进休闲室双开门洞
    { x0: 0, z0: 6.0, x1: 2.86, z1: 9.66 }, // 3F休闲室
    { x0: 0.35, z0: 9.55, x1: 2.65, z1: 10.0 }, // 休闲室-阳光房四扇推拉门洞
    { x0: 0, z0: 9.9, x1: 2.96, z1: 12.96 }, // 3F玻璃阳光房(阳台)
    { x0: 0.75, z0: 12.85, x1: 2.25, z1: 13.35 }, // 阳光房-南大露台双开门洞
    { x0: 0, z0: 13.2, x1: 6.06, z1: 14.46 }, // 3F南向通宽大露台
    { x0: 3.18, z0: 9.6, x1: 3.88, z1: 10.08 }, // 走道进3F东南次卧/书房门洞
    { x0: 3.1, z0: 9.9, x1: 6.06, z1: 12.96 }, // 3F东南次卧/书房
  ],
  [
    { x0: 0.05, z0: 2.1, x1: 2.15, z1: 4.15 }, // 3F主人房红木大床
    { x0: 0.05, z0: 0.55, x1: 0.72, z1: 1.85 }, // 3F主人房西墙木书桌
    { x0: 5.3, z0: 0.72, x1: 6.02, z1: 1.36 }, // 3F东北阳台滚筒洗衣机
    { x0: 5.3, z0: 3.55, x1: 6.06, z1: 5.65 }, // 3F干区欧式洗手台与洗衣机
    { x0: 0.05, z0: 6.05, x1: 1.58, z1: 7.95 }, // 3F休闲室实木栅栏床
    { x0: 0.04, z0: 8.05, x1: 0.6, z1: 9.18 }, // 3F休闲室西墙木书桌
    { x0: 3.15, z0: 10.85, x1: 4.95, z1: 12.65 }, // 3F东南房双人床
    { x0: 5.38, z0: 9.95, x1: 6.04, z1: 12.35 }, // 3F东南房红木四门大书柜
    { x0: 5.38, z0: 13.45, x1: 6.06, z1: 14.15 }, // 3F南露台东侧立柱洗手盆
  ],
);

// 楼梯 SVG 小地图公共图元
const STAIR_MM_SVG = `
  <g stroke="rgba(39,55,45,0.45)" stroke-width="0.07" fill="rgba(2,132,199,0.10)">
    <rect x="4.2" y="6.0" width="1.86" height="3.66" />
    <rect x="4.2" y="6.88" width="0.96" height="1.9" fill="rgba(255,255,255,0.65)" />
    <line x1="4.5" y1="8.78" x2="4.5" y2="9.66" />
    <line x1="4.85" y1="8.78" x2="4.85" y2="9.66" />
    <line x1="5.16" y1="8.3" x2="6.06" y2="8.3" />
    <line x1="5.16" y1="7.8" x2="6.06" y2="7.8" />
    <line x1="5.16" y1="7.3" x2="6.06" y2="7.3" />
    <line x1="4.85" y1="6.0" x2="4.85" y2="6.88" />
    <line x1="4.5" y1="6.0" x2="4.5" y2="6.88" />
  </g>
`;

export const VILLA_FLOORS: FloorDef[] = [
  {
    id: "b1",
    label: "地下室 B1",
    shortLabel: "地下室",
    elevation: FV.Y_B1,
    ceilingHeight: FV.H_B1,
    defaultSpawn: B1_ROOMS[0].spawn,
    minimapViewBox: "-0.5 -0.5 7.1 16.2",
    minimapSvg: `
      <polygon class="mm-room" data-mm="b1-hall" points="0,0 3.96,0 3.96,1.5 4.18,1.5 4.18,9.8 6.06,9.8 6.06,12.96 3.96,12.96 3.96,14.46 3.08,14.46 3.08,15.1 0.88,15.1 0.88,14.46 0,14.46" />
      <rect class="mm-room" data-mm="b1-storage" x="4.2" y="1.5" width="1.86" height="4.26" />
      <rect x="3.94" y="5.74" width="0.28" height="0.28" fill="#5b655e" />
      <rect x="3.94" y="9.64" width="0.28" height="0.28" fill="#5b655e" />
      ${STAIR_MM_SVG}
      <text x="2.0" y="3.5">全打通大厅</text>
      <text x="2.0" y="7.8">(无隔墙贯通)</text>
      <text x="5.13" y="3.8">东储藏</text>
      <text x="5.13" y="8.0" style="font-size:0.52px;fill:#0284c7;">上1F↑</text>
      <text x="2.1" y="12.0">办公+小熊床</text>
    `,
    minimapFoot: "地下室 B1 · 全打通大空间",
    planHint: "正北朝上 · 地下室 B1（全打通无隔墙大空间，南北双采光高窗，楼梯直通1楼）",
    dollhousePos: [-7.5, FV.Y_B1 + 13.5, 20.5],
    dollhouseTarget: [3.0, FV.Y_B1 + 0.9, 7.4],
    planPos: [3.03, FV.Y_B1 + 27.5, 7.5],
    planTarget: [3.03, FV.Y_B1, 7.4],
    roomAt: (x, z) => {
      if (x >= 4.2 && z <= 5.85) return B1_ROOMS[2];
      if (z >= 9.75) return B1_ROOMS[1];
      return B1_ROOMS[0];
    },
    moveWithCollision: navB1.moveWithCollision,
    findPath: navB1.findPath,
  },
  {
    id: "f1",
    label: "一楼 1F",
    shortLabel: "1楼",
    elevation: FV.Y_F1,
    ceilingHeight: FV.H_F1,
    getGroundY: (x, z) => {
      if (z >= 14.5) return -0.44;
      if (z > 12.96 && x >= 4.1) return -0.44 * ((z - 12.96) / 1.54);
      if (z <= -1.15) return -0.52;
      if (z < 1.5 && x >= 4.1) return z < 0 ? -0.52 * Math.min(1, -z / 1.15) : 0;
      if (x < 4.05 && z >= 10.25) return FV.Y_F1_LIVING;
      if (x < 4.05 && z > 9.85) return FV.Y_F1_LIVING * ((z - 9.85) / 0.4);
      return 0;
    },
    defaultSpawn: F1_ROOMS[2].spawn,
    minimapViewBox: "-0.8 -4.5 7.7 24.2",
    minimapSvg: `
      <rect class="mm-room" data-mm="f1-backyard" x="-0.4" y="-4.1" width="6.86" height="4.0" style="fill:rgba(77,112,89,0.16);" />
      <rect class="mm-room" data-mm="f1-kitchen" x="0" y="0" width="3.9" height="2.56" />
      <rect class="mm-room" data-mm="f1-bath" x="4.08" y="1.5" width="1.98" height="4.26" />
      <rect class="mm-room" data-mm="f1-dining" x="0" y="2.62" width="4.08" height="7.04" />
      <rect class="mm-room" data-mm="f1-living" x="0" y="9.9" width="3.96" height="4.56" />
      <rect class="mm-room" data-mm="f1-foyer" x="4.2" y="9.9" width="1.86" height="3.06" />
      <rect class="mm-room" data-mm="f1-frontyard" x="-0.4" y="14.5" width="6.86" height="4.5" style="fill:rgba(77,112,89,0.16);" />
      ${STAIR_MM_SVG}
      <text x="3.03" y="-1.9">北向后院</text>
      <text x="1.95" y="1.48">内退厨房</text>
      <text x="5.08" y="2.65" style="font-size:0.5px;">后厅</text>
      <text x="5.08" y="4.85" style="font-size:0.5px;">1F卫</text>
      <text x="2.0" y="6.6">餐厅+餐边区</text>
      <text x="5.13" y="8.0" style="font-size:0.52px;fill:#0284c7;">楼梯</text>
      <text x="1.98" y="12.3">下沉客厅</text>
      <text x="5.13" y="11.6">南门厅</text>
      <text x="3.03" y="17.0">南向前院</text>
    `,
    minimapFoot: "1楼 · 厨房内退+宽廊直拐进卫",
    planHint: "正北朝上 · 1楼（厨房内退至北端2.56m，门前留足1.06m宽敞走廊直接右拐进后门厅与厕所）",
    dollhousePos: [-9.2, FV.Y_F1 + 15.6, 25.5],
    dollhouseTarget: [3.0, FV.Y_F1 + 0.8, 7.5],
    planPos: [3.03, FV.Y_F1 + 36.0, 7.5],
    planTarget: [3.03, FV.Y_F1, 7.4],
    roomAt: (x, z) => {
      if (z < -0.1) return F1_ROOMS[6];
      if (z > 14.55 || (x >= 4.1 && z > 13.15)) return F1_ROOMS[5];
      if (x >= 4.1 && z >= 9.85) return F1_ROOMS[1];
      if (z >= 9.85) return F1_ROOMS[0];
      if (x >= 4.05 && z <= 5.85) return F1_ROOMS[4];
      if (x < 4.0 && z <= 2.6) return F1_ROOMS[3];
      return F1_ROOMS[2];
    },
    moveWithCollision: navF1.moveWithCollision,
    findPath: navF1.findPath,
  },
  {
    id: "f2",
    label: "二楼 2F",
    shortLabel: "2楼",
    elevation: FV.Y_F2,
    ceilingHeight: FV.H_F2,
    defaultSpawn: F2_ROOMS[3].spawn,
    minimapViewBox: "-0.5 -0.5 7.1 15.6",
    minimapSvg: `
      <rect class="mm-room" data-mm="f2-masterB" x="0" y="0" width="3.96" height="5.76" />
      <rect class="mm-room" data-mm="f2-nbath" x="4.2" y="0" width="1.86" height="5.76" />
      <rect class="mm-room" data-mm="f2-closet" x="0" y="6.0" width="3.04" height="3.66" />
      <rect class="mm-room" data-mm="f2-hall" x="3.14" y="6.0" width="1.04" height="3.66" />
      <line x1="3.09" y1="6.0" x2="3.09" y2="9.66" stroke="#2f3e34" stroke-width="0.14" />
      <line x1="1.15" y1="9.78" x2="2.45" y2="9.78" stroke="#0284c7" stroke-width="0.14" stroke-dasharray="0.2 0.12" />
      <rect class="mm-room" data-mm="f2-masterA" x="0" y="9.9" width="3.96" height="4.56" />
      <rect class="mm-room" data-mm="f2-sbath" x="4.2" y="9.9" width="1.86" height="4.56" />
      ${STAIR_MM_SVG}
      <text x="1.98" y="2.9">北主卧</text>
      <text x="5.13" y="2.8">北卫/柜</text>
      <text x="1.5" y="7.8" style="font-size:0.52px;">南卧衣帽间</text>
      <text x="1.5" y="8.5" style="font-size:0.46px;fill:#0284c7;">↓通南主卧</text>
      <text x="3.65" y="8.0" style="font-size:0.48px;">走道</text>
      <text x="1.98" y="12.3">南主卧</text>
      <text x="5.13" y="12.1">南卫</text>
    `,
    minimapFoot: "二楼 2F · 衣帽间连通南主卧",
    planHint: "正北朝上 · 2楼（走道西墙挂山水画无门；中间衣帽间与南主卧一体连通，门开在南主卧北墙）",
    dollhousePos: [-7.8, FV.Y_F2 + 13.8, 21.8],
    dollhouseTarget: [3.0, FV.Y_F2 + 0.9, 7.3],
    planPos: [3.03, FV.Y_F2 + 27.5, 7.3],
    planTarget: [3.03, FV.Y_F2, 7.2],
    roomAt: (x, z) => {
      if (x >= 4.1 && z >= 9.85) return F2_ROOMS[2];
      if (z >= 9.85) return F2_ROOMS[0];
      if (x >= 4.1 && z <= 5.85) return F2_ROOMS[5];
      if (z <= 5.85) return F2_ROOMS[4];
      if (x < 3.1) return F2_ROOMS[1];
      return F2_ROOMS[3];
    },
    moveWithCollision: navF2.moveWithCollision,
    findPath: navF2.findPath,
  },
  {
    id: "f3",
    label: "三楼 3F",
    shortLabel: "3楼",
    elevation: FV.Y_F3,
    ceilingHeight: FV.H_F3,
    defaultSpawn: F3_ROOMS[0].spawn,
    minimapViewBox: "-0.5 -0.5 7.1 15.6",
    minimapSvg: `
      <rect class="mm-room" data-mm="f3-master" x="0" y="0" width="3.96" height="5.76" />
      <rect class="mm-room" data-mm="f3-master" x="4.2" y="0" width="1.86" height="1.38" style="fill:rgba(14,165,233,0.14);" />
      <rect class="mm-room" data-mm="f3-bath" x="4.2" y="1.5" width="1.86" height="4.26" />
      <rect class="mm-room" data-mm="f3-leisure" x="0" y="6.0" width="2.86" height="3.66" />
      <rect class="mm-room" data-mm="f3-sunroom" x="0" y="9.9" width="2.96" height="3.06" />
      <rect class="mm-room" data-mm="f3-study" x="3.1" y="9.9" width="2.96" height="3.06" />
      <rect class="mm-room" data-mm="f3-terrace" x="0" y="13.2" width="6.06" height="1.26" />
      ${STAIR_MM_SVG}
      <text x="1.98" y="2.8">北主人房</text>
      <text x="5.13" y="0.9" style="font-size:0.46px;">北阳</text>
      <text x="5.13" y="3.8">干区/卫</text>
      <text x="1.43" y="7.85">休闲室</text>
      <text x="1.48" y="11.55">阳光房</text>
      <text x="4.58" y="11.55">东南房</text>
      <text x="3.03" y="14.05">南大露台</text>
    `,
    minimapFoot: "三楼 3F · 含后墙双窗与封窗阳台",
    planHint: "正北朝上 · 3楼（北主人房带封窗洗衣阳台、独立北卫、休闲室、阳光房、东南次卧及南向大露台）",
    dollhousePos: [-7.8, FV.Y_F3 + 13.8, 21.8],
    dollhouseTarget: [3.0, FV.Y_F3 + 0.9, 7.3],
    planPos: [3.03, FV.Y_F3 + 27.5, 7.3],
    planTarget: [3.03, FV.Y_F3, 7.2],
    roomAt: (x, z) => {
      if (z >= 13.1) return F3_ROOMS[2];
      if (z >= 9.85 && x >= 3.03) return F3_ROOMS[3];
      if (z >= 9.85) return F3_ROOMS[1];
      if (x >= 4.05 && z >= 1.45 && z <= 5.85) return F3_ROOMS[5];
      if (z <= 5.85) return F3_ROOMS[4];
      return F3_ROOMS[0];
    },
    moveWithCollision: navF3.moveWithCollision,
    findPath: navF3.findPath,
  },
];

// =========================================================================
// 跨楼层连续楼梯自动寻路
// =========================================================================
const FLOOR_ORDER = ["b1", "f1", "f2", "f3"];
const RUN_BY_PAIR: Record<string, StairRunDef> = {
  "b1->f1": RUN_B1_F1,
  "f1->b1": RUN_B1_F1,
  "f1->f2": RUN_F1_F2,
  "f2->f1": RUN_F1_F2,
  "f2->f3": RUN_F2_F3,
  "f3->f2": RUN_F2_F3,
};

export const VILLA_STAIR_SYSTEM: MultiFloorStairSystem = {
  runs: [RUN_B1_F1, RUN_F1_F2, RUN_F2_F3],
  portalsByFloor: PORTALS_BY_FLOOR,
  findMultiFloorPath(startFloorId, startRunId, sx, sz, goalFloorId, gx, gz): RouteWaypoint[] {
    const floorMap = new Map(VILLA_FLOORS.map((f) => [f.id, f]));
    const waypoints: RouteWaypoint[] = [];

    let curFloorId = startFloorId;
    let cx = sx;
    let cz = sz;

    if (startRunId) {
      const run = [RUN_B1_F1, RUN_F1_F2, RUN_F2_F3].find((r) => r.id === startRunId);
      if (run) {
        const gIdx = FLOOR_ORDER.indexOf(goalFloorId);
        const lIdx = FLOOR_ORDER.indexOf(run.lowerFloorId);
        const goUp = gIdx > lIdx;
        const pts = goUp ? run.centerlineUp : [...run.centerlineUp].reverse();
        for (const p of pts) {
          waypoints.push({ x: p.x, z: p.z, stairRunId: run.id });
        }
        curFloorId = goUp ? run.upperFloorId : run.lowerFloorId;
        const exitPortal = PORTALS_BY_FLOOR[curFloorId].find(
          (p) => p.runId === run.id && p.end === (goUp ? "upper" : "lower"),
        )!;
        waypoints.push({
          x: exitPortal.exitPt.x,
          z: exitPortal.exitPt.z,
          stairRunId: null,
          floorId: curFloorId,
        });
        cx = exitPortal.exitPt.x;
        cz = exitPortal.exitPt.z;
      }
    }

    let curIdx = FLOOR_ORDER.indexOf(curFloorId);
    const goalIdx = FLOOR_ORDER.indexOf(goalFloorId);
    if (curIdx < 0 || goalIdx < 0) return [];

    while (curIdx !== goalIdx) {
      const nextIdx = curIdx < goalIdx ? curIdx + 1 : curIdx - 1;
      const nextFloorId = FLOOR_ORDER[nextIdx];
      const goUp = nextIdx > curIdx;
      const run = RUN_BY_PAIR[`${curFloorId}->${nextFloorId}`];
      const enterPortal = PORTALS_BY_FLOOR[curFloorId].find(
        (p) => p.runId === run.id && p.end === (goUp ? "lower" : "upper"),
      )!;
      const exitPortal = PORTALS_BY_FLOOR[nextFloorId].find(
        (p) => p.runId === run.id && p.end === (goUp ? "upper" : "lower"),
      )!;

      const floorNav = floorMap.get(curFloorId)!;
      const approach = floorNav.findPath(cx, cz, enterPortal.approachPt.x, enterPortal.approachPt.z);
      for (const p of approach) {
        waypoints.push({ x: p.x, z: p.z, stairRunId: null, floorId: curFloorId });
      }

      const stairPts = goUp ? run.centerlineUp : [...run.centerlineUp].reverse();
      for (const p of stairPts) {
        waypoints.push({ x: p.x, z: p.z, stairRunId: run.id });
      }

      waypoints.push({
        x: exitPortal.exitPt.x,
        z: exitPortal.exitPt.z,
        stairRunId: null,
        floorId: nextFloorId,
      });

      curFloorId = nextFloorId;
      curIdx = nextIdx;
      cx = exitPortal.exitPt.x;
      cz = exitPortal.exitPt.z;
    }

    const goalFloor = floorMap.get(goalFloorId)!;
    const finalSeg = goalFloor.findPath(cx, cz, gx, gz);
    for (const p of finalSeg) {
      waypoints.push({ x: p.x, z: p.z, stairRunId: null, floorId: goalFloorId });
    }
    return waypoints;
  },
};
