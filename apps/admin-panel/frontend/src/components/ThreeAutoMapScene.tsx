'use client';

import React, { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';

export interface ThreeAutoMapSceneProps {
  /** Normalized scroll progress from 0 to 1 */
  progress: number;
  className?: string;
}

function clamp(v: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, v));
}

function smoothstep(edge0: number, edge1: number, x: number): number {
  const t = clamp((x - edge0) / (edge1 - edge0), 0, 1);
  return t * t * (3 - 2 * t);
}

function lerp(a: number, b: number, t: number): number {
  return a + (b - a) * t;
}

/** Maps overall scroll progress (0..1) to normalized position along the winding curve (0..1) */
function getRouteT(p: number): number {
  if (p <= 0.3) return 0;
  if (p <= 0.48) {
    // Drive from start (0) to Stop 1 (0.36)
    return lerp(0, 0.36, smoothstep(0.3, 0.48, p));
  }
  if (p <= 0.58) {
    // Short, snappy stop at Stop 1 for Student ID Card Scan (~2 scroll rolls)
    return 0.36;
  }
  if (p <= 0.8) {
    // Cruise along the winding city road past Stop 2
    return lerp(0.36, 0.82, smoothstep(0.58, 0.8, p));
  }
  // Arrive at School Campus Entrance Gate
  return lerp(0.82, 0.965, smoothstep(0.8, 0.96, p));
}

/** Creates a flat ribbon BufferGeometry along a CatmullRomCurve3 for the asphalt road */
function createRoadRibbonGeometry(
  curve: THREE.CatmullRomCurve3,
  segments: number,
  width: number,
  yOffset: number,
): THREE.BufferGeometry {
  const positions: number[] = [];
  const normals: number[] = [];
  const uvs: number[] = [];
  const indices: number[] = [];
  const up = new THREE.Vector3(0, 1, 0);
  const halfW = width / 2;

  for (let i = 0; i <= segments; i++) {
    const t = i / segments;
    const pt = curve.getPointAt(t);
    const tangent = curve.getTangentAt(t).normalize();
    const right = new THREE.Vector3().crossVectors(tangent, up).normalize();

    const leftPt = pt.clone().addScaledVector(right, -halfW);
    const rightPt = pt.clone().addScaledVector(right, halfW);

    positions.push(leftPt.x, yOffset, leftPt.z);
    positions.push(rightPt.x, yOffset, rightPt.z);

    normals.push(0, 1, 0, 0, 1, 0);
    uvs.push(0, t * 20, 1, t * 20);

    if (i < segments) {
      const a = i * 2;
      const b = i * 2 + 1;
      const c = (i + 1) * 2;
      const d = (i + 1) * 2 + 1;
      indices.push(a, c, b);
      indices.push(b, c, d);
    }
  }

  const geom = new THREE.BufferGeometry();
  geom.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geom.setAttribute('normal', new THREE.Float32BufferAttribute(normals, 3));
  geom.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geom.setIndex(indices);
  return geom;
}

/** Creates a smoothly beveled automotive box centered at the origin */
function createBeveledBox(
  w: number,
  h: number,
  d: number,
  radius = 0.05,
  bevel = 0.035,
): THREE.BufferGeometry {
  const hw = Math.max(0.01, w / 2 - bevel);
  const hh = Math.max(0.01, h / 2 - bevel);
  const r = Math.min(radius, hw * 0.85, hh * 0.85);

  const shape = new THREE.Shape();
  shape.moveTo(-hw + r, -hh);
  shape.lineTo(hw - r, -hh);
  shape.quadraticCurveTo(hw, -hh, hw, -hh + r);
  shape.lineTo(hw, hh - r);
  shape.quadraticCurveTo(hw, hh, hw - r, hh);
  shape.lineTo(-hw + r, hh);
  shape.quadraticCurveTo(-hw, hh, -hw, hh - r);
  shape.lineTo(-hw, -hh + r);
  shape.quadraticCurveTo(-hw, -hh, -hw + r, -hh);

  const geom = new THREE.ExtrudeGeometry(shape, {
    depth: Math.max(0.01, d - bevel * 2),
    bevelEnabled: true,
    bevelThickness: bevel,
    bevelSize: bevel,
    bevelSegments: 4,
    curveSegments: 8,
  });
  geom.center();
  return geom;
}

