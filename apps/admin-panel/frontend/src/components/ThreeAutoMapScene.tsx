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
  if (p <= 0.32) return 0;
  if (p <= 0.5) {
    // Drive from start (0) to Stop 1 (0.36)
    return lerp(0, 0.36, smoothstep(0.32, 0.5, p));
  }
  if (p <= 0.68) {
    // Stopped at Stop 1 for Student ID Card Scan
    return 0.36;
  }
  if (p <= 0.84) {
    // Cruise along the winding city road past Stop 2
    return lerp(0.36, 0.82, smoothstep(0.68, 0.84, p));
  }
  // Arrive at Destination / School Gate
  return lerp(0.82, 0.985, smoothstep(0.84, 0.97, p));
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

/** Builds a stylized 3D Indian Auto-Rickshaw oriented facing +Z */
function buildAutoRickshaw() {
  const autoGroup = new THREE.Group();

  const greenBodyMat = new THREE.MeshStandardMaterial({
    color: 0x059669,
    roughness: 0.35,
    metalness: 0.15,
  });
  const mintAccentMat = new THREE.MeshStandardMaterial({
    color: 0x00c853,
    roughness: 0.3,
    metalness: 0.1,
  });
  const yellowCanopyMat = new THREE.MeshStandardMaterial({
    color: 0xfacc15,
    roughness: 0.4,
    metalness: 0.08,
  });
  const plumDarkMat = new THREE.MeshStandardMaterial({
    color: 0x26043a,
    roughness: 0.55,
    metalness: 0.2,
  });
  const tireMat = new THREE.MeshStandardMaterial({
    color: 0x18181b,
    roughness: 0.85,
  });
  const rimMat = new THREE.MeshStandardMaterial({
    color: 0xe2e8f0,
    roughness: 0.3,
    metalness: 0.7,
  });
  const glassMat = new THREE.MeshStandardMaterial({
    color: 0xbae6fd,
    roughness: 0.1,
    metalness: 0.2,
    transparent: true,
    opacity: 0.52,
  });
  const headlightMat = new THREE.MeshStandardMaterial({
    color: 0xfef9c3,
    emissive: 0xfef08a,
    emissiveIntensity: 0.15,
    roughness: 0.2,
  });
  const lightConeMat = new THREE.MeshBasicMaterial({
    color: 0xfef08a,
    transparent: true,
    opacity: 0.0,
    depthWrite: false,
    side: THREE.DoubleSide,
  });

  // Body sub-group for subtle engine vibration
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
    new THREE.BoxGeometry(1.41, 0.1, 1.32),
    yellowCanopyMat,
  );
  stripe.position.set(0, 0.64, -0.58);
  chassisGroup.add(stripe);

  // Front tapered nose cowl (emerald green)
  const frontNose = new THREE.Mesh(
    new THREE.BoxGeometry(1.18, 0.66, 0.68),
    greenBodyMat,
  );
  frontNose.position.set(0, 0.76, 0.88);
  frontNose.castShadow = true;
  chassisGroup.add(frontNose);

  // Front yellow fender mudguard over front wheel
  const frontFender = new THREE.Mesh(
    new THREE.BoxGeometry(0.46, 0.18, 0.62),
    yellowCanopyMat,
  );
  frontFender.position.set(0, 0.58, 1.12);
  frontFender.castShadow = true;
  chassisGroup.add(frontFender);

  // Front bumper
  const bumper = new THREE.Mesh(
    new THREE.BoxGeometry(1.26, 0.11, 0.12),
    plumDarkMat,
  );
  bumper.position.set(0, 0.44, 1.24);
  chassisGroup.add(bumper);

  // Side step sills (open cabin entry for driver!)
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

  // Windshield frame & glass
  const windshield = new THREE.Mesh(
    new THREE.BoxGeometry(1.06, 0.56, 0.05),
    glassMat,
  );
  windshield.position.set(0, 1.34, 0.86);
  windshield.rotation.x = -0.18;
  chassisGroup.add(windshield);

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

  // Rear upper back panel
  const rearUpper = new THREE.Mesh(
    new THREE.BoxGeometry(1.32, 0.68, 0.08),
    yellowCanopyMat,
  );
  rearUpper.position.set(0, 1.32, -1.2);
  rearUpper.castShadow = true;
  chassisGroup.add(rearUpper);

  // Warm Yellow Curved Canopy Roof
  const canopyGeom = new THREE.CylinderGeometry(
    0.72,
    0.72,
    2.18,
    18,
    1,
    false,
    0,
    Math.PI,
  );
  canopyGeom.rotateZ(Math.PI / 2);
  canopyGeom.rotateY(Math.PI / 2);
  canopyGeom.scale(1.0, 0.42, 1.0);
  const canopy = new THREE.Mesh(canopyGeom, yellowCanopyMat);
  canopy.position.set(0, 1.62, -0.16);
  canopy.castShadow = true;
  chassisGroup.add(canopy);

  // Mint Kid-T roof sign badge
  const roofSign = new THREE.Mesh(
    new THREE.BoxGeometry(0.56, 0.14, 0.24),
    mintAccentMat,
  );
  roofSign.position.set(0, 1.94, 0.48);
  roofSign.castShadow = true;
  chassisGroup.add(roofSign);

  // Driver seat + backrest
  const driverSeat = new THREE.Mesh(
    new THREE.BoxGeometry(0.46, 0.12, 0.42),
    plumDarkMat,
  );
  driverSeat.position.set(0, 0.56, 0.24);
  chassisGroup.add(driverSeat);

  const driverBack = new THREE.Mesh(
    new THREE.BoxGeometry(0.44, 0.36, 0.1),
    plumDarkMat,
  );
  driverBack.position.set(0, 0.76, 0.05);
  chassisGroup.add(driverBack);

  // Rear passenger bench
  const passengerSeat = new THREE.Mesh(
    new THREE.BoxGeometry(1.16, 0.16, 0.46),
    plumDarkMat,
  );
  passengerSeat.position.set(0, 0.62, -0.78);
  chassisGroup.add(passengerSeat);

  // Steering column + handlebar
  const steeringCol = new THREE.Mesh(
    new THREE.CylinderGeometry(0.035, 0.035, 0.56, 8),
    plumDarkMat,
  );
  steeringCol.position.set(0, 0.78, 0.72);
  steeringCol.rotation.x = 0.22;
  chassisGroup.add(steeringCol);

  const handlebar = new THREE.Mesh(
    new THREE.CylinderGeometry(0.028, 0.028, 0.52, 8),
    plumDarkMat,
  );
  handlebar.rotation.z = Math.PI / 2;
  handlebar.position.set(0, 1.03, 0.68);
  chassisGroup.add(handlebar);

  // Headlights (2 glowing lenses + light cones)
  const headlightL = new THREE.Mesh(
    new THREE.CylinderGeometry(0.11, 0.11, 0.06, 14),
    headlightMat,
  );
  headlightL.rotation.x = Math.PI / 2;
  headlightL.position.set(-0.38, 0.82, 1.23);
  chassisGroup.add(headlightL);

  const headlightR = headlightL.clone();
  headlightR.position.x = 0.38;
  chassisGroup.add(headlightR);

  const coneGeom = new THREE.ConeGeometry(0.75, 2.8, 16, 1, true);
  coneGeom.rotateX(-Math.PI / 2);
  const coneL = new THREE.Mesh(coneGeom, lightConeMat);
  coneL.position.set(-0.38, 0.72, 2.62);
  chassisGroup.add(coneL);

  const coneR = coneL.clone();
  coneR.position.x = 0.38;
  chassisGroup.add(coneR);

  // 3 Spinning Wheels (1 front, 2 rear)
  const wheels: THREE.Group[] = [];
  const createWheel = (x: number, y: number, z: number) => {
    const wGroup = new THREE.Group();
    wGroup.position.set(x, y, z);

    const tire = new THREE.Mesh(
      new THREE.CylinderGeometry(0.32, 0.32, 0.18, 18),
      tireMat,
    );
    tire.rotation.z = Math.PI / 2;
    tire.castShadow = true;
    wGroup.add(tire);

    const rim = new THREE.Mesh(
      new THREE.CylinderGeometry(0.17, 0.17, 0.2, 12),
      rimMat,
    );
    rim.rotation.z = Math.PI / 2;
    wGroup.add(rim);

    // Visible spoke bar so spinning is unmistakable
    const spoke = new THREE.Mesh(
      new THREE.BoxGeometry(0.21, 0.26, 0.05),
      plumDarkMat,
    );
    wGroup.add(spoke);

    autoGroup.add(wGroup);
    wheels.push(wGroup);
  };

  createWheel(0, 0.32, 0.96); // Front wheel
  createWheel(-0.66, 0.32, -0.78); // Rear left
  createWheel(0.66, 0.32, -0.78); // Rear right

  return {
    autoGroup,
    chassisGroup,
    wheels,
    headlightMat,
    lightConeMat,
  };
}

