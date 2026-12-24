import * as THREE from "three";

function makeCanvasTex(
  w: number,
  h: number,
  draw: (ctx: CanvasRenderingContext2D, w: number, h: number) => void,
  repeatX = 1,
  repeatY = 1,
): THREE.CanvasTexture {
  const c = document.createElement("canvas");
  c.width = w;
  c.height = h;
  const ctx = c.getContext("2d")!;
  draw(ctx, w, h);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repeatX, repeatY);
  tex.anisotropy = 8;
  return tex;
}

function makeBeigeMarbleTileTex(repeatX: number, repeatY: number, rotation = 0) {
  const tex = makeCanvasTex(
    512,
    512,
    (ctx, w, h) => {
      ctx.fillStyle = "#e7dbc9";
      ctx.fillRect(0, 0, w, h);
      for (let i = 0; i < 42; i++) {
        const x = (i * 89) % w;
        const y = (i * 137) % h;
        const r = 45 + (i % 5) * 28;
        const grad = ctx.createRadialGradient(x, y, 4, x, y, r);
        grad.addColorStop(0, i % 3 === 0 ? "rgba(196,166,130,0.22)" : "rgba(248,243,234,0.26)");
        grad.addColorStop(1, "rgba(231,219,201,0)");
        ctx.fillStyle = grad;
        ctx.fillRect(0, 0, w, h);
      }
      ctx.strokeStyle = "rgba(176,144,108,0.24)";
      ctx.lineWidth = 2.2;
      for (let i = 0; i < 16; i++) {
        ctx.beginPath();
        const sx = (i * 73) % w;
        const sy = (i * 59) % h;
        ctx.moveTo(sx, sy);
        ctx.bezierCurveTo(sx + 60, sy + 24, sx + 110, sy - 20, sx + 170, sy + 36);
        ctx.stroke();
      }
      ctx.strokeStyle = "rgba(128,112,95,0.42)";
      ctx.lineWidth = 3;
      ctx.strokeRect(1.5, 1.5, w - 3, h - 3);
    },
    repeatX,
    repeatY,
  );
  if (rotation !== 0) {
    tex.center.set(0.5, 0.5);
    tex.rotation = rotation;
  }
  return tex;
}

function makeEmperadorTex() {
  return makeCanvasTex(
    256,
    256,
    (ctx, w, h) => {
      ctx.fillStyle = "#3c2b22";
      ctx.fillRect(0, 0, w, h);
      for (let i = 0; i < 28; i++) {
        ctx.strokeStyle = i % 2 === 0 ? "rgba(225,204,174,0.34)" : "rgba(166,128,94,0.28)";
        ctx.lineWidth = i % 3 === 0 ? 1.8 : 0.9;
        ctx.beginPath();
        const x = (i * 41) % w;
        const y = (i * 53) % h;
        ctx.moveTo(x, y);
        ctx.lineTo(x + 48, y + (i % 2 ? 28 : -22));
        ctx.lineTo(x + 92, y + (i % 3 ? -12 : 34));
        ctx.stroke();
      }
    },
    2,
    1,
  );
}

function makeSunroomWhiteTileTex() {
  return makeCanvasTex(
    512,
    512,
    (ctx, w, h) => {
      ctx.fillStyle = "#ece9e2";
      ctx.fillRect(0, 0, w, h);
      const cell = 64;
      for (let y = 0; y < h; y += cell) {
        for (let x = 0; x < w; x += cell) {
          const shade = ((x * 7 + y * 13) % 9) - 4;
          ctx.fillStyle = `rgb(${236 + shade}, ${233 + shade}, ${226 + shade})`;
          ctx.fillRect(x + 2, y + 2, cell - 4, cell - 4);
        }
      }
      ctx.strokeStyle = "#cbc5ba";
      ctx.lineWidth = 2.5;
      for (let i = 0; i <= w; i += cell) {
        ctx.beginPath();
        ctx.moveTo(i, 0);
        ctx.lineTo(i, h);
        ctx.stroke();
        ctx.beginPath();
        ctx.moveTo(0, i);
        ctx.lineTo(w, i);
        ctx.stroke();
      }
    },
    3,
    2.4,
  );
}

function makeExteriorBrickTex(repeatX = 4, repeatY = 2.5) {
  return makeCanvasTex(
    512,
    256,
    (ctx, w, h) => {
      ctx.fillStyle = "#b8a890";
      ctx.fillRect(0, 0, w, h);
      const rows = 8;
      const cols = 4;
      const rh = h / rows;
      const cw = w / cols;
      const palette = ["#dcc5a2", "#d2b68e", "#e2cea9", "#c9ab84", "#d9be98"];
      for (let r = 0; r < rows; r++) {
        const offset = (r % 2) * (cw * 0.5);
        for (let c = -1; c <= cols; c++) {
          const idx = Math.abs(r * 7 + c * 11) % palette.length;
          ctx.fillStyle = palette[idx];
          ctx.fillRect(c * cw + offset + 2, r * rh + 2, cw - 4, rh - 4);
        }
      }
    },
    repeatX,
    repeatY,
  );
}

