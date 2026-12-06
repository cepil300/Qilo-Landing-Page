import { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { RectAreaLightUniformsLib } from 'three/addons/lights/RectAreaLightUniformsLib.js';
import { FinishOption, QILO_SECTIONS } from '../data/qiloSections';
import {
  drawQiloScreen,
  hasScreenScreenshot,
  subscribeScreenAssets,
} from '../lib/qiloScreenTexture';
import { isWebDesktopViewport } from '../lib/viewport';

interface QiloTerminalCanvasProps {
  activeSection: number;
  activeFinish: FinishOption;
  reducedMotion: boolean;
  embedded?: boolean;
}

const _targetColor = new THREE.Color();

function createRoundedRectShape(w: number, h: number, r: number): THREE.Shape {
  const shape = new THREE.Shape();
  const hw = w / 2;
  const hh = h / 2;
  shape.moveTo(-hw + r, -hh);
  shape.lineTo(hw - r, -hh);
  shape.quadraticCurveTo(hw, -hh, hw, -hh + r);
  shape.lineTo(hw, hh - r);
  shape.quadraticCurveTo(hw, hh, hw - r, hh);
  shape.lineTo(-hw + r, hh);
  shape.quadraticCurveTo(-hw, hh, -hw, hh - r);
  shape.lineTo(-hw, -hh + r);
  shape.quadraticCurveTo(-hw, -hh, -hw + r, -hh);
  return shape;
}

function createRoundedFrameShape(
  outerW: number,
  outerH: number,
  outerR: number,
  innerW: number,
  innerH: number,
  innerR: number
): THREE.Shape {
  const outer = createRoundedRectShape(outerW, outerH, outerR);
  const hole = new THREE.Path();
  const hw = innerW / 2;
  const hh = innerH / 2;
  hole.moveTo(-hw + innerR, -hh);
  hole.lineTo(hw - innerR, -hh);
  hole.quadraticCurveTo(hw, -hh, hw, -hh + innerR);
  hole.lineTo(hw, hh - innerR);
  hole.quadraticCurveTo(hw, hh, hw - innerR, hh);
  hole.lineTo(-hw + innerR, hh);
  hole.quadraticCurveTo(-hw, hh, -hw, hh - innerR);
  hole.lineTo(-hw, -hh + innerR);
  hole.quadraticCurveTo(-hw, -hh, -hw + innerR, -hh);
  outer.holes.push(hole);
  return outer;
}

function createRoundedScreenGeometry(w: number, h: number, r: number): THREE.ShapeGeometry {
  const shape = createRoundedRectShape(w, h, r);
  const geo = new THREE.ShapeGeometry(shape, 16);
  const pos = geo.attributes.position;
  const uvs = new Float32Array(pos.count * 2);
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const y = pos.getY(i);
    uvs[i * 2] = (x + w / 2) / w;
    uvs[i * 2 + 1] = (y + h / 2) / h;
  }
  geo.setAttribute('uv', new THREE.BufferAttribute(uvs, 2));
  return geo;
}