/** Generates crisp canvas textures for license plate, roof sign, and dashboard GPS screen */
function createCanvasTexture(
  width: number,
  height: number,
  draw: (ctx: CanvasRenderingContext2D, w: number, h: number) => void,
): THREE.CanvasTexture | null {
  if (typeof document === 'undefined') return null;
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;
  draw(ctx, width, height);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

/**
 * Builds a smooth parametric wrap-around U-shaped lofted shell (e.g. Bajaj RE front nose cowl or yellow beltline)
 * with continuous vertex normals so specular highlights roll seamlessly across the curved sheet metal.
 */
function createWrapUProfileShell(opts: {
  yBottom: number;
  yTop: number;
  halfWidthBottom: number;
  halfWidthTop: number;
  zBackBottom: number;
  zBackTop: number;
  zFrontBottom: number;
  zFrontTop: number;
  cornerRadiusBottom: number;
  cornerRadiusTop: number;
  bellyBulge?: number;
  noseBow?: number;
  uSegs?: number;
  vSegs?: number;
}): THREE.BufferGeometry {
  const {
    yBottom,
    yTop,
    halfWidthBottom,
    halfWidthTop,
    zBackBottom,
    zBackTop,
    zFrontBottom,
    zFrontTop,
    cornerRadiusBottom,
    cornerRadiusTop,
    bellyBulge = 0.03,
    noseBow = 0.06,
    uSegs = 48,
    vSegs = 16,
  } = opts;

  const positions: number[] = [];
  const uvs: number[] = [];
  const indices: number[] = [];

  const sampleUCurve = (
    u: number,
    hw: number,
    zBack: number,
    zFront: number,
    rCorner: number,
    bow: number,
  ): [number, number] => {
    const r = Math.min(rCorner, hw * 0.85, Math.max(0.05, (zFront - zBack) * 0.75));
    const straightSide = Math.max(0.02, zFront - zBack - r);
    const arcLen = (Math.PI / 2) * r;
    const straightFront = Math.max(0.02, (hw - r) * 2);
    const totalLen = straightSide * 2 + arcLen * 2 + straightFront;
    const s = u * totalLen;

    let x = 0;
    let z = 0;

    if (s <= straightSide) {
      const t = s / straightSide;
      x = -hw;
      z = lerp(zBack, zFront - r, t);
    } else if (s <= straightSide + arcLen) {
      const t = (s - straightSide) / arcLen;
      const a = Math.PI - t * (Math.PI / 2);
      x = -(hw - r) + Math.cos(a) * r;
      z = zFront - r + Math.sin(a) * r;
    } else if (s <= straightSide + arcLen + straightFront) {
      const t = (s - straightSide - arcLen) / straightFront;
      x = lerp(-(hw - r), hw - r, t);
      const centerFactor = Math.sin(t * Math.PI);
      z = zFront + centerFactor * bow;
    } else if (s <= straightSide + arcLen * 2 + straightFront) {
      const t = (s - straightSide - arcLen - straightFront) / arcLen;
      const a = Math.PI / 2 - t * (Math.PI / 2);
      x = hw - r + Math.cos(a) * r;
      z = zFront - r + Math.sin(a) * r;
    } else {
      const t = (s - straightSide - arcLen * 2 - straightFront) / straightSide;
      x = hw;
      z = lerp(zFront - r, zBack, t);
    }

    return [x, z];
  };

  for (let iv = 0; iv <= vSegs; iv++) {
    const v = iv / vSegs;
    const y = lerp(yBottom, yTop, v);
    const tuck = Math.pow(1 - v, 2.2) * 0.07;
    const bulge = Math.sin(v * Math.PI) * bellyBulge;
    const hw = lerp(halfWidthBottom, halfWidthTop, v) + bulge - tuck * 0.55;
    const zBack = lerp(zBackBottom, zBackTop, v);
    const zFront = lerp(zFrontBottom, zFrontTop, v) + bulge * 1.15 - tuck;
    const rCorner = lerp(cornerRadiusBottom, cornerRadiusTop, v);

    for (let iu = 0; iu <= uSegs; iu++) {
      const u = iu / uSegs;
      const [x, z] = sampleUCurve(u, hw, zBack, zFront, rCorner, noseBow);
      positions.push(x, y, z);
      uvs.push(u, v);
    }
  }

  const row = uSegs + 1;
  for (let iv = 0; iv < vSegs; iv++) {
    for (let iu = 0; iu < uSegs; iu++) {
      const a = iv * row + iu;
      const b = a + 1;
      const c = (iv + 1) * row + iu;
      const d = c + 1;
      indices.push(a, c, b);
      indices.push(b, c, d);
    }
  }

  const geom = new THREE.BufferGeometry();
  geom.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geom.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geom.setIndex(indices);
  geom.computeVertexNormals();
  return geom;
}

/**
 * Builds a realistic Bajaj RE Indian Auto-Rickshaw facing +Z with smooth lofted sheet-metal bodywork,
 * taut golden-yellow canopy, raked curved windshield with wiper, central black nose fairing,
 * flared front mudguard with integrated fluted round headlight, stamped ribbed side panels,
 * brown leatherette interior seats, and authentic stamped-steel dish wheels.
 */
function buildAutoRickshaw(envMap?: THREE.Texture) {
  const autoGroup = new THREE.Group();

  // Original Kid-T Color Palette with realistic automotive clearcoat & subtle local studio reflections
  const greenBodyMat = new THREE.MeshPhysicalMaterial({
    color: 0x059669,
    roughness: 0.22,
    metalness: 0.2,
    clearcoat: 0.92,
    clearcoatRoughness: 0.12,
    envMap,
    envMapIntensity: 0.55,
    side: THREE.DoubleSide,
  });
  const greenInteriorMat = new THREE.MeshStandardMaterial({
    color: 0x047857,
    roughness: 0.36,
    metalness: 0.16,
  });
  const yellowCanopyMat = new THREE.MeshPhysicalMaterial({
    color: 0xfacc15,
    roughness: 0.32,
    metalness: 0.06,
    clearcoat: 0.4,
    clearcoatRoughness: 0.28,
    envMap,
    envMapIntensity: 0.35,
    side: THREE.DoubleSide,
  });
  const yellowTrimMat = new THREE.MeshPhysicalMaterial({
    color: 0xfacc15,
    roughness: 0.24,
    metalness: 0.1,
    clearcoat: 0.72,
    clearcoatRoughness: 0.16,
    envMap,
    envMapIntensity: 0.45,
    side: THREE.DoubleSide,
  });
  const matteBlackMat = new THREE.MeshStandardMaterial({
    color: 0x1e092e,
    roughness: 0.48,
    metalness: 0.24,
  });
  const rubberGasketMat = new THREE.MeshStandardMaterial({
    color: 0x18181b,
    roughness: 0.85,
    metalness: 0.05,
  });
  const darkSteelMat = new THREE.MeshStandardMaterial({
    color: 0x1e092e,
    roughness: 0.38,
    metalness: 0.55,
    envMap,
    envMapIntensity: 0.45,
  });
  const chromeMat = new THREE.MeshPhysicalMaterial({
    color: 0xf8fafc,
    roughness: 0.12,
    metalness: 0.94,
    clearcoat: 0.6,
    envMap,
    envMapIntensity: 0.85,
  });
  const steelRimMat = new THREE.MeshPhysicalMaterial({
    color: 0xe2e8f0,
    roughness: 0.2,
    metalness: 0.85,
    clearcoat: 0.4,
    envMap,
    envMapIntensity: 0.75,
  });
  const glassMat = new THREE.MeshPhysicalMaterial({
    color: 0xcbeafe,
    roughness: 0.06,
    metalness: 0.12,
    transparent: true,
    opacity: 0.44,
    clearcoat: 1.0,
    clearcoatRoughness: 0.05,
    envMap,
    envMapIntensity: 0.85,
    side: THREE.DoubleSide,
  });
  const rearWindowMat = new THREE.MeshPhysicalMaterial({
    color: 0xcbeafe,
    roughness: 0.08,
    metalness: 0.12,
    transparent: true,
    opacity: 0.46,
    clearcoat: 0.85,
    envMap,
    envMapIntensity: 0.7,
    side: THREE.DoubleSide,
  });
  const brownSeatMat = new THREE.MeshPhysicalMaterial({
    color: 0x1d182b,
    roughness: 0.54,
    metalness: 0.05,
    clearcoat: 0.12,
  });
  const brownSeatDarkMat = new THREE.MeshStandardMaterial({
    color: 0x312847,
    roughness: 0.58,
    metalness: 0.05,
  });
  const amberIndicatorMat = new THREE.MeshStandardMaterial({
    color: 0xf59e0b,
    emissive: 0xf59e0b,
    emissiveIntensity: 0.6,
    roughness: 0.18,
  });
  const taillightMat = new THREE.MeshStandardMaterial({
    color: 0xef4444,
    emissive: 0xef4444,
    emissiveIntensity: 0.65,
    roughness: 0.18,
  });

  // Procedural fluted glass texture for the classic round Bajaj headlight lens
  const flutedLensTex = createCanvasTexture(128, 128, (ctx, w, h) => {
    const grad = ctx.createRadialGradient(w / 2, h / 2, 6, w / 2, h / 2, w / 2);
    grad.addColorStop(0, '#ffffff');
    grad.addColorStop(0.65, '#e8edf3');
    grad.addColorStop(1, '#bcc6d2');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, w, h);
    ctx.strokeStyle = 'rgba(70, 82, 96, 0.38)';
    ctx.lineWidth = 3;
    for (let x = 8; x < w; x += 10) {
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x, h);
      ctx.stroke();
    }
  });

  // Subtle tire tread texture
  const tireTreadTex = createCanvasTexture(128, 128, (ctx, w, h) => {
    ctx.fillStyle = '#24262b';
    ctx.fillRect(0, 0, w, h);
    ctx.strokeStyle = '#181a1e';
    ctx.lineWidth = 4;
    for (let y = 0; y < h; y += 16) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(w * 0.5, y + 6);
      ctx.lineTo(w, y);
      ctx.stroke();
    }
  });
  if (tireTreadTex) {
    tireTreadTex.wrapS = THREE.RepeatWrapping;
    tireTreadTex.wrapT = THREE.RepeatWrapping;
    tireTreadTex.repeat.set(3, 8);
  }
  const tireMat = new THREE.MeshStandardMaterial({
    color: 0x26292e,
    map: tireTreadTex ?? undefined,
    roughness: 0.82,
    metalness: 0.05,
    envMapIntensity: 0.35,
  });

  const headlightMat = new THREE.MeshStandardMaterial({
    color: 0xf8fafc,
    map: flutedLensTex ?? undefined,
    emissive: 0xfef3c7,
    emissiveIntensity: 0.2,
    roughness: 0.14,
    metalness: 0.08,
  });

  // Commercial License Plate texture (rear)
  const plateTex = createCanvasTexture(256, 72, (ctx, w, h) => {
    ctx.fillStyle = '#facc15';
    ctx.fillRect(0, 0, w, h);
    ctx.strokeStyle = '#111827';
    ctx.lineWidth = 5;
    ctx.strokeRect(4, 4, w - 8, h - 8);
    ctx.fillStyle = '#111827';
    ctx.font = 'bold 31px system-ui, -apple-system, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('KA 01 AB 4821', w / 2, h / 2 + 2);
  });
  const plateMat = new THREE.MeshStandardMaterial({
    map: plateTex ?? undefined,
    color: plateTex ? 0xffffff : 0xfacc15,
    roughness: 0.34,
  });

  // Chassis group (rocks subtly on idle vibration & banks smoothly in turns)
  const chassisGroup = new THREE.Group();
  autoGroup.add(chassisGroup);

  // 1. UNDERBODY CHASSIS, FLOOR PAN & LOWER SIDE STEP SILLS
  const underFrame = new THREE.Mesh(
    createBeveledBox(1.18, 0.09, 2.22, 0.06, 0.025),
    matteBlackMat,
  );
  underFrame.position.set(0, 0.25, -0.08);
  underFrame.castShadow = true;
  chassisGroup.add(underFrame);

  const floorDeck = new THREE.Mesh(
    createBeveledBox(1.24, 0.055, 2.18, 0.08, 0.02),
    greenInteriorMat,
  );
  floorDeck.position.set(0, 0.295, -0.06);
  floorDeck.receiveShadow = true;
  chassisGroup.add(floorDeck);

  [-1, 1].forEach((side) => {
    const stepLip = new THREE.Mesh(
      createBeveledBox(0.12, 0.042, 0.62, 0.015, 0.01),
      greenBodyMat,
    );
    stepLip.position.set(side * 0.62, 0.295, 0.16);
    stepLip.castShadow = true;
    chassisGroup.add(stepLip);

    const stepMat = new THREE.Mesh(
      new THREE.BoxGeometry(0.16, 0.012, 0.52),
      matteBlackMat,
    );
    stepMat.position.set(side * 0.52, 0.326, 0.16);
    chassisGroup.add(stepMat);
  });

  // 2. SMOOTH LOFTED GREEN FRONT COWL SHELL (Seamless Bajaj RE Curved Nose)
  const frontGreenShell = new THREE.Mesh(
    createWrapUProfileShell({
      yBottom: 0.28,
      yTop: 0.99,
      halfWidthBottom: 0.61,
      halfWidthTop: 0.66,
      zBackBottom: 0.42,
      zBackTop: 0.44,
      zFrontBottom: 1.09,
      zFrontTop: 1.18,
      cornerRadiusBottom: 0.26,
      cornerRadiusTop: 0.22,
      bellyBulge: 0.036,
      noseBow: 0.055,
      uSegs: 48,
      vSegs: 16,
    }),
    greenBodyMat,
  );
  frontGreenShell.castShadow = true;
  frontGreenShell.receiveShadow = true;
  chassisGroup.add(frontGreenShell);

  // Sculpted Central Matte-Black Horn / Steering-Column Nose Fairing (Signature Bajaj RE detail)
  const noseFairingShape = new THREE.Shape();
  noseFairingShape.moveTo(-0.075, -0.21);
  noseFairingShape.lineTo(0.075, -0.21);
  noseFairingShape.quadraticCurveTo(0.088, -0.18, 0.068, 0.18);
  noseFairingShape.quadraticCurveTo(0.055, 0.22, 0, 0.22);
  noseFairingShape.quadraticCurveTo(-0.055, 0.22, -0.068, 0.18);
  noseFairingShape.quadraticCurveTo(-0.088, -0.18, -0.075, -0.21);

  const noseFairingGeom = new THREE.ExtrudeGeometry(noseFairingShape, {
    depth: 0.055,
    bevelEnabled: true,
    bevelThickness: 0.018,
    bevelSize: 0.016,
    bevelSegments: 4,
    curveSegments: 10,
  });
  noseFairingGeom.center();
  const noseFairing = new THREE.Mesh(noseFairingGeom, matteBlackMat);
  noseFairing.position.set(0, 0.71, 1.23);
  noseFairing.rotation.x = -0.1;
  noseFairing.castShadow = true;
  chassisGroup.add(noseFairing);

  const noseRidge = new THREE.Mesh(
    createBeveledBox(0.055, 0.28, 0.024, 0.015, 0.006),
    darkSteelMat,
  );
  noseRidge.position.set(0, 0.72, 1.262);
  noseRidge.rotation.x = -0.1;
  chassisGroup.add(noseRidge);

  // Compact Amber Front Turn Indicators (Left & Right upper corners of green cowl)
  [-1, 1].forEach((side) => {
    const indBase = new THREE.Mesh(
      createBeveledBox(0.115, 0.055, 0.055, 0.012, 0.008),
      matteBlackMat,
    );
    indBase.position.set(side * 0.56, 0.9, 1.075);
    indBase.rotation.y = side * 0.36;
    chassisGroup.add(indBase);

    const indLens = new THREE.Mesh(
      createBeveledBox(0.102, 0.044, 0.042, 0.01, 0.006),
      amberIndicatorMat,
    );
    indLens.position.set(side * 0.565, 0.9, 1.09);
    indLens.rotation.y = side * 0.36;
    chassisGroup.add(indLens);
  });

  // 3. YELLOW BELTLINE COLLAR + RAKED CURVED WINDSHIELD & SINGLE WIPER
  const yellowBeltCollar = new THREE.Mesh(
    createWrapUProfileShell({
      yBottom: 0.99,
      yTop: 1.13,
      halfWidthBottom: 0.662,
      halfWidthTop: 0.652,
      zBackBottom: 0.44,
      zBackTop: 0.45,
      zFrontBottom: 1.182,
      zFrontTop: 1.155,
      cornerRadiusBottom: 0.22,
      cornerRadiusTop: 0.21,
      bellyBulge: 0.012,
      noseBow: 0.052,
      uSegs: 48,
      vSegs: 8,
    }),
    yellowTrimMat,
  );
  yellowBeltCollar.castShadow = true;
  chassisGroup.add(yellowBeltCollar);

  const wsBottomY = 1.13;
  const wsTopY = 1.88;
  const wsHeight = wsTopY - wsBottomY;
  const wsMidY = (wsBottomY + wsTopY) / 2;
  const wsBottomZ = 1.155;
  const wsTopZ = 0.89;
  const wsMidZ = (wsBottomZ + wsTopZ) / 2;
  const wsRake = Math.atan2(wsBottomZ - wsTopZ, wsHeight);
  const wsSlantLen = Math.hypot(wsHeight, wsBottomZ - wsTopZ);

  const buildCurvedWindshieldGeom = (
    wBottom: number,
    wTop: number,
    h: number,
    bow: number,
  ) => {
    const segX = 24;
    const segY = 8;
    const pos: number[] = [];
    const uvs: number[] = [];
    const idx: number[] = [];
    for (let iy = 0; iy <= segY; iy++) {
      const v = iy / segY;
      const y = (v - 0.5) * h;
      const w = lerp(wBottom, wTop, v);
      for (let ix = 0; ix <= segX; ix++) {
        const u = ix / segX;
        const x = (u - 0.5) * w;
        const z = Math.cos((u - 0.5) * Math.PI) * bow;
        pos.push(x, y, z);
        uvs.push(u, v);
      }
    }
    const stride = segX + 1;
    for (let iy = 0; iy < segY; iy++) {
      for (let ix = 0; ix < segX; ix++) {
        const a = iy * stride + ix;
        const b = a + 1;
        const c = (iy + 1) * stride + ix;
        const d = c + 1;
        idx.push(a, b, c, b, d, c);
      }
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
    g.setIndex(idx);
    g.computeVertexNormals();
    return g;
  };

  const wsGroup = new THREE.Group();
  wsGroup.position.set(0, wsMidY, wsMidZ);
  wsGroup.rotation.x = -wsRake;
  chassisGroup.add(wsGroup);

  const wsGlass = new THREE.Mesh(
    buildCurvedWindshieldGeom(1.06, 0.94, wsSlantLen - 0.08, 0.055),
    glassMat,
  );
  wsGroup.add(wsGlass);

  const gasketCurvePts = [
    new THREE.Vector3(-0.535, -wsSlantLen / 2 + 0.03, 0.005),
    new THREE.Vector3(0, -wsSlantLen / 2 + 0.03, 0.06),
    new THREE.Vector3(0.535, -wsSlantLen / 2 + 0.03, 0.005),
    new THREE.Vector3(0.475, wsSlantLen / 2 - 0.03, 0.005),
    new THREE.Vector3(0, wsSlantLen / 2 - 0.03, 0.055),
    new THREE.Vector3(-0.475, wsSlantLen / 2 - 0.03, 0.005),
  ];
  const gasketLoop = new THREE.CatmullRomCurve3(
    gasketCurvePts,
    true,
    'catmullrom',
    0.14,
  );
  const wsGasket = new THREE.Mesh(
    new THREE.TubeGeometry(gasketLoop, 64, 0.024, 10, true),
    rubberGasketMat,
  );
  wsGroup.add(wsGasket);

  const yellowSurroundPts = [
    new THREE.Vector3(-0.575, -wsSlantLen / 2 + 0.01, -0.015),
    new THREE.Vector3(0, -wsSlantLen / 2 + 0.01, 0.045),
    new THREE.Vector3(0.575, -wsSlantLen / 2 + 0.01, -0.015),
    new THREE.Vector3(0.515, wsSlantLen / 2 - 0.01, -0.015),
    new THREE.Vector3(0, wsSlantLen / 2 - 0.01, 0.042),
    new THREE.Vector3(-0.515, wsSlantLen / 2 - 0.01, -0.015),
  ];
  const yellowSurroundLoop = new THREE.CatmullRomCurve3(
    yellowSurroundPts,
    true,
    'catmullrom',
    0.16,
  );
  const wsYellowFrame = new THREE.Mesh(
    new THREE.TubeGeometry(yellowSurroundLoop, 64, 0.044, 12, true),
    yellowTrimMat,
  );
  wsYellowFrame.castShadow = true;
  wsGroup.add(wsYellowFrame);

  [-1, 1].forEach((side) => {
    const aPillarCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(side * 0.63, 1.1, 0.46),
      new THREE.Vector3(side * 0.62, 1.48, 0.46),
      new THREE.Vector3(side * 0.59, 1.88, 0.48),
      new THREE.Vector3(side * 0.51, 1.89, 0.87),
    ]);
    const aPillar = new THREE.Mesh(
      new THREE.TubeGeometry(aPillarCurve, 24, 0.036, 10, false),
      yellowTrimMat,
    );
    aPillar.castShadow = true;
    chassisGroup.add(aPillar);

    const sideGlass = new THREE.Mesh(
      new THREE.PlaneGeometry(0.46, 0.72),
      glassMat,
    );
    sideGlass.position.set(side * 0.58, 1.5, 0.72);
    sideGlass.rotation.y = side * (Math.PI / 2 - 0.22);
    chassisGroup.add(sideGlass);
  });

  // Authentic Single Diagonal Windshield Wiper Blade
  const wiperPivot = new THREE.Mesh(
    new THREE.CylinderGeometry(0.018, 0.022, 0.03, 12),
    matteBlackMat,
  );
  wiperPivot.rotation.x = Math.PI / 2;
  wiperPivot.position.set(0.02, -wsSlantLen / 2 + 0.04, 0.068);
  wsGroup.add(wiperPivot);

  const wiperArm = new THREE.Mesh(
    new THREE.BoxGeometry(0.018, 0.56, 0.014),
    matteBlackMat,
  );
  wiperArm.position.set(0.15, -0.04, 0.072);
  wiperArm.rotation.z = -0.44;
  wsGroup.add(wiperArm);

  // 4. TAUT GOLDEN-YELLOW SOFT-TOP CANOPY (Roof + Rear Quarters + Back Window)
  const roofCurveSegsX = 24;
  const roofCurveSegsZ = 20;
  const roofPos: number[] = [];
  const roofIdx: number[] = [];
  for (let iz = 0; iz <= roofCurveSegsZ; iz++) {
    const vz = iz / roofCurveSegsZ;
    const z = lerp(-1.24, 0.9, vz);
    const halfW = lerp(0.64, 0.58, smoothstep(0.65, 1.0, vz));
    const endDrop =
      smoothstep(0.88, 1.0, vz) * 0.05 + smoothstep(0.12, 0.0, vz) * 0.07;
    for (let ix = 0; ix <= roofCurveSegsX; ix++) {
      const ux = ix / roofCurveSegsX;
      const nx = (ux - 0.5) * 2;
      const x = nx * halfW;
      const edgeDrop = Math.pow(Math.abs(nx), 3.4) * 0.11;
      const crown = (1 - nx * nx) * 0.065;
      const y = 1.94 + crown - edgeDrop - endDrop;
      roofPos.push(x, y, z);
    }
  }
  const rStride = roofCurveSegsX + 1;
  for (let iz = 0; iz < roofCurveSegsZ; iz++) {
    for (let ix = 0; ix < roofCurveSegsX; ix++) {
      const a = iz * rStride + ix;
      const b = a + 1;
      const c = (iz + 1) * rStride + ix;
      const d = c + 1;
      roofIdx.push(a, c, b, b, c, d);
    }
  }
  const roofGeom = new THREE.BufferGeometry();
  roofGeom.setAttribute('position', new THREE.Float32BufferAttribute(roofPos, 3));
  roofGeom.setIndex(roofIdx);
  roofGeom.computeVertexNormals();
  const roofCanopy = new THREE.Mesh(roofGeom, yellowCanopyMat);
  roofCanopy.castShadow = true;
  roofCanopy.receiveShadow = true;
  chassisGroup.add(roofCanopy);

  const rearCanopyShell = new THREE.Mesh(
    createWrapUProfileShell({
      yBottom: 0.98,
      yTop: 1.88,
      halfWidthBottom: 0.655,
      halfWidthTop: 0.62,
      zBackBottom: 0.58,
      zBackTop: 0.54,
      zFrontBottom: 1.24,
      zFrontTop: 1.19,
      cornerRadiusBottom: 0.18,
      cornerRadiusTop: 0.22,
      bellyBulge: 0.016,
      noseBow: 0.02,
      uSegs: 36,
      vSegs: 12,
    }),
    yellowCanopyMat,
  );
  rearCanopyShell.rotation.y = Math.PI;
  rearCanopyShell.castShadow = true;
  rearCanopyShell.receiveShadow = true;
  chassisGroup.add(rearCanopyShell);

  const rearWinFrame = new THREE.Mesh(
    createBeveledBox(0.84, 0.44, 0.036, 0.05, 0.01),
    matteBlackMat,
  );
  rearWinFrame.position.set(0, 1.44, -1.235);
  chassisGroup.add(rearWinFrame);

  const rearWinGlass = new THREE.Mesh(
    createBeveledBox(0.76, 0.36, 0.042, 0.04, 0.008),
    rearWindowMat,
  );
  rearWinGlass.position.set(0, 1.44, -1.238);
  chassisGroup.add(rearWinGlass);

  [-1, 1].forEach((side) => {
    const centerPillar = new THREE.Mesh(
      new THREE.CylinderGeometry(0.017, 0.017, 1.56, 12),
      darkSteelMat,
    );
    centerPillar.position.set(side * 0.615, 1.12, -0.1);
    centerPillar.castShadow = true;
    chassisGroup.add(centerPillar);

    const topValence = new THREE.Mesh(
      createBeveledBox(0.055, 0.08, 1.06, 0.02, 0.012),
      yellowCanopyMat,
    );
    topValence.position.set(side * 0.61, 1.85, -0.05);
    chassisGroup.add(topValence);
  });

  // 5. STAMPED GREEN REAR BODY PANELS, 3 HORIZONTAL RIBS & FLARED WHEEL ARCHES
  const rearLowerShell = new THREE.Mesh(
    createWrapUProfileShell({
      yBottom: 0.3,
      yTop: 0.99,
      halfWidthBottom: 0.65,
      halfWidthTop: 0.66,
      zBackBottom: 0.56,
      zBackTop: 0.58,
      zFrontBottom: 1.24,
      zFrontTop: 1.25,
      cornerRadiusBottom: 0.16,
      cornerRadiusTop: 0.18,
      bellyBulge: 0.014,
      noseBow: 0.02,
      uSegs: 36,
      vSegs: 12,
    }),
    greenBodyMat,
  );
  rearLowerShell.rotation.y = Math.PI;
  rearLowerShell.castShadow = true;
  rearLowerShell.receiveShadow = true;
  chassisGroup.add(rearLowerShell);

  [-1, 1].forEach((side) => {
    [0.72, 0.81, 0.9].forEach((ry) => {
      const rib = new THREE.Mesh(
        createBeveledBox(0.028, 0.022, 0.64, 0.008, 0.005),
        greenBodyMat,
      );
      rib.position.set(side * 0.662, ry, -0.89);
      chassisGroup.add(rib);
    });

    const archGeom = new THREE.TorusGeometry(0.35, 0.068, 12, 24, Math.PI);
    const arch = new THREE.Mesh(archGeom, greenBodyMat);
    arch.rotation.y = Math.PI / 2;
    arch.position.set(side * 0.64, 0.3, -0.82);
    arch.castShadow = true;
    chassisGroup.add(arch);

    const wellLiner = new THREE.Mesh(
      new THREE.CylinderGeometry(0.32, 0.32, 0.16, 18, 1, false, 0, Math.PI),
      matteBlackMat,
    );
    wellLiner.rotation.z = Math.PI / 2;
    wellLiner.rotation.x = Math.PI / 2;
    wellLiner.position.set(side * 0.56, 0.3, -0.82);
    chassisGroup.add(wellLiner);
  });

  [-0.46, 0.46].forEach((tx) => {
    const tailBezel = new THREE.Mesh(
      createBeveledBox(0.15, 0.08, 0.045, 0.014, 0.008),
      matteBlackMat,
    );
    tailBezel.position.set(tx, 0.52, -1.255);
    chassisGroup.add(tailBezel);

    const tailRed = new THREE.Mesh(
      createBeveledBox(0.085, 0.06, 0.048, 0.01, 0.005),
      taillightMat,
    );
    tailRed.position.set(tx - (tx > 0 ? 0.02 : -0.02), 0.52, -1.262);
    chassisGroup.add(tailRed);

    const tailAmber = new THREE.Mesh(
      createBeveledBox(0.045, 0.06, 0.048, 0.01, 0.005),
      amberIndicatorMat,
    );
    tailAmber.position.set(tx + (tx > 0 ? 0.045 : -0.045), 0.52, -1.262);
    chassisGroup.add(tailAmber);
  });

  const rearPlate = new THREE.Mesh(
    createBeveledBox(0.42, 0.125, 0.025, 0.012, 0.005),
    plateMat,
  );
  rearPlate.position.set(0, 0.49, -1.265);
  chassisGroup.add(rearPlate);

  const rearBumper = new THREE.Mesh(
    createBeveledBox(1.16, 0.058, 0.08, 0.02, 0.012),
    darkSteelMat,
  );
  rearBumper.position.set(0, 0.3, -1.28);
  chassisGroup.add(rearBumper);

  // 6. INTERIOR: GREEN DRIVER SEAT PEDESTAL, WARM BROWN LEATHERETTE SEATS & CONTROLS
  const seatPedestal = new THREE.Mesh(
    createBeveledBox(1.16, 0.34, 0.44, 0.03, 0.014),
    greenBodyMat,
  );
  seatPedestal.position.set(0, 0.48, 0.06);
  seatPedestal.castShadow = true;
  seatPedestal.receiveShadow = true;
  chassisGroup.add(seatPedestal);

  const dividerWall = new THREE.Mesh(
    createBeveledBox(1.14, 0.24, 0.06, 0.02, 0.01),
    greenInteriorMat,
  );
  dividerWall.position.set(0, 0.74, -0.11);
  chassisGroup.add(dividerWall);

  const driverSeatCushion = new THREE.Mesh(
    createBeveledBox(0.56, 0.11, 0.44, 0.045, 0.024),
    brownSeatMat,
  );
  driverSeatCushion.position.set(0, 0.69, 0.1);
  driverSeatCushion.castShadow = true;
  chassisGroup.add(driverSeatCushion);

  const driverBackrest = new THREE.Mesh(
    createBeveledBox(0.52, 0.34, 0.11, 0.05, 0.024),
    brownSeatMat,
  );
  driverBackrest.position.set(0, 1.06, -0.1);
  driverBackrest.rotation.x = -0.1;
  driverBackrest.castShadow = true;
  chassisGroup.add(driverBackrest);

  [-0.14, 0.14].forEach((bx) => {
    const tube = new THREE.Mesh(
      new THREE.CylinderGeometry(0.015, 0.015, 0.36, 10),
      darkSteelMat,
    );
    tube.position.set(bx, 0.86, -0.12);
    chassisGroup.add(tube);
  });

  const grabRail = new THREE.Mesh(
    new THREE.CylinderGeometry(0.014, 0.014, 1.18, 10),
    darkSteelMat,
  );
  grabRail.rotation.z = Math.PI / 2;
  grabRail.position.set(0, 0.92, -0.14);
  chassisGroup.add(grabRail);

  const rearSeatBase = new THREE.Mesh(
    createBeveledBox(1.18, 0.3, 0.48, 0.03, 0.015),
    greenInteriorMat,
  );
  rearSeatBase.position.set(0, 0.46, -0.88);
  chassisGroup.add(rearSeatBase);

  const rearSeatCushion = new THREE.Mesh(
    createBeveledBox(1.16, 0.13, 0.5, 0.05, 0.028),
    brownSeatMat,
  );
  rearSeatCushion.position.set(0, 0.67, -0.84);
  rearSeatCushion.castShadow = true;
  chassisGroup.add(rearSeatCushion);

  const rearSeatBack = new THREE.Mesh(
    createBeveledBox(1.14, 0.44, 0.12, 0.05, 0.026),
    brownSeatDarkMat,
  );
  rearSeatBack.position.set(0, 0.96, -1.11);
  rearSeatBack.rotation.x = -0.14;
  chassisGroup.add(rearSeatBack);

  const dashPod = new THREE.Mesh(
    createBeveledBox(0.92, 0.16, 0.24, 0.04, 0.018),
    matteBlackMat,
  );
  dashPod.position.set(0, 0.96, 0.86);
  chassisGroup.add(dashPod);

  const steerColumn = new THREE.Mesh(
    new THREE.CylinderGeometry(0.026, 0.032, 0.56, 12),
    darkSteelMat,
  );
  steerColumn.position.set(0, 0.72, 0.74);
  steerColumn.rotation.x = 0.22;
  chassisGroup.add(steerColumn);

  const handleBar = new THREE.Mesh(
    new THREE.CylinderGeometry(0.016, 0.016, 0.58, 12),
    chromeMat,
  );
  handleBar.rotation.z = Math.PI / 2;
  handleBar.position.set(0, 0.98, 0.68);
  chassisGroup.add(handleBar);

  [-0.25, 0.25].forEach((gx) => {
    const grip = new THREE.Mesh(
      new THREE.CylinderGeometry(0.024, 0.024, 0.12, 12),
      matteBlackMat,
    );
    grip.rotation.z = Math.PI / 2;
    grip.position.set(gx, 0.98, 0.68);
    chassisGroup.add(grip);
  });

  // 7. REALISTIC BAJAJ STAMPED-STEEL WHEELS + FRONT MUDGUARD & INTEGRATED HEADLIGHT
  const tireProfile: THREE.Vector2[] = [
    new THREE.Vector2(0.148, -0.072),
    new THREE.Vector2(0.195, -0.088),
    new THREE.Vector2(0.255, -0.092),
    new THREE.Vector2(0.292, -0.072),
    new THREE.Vector2(0.304, -0.042),
    new THREE.Vector2(0.308, 0.0),
    new THREE.Vector2(0.304, 0.042),
    new THREE.Vector2(0.292, 0.072),
    new THREE.Vector2(0.255, 0.092),
    new THREE.Vector2(0.195, 0.088),
    new THREE.Vector2(0.148, 0.072),
  ];
  const tireLatheGeom = new THREE.LatheGeometry(tireProfile, 32);
  tireLatheGeom.rotateZ(Math.PI / 2);

  const rimDishProfile: THREE.Vector2[] = [
    new THREE.Vector2(0.0, 0.044),
    new THREE.Vector2(0.048, 0.044),
    new THREE.Vector2(0.056, 0.024),
    new THREE.Vector2(0.115, 0.024),
    new THREE.Vector2(0.132, 0.052),
    new THREE.Vector2(0.152, 0.062),
    new THREE.Vector2(0.152, -0.062),
    new THREE.Vector2(0.132, -0.052),
    new THREE.Vector2(0.115, -0.024),
    new THREE.Vector2(0.056, -0.024),
    new THREE.Vector2(0.048, -0.044),
    new THREE.Vector2(0.0, -0.044),
  ];
  const rimDishGeom = new THREE.LatheGeometry(rimDishProfile, 28);
  rimDishGeom.rotateZ(Math.PI / 2);

  const wheels: THREE.Group[] = [];
  const createBajajWheel = (x: number, y: number, z: number, steerable = false) => {
    const steerPivot = new THREE.Group();
    steerPivot.position.set(x, y, z);

    const spinGroup = new THREE.Group();
    steerPivot.add(spinGroup);

    const tire = new THREE.Mesh(tireLatheGeom, tireMat);
    tire.castShadow = true;
    tire.receiveShadow = true;
    spinGroup.add(tire);

    const rim = new THREE.Mesh(rimDishGeom, steelRimMat);
    rim.castShadow = true;
    spinGroup.add(rim);

    [-1, 1].forEach((face) => {
      for (let i = 0; i < 4; i++) {
        const angle = (i * Math.PI) / 2 + Math.PI / 4;
        const lug = new THREE.Mesh(
          new THREE.CylinderGeometry(0.011, 0.011, 0.016, 8),
          chromeMat,
        );
        lug.rotation.z = Math.PI / 2;
        lug.position.set(
          face * 0.032,
          Math.sin(angle) * 0.082,
          Math.cos(angle) * 0.082,
        );
        spinGroup.add(lug);
      }
    });

    autoGroup.add(steerPivot);
    wheels.push(spinGroup);
    return steerable ? steerPivot : null;
  };

  const frontSteerPivot = createBajajWheel(0, 0.305, 1.06, true)!;
  createBajajWheel(-0.62, 0.305, -0.82);
  createBajajWheel(0.62, 0.305, -0.82);

  // Flared Green Dome Front Mudguard + Integrated Round Fluted Headlight
  const mudguardGroup = new THREE.Group();
  frontSteerPivot.add(mudguardGroup);

  const fenderShell = new THREE.Mesh(
    new THREE.SphereGeometry(0.365, 28, 18, 0, Math.PI * 2, 0, Math.PI * 0.44),
    greenBodyMat,
  );
  fenderShell.scale.set(0.66, 0.88, 1.06);
  fenderShell.position.set(0, 0.045, 0.02);
  fenderShell.castShadow = true;
  fenderShell.receiveShadow = true;
  mudguardGroup.add(fenderShell);

  const fenderLip = new THREE.Mesh(
    new THREE.TorusGeometry(0.34, 0.022, 10, 24, Math.PI * 0.85),
    greenBodyMat,
  );
  fenderLip.rotation.y = Math.PI / 2;
  fenderLip.rotation.z = 0.24;
  fenderLip.scale.set(1.06, 0.78, 0.72);
  fenderLip.position.set(0, 0.05, 0.02);
  mudguardGroup.add(fenderLip);

  const hlPod = new THREE.Mesh(
    new THREE.SphereGeometry(0.118, 22, 16),
    greenBodyMat,
  );
  hlPod.scale.set(0.98, 0.92, 1.38);
  hlPod.position.set(0, 0.355, 0.145);
  hlPod.castShadow = true;
  mudguardGroup.add(hlPod);

  const hlChromeBezel = new THREE.Mesh(
    new THREE.TorusGeometry(0.106, 0.015, 14, 28),
    chromeMat,
  );
  hlChromeBezel.position.set(0, 0.355, 0.285);
  mudguardGroup.add(hlChromeBezel);

  const hlLens = new THREE.Mesh(
    new THREE.SphereGeometry(0.102, 24, 16, 0, Math.PI * 2, 0, Math.PI * 0.42),
    headlightMat,
  );
  hlLens.rotation.x = Math.PI / 2;
  hlLens.position.set(0, 0.355, 0.268);
  mudguardGroup.add(hlLens);

  // Volumetric warm headlight beam cones
  const lightConeMat = new THREE.MeshBasicMaterial({
    color: 0xfef3c7,
    transparent: true,
    opacity: 0.0,
    side: THREE.DoubleSide,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
  });
  const lightCone = new THREE.Mesh(
    new THREE.ConeGeometry(0.82, 3.0, 26, 1, true),
    lightConeMat,
  );
  lightCone.rotation.x = -Math.PI / 2;
  lightCone.position.set(0, 0.24, 1.82);
  mudguardGroup.add(lightCone);

  const innerConeMat = new THREE.MeshBasicMaterial({
    color: 0xffffff,
    transparent: true,
    opacity: 0.0,
    side: THREE.DoubleSide,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
  });
  const innerCone = new THREE.Mesh(
    new THREE.ConeGeometry(0.42, 2.2, 20, 1, true),
    innerConeMat,
  );
  innerCone.rotation.x = -Math.PI / 2;
  innerCone.position.set(0, 0.26, 1.44);
  mudguardGroup.add(innerCone);

  // Pulsing Mint-Green Live-Track Ring underneath the moving auto
  const liveTrackBaseMat = new THREE.MeshBasicMaterial({
    color: 0x00c853,
    transparent: true,
    opacity: 0.0,
    side: THREE.DoubleSide,
    depthWrite: false,
  });
  const liveTrackBaseRing = new THREE.Mesh(
    new THREE.RingGeometry(1.18, 1.38, 44),
    liveTrackBaseMat,
  );
  liveTrackBaseRing.rotation.x = -Math.PI / 2;
  liveTrackBaseRing.position.set(0, 0.06, 0.02);
  autoGroup.add(liveTrackBaseRing);

  const liveTrackPulseMat = new THREE.MeshBasicMaterial({
    color: 0x00c853,
    transparent: true,
    opacity: 0.0,
    side: THREE.DoubleSide,
    depthWrite: false,
  });
  const liveTrackPulseRing = new THREE.Mesh(
    new THREE.RingGeometry(1.26, 1.46, 44),
    liveTrackPulseMat,
  );
  liveTrackPulseRing.rotation.x = -Math.PI / 2;
  liveTrackPulseRing.position.set(0, 0.065, 0.02);
  autoGroup.add(liveTrackPulseRing);

  return {
    autoGroup,
    chassisGroup,
    wheels,
    frontSteerPivot,
    headlightMat,
    lightConeMat,
    innerConeMat,
    liveTrackBaseMat,
    liveTrackPulseMat,
    liveTrackPulseRing,
  };
}