function makeTerracottaRoofTex(repeatX = 4, repeatY = 4) {
  return makeCanvasTex(
    512,
    512,
    (ctx, w, h) => {
      ctx.fillStyle = "#c96245";
      ctx.fillRect(0, 0, w, h);
      const cols = 12;
      const cw = w / cols;
      for (let c = 0; c < cols; c++) {
        const x = c * cw;
        const g = ctx.createLinearGradient(x, 0, x + cw, 0);
        g.addColorStop(0, "#a64830");
        g.addColorStop(0.35, "#e07b5c");
        g.addColorStop(0.65, "#cf6446");
        g.addColorStop(1, "#983e28");
        ctx.fillStyle = g;
        ctx.fillRect(x, 0, cw, h);
      }
      const rows = 10;
      const rh = h / rows;
      for (let r = 0; r < rows; r++) {
        const y = r * rh;
        ctx.fillStyle = "rgba(65,24,14,0.34)";
        ctx.fillRect(0, y, w, 4);
        ctx.fillStyle = "rgba(255,212,190,0.16)";
        ctx.fillRect(0, y + 4, w, 2);
      }
    },
    repeatX,
    repeatY,
  );
}

function makeHoneyWoodTex() {
  return makeCanvasTex(
    256,
    256,
    (ctx, w, h) => {
      ctx.fillStyle = "#b5743c";
      ctx.fillRect(0, 0, w, h);
      for (let y = 0; y < h; y += 5) {
        ctx.fillStyle = y % 10 === 0 ? "rgba(130,72,28,0.25)" : "rgba(220,162,102,0.18)";
        ctx.fillRect(0, y, w, 3);
      }
    },
    2,
    2,
  );
}

export function createVillaMaterials() {
  return {
    wallWhite: new THREE.MeshStandardMaterial({ color: "#eeede8", roughness: 0.9 }),
    ceilingWhite: new THREE.MeshStandardMaterial({ color: "#f6f5f0", roughness: 0.92 }),
    beigeDiagFloor: new THREE.MeshStandardMaterial({
      map: makeBeigeMarbleTileTex(4.1, 4.9, Math.PI / 4),
      roughness: 0.2,
      metalness: 0.05,
    }),
    beigeStraightFloor: new THREE.MeshStandardMaterial({
      map: makeBeigeMarbleTileTex(4.5, 2.0, 0),
      roughness: 0.22,
      metalness: 0.05,
    }),
    terraceTileFloor: new THREE.MeshStandardMaterial({
      map: makeBeigeMarbleTileTex(7.0, 2.6, 0),
      roughness: 0.34,
      metalness: 0.04,
    }),
    emperadorBorder: new THREE.MeshStandardMaterial({
      map: makeEmperadorTex(),
      roughness: 0.24,
      metalness: 0.06,
    }),
    blackThreshold: new THREE.MeshStandardMaterial({
      color: "#222427",
      roughness: 0.22,
      metalness: 0.08,
    }),
    sunroomWhiteTile: new THREE.MeshStandardMaterial({
      map: makeSunroomWhiteTileTex(),
      roughness: 0.46,
    }),
    exteriorBrick: new THREE.MeshStandardMaterial({
      map: makeExteriorBrickTex(4, 2.5),
      roughness: 0.82,
    }),
    exteriorBrickParapet: new THREE.MeshStandardMaterial({
      map: makeExteriorBrickTex(3.2, 1.1),
      roughness: 0.82,
    }),
    stoneCoping: new THREE.MeshStandardMaterial({
      color: "#ded7c6",
      roughness: 0.72,
    }),
    sbsBlackMembrane: new THREE.MeshStandardMaterial({
      color: "#2c2e32",
      roughness: 0.62,
      metalness: 0.08,
    }),
    terracottaRoof: new THREE.MeshStandardMaterial({
      map: makeTerracottaRoofTex(3.6, 3.2),
      roughness: 0.68,
    }),
    honeyWood: new THREE.MeshStandardMaterial({
      map: makeHoneyWoodTex(),
      roughness: 0.48,
    }),
    whiteDoor: new THREE.MeshStandardMaterial({
      color: "#f2f0ea",
      roughness: 0.42,
    }),
    whiteAlum: new THREE.MeshStandardMaterial({
      color: "#f0f2f4",
      roughness: 0.32,
      metalness: 0.25,
    }),
    darkAlum: new THREE.MeshStandardMaterial({
      color: "#434c54",
      roughness: 0.35,
      metalness: 0.42,
    }),
    wroughtIron: new THREE.MeshStandardMaterial({
      color: "#232528",
      roughness: 0.42,
      metalness: 0.72,
    }),
    stainlessSteel: new THREE.MeshStandardMaterial({
      color: "#d4dae0",
      roughness: 0.22,
      metalness: 0.85,
    }),
    sunroomGlass: new THREE.MeshPhysicalMaterial({
      color: "#dcebf2",
      transparent: true,
      opacity: 0.26,
      roughness: 0.08,
      metalness: 0.05,
      depthWrite: false,
      side: THREE.DoubleSide,
    }),
    windowGlass: new THREE.MeshPhysicalMaterial({
      color: "#c5d9e4",
      transparent: true,
      opacity: 0.34,
      roughness: 0.1,
      depthWrite: false,
      side: THREE.DoubleSide,
    }),
    ceramicWhite: new THREE.MeshStandardMaterial({
      color: "#f9fafb",
      roughness: 0.18,
      metalness: 0.05,
    }),
    pvcWhite: new THREE.MeshStandardMaterial({
      color: "#eaedf0",
      roughness: 0.38,
    }),
    mattressCream: new THREE.MeshStandardMaterial({
      color: "#e6dfd2",
      roughness: 0.88,
    }),
    bathDarkTile: new THREE.MeshStandardMaterial({
      color: "#6b655e",
      roughness: 0.62,
    }),
  };
}

export type VillaMaterials = ReturnType<typeof createVillaMaterials>;
