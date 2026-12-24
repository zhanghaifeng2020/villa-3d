import "./style.css";
import { createIcons, icons } from "lucide";
import type { FloorDef } from "./types";
import { FULL_VILLA } from "./villa";
import { ApartmentWorld, type CameraMode } from "./world";

const app = document.querySelector<HTMLDivElement>("#app")!;
const icon = (name: string) => `<i data-lucide="${name}" aria-hidden="true"></i>`;
const prop = FULL_VILLA;
const ov = prop.overlay!;
const urlFloorId = new URLSearchParams(window.location.search).get("floor");

app.innerHTML = `
  <main class="shell">
    <div id="scene" aria-label="${prop.name} 空间漫游场景"></div>
    <div id="labels"></div>

    <header class="topbar">
      <div class="brand-group">
        <div class="brand">
          <span class="brand-mark" id="brand-mark" style="${prop.accentColor ? `background:${prop.accentColor}` : ""}">${prop.mark}</span>
          <div>
            <strong><span id="brand-name">${prop.name}</span> <span class="brand-sub" id="brand-sub">· ${prop.subLabel}</span></strong>
            <small id="brand-meta">${prop.metaLine}</small>
          </div>
        </div>
        <button class="minimap-toggle-btn" id="minimap-toggle-btn" title="展开/收起平面图" aria-expanded="false">
          ${icon("map")}<span>平面图</span>
        </button>
      </div>

      <div class="top-center">
        <div class="mode-switch" role="tablist" aria-label="视角模式">
          <button class="active" data-mode="dollhouse">${icon("box")}<span>立体全景</span></button>
          <button data-mode="firstperson">${icon("eye")}<span>第一人称</span></button>
          <button data-mode="plan">${icon("compass")}<span>正北俯视</span></button>
        </div>
        <button class="mep-toggle theme-blue" id="mep-toggle" data-action="toggle-overlay" aria-pressed="false" title="${ov.buttonTooltip}">
          ${icon(ov.buttonIcon)}<span class="btn-lbl-full">${ov.buttonLabel}</span><span class="btn-lbl-short">水电</span>
        </button>
        <button class="storm-toggle" id="storm-toggle" data-action="toggle-storm" aria-pressed="false" title="模拟暴雨时 3F 屋顶雨水汇流、积水漏点及顺水单坡改造对比">
          ${icon("cloud-rain")}<span class="btn-lbl-full">暴雨模拟</span><span class="btn-lbl-short">暴雨</span>
        </button>
      </div>

      <div class="minimap-card" title="点击小地图可快速前往对应区域">
        <div class="minimap-head">
          <span>平面图</span>
          <b>北 ↑</b>
        </div>
        <svg id="minimap" viewBox="${prop.minimapViewBox}" aria-label="实时位置平面图"></svg>
        <div class="minimap-foot" id="minimap-foot">${prop.minimapFoot}</div>
      </div>
    </header>

    <div class="room-status" id="room-status">
      <span class="status-dot"></span>
      <div>
        <strong id="room-name"></strong>
        <small id="room-desc"></small>
      </div>
    </div>

    <aside class="mep-panel hidden" id="mep-panel" aria-label="管线图层控制">
      <div class="mep-panel-head">
        <div class="mep-panel-titles">
          <strong id="overlay-title">${ov.panelTitle}</strong>
          <span id="overlay-sub">${ov.panelSub}</span>
        </div>
        <button class="mep-close-btn" id="mep-close-btn" title="收起管线面板" aria-label="收起管线面板">${icon("x")}</button>
      </div>
      <div id="overlay-layers">
        ${ov.layers
          .map(
            (l) => `
          <label class="mep-item">
            <input type="checkbox" data-ov-layer="${l.key}" ${l.defaultOn === false ? "" : "checked"} />
            <i class="dot" style="background:${l.color}"></i>
            <span>${l.label}</span>
          </label>
        `,
          )
          .join("")}
      </div>
      <div class="mep-slider-row">
        <span id="overlay-slider-label">${ov.sliderLabel}</span>
        <input type="range" id="xray-slider" min="6" max="55" value="${Math.round(ov.defaultOpacity * 100)}" />
      </div>
    </aside>

    <aside class="storm-panel hidden" id="storm-panel" aria-label="屋顶暴雨排水与结构改造模拟">
      <div class="storm-panel-head">
        <div class="storm-panel-titles">
          <strong>3F 屋顶暴雨积水与根治改造模拟</strong>
          <span>约 60㎡ 三面坡瓦汇入后平地 · 点击对比改造前后</span>
        </div>
        <button class="mep-close-btn" id="storm-close-btn" title="关闭暴雨模拟" aria-label="关闭暴雨模拟">${icon("x")}</button>
      </div>
      <div class="storm-mode-tabs" role="tablist" aria-label="结构方案对比">
        <button type="button" class="active" data-storm-roof="original">现状：凸起人字顶 (4处积水)</button>
        <button type="button" data-storm-roof="improved">改造：顺水单坡顶 (零积水)</button>
      </div>
      <div class="storm-points" id="storm-points"></div>
    </aside>

    <aside class="scene-tools" aria-label="场景工具">
      <button data-action="zoom-in" title="放大">${icon("plus")}</button>
      <button data-action="zoom-out" title="缩小">${icon("minus")}</button>
      <span class="tool-sep"></span>
      <button data-action="toggle-light" id="light-btn" title="切换白天/夜晚灯光">${icon("sun")}</button>
      <button data-action="focus-player" title="定位到人物">${icon("locate-fixed")}</button>
      <button data-action="reset" title="重置视角">${icon("scan")}</button>
      <button data-action="photo" title="保存当前画面截图">${icon("camera")}</button>
    </aside>

    <footer class="bottom-bar">
      <nav class="floor-bar" id="floor-bar" aria-label="楼层切换"></nav>
      <nav class="room-dock" id="room-dock" aria-label="空间导航"></nav>
      <div class="controls-hint" id="controls-hint"></div>
    </footer>

    <div class="mobile-dpad" id="mobile-dpad" aria-label="方向控制">
      <button class="dpad-toggle-btn" id="dpad-toggle-btn" type="button" aria-expanded="false">
        ${icon("gamepad-2")}<span>方向键</span>
      </button>
      <div class="dpad-pad" id="dpad-pad">
        <div class="dpad-top-row">
          <button data-move="w" aria-label="前进">${icon("chevron-up")}</button>
          <button class="dpad-collapse-btn" id="dpad-collapse-btn" type="button" title="收起方向键" aria-label="收起方向键">${icon("x")}</button>
        </div>
        <div class="dpad-mid-row">
          <button data-move="a" aria-label="左移">${icon("chevron-left")}</button>
          <button data-action="door-near" title="开关附近的门">门</button>
          <button data-move="d" aria-label="右移">${icon("chevron-right")}</button>
        </div>
        <button data-move="s" aria-label="后退">${icon("chevron-down")}</button>
      </div>
    </div>

    <div id="toast" role="status" aria-live="polite"></div>
  </main>
`;