/**
 * Builds a realistic 3D Indian Auto-Rickshaw Driver matching the reference sheet:
 * full matching khaki short-sleeve uniform (collared shirt + straight-leg trousers),
 * iconic folded white cotton towel draped over the left shoulder, brown leather belt & buckle,
 * brown leather strappy sandals (chappals), neat side-parted dark hair, classic mustache & warm smile.
 */
function buildAutoDriver() {
  const driverGroup = new THREE.Group();

  const skinMat = new THREE.MeshStandardMaterial({
    color: 0xd89674,
    roughness: 0.52,
    metalness: 0.02,
  });
  const lipMat = new THREE.MeshStandardMaterial({
    color: 0xa65c4e,
    roughness: 0.44,
  });
  const hairMat = new THREE.MeshStandardMaterial({
    color: 0x26282c,
    roughness: 0.68,
    metalness: 0.06,
  });
  const mustacheMat = new THREE.MeshStandardMaterial({
    color: 0x1d1f23,
    roughness: 0.72,
  });
  const khakiShirtMat = new THREE.MeshStandardMaterial({
    color: 0xc2a26c,
    roughness: 0.74,
    metalness: 0.02,
  });
  const khakiTrimMat = new THREE.MeshStandardMaterial({
    color: 0xb18f58,
    roughness: 0.78,
  });
  const khakiPantsMat = new THREE.MeshStandardMaterial({
    color: 0xc6a56e,
    roughness: 0.76,
    metalness: 0.02,
  });
  const towelMat = new THREE.MeshStandardMaterial({
    color: 0xf6f7f9,
    roughness: 0.86,
    metalness: 0.0,
  });
  const beltLeatherMat = new THREE.MeshStandardMaterial({
    color: 0x5c3b28,
    roughness: 0.56,
    metalness: 0.06,
  });
  const buckleMat = new THREE.MeshStandardMaterial({
    color: 0x9097a2,
    roughness: 0.26,
    metalness: 0.84,
  });
  const sandalLeatherMat = new THREE.MeshStandardMaterial({
    color: 0x6d432e,
    roughness: 0.58,
    metalness: 0.04,
  });
  const sandalSoleMat = new THREE.MeshStandardMaterial({
    color: 0x4a2c1e,
    roughness: 0.72,
  });
  const buttonMat = new THREE.MeshStandardMaterial({
    color: 0x7c623a,
    roughness: 0.4,
  });
  const eyeWhiteMat = new THREE.MeshBasicMaterial({ color: 0xffffff });
  const irisMat = new THREE.MeshBasicMaterial({ color: 0x2b1d16 });
  const pupilMat = new THREE.MeshBasicMaterial({ color: 0x0b0c10 });

  const bodyPivot = new THREE.Group();
  bodyPivot.position.y = 0.64;
  driverGroup.add(bodyPivot);

  // 1. Contoured Anatomical Torso (LatheGeometry with natural chest, subtle belly & waist)
  const torsoProfile: THREE.Vector2[] = [
    new THREE.Vector2(0.0, 0.03),
    new THREE.Vector2(0.168, 0.04),
    new THREE.Vector2(0.184, 0.12),
    new THREE.Vector2(0.194, 0.23),
    new THREE.Vector2(0.204, 0.36),
    new THREE.Vector2(0.198, 0.46),
    new THREE.Vector2(0.145, 0.515),
    new THREE.Vector2(0.078, 0.535),
    new THREE.Vector2(0.0, 0.535),
  ];
  const torsoGeom = new THREE.LatheGeometry(torsoProfile, 26);
  const torso = new THREE.Mesh(torsoGeom, khakiShirtMat);
  torso.scale.set(1.08, 1.0, 0.74);
  torso.castShadow = true;
  torso.receiveShadow = true;
  bodyPivot.add(torso);

  // Broad natural shoulder yoke bridge
  const shoulderBridge = new THREE.Mesh(
    new THREE.CapsuleGeometry(0.072, 0.34, 10, 18),
    khakiShirtMat,
  );
  shoulderBridge.rotation.z = Math.PI / 2;
  shoulderBridge.scale.set(1.0, 1.0, 1.15);
  shoulderBridge.position.set(0, 0.465, -0.005);
  shoulderBridge.castShadow = true;
  bodyPivot.add(shoulderBridge);

  // Center Button Placket + Shirt Buttons
  const placket = new THREE.Mesh(
    new THREE.BoxGeometry(0.03, 0.4, 0.016),
    khakiTrimMat,
  );
  placket.position.set(0, 0.295, 0.146);
  bodyPivot.add(placket);

  [0.16, 0.25, 0.34, 0.43].forEach((by) => {
    const btn = new THREE.Mesh(
      new THREE.CylinderGeometry(0.007, 0.007, 0.01, 10),
      buttonMat,
    );
    btn.rotation.x = Math.PI / 2;
    btn.position.set(0, by, 0.154);
    bodyPivot.add(btn);
  });

  // Flapped Chest Pocket on driver's right chest (viewer's left in Front view)
  const pocket = new THREE.Mesh(
    createBeveledBox(0.095, 0.098, 0.018, 0.012, 0.004),
    khakiTrimMat,
  );
  pocket.position.set(-0.098, 0.34, 0.144);
  pocket.rotation.y = -0.14;
  bodyPivot.add(pocket);

  const pocketFlap = new THREE.Mesh(
    createBeveledBox(0.098, 0.032, 0.022, 0.008, 0.004),
    khakiShirtMat,
  );
  pocketFlap.position.set(-0.098, 0.382, 0.147);
  pocketFlap.rotation.y = -0.14;
  bodyPivot.add(pocketFlap);

  // Iconic Folded White Cotton Shoulder Towel (draped over driver's left shoulder, matching reference!)
  const towelCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0.115, 0.31, -0.125),
    new THREE.Vector3(0.118, 0.455, -0.105),
    new THREE.Vector3(0.112, 0.532, -0.02),
    new THREE.Vector3(0.106, 0.505, 0.095),
    new THREE.Vector3(0.104, 0.39, 0.156),
    new THREE.Vector3(0.102, 0.25, 0.162),
  ]);
  const towelSegs = 28;
  const towelPts = towelCurve.getPoints(towelSegs);
  const towelHalfW = 0.044;
  const towelThick = 0.022;
  const towelPos: number[] = [];
  const towelIdx: number[] = [];
  const ringProfile: Array<[number, number]> = [
    [-towelHalfW, -towelThick / 2],
    [towelHalfW, -towelThick / 2],
    [towelHalfW, towelThick / 2],
    [-towelHalfW, towelThick / 2],
  ];
  const worldRight = new THREE.Vector3(1, 0, 0);
  for (let i = 0; i <= towelSegs; i++) {
    const pt = towelPts[i];
    const tan = towelCurve.getTangent(i / towelSegs).normalize();
    const normal = new THREE.Vector3().crossVectors(worldRight, tan).normalize();
    // Slight width taper at the hanging ends for soft folded cloth look
    const endRound = i === 0 || i === towelSegs ? 0.85 : 1.0;
    for (let k = 0; k < 4; k++) {
      const [rx, rn] = ringProfile[k];
      const p = pt
        .clone()
        .addScaledVector(worldRight, rx * endRound)
        .addScaledVector(normal, rn);
      towelPos.push(p.x, p.y, p.z);
    }
  }
  for (let i = 0; i < towelSegs; i++) {
    const base = i * 4;
    const next = (i + 1) * 4;
    for (let k = 0; k < 4; k++) {
      const k2 = (k + 1) % 4;
      towelIdx.push(base + k, next + k, base + k2);
      towelIdx.push(base + k2, next + k, next + k2);
    }
  }
  // Cap front & back ends of towel
  towelIdx.push(0, 1, 2, 0, 2, 3);
  const last = towelSegs * 4;
  towelIdx.push(last, last + 2, last + 1, last, last + 3, last + 2);
  const towelGeom = new THREE.BufferGeometry();
  towelGeom.setAttribute('position', new THREE.Float32BufferAttribute(towelPos, 3));
  towelGeom.setIndex(towelIdx);
  towelGeom.computeVertexNormals();
  const shoulderTowel = new THREE.Mesh(towelGeom, towelMat);
  shoulderTowel.castShadow = true;
  shoulderTowel.receiveShadow = true;
  bodyPivot.add(shoulderTowel);

  // Spread Khaki Shirt Collar
  [-1, 1].forEach((side) => {
    const collarFlap = new THREE.Mesh(
      createBeveledBox(0.095, 0.055, 0.072, 0.01, 0.006),
      khakiTrimMat,
    );
    collarFlap.position.set(side * 0.068, 0.525, 0.074);
    collarFlap.rotation.set(0.18, side * -0.22, side * 0.28);
    bodyPivot.add(collarFlap);
  });

  const collarBack = new THREE.Mesh(
    new THREE.CylinderGeometry(0.082, 0.088, 0.052, 18, 1, true, Math.PI * 0.6, Math.PI * 0.8),
    khakiTrimMat,
  );
  collarBack.position.set(0, 0.535, -0.005);
  bodyPivot.add(collarBack);

  // Pelvis / Hips Block (matching khaki trousers) + Brown Leather Belt & Metallic Buckle
  const pelvis = new THREE.Mesh(
    new THREE.CylinderGeometry(0.175, 0.168, 0.14, 24),
    khakiPantsMat,
  );
  pelvis.scale.set(1.08, 1.0, 0.74);
  pelvis.position.set(0, 0.015, 0);
  pelvis.castShadow = true;
  bodyPivot.add(pelvis);

  const belt = new THREE.Mesh(
    new THREE.CylinderGeometry(0.184, 0.184, 0.044, 26),
    beltLeatherMat,
  );
  belt.scale.set(1.08, 1.0, 0.75);
  belt.position.set(0, 0.078, 0);
  bodyPivot.add(belt);

  const buckle = new THREE.Mesh(
    createBeveledBox(0.062, 0.048, 0.02, 0.006, 0.003),
    buckleMat,
  );
  buckle.position.set(0, 0.078, 0.142);
  bodyPivot.add(buckle);

  // Smooth Neck
  const neck = new THREE.Mesh(
    new THREE.CylinderGeometry(0.056, 0.068, 0.11, 18),
    skinMat,
  );
  neck.position.set(0, 0.565, 0.004);
  bodyPivot.add(neck);

  // 2. Sculpted Head, Classic Side-Part Hair, Friendly Mustache & Cheerful Smile
  const headGroup = new THREE.Group();
  headGroup.position.set(0, 0.725, 0.008);
  bodyPivot.add(headGroup);

  const cranium = new THREE.Mesh(new THREE.SphereGeometry(0.148, 28, 22), skinMat);
  cranium.scale.set(0.92, 1.06, 0.96);
  cranium.castShadow = true;
  headGroup.add(cranium);

  // Subtle sculpted jaw / chin for mature realistic proportions
  const jaw = new THREE.Mesh(new THREE.SphereGeometry(0.112, 20, 16), skinMat);
  jaw.scale.set(0.96, 0.85, 0.92);
  jaw.position.set(0, -0.056, 0.022);
  headGroup.add(jaw);

  // Sculpted Ears
  [-0.136, 0.136].forEach((ex) => {
    const ear = new THREE.Mesh(new THREE.SphereGeometry(0.028, 12, 10), skinMat);
    ear.scale.set(0.6, 1.2, 0.85);
    ear.position.set(ex, -0.006, -0.008);
    headGroup.add(ear);
  });

  // Neat Combed Dark Hair (matching Front, Side, Back & Top views on the reference sheet)
  const hairGroup = new THREE.Group();
  headGroup.add(hairGroup);

  const hairCap = new THREE.Mesh(
    new THREE.SphereGeometry(0.15, 26, 20, 0, Math.PI * 2, 0, Math.PI * 0.58),
    hairMat,
  );
  hairCap.scale.set(0.94, 0.98, 0.98);
  hairCap.position.set(0, 0.028, -0.012);
  hairCap.rotation.x = -0.22;
  hairCap.castShadow = true;
  hairGroup.add(hairCap);

  // Back-of-head tapered hairline cap
  const hairBack = new THREE.Mesh(
    new THREE.SphereGeometry(0.146, 22, 16),
    hairMat,
  );
  hairBack.scale.set(0.92, 0.86, 0.72);
  hairBack.position.set(0, 0.008, -0.058);
  hairGroup.add(hairBack);

  // Front combed side-part volume wave
  const frontWave = new THREE.Mesh(
    new THREE.CapsuleGeometry(0.036, 0.125, 8, 14),
    hairMat,
  );
  frontWave.rotation.set(0.18, 0.12, Math.PI / 2 - 0.1);
  frontWave.position.set(0.015, 0.132, 0.055);
  hairGroup.add(frontWave);

  [-1, 1].forEach((side) => {
    const temple = new THREE.Mesh(
      new THREE.CapsuleGeometry(0.026, 0.085, 8, 10),
      hairMat,
    );
    temple.position.set(side * 0.124, 0.044, 0.006);
    temple.rotation.z = side * -0.1;
    hairGroup.add(temple);
  });

  // Expressive Eyes + Thick Friendly Eyebrows
  [-0.048, 0.048].forEach((ex) => {
    const sclera = new THREE.Mesh(
      new THREE.SphereGeometry(0.02, 12, 10),
      eyeWhiteMat,
    );
    sclera.scale.set(1.12, 0.8, 0.55);
    sclera.position.set(ex, 0.022, 0.132);
    headGroup.add(sclera);

    const iris = new THREE.Mesh(
      new THREE.SphereGeometry(0.0135, 12, 10),
      irisMat,
    );
    iris.position.set(ex, 0.022, 0.141);
    headGroup.add(iris);

    const pupil = new THREE.Mesh(
      new THREE.SphereGeometry(0.0085, 10, 8),
      pupilMat,
    );
    pupil.position.set(ex, 0.022, 0.148);
    headGroup.add(pupil);

    const glint = new THREE.Mesh(
      new THREE.SphereGeometry(0.004, 8, 8),
      eyeWhiteMat,
    );
    glint.position.set(ex + 0.004, 0.026, 0.153);
    headGroup.add(glint);

    const brow = new THREE.Mesh(
      new THREE.CapsuleGeometry(0.0085, 0.044, 6, 10),
      mustacheMat,
    );
    brow.rotation.z = Math.PI / 2 + (ex < 0 ? 0.08 : -0.08);
    brow.position.set(ex, 0.054, 0.136);
    headGroup.add(brow);
  });

  // Sculpted Nose
  const noseBridge = new THREE.Mesh(
    new THREE.CapsuleGeometry(0.012, 0.032, 6, 10),
    skinMat,
  );
  noseBridge.position.set(0, -0.004, 0.144);
  noseBridge.rotation.x = -0.22;
  headGroup.add(noseBridge);

  const noseTip = new THREE.Mesh(new THREE.SphereGeometry(0.019, 12, 10), skinMat);
  noseTip.scale.set(1.05, 0.9, 1.05);
  noseTip.position.set(0, -0.022, 0.152);
  headGroup.add(noseTip);

  // Classic Thick Curved Indian Mustache (matching the reference!)
  const mustacheCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-0.058, -0.056, 0.13),
    new THREE.Vector3(-0.028, -0.043, 0.148),
    new THREE.Vector3(0, -0.041, 0.152),
    new THREE.Vector3(0.028, -0.043, 0.148),
    new THREE.Vector3(0.058, -0.056, 0.13),
  ]);
  const mustache = new THREE.Mesh(
    new THREE.TubeGeometry(mustacheCurve, 18, 0.0125, 10, false),
    mustacheMat,
  );
  headGroup.add(mustache);

  // Natural Warm Closed Smile (no teeth)
  const smileCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-0.032, -0.064, 0.136),
    new THREE.Vector3(0, -0.072, 0.142),
    new THREE.Vector3(0.032, -0.064, 0.136),
  ]);
  const closedSmile = new THREE.Mesh(
    new THREE.TubeGeometry(smileCurve, 14, 0.0065, 8, false),
    lipMat,
  );
  headGroup.add(closedSmile);

  // 3. Articulated Short-Sleeve Khaki Arms + Tapered Forearms + Sculpted Hands
  const buildArm = (side: -1 | 1) => {
    const armPivot = new THREE.Group();
    armPivot.position.set(side * 0.242, 0.455, 0);

    // Khaki short sleeve tapering cleanly over upper arm
    const sleeve = new THREE.Mesh(
      new THREE.CylinderGeometry(0.068, 0.062, 0.175, 18),
      khakiShirtMat,
    );
    sleeve.position.y = -0.075;
    sleeve.castShadow = true;
    armPivot.add(sleeve);

    const shoulderCap = new THREE.Mesh(
      new THREE.SphereGeometry(0.069, 16, 12),
      khakiShirtMat,
    );
    shoulderCap.position.y = 0.01;
    armPivot.add(shoulderCap);

    const sleeveHem = new THREE.Mesh(
      new THREE.TorusGeometry(0.062, 0.008, 8, 18),
      khakiTrimMat,
    );
    sleeveHem.rotation.x = Math.PI / 2;
    sleeveHem.position.y = -0.16;
    armPivot.add(sleeveHem);

    // Natural tapered bare forearm
    const forearm = new THREE.Mesh(
      new THREE.CylinderGeometry(0.05, 0.036, 0.22, 16),
      skinMat,
    );
    forearm.position.y = -0.26;
    forearm.castShadow = true;
    armPivot.add(forearm);

    // Sculpted palm + thumb + fingers
    const handGroup = new THREE.Group();
    handGroup.position.set(0, -0.39, 0.005);
    armPivot.add(handGroup);

    const palm = new THREE.Mesh(
      createBeveledBox(0.056, 0.078, 0.032, 0.014, 0.008),
      skinMat,
    );
    palm.castShadow = true;
    handGroup.add(palm);

    const thumb = new THREE.Mesh(
      new THREE.CapsuleGeometry(0.011, 0.034, 6, 8),
      skinMat,
    );
    thumb.position.set(-side * 0.032, 0.004, 0.014);
    thumb.rotation.z = side * 0.48;
    handGroup.add(thumb);

    const fingers = new THREE.Mesh(
      createBeveledBox(0.05, 0.048, 0.024, 0.01, 0.006),
      skinMat,
    );
    fingers.position.set(0, -0.052, 0.002);
    handGroup.add(fingers);

    bodyPivot.add(armPivot);
    return armPivot;
  };

  const leftArm = buildArm(-1);
  const rightArm = buildArm(1);

  // 4. Articulated Matching Khaki Straight-Leg Trousers + Brown Leather Strappy Sandals (Chappals)
  const buildLeg = (side: -1 | 1) => {
    const legPivot = new THREE.Group();
    legPivot.position.set(side * 0.095, 0.01, 0);

    // Tailored straight-leg khaki trouser leg
    const thighAndCalf = new THREE.Mesh(
      new THREE.CylinderGeometry(0.086, 0.068, 0.52, 20),
      khakiPantsMat,
    );
    thighAndCalf.position.y = -0.275;
    thighAndCalf.castShadow = true;
    thighAndCalf.receiveShadow = true;
    legPivot.add(thighAndCalf);

    const hemCuff = new THREE.Mesh(
      new THREE.TorusGeometry(0.068, 0.009, 8, 18),
      khakiTrimMat,
    );
    hemCuff.rotation.x = Math.PI / 2;
    hemCuff.position.y = -0.532;
    legPivot.add(hemCuff);

    // Bare ankle & foot inside open-toe brown leather sandal
    const ankle = new THREE.Mesh(
      new THREE.CylinderGeometry(0.044, 0.042, 0.065, 14),
      skinMat,
    );
    ankle.position.set(0, -0.558, -0.004);
    legPivot.add(ankle);

    const footSkin = new THREE.Mesh(
      createBeveledBox(0.096, 0.05, 0.185, 0.025, 0.012),
      skinMat,
    );
    footSkin.position.set(0, -0.585, 0.042);
    footSkin.castShadow = true;
    legPivot.add(footSkin);

    // Contoured Brown Sandal Sole
    const sole = new THREE.Mesh(
      createBeveledBox(0.114, 0.026, 0.215, 0.032, 0.008),
      sandalSoleMat,
    );
    sole.position.set(0, -0.618, 0.042);
    sole.castShadow = true;
    legPivot.add(sole);

    // Sandal Heel Back-Cup
    const heelCup = new THREE.Mesh(
      new THREE.CylinderGeometry(0.052, 0.056, 0.048, 14, 1, false, Math.PI * 0.65, Math.PI * 0.7),
      sandalLeatherMat,
    );
    heelCup.position.set(0, -0.585, -0.015);
    legPivot.add(heelCup);

    // Two Classic Brown Leather Forefoot Sandal Straps (matching Front & Three-quarter views)
    [0.032, 0.088].forEach((sz) => {
      const strap = new THREE.Mesh(
        new THREE.TorusGeometry(0.052, 0.011, 8, 16, Math.PI),
        sandalLeatherMat,
      );
      strap.scale.set(1.02, 0.72, 1.0);
      strap.position.set(0, -0.582, sz);
      legPivot.add(strap);
    });

    bodyPivot.add(legPivot);
    return legPivot;
  };

  const leftLeg = buildLeg(-1);
  const rightLeg = buildLeg(1);

  return {
    driverGroup,
    bodyPivot,
    headGroup,
    leftArm,
    rightArm,
    leftLeg,
    rightLeg,
  };
}

