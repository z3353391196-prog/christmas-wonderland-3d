/**
 * Narrow-band Surface Nets SDF sculpting & meshing engine.
 *
 * Adapted under the MIT License from:
 *   majidmanzarpour/threejs-procedural-animals
 *   https://github.com/majidmanzarpour/threejs-procedural-animals
 *   Copyright (c) 2026 Majid Manzarpour and procedural-animals contributors
 *
 * Used here to sculpt seamless, organic, clay/plush 3D meshes via polynomial
 * smooth-min blending (smin) and Newton-projected Surface Nets polygonization,
 * replacing stiff cylindrical primitives.
 */

import * as THREE from 'three';

export type Vec3 = [number, number, number];

export const add3 = (a: Vec3, b: Vec3): Vec3 => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
export const sub3 = (a: Vec3, b: Vec3): Vec3 => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
export const cross3 = (a: Vec3, b: Vec3): Vec3 => [
  a[1] * b[2] - a[2] * b[1],
  a[2] * b[0] - a[0] * b[2],
  a[0] * b[1] - a[1] * b[0],
];
export const len3 = (a: Vec3): number => Math.hypot(a[0], a[1], a[2]);
export const norm3 = (a: Vec3): Vec3 => {
  const l = len3(a) || 1;
  return [a[0] / l, a[1] / l, a[2] / l];
};

export function frameZY(zDir: Vec3, upHint: Vec3 = [0, 1, 0]): [Vec3, Vec3, Vec3] {
  const z = norm3(zDir);
  let x = cross3(upHint, z);
  if (len3(x) < 1e-6) x = cross3([1, 0, 0], z);
  x = norm3(x);
  const y = cross3(z, x);
  return [x, y, z];
}

const T_ELL = 0;
const T_CONE = 1;

export interface SDFPrim {
  type: number;
  P: Float64Array;
  k: number;
  carve: boolean;
  id: number;
}

function sminf(a: number, b: number, k: number): number {
  if (k <= 0) return a < b ? a : b;
  const d = a - b;
  const h = Math.max(k - Math.abs(d), 0) / k;
  return (a < b ? a : b) - h * h * k * 0.25;
}

export class SDFModel {
  prims: SDFPrim[] = [];

  /** Oriented ellipsoid with smooth-min blend radius `k` (or smooth subtraction when `carve: true`). */
  ell(o: { c: Vec3; r: Vec3; axis?: Vec3; up?: Vec3; k?: number; carve?: boolean }): SDFPrim {
    const [ax, ay, az] = frameZY(o.axis ?? [0, 0, 1], o.up ?? [0, 1, 0]);
    const P = new Float64Array(15);
    P.set(o.c, 0);
    P.set(ax, 3);
    P.set(ay, 6);
    P.set(az, 9);
    P[12] = o.r[0];
    P[13] = o.r[1];
    P[14] = o.r[2];
    return this._push(T_ELL, P, o);
  }

  /** Sphere with smooth-min blend radius `k`. */
  sphere(o: { c: Vec3; rad: number; k?: number; carve?: boolean }): SDFPrim {
    return this.ell({ c: o.c, r: [o.rad, o.rad, o.rad], k: o.k, carve: o.carve });
  }

  /** IQ exact round cone (tapered organic capsule) between `a` (radius `ra`) and `b` (radius `rb`). */
  cone(o: { a: Vec3; b: Vec3; ra: number; rb: number; k?: number; carve?: boolean }): SDFPrim {
    const P = new Float64Array(12);
    const ba = sub3(o.b, o.a);
    const l2 = ba[0] * ba[0] + ba[1] * ba[1] + ba[2] * ba[2];
    if (l2 < 1e-10) {
      return this.sphere({ c: o.a, rad: Math.max(o.ra, o.rb), k: o.k, carve: o.carve });
    }
    const rr = o.ra - o.rb;
    P.set(o.a, 0);
    P.set(ba, 3);
    P[6] = l2;
    P[7] = rr;
    P[8] = l2 - rr * rr;
    P[9] = 1 / l2;
    P[10] = o.ra;
    P[11] = o.rb;
    return this._push(T_CONE, P, o);
  }