createIcons({ icons, attrs: { "stroke-width": 1.8 } });

const sceneEl = document.querySelector<HTMLElement>("#scene")!;
const labelsEl = document.querySelector<HTMLElement>("#labels")!;
const minimapToggleBtn = document.querySelector<HTMLButtonElement>("#minimap-toggle-btn")!;
const minimapCardEl = document.querySelector<HTMLElement>(".minimap-card")!;
const minimapSvg = document.querySelector<SVGSVGElement>("#minimap")!;
const minimapFootEl = document.querySelector<HTMLElement>("#minimap-foot")!;
const floorBarEl = document.querySelector<HTMLElement>("#floor-bar")!;
const roomDockEl = document.querySelector<HTMLElement>("#room-dock")!;
const roomNameEl = document.querySelector<HTMLElement>("#room-name")!;
const roomDescEl = document.querySelector<HTMLElement>("#room-desc")!;
const hintEl = document.querySelector<HTMLElement>("#controls-hint")!;
const toastEl = document.querySelector<HTMLElement>("#toast")!;
const lightBtn = document.querySelector<HTMLButtonElement>("#light-btn")!;
const mepToggleBtn = document.querySelector<HTMLButtonElement>("#mep-toggle")!;
const mepPanel = document.querySelector<HTMLElement>("#mep-panel")!;
const mepCloseBtn = document.querySelector<HTMLButtonElement>("#mep-close-btn")!;
const stormToggleBtn = document.querySelector<HTMLButtonElement>("#storm-toggle")!;
const stormPanel = document.querySelector<HTMLElement>("#storm-panel")!;
const stormCloseBtn = document.querySelector<HTMLButtonElement>("#storm-close-btn")!;
const stormPointsEl = document.querySelector<HTMLElement>("#storm-points")!;
const mobileDpadEl = document.querySelector<HTMLElement>("#mobile-dpad")!;
const dpadToggleBtn = document.querySelector<HTMLButtonElement>("#dpad-toggle-btn")!;
const dpadCollapseBtn = document.querySelector<HTMLButtonElement>("#dpad-collapse-btn")!;
const overlayLayersEl = document.querySelector<HTMLElement>("#overlay-layers")!;
const xraySlider = document.querySelector<HTMLInputElement>("#xray-slider")!;