/** Builds a 3D map pin marker with a glowing ring */
function buildMapPin(colorHex: number) {
  const pinGroup = new THREE.Group();

  const stemMat = new THREE.MeshStandardMaterial({
    color: 0x26043a,
    roughness: 0.4,
  });
  const headMat = new THREE.MeshStandardMaterial({
    color: colorHex,
    emissive: colorHex,
    emissiveIntensity: 0.35,
    roughness: 0.25,
  });
  const ringMat = new THREE.MeshBasicMaterial({
    color: colorHex,
    transparent: true,
    opacity: 0.45,
    side: THREE.DoubleSide,
  });

  const stem = new THREE.Mesh(
    new THREE.CylinderGeometry(0.06, 0.03, 1.5, 10),
    stemMat,
  );
  stem.position.y = 0.75;
  pinGroup.add(stem);

  const head = new THREE.Mesh(new THREE.SphereGeometry(0.38, 16, 14), headMat);
  head.position.y = 1.68;
  head.castShadow = true;
  pinGroup.add(head);

  const innerDot = new THREE.Mesh(
    new THREE.SphereGeometry(0.14, 12, 10),
    new THREE.MeshBasicMaterial({ color: 0xffffff }),
  );
  innerDot.position.set(0, 1.68, 0.3);
  pinGroup.add(innerDot);

  const pulseRing = new THREE.Mesh(new THREE.RingGeometry(0.55, 0.85, 28), ringMat);
  pulseRing.rotation.x = -Math.PI / 2;
  pulseRing.position.y = 0.07;
  pinGroup.add(pulseRing);

  return { pinGroup, pulseRing, head };
}