  private _push(type: number, P: Float64Array, o: { k?: number; carve?: boolean }): SDFPrim {
    const prim: SDFPrim = {
      type,
      P,
      k: o.k ?? 0.035,
      carve: !!o.carve,
      id: this.prims.length,
    };
    this.prims.push(prim);
    return prim;
  }

  static dist(pr: SDFPrim, x: number, y: number, z: number): number {
    const P = pr.P;
    if (pr.type === T_ELL) {
      const dx = x - P[0];
      const dy = y - P[1];
      const dz = z - P[2];
      const lx = dx * P[3] + dy * P[4] + dz * P[5];
      const ly = dx * P[6] + dy * P[7] + dz * P[8];
      const lz = dx * P[9] + dy * P[10] + dz * P[11];
      const rx = P[12];
      const ry = P[13];
      const rz = P[14];
      const qx = lx / rx;
      const qy = ly / ry;
      const qz = lz / rz;
      const k0 = Math.sqrt(qx * qx + qy * qy + qz * qz);
      const sx = qx / rx;
      const sy = qy / ry;
      const sz = qz / rz;
      const k1 = Math.sqrt(sx * sx + sy * sy + sz * sz);
      if (k1 < 1e-12) return -Math.min(rx, ry, rz);
      return (k0 * (k0 - 1)) / k1;
    }

    // IQ exact round cone
    const pax = x - P[0];
    const pay = y - P[1];
    const paz = z - P[2];
    const bax = P[3];
    const bay = P[4];
    const baz = P[5];
    const l2 = P[6];
    const rr = P[7];
    const a2 = P[8];
    const il2 = P[9];
    const r1 = P[10];
    const r2 = P[11];
    const yy = pax * bax + pay * bay + paz * baz;
    const zz = yy - l2;
    const vx = pax * l2 - bax * yy;
    const vy = pay * l2 - bay * yy;
    const vz = paz * l2 - baz * yy;
    const x2 = vx * vx + vy * vy + vz * vz;
    const y2 = yy * yy * l2;
    const z2 = zz * zz * l2;
    const k = Math.sign(rr) * rr * rr * x2;
    if (Math.sign(zz) * a2 * z2 > k) return Math.sqrt(x2 + z2) * il2 - r2;
    if (Math.sign(yy) * a2 * y2 < k) return Math.sqrt(x2 + y2) * il2 - r1;
    return (Math.sqrt(Math.max(0, x2 * a2 * il2)) + yy * rr) * il2 - r1;
  }

  static evalList(list: SDFPrim[], x: number, y: number, z: number): number {
    let d = 1e9;
    for (let i = 0; i < list.length; i++) {
      const pr = list[i];
      const di = SDFModel.dist(pr, x, y, z);
      if (!pr.carve) {
        d = sminf(d, di, pr.k);
      } else {
        d = -sminf(-d, di, pr.k);
      }
    }
    return d;
  }

  static cull(list: SDFPrim[], cx: number, cy: number, cz: number, rho: number, kmax: number): SDFPrim[] {
    const n = list.length;
    const dv = new Float64Array(n);
    let best = 1e9;
    for (let i = 0; i < n; i++) {
      dv[i] = SDFModel.dist(list[i], cx, cy, cz);
      if (!list[i].carve && dv[i] < best) best = dv[i];
    }
    const out: SDFPrim[] = [];
    const margin = 2.2 * rho + 0.5 * kmax;
    for (let i = 0; i < n; i++) {
      const pr = list[i];
      if (!pr.carve) {
        if (dv[i] - best < margin + pr.k) out.push(pr);
      } else if (dv[i] < pr.k + margin + Math.max(0, -best)) {
        out.push(pr);
      }
    }
    return out;
  }
}

export function sdfGradient(list: SDFPrim[], x: number, y: number, z: number, e = 0.0008): Vec3 {
  const f = SDFModel.evalList;
  const a = f(list, x + e, y - e, z - e);
  const b = f(list, x - e, y - e, z + e);
  const c = f(list, x - e, y + e, z - e);
  const d = f(list, x + e, y + e, z + e);
  const inv = 1 / (4 * e);
  return [(a - b - c + d) * inv, (-a - b + c + d) * inv, (-a + b - c + d) * inv];
}