let mmPlayerEl: SVGGElement | null = null;
let toastTimer = 0;

function showToast(msg: string) {
  toastEl.textContent = msg;
  toastEl.classList.add("visible");
  window.clearTimeout(toastTimer);
  toastTimer = window.setTimeout(() => toastEl.classList.remove("visible"), 2800);
}

function setMobileMinimapOpen(open: boolean) {
  minimapCardEl.classList.toggle("mobile-open", open);
  minimapToggleBtn.classList.toggle("active", open);
  minimapToggleBtn.setAttribute("aria-expanded", String(open));
}

function setDpadExpanded(expanded: boolean) {
  mobileDpadEl.classList.toggle("is-expanded", expanded);
  dpadToggleBtn.setAttribute("aria-expanded", String(expanded));
}

const world = new ApartmentWorld(sceneEl, labelsEl, prop);

function renderMinimapAndDock(walkFloor: FloorDef | null) {
  const viewBox = walkFloor ? walkFloor.minimapViewBox : prop.minimapViewBox;
  const svgMarkup = walkFloor ? walkFloor.minimapSvg : prop.minimapSvg;
  const foot = walkFloor ? walkFloor.minimapFoot : prop.minimapFoot;

  minimapSvg.setAttribute("viewBox", viewBox);
  minimapSvg.innerHTML = `
    ${svgMarkup}
    <g id="mm-player">
      <path d="M 0 0 L -0.75 -1.35 A 1.55 1.55 0 0 1 0.75 -1.35 Z" fill="rgba(77,112,89,0.34)" />
      <circle cx="0" cy="0" r="0.22" fill="#4d7059" stroke="#ffffff" stroke-width="0.09" />
    </g>
  `;
  minimapFootEl.textContent = foot;
  mmPlayerEl = minimapSvg.querySelector<SVGGElement>("#mm-player");
  minimapSvg.querySelectorAll<SVGElement>("[data-mm]").forEach((el) => {
    el.addEventListener("click", () => {
      world.walkToRoom(el.dataset.mm!, world.mode === "firstperson");
      setMobileMinimapOpen(false);
    });
  });

  const visibleRooms = walkFloor
    ? prop.rooms.filter((r) => r.floorId === walkFloor.id)
    : prop.rooms;

  roomDockEl.innerHTML = visibleRooms
    .map(
      (r, i) =>
        `<button data-room="${r.id}" class="${i === 0 ? "active" : ""}"><b>${r.name}</b><span>${r.area}</span></button>`,
    )
    .join("");
  roomDockEl.querySelectorAll<HTMLButtonElement>("button").forEach((btn) => {
    btn.addEventListener("click", () => world.walkToRoom(btn.dataset.room!, false));
    btn.addEventListener("dblclick", () => world.walkToRoom(btn.dataset.room!, true));
  });
}

