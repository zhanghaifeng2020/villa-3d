import type { Rect } from "./types";

export interface NavMeshConfig {
  walkableZones: Rect[];
  obstacles: Rect[];
  minX: number;
  minZ: number;
  maxX: number;
  maxZ: number;
  cellSize?: number;
}

export function createNavigator(cfg: NavMeshConfig) {
  const cell = cfg.cellSize ?? 0.12;

  function isWalkable(x: number, z: number, radius = 0.2): boolean {
    for (const ob of cfg.obstacles) {
      if (
        x > ob.x0 - radius &&
        x < ob.x1 + radius &&
        z > ob.z0 - radius &&
        z < ob.z1 + radius
      ) {
        return false;
      }
    }
    const samples = [
      [0, 0],
      [radius, 0],
      [-radius, 0],
      [0, radius],
      [0, -radius],
      [radius * 0.7, radius * 0.7],
      [-radius * 0.7, radius * 0.7],
      [radius * 0.7, -radius * 0.7],
      [-radius * 0.7, -radius * 0.7],
    ];
    for (const [dx, dz] of samples) {
      const px = x + dx;
      const pz = z + dz;
      let inside = false;
      for (const zone of cfg.walkableZones) {
        if (px >= zone.x0 && px <= zone.x1 && pz >= zone.z0 && pz <= zone.z1) {
          inside = true;
          break;
        }
      }
      if (!inside) return false;
    }
    return true;
  }

  function moveWithCollision(
    x: number,
    z: number,
    dx: number,
    dz: number,
    radius = 0.19,
  ): { x: number; z: number } {
    if (isWalkable(x + dx, z + dz, radius)) return { x: x + dx, z: z + dz };
    if (isWalkable(x + dx, z, radius)) return { x: x + dx, z };
    if (isWalkable(x, z + dz, radius)) return { x, z: z + dz };
    let lo = 0;
    let hi = 1;
    for (let i = 0; i < 4; i++) {
      const mid = (lo + hi) * 0.5;
      if (isWalkable(x + dx * mid, z + dz * mid, radius)) lo = mid;
      else hi = mid;
    }
    return { x: x + dx * lo, z: z + dz * lo };
  }

  function nearestWalkable(
    tx: number,
    tz: number,
    radius = 0.2,
  ): { x: number; z: number } | null {
    if (isWalkable(tx, tz, radius)) return { x: tx, z: tz };
    for (let dist = 0.1; dist <= 0.95; dist += 0.1) {
      for (let a = 0; a < 16; a++) {
        const ang = (a / 16) * Math.PI * 2;
        const nx = tx + Math.cos(ang) * dist;
        const nz = tz + Math.sin(ang) * dist;
        if (isWalkable(nx, nz, radius)) return { x: nx, z: nz };
      }
    }
    return null;
  }

  function lineClear(x0: number, z0: number, x1: number, z1: number): boolean {
    const dist = Math.hypot(x1 - x0, z1 - z0);
    const steps = Math.max(2, Math.ceil(dist / 0.08));
    for (let i = 1; i <= steps; i++) {
      const t = i / steps;
      if (!isWalkable(x0 + (x1 - x0) * t, z0 + (z1 - z0) * t, 0.16)) {
        return false;
      }
    }
    return true;
  }

  function findPath(
    sx: number,
    sz: number,
    gx: number,
    gz: number,
  ): { x: number; z: number }[] {
    const target = nearestWalkable(gx, gz, 0.18);
    if (!target) return [];
    if (lineClear(sx, sz, target.x, target.z)) return [target];

    const originX = cfg.minX - 0.2;
    const originZ = cfg.minZ - 0.2;
    const cols = Math.ceil((cfg.maxX - originX + 0.2) / cell);
    const rows = Math.ceil((cfg.maxZ - originZ + 0.2) / cell);
    const toGrid = (x: number, z: number) => ({
      c: Math.max(0, Math.min(cols - 1, Math.round((x - originX) / cell))),
      r: Math.max(0, Math.min(rows - 1, Math.round((z - originZ) / cell))),
    });
    const toWorld = (c: number, r: number) => ({
      x: originX + c * cell,
      z: originZ + r * cell,
    });
    const key = (c: number, r: number) => r * cols + c;

    const start = toGrid(sx, sz);
    const end = toGrid(target.x, target.z);
    const open: number[] = [key(start.c, start.r)];
    const came = new Map<number, number>();
    const gScore = new Map<number, number>([[key(start.c, start.r), 0]]);
    const fScore = new Map<number, number>([
      [key(start.c, start.r), Math.hypot(end.c - start.c, end.r - start.r)],
    ]);
    const closed = new Set<number>();
    const passCache = new Map<number, boolean>();

    const passable = (c: number, r: number) => {
      const k = key(c, r);
      if (passCache.has(k)) return passCache.get(k)!;
      const wp = toWorld(c, r);
      const ok = isWalkable(wp.x, wp.z, 0.16);
      passCache.set(k, ok);
      return ok;
    };

    const dirs = [
      [1, 0, 1],
      [-1, 0, 1],
      [0, 1, 1],
      [0, -1, 1],
      [1, 1, 1.414],
      [-1, 1, 1.414],
      [1, -1, 1.414],
      [-1, -1, 1.414],
    ];

    const endKey = key(end.c, end.r);
    let best = key(start.c, start.r);
    let bestDist = Infinity;

    while (open.length > 0) {
      let bestIdx = 0;
      let bestF = Infinity;
      for (let i = 0; i < open.length; i++) {
        const f = fScore.get(open[i]) ?? Infinity;
        if (f < bestF) {
          bestF = f;
          bestIdx = i;
        }
      }
      const cur = open.splice(bestIdx, 1)[0];
      if (cur === endKey) {
        best = cur;
        break;
      }
      closed.add(cur);
      const cc = cur % cols;
      const cr = Math.floor(cur / cols);
      const dEnd = Math.hypot(end.c - cc, end.r - cr);
      if (dEnd < bestDist) {
        bestDist = dEnd;
        best = cur;
      }

      for (const [dc, dr, cost] of dirs) {
        const nc = cc + dc;
        const nr = cr + dr;
        if (nc < 0 || nc >= cols || nr < 0 || nr >= rows) continue;
        const nk = key(nc, nr);
        if (closed.has(nk)) continue;
        if (nk !== endKey && !passable(nc, nr)) continue;
        if (dc !== 0 && dr !== 0 && (!passable(cc + dc, cr) || !passable(cc, cr + dr))) {
          continue;
        }
        const tentative = (gScore.get(cur) ?? Infinity) + cost;
        if (tentative < (gScore.get(nk) ?? Infinity)) {
          came.set(nk, cur);
          gScore.set(nk, tentative);
          fScore.set(nk, tentative + Math.hypot(end.c - nc, end.r - nr));
          if (!open.includes(nk)) open.push(nk);
        }
      }
    }

    const raw: { x: number; z: number }[] = [];
    let k: number | undefined = best;
    while (k !== undefined && k !== key(start.c, start.r)) {
      raw.push(toWorld(k % cols, Math.floor(k / cols)));
      k = came.get(k);
    }
    raw.reverse();
    if (raw.length > 0) raw[raw.length - 1] = target;
    else raw.push(target);

    const smooth: { x: number; z: number }[] = [];
    let anchor = { x: sx, z: sz };
    let i = 0;
    while (i < raw.length) {
      let farthest = i;
      for (let j = raw.length - 1; j > i; j--) {
        if (lineClear(anchor.x, anchor.z, raw[j].x, raw[j].z)) {
          farthest = j;
          break;
        }
      }
      smooth.push(raw[farthest]);
      anchor = raw[farthest];
      i = farthest + 1;
    }
    return smooth;
  }

  return { isWalkable, moveWithCollision, nearestWalkable, findPath };
}
