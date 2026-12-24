import type { PropertyModule } from "../types";
import { ALL_VILLA_ROOMS, FV, VILLA_FLOORS, VILLA_STAIR_SYSTEM } from "./floorplan";
import { buildFullVillaOverlay } from "./mepOverlay";
import { buildFullVilla } from "./room";

const F3 = VILLA_FLOORS[3];

export const FULL_VILLA: PropertyModule = {
  id: "villa",
  mark: "墅",
  name: "整栋别墅",
  subLabel: "四层 · 前后双院",
  metaLine: "地下室至三楼 · 水电/网络/空调",
  areaBadge: "四层 + 前后双院",
  cardDesc: "包含地下室至三楼共四层空间、回字形楼梯全程互通、红陶瓦屋顶与南北前后双院，支持查看全屋水电、网络与中央空调管线走向。",
  tags: ["四层+前后双院", "楼梯全程互通", "水电/网络/空调"],
  accentColor: "#0284c7",
  defaultSpawn: F3.defaultSpawn,
  rooms: ALL_VILLA_ROOMS,
  floors: VILLA_FLOORS,
  stairSystem: VILLA_STAIR_SYSTEM,
  defaultFloorId: "all",
  camera: {
    center: { x: FV.X_E * 0.5, z: 7.4 },
    labelHeight: FV.Y_F3 + FV.H_F3 + 0.14,
    dollhousePos: [-15.8, 17.2, 30.5],
    dollhouseTarget: [3.03, 2.8, 7.4],
    planPos: F3.planPos,
    planTarget: F3.planTarget,
    sunPos: [11.0, 24.0, 28.0],
    maxDistance: 52,
  },
  minimapViewBox: F3.minimapViewBox,
  minimapSvg: F3.minimapSvg,
  minimapFoot: F3.minimapFoot,
  planHint: F3.planHint,
  defaultOverlayOn: false,
  roomAt: F3.roomAt,
  moveWithCollision: F3.moveWithCollision,
  findPath: F3.findPath,
  buildScene: () => buildFullVilla(),
  hasStormSim: true,
  overlay: {
    buttonLabel: "水电·网络·空调",
    buttonIcon: "layers",
    buttonTooltip: "透视查看全屋强电、网线、冷热水、排污与中央空调管线走向 (快捷键 X)",
    panelTitle: "全屋水电·网络·空调",
    panelSub: "强弱电 · 冷热水 · 中央空调与排污管线",
    theme: "blue",
    sliderLabel: "墙体透视度",
    defaultOpacity: 0.22,
    toastOn: "已开启水电·网络·空调透视：可分项开关强电、网线、冷热水、中央空调与排污立管",
    toastOff: "已关闭水电管线透视，恢复房屋外观",
    layers: [
      { key: "power", label: "强电线管与配电箱（红PVC管 + 86插座开关盒 + 顶面八角灯盒）", color: "#ef4444", defaultOn: true },
      { key: "net", label: "弱电·网线·电视管网（B1七管并排蓝管主干 + 各层穿梁网口）", color: "#2563eb", defaultOn: true },
      { key: "cold", label: "冷水给水管（绿色皮尔萨PPR管 + 厨卫/阳台洗衣机角阀）", color: "#16a34a", defaultOn: true },
      { key: "hot", label: "热水给水管（黑保温套PPR热水管：1F走地 / 2F南卫走顶下垂）", color: "#f97316", defaultOn: true },
      { key: "hvac", label: "中央空调（8台顶装风管机 + 黑双保温铜管 + 白冷凝管与白管卡）", color: "#8b5cf6", defaultOn: true },
      { key: "drain", label: "排污·废水·通气立管（东北4立管带检查口 + 存水弯 + 地漏）", color: "#94a3b8", defaultOn: true },
    ],
    build: () => buildFullVillaOverlay(),
  },
};