function renderFloorBar(activeFloorId: string | null) {
  const floors = prop.floors!;
  const reversedFloors = [...floors].reverse();
  const curWalkIdx = floors.findIndex((f) => f.id === world.walkFloorId);
  const upFloor = curWalkIdx >= 0 && curWalkIdx < floors.length - 1 ? floors[curWalkIdx + 1] : null;
  const downFloor = curWalkIdx > 0 ? floors[curWalkIdx - 1] : null;

  floorBarEl.innerHTML = `
    <button data-floor="all" class="${activeFloorId === "all" ? "active" : ""}">全栋 4层</button>
    ${reversedFloors
      .map(
        (f) =>
          `<button data-floor="${f.id}" class="${activeFloorId === f.id ? "active" : ""}">${f.label}</button>`,
      )
      .join("")}
    <span class="floor-sep"></span>
    <button data-walk-stair="${upFloor?.id ?? "f3"}" class="stair-walk-btn" ${!upFloor ? "disabled" : ""} title="沿着回字楼梯步行走上${upFloor?.shortLabel ?? "3楼"}">↑ 走楼梯上${upFloor?.shortLabel ?? "顶"}</button>
    <button data-walk-stair="${downFloor?.id ?? "b1"}" class="stair-walk-btn" ${!downFloor ? "disabled" : ""} title="沿着回字楼梯步行走下${downFloor?.shortLabel ?? "地下室"}">↓ 走楼梯下${downFloor?.shortLabel ?? "底"}</button>
  `;
  floorBarEl.querySelectorAll<HTMLButtonElement>("[data-floor]").forEach((btn) => {
    btn.addEventListener("click", () => {
      const fid = btn.dataset.floor!;
      world.setFloor(fid, true, true);
      showToast(fid === "all" ? "已切换至整栋 4 层立体外观" : `已切至 ${btn.textContent}，可直接用 WASD 走楼梯上下楼`);
    });
  });
  floorBarEl.querySelectorAll<HTMLButtonElement>("[data-walk-stair]").forEach((btn) => {
    btn.addEventListener("click", () => {
      const dest = btn.dataset.walkStair!;
      if (!dest || btn.disabled) return;
      world.walkStairsToFloor(dest);
      showToast(`正在沿楼梯步行前往 ${btn.textContent?.replace(/^[↑↓]\s*走楼梯[上下]/, "") ?? dest}`);
    });
  });
  const activeFloorBtn = floorBarEl.querySelector<HTMLButtonElement>("button.active");
  activeFloorBtn?.scrollIntoView({ behavior: "smooth", block: "nearest", inline: "center" });
}

function renderStormPanelSummary(remodeled: boolean) {
  if (!remodeled) {
    stormPointsEl.innerHTML = `
      <div class="storm-pt danger"><b>① 后平地“拦河坝”死水盆地：</b>北/西/东三面约 60㎡ 红瓦急流汇入后方黑卷材平地，被高出 72cm 的凸起人字顶迎面堵死，静水压浸泡卷材搭接缝与墙根向下渗漏。</div>
      <div class="storm-pt danger"><b>② 东侧红瓦×玻璃对冲死谷：</b>东坡红瓦急流与玻璃东坡迎头对撞，南出口又被米白檐口挑头包箱挡住，水在瓦口漫溢倒灌。</div>
      <div class="storm-pt danger"><b>③ 西侧 60cm 平金属槽+双 90° 细管瓶颈：</b>全顶积水挤入无坡窄平槽，前檐细 PVC 管连转两个 90° 弯气塞严重，水漫入玻璃底框拼缝。</div>
      <div class="storm-pt danger"><b>④ 左水泥平顶矮埂与西斜墙根：</b>窄槽满溢越过黑卷材矮埂，顺前雨棚胶缝及西斜墙压顶砖缝渗入墙腔与砂浆层。</div>
    `;
  } else {
    stormPointsEl.innerHTML = `
      <div class="storm-pt ok"><b>✓ 拆凸起人字顶→改北高南低顺水单坡玻璃顶：</b>利用后平地 (+2.84m) 到南前檐天然落差做成全宽顺水单坡，保留玻璃采光且彻底消灭拦河坝。</div>
      <div class="storm-pt ok"><b>✓ 后平地顺水找坡“上压下”搭接：</b>后平地做向南找坡并满铺高分子防水，南口通宽不锈钢披水板压盖玻璃上沿 ≥250mm，后水直滑前檐零停留。</div>
      <div class="storm-pt ok"><b>✓ 东侧 304 不锈钢瓦下顺水泛水沟 + 西侧一体包边：</b>不锈钢立边伸入东红瓦下 ≥200mm 顺坡引流向南，消除两坡对冲与西平槽死水。</div>
      <div class="storm-pt ok"><b>✓ 南檐通长敞口外挂大天沟 + 左右双 DN110 直落管：</b>取消细管双 90° 死弯，外唇低于内口防倒灌，特大暴雨秒排不漏。</div>
    `;
  }
}

overlayLayersEl.querySelectorAll<HTMLInputElement>("[data-ov-layer]").forEach((cb) => {
  cb.addEventListener("change", () => {
    world.setOverlayLayer(cb.dataset.ovLayer!, cb.checked);
  });
});

