import * as THREE from "three";
import { OrbitControls } from "three/addons/controls/OrbitControls.js";
import type {
  BuiltApartment,
  BuiltOverlay,
  FloorDef,
  PropertyModule,
  RoomDef,
  RouteWaypoint,
  StairRunDef,
} from "./types";

export type CameraMode = "dollhouse" | "firstperson" | "plan";

interface Marker {
  el: HTMLElement;
  pos: THREE.Vector3;
  modeFilter?: CameraMode[];
  overlayLayer?: string;
  floorId?: string;
  stormMode?: "original" | "improved";
}

interface SavedMatState {
  mat: THREE.Material;
  transparent: boolean;
  opacity: number;
  depthWrite: boolean;
}

function disposeObject3D(root: THREE.Object3D) {
  const geometries = new Set<THREE.BufferGeometry>();
  const materials = new Set<THREE.Material>();
  root.traverse((obj) => {
    const mesh = obj as THREE.Mesh;
    if (mesh.geometry) geometries.add(mesh.geometry);
    if (mesh.material) {
      const list = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
      list.forEach((m) => materials.add(m));
    }
  });
  geometries.forEach((g) => g.dispose());
  materials.forEach((m) => {
    const std = m as THREE.MeshStandardMaterial;
    if (std.map) std.map.dispose();
    m.dispose();
  });
}

export class ApartmentWorld {
  scene = new THREE.Scene();
  camera: THREE.PerspectiveCamera;
  renderer: THREE.WebGLRenderer;
  controls: OrbitControls;

  property!: PropertyModule;
  apartment!: BuiltApartment;
  overlay: BuiltOverlay | null = null;

  activeFloorId: string | null = null;
  walkFloorId: string | null = null;
  activeStairRunId: string | null = null;

  mode: CameraMode = "dollhouse";
  evening = false;
  overlayVisible = false;
  stormSimActive = false;
  stormRoofRemodeled = false;
  private xrayOpacity = 0.24;
  private savedMats: SavedMatState[] = [];
  private overlayLayerState: Record<string, boolean> = {};
  private mepClipTop = new THREE.Plane(new THREE.Vector3(0, -1, 0), 100);
  private mepClipBottom = new THREE.Plane(new THREE.Vector3(0, 1, 0), 100);

  player = new THREE.Vector3(2.15, 0, 5.15);
  playerYaw = Math.PI * 0.15;
  playerPitch = -0.05;

  private avatar = new THREE.Group();
  private floorRing = new THREE.Group();
  private targetRing = new THREE.Mesh();
  private route: RouteWaypoint[] = [];
  private keys = new Set<string>();
  private clock = new THREE.Clock();
  private elapsed = 0;

  private sunLight: THREE.DirectionalLight;
  private hemiLight: THREE.HemisphereLight;
  private fillLight: THREE.DirectionalLight;

  private raycaster = new THREE.Raycaster();
  private pointerDown = { x: 0, y: 0 };
  private activePointers = new Map<number, { x: number; y: number }>();
  private hadMultiTouch = false;
  private fpDragging = false;
  private fpPointerId: number | null = null;
  private fpLast = { x: 0, y: 0 };

  private markers: Marker[] = [];
  private currentRoomId = "";

  onRoomChange?: (room: RoomDef) => void;
  onModeChange?: (mode: CameraMode) => void;
  onFloorChange?: (activeFloorId: string | null, walkFloor: FloorDef | null) => void;
  onDoorToggle?: (label: string, open: boolean) => void;
  onPoseUpdate?: (x: number, z: number, yaw: number) => void;
  onOverlayChange?: (visible: boolean, silent?: boolean) => void;
  onStormChange?: (active: boolean, remodeled: boolean) => void;