export default function QiloTerminalCanvas({
  activeSection,
  activeFinish,
  reducedMotion,
  embedded = false,
}: QiloTerminalCanvasProps) {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const [contextLost, setContextLost] = useState(false);

  const stateRef = useRef({
    activeSection,
    activeFinish,
    reducedMotion,
    embedded,
  });
  stateRef.current = { activeSection, activeFinish, reducedMotion, embedded };

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    // Software WebGL guard
    const isSoftwareGl = (() => {
      try {
        const probe = document.createElement('canvas').getContext('webgl2');
        if (!probe) return true;
        const ext = probe.getExtension('WEBGL_debug_renderer_info');
        const param = ext ? ext.UNMASKED_RENDERER_WEBGL : probe.RENDERER;
        const gpu = String(probe.getParameter(param));
        probe.getExtension('WEBGL_lose_context')?.loseContext();
        return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
      } catch {
        return true;
      }
    })();

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({
        antialias: !isSoftwareGl,
        alpha: true,
        powerPreference: 'high-performance',
      });
    } catch {
      setContextLost(true);
      return;
    }

    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.18;
    renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 2));
    renderer.shadowMap.enabled = !isSoftwareGl;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.setSize(
      container.clientWidth || window.innerWidth,
      container.clientHeight || window.innerHeight
    );

    const canvasEl = renderer.domElement;
    canvasEl.style.display = 'block';
    canvasEl.style.width = '100%';
    canvasEl.style.height = '100%';
    canvasEl.style.touchAction = embedded ? 'none' : 'pan-y';
    container.appendChild(canvasEl);

    const onContextLost = (e: Event) => {
      e.preventDefault();
      setContextLost(true);
    };
    const onContextRestored = () => {
      setContextLost(false);
    };
    canvasEl.addEventListener('webglcontextlost', onContextLost);
    canvasEl.addEventListener('webglcontextrestored', onContextRestored);

    const scene = new THREE.Scene();

    const width = container.clientWidth || window.innerWidth;
    const height = container.clientHeight || window.innerHeight;
    const camera = new THREE.PerspectiveCamera(34, width / height, 0.1, 40);
    camera.position.set(0, embedded ? 0 : 0.16, 7.4);
    camera.lookAt(0, 0, 0);

    // Studio reflection environment
    const pmremGenerator = new THREE.PMREMGenerator(renderer);
    const envTexture = pmremGenerator.fromScene(new RoomEnvironment(), 0.04).texture;
    scene.environment = envTexture;
    pmremGenerator.dispose();

    // 3-Point Studio Lighting Rig
    const hemiLight = new THREE.HemisphereLight(0xffffff, 0xcbd5e1, 1.0);
    scene.add(hemiLight);

    const keyLight = new THREE.DirectionalLight(0xfffbeb, 2.4);
    keyLight.position.set(4.5, 6.2, 5.5);
    if (!isSoftwareGl) {
      keyLight.castShadow = true;
      keyLight.shadow.mapSize.set(1024, 1024);
      keyLight.shadow.bias = -0.0005;
      keyLight.shadow.normalBias = 0.02;
    }
    scene.add(keyLight);

    const rimLight = new THREE.DirectionalLight(0x1ce388, 1.1);
    rimLight.position.set(-5.0, 2.5, -4.5);
    scene.add(rimLight);

    const fillLight = new THREE.DirectionalLight(0x93c5fd, 0.9);
    fillLight.position.set(-4.0, -2.0, 4.0);
    scene.add(fillLight);

    if (!isSoftwareGl) {
      RectAreaLightUniformsLib.init();
      const softbox = new THREE.RectAreaLight(0xffffff, 1.35, 4.0, 2.2);
      softbox.position.set(4.8, 5.0, 2.0);
      softbox.lookAt(0, 0, 0);
      scene.add(softbox);
    }

    // Track geometries, materials, textures for disposal
    const geometries: THREE.BufferGeometry[] = [];
    const materials: THREE.Material[] = [];
    const textures: THREE.Texture[] = [];
    const trackGeo = <T extends THREE.BufferGeometry>(g: T): T => {
      geometries.push(g);
      return g;
    };
    const trackMat = <T extends THREE.Material>(m: T): T => {
      materials.push(m);
      return m;
    };

    // Composite 12-part Procedural Samsung Galaxy S26 Ultra Group
    const phoneRoot = new THREE.Group();
    scene.add(phoneRoot);

    const initialPose = (QILO_SECTIONS[stateRef.current.activeSection] ?? QILO_SECTIONS[0]).pose;
    if (embedded) {
      phoneRoot.position.set(0, 0, 0);
      phoneRoot.rotation.set(
        initialPose.rotX * 0.5,
        initialPose.rotY * 0.5,
        initialPose.rotZ * 0.5
      );
      phoneRoot.scale.setScalar(0.92);
    } else {
      const isNarrow = !isWebDesktopViewport(width, height);
      const isExtraNarrow = width < 640;
      const worldH = 2 * 7.4 * Math.tan(THREE.MathUtils.degToRad(17));
      const worldW = worldH * (width / Math.max(height, 1));
      const stageWidthPx = Math.min(width, 1520) - (width >= 1024 ? 128 : 80);
      const colWorldX = ((stageWidthPx * 0.25) / Math.max(width, 1)) * worldW;
      const signX = initialPose.x >= 0 ? 1 : -1;
      const desktopScaleFactor = width < 1024 ? 0.84 : 1;
      const initialMobileScale = isExtraNarrow
        ? Math.min(Math.max(initialPose.scale * 0.35, 0.36), 0.41)
        : Math.min(Math.max(initialPose.scale * 0.45, 0.44), 0.51);
      phoneRoot.position.set(
        isNarrow ? 0 : signX * colWorldX,
        isNarrow ? (isExtraNarrow ? 0.92 : 0.76) : initialPose.y,
        0
      );
      phoneRoot.rotation.set(initialPose.rotX, initialPose.rotY, initialPose.rotZ);
      phoneRoot.scale.setScalar(
        isNarrow ? initialMobileScale : initialPose.scale * desktopScaleFactor
      );
    }

    // 1. Brushed Titanium Armor Chassis (Galaxy S26 Ultra crisp low-radius silhouette)
    const titaniumShape = createRoundedRectShape(1.8, 3.86, 0.12);
    const titaniumGeo = trackGeo(
      new THREE.ExtrudeGeometry(titaniumShape, {
        depth: 0.16,
        bevelEnabled: true,
        bevelThickness: 0.014,
        bevelSize: 0.014,
        bevelSegments: 4,
      })
    );
    titaniumGeo.center();
    const titaniumMat = trackMat(
      new THREE.MeshPhysicalMaterial({
        color: 0x3b4048,
        metalness: 0.9,
        roughness: 0.24,
        anisotropy: 0.78,
      })
    );
    const titaniumMesh = new THREE.Mesh(titaniumGeo, titaniumMat);
    titaniumMesh.castShadow = !isSoftwareGl;
    titaniumMesh.receiveShadow = !isSoftwareGl;
    phoneRoot.add(titaniumMesh);

    // 2. Slim Protective Qi2 Bumper Rim (tracks active Qilo finish swatches)
    const bumperShape = createRoundedFrameShape(1.87, 3.93, 0.15, 1.78, 3.84, 0.115);
    const bumperGeo = trackGeo(
      new THREE.ExtrudeGeometry(bumperShape, {
        depth: 0.13,
        bevelEnabled: true,
        bevelThickness: 0.012,
        bevelSize: 0.012,
        bevelSegments: 3,
      })
    );
    bumperGeo.center();
    const bumperMat = trackMat(
      new THREE.MeshStandardMaterial({
        color: new THREE.Color(stateRef.current.activeFinish.hex),
        metalness: 0.24,
        roughness: 0.36,
      })
    );
    const bumperMesh = new THREE.Mesh(bumperGeo, bumperMat);
    bumperMesh.castShadow = !isSoftwareGl;
    phoneRoot.add(bumperMesh);

    // 3. Front Gorilla Armor Ultra-Thin Symmetrical Bezel
    const bezelShape = createRoundedRectShape(1.74, 3.8, 0.095);
    const bezelGeo = trackGeo(
      new THREE.ExtrudeGeometry(bezelShape, {
        depth: 0.012,
        bevelEnabled: true,
        bevelThickness: 0.004,
        bevelSize: 0.004,
        bevelSegments: 2,
      })
    );
    bezelGeo.center();
    const bezelMat = trackMat(
      new THREE.MeshStandardMaterial({
        color: 0x050608,
        metalness: 0.2,
        roughness: 0.1,
      })
    );
    const bezelMesh = new THREE.Mesh(bezelGeo, bezelMat);
    bezelMesh.position.z = 0.095;
    phoneRoot.add(bezelMesh);

    // 4. Edge-to-Edge Dynamic AMOLED 2X Display (512x1138 matching 1220x2712 screenshots)
    const screenCanvas = document.createElement('canvas');
    screenCanvas.width = 512;
    screenCanvas.height = 1138;
    const screenCtx = screenCanvas.getContext('2d')!;
    drawQiloScreen(
      screenCtx,
      512,
      1138,
      stateRef.current.activeSection,
      stateRef.current.activeFinish.hex,
      0
    );

    const screenTexture = new THREE.CanvasTexture(screenCanvas);
    screenTexture.colorSpace = THREE.SRGBColorSpace;
    screenTexture.anisotropy = renderer.capabilities.getMaxAnisotropy();
    textures.push(screenTexture);

    const screenGeo = trackGeo(createRoundedScreenGeometry(1.68, 3.73, 0.075));
    const screenMat = trackMat(
      new THREE.MeshBasicMaterial({
        map: screenTexture,
        toneMapped: false,
        polygonOffset: true,
        polygonOffsetFactor: -1,
        polygonOffsetUnits: -1,
      })
    );
    const screenMesh = new THREE.Mesh(screenGeo, screenMat);
    screenMesh.position.set(0, 0, 0.107);
    phoneRoot.add(screenMesh);

    // 5. Centered Infinity-O Punch-Hole Front Camera + Upper Bezel Earpiece Slit
    const darkHoleMat = trackMat(
      new THREE.MeshStandardMaterial({
        color: 0x020304,
        roughness: 0.08,
        metalness: 0.1,
      })
    );
    const sapphireLensMat = trackMat(
      new THREE.MeshPhysicalMaterial({
        color: 0x0c1b36,
        metalness: 0.18,
        roughness: 0.04,
        clearcoat: 1.0,
      })
    );

    const punchBezelGeo = trackGeo(new THREE.CylinderGeometry(0.032, 0.032, 0.004, 24));
    punchBezelGeo.rotateX(Math.PI / 2);
    const punchBezelMesh = new THREE.Mesh(punchBezelGeo, darkHoleMat);
    punchBezelMesh.position.set(0, 1.77, 0.109);
    phoneRoot.add(punchBezelMesh);

    const frontLensGeo = trackGeo(new THREE.CylinderGeometry(0.02, 0.02, 0.005, 20));
    frontLensGeo.rotateX(Math.PI / 2);
    const frontLensMesh = new THREE.Mesh(frontLensGeo, sapphireLensMat);
    frontLensMesh.position.set(0, 1.77, 0.111);
    phoneRoot.add(frontLensMesh);

    const speakerSlitGeo = trackGeo(new THREE.BoxGeometry(0.28, 0.012, 0.004));
    const speakerSlitMesh = new THREE.Mesh(speakerSlitGeo, darkHoleMat);
    speakerSlitMesh.position.set(0, 1.875, 0.108);
    phoneRoot.add(speakerSlitMesh);

    // 6. Frosted Matte Gorilla Armor Back Glass
    const backGlassGeo = trackGeo(createRoundedScreenGeometry(1.74, 3.8, 0.095));
    backGlassGeo.rotateY(Math.PI);
    const backGlassMat = trackMat(
      new THREE.MeshStandardMaterial({
        color: 0x181b21,
        metalness: 0.18,
        roughness: 0.4,
      })
    );
    const backGlassMesh = new THREE.Mesh(backGlassGeo, backGlassMat);
    backGlassMesh.position.set(0, 0, -0.096);
    phoneRoot.add(backGlassMesh);

    // 7. Qi2 Magnetic Ring & Alignment Bar on Rear Glass (accented by selected finish)
    const accentGlowMat = trackMat(
      new THREE.MeshStandardMaterial({
        color: new THREE.Color(stateRef.current.activeFinish.hex),
        emissive: new THREE.Color(stateRef.current.activeFinish.hex),
        emissiveIntensity: 0.36,
        metalness: 0.4,
        roughness: 0.3,
      })
    );
    const qi2RingGeo = trackGeo(new THREE.TorusGeometry(0.41, 0.018, 12, 48));
    const qi2RingMesh = new THREE.Mesh(qi2RingGeo, accentGlowMat);
    qi2RingMesh.position.set(0, -0.14, -0.1);
    phoneRoot.add(qi2RingMesh);

    const qi2BarGeo = trackGeo(new THREE.BoxGeometry(0.042, 0.15, 0.008));
    const qi2BarMesh = new THREE.Mesh(qi2BarGeo, accentGlowMat);
    qi2BarMesh.position.set(0, -0.69, -0.1);
    phoneRoot.add(qi2BarMesh);

    // 8. Galaxy S26 Ultra Signature Vertical Camera Pill Plinth (top-left of rear face -> +X)
    const islandShape = createRoundedRectShape(0.4, 1.18, 0.19);
    const islandGeo = trackGeo(
      new THREE.ExtrudeGeometry(islandShape, {
        depth: 0.014,
        bevelEnabled: true,
        bevelThickness: 0.008,
        bevelSize: 0.008,
        bevelSegments: 3,
      })
    );
    islandGeo.center();
    const islandMat = trackMat(
      new THREE.MeshPhysicalMaterial({
        color: 0x22262f,
        metalness: 0.52,
        roughness: 0.26,
        clearcoat: 0.55,
      })
    );
    const islandMesh = new THREE.Mesh(islandGeo, islandMat);
    islandMesh.position.set(0.47, 1.03, -0.108);
    phoneRoot.add(islandMesh);

    // 9. Three Main Vertical Lenses (Ultra-Wide, 200MP Main, 5x Periscope Prism)
    const mainCamYs = [1.42, 1.03, 0.64];
    const camRingDarkMat = trackMat(
      new THREE.MeshPhysicalMaterial({
        color: 0x161920,
        metalness: 0.72,
        roughness: 0.22,
        clearcoat: 0.4,
      })
    );
    const outerRingGeo = trackGeo(new THREE.CylinderGeometry(0.142, 0.152, 0.04, 32));
    outerRingGeo.rotateX(Math.PI / 2);
    const rimChamferGeo = trackGeo(new THREE.TorusGeometry(0.132, 0.008, 10, 32));
    const innerBarrelGeo = trackGeo(new THREE.CylinderGeometry(0.114, 0.114, 0.044, 28));
    innerBarrelGeo.rotateX(Math.PI / 2);
    const rearOpticGeo = trackGeo(new THREE.CylinderGeometry(0.068, 0.068, 0.048, 24));
    rearOpticGeo.rotateX(Math.PI / 2);
    const periscopeOpticGeo = trackGeo(new THREE.BoxGeometry(0.092, 0.068, 0.048));

    mainCamYs.forEach((ly, idx) => {
      const lx = 0.47;
      const ring = new THREE.Mesh(outerRingGeo, camRingDarkMat);
      ring.position.set(lx, ly, -0.132);
      phoneRoot.add(ring);

      const chamfer = new THREE.Mesh(rimChamferGeo, titaniumMat);
      chamfer.position.set(lx, ly, -0.151);
      phoneRoot.add(chamfer);

      const barrel = new THREE.Mesh(innerBarrelGeo, bezelMat);
      barrel.position.set(lx, ly, -0.134);
      phoneRoot.add(barrel);

      const optic = new THREE.Mesh(
        idx === 2 ? periscopeOpticGeo : rearOpticGeo,
        sapphireLensMat
      );
      optic.position.set(lx, ly, -0.136);
      phoneRoot.add(optic);
    });

    // 10. Secondary Column: Laser AF Sensor, Dual-Tone Flash & 3x Telephoto Lens
    const afRingGeo = trackGeo(new THREE.CylinderGeometry(0.068, 0.072, 0.022, 24));
    afRingGeo.rotateX(Math.PI / 2);
    const afRingMesh = new THREE.Mesh(afRingGeo, camRingDarkMat);
    afRingMesh.position.set(0.14, 1.4, -0.108);
    phoneRoot.add(afRingMesh);

    const afCoreGeo = trackGeo(new THREE.CylinderGeometry(0.042, 0.042, 0.026, 20));
    afCoreGeo.rotateX(Math.PI / 2);
    const afCoreMesh = new THREE.Mesh(afCoreGeo, darkHoleMat);
    afCoreMesh.position.set(0.14, 1.4, -0.11);
    phoneRoot.add(afCoreMesh);

    const flashGeo = trackGeo(new THREE.CylinderGeometry(0.044, 0.044, 0.014, 20));
    flashGeo.rotateX(Math.PI / 2);
    const flashMat = trackMat(
      new THREE.MeshStandardMaterial({
        color: 0xfef3c7,
        emissive: 0xfde68a,
        emissiveIntensity: 0.32,
        roughness: 0.16,
      })
    );
    const flashMesh = new THREE.Mesh(flashGeo, flashMat);
    flashMesh.position.set(0.14, 1.19, -0.104);
    phoneRoot.add(flashMesh);

    const teleOuterGeo = trackGeo(new THREE.CylinderGeometry(0.102, 0.108, 0.032, 28));
    teleOuterGeo.rotateX(Math.PI / 2);
    const teleOuterMesh = new THREE.Mesh(teleOuterGeo, camRingDarkMat);
    teleOuterMesh.position.set(0.14, 0.96, -0.114);
    phoneRoot.add(teleOuterMesh);

    const teleChamferGeo = trackGeo(new THREE.TorusGeometry(0.092, 0.006, 10, 28));
    const teleChamferMesh = new THREE.Mesh(teleChamferGeo, titaniumMat);
    teleChamferMesh.position.set(0.14, 0.96, -0.129);
    phoneRoot.add(teleChamferMesh);

    const teleOpticGeo = trackGeo(new THREE.CylinderGeometry(0.052, 0.052, 0.036, 22));
    teleOpticGeo.rotateX(Math.PI / 2);
    const teleOpticMesh = new THREE.Mesh(teleOpticGeo, sapphireLensMat);
    teleOpticMesh.position.set(0.14, 0.96, -0.116);
    phoneRoot.add(teleOpticMesh);

    // 11. Authentic Samsung Right-Rail Controls (Volume Rocker + Power Key)
    const makeSidePill = (heightLen: number, mat: THREE.Material) => {
      const geo = trackGeo(new THREE.CapsuleGeometry(0.02, heightLen, 6, 12));
      return new THREE.Mesh(geo, mat);
    };

    const volumeRocker = makeSidePill(0.42, titaniumMat);
    volumeRocker.position.set(0.935, 0.62, 0);
    phoneRoot.add(volumeRocker);

    const powerKey = makeSidePill(0.22, titaniumMat);
    powerKey.position.set(0.935, 0.12, 0);
    phoneRoot.add(powerKey);

    // 12. Bottom Edge: Integrated S-Pen Clicker Cap, USB-C Port & Speaker Grille
    const spenShape = createRoundedRectShape(0.135, 0.072, 0.03);
    const spenGeo = trackGeo(
      new THREE.ExtrudeGeometry(spenShape, {
        depth: 0.016,
        bevelEnabled: true,
        bevelThickness: 0.004,
        bevelSize: 0.004,
        bevelSegments: 2,
      })
    );
    spenGeo.center();
    spenGeo.rotateX(Math.PI / 2);
    const spenMesh = new THREE.Mesh(spenGeo, accentGlowMat);
    spenMesh.position.set(-0.6, -1.972, 0);
    phoneRoot.add(spenMesh);

    const usbcShape = createRoundedRectShape(0.22, 0.06, 0.028);
    const usbcGeo = trackGeo(new THREE.ShapeGeometry(usbcShape));
    usbcGeo.rotateX(Math.PI / 2);
    const usbcMesh = new THREE.Mesh(usbcGeo, darkHoleMat);
    usbcMesh.position.set(0, -1.973, 0);
    phoneRoot.add(usbcMesh);

    const speakerSlotShape = createRoundedRectShape(0.28, 0.032, 0.014);
    const speakerSlotGeo = trackGeo(new THREE.ShapeGeometry(speakerSlotShape));
    speakerSlotGeo.rotateX(Math.PI / 2);
    const speakerSlotMesh = new THREE.Mesh(speakerSlotGeo, darkHoleMat);
    speakerSlotMesh.position.set(0.42, -1.973, 0);
    phoneRoot.add(speakerSlotMesh);

    // Pre-compile shaders on hardware GPUs
    if (!isSoftwareGl) {
      renderer.compile(scene, camera);
    }

    // Pointer Drag-to-Inspect Interaction
    let isDragging = false;
    let prevPointerX = 0;
    let prevPointerY = 0;
    let userDragRotX = 0;
    let userDragRotY = 0;

    const handlePointerDown = (e: PointerEvent) => {
      isDragging = true;
      prevPointerX = e.clientX;
      prevPointerY = e.clientY;
      try {
        canvasEl.setPointerCapture(e.pointerId);
      } catch {
        // Ignore if pointer capture is unsupported
      }
    };
    const handlePointerMove = (e: PointerEvent) => {
      if (!isDragging) return;
      const dx = e.clientX - prevPointerX;
      const dy = e.clientY - prevPointerY;
      prevPointerX = e.clientX;
      prevPointerY = e.clientY;
      userDragRotY = THREE.MathUtils.clamp(userDragRotY + dx * 0.01, -3.14, 3.14);
      userDragRotX = THREE.MathUtils.clamp(userDragRotX + dy * 0.0075, -0.75, 0.75);
    };
    const handlePointerUp = (e: PointerEvent) => {
      isDragging = false;
      try {
        if (canvasEl.hasPointerCapture(e.pointerId)) {
          canvasEl.releasePointerCapture(e.pointerId);
        }
      } catch {
        // Ignore if pointer capture is unsupported
      }
    };

    canvasEl.addEventListener('pointerdown', handlePointerDown);
    window.addEventListener('pointermove', handlePointerMove);
    window.addEventListener('pointerup', handlePointerUp);
    window.addEventListener('pointercancel', handlePointerUp);

    // Resize listener (handles both window resize & embedded container layout changes)
    const handleResize = () => {
      if (!container) return;
      const w = container.clientWidth || window.innerWidth;
      const h = container.clientHeight || window.innerHeight;
      if (w === 0 || h === 0) return;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    };
    window.addEventListener('resize', handleResize);
    const resizeObserver =
      typeof ResizeObserver !== 'undefined' ? new ResizeObserver(handleResize) : null;
    resizeObserver?.observe(container);

    // Animation loop
    const clock = new THREE.Clock();
    let frameId = 0;
    let lastScreenDrawTime = -1;
    let lastRenderedSection = -1;
    let lastRenderedFinish = '';
    let screenAssetDirty = false;
    const unsubscribeAssets = subscribeScreenAssets(() => {
      screenAssetDirty = true;
    });

    function afterDraw(cb: () => void) {
      const gl = renderer.getContext() as WebGL2RenderingContext;
      const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
      gl.flush();
      const poll = () => {
        const status = sync && gl.getSyncParameter(sync, gl.SYNC_STATUS);
        if (status === gl.UNSIGNALED) {
          frameId = window.setTimeout(poll, 5);
        } else {
          if (sync) gl.deleteSync(sync);
          frameId = window.setTimeout(cb, 80);
        }
      };
      frameId = window.setTimeout(poll, 5);
    }

    function tick() {
      const delta = Math.min(clock.getDelta(), 0.08);
      const elapsed = clock.getElapsedTime();
      const {
        activeSection: secIdx,
        activeFinish: finish,
        reducedMotion: reduced,
        embedded: isEmbedded,
      } = stateRef.current;

      const section = QILO_SECTIONS[secIdx] ?? QILO_SECTIONS[0];
      const w = container?.clientWidth || window.innerWidth;
      const h = container?.clientHeight || window.innerHeight;

      let targetX = 0;
      let targetY = reduced ? 0 : Math.sin(elapsed * 1.4) * 0.025;
      let targetScale = 0.92;
      let baseRotX = section.pose.rotX * 0.5;
      let baseRotY = section.pose.rotY * 0.5;
      let baseRotZ = section.pose.rotZ * 0.5;

      if (!isEmbedded) {
        const mobile = !isWebDesktopViewport(w, h);
        const extraNarrow = w < 640;

        const worldH = 2 * 7.4 * Math.tan(THREE.MathUtils.degToRad(17));
        const worldW = worldH * (w / Math.max(h, 1));
        const stageWidthPx = Math.min(w, 1520) - (w >= 1024 ? 128 : 80);
        const colWorldX = ((stageWidthPx * 0.25) / Math.max(w, 1)) * worldW;
        const signX = section.pose.x >= 0 ? 1 : -1;
        const desktopScaleFactor = w < 1024 ? 0.84 : 1;

        const mobileScale = extraNarrow
          ? Math.min(Math.max(section.pose.scale * 0.35, 0.36), 0.41)
          : Math.min(Math.max(section.pose.scale * 0.45, 0.44), 0.51);

        targetX = mobile ? 0 : signX * colWorldX;
        targetY = mobile
          ? (extraNarrow ? 0.92 : 0.76) + (reduced ? 0 : Math.sin(elapsed * 1.4) * 0.018)
          : section.pose.y + (reduced ? 0 : Math.sin(elapsed * 1.4) * 0.03);
        targetScale = mobile ? mobileScale : section.pose.scale * desktopScaleFactor;
        baseRotX = section.pose.rotX;
        baseRotY = section.pose.rotY;
        baseRotZ = section.pose.rotZ;
      }

      // Gently spring back user drag when released
      if (!isDragging) {
        userDragRotX = THREE.MathUtils.damp(userDragRotX, 0, 3.2, delta);
        userDragRotY = THREE.MathUtils.damp(userDragRotY, 0, 3.2, delta);
      }

      const targetRotX = baseRotX + userDragRotX;
      const targetRotY =
        baseRotY + userDragRotY + (reduced ? 0 : Math.sin(elapsed * 0.7) * 0.04);
      const targetRotZ = baseRotZ;

      const dampSpeed = reduced ? 18 : 5.5;
      phoneRoot.position.x = THREE.MathUtils.damp(phoneRoot.position.x, targetX, dampSpeed, delta);
      phoneRoot.position.y = THREE.MathUtils.damp(phoneRoot.position.y, targetY, dampSpeed, delta);
      phoneRoot.rotation.x = THREE.MathUtils.damp(phoneRoot.rotation.x, targetRotX, dampSpeed, delta);
      phoneRoot.rotation.y = THREE.MathUtils.damp(phoneRoot.rotation.y, targetRotY, dampSpeed, delta);
      phoneRoot.rotation.z = THREE.MathUtils.damp(phoneRoot.rotation.z, targetRotZ, dampSpeed, delta);

      const nextScale = THREE.MathUtils.damp(phoneRoot.scale.x, targetScale, dampSpeed, delta);
      phoneRoot.scale.setScalar(nextScale);

      // Smoothly transition finish color on Qi2 bumper, S-Pen cap, Qi2 back ring & rim light
      _targetColor.set(finish.hex);
      bumperMat.color.lerp(_targetColor, 1 - Math.exp(-8 * delta));
      accentGlowMat.color.lerp(_targetColor, 1 - Math.exp(-8 * delta));
      accentGlowMat.emissive.lerp(_targetColor, 1 - Math.exp(-8 * delta));
      rimLight.color.lerp(_targetColor, 1 - Math.exp(-8 * delta));

      // Redraw procedural/screenshot texture on load, section/finish change, or ~15fps when animated
      const needsAnimatedScreen = !reduced && secIdx === 3 && !hasScreenScreenshot(secIdx);
      if (
        screenAssetDirty ||
        secIdx !== lastRenderedSection ||
        finish.id !== lastRenderedFinish ||
        (needsAnimatedScreen && elapsed - lastScreenDrawTime > 0.07)
      ) {
        drawQiloScreen(screenCtx, 512, 1138, secIdx, finish.hex, elapsed);
        screenTexture.needsUpdate = true;
        screenAssetDirty = false;
        lastScreenDrawTime = elapsed;
        lastRenderedSection = secIdx;
        lastRenderedFinish = finish.id;
      }

      renderer.render(scene, camera);

      if (isSoftwareGl) {
        afterDraw(tick);
      } else {
        frameId = requestAnimationFrame(tick);
      }
    }

    tick();

    return () => {
      cancelAnimationFrame(frameId);
      clearTimeout(frameId);
      unsubscribeAssets();
      resizeObserver?.disconnect();
      window.removeEventListener('resize', handleResize);
      window.removeEventListener('pointermove', handlePointerMove);
      window.removeEventListener('pointerup', handlePointerUp);
      window.removeEventListener('pointercancel', handlePointerUp);
      canvasEl.removeEventListener('pointerdown', handlePointerDown);
      canvasEl.removeEventListener('webglcontextlost', onContextLost);
      canvasEl.removeEventListener('webglcontextrestored', onContextRestored);

      geometries.forEach((g) => g.dispose());
      materials.forEach((m) => m.dispose());
      textures.forEach((t) => t.dispose());
      envTexture.dispose();
      renderer.dispose();
      if (canvasEl.parentNode === container) {
        container.removeChild(canvasEl);
      }
    };
  }, [embedded]);

  if (contextLost) {
    return (
      <div
        className={
          embedded
            ? 'flex h-[360px] w-full items-center justify-center pointer-events-none'
            : 'fixed inset-0 z-0 flex items-center justify-center bg-[#F6F8FB] pointer-events-none'
        }
      >
        <div className="w-48 h-[340px] rounded-[16px] border-2 border-slate-300 bg-[#0B111B] flex flex-col items-center justify-center p-6 text-center shadow-2xl">
          <div className="mb-auto mt-1 h-2.5 w-2.5 rounded-full bg-black ring-1 ring-slate-700" />
          <span
            className="font-display text-4xl font-extrabold italic tracking-tight"
            style={{ color: activeFinish.hex }}
          >
            QILO POS
          </span>
          <span className="mt-2 font-mono-tabular text-xs text-slate-400">
            SOFTWARE KASIR PINTAR
          </span>
          <div className="mt-auto mb-1 h-1 w-20 rounded-full bg-white/40" />
        </div>
      </div>
    );
  }

  return (
    <div
      ref={mountRef}
      aria-label="Pratinjau 3D interaktif aplikasi kasir Qilo POS — seret untuk memutar"
      className={
        embedded
          ? 'relative h-[370px] w-full cursor-grab active:cursor-grabbing touch-none select-none sm:h-[400px] md:h-[360px]'
          : 'fixed inset-0 z-10 cursor-grab active:cursor-grabbing'
      }
    />
  );
}