/** Builds a stylized 3D Auto Driver with articulated walking legs & arms */
function buildAutoDriver() {
  const driverGroup = new THREE.Group();

  const skinMat = new THREE.MeshStandardMaterial({
    color: 0xd99b66,
    roughness: 0.6,
  });
  const hairMat = new THREE.MeshStandardMaterial({
    color: 0x1e1b2e,
    roughness: 0.8,
  });
  const shirtMat = new THREE.MeshStandardMaterial({
    color: 0xd6b57c, // Classic auto driver khaki uniform
    roughness: 0.65,
  });
  const badgeMat = new THREE.MeshStandardMaterial({
    color: 0x00c853,
    emissive: 0x00c853,
    emissiveIntensity: 0.25,
  });
  const pantsMat = new THREE.MeshStandardMaterial({
    color: 0x26043a, // Deep plum trousers
    roughness: 0.7,
  });
  const shoeMat = new THREE.MeshStandardMaterial({
    color: 0x18181b,
    roughness: 0.8,
  });

  // Hip/pelvis pivot so we can lower body when seated
  const bodyPivot = new THREE.Group();
  bodyPivot.position.y = 0.62;
  driverGroup.add(bodyPivot);

  // Torso
  const torso = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.48, 0.24), shirtMat);
  torso.position.y = 0.24;
  torso.castShadow = true;
  bodyPivot.add(torso);

  // Kid-T Mint ID Badge on chest
  const badge = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.08, 0.03), badgeMat);
  badge.position.set(0.08, 0.3, 0.13);
  bodyPivot.add(badge);

  // Head
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.17, 16, 14), skinMat);
  head.position.y = 0.64;
  head.castShadow = true;
  bodyPivot.add(head);

  // Hair cap
  const hair = new THREE.Mesh(
    new THREE.SphereGeometry(0.175, 16, 10, 0, Math.PI * 2, 0, Math.PI * 0.56),
    hairMat,
  );
  hair.position.y = 0.66;
  bodyPivot.add(hair);

  // Left Arm (pivoted at shoulder)
  const leftArm = new THREE.Group();
  leftArm.position.set(-0.24, 0.42, 0);
  const leftArmMesh = new THREE.Mesh(
    new THREE.BoxGeometry(0.11, 0.42, 0.11),
    shirtMat,
  );
  leftArmMesh.position.y = -0.18;
  leftArmMesh.castShadow = true;
  leftArm.add(leftArmMesh);
  bodyPivot.add(leftArm);

  // Right Arm (pivoted at shoulder)
  const rightArm = new THREE.Group();
  rightArm.position.set(0.24, 0.42, 0);
  const rightArmMesh = new THREE.Mesh(
    new THREE.BoxGeometry(0.11, 0.42, 0.11),
    shirtMat,
  );
  rightArmMesh.position.y = -0.18;
  rightArmMesh.castShadow = true;
  rightArm.add(rightArmMesh);
  bodyPivot.add(rightArm);

  // Left Leg (pivoted at hip)
  const leftLeg = new THREE.Group();
  leftLeg.position.set(-0.1, 0, 0);
  const leftLegMesh = new THREE.Mesh(
    new THREE.BoxGeometry(0.13, 0.54, 0.14),
    pantsMat,
  );
  leftLegMesh.position.y = -0.27;
  leftLegMesh.castShadow = true;
  leftLeg.add(leftLegMesh);
  const leftShoe = new THREE.Mesh(
    new THREE.BoxGeometry(0.14, 0.09, 0.2),
    shoeMat,
  );
  leftShoe.position.set(0, -0.56, 0.04);
  leftLeg.add(leftShoe);
  bodyPivot.add(leftLeg);

  // Right Leg (pivoted at hip)
  const rightLeg = new THREE.Group();
  rightLeg.position.set(0.1, 0, 0);
  const rightLegMesh = new THREE.Mesh(
    new THREE.BoxGeometry(0.13, 0.54, 0.14),
    pantsMat,
  );
  rightLegMesh.position.y = -0.27;
  rightLegMesh.castShadow = true;
  rightLeg.add(rightLegMesh);
  const rightShoe = new THREE.Mesh(
    new THREE.BoxGeometry(0.14, 0.09, 0.2),
    shoeMat,
  );
  rightShoe.position.set(0, -0.56, 0.04);
  rightLeg.add(rightShoe);
  bodyPivot.add(rightLeg);

  return {
    driverGroup,
    bodyPivot,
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
    new THREE.CylinderGeometry(0.06, 0.03, 1.4, 10),
    stemMat,
  );
  stem.position.y = 0.7;
  pinGroup.add(stem);

  const head = new THREE.Mesh(new THREE.SphereGeometry(0.36, 16, 14), headMat);
  head.position.y = 1.55;
  head.castShadow = true;
  pinGroup.add(head);

  const innerDot = new THREE.Mesh(
    new THREE.SphereGeometry(0.14, 12, 10),
    new THREE.MeshBasicMaterial({ color: 0xffffff }),
  );
  innerDot.position.set(0, 1.55, 0.28);
  pinGroup.add(innerDot);

  const pulseRing = new THREE.Mesh(new THREE.RingGeometry(0.55, 0.82, 28), ringMat);
  pulseRing.rotation.x = -Math.PI / 2;
  pulseRing.position.y = 0.07;
  pinGroup.add(pulseRing);

  return { pinGroup, pulseRing, head };
}

