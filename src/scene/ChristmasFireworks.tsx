import { useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { fireworkQueue, playerFacingLiveState } from './interactionState';
import { playerLiveState } from './collisionWorld';
import { audioEngine } from '../utils/audioEngine';

const MAX_ROCKETS = 10;
const RAYS_PER_ROCKET = 104;
const TRAIL_SEGS = 3; // 每根光丝由 3 段相连折线组成自然下垂弧线（丝丝分明、绝不糊成灰团！）
const LINE_VERTS_PER_ROCKET = RAYS_PER_ROCKET * TRAIL_SEGS * 2;
const TOTAL_LINE_VERTS = MAX_ROCKETS * LINE_VERTS_PER_ROCKET;

// 二次细碎星钻闪点（极细锐利星点，每发 104 颗）
const TOTAL_CRACKLE_SPARKS = MAX_ROCKETS * RAYS_PER_ROCKET;

// 地面手放礼花箱喷泉细光丝
const FOUNTAIN_RAYS = 54;
const FOUNTAIN_VERTS = FOUNTAIN_RAYS * 2;

const FIREWORK_PALETTES: [string, string, string][] = [
  ['#fff5cc', '#ffbe38', '#ff6e24'], // 黄金菊花流瀑
  ['#fff0f7', '#ff5ea8', '#ff2d78'], // 浪漫樱粉星芒
  ['#ebfcff', '#45e0ff', '#2888ff'], // 极光星蓝光丝
  ['#fff6d8', '#ff4d4d', '#ffae2e'], // 圣诞红金礼花
  ['#eafff2', '#4ef09c', '#ffe26a'], // 翡翠鎏金星雨
  ['#f7ebff', '#c876ff', '#ff79c6'], // 梦幻紫罗兰金丝
];

interface RocketState {
  active: boolean;
  phase: 'delay' | 'rise' | 'burst';
  delay: number;
  age: number;
  riseDur: number;
  burstDur: number;
  startX: number;
  startY: number;
  startZ: number;
  targetX: number;
  targetY: number;
  targetZ: number;
  radius: number;
  style: 'chrysanthemum' | 'willow' | 'ring' | 'heart';
  cHead: THREE.Color;
  cMid: THREE.Color;
  cTail: THREE.Color;
  dirs: Float32Array;
  speeds: Float32Array;
  playAudio: boolean;
}

/**
 * 丝绸光轨锐利 3D 圣诞烟花系统（彻底告别模糊灰团！）：
 * - 使用 THREE.LineSegments 绘制 104 根/发 细锐弯曲光丝彗尾（亮白细头 → 鲜艳彩段 → 自然淡出尾迹）
 * - 叠加二次细碎星钻闪点（2~7px 极锐星芒，绝无 56px 糊团叠加）
 * - 支持天空定时自动绽放 + 手动脚前红金礼花箱细金光丝喷泉直冲天际
 */
export const ChristmasFireworks = () => {
  const linesRef = useRef<THREE.LineSegments>(null);
  const sparksRef = useRef<THREE.Points>(null);
  const flashLightRef = useRef<THREE.PointLight>(null);

  // 地面手放礼花箱与金色喷泉细丝
  const launcherBoxRef = useRef<THREE.Group>(null);
  const fountainLinesRef = useRef<THREE.LineSegments>(null);
  const fountainLightRef = useRef<THREE.PointLight>(null);
  const launcherState = useRef({ active: false, x: 0, z: 16, age: 0, duration: 3.4 });

  const autoTimerRef = useRef(1.1);

  const rockets = useMemo<RocketState[]>(() => {
    const arr: RocketState[] = [];
    const styles: RocketState['style'][] = ['chrysanthemum', 'willow', 'ring'];
    for (let r = 0; r < MAX_ROCKETS; r++) {
      const dirs = new Float32Array(RAYS_PER_ROCKET * 3);
      const speeds = new Float32Array(RAYS_PER_ROCKET);
      for (let i = 0; i < RAYS_PER_ROCKET; i++) {
        const u = (i + 0.5) / RAYS_PER_ROCKET;
        const phi = Math.acos(1 - 2 * u);
        const theta = Math.PI * (1 + Math.sqrt(5)) * i + Math.sin(r * 19 + i * 0.9) * 0.12;
        dirs[i * 3] = Math.sin(phi) * Math.cos(theta);
        dirs[i * 3 + 1] = Math.cos(phi);
        dirs[i * 3 + 2] = Math.sin(phi) * Math.sin(theta);
        // 双层星芒（内层短花芯 + 外层长丝绸流瀑）
        speeds[i] = i % 4 === 0 ? 0.54 + (i % 5) * 0.04 : 0.92 + (i % 7) * 0.032;
      }
      arr.push({
        active: false,
        phase: 'rise',
        delay: 0,
        age: 0,
        riseDur: 0.78,
        burstDur: 2.6,
        startX: 0,
        startY: 2,
        startZ: -25,
        targetX: 0,
        targetY: 26,
        targetZ: -25,
        radius: 12,
        style: styles[r % styles.length],
        cHead: new THREE.Color('#fff5cc'),
        cMid: new THREE.Color('#ffbe38'),
        cTail: new THREE.Color('#ff6e24'),
        dirs,
        speeds,
        playAudio: false,
      });
    }
    return arr;
  }, []);

  // 主光丝几何与颜色缓冲
  const { lineGeo, linePos, lineCol } = useMemo(() => {
    const pos = new Float32Array(TOTAL_LINE_VERTS * 3);
    const col = new Float32Array(TOTAL_LINE_VERTS * 3);
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    geo.setAttribute('color', new THREE.BufferAttribute(col, 3));
    return { lineGeo: geo, linePos: pos, lineCol: col };
  }, []);

  const lineMat = useMemo(
    () =>
      new THREE.LineBasicMaterial({
        vertexColors: true,
        transparent: true,
        opacity: 0.95,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
        toneMapped: false,
      }),
    []
  );

  // 锐利细星钻闪点缓冲（严格限制像素大小 2~7px，绝不发糊！）
  const { sparkGeo, sparkPos, sparkCol, sparkSz } = useMemo(() => {
    const pos = new Float32Array(TOTAL_CRACKLE_SPARKS * 3);
    const col = new Float32Array(TOTAL_CRACKLE_SPARKS * 3);
    const sz = new Float32Array(TOTAL_CRACKLE_SPARKS);
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    geo.setAttribute('aColor', new THREE.BufferAttribute(col, 3));
    geo.setAttribute('aSize', new THREE.BufferAttribute(sz, 1));
    return { sparkGeo: geo, sparkPos: pos, sparkCol: col, sparkSz: sz };
  }, []);

  const sparkMat = useMemo(
    () =>
      new THREE.ShaderMaterial({
        transparent: true,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
        toneMapped: false,
        vertexShader: `
          attribute vec3 aColor;
          attribute float aSize;
          varying vec3 vColor;
          varying float vVis;
          void main() {
            vColor = aColor;
            vVis = aSize > 0.01 ? 1.0 : 0.0;
            vec4 mv = modelViewMatrix * vec4(position, 1.0);
            float dist = max(8.0, -mv.z);
            gl_PointSize = clamp((aSize * 115.0) / dist, 0.0, 7.5);
            gl_Position = projectionMatrix * mv;
          }
        `,
        fragmentShader: `
          varying vec3 vColor;
          varying float vVis;
          void main() {
            if (vVis < 0.5) discard;
            vec2 p = gl_PointCoord - vec2(0.5);
            // 锐利十字星芒核心，避免圆形模糊灰斑
            float dist = length(p);
            if (dist > 0.5) discard;
            float star = max(
              smoothstep(0.14, 0.0, abs(p.x)) * smoothstep(0.48, 0.0, abs(p.y)),
              smoothstep(0.14, 0.0, abs(p.y)) * smoothstep(0.48, 0.0, abs(p.x))
            );
            float dotCore = smoothstep(0.28, 0.0, dist);
            float intensity = clamp(dotCore + star * 0.85, 0.0, 1.0);
            gl_FragColor = vec4(vColor * 1.45, intensity);
          }
        `,
      }),
    []
  );

  // 地面礼花箱喷泉细光丝
  const { fGeo, fPos, fCol, fVel } = useMemo(() => {
    const pos = new Float32Array(FOUNTAIN_VERTS * 3);
    const col = new Float32Array(FOUNTAIN_VERTS * 3);
    const vel = new Float32Array(FOUNTAIN_RAYS * 4);
    for (let i = 0; i < FOUNTAIN_RAYS; i++) {
      const a = (i / FOUNTAIN_RAYS) * Math.PI * 2 + (i % 5) * 0.45;
      const spread = 0.55 + (i % 9) * 0.22;
      vel[i * 4] = Math.cos(a) * spread;
      vel[i * 4 + 1] = 5.2 + (i % 7) * 0.9;
      vel[i * 4 + 2] = Math.sin(a) * spread;
      vel[i * 4 + 3] = i / FOUNTAIN_RAYS;
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    geo.setAttribute('color', new THREE.BufferAttribute(col, 3));
    return { fGeo: geo, fPos: pos, fCol: col, fVel: vel };
  }, []);

  const spawnRocket = (
    startX: number,
    startY: number,
    startZ: number,
    targetX: number,
    targetY: number,
    targetZ: number,
    radius: number,
    playAudio: boolean,
    delay = 0,
    forcedStyle?: RocketState['style'],
    forcedPaletteIdx?: number
  ) => {
    const slot = rockets.find((r) => !r.active) ?? rockets[0];
    const pal =
      FIREWORK_PALETTES[
        forcedPaletteIdx !== undefined
          ? forcedPaletteIdx % FIREWORK_PALETTES.length
          : Math.floor(Math.random() * FIREWORK_PALETTES.length)
      ];
    const styles: RocketState['style'][] = ['chrysanthemum', 'willow', 'ring'];
    slot.active = true;
    slot.phase = delay > 0 ? 'delay' : 'rise';
    slot.delay = delay;
    slot.age = 0;
    slot.riseDur = 0.62 + Math.random() * 0.24;
    slot.burstDur = forcedStyle === 'heart' ? 3.2 : 2.55 + Math.random() * 0.65;
    slot.startX = startX;
    slot.startY = startY;
    slot.startZ = startZ;
    slot.targetX = targetX;
    slot.targetY = targetY;
    slot.targetZ = targetZ;
    slot.radius = radius;
    slot.style = forcedStyle ?? styles[Math.floor(Math.random() * styles.length)];
    slot.cHead.set(pal[0]);
    slot.cMid.set(pal[1]);
    slot.cTail.set(pal[2]);
    slot.playAudio = playAudio;
  };

  useFrame((_, delta) => {
    const dt = Math.min(delta, 0.05);

    // 1. 消费手动放烟花与双线结局大烟花请求（支持「暖金 3D 爱心烟花」与「五彩超级乱舞大烟花」！）
    if (fireworkQueue.length > 0) {
      const req = fireworkQueue.shift()!;
      const count = Math.max(1, Math.min(req.count, MAX_ROCKETS));

      if (req.shape === 'heart') {
        // 线 A 专属结局：主圣诞树与冰湖上空绽放巨型暖金色爱心大烟花 + 两侧金色礼花拱卫！
        spawnRocket(0, 2, -22, 0, 27, -24, 15.5, true, 0, 'heart', 0);
        spawnRocket(-14, 2, -26, -15, 25, -28, 12.0, true, 0.45, 'heart', 1);
        spawnRocket(14, 2, -26, 15, 25, -28, 12.0, true, 0.85, 'heart', 0);
        for (let i = 0; i < Math.min(4, count); i++) {
          const sx = (i - 1.5) * 14;
          spawnRocket(sx, 2, -32, sx, 30 + (i % 2) * 4, -34, 12.5, i < 2, 0.35 + i * 0.32, 'willow', i === 1 ? 1 : 0);
        }
      } else if (req.shape === 'rainbow-chaos') {
        // 线 B 专属结局：乌萨奇误触烟花箱 → 全天幕五颜六色超级乱舞大烟花连发！
        for (let i = 0; i < Math.min(9, Math.max(count, 8)); i++) {
          const sx = (i - 4) * 7.8 + (Math.random() - 0.5) * 3;
          const sz = -22 - (i % 3) * 10;
          const ty = 22 + (i % 4) * 4.5;
          spawnRocket(
            11.8,
            1.4,
            -27.6,
            sx,
            ty,
            sz,
            11.5 + (i % 3) * 2.2,
            i < 5,
            i * 0.19,
            i === 4 ? 'heart' : undefined,
            i % FIREWORK_PALETTES.length
          );
        }
      } else if (req.fromPlayerGround && playerLiveState.active) {
        const yaw = playerFacingLiveState.yaw;
        const fx = Math.sin(yaw);
        const fz = Math.cos(yaw);
        const boxX = playerLiveState.x + fx * 1.4;
        const boxZ = playerLiveState.z + fz * 1.4;
        launcherState.current = { active: true, x: boxX, z: boxZ, age: 0, duration: 3.4 };

        for (let i = 0; i < count; i++) {
          const side = (i - (count - 1) * 0.5) * 4.5 + (Math.random() - 0.5) * 2;
          const forwardDist = 11 + (i % 3) * 4.2;
          const tx = boxX + fx * forwardDist - fz * side;
          const tz = boxZ + fz * forwardDist + fx * side;
          const ty = 15 + (i % 3) * 3.4 + Math.random() * 2;
          spawnRocket(boxX, 0.55, boxZ, tx, ty, tz, 8.2 + Math.random() * 2.5, i < 4, i * 0.28);
        }
      } else {
        const baseX = req.originX ?? 0;
        const baseZ = req.originZ ?? -28;
        const baseY = req.highAltitude ? 34 : 24;
        for (let i = 0; i < count; i++) {
          const sx = baseX + (i - (count - 1) * 0.5) * 10 + (Math.random() - 0.5) * 4;
          const sz = baseZ - (i % 3) * 7 + (Math.random() - 0.5) * 6;
          const ty = baseY + (i % 3) * 4.2 + Math.random() * 3;
          spawnRocket(sx * 0.85, 1.5, sz + 3, sx, ty, sz, 11.5 + Math.random() * 3.5, i < 4, i * 0.25);
        }
      }
    }

    // 2. 天空高密度绘本节庆烟花（每 2.1~3.2 秒绽放大朵彩色烟花，把深靛蓝紫夜空点亮撑满！）
    autoTimerRef.current -= dt;
    if (autoTimerRef.current <= 0) {
      autoTimerRef.current = 2.1 + Math.random() * 1.1;
      const nearView = Math.random() > 0.35;
      const sx = nearView ? (Math.random() > 0.5 ? 1 : -1) * (10 + Math.random() * 18) : (Math.random() - 0.5) * 62;
      const sz = nearView ? -20 - Math.random() * 22 : -52 - Math.random() * 30;
      const ty = nearView ? 22 + Math.random() * 9 : 29 + Math.random() * 12;
      spawnRocket(sx, 2.0, sz, sx + (Math.random() - 0.5) * 4, ty, sz, nearView ? 11.2 : 14.5, false, 0);
    }

    // 3. 更新地面礼花箱细金丝喷泉
    const ls = launcherState.current;
    if (ls.active) {
      ls.age += dt;
      if (ls.age >= ls.duration) {
        ls.active = false;
        if (launcherBoxRef.current) launcherBoxRef.current.visible = false;
        if (fountainLightRef.current) fountainLightRef.current.intensity = 0;
        fCol.fill(0);
        fGeo.attributes.color.needsUpdate = true;
      } else {
        if (launcherBoxRef.current) {
          launcherBoxRef.current.visible = true;
          launcherBoxRef.current.position.set(ls.x, 0.12, ls.z);
        }
        const fadeOut = ls.age > ls.duration - 0.7 ? Math.max(0, (ls.duration - ls.age) / 0.7) : 1;
        if (fountainLightRef.current) {
          fountainLightRef.current.position.set(ls.x, 1.3, ls.z);
          fountainLightRef.current.intensity = (24 + Math.sin(ls.age * 38) * 7) * fadeOut;
        }
        for (let i = 0; i < FOUNTAIN_RAYS; i++) {
          const cyc = (ls.age * 1.55 + fVel[i * 4 + 3]) % 1.0;
          const prevCyc = Math.max(0, cyc - 0.11);
          const vx = fVel[i * 4];
          const vy = fVel[i * 4 + 1];
          const vz = fVel[i * 4 + 2];

          const vIdx = i * 6;
          // 头部
          fPos[vIdx] = ls.x + vx * cyc;
          fPos[vIdx + 1] = 0.55 + vy * cyc - 5.0 * cyc * cyc;
          fPos[vIdx + 2] = ls.z + vz * cyc;
          // 尾部
          fPos[vIdx + 3] = ls.x + vx * prevCyc;
          fPos[vIdx + 4] = 0.55 + vy * prevCyc - 5.0 * prevCyc * prevCyc;
          fPos[vIdx + 5] = ls.z + vz * prevCyc;

          const b = (1 - cyc) * fadeOut * 1.4;
          fCol[vIdx] = 1.0 * b;
          fCol[vIdx + 1] = 0.9 * b;
          fCol[vIdx + 2] = 0.45 * b;
          fCol[vIdx + 3] = 0.85 * b * 0.25;
          fCol[vIdx + 4] = 0.45 * b * 0.25;
          fCol[vIdx + 5] = 0.08 * b * 0.25;
        }
        fGeo.attributes.position.needsUpdate = true;
        fGeo.attributes.color.needsUpdate = true;
      }
    }

    // 4. 更新全部高空丝绸光轨烟花 + 锐利星钻闪点
    let maxFlash = 0;
    let fx = 0;
    let fy = 26;
    let fz = -24;
    let fColor: THREE.Color | null = null;

    for (let r = 0; r < MAX_ROCKETS; r++) {
      const rk = rockets[r];
      const lineBase = r * LINE_VERTS_PER_ROCKET;
      const sparkBase = r * RAYS_PER_ROCKET;

      if (!rk.active || rk.phase === 'delay') {
        if (rk.active && rk.phase === 'delay') {
          rk.delay -= dt;
          if (rk.delay <= 0) {
            rk.phase = 'rise';
            rk.age = 0;
          }
        }
        for (let v = 0; v < LINE_VERTS_PER_ROCKET * 3; v++) lineCol[lineBase * 3 + v] = 0;
        for (let i = 0; i < RAYS_PER_ROCKET; i++) sparkSz[sparkBase + i] = 0;
        continue;
      }

      rk.age += dt;

      if (rk.phase === 'rise') {
        const t = Math.min(1, rk.age / rk.riseDur);
        const e1 = 1 - (1 - t) * (1 - t);
        const tPrev = Math.max(0, t - 0.16);
        const e0 = 1 - (1 - tPrev) * (1 - tPrev);

        // 清空该发全部光丝，仅用第 0 根绘制锐利升空金光尾线 + 1 颗亮星头
        for (let v = 0; v < LINE_VERTS_PER_ROCKET * 3; v++) lineCol[lineBase * 3 + v] = 0;
        for (let i = 0; i < RAYS_PER_ROCKET; i++) sparkSz[sparkBase + i] = 0;

        const hx = THREE.MathUtils.lerp(rk.startX, rk.targetX, e1);
        const hy = THREE.MathUtils.lerp(rk.startY, rk.targetY, e1);
        const hz = THREE.MathUtils.lerp(rk.startZ, rk.targetZ, e1);
        const tx = THREE.MathUtils.lerp(rk.startX, rk.targetX, e0);
        const ty = THREE.MathUtils.lerp(rk.startY, rk.targetY, e0);
        const tz = THREE.MathUtils.lerp(rk.startZ, rk.targetZ, e0);

        const o = lineBase * 3;
        linePos[o] = hx;
        linePos[o + 1] = hy;
        linePos[o + 2] = hz;
        linePos[o + 3] = tx;
        linePos[o + 4] = ty;
        linePos[o + 5] = tz;
        lineCol[o] = 1.4;
        lineCol[o + 1] = 1.25;
        lineCol[o + 2] = 0.72;
        lineCol[o + 3] = 0.2;
        lineCol[o + 4] = 0.12;
        lineCol[o + 5] = 0.02;

        sparkPos[sparkBase * 3] = hx;
        sparkPos[sparkBase * 3 + 1] = hy;
        sparkPos[sparkBase * 3 + 2] = hz;
        sparkCol[sparkBase * 3] = 1.4;
        sparkCol[sparkBase * 3 + 1] = 1.3;
        sparkCol[sparkBase * 3 + 2] = 0.9;
        sparkSz[sparkBase] = 1.2;

        if (t >= 1) {
          rk.phase = 'burst';
          rk.age = 0;
          if (rk.playAudio) audioEngine.playFireworkBurst();
        }
      } else {
        const t = rk.age / rk.burstDur;
        if (t >= 1) {
          rk.active = false;
          for (let v = 0; v < LINE_VERTS_PER_ROCKET * 3; v++) lineCol[lineBase * 3 + v] = 0;
          for (let i = 0; i < RAYS_PER_ROCKET; i++) sparkSz[sparkBase + i] = 0;
          continue;
        }

        if (t < 0.18) {
          const fl = 1 - t / 0.18;
          if (fl > maxFlash) {
            maxFlash = fl;
            fx = rk.targetX;
            fy = rk.targetY;
            fz = rk.targetZ;
            fColor = rk.cMid;
          }
        }

        const isWillow = rk.style === 'willow';
        const isHeart = rk.style === 'heart';
        const gravScale = isHeart ? 2.6 : isWillow ? 10.5 : 6.4;
        const tailSpan = isHeart ? 0.14 : isWillow ? 0.24 : 0.16;
        const fade = t < 0.06 ? t / 0.06 : Math.max(0, 1 - (t - 0.06) / 0.94);
        const fadeSharp = fade * fade;

        // 对 104 根光丝逐根计算 3 段相连的平滑弯曲彗尾（支持 3D 参数化爱心烟花！）
        for (let i = 0; i < RAYS_PER_ROCKET; i++) {
          let dx = rk.dirs[i * 3];
          let dy = rk.style === 'ring' ? rk.dirs[i * 3 + 1] * 0.35 : rk.dirs[i * 3 + 1];
          let dz = rk.dirs[i * 3 + 2];
          let spd = rk.radius * rk.speeds[i];

          if (isHeart) {
            const ht = (i / RAYS_PER_ROCKET) * Math.PI * 2;
            const s = Math.sin(ht);
            const ringScale = i % 3 === 0 ? 0.68 : 1.0;
            dx = ((16 * s * s * s) / 16) * ringScale;
            dy = ((13 * Math.cos(ht) - 5 * Math.cos(2 * ht) - 2 * Math.cos(3 * ht) - Math.cos(4 * ht)) / 16) * ringScale;
            dz = Math.sin(ht * 3) * 0.08;
            spd = rk.radius * 0.92;
          }

          for (let s = 0; s < TRAIL_SEGS; s++) {
            const tA = Math.max(0, t - (s / TRAIL_SEGS) * tailSpan);
            const tB = Math.max(0, t - ((s + 1) / TRAIL_SEGS) * tailSpan);

            const spreadA = 1 - Math.pow(1 - tA, 3.1);
            const spreadB = 1 - Math.pow(1 - tB, 3.1);
            const dropA = tA * tA * gravScale;
            const dropB = tB * tB * gravScale;

            const vIdx = (lineBase + (i * TRAIL_SEGS + s) * 2) * 3;
            linePos[vIdx] = rk.targetX + dx * spd * spreadA;
            linePos[vIdx + 1] = rk.targetY + dy * spd * spreadA - dropA;
            linePos[vIdx + 2] = rk.targetZ + dz * spd * spreadA;

            linePos[vIdx + 3] = rk.targetX + dx * spd * spreadB;
            linePos[vIdx + 4] = rk.targetY + dy * spd * spreadB - dropB;
            linePos[vIdx + 5] = rk.targetZ + dz * spd * spreadB;

            // 越靠头部越亮白锐利，越靠尾端越鲜艳并柔和衰减（零灰糊！）
            const segBrightA = (1 - s / TRAIL_SEGS) * fade * 1.45;
            const segBrightB = Math.max(0, 1 - (s + 1) / TRAIL_SEGS) * fadeSharp * 1.15;
            const colA = s === 0 ? rk.cHead : rk.cMid;
            const colB = s >= TRAIL_SEGS - 1 ? rk.cTail : rk.cMid;

            lineCol[vIdx] = colA.r * segBrightA;
            lineCol[vIdx + 1] = colA.g * segBrightA;
            lineCol[vIdx + 2] = colA.b * segBrightA;
            lineCol[vIdx + 3] = colB.r * segBrightB;
            lineCol[vIdx + 4] = colB.g * segBrightB;
            lineCol[vIdx + 5] = colB.b * segBrightB;
          }

          // 每根光丝最前端的细锐星钻头（后半段带高频微闪模拟裂响金星！）
          const spreadHead = 1 - Math.pow(1 - t, 3.1);
          const dropHead = t * t * gravScale;
          const sIdx = sparkBase + i;
          sparkPos[sIdx * 3] = rk.targetX + dx * spd * spreadHead;
          sparkPos[sIdx * 3 + 1] = rk.targetY + dy * spd * spreadHead - dropHead;
          sparkPos[sIdx * 3 + 2] = rk.targetZ + dz * spd * spreadHead;

          const crackle = t > 0.38 ? (Math.sin(rk.age * 36 + i * 7.3) > 0.15 ? 1.0 : 0.18) : 1.0;
          const sb = fade * crackle * 1.35;
          const sc = i % 3 === 0 ? rk.cHead : rk.cMid;
          sparkCol[sIdx * 3] = sc.r * sb;
          sparkCol[sIdx * 3 + 1] = sc.g * sb;
          sparkCol[sIdx * 3 + 2] = sc.b * sb;
          sparkSz[sIdx] = (1.15 - t * 0.55) * crackle;
        }
      }
    }

    if (flashLightRef.current) {
      if (maxFlash > 0.02 && fColor) {
        flashLightRef.current.position.set(fx, fy, fz);
        flashLightRef.current.color.copy(fColor);
        flashLightRef.current.intensity = maxFlash * 145;
      } else {
        flashLightRef.current.intensity = 0;
      }
    }

    if (linesRef.current) {
      lineGeo.attributes.position.needsUpdate = true;
      lineGeo.attributes.color.needsUpdate = true;
    }
    if (sparksRef.current) {
      sparkGeo.attributes.position.needsUpdate = true;
      sparkGeo.attributes.aColor.needsUpdate = true;
      sparkGeo.attributes.aSize.needsUpdate = true;
    }
  });

  return (
    <group>
      {/* 1. 锐利丝绸光轨烟花彗尾群 */}
      <lineSegments ref={linesRef} geometry={lineGeo} material={lineMat} frustumCulled={false} />
      {/* 2. 极细十字星钻头与裂响闪星 */}
      <points ref={sparksRef} geometry={sparkGeo} material={sparkMat} frustumCulled={false} />
      <pointLight ref={flashLightRef} intensity={0} distance={95} decay={1.4} />

      {/* 3. 手动放烟花时脚前的红金礼花箱 + 细金光丝喷泉 */}
      <group ref={launcherBoxRef} visible={false}>
        <mesh position={[0, 0.24, 0]} castShadow>
          <boxGeometry args={[0.42, 0.48, 0.42]} />
          <meshStandardMaterial color="#c91c2b" roughness={0.48} />
        </mesh>
        <mesh position={[0, 0.24, 0]}>
          <boxGeometry args={[0.44, 0.14, 0.44]} />
          <meshStandardMaterial color="#f5c654" metalness={0.72} roughness={0.25} />
        </mesh>
        <mesh position={[0, 0.5, 0]}>
          <cylinderGeometry args={[0.14, 0.14, 0.08, 10]} />
          <meshStandardMaterial color="#fff0c0" emissive="#ff9624" emissiveIntensity={3.2} toneMapped={false} />
        </mesh>
      </group>
      <lineSegments ref={fountainLinesRef} geometry={fGeo} material={lineMat} frustumCulled={false} />
      <pointLight ref={fountainLightRef} color="#ffbc48" intensity={0} distance={14} decay={1.8} />
    </group>
  );
};