/**
 * Casts a ray from an interior origin along `dir` to find the exact SDF=0 surface point
 * and outward unit normal (via bracket + bisection). Guarantees zero clipping for eyes & smile.
 */
export function raycastSDFSurface(
  model: SDFModel,
  origin: Vec3,
  dir: Vec3,
  maxDist = 0.9
): { pos: THREE.Vector3; normal: THREE.Vector3 } {
  const d = norm3(dir);
  const prims = model.prims;
  let tLo = 0;
  let tHi = maxDist;
  const steps = 64;
  for (let i = 1; i <= steps; i++) {
    const t = (i / steps) * maxDist;
    const val = SDFModel.evalList(prims, origin[0] + d[0] * t, origin[1] + d[1] * t, origin[2] + d[2] * t);
    if (val >= 0) {
      tHi = t;
      tLo = ((i - 1) / steps) * maxDist;
      break;
    }
  }
  for (let it = 0; it < 16; it++) {
    const mid = 0.5 * (tLo + tHi);
    const val = SDFModel.evalList(prims, origin[0] + d[0] * mid, origin[1] + d[1] * mid, origin[2] + d[2] * mid);
    if (val < 0) tLo = mid;
    else tHi = mid;
  }
  const tFinal = 0.5 * (tLo + tHi);
  const px = origin[0] + d[0] * tFinal;
  const py = origin[1] + d[1] * tFinal;
  const pz = origin[2] + d[2] * tFinal;
  const g = sdfGradient(prims, px, py, pz, 0.001);
  const gn = norm3(g);
  return {
    pos: new THREE.Vector3(px, py, pz),
    normal: new THREE.Vector3(gn[0], gn[1], gn[2]),
  };
}

const gradient = sdfGradient;

export interface SDFMeshOptions {
  /** Voxel grid spacing (smaller = finer sculpted detail). Recommended 0.022–0.032 for 0.6m–1.2m parts. */
  h?: number;
  /** Cylindrical UV bounds [yMin, yMax] for mapping fabric patterns (snowflakes, stripes, panko). */
  cylindricalUV?: { yMin: number; yMax: number; uRepeat?: number; uOffset?: number };
  /** Optional smooth vertex color evaluator given position (x,y,z) and analytic unit normal (nx,ny,nz). */
  vertexColor?: (x: number, y: number, z: number, nx: number, ny: number, nz: number) => THREE.Color;
  /** Subtle ambient occlusion in SDF creases (0..0.35), multiplies vertex colors if enabled. */
  creaseAO?: number;
}

/**
 * Polygonizes an SDFModel into a smooth Three.js BufferGeometry via Narrow-Band Surface Nets
 * with Newton surface projection and analytic SDF-gradient normals.
 */