export function ThreeAutoMapScene({
  progress,
  className = '',
}: ThreeAutoMapSceneProps) {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const progressRef = useRef<number>(progress);
  const [webglFailed, setWebglFailed] = useState(false);

  // Keep latest progress in a ref so the RAF loop reads it without recreating WebGL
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

    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(container.clientWidth || 800, container.clientHeight || 540);
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.08;
    container.appendChild(renderer.domElement);

    const scene = new THREE.Scene();

    const camera = new THREE.PerspectiveCamera(
      40,
      (container.clientWidth || 800) / Math.max(1, container.clientHeight || 540),
      0.1,
      200,
    );

    // Lighting — bright, airy Navi studio + sunlit city daylight
    const hemiLight = new THREE.HemisphereLight(0xfaf7fd, 0xd1fae5, 0.95);
    scene.add(hemiLight);

    const dirLight = new THREE.DirectionalLight(0xffffff, 1.35);
    dirLight.position.set(16, 28, 18);
    dirLight.castShadow = true;
    dirLight.shadow.mapSize.width = 1024;
    dirLight.shadow.mapSize.height = 1024;
    dirLight.shadow.camera.near = 2;
    dirLight.shadow.camera.far = 90;
    dirLight.shadow.camera.left = -28;
    dirLight.shadow.camera.right = 45;
    dirLight.shadow.camera.top = 28;
    dirLight.shadow.camera.bottom = -28;
    dirLight.shadow.bias = -0.0005;
    scene.add(dirLight);

    const rimLight = new THREE.DirectionalLight(0xa855f7, 0.35);
    rimLight.position.set(-14, 12, -14);
    scene.add(rimLight);

    // Curved 3D City Map Route (winding CatmullRomCurve3 — NOT a straight line!)
    const routePoints = [
      new THREE.Vector3(0, 0, 0),
      new THREE.Vector3(5.8, 0, -1.0),
      new THREE.Vector3(11.8, 0, -5.8), // Stop 1 area
      new THREE.Vector3(18.5, 0, -4.6),
      new THREE.Vector3(24.2, 0, 2.2), // Stop 2 area
      new THREE.Vector3(31.2, 0, 4.6),
      new THREE.Vector3(37.5, 0, -1.2), // Destination / School Gate
    ];
    const routeCurve = new THREE.CatmullRomCurve3(routePoints, false, 'catmullrom', 0.5);

    // City map group (fades/rises in gently as we transition from hero to map, while staying grounded)
    const cityGroup = new THREE.Group();
    scene.add(cityGroup);

    // Soft pastel ground plane
    const groundMat = new THREE.MeshStandardMaterial({
      color: 0xf7f4fc,
      roughness: 0.92,
      transparent: true,
      opacity: 0.92,
    });
    const ground = new THREE.Mesh(new THREE.PlaneGeometry(110, 80), groundMat);
    ground.rotation.x = -Math.PI / 2;
    ground.position.set(18, -0.02, 0);
    ground.receiveShadow = true;
    cityGroup.add(ground);

    // Subtle map grid overlay
    const grid = new THREE.GridHelper(96, 36, 0xe9d5ff, 0xf1f5f9);
    grid.position.set(18, 0.0, 0);
    cityGroup.add(grid);

    // Asphalt curved road ribbon
    const roadGeom = createRoadRibbonGeometry(routeCurve, 130, 2.7, 0.03);
    const roadMat = new THREE.MeshStandardMaterial({
      color: 0x261d33,
      roughness: 0.85,
      metalness: 0.05,
    });
    const roadMesh = new THREE.Mesh(roadGeom, roadMat);
    roadMesh.receiveShadow = true;
    cityGroup.add(roadMesh);

    // Road curb border (soft lavender-white slightly wider ribbon underneath)
    const curbGeom = createRoadRibbonGeometry(routeCurve, 130, 3.15, 0.015);
    const curbMat = new THREE.MeshStandardMaterial({
      color: 0xe9d5ff,
      roughness: 0.8,
    });
    const curbMesh = new THREE.Mesh(curbGeom, curbMat);
    curbMesh.receiveShadow = true;
    cityGroup.add(curbMesh);

    // Glowing #00C853 Mint Route Line along the curved road
    const routeTubeGeom = new THREE.TubeGeometry(routeCurve, 140, 0.1, 8, false);
    const routeTubeMat = new THREE.MeshStandardMaterial({
      color: 0x00c853,
      emissive: 0x00c853,
      emissiveIntensity: 0.75,
      roughness: 0.2,
    });
    const routeTube = new THREE.Mesh(routeTubeGeom, routeTubeMat);
    routeTube.position.y = 0.07;
    cityGroup.add(routeTube);

    // Dashed lane center markers along curve
    const dashMat = new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.45 });
    const dashGeom = new THREE.BoxGeometry(0.1, 0.01, 0.55);
    for (let i = 2; i < 66; i += 2) {
      const t = i / 68;
      const pt = routeCurve.getPointAt(t);
      const tan = routeCurve.getTangentAt(t);
      const dash = new THREE.Mesh(dashGeom, dashMat);
      dash.position.set(pt.x, 0.045, pt.z);
      dash.lookAt(pt.x + tan.x, 0.045, pt.z + tan.z);
      cityGroup.add(dash);
    }

    // Green park patches & stylized low-poly trees
    const parkMat = new THREE.MeshStandardMaterial({
      color: 0xd1fae5,
      roughness: 0.9,
    });
    const trunkMat = new THREE.MeshStandardMaterial({
      color: 0x78350f,
      roughness: 0.85,
    });
    const foliageMat = new THREE.MeshStandardMaterial({
      color: 0x10b981,
      roughness: 0.7,
    });
    const foliageLightMat = new THREE.MeshStandardMaterial({
      color: 0x34d399,
      roughness: 0.65,
    });

    const parkSpots = [
      { x: 6.5, z: 3.4, r: 2.8 },
      { x: 16.5, z: -0.2, r: 2.6 },
      { x: 25.0, z: -3.5, r: 3.1 },
      { x: 31.8, z: -2.0, r: 2.5 },
    ];
    parkSpots.forEach((p) => {
      const patch = new THREE.Mesh(
        new THREE.CylinderGeometry(p.r, p.r, 0.08, 24),
        parkMat,
      );
      patch.position.set(p.x, 0.02, p.z);
      patch.receiveShadow = true;
      cityGroup.add(patch);

      // Add 2–3 trees on each park patch
      const treeOffsets = [
        [-0.7, -0.5],
        [0.8, 0.3],
        [-0.1, 0.9],
      ];
      treeOffsets.forEach(([ox, oz], idx) => {
        const tree = new THREE.Group();
        tree.position.set(p.x + ox, 0.06, p.z + oz);

        const trunk = new THREE.Mesh(
          new THREE.CylinderGeometry(0.08, 0.11, 0.55, 8),
          trunkMat,
        );
        trunk.position.y = 0.28;
        trunk.castShadow = true;
        tree.add(trunk);

        const crown = new THREE.Mesh(
          new THREE.ConeGeometry(0.42, 0.95, 10),
          idx % 2 === 0 ? foliageMat : foliageLightMat,
        );
        crown.position.y = 0.85;
        crown.castShadow = true;
        tree.add(crown);

        cityGroup.add(tree);
      });
    });

    // Stylized City Building Blocks (safely placed away from the road)
    const buildingPalettes = [0xffffff, 0xf3e8ff, 0xede9fe, 0xe6fbf0];
    const buildingDefs = [
      { x: 4.5, z: -6.2, w: 2.6, h: 3.2, d: 2.4 },
      { x: 8.2, z: -9.5, w: 3.2, h: 4.6, d: 2.8 },
      { x: 13.5, z: -10.5, w: 2.8, h: 3.8, d: 2.6 },
      { x: 12.2, z: 3.8, w: 3.0, h: 3.5, d: 2.5 },
      { x: 19.2, z: -9.8, w: 3.4, h: 4.8, d: 2.6 },
      { x: 19.4, z: 4.8, w: 2.6, h: 3.0, d: 2.4 },
      { x: 24.5, z: 7.4, w: 3.2, h: 4.2, d: 2.8 },
      { x: 29.8, z: 9.2, w: 2.8, h: 3.6, d: 2.4 },
      { x: 30.2, z: -6.8, w: 3.0, h: 4.4, d: 2.8 },
      { x: 35.6, z: 4.6, w: 2.8, h: 3.4, d: 2.4 },
      { x: 41.2, z: -5.4, w: 3.6, h: 4.0, d: 3.0 },
    ];
    const roofTrimMat = new THREE.MeshStandardMaterial({
      color: 0x26043a,
      roughness: 0.6,
    });
    buildingDefs.forEach((b, idx) => {
      const mat = new THREE.MeshStandardMaterial({
        color: buildingPalettes[idx % buildingPalettes.length],
        roughness: 0.65,
      });
      const mesh = new THREE.Mesh(new THREE.BoxGeometry(b.w, b.h, b.d), mat);
      mesh.position.set(b.x, b.h / 2, b.z);
      mesh.castShadow = true;
      mesh.receiveShadow = true;
      cityGroup.add(mesh);

      const roof = new THREE.Mesh(
        new THREE.BoxGeometry(b.w + 0.12, 0.14, b.d + 0.12),
        roofTrimMat,
      );
      roof.position.set(b.x, b.h + 0.07, b.z);
      cityGroup.add(roof);
    });

    // Stop 1 Pin (Maple Residency — at curve t = 0.36)
    const stop1Pt = routeCurve.getPointAt(0.36);
    const stop1Tan = routeCurve.getTangentAt(0.36).normalize();
    const stop1Right = new THREE.Vector3().crossVectors(stop1Tan, new THREE.Vector3(0, 1, 0)).normalize();
    const stop1Pin = buildMapPin(0xf59e0b);
    stop1Pin.pinGroup.position.copy(stop1Pt).addScaledVector(stop1Right, -2.1);
    cityGroup.add(stop1Pin.pinGroup);

    // 3D Holographic Student ID Scan Ring at Stop 1 (illuminates during 0.50 -> 0.68)
    const scanRingMat = new THREE.MeshBasicMaterial({
      color: 0x00c853,
      transparent: true,
      opacity: 0,
      side: THREE.DoubleSide,
    });
    const scanRing = new THREE.Mesh(
      new THREE.RingGeometry(1.4, 1.75, 36),
      scanRingMat,
    );
    scanRing.rotation.x = -Math.PI / 2;
    scanRing.position.set(stop1Pt.x, 0.12, stop1Pt.z);
    cityGroup.add(scanRing);

    // Stop 2 Pin (Parkview Corner — at curve t = 0.68)
    const stop2Pt = routeCurve.getPointAt(0.68);
    const stop2Tan = routeCurve.getTangentAt(0.68).normalize();
    const stop2Right = new THREE.Vector3().crossVectors(stop2Tan, new THREE.Vector3(0, 1, 0)).normalize();
    const stop2Pin = buildMapPin(0x00c853);
    stop2Pin.pinGroup.position.copy(stop2Pt).addScaledVector(stop2Right, 2.1);
    cityGroup.add(stop2Pin.pinGroup);

    // Destination / School Gate Archway + Pin (at curve t = 1.0)
    const destPt = routeCurve.getPointAt(1.0);
    const destTan = routeCurve.getTangentAt(1.0).normalize();
    const gateGroup = new THREE.Group();
    gateGroup.position.copy(destPt);
    gateGroup.lookAt(destPt.clone().add(destTan));

    const gatePillarMat = new THREE.MeshStandardMaterial({
      color: 0x26043a,
      roughness: 0.45,
    });
    const gateArchMat = new THREE.MeshStandardMaterial({
      color: 0x00c853,
      emissive: 0x00c853,
      emissiveIntensity: 0.35,
      roughness: 0.3,
    });
    const pillarL = new THREE.Mesh(new THREE.BoxGeometry(0.35, 3.0, 0.35), gatePillarMat);
    pillarL.position.set(-1.95, 1.5, 0);
    pillarL.castShadow = true;
    gateGroup.add(pillarL);

    const pillarR = pillarL.clone();
    pillarR.position.x = 1.95;
    gateGroup.add(pillarR);

    const crossbar = new THREE.Mesh(new THREE.BoxGeometry(4.4, 0.42, 0.42), gateArchMat);
    crossbar.position.set(0, 3.05, 0);
    crossbar.castShadow = true;
    gateGroup.add(crossbar);

    const destPin = buildMapPin(0x00c853);
    destPin.pinGroup.position.set(2.3, 0, -0.4);
    gateGroup.add(destPin.pinGroup);

    // Celebratory arrival ring at Destination Gate
    const arrivalRingMat = new THREE.MeshBasicMaterial({
      color: 0x00c853,
      transparent: true,
      opacity: 0,
      side: THREE.DoubleSide,
    });
    const arrivalRing = new THREE.Mesh(
      new THREE.RingGeometry(1.5, 1.9, 36),
      arrivalRingMat,
    );
    arrivalRing.rotation.x = -Math.PI / 2;
    arrivalRing.position.set(0, 0.12, -0.6);
    gateGroup.add(arrivalRing);
    cityGroup.add(gateGroup);

    // Build 3D Auto-Rickshaw & attach 3D Auto Driver as child so driver rides with auto
    const auto = buildAutoRickshaw();
    const driver = buildAutoDriver();
    auto.autoGroup.add(driver.driverGroup);
    scene.add(auto.autoGroup);

    // Place Auto at curve start initially
    const startPt = routeCurve.getPointAt(0);
    const startTan = routeCurve.getTangentAt(0).normalize();
    auto.autoGroup.position.copy(startPt);
    auto.autoGroup.lookAt(startPt.clone().add(startTan));

    // Animation state
    let smoothedP = progressRef.current;
    let prevRouteT = getRouteT(smoothedP);
    let wheelAngle = 0;
    let rafId = 0;
    const clock = new THREE.Clock();

    // Reusable vectors to avoid GC churn
    const autoPos = new THREE.Vector3();
    const nextPos = new THREE.Vector3();
    const camPos = new THREE.Vector3();
    const camLook = new THREE.Vector3();

    const animate = () => {
      rafId = requestAnimationFrame(animate);
      const elapsed = clock.getElapsedTime();

      // Smoothly damp scroll progress for cinematic 60fps glide
      const targetP = progressRef.current;
      smoothedP += (targetP - smoothedP) * 0.085;
      const p = clamp(smoothedP, 0, 1);

      // 1. Update Auto position & orientation along the winding 3D curve
      const routeT = getRouteT(p);
      routeCurve.getPointAt(routeT, autoPos);
      routeCurve.getPointAt(Math.min(1, routeT + 0.004), nextPos);
      auto.autoGroup.position.copy(autoPos);
      auto.autoGroup.lookAt(nextPos);

      // Spin 3 wheels proportional to travel distance
      const deltaT = routeT - prevRouteT;
      prevRouteT = routeT;
      wheelAngle += deltaT * 185;
      auto.wheels.forEach((w) => {
        w.rotation.x = wheelAngle;
      });

      // Subtle engine idle vibration once started (p > 0.27)
      const engineRunning = smoothstep(0.27, 0.31, p);
      auto.chassisGroup.position.y =
        engineRunning * Math.sin(elapsed * 28) * 0.012;

      // Headlights ignite as driver boards (0.26 -> 0.32)
      const headlightPower = smoothstep(0.26, 0.32, p);
      auto.headlightMat.emissiveIntensity = lerp(0.15, 2.2, headlightPower);
      auto.lightConeMat.opacity = lerp(0.0, 0.22, headlightPower);

      // 2. Animate 3D Auto Driver:
      // 0.00 -> 0.18: Standing on the LEFT side of the Auto (visible next to parked auto)
      // 0.18 -> 0.28: Walks smoothly toward the Auto cab with swinging legs & arms
      // 0.28 -> 0.32: Steps into driver's seat & grips steering handlebar
      const walkT = smoothstep(0.18, 0.28, p);
      const boardT = smoothstep(0.28, 0.32, p);

      // In Auto local space (+Z = forward along +X world, -X = viewer's LEFT side in front of camera)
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

      // Facing angle:
      // Standing: facing camera/front-ish (-0.35 rad)
      // Walking: facing +X_local toward auto cab (+Math.PI / 2)
      // Seated: facing +Z_local forward (0)
      if (p < 0.18) {
        driver.driverGroup.rotation.y = -0.35;
      } else if (p < 0.28) {
        const turnToAuto = smoothstep(0.18, 0.21, p);
        driver.driverGroup.rotation.y = lerp(-0.35, Math.PI / 2, turnToAuto);
      } else {
        driver.driverGroup.rotation.y = lerp(Math.PI / 2, 0, boardT);
      }

      // Limb animations
      const isWalking = p > 0.18 && p < 0.28;
      const walkSwing = isWalking ? Math.sin(walkT * Math.PI * 6) * 0.7 : 0;
      const idleBreath = p <= 0.18 ? Math.sin(elapsed * 2.4) * 0.04 : 0;

      // Legs swing during walk, then bend forward when seated
      const seatedLegAngle = -1.25 * boardT;
      driver.leftLeg.rotation.x = lerp(walkSwing, seatedLegAngle, boardT);
      driver.rightLeg.rotation.x = lerp(-walkSwing, seatedLegAngle, boardT);

      // Arms: gentle wave while standing, swing while walking, reach forward to handlebar when seated
      const seatedArmAngle = -1.05 * boardT;
      driver.leftArm.rotation.x = lerp(-walkSwing * 0.8, seatedArmAngle, boardT);
      driver.rightArm.rotation.x = lerp(
        p <= 0.18 ? -0.25 + idleBreath : walkSwing * 0.8,
        seatedArmAngle,
        boardT,
      );
      driver.bodyPivot.position.y = lerp(0.62, 0.44, boardT) + Math.abs(walkSwing) * 0.04;

      // 3. Animate Map Pins & Holographic Scan / Arrival Rings
      const pulse = 1 + Math.sin(elapsed * 3.5) * 0.14;
      stop1Pin.pulseRing.scale.set(pulse, pulse, 1);
      stop2Pin.pulseRing.scale.set(pulse, pulse, 1);
      destPin.pulseRing.scale.set(pulse, pulse, 1);

      // Student ID Scan ring at Stop 1 (0.50 -> 0.68)
      const scanActive =
        smoothstep(0.5, 0.54, p) * (1 - smoothstep(0.65, 0.69, p));
      scanRingMat.opacity = scanActive * (0.45 + 0.35 * Math.sin(elapsed * 6));
      const scanScale = 1 + (elapsed * 0.9 % 1) * 0.55;
      scanRing.scale.set(scanScale, scanScale, 1);
      scanRing.position.y = 0.14 + Math.abs(Math.sin(elapsed * 3.2)) * 1.1;

      // Arrival celebratory ring at Destination Gate (0.88 -> 1.00)
      const arrivalActive = smoothstep(0.88, 0.93, p);
      arrivalRingMat.opacity = arrivalActive * (0.4 + 0.3 * Math.sin(elapsed * 5));
      const arrScale = 1 + (elapsed * 0.7 % 1) * 0.6;
      arrivalRing.scale.set(arrScale, arrScale, 1);

      // 4. Smooth Camera Choreography across the 6 phases
      // Phase A (0.00 -> 0.18): Hero 3/4 showcase framing parked Auto + Driver on left
      // Phase B (0.18 -> 0.32): Close boarding view lifting slightly
      // Phase C (0.32 -> 0.50): Glide into Isometric City Map view
      // Phase D (0.50 -> 0.68): Focused Stop 1 ID Card Scan view
      // Phase E (0.68 -> 0.84): Dynamic Isometric Cruise view
      // Phase F (0.84 -> 1.00): Destination / School Gate Arrival view
      const heroOffset = new THREE.Vector3(3.9, 1.9, 4.9);
      const boardOffset = new THREE.Vector3(3.2, 2.6, 5.4);
      const isoDriveOffset = new THREE.Vector3(-5.8, 9.2, 10.6);
      const stop1Offset = new THREE.Vector3(-3.2, 5.4, 6.8);
      const cruiseOffset = new THREE.Vector3(-5.6, 8.6, 10.2);
      const arrivalOffset = new THREE.Vector3(-4.2, 5.2, 7.6);

      const offset = new THREE.Vector3();
      if (p < 0.18) {
        offset.copy(heroOffset);
      } else if (p < 0.32) {
        offset.lerpVectors(heroOffset, boardOffset, smoothstep(0.18, 0.32, p));
      } else if (p < 0.5) {
        offset.lerpVectors(boardOffset, isoDriveOffset, smoothstep(0.32, 0.44, p));
      } else if (p < 0.68) {
        offset.lerpVectors(isoDriveOffset, stop1Offset, smoothstep(0.5, 0.56, p));
      } else if (p < 0.84) {
        offset.lerpVectors(stop1Offset, cruiseOffset, smoothstep(0.68, 0.74, p));
      } else {
        offset.lerpVectors(cruiseOffset, arrivalOffset, smoothstep(0.84, 0.94, p));
      }

      camPos.copy(autoPos).add(offset);
      camera.position.copy(camPos);

      // Look target: centered cleanly between Driver (on left) and Auto (on right) in hero
      const heroLookShift = new THREE.Vector3(0.1, 0.9, 0.72);
      const mapLookShift = new THREE.Vector3(1.1, 0.45, -0.3);
      const lookMix = smoothstep(0.28, 0.42, p);
      camLook
        .copy(autoPos)
        .add(heroLookShift.clone().lerp(mapLookShift, lookMix));
      camera.lookAt(camLook);

      renderer.render(scene, camera);
    };

    animate();

    // Responsive ResizeObserver
    const resizeObserver = new ResizeObserver((entries) => {
      for (const entry of entries) {
        const { width, height } = entry.contentRect;
        if (width > 0 && height > 0) {
          camera.aspect = width / height;
          camera.updateProjectionMatrix();
          renderer.setSize(width, height);
        }
      }
    });
    resizeObserver.observe(container);

    // Clean WebGL disposal on unmount
    return () => {
      cancelAnimationFrame(rafId);
      resizeObserver.disconnect();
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
          Your browser does not have WebGL enabled. You can still scroll through
          all 6 ride stages below to explore the complete Kid T journey.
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