world.onFloorChange = (activeFloorId, walkFloor) => {
  renderFloorBar(activeFloorId);
  renderMinimapAndDock(walkFloor);
  if (world.mode === "plan" && walkFloor) {
    hintEl.innerHTML = `<span>${walkFloor.planHint}</span><span>点击地板行走</span>`;
  }
};

world.onRoomChange = (room) => {
  roomNameEl.textContent = `${room.name} · ${room.area}`;
  roomDescEl.textContent = room.subtitle;
  roomDockEl.querySelectorAll<HTMLButtonElement>("button").forEach((btn) => {
    const isActive = btn.dataset.room === room.id;
    btn.classList.toggle("active", isActive);
    if (isActive) {
      btn.scrollIntoView({ behavior: "smooth", block: "nearest", inline: "center" });
    }
  });
};

world.onModeChange = (mode: CameraMode) => {
  document.querySelectorAll<HTMLButtonElement>(".mode-switch button").forEach((btn) => {
    btn.classList.toggle("active", btn.dataset.mode === mode);
  });
  if (mode === "firstperson") {
    setDpadExpanded(true);
  }
  const wf = world.getActiveWalkFloor();
  if (mode === "firstperson") {
    hintEl.innerHTML = `
      <span><kbd>WASD</kbd> / 方向键漫步</span>
      <span>按住鼠标拖动环顾 360°</span>
      <span>点击地板平滑移动 · <kbd>E</kbd> 开关门 · <kbd>F</kbd> 退出第一人称</span>
    `;
  } else if (mode === "plan") {
    hintEl.innerHTML = `
      <span>${wf ? wf.planHint : prop.planHint}</span>
      <span>点击地板行走</span>
    `;
  } else {
    hintEl.innerHTML = `
      <span><kbd>WASD</kbd> / 方向键行走</span>
      <span>点击地板自动跨房寻路</span>
      <span>拖动旋转 · 滚轮缩放 · <kbd>F</kbd> 第一人称 · <kbd>X</kbd> 切换透视</span>
    `;
  }
};

world.onDoorToggle = (label, open) => {
  showToast(`${label}已${open ? "打开" : "关闭"}`);
};

world.onPoseUpdate = (x, z, yaw) => {
  if (!mmPlayerEl) return;
  const deg = (-yaw * 180) / Math.PI;
  mmPlayerEl.setAttribute(
    "transform",
    `translate(${x.toFixed(2)}, ${z.toFixed(2)}) rotate(${deg.toFixed(1)})`,
  );
};

world.onStormChange = (active, remodeled) => {
  stormToggleBtn.classList.toggle("active", active);
  stormToggleBtn.setAttribute("aria-pressed", String(active));
  stormPanel.classList.toggle("hidden", !active);
  stormPanel.querySelectorAll<HTMLButtonElement>("[data-storm-roof]").forEach((btn) => {
    btn.classList.toggle("active", (btn.dataset.stormRoof === "improved") === remodeled);
  });
  renderStormPanelSummary(remodeled);
  if (active && window.innerWidth <= 820) {
    setMobileMinimapOpen(false);
    setDpadExpanded(false);
  }
};

world.onOverlayChange = (visible, silent) => {
  mepToggleBtn.classList.toggle("active", visible);
  mepToggleBtn.setAttribute("aria-pressed", String(visible));
  mepPanel.classList.toggle("hidden", !visible);
  if (visible && window.innerWidth <= 820) {
    setMobileMinimapOpen(false);
    setDpadExpanded(false);
  }
  if (!silent) {
    showToast(visible ? ov.toastOn : ov.toastOff);
  }
};

renderFloorBar(world.activeFloorId);
renderMinimapAndDock(world.getActiveWalkFloor());
if (urlFloorId && prop.floors?.some((f) => f.id === urlFloorId || urlFloorId === "all")) {
  world.setFloor(urlFloorId, true);
}
const wfInit = world.getActiveWalkFloor();
world.onRoomChange(wfInit ? wfInit.roomAt(world.player.x, world.player.z) : prop.roomAt(world.player.x, world.player.z));
world.onModeChange(world.mode);
world.onOverlayChange(world.overlayVisible, true);
world.onStormChange(world.stormSimActive, world.stormRoofRemodeled);
world.onPoseUpdate(world.player.x, world.player.z, world.playerYaw);