/** Builds a fuller multi-sphere stylized 3D tree */
function buildFullTree(
  scale: number,
  trunkMat: THREE.Material,
  foliageDark: THREE.Material,
  foliageMid: THREE.Material,
  foliageLight: THREE.Material,
) {
  const tree = new THREE.Group();

  const trunk = new THREE.Mesh(
    new THREE.CylinderGeometry(0.09, 0.14, 0.72, 8),
    trunkMat,
  );
  trunk.position.y = 0.36;
  trunk.castShadow = true;
  tree.add(trunk);

  const puffs = [
    { x: 0, y: 0.98, z: 0, r: 0.46, mat: foliageDark },
    { x: -0.26, y: 0.84, z: 0.14, r: 0.34, mat: foliageMid },
    { x: 0.27, y: 0.86, z: -0.1, r: 0.33, mat: foliageMid },
    { x: 0.06, y: 1.24, z: 0.08, r: 0.32, mat: foliageLight },
  ];
  puffs.forEach((p) => {
    const puff = new THREE.Mesh(new THREE.SphereGeometry(p.r, 12, 10), p.mat);
    puff.position.set(p.x, p.y, p.z);
    puff.castShadow = true;
    puff.receiveShadow = true;
    tree.add(puff);
  });

  tree.scale.setScalar(scale);
  return tree;
}

/** Builds a detailed multi-story 3D residential apartment building with windows, balconies, parapets & water tank */
function buildApartmentBuilding(
  spec: { x: number; z: number; w: number; d: number; floors: number; color: number; rotY?: number },
  mats: {
    trimMat: THREE.Material;
    windowLitMat: THREE.Material;
    windowCoolMat: THREE.Material;
    balconyMat: THREE.Material;
    railingMat: THREE.Material;
    tankMat: THREE.Material;
    doorMat: THREE.Material;
  },
) {
  const group = new THREE.Group();
  const floorH = 1.05;
  const totalH = spec.floors * floorH + 0.35;

  const facadeMat = new THREE.MeshStandardMaterial({
    color: spec.color,
    roughness: 0.68,
    metalness: 0.04,
  });

  // Main tower block
  const body = new THREE.Mesh(
    new THREE.BoxGeometry(spec.w, totalH, spec.d),
    facadeMat,
  );
  body.position.y = totalH / 2;
  body.castShadow = true;
  body.receiveShadow = true;
  group.add(body);

  // Ground floor plinth & entrance awning
  const plinth = new THREE.Mesh(
    new THREE.BoxGeometry(spec.w + 0.14, 0.3, spec.d + 0.14),
    mats.trimMat,
  );
  plinth.position.y = 0.15;
  plinth.receiveShadow = true;
  group.add(plinth);

  const entranceDoor = new THREE.Mesh(
    new THREE.BoxGeometry(0.58, 0.72, 0.08),
    mats.doorMat,
  );
  entranceDoor.position.set(0, 0.56, spec.d / 2 + 0.02);
  group.add(entranceDoor);

  // Floor cornices, recessed/lit windows & balconies
  const colsFront = Math.max(2, Math.floor(spec.w / 1.05));
  const colsSide = Math.max(2, Math.floor(spec.d / 1.1));

  for (let f = 0; f < spec.floors; f++) {
    const yCenter = 0.78 + f * floorH;

    // Subtle horizontal slab ledge between floors
    if (f > 0) {
      const ledge = new THREE.Mesh(
        new THREE.BoxGeometry(spec.w + 0.12, 0.08, spec.d + 0.12),
        mats.balconyMat,
      );
      ledge.position.y = 0.35 + f * floorH;
      group.add(ledge);
    }

    // Front (+Z) & Back (-Z) windows
    for (let c = 0; c < colsFront; c++) {
      const xPos = -spec.w / 2 + ((c + 0.5) * spec.w) / colsFront;
      if (f === 0 && Math.abs(xPos) < 0.45) continue; // Keep ground entrance clear

      const isLit = (f + c + Math.round(spec.x)) % 3 !== 0;
      const winMat = isLit ? mats.windowLitMat : mats.windowCoolMat;

      // Front window
      const winF = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.52, 0.06), winMat);
      winF.position.set(xPos, yCenter, spec.d / 2 + 0.01);
      group.add(winF);

      // Back window
      const winB = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.52, 0.06), winMat);
      winB.position.set(xPos, yCenter, -spec.d / 2 - 0.01);
      group.add(winB);

      // Balcony on upper floors on front facade
      if (f >= 1 && c === colsFront - 1) {
        const slab = new THREE.Mesh(
          new THREE.BoxGeometry(0.86, 0.08, 0.38),
          mats.balconyMat,
        );
        slab.position.set(xPos, yCenter - 0.3, spec.d / 2 + 0.19);
        slab.castShadow = true;
        group.add(slab);

        const rail = new THREE.Mesh(
          new THREE.BoxGeometry(0.86, 0.24, 0.05),
          mats.railingMat,
        );
        rail.position.set(xPos, yCenter - 0.14, spec.d / 2 + 0.35);
        group.add(rail);
      }
    }

    // Left (-X) & Right (+X) side windows
    for (let s = 0; s < colsSide; s++) {
      const zPos = -spec.d / 2 + ((s + 0.5) * spec.d) / colsSide;
      const isLit = (f + s + Math.round(spec.z)) % 2 === 0;
      const winMat = isLit ? mats.windowLitMat : mats.windowCoolMat;

      const winL = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.5, 0.44), winMat);
      winL.position.set(-spec.w / 2 - 0.01, yCenter, zPos);
      group.add(winL);

      const winR = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.5, 0.44), winMat);
      winR.position.set(spec.w / 2 + 0.01, yCenter, zPos);
      group.add(winR);
    }
  }

  // Rooftop Parapet Walls (4 sides)
  const parapetH = 0.28;
  const parapetT = 0.12;
  const parapetF = new THREE.Mesh(
    new THREE.BoxGeometry(spec.w + 0.08, parapetH, parapetT),
    mats.trimMat,
  );
  parapetF.position.set(0, totalH + parapetH / 2, spec.d / 2 - parapetT / 2);
  group.add(parapetF);

  const parapetB = parapetF.clone();
  parapetB.position.z = -spec.d / 2 + parapetT / 2;
  group.add(parapetB);

  const parapetL = new THREE.Mesh(
    new THREE.BoxGeometry(parapetT, parapetH, spec.d),
    mats.trimMat,
  );
  parapetL.position.set(-spec.w / 2 + parapetT / 2, totalH + parapetH / 2, 0);
  group.add(parapetL);

  const parapetR = parapetL.clone();
  parapetR.position.x = spec.w / 2 - parapetT / 2;
  group.add(parapetR);

  // Rooftop staircase penthouse + overhead cylindrical water tank
  const penthouse = new THREE.Mesh(
    new THREE.BoxGeometry(spec.w * 0.34, 0.55, spec.d * 0.34),
    mats.balconyMat,
  );
  penthouse.position.set(-spec.w * 0.2, totalH + 0.28, -spec.d * 0.16);
  penthouse.castShadow = true;
  group.add(penthouse);

  const waterTank = new THREE.Mesh(
    new THREE.CylinderGeometry(0.28, 0.28, 0.52, 14),
    mats.tankMat,
  );
  waterTank.position.set(spec.w * 0.22, totalH + 0.36, -spec.d * 0.15);
  waterTank.castShadow = true;
  group.add(waterTank);

  group.position.set(spec.x, 0, spec.z);
  if (spec.rotY) group.rotation.y = spec.rotY;
  return group;
}