export function buildSDFGeometry(
  model: SDFModel,
  bmin: Vec3,
  bmax: Vec3,
  opts: SDFMeshOptions = {}
): THREE.BufferGeometry {
  const prims = model.prims;
  const h = opts.h ?? 0.028;
  const F = 4;
  const kmax = prims.reduce((m, p) => Math.max(m, p.k), 0);
  const eP = Math.min(0.0006, 0.5 * h);
  const eN = Math.min(0.001, 0.7 * h);
  const tolP = Math.min(2e-5, 0.02 * h);

  const nx = Math.ceil((bmax[0] - bmin[0]) / h) + 3;
  const ny = Math.ceil((bmax[1] - bmin[1]) / h) + 3;
  const nz = Math.ceil((bmax[2] - bmin[2]) / h) + 3;
  const ox = bmin[0] - h;
  const oy = bmin[1] - h;
  const oz = bmin[2] - h;

  const cnx = Math.ceil((nx - 1) / F);
  const cny = Math.ceil((ny - 1) / F);
  const cnz = Math.ceil((nz - 1) / F);
  const H = h * F;

  // 1. Coarse pass
  const cv = new Float32Array((cnx + 1) * (cny + 1) * (cnz + 1)).fill(NaN);
  const cidx = (i: number, j: number, k: number) => i + (cnx + 1) * (j + (cny + 1) * k);
  for (let k = 0; k <= cnz; k++) {
    for (let j = 0; j <= cny; j++) {
      for (let i = 0; i <= cnx; i++) {
        cv[cidx(i, j, k)] = SDFModel.evalList(prims, ox + i * H, oy + j * H, oz + k * H);
      }
    }
  }

  // 2. Active coarse cells near zero level set
  const cellIdx = (i: number, j: number, k: number) => i + cnx * (j + cny * k);
  const active = new Uint8Array(cnx * cny * cnz);
  const reach = H * Math.sqrt(3) * 1.15;
  for (let k = 0; k < cnz; k++) {
    for (let j = 0; j < cny; j++) {
      for (let i = 0; i < cnx; i++) {
        let mn = 1e9;
        let neg = false;
        let posFlag = false;
        for (let c = 0; c < 8; c++) {
          const v = cv[cidx(i + (c & 1), j + ((c >> 1) & 1), k + ((c >> 2) & 1))];
          const a = Math.abs(v);
          if (a < mn) mn = a;
          if (v < 0) neg = true;
          else posFlag = true;
        }
        if ((neg && posFlag) || mn < reach * 0.5) active[cellIdx(i, j, k)] = 1;
      }
    }
  }

  // 3. Fine pass only inside active coarse cells
  const fv = new Float32Array(nx * ny * nz).fill(NaN);
  const fidx = (x: number, y: number, z: number) => x + nx * (y + ny * z);
  const cellLists = new Map<number, SDFPrim[]>();
  const rho = H * Math.sqrt(3) * 0.5;

  for (let k = 0; k < cnz; k++) {
    for (let j = 0; j < cny; j++) {
      for (let i = 0; i < cnx; i++) {
        const ci = cellIdx(i, j, k);
        if (!active[ci]) continue;
        const cx = ox + (i + 0.5) * H;
        const cy = oy + (j + 0.5) * H;
        const cz = oz + (k + 0.5) * H;
        const list = SDFModel.cull(prims, cx, cy, cz, rho, kmax);
        cellLists.set(ci, list);
        const x0 = i * F;
        const y0 = j * F;
        const z0 = k * F;
        for (let z = z0; z <= Math.min(z0 + F, nz - 1); z++) {
          for (let y = y0; y <= Math.min(y0 + F, ny - 1); y++) {
            for (let x = x0; x <= Math.min(x0 + F, nx - 1); x++) {
              const id = fidx(x, y, z);
              if (fv[id] === fv[id]) continue;
              fv[id] = list.length ? SDFModel.evalList(list, ox + x * h, oy + y * h, oz + z * h) : 1;
            }
          }
        }
      }
    }
  }

  const listFor = (x: number, y: number, z: number): SDFPrim[] => {
    const i = Math.min(cnx - 1, Math.floor(x / F));
    const j = Math.min(cny - 1, Math.floor(y / F));
    const k = Math.min(cnz - 1, Math.floor(z / F));
    return cellLists.get(cellIdx(i, j, k)) || prims;
  };

  // 4. Surface Nets vertices + Newton projection onto true zero-isosurface
  const vmap = new Map<number, number>();
  const pos: number[] = [];
  const cellOf: number[] = [];
  const edges: [number, number][] = [
    [0, 1], [2, 3], [4, 5], [6, 7],
    [0, 2], [1, 3], [4, 6], [5, 7],
    [0, 4], [1, 5], [2, 6], [3, 7],
  ];
  const corner = new Float64Array(8);

  for (let k = 0; k < cnz; k++) {
    for (let j = 0; j < cny; j++) {
      for (let i = 0; i < cnx; i++) {
        const ci = cellIdx(i, j, k);
        if (!active[ci]) continue;
        const list = cellLists.get(ci) || prims;
        const x0 = i * F;
        const y0 = j * F;
        const z0 = k * F;
        for (let z = z0; z < Math.min(z0 + F, nz - 1); z++) {
          for (let y = y0; y < Math.min(y0 + F, ny - 1); y++) {
            for (let x = x0; x < Math.min(x0 + F, nx - 1); x++) {
              let mask = 0;
              let bad = false;
              for (let c = 0; c < 8; c++) {
                const v = fv[fidx(x + (c & 1), y + ((c >> 1) & 1), z + ((c >> 2) & 1))];
                if (v !== v) {
                  bad = true;
                  break;
                }
                corner[c] = v;
                if (v < 0) mask |= 1 << c;
              }
              if (bad || mask === 0 || mask === 255) continue;

              let sx = 0;
              let sy = 0;
              let sz = 0;
              let cnt = 0;
              for (let ei = 0; ei < edges.length; ei++) {
                const [a, b] = edges[ei];
                const va = corner[a];
                const vb = corner[b];
                if (va < 0 === vb < 0) continue;
                const t = va / (va - vb);
                const ax = a & 1;
                const ay = (a >> 1) & 1;
                const az = (a >> 2) & 1;
                const bx = b & 1;
                const by = (b >> 1) & 1;
                const bz = (b >> 2) & 1;
                sx += ax + (bx - ax) * t;
                sy += ay + (by - ay) * t;
                sz += az + (bz - az) * t;
                cnt++;
              }

              let px = ox + (x + sx / cnt) * h;
              let py = oy + (y + sy / cnt) * h;
              let pz = oz + (z + sz / cnt) * h;

              // Two Newton steps onto exact SDF=0 surface
              for (let it = 0; it < 2; it++) {
                const a = SDFModel.evalList(list, px + eP, py - eP, pz - eP);
                const b = SDFModel.evalList(list, px - eP, py - eP, pz + eP);
                const c2 = SDFModel.evalList(list, px - eP, py + eP, pz - eP);
                const d2 = SDFModel.evalList(list, px + eP, py + eP, pz + eP);
                const d = (a + b + c2 + d2) * 0.25;
                const gx = (a - b - c2 + d2) / (4 * eP);
                const gy = (-a - b + c2 + d2) / (4 * eP);
                const gz = (-a + b - c2 + d2) / (4 * eP);
                const g2 = gx * gx + gy * gy + gz * gz + 1e-12;
                let stx = (-d * gx) / g2;
                let sty = (-d * gy) / g2;
                let stz = (-d * gz) / g2;
                const sl = Math.hypot(stx, sty, stz);
                if (sl > h) {
                  stx *= h / sl;
                  sty *= h / sl;
                  stz *= h / sl;
                }
                px += stx;
                py += sty;
                pz += stz;
                if (Math.abs(d) < tolP) break;
              }

              const lo = 0.35 * h;
              px = Math.min(Math.max(px, ox + x * h - lo), ox + (x + 1) * h + lo);
              py = Math.min(Math.max(py, oy + y * h - lo), oy + (y + 1) * h + lo);
              pz = Math.min(Math.max(pz, oz + z * h - lo), oz + (z + 1) * h + lo);

              const fid = fidx(x, y, z);
              vmap.set(fid, pos.length / 3);
              pos.push(px, py, pz);
              cellOf.push(fid);
            }
          }
        }
      }
    }
  }

  // 5. Quad faces split along shorter diagonal
  const idx: number[] = [];
  const nV = pos.length / 3;
  const dist2 = (a: number, b: number) => {
    const dx = pos[a * 3] - pos[b * 3];
    const dy = pos[a * 3 + 1] - pos[b * 3 + 1];
    const dz = pos[a * 3 + 2] - pos[b * 3 + 2];
    return dx * dx + dy * dy + dz * dz;
  };
  const strides = [1, nx, nx * ny];
  const dims = [nx, ny, nz];

  for (let v = 0; v < nV; v++) {
    const c = cellOf[v];
    const z = Math.floor(c / (nx * ny));
    const y = Math.floor((c - z * nx * ny) / nx);
    const x = c - z * nx * ny - y * nx;
    for (let a = 0; a < 3; a++) {
      const b = (a + 1) % 3;
      const cc = (a + 2) % 3;
      const p0: [number, number, number] = [x, y, z];
      p0[b] += 1;
      p0[cc] += 1;
      if (p0[0] >= nx || p0[1] >= ny || p0[2] >= nz) continue;
      const p1: [number, number, number] = [p0[0], p0[1], p0[2]];
      p1[a] += 1;
      if (p1[a] >= dims[a]) continue;
      const v0 = fv[fidx(p0[0], p0[1], p0[2])];
      const v1 = fv[fidx(p1[0], p1[1], p1[2])];
      if (v0 !== v0 || v1 !== v1) continue;
      if (v0 < 0 === v1 < 0) continue;
      const A = vmap.get(c);
      const B = vmap.get(c + strides[b]);
      const C = vmap.get(c + strides[b] + strides[cc]);
      const D = vmap.get(c + strides[cc]);
      if (A === undefined || B === undefined || C === undefined || D === undefined) continue;
      const q = v0 < 0 ? [A, B, C, D] : [A, D, C, B];
      if (dist2(q[0], q[2]) <= dist2(q[1], q[3])) {
        idx.push(q[0], q[1], q[2], q[0], q[2], q[3]);
      } else {
        idx.push(q[0], q[1], q[3], q[1], q[2], q[3]);
      }
    }
  }

  // 6. Analytic gradient normals (+ optional UVs & vertex colors + subtle SDF crease AO)
  const nrm = new Float32Array(nV * 3);
  const uvs = opts.cylindricalUV ? new Float32Array(nV * 2) : null;
  const cols = opts.vertexColor || opts.creaseAO ? new Float32Array(nV * 3) : null;
  const aoStrength = opts.creaseAO ?? 0;

  for (let v = 0; v < nV; v++) {
    const c = cellOf[v];
    const z = Math.floor(c / (nx * ny));
    const y = Math.floor((c - z * nx * ny) / nx);
    const x = c - z * nx * ny - y * nx;
    const list = listFor(x, y, z);
    const vx = pos[v * 3];
    const vy = pos[v * 3 + 1];
    const vz = pos[v * 3 + 2];
    const g = gradient(list, vx, vy, vz, eN);
    const l = Math.hypot(g[0], g[1], g[2]) || 1;
    const nxv = g[0] / l;
    const nyv = g[1] / l;
    const nzv = g[2] / l;
    nrm[v * 3] = nxv;
    nrm[v * 3 + 1] = nyv;
    nrm[v * 3 + 2] = nzv;

    if (uvs && opts.cylindricalUV) {
      const { yMin, yMax, uRepeat = 1, uOffset = 0 } = opts.cylindricalUV;
      // Seamless mirrored cylindrical U (0 at front center, 1 at back center) -> zero seam stretching
      const theta = Math.abs(Math.atan2(vx, vz)); // 0..PI
      const u = (theta / Math.PI) * uRepeat + uOffset;
      const vt = THREE.MathUtils.clamp((vy - yMin) / Math.max(1e-4, yMax - yMin), 0, 1);
      uvs[v * 2] = u;
      uvs[v * 2 + 1] = vt;
    }

    if (cols) {
      const base = opts.vertexColor ? opts.vertexColor(vx, vy, vz, nxv, nyv, nzv) : new THREE.Color(1, 1, 1);
      if (aoStrength > 0) {
        // 2-tap SDF ambient occlusion: checks how open the field is along the outward normal
        const s1 = SDFModel.evalList(prims, vx + nxv * 0.045, vy + nyv * 0.045, vz + nzv * 0.045) / 0.045;
        const s2 = SDFModel.evalList(prims, vx + nxv * 0.11, vy + nyv * 0.11, vz + nzv * 0.11) / 0.11;
        const occ = THREE.MathUtils.clamp((s1 * 0.6 + s2 * 0.4), 0.15, 1.0);
        const ao = 1 - aoStrength * (1 - occ);
        base.multiplyScalar(ao);
      }
      cols[v * 3] = base.r;
      cols[v * 3 + 1] = base.g;
      cols[v * 3 + 2] = base.b;
    }
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(pos), 3));
  geo.setAttribute('normal', new THREE.BufferAttribute(nrm, 3));
  if (uvs) geo.setAttribute('uv', new THREE.BufferAttribute(uvs, 2));
  if (cols) geo.setAttribute('color', new THREE.BufferAttribute(cols, 3));
  geo.setIndex(new THREE.BufferAttribute(nV > 65535 ? new Uint32Array(idx) : new Uint16Array(idx), 1));
  geo.computeBoundingSphere();
  return geo;
}