minimapToggleBtn.addEventListener("click", (e) => {
  e.stopPropagation();
  setMobileMinimapOpen(!minimapCardEl.classList.contains("mobile-open"));
});
mepCloseBtn.addEventListener("click", () => world.setOverlayVisible(false));
stormCloseBtn.addEventListener("click", () => {
  world.setStormSimActive(false);
  showToast("已关闭屋顶暴雨模拟，恢复日常建筑外观");
});
stormPanel.querySelectorAll<HTMLButtonElement>("[data-storm-roof]").forEach((btn) => {
  btn.addEventListener("click", () => {
    const improved = btn.dataset.stormRoof === "improved";
    world.setStormRoofRemodeled(improved);
    showToast(
      improved
        ? "已切换为【根治改造方案】：北高南低顺水单坡玻璃顶 + 通长敞口大天沟双立管直排"
        : "已切换为【现状结构】：凸起人字尖顶阻挡后方平地与两侧排水，出现 4 处积水漏点",
    );
  });
});
dpadToggleBtn.addEventListener("click", () => setDpadExpanded(true));
dpadCollapseBtn.addEventListener("click", () => setDpadExpanded(false));
sceneEl.addEventListener("pointerdown", () => {
  if (minimapCardEl.classList.contains("mobile-open")) {
    setMobileMinimapOpen(false);
  }
});

document.querySelectorAll<HTMLButtonElement>(".mode-switch button").forEach((btn) => {
  btn.addEventListener("click", () => {
    const mode = btn.dataset.mode as CameraMode;
    world.setMode(mode);
    if (mode === "firstperson") showToast("已进入第一人称漫游，按住拖动可环顾四周");
  });
});

document.querySelectorAll<HTMLButtonElement>("[data-action]").forEach((btn) => {
  btn.addEventListener("click", () => {
    const act = btn.dataset.action;
    if (act === "zoom-in") world.zoom(0.84);
    else if (act === "zoom-out") world.zoom(1.18);
    else if (act === "focus-player") world.focusPlayer();
    else if (act === "reset") world.resetCamera();
    else if (act === "door-near") world.toggleNearestDoor();
    else if (act === "toggle-overlay") world.setOverlayVisible(!world.overlayVisible);
    else if (act === "toggle-storm") {
      const next = !world.stormSimActive;
      world.setStormSimActive(next, true);
      showToast(
        next
          ? "已开启 3F 屋顶暴雨积水模拟：可在面板一键对比【现状积水】与【顺水单坡根治改造】"
          : "已关闭屋顶暴雨模拟，恢复日常建筑外观",
      );
    } else if (act === "toggle-light") {
      world.setEvening(!world.evening);
      document.body.classList.toggle("evening", world.evening);
      lightBtn.innerHTML = icon(world.evening ? "moon" : "sun");
      createIcons({ icons, attrs: { "stroke-width": 1.8 } });
      showToast(world.evening ? "已切换为夜间室内暖光" : "已切换为白天自然采光");
    } else if (act === "photo") {
      const a = document.createElement("a");
      a.href = world.snapshot();
      a.download = `${prop.name}-3D视角.png`;
      a.click();
      showToast("已保存当前画面截图");
    }
  });
});

document.querySelectorAll<HTMLButtonElement>("[data-move]").forEach((btn) => {
  const key = btn.dataset.move!;
  btn.addEventListener("contextmenu", (e) => e.preventDefault());
  btn.addEventListener("pointerdown", (e) => {
    e.preventDefault();
    btn.setPointerCapture(e.pointerId);
    btn.classList.add("is-pressed");
    world.holdKey(key, true);
  });
  const stop = (e: PointerEvent) => {
    if (btn.hasPointerCapture(e.pointerId)) btn.releasePointerCapture(e.pointerId);
    btn.classList.remove("is-pressed");
    world.holdKey(key, false);
  };
  btn.addEventListener("pointerup", stop);
  btn.addEventListener("pointercancel", stop);
  btn.addEventListener("lostpointercapture", () => {
    btn.classList.remove("is-pressed");
    world.holdKey(key, false);
  });
});

xraySlider.addEventListener("input", () => {
  world.setXrayOpacity(Number(xraySlider.value) / 100);
});