/** Builds a warm neighborhood streetlamp */
function buildStreetLamp(poleMat: THREE.Material, lampGlowMat: THREE.Material) {
  const lamp = new THREE.Group();

  const pole = new THREE.Mesh(
    new THREE.CylinderGeometry(0.045, 0.065, 2.8, 8),
    poleMat,
  );
  pole.position.y = 1.4;
  pole.castShadow = true;
  lamp.add(pole);

  const arm = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.05, 0.65), poleMat);
  arm.position.set(0, 2.75, 0.28);
  lamp.add(arm);

  const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.13, 10, 10), lampGlowMat);
  bulb.position.set(0, 2.66, 0.56);
  lamp.add(bulb);

  return lamp;
}

/** Builds a recognizable 3D School Campus at the destination end of the route */
function buildSchoolCampus(destPt: THREE.Vector3, destTan: THREE.Vector3) {
  const campusGroup = new THREE.Group();
  campusGroup.position.copy(destPt);
  campusGroup.lookAt(destPt.clone().add(destTan));

  const creamWallMat = new THREE.MeshStandardMaterial({
    color: 0xfffbf2,
    roughness: 0.65,
  });
  const terracottaRoofMat = new THREE.MeshStandardMaterial({
    color: 0xc2410c,
    roughness: 0.55,
  });
  const plumTrimMat = new THREE.MeshStandardMaterial({
    color: 0x26043a,
    roughness: 0.45,
  });
  const mintAccentMat = new THREE.MeshStandardMaterial({
    color: 0x00c853,
    emissive: 0x00c853,
    emissiveIntensity: 0.25,
    roughness: 0.3,
  });
  const whiteColumnMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    roughness: 0.35,
  });
  const windowMat = new THREE.MeshStandardMaterial({
    color: 0xfef3c7,
    emissive: 0xfde68a,
    emissiveIntensity: 0.4,
    roughness: 0.2,
  });
  const lawnMat = new THREE.MeshStandardMaterial({
    color: 0xa7f3d0,
    roughness: 0.9,
  });
  const courtMat = new THREE.MeshStandardMaterial({
    color: 0x6ee7b7,
    roughness: 0.88,
  });
  const goldMat = new THREE.MeshStandardMaterial({
    color: 0xfacc15,
    roughness: 0.3,
    metalness: 0.45,
  });

  // 1. Green Playground Lawn & Campus Courtyard behind the entrance gate
  const lawn = new THREE.Mesh(new THREE.BoxGeometry(14.5, 0.1, 13.5), lawnMat);
  lawn.position.set(0, 0.01, 7.6);
  lawn.receiveShadow = true;
  campusGroup.add(lawn);

  // Subtle playground sports patch on left side of lawn
  const court = new THREE.Mesh(new THREE.BoxGeometry(4.2, 0.04, 5.2), courtMat);
  court.position.set(-4.3, 0.07, 4.5);
  court.receiveShadow = true;
  campusGroup.add(court);

  // Paved walkway from entrance archway gate to school portico
  const walkway = new THREE.Mesh(
    new THREE.BoxGeometry(2.8, 0.05, 5.6),
    new THREE.MeshStandardMaterial({ color: 0xe9d5ff, roughness: 0.8 }),
  );
  walkway.position.set(0, 0.065, 2.8);
  walkway.receiveShadow = true;
  campusGroup.add(walkway);

  // 2. School Entrance Archway Gate (at local z = 0, straddling the road)
  const gatePillarL = new THREE.Mesh(
    new THREE.BoxGeometry(0.48, 3.2, 0.48),
    plumTrimMat,
  );
  gatePillarL.position.set(-2.25, 1.6, 0);
  gatePillarL.castShadow = true;
  campusGroup.add(gatePillarL);

  const gatePillarR = gatePillarL.clone();
  gatePillarR.position.x = 2.25;
  campusGroup.add(gatePillarR);

  // White stone pillar caps + gold finials
  [-2.25, 2.25].forEach((px) => {
    const cap = new THREE.Mesh(
      new THREE.BoxGeometry(0.62, 0.18, 0.62),
      whiteColumnMat,
    );
    cap.position.set(px, 3.28, 0);
    campusGroup.add(cap);

    const finial = new THREE.Mesh(new THREE.SphereGeometry(0.18, 12, 10), goldMat);
    finial.position.set(px, 3.52, 0);
    campusGroup.add(finial);
  });

  // Archway Crossbar + Terracotta Peak Banner
  const archBeam = new THREE.Mesh(
    new THREE.BoxGeometry(5.1, 0.5, 0.46),
    mintAccentMat,
  );
  archBeam.position.set(0, 3.15, 0);
  archBeam.castShadow = true;
  campusGroup.add(archBeam);

  const archCrown = new THREE.Mesh(
    new THREE.BoxGeometry(3.2, 0.28, 0.52),
    plumTrimMat,
  );
  archCrown.position.set(0, 3.52, 0);
  campusGroup.add(archCrown);

  // 3. Main 2-Story School Building (at local z = 8.4)
  const schoolBody = new THREE.Mesh(
    new THREE.BoxGeometry(9.6, 3.8, 4.2),
    creamWallMat,
  );
  schoolBody.position.set(0, 1.9, 8.4);
  schoolBody.castShadow = true;
  schoolBody.receiveShadow = true;
  campusGroup.add(schoolBody);

  // Decorative plum mid-band & base plinth
  const midBand = new THREE.Mesh(
    new THREE.BoxGeometry(9.76, 0.16, 4.34),
    plumTrimMat,
  );
  midBand.position.set(0, 1.95, 8.4);
  campusGroup.add(midBand);

  // 2 Stories of Classroom Windows on front facade
  const winXs = [-3.6, -2.3, 2.3, 3.6];
  [0.95, 2.85].forEach((wy) => {
    winXs.forEach((wx) => {
      const win = new THREE.Mesh(new THREE.BoxGeometry(0.76, 0.88, 0.08), windowMat);
      win.position.set(wx, wy, 6.29);
      campusGroup.add(win);

      const sill = new THREE.Mesh(
        new THREE.BoxGeometry(0.88, 0.08, 0.16),
        plumTrimMat,
      );
      sill.position.set(wx, wy - 0.46, 6.26);
      campusGroup.add(sill);
    });
  });

  // 4. Sloped Pitched Terracotta Roof (Triangular prism using ExtrudeGeometry)
  const roofShape = new THREE.Shape();
  roofShape.moveTo(-2.45, 0);
  roofShape.lineTo(0, 1.75);
  roofShape.lineTo(2.45, 0);
  roofShape.closePath();

  const roofExtrude = new THREE.ExtrudeGeometry(roofShape, {
    depth: 10.2,
    bevelEnabled: false,
  });
  roofExtrude.rotateY(Math.PI / 2);
  roofExtrude.translate(-5.1, 3.8, 8.4);
  const pitchedRoof = new THREE.Mesh(roofExtrude, terracottaRoofMat);
  pitchedRoof.castShadow = true;
  pitchedRoof.receiveShadow = true;
  campusGroup.add(pitchedRoof);

  // 5. Front Entrance Portico with 4 White Columns & Steps
  const porticoSteps = new THREE.Mesh(
    new THREE.BoxGeometry(3.4, 0.22, 1.8),
    whiteColumnMat,
  );
  porticoSteps.position.set(0, 0.11, 5.55);
  porticoSteps.receiveShadow = true;
  campusGroup.add(porticoSteps);

  const porticoDeck = new THREE.Mesh(
    new THREE.BoxGeometry(3.2, 0.24, 1.65),
    whiteColumnMat,
  );
  porticoDeck.position.set(0, 2.75, 5.55);
  porticoDeck.castShadow = true;
  campusGroup.add(porticoDeck);

  // Portico pitched triangular pediment
  const pedShape = new THREE.Shape();
  pedShape.moveTo(-1.7, 0);
  pedShape.lineTo(0, 0.92);
  pedShape.lineTo(1.7, 0);
  pedShape.closePath();
  const pedGeom = new THREE.ExtrudeGeometry(pedShape, {
    depth: 1.75,
    bevelEnabled: false,
  });
  pedGeom.translate(0, 2.86, 4.72);
  const pediment = new THREE.Mesh(pedGeom, terracottaRoofMat);
  pediment.castShadow = true;
  campusGroup.add(pediment);

  // 4 White Classical Columns
  [-1.25, -0.45, 0.45, 1.25].forEach((cx) => {
    const col = new THREE.Mesh(
      new THREE.CylinderGeometry(0.11, 0.13, 2.45, 12),
      whiteColumnMat,
    );
    col.position.set(cx, 1.44, 4.92);
    col.castShadow = true;
    campusGroup.add(col);
  });

  // Double Entrance Doors under Portico
  const doorMesh = new THREE.Mesh(
    new THREE.BoxGeometry(1.1, 1.55, 0.12),
    plumTrimMat,
  );
  doorMesh.position.set(0, 0.98, 6.28);
  campusGroup.add(doorMesh);

  // 6. Central Clock / Bell Tower rising above the pitched roof
  const towerBase = new THREE.Mesh(
    new THREE.BoxGeometry(1.75, 2.1, 1.75),
    creamWallMat,
  );
  towerBase.position.set(0, 5.55, 8.2);
  towerBase.castShadow = true;
  campusGroup.add(towerBase);

  const towerRoof = new THREE.Mesh(
    new THREE.ConeGeometry(1.38, 1.35, 4),
    plumTrimMat,
  );
  towerRoof.rotation.y = Math.PI / 4;
  towerRoof.position.set(0, 7.25, 8.2);
  towerRoof.castShadow = true;
  campusGroup.add(towerRoof);

  const spireBall = new THREE.Mesh(new THREE.SphereGeometry(0.16, 10, 10), goldMat);
  spireBall.position.set(0, 8.0, 8.2);
  campusGroup.add(spireBall);

  // Clock Face on front of tower (-Z facing the arriving auto!)
  const clockFace = new THREE.Mesh(
    new THREE.CylinderGeometry(0.5, 0.5, 0.08, 20),
    whiteColumnMat,
  );
  clockFace.rotation.x = Math.PI / 2;
  clockFace.position.set(0, 5.72, 7.31);
  campusGroup.add(clockFace);

  const clockRim = new THREE.Mesh(
    new THREE.TorusGeometry(0.5, 0.055, 8, 24),
    plumTrimMat,
  );
  clockRim.position.set(0, 5.72, 7.28);
  campusGroup.add(clockRim);

  const hourHand = new THREE.Mesh(
    new THREE.BoxGeometry(0.06, 0.28, 0.04),
    plumTrimMat,
  );
  hourHand.position.set(0, 5.82, 7.26);
  campusGroup.add(hourHand);

  const minHand = new THREE.Mesh(
    new THREE.BoxGeometry(0.24, 0.05, 0.04),
    plumTrimMat,
  );
  minHand.position.set(0.1, 5.72, 7.26);
  campusGroup.add(minHand);

  // 7. Flagpole with Gently Waving Flag on the front-right lawn
  const poleBase = new THREE.Mesh(
    new THREE.CylinderGeometry(0.32, 0.42, 0.24, 12),
    whiteColumnMat,
  );
  poleBase.position.set(3.4, 0.16, 3.6);
  campusGroup.add(poleBase);

  const flagpole = new THREE.Mesh(
    new THREE.CylinderGeometry(0.045, 0.065, 4.4, 10),
    whiteColumnMat,
  );
  flagpole.position.set(3.4, 2.38, 3.6);
  flagpole.castShadow = true;
  campusGroup.add(flagpole);

  const poleTop = new THREE.Mesh(new THREE.SphereGeometry(0.1, 10, 10), goldMat);
  poleTop.position.set(3.4, 4.62, 3.6);
  campusGroup.add(poleTop);

  // Articulated 3-segment waving flag (mint + yellow Kid-T school flag)
  const flagSegments: THREE.Mesh[] = [];
  const flagColors = [0x00c853, 0xfacc15, 0x059669];
  const flagRoot = new THREE.Group();
  flagRoot.position.set(3.4, 4.18, 3.6);
  campusGroup.add(flagRoot);

  for (let i = 0; i < 3; i++) {
    const segMat = new THREE.MeshStandardMaterial({
      color: flagColors[i],
      roughness: 0.45,
      side: THREE.DoubleSide,
    });
    const seg = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.56, 0.03), segMat);
    seg.position.set(0.2 + i * 0.37, 0, 0);
    seg.castShadow = true;
    flagRoot.add(seg);
    flagSegments.push(seg);
  }

  // Destination Map Pin next to gate
  const destPin = buildMapPin(0x00c853);
  destPin.pinGroup.position.set(2.85, 0, -0.45);
  campusGroup.add(destPin.pinGroup);

  // Celebratory arrival ring right under the entrance gate
  const arrivalRingMat = new THREE.MeshBasicMaterial({
    color: 0x00c853,
    transparent: true,
    opacity: 0,
    side: THREE.DoubleSide,
  });
  const arrivalRing = new THREE.Mesh(
    new THREE.RingGeometry(1.65, 2.1, 36),
    arrivalRingMat,
  );
  arrivalRing.rotation.x = -Math.PI / 2;
  arrivalRing.position.set(0, 0.12, -0.8);
  campusGroup.add(arrivalRing);

  return {
    campusGroup,
    destPin,
    arrivalRing,
    arrivalRingMat,
    flagSegments,
  };
}