  constructor(
    private container: HTMLElement,
    private labelsLayer: HTMLElement,
    initialProperty: PropertyModule,
  ) {
    this.renderer = new THREE.WebGLRenderer({
      antialias: true,
      alpha: false,
      preserveDrawingBuffer: true,
    });
    const isMobileInit = window.innerWidth <= 820;
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, isMobileInit ? 1.75 : 2));
    this.renderer.localClippingEnabled = true;
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.06;
    this.container.appendChild(this.renderer.domElement);

    this.scene.background = new THREE.Color("#e8ece9");
    this.camera = new THREE.PerspectiveCamera(44, 1, 0.05, 130);

    this.hemiLight = new THREE.HemisphereLight("#f9fbff", "#c7c4bc", 1.35);
    this.sunLight = new THREE.DirectionalLight("#fff6e3", 2.0);
    this.sunLight.castShadow = true;
    this.sunLight.shadow.mapSize.set(2048, 2048);
    Object.assign(this.sunLight.shadow.camera, {
      left: -14,
      right: 14,
      top: 16,
      bottom: -14,
      near: 1,
      far: 56,
    });
    this.sunLight.shadow.bias = -0.0004;
    this.sunLight.shadow.normalBias = 0.02;

    this.fillLight = new THREE.DirectionalLight("#eef5ff", 0.55);
    this.fillLight.position.set(-7, 11, -7);
    this.scene.add(this.hemiLight, this.sunLight, this.sunLight.target, this.fillLight);

    this.buildAvatar();
    this.buildFloorCursors();

    this.controls = new OrbitControls(this.camera, this.renderer.domElement);
    this.controls.enableDamping = true;
    this.controls.dampingFactor = 0.08;
    this.controls.minDistance = 2.4;
    this.controls.maxDistance = 36;
    this.controls.maxPolarAngle = Math.PI * 0.48;

    this.loadProperty(initialProperty, true);
    this.bindEvents();
    this.resize();
    new ResizeObserver(() => this.resize()).observe(this.container);
    this.renderer.setAnimationLoop(() => this.animate());
  }

  getActiveWalkFloor(): FloorDef | null {
    if (!this.property.floors?.length) return null;
    const id = this.walkFloorId ?? this.property.defaultFloorId ?? this.property.floors[0].id;
    return this.property.floors.find((f) => f.id === id) ?? this.property.floors[0];
  }

  private getStairRun(id: string | null): StairRunDef | null {
    if (!id || !this.property.stairSystem) return null;
    return this.property.stairSystem.runs.find((r) => r.id === id) ?? null;
  }

  private getElevation(x = this.player.x, z = this.player.z, runId = this.activeStairRunId): number {
    const run = this.getStairRun(runId);
    if (run) return run.evalY(x, z);
    const wf = this.getActiveWalkFloor();
    if (!wf) return 0;
    return wf.getGroundY ? wf.getGroundY(x, z) : wf.elevation;
  }

  loadProperty(prop: PropertyModule, silent = false) {
    if (this.apartment) {
      this.scene.remove(this.apartment.root);
      disposeObject3D(this.apartment.root);
    }
    if (this.overlay) {
      this.scene.remove(this.overlay.root);
      disposeObject3D(this.overlay.root);
      this.overlay = null;
    }

    this.property = prop;
    this.savedMats = [];
    this.overlayLayerState = {};
    this.overlayVisible = false;
    this.stormSimActive = false;
    this.stormRoofRemodeled = false;
    this.activeStairRunId = null;
    this.route = [];
    this.targetRing.visible = false;
    this.floorRing.visible = false;

    if (prop.floors?.length) {
      const defId = prop.defaultFloorId ?? prop.floors[prop.floors.length - 1].id;
      this.activeFloorId = defId;
      this.walkFloorId = defId === "all" ? prop.floors[prop.floors.length - 1].id : defId;
    } else {
      this.activeFloorId = null;
      this.walkFloorId = null;
    }

    this.apartment = prop.buildScene();
    this.scene.add(this.apartment.root);

    if (prop.overlay) {
      this.xrayOpacity = prop.overlay.defaultOpacity;
      this.overlay = prop.overlay.build();
      this.scene.add(this.overlay.root);
      for (const layer of prop.overlay.layers) {
        const on = layer.defaultOn ?? true;
        this.overlayLayerState[layer.key] = on;
        if (this.overlay.layers[layer.key]) {
          this.overlay.layers[layer.key].visible = on;
        }
      }
    }

    this.captureMaterialsForXray();
    this.buildLabels();

    this.sunLight.position.set(...prop.camera.sunPos);
    this.sunLight.target.position.set(prop.camera.center.x, 1.5, prop.camera.center.z);
    this.sunLight.target.updateMatrixWorld();
    this.controls.maxDistance = prop.camera.maxDistance * this.getPortraitDistanceScale();

    const wf = this.getActiveWalkFloor();
    const spawn = wf ? wf.defaultSpawn : prop.defaultSpawn;
    const elev = wf ? (wf.getGroundY ? wf.getGroundY(spawn.x, spawn.z) : wf.elevation) : 0;
    this.player.set(spawn.x, elev, spawn.z);
    this.playerYaw = spawn.yaw;
    this.playerPitch = -0.06;
    this.avatar.position.copy(this.player);
    this.avatar.rotation.y = this.playerYaw;
    this.currentRoomId = "";

    this.applyLighting();
    this.applyFloorVisibility();
    this.setMode("dollhouse", true);
    this.onFloorChange?.(this.activeFloorId, wf);
    this.checkRoomChange();
    this.onPoseUpdate?.(this.player.x, this.player.z, this.playerYaw);

    if (prop.overlay && prop.defaultOverlayOn) {
      this.setOverlayVisible(true, silent);
    } else {
      this.setOverlayVisible(false, true);
    }
  }

  /** 切换楼层剖切视图（teleportPlayer=true 时将人物移至该层默认点；走楼梯自动切层时保持人物在楼梯上的连续坐标） */
  setFloor(floorId: string, resetCam = true, teleportPlayer = true) {
    if (!this.property.floors?.length) return;
    this.activeFloorId = floorId;
    if (teleportPlayer) {
      this.route = [];
      this.activeStairRunId = null;
      this.targetRing.visible = false;
      if (floorId !== "all") {
        const targetFloor = this.property.floors.find((f) => f.id === floorId);
        if (targetFloor) {
          this.walkFloorId = targetFloor.id;
          const sy = targetFloor.getGroundY
            ? targetFloor.getGroundY(targetFloor.defaultSpawn.x, targetFloor.defaultSpawn.z)
            : targetFloor.elevation;
          this.player.set(targetFloor.defaultSpawn.x, sy, targetFloor.defaultSpawn.z);
          this.playerYaw = targetFloor.defaultSpawn.yaw;
          this.playerPitch = -0.06;
          this.avatar.position.copy(this.player);
          this.avatar.rotation.y = this.playerYaw;
        }
      }
    }

    this.applyFloorVisibility();
    if (resetCam) {
      this.resetCamera();
    }
    this.currentRoomId = "";
    this.onFloorChange?.(this.activeFloorId, this.getActiveWalkFloor());
    this.checkRoomChange();
    this.onPoseUpdate?.(this.player.x, this.player.z, this.playerYaw);
  }

  /** 沿楼梯连续步行前往指定楼层默认房间（供测试与一键走楼梯体验！） */
  walkStairsToFloor(targetFloorId: string) {
    if (!this.property.floors?.length || !this.property.stairSystem) return;
    const targetFloor = this.property.floors.find((f) => f.id === targetFloorId);
    if (!targetFloor) return;
    const curFloorId = this.walkFloorId ?? targetFloorId;
    const pts = this.property.stairSystem.findMultiFloorPath(
      curFloorId,
      this.activeStairRunId,
      this.player.x,
      this.player.z,
      targetFloor.id,
      targetFloor.defaultSpawn.x,
      targetFloor.defaultSpawn.z,
    );
    if (pts.length === 0) return;
    this.route = pts;
    const end = pts[pts.length - 1];
    const endY = targetFloor.getGroundY ? targetFloor.getGroundY(end.x, end.z) : targetFloor.elevation;
    this.targetRing.position.set(end.x, endY + 0.018, end.z);
    this.targetRing.visible = true;
  }

  private syncFloorDuringStairClimb(newFloorId: string) {
    if (this.walkFloorId === newFloorId) return;
    this.walkFloorId = newFloorId;
    if (this.activeFloorId && this.activeFloorId !== "all") {
      this.activeFloorId = newFloorId;
    }
    this.applyFloorVisibility();
    this.currentRoomId = "";
    this.onFloorChange?.(this.activeFloorId, this.getActiveWalkFloor());
    this.checkRoomChange();
  }

  private applyFloorVisibility() {
    const floors = this.property.floors;
    const groups = this.apartment.floorGroups;
    const ceilings = this.apartment.floorCeilings;
    if (!floors || !groups) return;

    const isAll = this.activeFloorId === "all";
    const activeIdx = floors.findIndex((f) => f.id === this.activeFloorId);

    floors.forEach((f, idx) => {
      const g = groups[f.id];
      if (g) {
        if (isAll) g.visible = true;
        else g.visible = idx <= activeIdx;
      }
      const cg = ceilings?.[f.id];
      if (cg) {
        if (this.mode === "firstperson") cg.visible = true;
        else if (isAll) cg.visible = idx < floors.length - 1;
        else cg.visible = idx < activeIdx;
      }
    });

    if (this.apartment.roofContextGroup) {
      if (this.mode === "plan") {
        this.apartment.roofContextGroup.visible = false;
      } else if (this.mode === "firstperson" || this.stormSimActive) {
        this.apartment.roofContextGroup.visible = true;
      } else {
        this.apartment.roofContextGroup.visible = isAll;
      }
    }

    // 单层模式下自动按该层标高范围精准剖切水电/空调/网线图层，避免上下楼层管线叠影干扰；全栋 4层则完整展示全屋立管树！
    if (this.overlay) {
      const activeFl = !isAll && activeIdx >= 0 ? floors[activeIdx] : null;
      let clipPlanes: THREE.Plane[] | null = null;
      if (activeFl) {
        const topY =
          activeFl.id === "f3"
            ? activeFl.elevation + 4.5
            : activeFl.elevation + activeFl.ceilingHeight + 0.12;
        const botY = activeFl.elevation - 0.42;
        this.mepClipTop.constant = topY;
        this.mepClipBottom.constant = -botY;
        clipPlanes = [this.mepClipTop, this.mepClipBottom];
      }
      const seenMat = new Set<THREE.Material>();
      this.overlay.root.traverse((obj) => {
        const mesh = obj as THREE.Mesh;
        if (!mesh.isMesh || !mesh.material) return;
        const list = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
        for (const mt of list) {
          if (seenMat.has(mt)) continue;
          seenMat.add(mt);
          mt.clippingPlanes = clipPlanes;
          mt.needsUpdate = true;
        }
      });
    }
  }

  private buildAvatar() {
    const g = this.avatar;
    const mat = (color: string) => new THREE.MeshStandardMaterial({ color, roughness: 0.72 });
    const add = (
      geo: THREE.BufferGeometry,
      color: string,
      x: number,
      y: number,
      z: number,
      parent: THREE.Object3D = g,
    ) => {
      const mesh = new THREE.Mesh(geo, mat(color));
      mesh.position.set(x, y, z);
      mesh.castShadow = true;
      parent.add(mesh);
      return mesh;
    };

    add(new THREE.CylinderGeometry(0.14, 0.17, 0.42, 16), "#4f7761", 0, 0.94, 0);
    add(new THREE.CylinderGeometry(0.055, 0.06, 0.1, 12), "#e7c1a2", 0, 1.18, 0);
    const head = add(new THREE.SphereGeometry(0.145, 20, 16), "#e7c1a2", 0, 1.35, 0);
    head.scale.set(0.88, 1.04, 0.94);
    const hair = add(new THREE.SphereGeometry(0.15, 18, 14), "#36302c", 0, 1.42, 0.02);
    hair.scale.set(0.92, 0.72, 0.98);

    for (const side of [-1, 1]) {
      add(new THREE.SphereGeometry(0.014, 8, 8), "#2c2b29", side * 0.05, 1.36, -0.125);
      const leg = new THREE.Group();
      leg.name = side < 0 ? "leftLeg" : "rightLeg";
      leg.position.set(side * 0.075, 0.72, 0);
      add(new THREE.CylinderGeometry(0.058, 0.048, 0.58, 12), "#4c5963", 0, -0.29, 0, leg);
      add(new THREE.BoxGeometry(0.1, 0.08, 0.18), "#f1ece1", 0, -0.62, -0.03, leg);
      g.add(leg);

      const arm = new THREE.Group();
      arm.name = side < 0 ? "leftArm" : "rightArm";
      arm.position.set(side * 0.2, 1.1, 0);
      add(new THREE.CylinderGeometry(0.048, 0.042, 0.42, 12), "#4f7761", 0, -0.2, 0, arm);
      add(new THREE.SphereGeometry(0.042, 10, 10), "#e7c1a2", 0, -0.43, 0, arm);
      g.add(arm);
    }

    const footRing = new THREE.Mesh(
      new THREE.RingGeometry(0.2, 0.26, 28),
      new THREE.MeshBasicMaterial({
        color: "#4d7059",
        transparent: true,
        opacity: 0.45,
        side: THREE.DoubleSide,
      }),
    );
    footRing.rotation.x = -Math.PI / 2;
    footRing.position.y = 0.012;
    g.add(footRing);

    this.scene.add(g);
  }

  private buildFloorCursors() {
    const outer = new THREE.Mesh(
      new THREE.RingGeometry(0.14, 0.19, 32),
      new THREE.MeshBasicMaterial({
        color: "#ffffff",
        transparent: true,
        opacity: 0.85,
        side: THREE.DoubleSide,
        depthWrite: false,
      }),
    );
    outer.rotation.x = -Math.PI / 2;
    const inner = new THREE.Mesh(
      new THREE.RingGeometry(0.06, 0.09, 24),
      new THREE.MeshBasicMaterial({
        color: "#4d7059",
        transparent: true,
        opacity: 0.9,
        side: THREE.DoubleSide,
        depthWrite: false,
      }),
    );
    inner.rotation.x = -Math.PI / 2;
    this.floorRing.add(outer, inner);
    this.floorRing.visible = false;
    this.scene.add(this.floorRing);

    this.targetRing = new THREE.Mesh(
      new THREE.RingGeometry(0.12, 0.18, 28),
      new THREE.MeshBasicMaterial({
        color: "#4d7059",
        transparent: true,
        opacity: 0.7,
        side: THREE.DoubleSide,
        depthWrite: false,
      }),
    );
    this.targetRing.rotation.x = -Math.PI / 2;
    this.targetRing.visible = false;
    this.scene.add(this.targetRing);
  }

  private buildLabels() {
    this.labelsLayer.replaceChildren();
    this.markers = [];
    const floorMap = new Map(this.property.floors?.map((f) => [f.id, f]) ?? []);
    for (const room of this.property.rooms) {
      const el = document.createElement("button");
      el.className = "room-marker";
      el.innerHTML = `<strong>${room.name}</strong><span>${room.area}</span>`;
      el.addEventListener("click", (e) => {
        e.stopPropagation();
        this.walkToRoom(room.id);
      });
      this.labelsLayer.appendChild(el);
      const fl = room.floorId ? floorMap.get(room.floorId) : undefined;
      const labelY = fl ? fl.elevation + fl.ceilingHeight + 0.06 : this.property.camera.labelHeight;
      this.markers.push({
        el,
        pos: new THREE.Vector3(room.labelPos.x, labelY, room.labelPos.z),
        modeFilter: ["dollhouse", "plan"],
        floorId: room.floorId,
      });
    }

    if (this.overlay && this.property.overlay) {
      const colorMap = new Map(this.property.overlay.layers.map((l) => [l.key, l.color]));
      for (const node of this.overlay.labels) {
        const el = document.createElement("div");
        el.className = "mep-marker";
        el.style.background = colorMap.get(node.layer) ?? "#0284c7";
        el.textContent = node.text;
        this.labelsLayer.appendChild(el);
        this.markers.push({
          el,
          pos: node.pos.clone(),
          overlayLayer: node.layer,
          floorId: node.floorId,
        });
      }
    }

    if (this.apartment.stormSim) {
      for (const sl of this.apartment.stormSim.labels) {
        const el = document.createElement("div");
        el.className = `storm-marker storm-${sl.severity}`;
        if (sl.shortText) {
          el.innerHTML = `<span class="btn-lbl-full">${sl.text}</span><span class="btn-lbl-short">${sl.shortText}</span>`;
        } else {
          el.textContent = sl.text;
        }
        this.labelsLayer.appendChild(el);
        this.markers.push({
          el,
          pos: sl.pos.clone(),
          stormMode: sl.mode,
        });
      }
    }
  }

  private captureMaterialsForXray() {
    const exempt = new Set<THREE.Object3D>([
      ...this.apartment.floorMeshes,
      ...(this.apartment.xrayExemptObjects ?? []),
    ]);
    const seen = new Set<THREE.Material>();
    this.apartment.root.traverse((obj) => {
      if (exempt.has(obj)) return;
      if (obj === this.apartment.sunPatchGroup) return;
      if (obj.parent === this.apartment.sunPatchGroup) return;
      const mesh = obj as THREE.Mesh;
      if (!mesh.isMesh || !mesh.material) return;
      const list = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
      for (const mat of list) {
        if (seen.has(mat)) continue;
        seen.add(mat);
        this.savedMats.push({
          mat,
          transparent: mat.transparent,
          opacity: mat.opacity,
          depthWrite: mat.depthWrite,
        });
      }
    });
  }

  setOverlayVisible(visible: boolean, silent = false) {
    if (!this.overlay) {
      this.overlayVisible = false;
      this.onOverlayChange?.(false, true);
      return;
    }
    if (visible && this.stormSimActive) {
      this.setStormSimActive(false, false);
    }
    this.overlayVisible = visible;
    this.overlay.root.visible = visible;
    for (const item of this.savedMats) {
      if (visible) {
        item.mat.transparent = true;
        item.mat.opacity = Math.min(item.opacity, this.xrayOpacity);
        item.mat.depthWrite = false;
      } else {
        item.mat.transparent = item.transparent;
        item.mat.opacity = item.opacity;
        item.mat.depthWrite = item.depthWrite;
      }
      item.mat.needsUpdate = true;
    }
    this.onOverlayChange?.(visible, silent);
  }

  setOverlayLayer(layer: string, visible: boolean) {
    this.overlayLayerState[layer] = visible;
    if (this.overlay?.layers[layer]) {
      this.overlay.layers[layer].visible = visible;
    }
  }

  setXrayOpacity(opacity: number) {
    this.xrayOpacity = opacity;
    if (this.overlayVisible) {
      for (const item of this.savedMats) {
        item.mat.opacity = Math.min(item.opacity, opacity);
        item.mat.needsUpdate = true;
      }
    }
  }

  private bindEvents() {
    const dom = this.renderer.domElement;

    dom.addEventListener("pointerdown", (e) => {
      this.activePointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
      if (this.activePointers.size > 1) {
        this.hadMultiTouch = true;
      }

      if (
        this.mode === "firstperson" &&
        this.fpPointerId === null &&
        (e.pointerType === "touch" || e.button === 0)
      ) {
        this.fpDragging = true;
        this.fpPointerId = e.pointerId;
        this.fpLast = { x: e.clientX, y: e.clientY };
        this.pointerDown = { x: e.clientX, y: e.clientY };
        dom.setPointerCapture(e.pointerId);
        return;
      }

      if (this.activePointers.size === 1) {
        this.pointerDown = { x: e.clientX, y: e.clientY };
      }
    });

    dom.addEventListener("pointermove", (e) => {
      if (this.activePointers.has(e.pointerId)) {
        this.activePointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
      }
      if (this.mode === "firstperson" && this.fpDragging && e.pointerId === this.fpPointerId) {
        const dx = e.clientX - this.fpLast.x;
        const dy = e.clientY - this.fpLast.y;
        this.fpLast = { x: e.clientX, y: e.clientY };
        const yawSens = e.pointerType === "touch" ? 0.0054 : 0.0042;
        const pitchSens = e.pointerType === "touch" ? 0.0046 : 0.0038;
        this.playerYaw += dx * yawSens;
        this.playerPitch = Math.max(-1.05, Math.min(1.05, this.playerPitch + dy * pitchSens));
        return;
      }
      if (e.pointerType === "touch") return;
      const hit = this.raycastWalkSurface(e);
      if (hit) {
        this.floorRing.position.set(hit.point.x, hit.point.y + 0.016, hit.point.z);
        this.floorRing.visible = true;
      } else {
        this.floorRing.visible = false;
      }
    });

    const releasePointer = (e: PointerEvent, isCancel: boolean) => {
      const wasMulti = this.hadMultiTouch || this.activePointers.size > 1;
      this.activePointers.delete(e.pointerId);
      if (this.activePointers.size === 0) {
        this.hadMultiTouch = false;
      }

      if (this.fpDragging && e.pointerId === this.fpPointerId) {
        this.fpDragging = false;
        this.fpPointerId = null;
        if (dom.hasPointerCapture(e.pointerId)) dom.releasePointerCapture(e.pointerId);
      }

      if (e.pointerType === "touch") {
        this.floorRing.visible = false;
      }
      if (isCancel || wasMulti) return;

      const tapSlop = e.pointerType === "touch" ? 13 : 7;
      if (Math.hypot(e.clientX - this.pointerDown.x, e.clientY - this.pointerDown.y) > tapSlop) return;
      if (e.pointerType !== "touch" && e.button !== 0) return;

      const doorHit = this.raycastDoor(e);
      if (doorHit) {
        this.toggleDoor(doorHit);
        return;
      }
      const hit = this.raycastWalkSurface(e);
      if (hit) {
        const stairDest = hit.object.userData.stairDestFloor as string | undefined;
        if (stairDest && this.property.stairSystem && this.walkFloorId) {
          this.walkStairsToFloor(stairDest);
        } else {
          this.walkTo(hit.point.x, hit.point.z, hit.floorId);
        }
      }
    };

    dom.addEventListener("pointerup", (e) => releasePointer(e, false));
    dom.addEventListener("pointercancel", (e) => releasePointer(e, true));

    dom.addEventListener("pointerleave", () => {
      this.floorRing.visible = false;
    });

    window.addEventListener("keydown", (e) => {
      if ((e.target as HTMLElement)?.matches("input, textarea, select")) return;
      const k = e.key.toLowerCase();
      if (["w", "a", "s", "d", "arrowup", "arrowdown", "arrowleft", "arrowright"].includes(k)) {
        this.keys.add(k);
        this.route = [];
        this.targetRing.visible = false;
        e.preventDefault();
      } else if (k === "f") {
        this.setMode(this.mode === "firstperson" ? "dollhouse" : "firstperson");
      } else if (k === "m") {
        this.setMode(this.mode === "plan" ? "dollhouse" : "plan");
      } else if (k === "e") {
        this.toggleNearestDoor();
      } else if (k === "x" && this.overlay) {
        this.setOverlayVisible(!this.overlayVisible);
      }
    });

    window.addEventListener("keyup", (e) => {
      this.keys.delete(e.key.toLowerCase());
    });
    window.addEventListener("blur", () => this.keys.clear());
  }

  private getNDC(e: PointerEvent): THREE.Vector2 {
    const rect = this.renderer.domElement.getBoundingClientRect();
    return new THREE.Vector2(
      ((e.clientX - rect.left) / rect.width) * 2 - 1,
      -((e.clientY - rect.top) / rect.height) * 2 + 1,
    );
  }

  private raycastWalkSurface(
    e: PointerEvent,
  ): { point: THREE.Vector3; object: THREE.Object3D; floorId?: string } | null {
    this.raycaster.setFromCamera(this.getNDC(e), this.camera);
    const wf = this.getActiveWalkFloor();
    let candidates: THREE.Object3D[];
    if (this.activeFloorId === "all") {
      candidates = [...this.apartment.floorMeshes, ...(this.apartment.stairClickMeshes ?? [])];
    } else if (wf && this.apartment.floorMeshesByFloor?.[wf.id]) {
      candidates = [
        ...this.apartment.floorMeshesByFloor[wf.id],
        ...(this.apartment.stairClickMeshes ?? []),
      ];
    } else {
      candidates = this.apartment.floorMeshes;
    }
    const visibleCandidates = candidates.filter((c) => {
      let p: THREE.Object3D | null = c;
      while (p) {
        if (!p.visible) return false;
        p = p.parent;
      }
      return true;
    });
    const hits = this.raycaster.intersectObjects(visibleCandidates, false);
    if (hits.length === 0) return null;
    const h = hits[0];
    return {
      point: h.point,
      object: h.object,
      floorId: h.object.userData.floorId as string | undefined,
    };
  }

  private raycastDoor(e: PointerEvent): string | null {
    this.raycaster.setFromCamera(this.getNDC(e), this.camera);
    const hits = this.raycaster.intersectObjects(this.apartment.doorClickTargets, false);
    if (hits.length === 0) return null;
    return (hits[0].object.userData.doorId as string | undefined) ?? null;
  }

  private getAspect(): number {
    const w = this.container.clientWidth || window.innerWidth;
    const h = this.container.clientHeight || window.innerHeight;
    return w / Math.max(1, h);
  }

  /** 手机竖屏（宽高比 < 0.98）自动拉远立体全景相机距离，避免建筑与院落左右边缘被窄屏裁切 */
  private getPortraitDistanceScale(): number {
    const aspect = this.getAspect();
    if (aspect >= 0.98) return 1;
    return THREE.MathUtils.clamp(Math.pow(0.98 / aspect, 0.85), 1.0, 2.02);
  }

  /** 手机竖屏俯视模式下适度拉高相机，确保完整户型落在顶部与底部工具栏之间的净空区 */
  private getPortraitPlanScale(): number {
    const aspect = this.getAspect();
    if (aspect >= 0.85) return 1;
    return THREE.MathUtils.clamp(Math.pow(0.85 / aspect, 0.42), 1.0, 1.3);
  }

  setMode(mode: CameraMode, instant = false) {
    this.mode = mode;
    if (mode === "firstperson") {
      if (this.activeFloorId === "all" && this.walkFloorId) {
        this.activeFloorId = this.walkFloorId;
        this.onFloorChange?.(this.activeFloorId, this.getActiveWalkFloor());
      }
      this.controls.enabled = false;
      this.avatar.visible = false;
      this.apartment.ceilingGroup.visible = true;
      this.camera.fov = this.getAspect() < 0.85 ? 80 : 70;
      this.camera.updateProjectionMatrix();
      this.applyFloorVisibility();
      this.syncFirstPersonCamera();
    } else if (mode === "plan") {
      if (this.activeFloorId === "all" && this.walkFloorId) {
        this.activeFloorId = this.walkFloorId;
        this.onFloorChange?.(this.activeFloorId, this.getActiveWalkFloor());
      }
      this.controls.enabled = true;
      this.avatar.visible = true;
      this.apartment.ceilingGroup.visible = false;
      this.camera.fov = 34;
      this.camera.updateProjectionMatrix();
      this.applyFloorVisibility();
      this.applyPlanCamera();
    } else {
      this.controls.enabled = true;
      this.avatar.visible = true;
      this.apartment.ceilingGroup.visible = false;
      this.camera.fov = 42;
      this.camera.updateProjectionMatrix();
      this.applyFloorVisibility();
      if (instant) {
        this.applyDollhouseCamera();
      } else {
        const elev = this.player.y;
        const s = this.getPortraitDistanceScale();
        this.controls.target.set(this.player.x, elev + 0.8, this.player.z);
        this.camera.position.set(
          this.player.x - 2.4 * s,
          elev + 8.5 * s,
          this.player.z + 7.5 * s,
        );
        this.controls.update();
      }
    }
    this.onModeChange?.(mode);
  }

  private setScaledOrbitPose(
    pos: [number, number, number],
    target: [number, number, number],
    scale: number,
    centerPortrait = false,
  ) {
    const t = new THREE.Vector3(...target);
    const offset = new THREE.Vector3(...pos).sub(t).multiplyScalar(scale);
    if (centerPortrait && scale > 1.15) {
      const forward = offset.clone().negate().setY(0);
      if (forward.lengthSq() > 1e-4) {
        forward.normalize();
        const right = new THREE.Vector3(-forward.z, 0, forward.x);
        t.addScaledVector(right, 0.95 * (scale - 1));
      }
    }
    this.controls.target.copy(t);
    this.camera.position.copy(t).add(offset);
    this.controls.update();
  }

  private applyDollhouseCamera() {
    const scale = this.getPortraitDistanceScale();
    if (this.property.floors?.length && this.activeFloorId && this.activeFloorId !== "all") {
      const fl = this.property.floors.find((f) => f.id === this.activeFloorId);
      if (fl) {
        this.setScaledOrbitPose(fl.dollhousePos, fl.dollhouseTarget, scale, true);
        return;
      }
    }
    this.setScaledOrbitPose(
      this.property.camera.dollhousePos,
      this.property.camera.dollhouseTarget,
      scale,
      true,
    );
  }

  private applyPlanCamera() {
    const scale = this.getPortraitPlanScale();
    if (this.property.floors?.length) {
      const fl = this.getActiveWalkFloor();
      if (fl) {
        this.setScaledOrbitPose(fl.planPos, fl.planTarget, scale);
        return;
      }
    }
    this.setScaledOrbitPose(
      this.property.camera.planPos,
      this.property.camera.planTarget,
      scale,
    );
  }

  resetCamera() {
    if (this.mode === "firstperson") {
      this.playerPitch = -0.05;
      this.syncFirstPersonCamera();
      return;
    }
    if (this.mode === "plan") {
      this.applyPlanCamera();
      return;
    }
    if (this.stormSimActive && this.apartment.stormSim) {
      this.focusStormRoofCamera();
      return;
    }
    this.applyDollhouseCamera();
  }

  private focusStormRoofCamera() {
    if (!this.apartment.stormSim) return;
    const isPortrait = this.getAspect() < 0.88;
    const roofScale = isPortrait ? Math.min(this.getPortraitDistanceScale(), 1.32) : 1.0;
    const target: [number, number, number] = [...this.apartment.stormSim.focusTarget];
    if (isPortrait) {
      target[1] -= 1.35;
    }
    this.setScaledOrbitPose(this.apartment.stormSim.focusPos, target, roofScale, false);
  }

  focusPlayer() {
    if (this.mode === "firstperson") return;
    const elev = this.player.y;
    const s = this.getPortraitDistanceScale();
    this.controls.target.set(this.player.x, elev + 0.85, this.player.z);
    if (this.mode === "dollhouse") {
      this.camera.position.set(this.player.x - 2.2 * s, elev + 6.0 * s, this.player.z + 5.2 * s);
    }
    this.controls.update();
  }

  zoom(factor: number) {
    if (this.mode === "firstperson") {
      this.camera.fov = Math.max(46, Math.min(86, this.camera.fov * factor));
      this.camera.updateProjectionMatrix();
      return;
    }
    const maxDist = this.property.camera.maxDistance * this.getPortraitDistanceScale();
    const offset = this.camera.position.clone().sub(this.controls.target);
    const len = THREE.MathUtils.clamp(offset.length() * factor, 2.2, maxDist);
    offset.setLength(len);
    this.camera.position.copy(this.controls.target).add(offset);
    this.controls.update();
  }

  setEvening(evening: boolean) {
    this.evening = evening;
    this.applyLighting();
  }

  setStormSimActive(active: boolean, focusRoof = true) {
    if (!this.apartment.stormSim) {
      this.stormSimActive = false;
      this.onStormChange?.(false, false);
      return;
    }
    if (active && this.overlayVisible) {
      this.setOverlayVisible(false, true);
    }
    this.stormSimActive = active;
    this.apartment.stormSim.setActive(active);

    if (active && focusRoof) {
      if (this.mode === "plan") {
        this.setMode("dollhouse", true);
      }
      if (this.property.floors?.length && this.activeFloorId !== "all" && this.activeFloorId !== "f3") {
        this.setFloor("all", false, false);
      }
      if (this.mode === "dollhouse") {
        this.focusStormRoofCamera();
      }
    }
    this.applyFloorVisibility();
    this.applyLighting();
    this.onStormChange?.(this.stormSimActive, this.stormRoofRemodeled);
  }

  setStormRoofRemodeled(remodeled: boolean) {
    if (!this.apartment.stormSim) return;
    this.stormRoofRemodeled = remodeled;
    this.apartment.stormSim.setRemodeledRoof(remodeled);
    this.onStormChange?.(this.stormSimActive, this.stormRoofRemodeled);
  }

  private applyLighting() {
    if (this.evening) {
      this.scene.background = new THREE.Color("#242a30");
      this.hemiLight.color.set("#b8c8dc");
      this.hemiLight.groundColor.set("#4a453f");
      this.hemiLight.intensity = 0.55;
      this.sunLight.intensity = 0.15;
      this.fillLight.intensity = 0.2;
      this.apartment.sunPatchGroup.visible = false;
      for (const l of this.apartment.interiorLights) {
        l.intensity = 2.6;
        l.color.set("#ffecd1");
      }
      for (const m of this.apartment.ledMaterials) {
        m.emissiveIntensity = 1.65;
      }
    } else if (this.stormSimActive) {
      this.scene.background = new THREE.Color("#9aaab8");
      this.hemiLight.color.set("#d8e6f5");
      this.hemiLight.groundColor.set("#8f959a");
      this.hemiLight.intensity = 1.15;
      this.sunLight.intensity = 0.85;
      this.fillLight.intensity = 0.65;
      this.apartment.sunPatchGroup.visible = false;
      for (const l of this.apartment.interiorLights) {
        l.intensity = 1.45;
        l.color.set("#fff6e5");
      }
      for (const m of this.apartment.ledMaterials) {
        m.emissiveIntensity = 1.1;
      }
    } else {
      this.scene.background = new THREE.Color("#e8ece9");
      this.hemiLight.color.set("#f9fbff");
      this.hemiLight.groundColor.set("#c7c4bc");
      this.hemiLight.intensity = 1.35;
      this.sunLight.intensity = 2.0;
      this.fillLight.intensity = 0.55;
      this.apartment.sunPatchGroup.visible = true;
      for (const l of this.apartment.interiorLights) {
        l.intensity = 0.95;
        l.color.set("#fffaf0");
      }
      for (const m of this.apartment.ledMaterials) {
        m.emissiveIntensity = 0.78;
      }
    }
  }

  walkTo(x: number, z: number, targetFloorId?: string) {
    const wf = this.getActiveWalkFloor();
    const goalFloorId = targetFloorId ?? wf?.id;
    if (this.property.stairSystem && wf && goalFloorId) {
      const multiPath = this.property.stairSystem.findMultiFloorPath(
        wf.id,
        this.activeStairRunId,
        this.player.x,
        this.player.z,
        goalFloorId,
        x,
        z,
      );
      if (multiPath.length === 0) return;
      this.route = multiPath;
      const end = multiPath[multiPath.length - 1];
      const destFloor = this.property.floors?.find((f) => f.id === goalFloorId) ?? wf;
      const ey = destFloor.getGroundY ? destFloor.getGroundY(end.x, end.z) : destFloor.elevation;
      this.targetRing.position.set(end.x, ey + 0.018, end.z);
      this.targetRing.visible = true;
      return;
    }

    const raw = wf
      ? wf.findPath(this.player.x, this.player.z, x, z)
      : this.property.findPath(this.player.x, this.player.z, x, z);
    if (raw.length === 0) return;
    this.route = raw.map((p) => ({ x: p.x, z: p.z }));
    const end = raw[raw.length - 1];
    this.targetRing.position.set(end.x, this.getElevation(end.x, end.z, null) + 0.018, end.z);
    this.targetRing.visible = true;
  }

  walkToRoom(id: string, teleport = false) {
    const room = this.property.rooms.find((r) => r.id === id);
    if (!room) return;
    if (teleport) {
      if (room.floorId && room.floorId !== this.walkFloorId) {
        this.setFloor(room.floorId, true, true);
      }
      this.route = [];
      this.activeStairRunId = null;
      this.targetRing.visible = false;
      const elev = this.getElevation(room.spawn.x, room.spawn.z, null);
      this.player.set(room.spawn.x, elev, room.spawn.z);
      this.playerYaw = room.spawn.yaw;
      this.avatar.position.copy(this.player);
      this.avatar.rotation.y = this.playerYaw;
      if (this.mode === "firstperson") this.syncFirstPersonCamera();
      else this.focusPlayer();
      this.checkRoomChange();
      return;
    }
    this.walkTo(room.spawn.x, room.spawn.z, room.floorId);
  }

  holdKey(key: string, pressed: boolean) {
    if (pressed) {
      this.keys.add(key);
      this.route = [];
      this.targetRing.visible = false;
    } else {
      this.keys.delete(key);
    }
  }

  toggleDoor(id: string) {
    const door = this.apartment.doors.find((d) => d.id === id);
    if (!door) return;
    door.open = !door.open;
    this.onDoorToggle?.(door.label, door.open);
  }

  toggleNearestDoor() {
    let closest = null;
    let best = 1.8;
    for (const d of this.apartment.doors) {
      if (d.floorId && d.floorId !== this.walkFloorId) continue;
      const dist = Math.hypot(this.player.x - d.worldPos.x, this.player.z - d.worldPos.z);
      if (dist < best) {
        best = dist;
        closest = d;
      }
    }
    if (closest) this.toggleDoor(closest.id);
  }

  snapshot(): string {
    this.renderer.render(this.scene, this.camera);
    return this.renderer.domElement.toDataURL("image/png");
  }

  private syncFirstPersonCamera() {
    this.camera.position.set(this.player.x, this.player.y + 1.56, this.player.z);
    const euler = new THREE.Euler(this.playerPitch, this.playerYaw, 0, "YXZ");
    this.camera.quaternion.setFromEuler(euler);
  }

  private checkRoomChange() {
    const wf = this.getActiveWalkFloor();
    const r = wf ? wf.roomAt(this.player.x, this.player.z) : this.property.roomAt(this.player.x, this.player.z);
    if (r.id !== this.currentRoomId) {
      this.currentRoomId = r.id;
      this.onRoomChange?.(r);
    }
  }

  private lastAspectIsPortrait: boolean | null = null;

  resize() {
    const w = this.container.clientWidth || window.innerWidth;
    const h = this.container.clientHeight || window.innerHeight;
    const aspect = w / Math.max(1, h);
    this.camera.aspect = aspect;
    if (this.mode === "firstperson") {
      this.camera.fov = aspect < 0.85 ? 80 : 70;
    }
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(w, h);
    if (this.property) {
      this.controls.maxDistance = this.property.camera.maxDistance * this.getPortraitDistanceScale();
      const isPortrait = aspect < 0.96;
      if (this.lastAspectIsPortrait === null) {
        this.lastAspectIsPortrait = isPortrait;
        if (isPortrait && this.mode === "dollhouse") {
          if (this.stormSimActive) this.focusStormRoofCamera();
          else this.applyDollhouseCamera();
        } else if (isPortrait && this.mode === "plan") {
          this.applyPlanCamera();
        }
      } else if (this.lastAspectIsPortrait !== isPortrait) {
        this.lastAspectIsPortrait = isPortrait;
        if (this.mode === "dollhouse") {
          if (this.stormSimActive) this.focusStormRoofCamera();
          else this.applyDollhouseCamera();
        } else if (this.mode === "plan") this.applyPlanCamera();
      }
    }
  }

  private stairExitCooldown = 0;

  private stepManualMovement(moveX: number, moveZ: number, dt = 0.016): boolean {
    this.stairExitCooldown = Math.max(0, this.stairExitCooldown - dt);
    const prevX = this.player.x;
    const prevZ = this.player.z;
    const prevY = this.player.y;

    const stairSys = this.property.stairSystem;
    const activeRun = this.getStairRun(this.activeStairRunId);

    if (activeRun) {
      const res = activeRun.moveOnStair(this.player.x, this.player.z, moveX, moveZ);
      this.player.x = res.x;
      this.player.z = res.z;
      if (res.exit === "lower") {
        this.activeStairRunId = null;
        this.stairExitCooldown = 0.28;
        this.syncFloorDuringStairClimb(activeRun.lowerFloorId);
        this.player.y = this.getElevation(this.player.x, this.player.z, null);
      } else if (res.exit === "upper") {
        this.activeStairRunId = null;
        this.stairExitCooldown = 0.28;
        this.syncFloorDuringStairClimb(activeRun.upperFloorId);
        this.player.y = this.getElevation(this.player.x, this.player.z, null);
      } else {
        this.player.y = activeRun.evalY(this.player.x, this.player.z);
        const midY = (activeRun.yLower + activeRun.yUpper) * 0.5;
        if (this.player.y >= midY + 0.26) {
          this.syncFloorDuringStairClimb(activeRun.upperFloorId);
        } else if (this.player.y <= midY - 0.26) {
          this.syncFloorDuringStairClimb(activeRun.lowerFloorId);
        }
      }
    } else {
      const wf = this.getActiveWalkFloor();
      const next = wf
        ? wf.moveWithCollision(this.player.x, this.player.z, moveX, moveZ)
        : this.property.moveWithCollision(this.player.x, this.player.z, moveX, moveZ);
      this.player.x = next.x;
      this.player.z = next.z;

      // 检测是否主动踏入本层楼梯口（带退出冷却与东向步入判定，杜绝在楼梯口来回抖动切层！）
      if (stairSys && wf && this.stairExitCooldown <= 0 && moveX > -0.0005) {
        const portals = stairSys.portalsByFloor[wf.id] ?? [];
        for (const p of portals) {
          const r = p.triggerRect;
          if (
            this.player.x >= r.x0 &&
            this.player.x <= r.x1 &&
            this.player.z >= r.z0 &&
            this.player.z <= r.z1 &&
            (moveX > 0.0002 || this.player.x >= r.x0 + 0.12)
          ) {
            this.activeStairRunId = p.runId;
            break;
          }
        }
      }
      this.player.y = this.getElevation(this.player.x, this.player.z, this.activeStairRunId);
    }

    const moved = Math.hypot(this.player.x - prevX, this.player.z - prevZ) > 0.0005;
    if (moved) {
      if (this.mode !== "firstperson") {
        this.playerYaw = Math.atan2(-(this.player.x - prevX), -(this.player.z - prevZ));
      } else {
        // 立体全景下平滑跟随角色高度变化
      }
    }
    if (this.mode === "dollhouse" && Math.abs(this.player.y - prevY) > 0.0005) {
      const dy = this.player.y - prevY;
      this.controls.target.y += dy;
      this.camera.position.y += dy;
    }
    return moved;
  }

  private animate() {
    const dt = Math.min(this.clock.getDelta(), 0.05);
    this.elapsed += dt;

    let moving = false;
    let inputF = 0;
    let inputR = 0;
    if (this.keys.has("w") || this.keys.has("arrowup")) inputF += 1;
    if (this.keys.has("s") || this.keys.has("arrowdown")) inputF -= 1;
    if (this.keys.has("d") || this.keys.has("arrowright")) inputR += 1;
    if (this.keys.has("a") || this.keys.has("arrowleft")) inputR -= 1;

    if (inputF !== 0 || inputR !== 0) {
      const speed = this.mode === "firstperson" ? 2.25 : 2.65;
      const forward = new THREE.Vector3();
      this.camera.getWorldDirection(forward);
      forward.y = 0;
      if (forward.lengthSq() < 1e-4) forward.set(0, 0, -1);
      forward.normalize();
      const right = new THREE.Vector3(-forward.z, 0, forward.x);

      const move = new THREE.Vector3()
        .addScaledVector(forward, inputF)
        .addScaledVector(right, inputR)
        .normalize()
        .multiplyScalar(speed * dt);

      moving = this.stepManualMovement(move.x, move.z, dt);
    } else if (this.route.length > 0) {
      const prevY = this.player.y;
      const nextPt = this.route[0];
      if (nextPt.stairRunId !== undefined) {
        this.activeStairRunId = nextPt.stairRunId;
      }
      if (nextPt.floorId && !nextPt.stairRunId) {
        this.syncFloorDuringStairClimb(nextPt.floorId);
      }

      const dx = nextPt.x - this.player.x;
      const dz = nextPt.z - this.player.z;
      const dist = Math.hypot(dx, dz);
      const speed = this.activeStairRunId ? 2.15 : this.mode === "firstperson" ? 2.4 : 2.8;
      if (dist <= speed * dt + 0.02) {
        this.player.x = nextPt.x;
        this.player.z = nextPt.z;
        this.route.shift();
        if (this.route.length === 0) this.targetRing.visible = false;
      } else {
        const targetYaw = Math.atan2(-dx, -dz);
        let diff = targetYaw - this.playerYaw;
        while (diff > Math.PI) diff -= Math.PI * 2;
        while (diff < -Math.PI) diff += Math.PI * 2;
        this.playerYaw += diff * Math.min(1, dt * 9);
        this.player.x += (dx / dist) * speed * dt;
        this.player.z += (dz / dist) * speed * dt;
        moving = true;
      }

      const activeRun = this.getStairRun(this.activeStairRunId);
      if (activeRun) {
        this.player.y = activeRun.evalY(this.player.x, this.player.z);
        const midY = (activeRun.yLower + activeRun.yUpper) * 0.5;
        if (this.player.y >= midY + 0.26) {
          this.syncFloorDuringStairClimb(activeRun.upperFloorId);
        } else if (this.player.y <= midY - 0.26) {
          this.syncFloorDuringStairClimb(activeRun.lowerFloorId);
        }
      } else {
        this.player.y = this.getElevation(this.player.x, this.player.z, null);
      }

      if (this.mode === "dollhouse" && Math.abs(this.player.y - prevY) > 0.0005) {
        const dy = this.player.y - prevY;
        this.controls.target.y += dy;
        this.camera.position.y += dy;
      }
    }

    this.avatar.position.set(this.player.x, this.player.y, this.player.z);
    this.avatar.rotation.y = this.playerYaw;
    const swing = moving ? Math.sin(this.elapsed * 11) * 0.45 : 0;
    const lLeg = this.avatar.getObjectByName("leftLeg");
    const rLeg = this.avatar.getObjectByName("rightLeg");
    const lArm = this.avatar.getObjectByName("leftArm");
    const rArm = this.avatar.getObjectByName("rightArm");
    if (lLeg && rLeg && lArm && rArm) {
      lLeg.rotation.x = swing;
      rLeg.rotation.x = -swing;
      lArm.rotation.x = -swing * 0.7;
      rArm.rotation.x = swing * 0.7;
    }

    for (const d of this.apartment.doors) {
      const target = d.open ? d.openVal : d.closedVal;
      d.currentVal += (target - d.currentVal) * Math.min(1, dt * 9);
      if (d.type === "swing") d.pivot.rotation.y = d.currentVal;
      else if (d.slideAxis === "x") d.pivot.position.x = d.currentVal;
      else d.pivot.position.z = d.currentVal;
    }

    if (this.targetRing.visible) {
      this.targetRing.scale.setScalar(1 + Math.sin(this.elapsed * 6) * 0.12);
    }

    if (this.overlayVisible && this.overlay?.update) {
      this.overlay.update(this.elapsed, dt);
    }
    if (this.stormSimActive && this.apartment.stormSim) {
      this.apartment.stormSim.update(this.elapsed, dt);
    }

    if (this.mode === "firstperson") {
      const bob = moving ? Math.sin(this.elapsed * 10) * 0.018 : 0;
      this.camera.position.set(this.player.x, this.player.y + 1.56 + bob, this.player.z);
      this.camera.quaternion.setFromEuler(
        new THREE.Euler(this.playerPitch, this.playerYaw, 0, "YXZ"),
      );
    } else {
      this.controls.update();
    }

    this.checkRoomChange();
    this.onPoseUpdate?.(this.player.x, this.player.z, this.playerYaw);
    this.updateLabels();
    this.renderer.render(this.scene, this.camera);
  }

  private updateLabels() {
    const w = this.container.clientWidth;
    const h = this.container.clientHeight;
    const isAll = this.activeFloorId === "all";
    for (const marker of this.markers) {
      if (marker.stormMode) {
        const expectedMode = this.stormRoofRemodeled ? "improved" : "original";
        if (!this.stormSimActive || marker.stormMode !== expectedMode) {
          marker.el.style.display = "none";
          continue;
        }
      } else if (marker.overlayLayer) {
        if (!this.overlayVisible || !this.overlayLayerState[marker.overlayLayer]) {
          marker.el.style.display = "none";
          continue;
        }
        if (marker.floorId && this.activeFloorId && !isAll && marker.floorId !== this.activeFloorId) {
          marker.el.style.display = "none";
          continue;
        }
      } else {
        if (
          this.stormSimActive ||
          this.overlayVisible ||
          (marker.modeFilter && !marker.modeFilter.includes(this.mode))
        ) {
          marker.el.style.display = "none";
          continue;
        }
        if (isAll && this.property.floors?.length) {
          marker.el.style.display = "none";
          continue;
        }
        if (marker.floorId && this.walkFloorId && marker.floorId !== this.walkFloorId) {
          marker.el.style.display = "none";
          continue;
        }
      }
      const p = marker.pos.clone().project(this.camera);
      if (p.z > 1) {
        marker.el.style.display = "none";
        continue;
      }
      marker.el.style.display = "flex";
      marker.el.style.transform = `translate(-50%, -50%) translate(${(p.x * 0.5 + 0.5) * w}px, ${(-p.y * 0.5 + 0.5) * h}px)`;
    }
  }
}
