'use client';

import React, { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';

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

/** Builds a stylized 3D Indian Auto-Rickshaw oriented facing +Z with steerable front wheel & live-track ring */
function buildAutoRickshaw() {
  const autoGroup = new THREE.Group();

  const greenBodyMat = new THREE.MeshStandardMaterial({
    color: 0x059669,
    roughness: 0.32,
    metalness: 0.16,
  });
  const mintAccentMat = new THREE.MeshStandardMaterial({
    color: 0x00c853,
    roughness: 0.28,
    metalness: 0.12,
  });
  const yellowCanopyMat = new THREE.MeshStandardMaterial({
    color: 0xfacc15,
    roughness: 0.38,
    metalness: 0.08,
  });
  const plumDarkMat = new THREE.MeshStandardMaterial({
    color: 0x26043a,
    roughness: 0.52,
    metalness: 0.2,
  });
  const chromeMat = new THREE.MeshStandardMaterial({
    color: 0xf8fafc,
    roughness: 0.16,
    metalness: 0.88,
  });
  const amberIndicatorMat = new THREE.MeshStandardMaterial({
    color: 0xf59e0b,
    emissive: 0xf59e0b,
    emissiveIntensity: 0.55,
    roughness: 0.2,
  });
  const seatLeatherMat = new THREE.MeshStandardMaterial({
    color: 0x1e1b2e,
    roughness: 0.62,
  });
  const gpsScreenMat = new THREE.MeshStandardMaterial({
    color: 0x00c853,
    emissive: 0x00c853,
    emissiveIntensity: 0.85,
    roughness: 0.15,
  });
  const tireMat = new THREE.MeshStandardMaterial({
    color: 0x18181b,
    roughness: 0.85,
  });
  const rimMat = new THREE.MeshStandardMaterial({
    color: 0xf1f5f9,
    roughness: 0.25,
    metalness: 0.72,
  });
  const glassMat = new THREE.MeshStandardMaterial({
    color: 0xbae6fd,
    roughness: 0.1,
    metalness: 0.22,
    transparent: true,
    opacity: 0.52,
  });
  const headlightMat = new THREE.MeshStandardMaterial({
    color: 0xfef9c3,
    emissive: 0xfef08a,
    emissiveIntensity: 0.2,
    roughness: 0.18,
  });
  const lightConeMat = new THREE.MeshBasicMaterial({
    color: 0xfef08a,
    transparent: true,
    opacity: 0.0,
    depthWrite: false,
    side: THREE.DoubleSide,
  });
  const innerConeMat = new THREE.MeshBasicMaterial({
    color: 0xffffff,
    transparent: true,
    opacity: 0.0,
    depthWrite: false,
    side: THREE.DoubleSide,
  });

  // Body sub-group for engine idle bounce & corner banking
  const chassisGroup = new THREE.Group();
  autoGroup.add(chassisGroup);

  // Base floor pan
  const floor = new THREE.Mesh(new THREE.BoxGeometry(1.36, 0.14, 2.35), plumDarkMat);
  floor.position.set(0, 0.38, -0.05);
  floor.castShadow = true;
  floor.receiveShadow = true;
  chassisGroup.add(floor);

  // Lower rear body box (emerald green)
  const rearLower = new THREE.Mesh(
    new THREE.BoxGeometry(1.38, 0.55, 1.3),
    greenBodyMat,
  );
  rearLower.position.set(0, 0.72, -0.58);
  rearLower.castShadow = true;
  rearLower.receiveShadow = true;
  chassisGroup.add(rearLower);

  // Yellow racing stripe along rear sides
  const stripe = new THREE.Mesh(
    new THREE.BoxGeometry(1.42, 0.11, 1.32),
    yellowCanopyMat,
  );
  stripe.position.set(0, 0.64, -0.58);
  chassisGroup.add(stripe);

  // Front tapered nose cowl (emerald green + rounded front brow + chrome grill & license plate)
  const frontNose = new THREE.Mesh(
    new THREE.BoxGeometry(1.16, 0.64, 0.66),
    greenBodyMat,
  );
  frontNose.position.set(0, 0.76, 0.88);
  frontNose.castShadow = true;
  chassisGroup.add(frontNose);

  // Rounded nose curve blend across the front hood
  const noseCurve = new THREE.Mesh(
    new THREE.CylinderGeometry(0.16, 0.16, 1.16, 14),
    greenBodyMat,
  );
  noseCurve.rotation.z = Math.PI / 2;
  noseCurve.position.set(0, 1.02, 1.12);
  chassisGroup.add(noseCurve);

  // Yellow racing stripe wrapping across the front cowl
  const frontStripe = new THREE.Mesh(
    new THREE.BoxGeometry(1.2, 0.09, 0.69),
    yellowCanopyMat,
  );
  frontStripe.position.set(0, 0.64, 0.88);
  chassisGroup.add(frontStripe);

  // Chrome center grill + Kid-T front emblem badge
  const frontGrill = new THREE.Mesh(
    new THREE.BoxGeometry(0.42, 0.22, 0.05),
    chromeMat,
  );
  frontGrill.position.set(0, 0.84, 1.22);
  chassisGroup.add(frontGrill);

  const frontEmblem = new THREE.Mesh(
    new THREE.CylinderGeometry(0.085, 0.085, 0.04, 16),
    mintAccentMat,
  );
  frontEmblem.rotation.x = Math.PI / 2;
  frontEmblem.position.set(0, 0.84, 1.25);
  chassisGroup.add(frontEmblem);

  // Front Amber Turn-Signal Indicators
  [-0.51, 0.51].forEach((ix) => {
    const ind = new THREE.Mesh(
      new THREE.BoxGeometry(0.11, 0.075, 0.06),
      amberIndicatorMat,
    );
    ind.position.set(ix, 0.94, 1.22);
    chassisGroup.add(ind);
  });

  // Front Yellow License Plate
  const frontPlate = new THREE.Mesh(
    new THREE.BoxGeometry(0.36, 0.11, 0.03),
    yellowCanopyMat,
  );
  frontPlate.position.set(0, 0.54, 1.26);
  chassisGroup.add(frontPlate);

  // Front yellow fender mudguard over front wheel (curved cylinder arch)
  const frontFender = new THREE.Mesh(
    new THREE.CylinderGeometry(0.37, 0.37, 0.34, 16, 1, false, -Math.PI * 0.35, Math.PI * 0.7),
    yellowCanopyMat,
  );
  frontFender.rotation.z = Math.PI / 2;
  frontFender.position.set(0, 0.34, 1.0);
  frontFender.castShadow = true;
  chassisGroup.add(frontFender);

  // Chrome tubular front bumper guard
  const bumper = new THREE.Mesh(
    new THREE.CylinderGeometry(0.042, 0.042, 1.32, 12),
    chromeMat,
  );
  bumper.rotation.z = Math.PI / 2;
  bumper.position.set(0, 0.44, 1.27);
  chassisGroup.add(bumper);

  // Side step sills (open cabin entry for driver) + Chrome Passenger Safety Grab Bars
  const sillLeft = new THREE.Mesh(
    new THREE.BoxGeometry(0.1, 0.12, 0.65),
    mintAccentMat,
  );
  sillLeft.position.set(-0.66, 0.46, 0.25);
  chassisGroup.add(sillLeft);

  const sillRight = new THREE.Mesh(
    new THREE.BoxGeometry(0.1, 0.12, 0.65),
    mintAccentMat,
  );
  sillRight.position.set(0.66, 0.46, 0.25);
  chassisGroup.add(sillRight);

  // Chrome passenger side safety bars (authentic Indian auto-rickshaw detail)
  [-0.68, 0.68].forEach((sx) => {
    const grabBar = new THREE.Mesh(
      new THREE.CylinderGeometry(0.025, 0.025, 0.72, 10),
      chromeMat,
    );
    grabBar.rotation.x = Math.PI / 2;
    grabBar.position.set(sx, 0.96, -0.32);
    chassisGroup.add(grabBar);

    const grabPost = new THREE.Mesh(
      new THREE.CylinderGeometry(0.024, 0.024, 0.68, 10),
      chromeMat,
    );
    grabPost.position.set(sx, 1.26, -0.02);
    chassisGroup.add(grabPost);
  });

  // Windshield frame, glass, wiper & dual chrome side rearview mirrors
  const windshield = new THREE.Mesh(
    new THREE.BoxGeometry(1.06, 0.56, 0.05),
    glassMat,
  );
  windshield.position.set(0, 1.34, 0.86);
  windshield.rotation.x = -0.18;
  chassisGroup.add(windshield);

  const wiper = new THREE.Mesh(
    new THREE.BoxGeometry(0.32, 0.022, 0.025),
    plumDarkMat,
  );
  wiper.position.set(0.08, 1.2, 0.92);
  wiper.rotation.z = 0.28;
  chassisGroup.add(wiper);

  const frameLeft = new THREE.Mesh(
    new THREE.BoxGeometry(0.08, 0.62, 0.08),
    yellowCanopyMat,
  );
  frameLeft.position.set(-0.54, 1.34, 0.86);
  frameLeft.rotation.x = -0.18;
  chassisGroup.add(frameLeft);

  const frameRight = frameLeft.clone();
  frameRight.position.x = 0.54;
  chassisGroup.add(frameRight);

  // Dual Chrome Side Rearview Mirrors
  [-1, 1].forEach((side) => {
    const stalk = new THREE.Mesh(
      new THREE.CylinderGeometry(0.015, 0.015, 0.24, 8),
      chromeMat,
    );
    stalk.rotation.z = side * 1.1;
    stalk.position.set(side * 0.66, 1.32, 0.88);
    chassisGroup.add(stalk);

    const mirrorHead = new THREE.Mesh(
      new THREE.BoxGeometry(0.14, 0.09, 0.04),
      chromeMat,
    );
    mirrorHead.position.set(side * 0.78, 1.38, 0.86);
    chassisGroup.add(mirrorHead);
  });

  // Rear pillars supporting the canopy
  const rearPillarL = new THREE.Mesh(
    new THREE.BoxGeometry(0.08, 0.72, 0.08),
    plumDarkMat,
  );
  rearPillarL.position.set(-0.62, 1.32, -1.16);
  chassisGroup.add(rearPillarL);

  const rearPillarR = rearPillarL.clone();
  rearPillarR.position.x = 0.62;
  chassisGroup.add(rearPillarR);

  // Rear upper back panel + Oval Vinyl Rear Window
  const rearUpper = new THREE.Mesh(
    new THREE.BoxGeometry(1.32, 0.68, 0.08),
    yellowCanopyMat,
  );
  rearUpper.position.set(0, 1.32, -1.2);
  rearUpper.castShadow = true;
  chassisGroup.add(rearUpper);

  const rearWindow = new THREE.Mesh(
    new THREE.BoxGeometry(0.68, 0.34, 0.1),
    glassMat,
  );
  rearWindow.position.set(0, 1.34, -1.21);
  chassisGroup.add(rearWindow);

  // Rear tail lights (crimson + amber indicators) & chrome rear bumper guard
  const tailMat = new THREE.MeshStandardMaterial({
    color: 0xef4444,
    emissive: 0xef4444,
    emissiveIntensity: 0.55,
  });
  [-0.48, 0.48].forEach((tx) => {
    const tail = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.1, 0.05), tailMat);
    tail.position.set(tx, 0.72, -1.24);
    chassisGroup.add(tail);

    const rearInd = new THREE.Mesh(
      new THREE.BoxGeometry(0.1, 0.09, 0.05),
      amberIndicatorMat,
    );
    rearInd.position.set(tx * 0.68, 0.72, -1.24);
    chassisGroup.add(rearInd);
  });

  const rearBumper = new THREE.Mesh(
    new THREE.CylinderGeometry(0.038, 0.038, 1.38, 12),
    chromeMat,
  );
  rearBumper.rotation.z = Math.PI / 2;
  rearBumper.position.set(0, 0.44, -1.28);
  chassisGroup.add(rearBumper);

  // Warm Yellow Curved Canopy Roof + Ribbed Trim
  const canopyGeom = new THREE.CylinderGeometry(
    0.72,
    0.72,
    2.18,
    22,
    1,
    false,
    0,
    Math.PI,
  );
  canopyGeom.rotateZ(Math.PI / 2);
  canopyGeom.rotateY(Math.PI / 2);
  canopyGeom.scale(1.0, 0.44, 1.0);
  const canopy = new THREE.Mesh(canopyGeom, yellowCanopyMat);
  canopy.position.set(0, 1.62, -0.16);
  canopy.castShadow = true;
  chassisGroup.add(canopy);

  // Glowing Mint Kid-T Roof Sign Box
  const roofSign = new THREE.Mesh(
    new THREE.BoxGeometry(0.64, 0.18, 0.28),
    mintAccentMat,
  );
  roofSign.position.set(0, 1.96, 0.48);
  roofSign.castShadow = true;
  chassisGroup.add(roofSign);

  // Driver cushioned seat + backrest
  const driverSeat = new THREE.Mesh(
    new THREE.BoxGeometry(0.48, 0.13, 0.44),
    seatLeatherMat,
  );
  driverSeat.position.set(0, 0.56, 0.24);
  chassisGroup.add(driverSeat);

  const driverBack = new THREE.Mesh(
    new THREE.BoxGeometry(0.46, 0.38, 0.11),
    seatLeatherMat,
  );
  driverBack.position.set(0, 0.77, 0.05);
  chassisGroup.add(driverBack);

  // Rear cushioned passenger bench + backrest
  const passengerSeat = new THREE.Mesh(
    new THREE.BoxGeometry(1.18, 0.16, 0.48),
    seatLeatherMat,
  );
  passengerSeat.position.set(0, 0.62, -0.78);
  chassisGroup.add(passengerSeat);

  const passengerBack = new THREE.Mesh(
    new THREE.BoxGeometry(1.16, 0.46, 0.12),
    seatLeatherMat,
  );
  passengerBack.position.set(0, 0.9, -1.04);
  chassisGroup.add(passengerBack);

  // Dashboard console + Glowing Live GPS Phone Mount
  const dash = new THREE.Mesh(
    new THREE.BoxGeometry(1.08, 0.18, 0.26),
    plumDarkMat,
  );
  dash.position.set(0, 0.98, 0.8);
  chassisGroup.add(dash);

  const gpsPhone = new THREE.Mesh(
    new THREE.BoxGeometry(0.14, 0.22, 0.03),
    gpsScreenMat,
  );
  gpsPhone.position.set(0.32, 1.14, 0.82);
  gpsPhone.rotation.y = -0.25;
  chassisGroup.add(gpsPhone);

  // Steering column + chrome handlebar with dark grips
  const steeringCol = new THREE.Mesh(
    new THREE.CylinderGeometry(0.035, 0.035, 0.56, 10),
    chromeMat,
  );
  steeringCol.position.set(0, 0.78, 0.72);
  steeringCol.rotation.x = 0.22;
  chassisGroup.add(steeringCol);

  const handlebar = new THREE.Mesh(
    new THREE.CylinderGeometry(0.028, 0.028, 0.54, 10),
    chromeMat,
  );
  handlebar.rotation.z = Math.PI / 2;
  handlebar.position.set(0, 1.03, 0.68);
  chassisGroup.add(handlebar);

  // Chrome Headlight Rings + Glowing Lenses + Dual-Layer Volumetric Light Beams
  const headlightL = new THREE.Mesh(
    new THREE.CylinderGeometry(0.125, 0.125, 0.06, 16),
    headlightMat,
  );
  headlightL.rotation.x = Math.PI / 2;
  headlightL.position.set(-0.38, 0.82, 1.23);
  chassisGroup.add(headlightL);

  const headlightBezelL = new THREE.Mesh(
    new THREE.TorusGeometry(0.13, 0.02, 8, 18),
    chromeMat,
  );
  headlightBezelL.position.set(-0.38, 0.82, 1.25);
  chassisGroup.add(headlightBezelL);

  const headlightR = headlightL.clone();
  headlightR.position.x = 0.38;
  chassisGroup.add(headlightR);

  const headlightBezelR = headlightBezelL.clone();
  headlightBezelR.position.x = 0.38;
  chassisGroup.add(headlightBezelR);

  const outerConeGeom = new THREE.ConeGeometry(0.85, 3.3, 18, 1, true);
  outerConeGeom.rotateX(-Math.PI / 2);
  const coneL = new THREE.Mesh(outerConeGeom, lightConeMat);
  coneL.position.set(-0.38, 0.7, 2.86);
  chassisGroup.add(coneL);

  const coneR = coneL.clone();
  coneR.position.x = 0.38;
  chassisGroup.add(coneR);

  const innerConeGeom = new THREE.ConeGeometry(0.4, 2.1, 14, 1, true);
  innerConeGeom.rotateX(-Math.PI / 2);
  const innerConeL = new THREE.Mesh(innerConeGeom, innerConeMat);
  innerConeL.position.set(-0.38, 0.76, 2.26);
  chassisGroup.add(innerConeL);

  const innerConeR = innerConeL.clone();
  innerConeR.position.x = 0.38;
  chassisGroup.add(innerConeR);

  // 3 Spinning Spoked Wheels (Front wheel wrapped in steering pivot)
  const wheels: THREE.Group[] = [];
  const createWheel = (x: number, y: number, z: number, steerable = false) => {
    const steerPivot = new THREE.Group();
    steerPivot.position.set(x, y, z);

    const spinGroup = new THREE.Group();
    steerPivot.add(spinGroup);

    const tire = new THREE.Mesh(
      new THREE.CylinderGeometry(0.32, 0.32, 0.18, 20),
      tireMat,
    );
    tire.rotation.z = Math.PI / 2;
    tire.castShadow = true;
    spinGroup.add(tire);

    const rim = new THREE.Mesh(
      new THREE.CylinderGeometry(0.18, 0.18, 0.2, 14),
      rimMat,
    );
    rim.rotation.z = Math.PI / 2;
    spinGroup.add(rim);

    // Crossed spokes so wheel rotation is crisp and unmistakable
    const spokeA = new THREE.Mesh(
      new THREE.BoxGeometry(0.215, 0.3, 0.048),
      plumDarkMat,
    );
    spinGroup.add(spokeA);

    const spokeB = new THREE.Mesh(
      new THREE.BoxGeometry(0.215, 0.048, 0.3),
      plumDarkMat,
    );
    spinGroup.add(spokeB);

    const hub = new THREE.Mesh(
      new THREE.CylinderGeometry(0.06, 0.06, 0.22, 10),
      mintAccentMat,
    );
    hub.rotation.z = Math.PI / 2;
    spinGroup.add(hub);

    autoGroup.add(steerPivot);
    wheels.push(spinGroup);
    return steerable ? steerPivot : null;
  };

  const frontSteerPivot = createWheel(0, 0.32, 0.96, true)!;
  createWheel(-0.66, 0.32, -0.78);
  createWheel(0.66, 0.32, -0.78);

  // Pulsing Mint-Green Live-Track Ring underneath the moving auto
  const liveTrackBaseMat = new THREE.MeshBasicMaterial({
    color: 0x00c853,
    transparent: true,
    opacity: 0.0,
    side: THREE.DoubleSide,
    depthWrite: false,
  });
  const liveTrackBaseRing = new THREE.Mesh(
    new THREE.RingGeometry(1.18, 1.38, 40),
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
    new THREE.RingGeometry(1.26, 1.46, 40),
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

/** Builds a Superstar Rajinikanth ("Baashha"-style) 3D Auto Driver with aviator shades, iconic swept hair, beard, shoulder towel & swag pose */
function buildAutoDriver() {
  const driverGroup = new THREE.Group();

  const skinMat = new THREE.MeshStandardMaterial({
    color: 0xcf8d58,
    roughness: 0.54,
  });
  const hairMat = new THREE.MeshStandardMaterial({
    color: 0x16141f,
    roughness: 0.78,
  });
  const saltPepperMat = new THREE.MeshStandardMaterial({
    color: 0x52525b,
    roughness: 0.75,
  });
  const shirtMat = new THREE.MeshStandardMaterial({
    color: 0xdcc08e,
    roughness: 0.62,
  });
  const shirtDarkMat = new THREE.MeshStandardMaterial({
    color: 0xc2a067,
    roughness: 0.68,
  });
  const towelMat = new THREE.MeshStandardMaterial({
    color: 0xb91c1c,
    roughness: 0.76,
  });
  const towelStripeMat = new THREE.MeshStandardMaterial({
    color: 0xfacc15,
    roughness: 0.65,
  });
  const lensMat = new THREE.MeshStandardMaterial({
    color: 0x09090b,
    roughness: 0.08,
    metalness: 0.85,
  });
  const goldMat = new THREE.MeshStandardMaterial({
    color: 0xfacc15,
    roughness: 0.22,
    metalness: 0.78,
  });
  const lanyardMat = new THREE.MeshStandardMaterial({
    color: 0x26043a,
    roughness: 0.5,
  });
  const badgeMat = new THREE.MeshStandardMaterial({
    color: 0x00c853,
    emissive: 0x00c853,
    emissiveIntensity: 0.38,
    roughness: 0.25,
  });
  const beltMat = new THREE.MeshStandardMaterial({
    color: 0x451a03,
    roughness: 0.5,
  });
  const pantsMat = new THREE.MeshStandardMaterial({
    color: 0x1f1630,
    roughness: 0.65,
  });
  const shoeMat = new THREE.MeshStandardMaterial({
    color: 0x18181b,
    roughness: 0.55,
  });
  const soleMat = new THREE.MeshStandardMaterial({
    color: 0xf8fafc,
    roughness: 0.55,
  });
  const smileMat = new THREE.MeshBasicMaterial({ color: 0xffffff });

  const bodyPivot = new THREE.Group();
  bodyPivot.position.y = 0.64;
  driverGroup.add(bodyPivot);

  // Athletic Rounded Torso (khaki auto-driver uniform shirt with popped collar)
  const torso = new THREE.Mesh(
    new THREE.CapsuleGeometry(0.195, 0.3, 8, 16),
    shirtMat,
  );
  torso.scale.set(1.16, 1.0, 0.78);
  torso.position.y = 0.28;
  torso.castShadow = true;
  bodyPivot.add(torso);

  // Open V-chest skin peek + subtle gold chain (classic Superstar swagger!)
  const chestV = new THREE.Mesh(
    new THREE.BoxGeometry(0.085, 0.13, 0.03),
    skinMat,
  );
  chestV.position.set(0, 0.45, 0.142);
  bodyPivot.add(chestV);

  const goldChain = new THREE.Mesh(
    new THREE.TorusGeometry(0.055, 0.008, 6, 14, Math.PI),
    goldMat,
  );
  goldChain.rotation.z = Math.PI;
  goldChain.position.set(0, 0.485, 0.155);
  bodyPivot.add(goldChain);

  // Popped Khaki Collar Flaps
  const collarL = new THREE.Mesh(
    new THREE.BoxGeometry(0.12, 0.085, 0.09),
    shirtDarkMat,
  );
  collarL.position.set(-0.08, 0.53, 0.09);
  collarL.rotation.z = -0.22;
  bodyPivot.add(collarL);

  const collarR = collarL.clone();
  collarR.position.x = 0.08;
  collarR.rotation.z = 0.22;
  bodyPivot.add(collarR);

  // Iconic Baashha Red/Maroon Cotton Towel neatly draped over his left shoulder
  const towelFront = new THREE.Mesh(
    new THREE.BoxGeometry(0.12, 0.34, 0.04),
    towelMat,
  );
  towelFront.position.set(-0.14, 0.34, 0.155);
  towelFront.rotation.z = 0.08;
  towelFront.castShadow = true;
  bodyPivot.add(towelFront);

  const towelTop = new THREE.Mesh(
    new THREE.BoxGeometry(0.125, 0.045, 0.29),
    towelMat,
  );
  towelTop.position.set(-0.145, 0.505, 0.01);
  bodyPivot.add(towelTop);

  const towelBack = new THREE.Mesh(
    new THREE.BoxGeometry(0.12, 0.3, 0.04),
    towelMat,
  );
  towelBack.position.set(-0.14, 0.36, -0.145);
  bodyPivot.add(towelBack);

  const towelBorder = new THREE.Mesh(
    new THREE.BoxGeometry(0.124, 0.032, 0.046),
    towelStripeMat,
  );
  towelBorder.position.set(-0.15, 0.21, 0.156);
  towelBorder.rotation.z = 0.08;
  bodyPivot.add(towelBorder);

  // Glowing Mint Kid-T Verified ID Lanyard Badge on right chest
  const lanyardStrapL = new THREE.Mesh(
    new THREE.BoxGeometry(0.02, 0.19, 0.018),
    lanyardMat,
  );
  lanyardStrapL.position.set(0.035, 0.42, 0.145);
  lanyardStrapL.rotation.z = -0.18;
  bodyPivot.add(lanyardStrapL);

  const badge = new THREE.Mesh(
    new THREE.BoxGeometry(0.09, 0.11, 0.024),
    badgeMat,
  );
  badge.position.set(0.075, 0.3, 0.158);
  bodyPivot.add(badge);

  // Belt & Bold Gold Buckle at Waist
  const belt = new THREE.Mesh(
    new THREE.CylinderGeometry(0.205, 0.205, 0.068, 16),
    beltMat,
  );
  belt.scale.set(1.08, 1, 0.78);
  belt.position.y = 0.06;
  bodyPivot.add(belt);

  const buckle = new THREE.Mesh(
    new THREE.BoxGeometry(0.085, 0.072, 0.032),
    goldMat,
  );
  buckle.position.set(0, 0.06, 0.155);
  bodyPivot.add(buckle);

  // Neck
  const neck = new THREE.Mesh(
    new THREE.CylinderGeometry(0.064, 0.074, 0.11, 12),
    skinMat,
  );
  neck.position.y = 0.55;
  bodyPivot.add(neck);

  // Sculpted Superstar Head Group
  const headGroup = new THREE.Group();
  headGroup.position.y = 0.73;
  bodyPivot.add(headGroup);

  const head = new THREE.Mesh(new THREE.SphereGeometry(0.168, 22, 18), skinMat);
  head.scale.set(0.94, 1.06, 0.96);
  head.castShadow = true;
  headGroup.add(head);

  // Ears
  const earL = new THREE.Mesh(new THREE.SphereGeometry(0.036, 10, 8), skinMat);
  earL.position.set(-0.156, 0.0, 0.0);
  headGroup.add(earL);
  const earR = earL.clone();
  earR.position.x = 0.156;
  headGroup.add(earR);

  // Iconic Swept-Back Wavy Superstar Hair + Salt-and-Pepper Sideburns
  const hairBack = new THREE.Mesh(
    new THREE.SphereGeometry(0.18, 22, 16, 0, Math.PI * 2, 0, Math.PI * 0.62),
    hairMat,
  );
  hairBack.position.set(0, 0.025, -0.02);
  hairBack.rotation.x = -0.22;
  headGroup.add(hairBack);

  // Voluminous swept pompadour wave on top & front-right flick
  const hairWaveMain = new THREE.Mesh(
    new THREE.CapsuleGeometry(0.065, 0.16, 6, 12),
    hairMat,
  );
  hairWaveMain.rotation.z = Math.PI / 2 - 0.18;
  hairWaveMain.rotation.y = 0.2;
  hairWaveMain.position.set(0.02, 0.155, 0.065);
  headGroup.add(hairWaveMain);

  const hairFlick = new THREE.Mesh(
    new THREE.CapsuleGeometry(0.042, 0.1, 6, 10),
    hairMat,
  );
  hairFlick.rotation.z = 0.65;
  hairFlick.position.set(-0.085, 0.145, 0.1);
  headGroup.add(hairFlick);

  // Salt-and-pepper sideburns
  [-0.148, 0.148].forEach((sx) => {
    const sideburn = new THREE.Mesh(
      new THREE.BoxGeometry(0.026, 0.085, 0.045),
      saltPepperMat,
    );
    sideburn.position.set(sx, 0.01, 0.04);
    headGroup.add(sideburn);
  });

  // Signature Cool Glossy Aviator Sunglasses with Metallic Gold Frame!
  const shadesGroup = new THREE.Group();
  shadesGroup.position.set(0, 0.024, 0.152);
  headGroup.add(shadesGroup);

  [-0.062, 0.062].forEach((lx) => {
    const lens = new THREE.Mesh(
      new THREE.BoxGeometry(0.095, 0.062, 0.018),
      lensMat,
    );
    lens.position.set(lx, 0, 0);
    shadesGroup.add(lens);

    const frameTop = new THREE.Mesh(
      new THREE.BoxGeometry(0.104, 0.012, 0.022),
      goldMat,
    );
    frameTop.position.set(lx, 0.032, 0);
    shadesGroup.add(frameTop);

    const temple = new THREE.Mesh(
      new THREE.BoxGeometry(0.012, 0.014, 0.14),
      goldMat,
    );
    temple.position.set(lx < 0 ? -0.118 : 0.118, 0.012, -0.07);
    shadesGroup.add(temple);
  });

  // Aviator gold double-bridge
  const bridgeTop = new THREE.Mesh(
    new THREE.BoxGeometry(0.048, 0.012, 0.02),
    goldMat,
  );
  bridgeTop.position.set(0, 0.03, 0.004);
  shadesGroup.add(bridgeTop);

  const bridgeLow = new THREE.Mesh(
    new THREE.BoxGeometry(0.038, 0.01, 0.02),
    goldMat,
  );
  bridgeLow.position.set(0, 0.008, 0.004);
  shadesGroup.add(bridgeLow);

  // Nose
  const nose = new THREE.Mesh(new THREE.SphereGeometry(0.025, 10, 8), skinMat);
  nose.scale.set(0.85, 1.12, 1.18);
  nose.position.set(0, -0.02, 0.16);
  headGroup.add(nose);

  // Iconic Bold Mustache + Stylish Salt-and-Pepper Beard/Goatee + Confident Grin
  const mustache = new THREE.Mesh(
    new THREE.CapsuleGeometry(0.019, 0.085, 4, 8),
    hairMat,
  );
  mustache.rotation.z = Math.PI / 2;
  mustache.position.set(0, -0.052, 0.156);
  headGroup.add(mustache);

  const beardJaw = new THREE.Mesh(
    new THREE.SphereGeometry(0.155, 18, 12, 0, Math.PI * 2, Math.PI * 0.56, Math.PI * 0.44),
    saltPepperMat,
  );
  beardJaw.scale.set(0.95, 0.92, 0.96);
  beardJaw.position.set(0, -0.022, 0.018);
  headGroup.add(beardJaw);

  const smile = new THREE.Mesh(
    new THREE.TorusGeometry(0.036, 0.009, 6, 14, Math.PI),
    smileMat,
  );
  smile.rotation.z = Math.PI;
  smile.position.set(0, -0.074, 0.152);
  headGroup.add(smile);

  // Articulated Rounded Arms (rolled-up khaki sleeves + muscular forearms + gold watch)
  const buildArm = (side: -1 | 1) => {
    const armPivot = new THREE.Group();
    armPivot.position.set(side * 0.265, 0.45, 0);

    const sleeve = new THREE.Mesh(
      new THREE.CapsuleGeometry(0.068, 0.12, 6, 10),
      shirtMat,
    );
    sleeve.position.y = -0.075;
    sleeve.castShadow = true;
    armPivot.add(sleeve);

    // Rolled sleeve cuff
    const cuff = new THREE.Mesh(
      new THREE.CylinderGeometry(0.072, 0.072, 0.036, 12),
      shirtDarkMat,
    );
    cuff.position.y = -0.145;
    armPivot.add(cuff);

    const forearm = new THREE.Mesh(
      new THREE.CapsuleGeometry(0.052, 0.16, 6, 10),
      skinMat,
    );
    forearm.position.y = -0.255;
    forearm.castShadow = true;
    armPivot.add(forearm);

    if (side === -1) {
      const watch = new THREE.Mesh(
        new THREE.CylinderGeometry(0.058, 0.058, 0.032, 12),
        goldMat,
      );
      watch.position.y = -0.33;
      armPivot.add(watch);
    }

    const hand = new THREE.Mesh(new THREE.SphereGeometry(0.056, 10, 8), skinMat);
    hand.position.y = -0.395;
    hand.castShadow = true;
    armPivot.add(hand);

    bodyPivot.add(armPivot);
    return armPivot;
  };

  const leftArm = buildArm(-1);
  const rightArm = buildArm(1);

  // Articulated Rounded Legs (dark tailored trousers + sleek black shoes with white trim)
  const buildLeg = (side: -1 | 1) => {
    const legPivot = new THREE.Group();
    legPivot.position.set(side * 0.1, 0.02, 0);

    const legMesh = new THREE.Mesh(
      new THREE.CapsuleGeometry(0.074, 0.42, 6, 12),
      pantsMat,
    );
    legMesh.position.y = -0.27;
    legMesh.castShadow = true;
    legPivot.add(legMesh);

    const shoe = new THREE.Mesh(
      new THREE.CapsuleGeometry(0.07, 0.115, 6, 10),
      shoeMat,
    );
    shoe.rotation.x = Math.PI / 2;
    shoe.position.set(0, -0.56, 0.048);
    shoe.castShadow = true;
    legPivot.add(shoe);

    const sole = new THREE.Mesh(
      new THREE.BoxGeometry(0.138, 0.026, 0.225),
      soleMat,
    );
    sole.position.set(0, -0.615, 0.048);
    legPivot.add(sole);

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
    const auto = buildAutoRickshaw();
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

      // Confident Superstar idle stance: slight head swag + periodic cool sunglasses-adjust gesture
      const isStanding = p <= 0.16;
      const shadesPulse = isStanding
        ? Math.pow(Math.max(0, Math.sin(elapsed * 1.1)), 6)
        : 0;
      driver.headGroup.rotation.y = isStanding ? Math.sin(elapsed * 1.2) * 0.16 : 0;
      driver.headGroup.rotation.z = isStanding ? Math.sin(elapsed * 1.6) * 0.05 : 0;

      const seatedLegAngle = -1.25 * boardT;
      driver.leftLeg.rotation.x = lerp(walkSwing, seatedLegAngle, boardT);
      driver.rightLeg.rotation.x = lerp(-walkSwing, seatedLegAngle, boardT);

      const seatedArmAngle = -1.05 * boardT;
      // Left hand rests coolly near waist/hip while standing
      driver.leftArm.rotation.x = lerp(
        isStanding ? -0.18 + idleBreath : -walkSwing * 0.8,
        seatedArmAngle,
        boardT,
      );
      driver.leftArm.rotation.z = isStanding ? 0.22 : 0;
      // Right hand casually adjusts aviator shades with Superstar style!
      driver.rightArm.rotation.x = lerp(
        isStanding ? -0.25 - shadesPulse * 1.55 + idleBreath : walkSwing * 0.8,
        seatedArmAngle,
        boardT,
      );
      driver.rightArm.rotation.z = isStanding ? -0.15 - shadesPulse * 0.28 : 0;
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