/** Builds a clean borderless translucent "Kid T" backdrop on the left behind the Driver, fading out toward the bottom */
function buildKidTBackdrop() {
  const canvas = document.createElement('canvas');
  canvas.width = 1280;
  canvas.height = 460;
  const ctx = canvas.getContext('2d');

  if (ctx) {
    ctx.clearRect(0, 0, canvas.width, canvas.height);

    // Smooth top-to-bottom fade-out gradient (no border, no tagline)
    const grad = ctx.createLinearGradient(0, 65, 0, 395);
    grad.addColorStop(0.0, 'rgba(38, 4, 58, 0.34)');
    grad.addColorStop(0.55, 'rgba(38, 4, 58, 0.18)');
    grad.addColorStop(1.0, 'rgba(38, 4, 58, 0.0)');

    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.font = '900 340px Inter, system-ui, -apple-system, BlinkMacSystemFont, sans-serif';
    ctx.fillStyle = grad;
    ctx.fillText('Kid T', 40, 240);
  }

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.needsUpdate = true;

  const mat = new THREE.MeshBasicMaterial({
    map: texture,
    transparent: true,
    opacity: 1,
    depthWrite: false,
    side: THREE.DoubleSide,
  });

  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(11.6, 4.18), mat);
  // Positioned clearly to the left behind the standing 3D Driver & Auto
  mesh.position.set(-4.35, 2.32, -0.95);
  mesh.lookAt(4.3, 2.0, 5.4);

  return { mesh, mat, texture };
}

export function ThreeAutoMapScene({
  progress,
  className = '',
}: ThreeAutoMapSceneProps) {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const progressRef = useRef<number>(progress);
  const [webglFailed, setWebglFailed] = useState(false);

  useEffect(() => {
    progressRef.current = clamp(progress, 0, 1);
  }, [progress]);

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({
        antialias: true,
        alpha: true,
        powerPreference: 'high-performance',
      });
    } catch {
      setWebglFailed(true);
      return;
    }

    const initW = container.clientWidth || 800;
    const initH = Math.max(1, container.clientHeight || 540);
    let currentAspect = initW / initH;

    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(initW, initH);
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.08;
    container.appendChild(renderer.domElement);

    const scene = new THREE.Scene();

    // Local studio reflection map applied ONLY to the Auto-Rickshaw's clearcoat/chrome/glass
    // (keeps the original scene background, ground, buildings, road & driver colors 100% untouched)
    const pmremGenerator = new THREE.PMREMGenerator(renderer);
    const roomEnv = new RoomEnvironment();
    const envRenderTarget = pmremGenerator.fromScene(roomEnv, 0.04);
    roomEnv.dispose();
    pmremGenerator.dispose();

    const getResponsiveFov = (aspect: number) => {
      if (aspect >= 0.85) return 38;
      const mobileFactor = clamp((0.85 - aspect) / 0.4, 0, 1);
      return lerp(38, 54, mobileFactor);
    };

    const camera = new THREE.PerspectiveCamera(
      getResponsiveFov(currentAspect),
      currentAspect,
      0.1,
      220,
    );

    // Lighting — bright, airy studio + sunlit city daylight
    const hemiLight = new THREE.HemisphereLight(0xfaf7fd, 0xd1fae5, 0.98);
    scene.add(hemiLight);

    const dirLight = new THREE.DirectionalLight(0xffffff, 1.38);
    dirLight.position.set(16, 30, 18);
    dirLight.castShadow = true;
    dirLight.shadow.mapSize.width = 1024;
    dirLight.shadow.mapSize.height = 1024;
    dirLight.shadow.camera.near = 2;
    dirLight.shadow.camera.far = 110;
    dirLight.shadow.camera.left = -30;
    dirLight.shadow.camera.right = 56;
    dirLight.shadow.camera.top = 34;
    dirLight.shadow.camera.bottom = -34;
    dirLight.shadow.bias = -0.0005;
    scene.add(dirLight);

    const rimLight = new THREE.DirectionalLight(0xa855f7, 0.35);
    rimLight.position.set(-14, 12, -14);
    scene.add(rimLight);

    // Curved 3D City Map Route (winding CatmullRomCurve3)
    const routePoints = [
      new THREE.Vector3(0, 0, 0),
      new THREE.Vector3(6.2, 0, -1.1),
      new THREE.Vector3(12.4, 0, -6.0), // Stop 1 area
      new THREE.Vector3(19.2, 0, -4.6),
      new THREE.Vector3(25.2, 0, 2.3), // Stop 2 area
      new THREE.Vector3(32.0, 0, 4.6),
      new THREE.Vector3(38.5, 0, -1.0), // School Campus Entrance Gate
    ];
    const routeCurve = new THREE.CatmullRomCurve3(routePoints, false, 'catmullrom', 0.5);

    const cityGroup = new THREE.Group();
    scene.add(cityGroup);

    // Soft pastel ground plane
    const groundMat = new THREE.MeshStandardMaterial({
      color: 0xf7f4fc,
      roughness: 0.92,
      transparent: true,
      opacity: 0.94,
    });
    const ground = new THREE.Mesh(new THREE.PlaneGeometry(130, 96), groundMat);
    ground.rotation.x = -Math.PI / 2;
    ground.position.set(22, -0.02, 0);
    ground.receiveShadow = true;
    cityGroup.add(ground);

    // Subtle map grid overlay
    const grid = new THREE.GridHelper(110, 42, 0xe9d5ff, 0xf1f5f9);
    grid.position.set(22, 0.0, 0);
    cityGroup.add(grid);

    // Wider asphalt curved road ribbon (comfortably fits the 1.25x Auto-Rickshaw)
    const roadGeom = createRoadRibbonGeometry(routeCurve, 140, 3.25, 0.03);
    const roadMat = new THREE.MeshStandardMaterial({
      color: 0x261d33,
      roughness: 0.85,
      metalness: 0.05,
    });
    const roadMesh = new THREE.Mesh(roadGeom, roadMat);
    roadMesh.receiveShadow = true;
    cityGroup.add(roadMesh);

    // Road curb border
    const curbGeom = createRoadRibbonGeometry(routeCurve, 140, 3.75, 0.015);
    const curbMat = new THREE.MeshStandardMaterial({
      color: 0xe9d5ff,
      roughness: 0.8,
    });
    const curbMesh = new THREE.Mesh(curbGeom, curbMat);
    curbMesh.receiveShadow = true;
    cityGroup.add(curbMesh);

    // Glowing #00C853 Mint Route Line along the curved road
    const routeTubeGeom = new THREE.TubeGeometry(routeCurve, 150, 0.11, 8, false);
    const routeTubeMat = new THREE.MeshStandardMaterial({
      color: 0x00c853,
      emissive: 0x00c853,
      emissiveIntensity: 0.78,
      roughness: 0.2,
    });
    const routeTube = new THREE.Mesh(routeTubeGeom, routeTubeMat);
    routeTube.position.y = 0.07;
    cityGroup.add(routeTube);

    // Dashed lane center markers along curve
    const dashMat = new THREE.MeshBasicMaterial({
      color: 0xffffff,
      transparent: true,
      opacity: 0.45,
    });
    const dashGeom = new THREE.BoxGeometry(0.11, 0.01, 0.58);
    for (let i = 2; i < 66; i += 2) {
      const t = i / 68;
      const pt = routeCurve.getPointAt(t);
      const tan = routeCurve.getTangentAt(t);
      const dash = new THREE.Mesh(dashGeom, dashMat);
      dash.position.set(pt.x, 0.045, pt.z);
      dash.lookAt(pt.x + tan.x, 0.045, pt.z + tan.z);
      cityGroup.add(dash);
    }

    // Warm Streetlamps along the curved road
    const lampPoleMat = new THREE.MeshStandardMaterial({
      color: 0x26043a,
      roughness: 0.5,
      metalness: 0.3,
    });
    const lampGlowMat = new THREE.MeshStandardMaterial({
      color: 0xfef3c7,
      emissive: 0xf59e0b,
      emissiveIntensity: 1.4,
    });
    const lampStops = [0.14, 0.28, 0.46, 0.62, 0.78, 0.9];
    lampStops.forEach((t, idx) => {
      const pt = routeCurve.getPointAt(t);
      const tan = routeCurve.getTangentAt(t).normalize();
      const right = new THREE.Vector3()
        .crossVectors(tan, new THREE.Vector3(0, 1, 0))
        .normalize();
      const side = idx % 2 === 0 ? -1 : 1;
      const lamp = buildStreetLamp(lampPoleMat, lampGlowMat);
      lamp.position.copy(pt).addScaledVector(right, side * 2.25);
      lamp.lookAt(pt.x, 0, pt.z);
      cityGroup.add(lamp);
    });

    // Green Park Patches & Fuller Multi-Sphere Trees
    const parkMat = new THREE.MeshStandardMaterial({
      color: 0xd1fae5,
      roughness: 0.9,
    });
    const trunkMat = new THREE.MeshStandardMaterial({
      color: 0x78350f,
      roughness: 0.85,
    });
    const foliageDark = new THREE.MeshStandardMaterial({
      color: 0x059669,
      roughness: 0.72,
    });
    const foliageMid = new THREE.MeshStandardMaterial({
      color: 0x10b981,
      roughness: 0.68,
    });
    const foliageLight = new THREE.MeshStandardMaterial({
      color: 0x34d399,
      roughness: 0.64,
    });

    const parkSpots = [
      { x: 6.8, z: 3.8, r: 2.9 },
      { x: 17.2, z: -0.1, r: 2.7 },
      { x: 25.6, z: -3.8, r: 3.1 },
      { x: 32.4, z: -2.2, r: 2.5 },
    ];
    parkSpots.forEach((p) => {
      const patch = new THREE.Mesh(
        new THREE.CylinderGeometry(p.r, p.r, 0.08, 24),
        parkMat,
      );
      patch.position.set(p.x, 0.02, p.z);
      patch.receiveShadow = true;
      cityGroup.add(patch);

      const treeOffsets = [
        [-0.85, -0.55, 1.05],
        [0.9, 0.35, 0.92],
        [-0.1, 1.0, 1.15],
      ];
      treeOffsets.forEach(([ox, oz, sc]) => {
        const tree = buildFullTree(
          sc,
          trunkMat,
          foliageDark,
          foliageMid,
          foliageLight,
        );
        tree.position.set(p.x + ox, 0.05, p.z + oz);
        cityGroup.add(tree);
      });
    });

    // Detailed Multi-Story 3D Residential Apartment Buildings near stops
    const aptMats = {
      trimMat: new THREE.MeshStandardMaterial({ color: 0x26043a, roughness: 0.55 }),
      windowLitMat: new THREE.MeshStandardMaterial({
        color: 0xfef3c7,
        emissive: 0xfde68a,
        emissiveIntensity: 0.42,
        roughness: 0.25,
      }),
      windowCoolMat: new THREE.MeshStandardMaterial({
        color: 0xcbd5e1,
        roughness: 0.22,
        metalness: 0.25,
      }),
      balconyMat: new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.6 }),
      railingMat: new THREE.MeshStandardMaterial({ color: 0x4c1d95, roughness: 0.5 }),
      tankMat: new THREE.MeshStandardMaterial({ color: 0x0ea5e9, roughness: 0.45 }),
      doorMat: new THREE.MeshStandardMaterial({ color: 0x3b0764, roughness: 0.5 }),
    };

    const apartmentSpecs = [
      { x: 4.8, z: -8.6, w: 3.1, d: 2.5, floors: 3, color: 0xfff7ed, rotY: 0.1 },
      { x: 9.2, z: -12.0, w: 3.6, d: 2.8, floors: 4, color: 0xf3e8ff, rotY: 0.0 },
      { x: 14.6, z: -12.4, w: 3.4, d: 2.7, floors: 4, color: 0xe6fbf0, rotY: -0.08 },
      { x: 11.6, z: 6.4, w: 3.1, d: 2.5, floors: 3, color: 0xffffff, rotY: Math.PI },
      { x: 20.6, z: -12.6, w: 3.5, d: 2.7, floors: 4, color: 0xede9fe, rotY: 0.05 },
      { x: 18.8, z: 10.6, w: 3.0, d: 2.5, floors: 3, color: 0xfffbeb, rotY: Math.PI - 0.1 },
      { x: 25.4, z: 12.6, w: 3.5, d: 2.8, floors: 3, color: 0xf3e8ff, rotY: Math.PI },
      { x: 31.4, z: 13.8, w: 3.2, d: 2.6, floors: 3, color: 0xe6fbf0, rotY: Math.PI + 0.12 },
      { x: 31.6, z: -11.4, w: 3.3, d: 2.7, floors: 4, color: 0xffffff, rotY: -0.05 },
    ];
    apartmentSpecs.forEach((spec) => {
      cityGroup.add(buildApartmentBuilding(spec, aptMats));
    });

    // Stop 1 Pin (Maple Residency — at curve t = 0.36)
    const stop1Pt = routeCurve.getPointAt(0.36);
    const stop1Tan = routeCurve.getTangentAt(0.36).normalize();
    const stop1Right = new THREE.Vector3()
      .crossVectors(stop1Tan, new THREE.Vector3(0, 1, 0))
      .normalize();
    const stop1Pin = buildMapPin(0xf59e0b);
    stop1Pin.pinGroup.position.copy(stop1Pt).addScaledVector(stop1Right, -2.5);
    cityGroup.add(stop1Pin.pinGroup);

    // 3D Holographic Student ID Scan Ring at Stop 1 (illuminates during 0.50 -> 0.68)
    const scanRingMat = new THREE.MeshBasicMaterial({
      color: 0x00c853,
      transparent: true,
      opacity: 0,
      side: THREE.DoubleSide,
    });
    const scanRing = new THREE.Mesh(
      new THREE.RingGeometry(1.55, 1.95, 36),
      scanRingMat,
    );
    scanRing.rotation.x = -Math.PI / 2;
    scanRing.position.set(stop1Pt.x, 0.12, stop1Pt.z);
    cityGroup.add(scanRing);

    // Stop 2 Pin (Parkview Corner — at curve t = 0.68)
    const stop2Pt = routeCurve.getPointAt(0.68);
    const stop2Tan = routeCurve.getTangentAt(0.68).normalize();
    const stop2Right = new THREE.Vector3()
      .crossVectors(stop2Tan, new THREE.Vector3(0, 1, 0))
      .normalize();
    const stop2Pin = buildMapPin(0x00c853);
    stop2Pin.pinGroup.position.copy(stop2Pt).addScaledVector(stop2Right, 2.5);
    cityGroup.add(stop2Pin.pinGroup);

    // 3D School Campus at Destination End (t = 1.0)
    const destPt = routeCurve.getPointAt(1.0);
    const destTan = routeCurve.getTangentAt(1.0).normalize();
    const school = buildSchoolCampus(destPt, destTan);
    // Add decorative campus trees around the school lawn
    const campusTreePos = [
      [-5.6, 1.6, 1.05],
      [5.4, 2.2, 0.95],
      [-5.8, 9.6, 1.15],
      [5.8, 9.8, 1.1],
    ];
    campusTreePos.forEach(([tx, tz, sc]) => {
      const tMesh = buildFullTree(
        sc,
        trunkMat,
        foliageDark,
        foliageMid,
        foliageLight,
      );
      tMesh.position.set(tx, 0.06, tz);
      school.campusGroup.add(tMesh);
    });
    cityGroup.add(school.campusGroup);

    // Build 3D Auto-Rickshaw (~25% larger for unmistakable clarity!) & attach Driver
    const auto = buildAutoRickshaw(envRenderTarget.texture);
    auto.autoGroup.scale.setScalar(1.25);
    const driver = buildAutoDriver();
    auto.autoGroup.add(driver.driverGroup);
    scene.add(auto.autoGroup);

    // Translucent 3D "Kid T" typography backdrop standing directly behind the Driver & parked Auto
    const kidTBackdrop = buildKidTBackdrop();
    scene.add(kidTBackdrop.mesh);

    const startPt = routeCurve.getPointAt(0);
    const startTan = routeCurve.getTangentAt(0).normalize();
    auto.autoGroup.position.copy(startPt);
    auto.autoGroup.lookAt(startPt.clone().add(startTan));

    // Animation state
    let smoothedP = progressRef.current;
    let prevRouteT = getRouteT(smoothedP);
    let wheelAngle = 0;
    let smoothedBank = 0;
    let smoothedSteer = 0;
    let rafId = 0;
    const clock = new THREE.Clock();

    // Reusable vectors (with smooth gimbal damping for camera position & look target)
    const autoPos = new THREE.Vector3();
    const nextPos = new THREE.Vector3();
    const tanNow = new THREE.Vector3();
    const tanAhead = new THREE.Vector3();
    const curveCross = new THREE.Vector3();
    const targetCamPos = new THREE.Vector3();
    const targetCamLook = new THREE.Vector3();
    const currentCamPos = new THREE.Vector3();
    const currentCamLook = new THREE.Vector3();
    let camInitialized = false;
    const heroLookShift = new THREE.Vector3();
    const mapLookShift = new THREE.Vector3();
    const offset = new THREE.Vector3();

    const animate = () => {
      rafId = requestAnimationFrame(animate);
      const elapsed = clock.getElapsedTime();

      const targetP = progressRef.current;
      smoothedP += (targetP - smoothedP) * 0.085;
      const p = clamp(smoothedP, 0, 1);

      // 1. Update Auto position & orientation along the winding 3D curve
      const routeT = getRouteT(p);
      routeCurve.getPointAt(routeT, autoPos);
      routeCurve.getPointAt(Math.min(1, routeT + 0.004), nextPos);
      auto.autoGroup.position.copy(autoPos);
      auto.autoGroup.lookAt(nextPos);

      // Spin 3 spoked wheels proportional to travel distance
      const deltaT = routeT - prevRouteT;
      prevRouteT = routeT;
      wheelAngle += deltaT * 210;
      auto.wheels.forEach((w) => {
        w.rotation.x = wheelAngle;
      });

      // Smooth steering & banking along the CatmullRomCurve3 turns
      routeCurve.getTangentAt(routeT, tanNow).normalize();
      routeCurve.getTangentAt(Math.min(1, routeT + 0.025), tanAhead).normalize();
      curveCross.crossVectors(tanNow, tanAhead);
      const isMoving = Math.abs(deltaT) > 0.00015;
      const targetSteer = isMoving ? clamp(curveCross.y * 2.4, -0.42, 0.42) : 0;
      const targetBank = isMoving ? clamp(-curveCross.y * 0.65, -0.11, 0.11) : 0;
      smoothedSteer += (targetSteer - smoothedSteer) * 0.14;
      smoothedBank += (targetBank - smoothedBank) * 0.12;
      auto.frontSteerPivot.rotation.y = smoothedSteer;
      auto.chassisGroup.rotation.z = smoothedBank;

      // Smooth engine idle bounce once the driver boards (p > 0.25)
      const engineRunning = smoothstep(0.25, 0.29, p);
      auto.chassisGroup.position.y =
        engineRunning * (Math.sin(elapsed * 26) * 0.018 + Math.sin(elapsed * 13) * 0.008);
      auto.chassisGroup.rotation.x =
        engineRunning * Math.sin(elapsed * 18) * 0.012;

      // Bright glowing headlight beams ignite as driver boards (0.24 -> 0.30)
      const headlightPower = smoothstep(0.24, 0.3, p);
      auto.headlightMat.emissiveIntensity = lerp(0.2, 2.8, headlightPower);
      auto.lightConeMat.opacity = lerp(0.0, 0.28, headlightPower);
      auto.innerConeMat.opacity = lerp(0.0, 0.18, headlightPower);

      // Pulsing Mint-Green Live-Track Ring underneath the moving auto
      const liveTrackPower = smoothstep(0.26, 0.32, p);
      auto.liveTrackBaseMat.opacity = liveTrackPower * 0.55;
      const pulsePhase = (elapsed * 1.15) % 1;
      const ringScale = 1 + pulsePhase * 0.72;
      auto.liveTrackPulseRing.scale.set(ringScale, ringScale, 1);
      auto.liveTrackPulseMat.opacity = liveTrackPower * (1 - pulsePhase) * 0.72;

      // 2. Animate 3D Auto Driver (standing -> walking -> seated)
      const walkT = smoothstep(0.16, 0.26, p);
      const boardT = smoothstep(0.26, 0.3, p);

      const standX = -1.68;
      const standZ = 0.28;
      const stepX = -0.72;
      const seatX = 0.0;
      const seatZ = 0.24;

      const driverX =
        boardT > 0 ? lerp(stepX, seatX, boardT) : lerp(standX, stepX, walkT);
      const driverZ = lerp(standZ, seatZ, boardT);
      const driverY = lerp(0.0, 0.24, boardT);
      driver.driverGroup.position.set(driverX, driverY, driverZ);

      if (p < 0.16) {
        driver.driverGroup.rotation.y = -0.35;
      } else if (p < 0.26) {
        const turnToAuto = smoothstep(0.16, 0.19, p);
        driver.driverGroup.rotation.y = lerp(-0.35, Math.PI / 2, turnToAuto);
      } else {
        driver.driverGroup.rotation.y = lerp(Math.PI / 2, 0, boardT);
      }

      const isWalking = p > 0.16 && p < 0.26;
      const walkSwing = isWalking ? Math.sin(walkT * Math.PI * 6) * 0.7 : 0;
      const idleBreath = p <= 0.16 ? Math.sin(elapsed * 2.4) * 0.04 : 0;

      // Relaxed, confident standing pose with subtle friendly head turn
      const isStanding = p <= 0.16;
      driver.headGroup.rotation.y = isStanding ? Math.sin(elapsed * 1.2) * 0.14 : 0;
      driver.headGroup.rotation.z = isStanding ? Math.sin(elapsed * 1.6) * 0.04 : 0;

      const seatedLegAngle = -1.25 * boardT;
      driver.leftLeg.rotation.x = lerp(walkSwing, seatedLegAngle, boardT);
      driver.rightLeg.rotation.x = lerp(-walkSwing, seatedLegAngle, boardT);

      const seatedArmAngle = -1.05 * boardT;
      driver.leftArm.rotation.x = lerp(
        isStanding ? -0.12 + idleBreath : -walkSwing * 0.8,
        seatedArmAngle,
        boardT,
      );
      driver.leftArm.rotation.z = isStanding ? 0.1 : 0;
      driver.rightArm.rotation.x = lerp(
        isStanding ? -0.16 - idleBreath : walkSwing * 0.8,
        seatedArmAngle,
        boardT,
      );
      driver.rightArm.rotation.z = isStanding ? -0.1 : 0;
      driver.bodyPivot.position.y =
        lerp(0.64, 0.45, boardT) + Math.abs(walkSwing) * 0.04;

      // 3. Animate Map Pins, Scan Ring, Arrival Ring & Waving School Flag
      const pinPulse = 1 + Math.sin(elapsed * 3.5) * 0.14;
      stop1Pin.pulseRing.scale.set(pinPulse, pinPulse, 1);
      stop2Pin.pulseRing.scale.set(pinPulse, pinPulse, 1);
      school.destPin.pulseRing.scale.set(pinPulse, pinPulse, 1);

      const scanActive =
        smoothstep(0.47, 0.5, p) * (1 - smoothstep(0.56, 0.6, p));
      scanRingMat.opacity = scanActive * (0.45 + 0.35 * Math.sin(elapsed * 6));
      const scanScale = 1 + ((elapsed * 0.9) % 1) * 0.55;
      scanRing.scale.set(scanScale, scanScale, 1);
      scanRing.position.y = 0.14 + Math.abs(Math.sin(elapsed * 3.2)) * 1.15;

      const arrivalActive = smoothstep(0.84, 0.9, p);
      school.arrivalRingMat.opacity =
        arrivalActive * (0.42 + 0.32 * Math.sin(elapsed * 5));
      const arrScale = 1 + ((elapsed * 0.7) % 1) * 0.6;
      school.arrivalRing.scale.set(arrScale, arrScale, 1);

      // Gently waving school flag segments
      school.flagSegments.forEach((seg, idx) => {
        seg.position.z = Math.sin(elapsed * 3.6 - idx * 0.95) * (0.04 + idx * 0.045);
        seg.rotation.y = Math.cos(elapsed * 3.6 - idx * 0.95) * 0.14;
      });

      // Fade translucent 3D "Kid T" backdrop smoothly as the driver walks & starts the ride
      const backdropAlpha = 1 - smoothstep(0.14, 0.28, p);
      kidTBackdrop.mat.opacity = backdropAlpha;
      kidTBackdrop.mesh.visible = backdropAlpha > 0.01;

      // 4. Silky-Smooth Mobile & Laptop Responsive Camera Choreography
      const mobileFactor =
        currentAspect < 0.85 ? clamp((0.85 - currentAspect) / 0.4, 0, 1) : 0;
      const distScale = lerp(1.0, 1.28, mobileFactor);
      const elevBoost = lerp(0.0, 1.35, mobileFactor);

      // Continuous, unobstructed orbital offsets (zero harsh flips & zero building occlusion)
      const heroOffset = new THREE.Vector3(4.3 * distScale, 2.0 + elevBoost * 0.35, 5.4 * distScale);
      const boardOffset = new THREE.Vector3(3.5 * distScale, 2.7 + elevBoost * 0.45, 5.8 * distScale);
      const isoDriveOffset = new THREE.Vector3(-4.8 * distScale, 7.6 + elevBoost, 9.0 * distScale);
      const stop1Offset = new THREE.Vector3(-2.9 * distScale, 4.9 + elevBoost * 0.7, 6.2 * distScale);
      // Step 5: Smooth elevated front-3/4 sweeping angle (unobstructed & gentle orbital glide!)
      const cruiseOffset = new THREE.Vector3(3.6 * distScale, 8.4 + elevBoost, 6.6 * distScale);
      const arrivalOffset = new THREE.Vector3(-4.6 * distScale, 5.8 + elevBoost * 0.85, 7.2 * distScale);

      if (p < 0.16) {
        offset.copy(heroOffset);
      } else if (p < 0.3) {
        offset.lerpVectors(heroOffset, boardOffset, smoothstep(0.16, 0.3, p));
      } else if (p < 0.48) {
        offset.lerpVectors(boardOffset, isoDriveOffset, smoothstep(0.3, 0.44, p));
      } else if (p < 0.58) {
        offset.lerpVectors(isoDriveOffset, stop1Offset, smoothstep(0.48, 0.56, p));
      } else if (p < 0.8) {
        offset.lerpVectors(stop1Offset, cruiseOffset, smoothstep(0.58, 0.72, p));
      } else {
        offset.lerpVectors(cruiseOffset, arrivalOffset, smoothstep(0.8, 0.94, p));
      }

      targetCamPos.copy(autoPos).add(offset);

      // Center framing cleanly; on mobile portrait shift look slightly down so auto sits above step card
      heroLookShift.set(0.0, 1.05 - mobileFactor * 0.25, 0.85);
      mapLookShift.set(1.25, 0.55 - mobileFactor * 0.2, -0.25);
      const lookMix = smoothstep(0.26, 0.42, p);
      targetCamLook.copy(autoPos).add(heroLookShift.lerp(mapLookShift, lookMix));

      // Gimbal-style exponential damping for buttery-smooth angle transitions
      if (!camInitialized) {
        currentCamPos.copy(targetCamPos);
        currentCamLook.copy(targetCamLook);
        camInitialized = true;
      } else {
        currentCamPos.lerp(targetCamPos, 0.085);
        currentCamLook.lerp(targetCamLook, 0.095);
      }

      camera.position.copy(currentCamPos);
      camera.lookAt(currentCamLook);

      renderer.render(scene, camera);
    };

    animate();

    // Responsive ResizeObserver updating aspect & mobile/desktop FOV
    const resizeObserver = new ResizeObserver((entries) => {
      for (const entry of entries) {
        const { width, height } = entry.contentRect;
        if (width > 0 && height > 0) {
          currentAspect = width / height;
          camera.aspect = currentAspect;
          camera.fov = getResponsiveFov(currentAspect);
          camera.updateProjectionMatrix();
          renderer.setSize(width, height);
        }
      }
    });
    resizeObserver.observe(container);

    return () => {
      cancelAnimationFrame(rafId);
      resizeObserver.disconnect();
      kidTBackdrop.texture.dispose();
      envRenderTarget.dispose();
      scene.traverse((obj) => {
        if (obj instanceof THREE.Mesh) {
          obj.geometry?.dispose();
          if (Array.isArray(obj.material)) {
            obj.material.forEach((m) => m.dispose());
          } else {
            obj.material?.dispose();
          }
        }
      });
      renderer.dispose();
      if (renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement);
      }
    };
  }, []);

  if (webglFailed) {
    return (
      <div
        className={`flex h-full w-full flex-col items-center justify-center rounded-3xl border border-[#E5E7EB] bg-gradient-to-b from-[#FAF7FD] to-[#E6FBF0]/50 p-8 text-center ${className}`}
      >
        <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-[#26043A] text-2xl font-extrabold text-[#FACC15] shadow-plum">
          🛺
        </div>
        <p className="mt-4 text-base font-extrabold text-[#26043A]">
          Kid T 3D Interactive Auto Route
        </p>
        <p className="mt-1 max-w-sm text-xs text-slate-600">
          Your browser does not have WebGL enabled. Scroll down to explore the
          complete Kid T journey.
        </p>
      </div>
    );
  }

  return (
    <div
      ref={mountRef}
      className={`relative h-full w-full ${className}`}
      aria-label="Interactive 3D Kid T Auto-Rickshaw and Curved City Map"
    />
  );
}
