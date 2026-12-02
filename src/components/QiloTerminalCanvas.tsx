import { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { RectAreaLightUniformsLib } from 'three/addons/lights/RectAreaLightUniformsLib.js';
import { FinishOption, QILO_SECTIONS } from '../data/qiloSections';
import { drawQiloScreen } from '../lib/qiloScreenTexture';

interface QiloTerminalCanvasProps {
  activeSection: number;
  activeFinish: FinishOption;
  reducedMotion: boolean;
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
}: QiloTerminalCanvasProps) {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const [contextLost, setContextLost] = useState(false);

  const stateRef = useRef({
    activeSection,
    activeFinish,
    reducedMotion,
  });
  stateRef.current = { activeSection, activeFinish, reducedMotion };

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
    canvasEl.style.touchAction = 'pan-y';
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
    camera.position.set(0, 0.16, 7.4);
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

    // Composite 12-part Procedural iPhone Pro Group
    const phoneRoot = new THREE.Group();
    scene.add(phoneRoot);

    const initialPose = QILO_SECTIONS[0].pose;
    const isNarrow = width < 1024;
    const isExtraNarrow = width < 640;
    const worldH = 2 * 7.4 * Math.tan(THREE.MathUtils.degToRad(17));
    const worldW = worldH * (width / Math.max(height, 1));
    const stageWidthPx = Math.min(width, 1520) - (width >= 1024 ? 128 : 48);
    const colWorldX = ((stageWidthPx * 0.25) / Math.max(width, 1)) * worldW;
    const signX = initialPose.x >= 0 ? 1 : -1;
    const initialMobileScale = isExtraNarrow
      ? Math.min(Math.max(initialPose.scale * 0.36, 0.37), 0.42)
      : Math.min(Math.max(initialPose.scale * 0.46, 0.45), 0.52);
    phoneRoot.position.set(
      isNarrow ? 0 : signX * colWorldX,
      isNarrow ? (isExtraNarrow ? 1.04 : 0.86) : initialPose.y,
      0
    );
    phoneRoot.rotation.set(initialPose.rotX, initialPose.rotY, initialPose.rotZ);
    phoneRoot.scale.setScalar(isNarrow ? initialMobileScale : initialPose.scale);

    // 1. Brushed Titanium Flat Chassis Band (iPhone 15/16 Pro silhouette)
    const titaniumShape = createRoundedRectShape(1.74, 3.6, 0.28);
    const titaniumGeo = trackGeo(
      new THREE.ExtrudeGeometry(titaniumShape, {
        depth: 0.16,
        bevelEnabled: true,
        bevelThickness: 0.016,
        bevelSize: 0.016,
        bevelSegments: 4,
      })
    );
    titaniumGeo.center();
    const titaniumMat = trackMat(
      new THREE.MeshPhysicalMaterial({
        color: 0x3b4048,
        metalness: 0.9,
        roughness: 0.25,
        anisotropy: 0.75,
      })
    );
    const titaniumMesh = new THREE.Mesh(titaniumGeo, titaniumMat);
    titaniumMesh.castShadow = !isSoftwareGl;
    titaniumMesh.receiveShadow = !isSoftwareGl;
    phoneRoot.add(titaniumMesh);

    // 2. Slim Protective MagSafe Bumper Rim (changes color smoothly with finish swatches)
    const bumperShape = createRoundedFrameShape(1.81, 3.67, 0.31, 1.72, 3.58, 0.27);
    const bumperGeo = trackGeo(
      new THREE.ExtrudeGeometry(bumperShape, {
        depth: 0.125,
        bevelEnabled: true,
        bevelThickness: 0.014,
        bevelSize: 0.014,
        bevelSegments: 3,
      })
    );
    bumperGeo.center();
    const bumperMat = trackMat(
      new THREE.MeshStandardMaterial({
        color: new THREE.Color(stateRef.current.activeFinish.hex),
        metalness: 0.22,
        roughness: 0.38,
      })
    );
    const bumperMesh = new THREE.Mesh(bumperGeo, bumperMat);
    bumperMesh.castShadow = !isSoftwareGl;
    phoneRoot.add(bumperMesh);

    // 3. Front Obsidian Glass Bezel
    const bezelShape = createRoundedRectShape(1.66, 3.52, 0.24);
    const bezelGeo = trackGeo(
      new THREE.ExtrudeGeometry(bezelShape, {
        depth: 0.014,
        bevelEnabled: true,
        bevelThickness: 0.006,
        bevelSize: 0.006,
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
    bezelMesh.position.z = 0.092;
    phoneRoot.add(bezelMesh);

    // 4. Edge-to-Edge Super Retina OLED Display (512x1060)
    const screenCanvas = document.createElement('canvas');
    screenCanvas.width = 512;
    screenCanvas.height = 1060;
    const screenCtx = screenCanvas.getContext('2d')!;
    drawQiloScreen(
      screenCtx,
      512,
      1060,
      stateRef.current.activeSection,
      stateRef.current.activeFinish.hex,
      0
    );

    const screenTexture = new THREE.CanvasTexture(screenCanvas);
    screenTexture.colorSpace = THREE.SRGBColorSpace;
    screenTexture.anisotropy = renderer.capabilities.getMaxAnisotropy();
    textures.push(screenTexture);

    const screenGeo = trackGeo(createRoundedScreenGeometry(1.58, 3.42, 0.21));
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

    // 5. Dynamic Island Cutout + Front FaceID / Camera Lens
    const islandShape = createRoundedRectShape(0.42, 0.115, 0.057);
    const islandGeo = trackGeo(
      new THREE.ExtrudeGeometry(islandShape, {
        depth: 0.005,
        bevelEnabled: false,
      })
    );
    islandGeo.center();
    const islandMat = trackMat(
      new THREE.MeshStandardMaterial({
        color: 0x020304,
        roughness: 0.08,
        metalness: 0.1,
      })
    );
    const islandMesh = new THREE.Mesh(islandGeo, islandMat);
    islandMesh.position.set(0, 1.54, 0.111);
    phoneRoot.add(islandMesh);

    const frontLensGeo = trackGeo(new THREE.CylinderGeometry(0.028, 0.028, 0.006, 18));
    frontLensGeo.rotateX(Math.PI / 2);
    const sapphireLensMat = trackMat(
      new THREE.MeshPhysicalMaterial({
        color: 0x0c1b36,
        metalness: 0.15,
        roughness: 0.04,
        clearcoat: 1.0,
      })
    );
    const frontLensMesh = new THREE.Mesh(frontLensGeo, sapphireLensMat);
    frontLensMesh.position.set(0.11, 1.54, 0.113);
    phoneRoot.add(frontLensMesh);

    // 6. Frosted Matte Textured Back Glass
    const backGlassGeo = trackGeo(createRoundedScreenGeometry(1.66, 3.52, 0.24));
    backGlassGeo.rotateY(Math.PI);
    const backGlassMat = trackMat(
      new THREE.MeshStandardMaterial({
        color: 0x181b21,
        metalness: 0.16,
        roughness: 0.42,
      })
    );
    const backGlassMesh = new THREE.Mesh(backGlassGeo, backGlassMat);
    backGlassMesh.position.set(0, 0, -0.098);
    phoneRoot.add(backGlassMesh);

    // 8. MagSafe Ring & Alignment Magnet on Rear Glass (accented by selected finish)
    const accentGlowMat = trackMat(
      new THREE.MeshStandardMaterial({
        color: new THREE.Color(stateRef.current.activeFinish.hex),
        emissive: new THREE.Color(stateRef.current.activeFinish.hex),
        emissiveIntensity: 0.38,
        metalness: 0.4,
        roughness: 0.3,
      })
    );
    const magsafeRingGeo = trackGeo(new THREE.TorusGeometry(0.42, 0.02, 12, 48));
    const magsafeRingMesh = new THREE.Mesh(magsafeRingGeo, accentGlowMat);
    magsafeRingMesh.position.set(0, -0.08, -0.102);
    phoneRoot.add(magsafeRingMesh);

    const magsafeBarGeo = trackGeo(new THREE.BoxGeometry(0.045, 0.16, 0.01));
    const magsafeBarMesh = new THREE.Mesh(magsafeBarGeo, accentGlowMat);
    magsafeBarMesh.position.set(0, -0.64, -0.102);
    phoneRoot.add(magsafeBarMesh);

    // 9. Iconic Pro Triple-Camera Plateau (top-left of rear face -> +X when viewed from behind)
    const plateauShape = createRoundedRectShape(0.76, 0.78, 0.16);
    const plateauGeo = trackGeo(
      new THREE.ExtrudeGeometry(plateauShape, {
        depth: 0.04,
        bevelEnabled: true,
        bevelThickness: 0.014,
        bevelSize: 0.014,
        bevelSegments: 3,
      })
    );
    plateauGeo.center();
    const plateauMat = trackMat(
      new THREE.MeshPhysicalMaterial({
        color: 0x22262e,
        metalness: 0.35,
        roughness: 0.25,
        clearcoat: 0.65,
      })
    );
    const plateauMesh = new THREE.Mesh(plateauGeo, plateauMat);
    plateauMesh.position.set(0.36, 1.24, -0.125);
    phoneRoot.add(plateauMesh);

    // 10. Three Pro Camera Lenses + Titanium Bezel Rings + Flash + LiDAR
    const lensCoords: Array<[number, number]> = [
      [0.52, 1.41], // Top-left (when facing back)
      [0.52, 1.07], // Bottom-left
      [0.2, 1.24], // Middle-right
    ];
    const outerRingGeo = trackGeo(new THREE.CylinderGeometry(0.145, 0.15, 0.045, 28));
    outerRingGeo.rotateX(Math.PI / 2);
    const innerBarrelGeo = trackGeo(new THREE.CylinderGeometry(0.115, 0.115, 0.05, 24));
    innerBarrelGeo.rotateX(Math.PI / 2);
    const rearOpticGeo = trackGeo(new THREE.CylinderGeometry(0.075, 0.075, 0.054, 24));
    rearOpticGeo.rotateX(Math.PI / 2);

    lensCoords.forEach(([lx, ly]) => {
      const ring = new THREE.Mesh(outerRingGeo, titaniumMat);
      ring.position.set(lx, ly, -0.162);
      phoneRoot.add(ring);

      const barrel = new THREE.Mesh(innerBarrelGeo, bezelMat);
      barrel.position.set(lx, ly, -0.165);
      phoneRoot.add(barrel);

      const optic = new THREE.Mesh(rearOpticGeo, sapphireLensMat);
      optic.position.set(lx, ly, -0.167);
      phoneRoot.add(optic);
    });

    // True Tone Flash (top right of plateau) & LiDAR Scanner (bottom right)
    const flashGeo = trackGeo(new THREE.CylinderGeometry(0.055, 0.055, 0.02, 20));
    flashGeo.rotateX(Math.PI / 2);
    const flashMat = trackMat(
      new THREE.MeshStandardMaterial({
        color: 0xfef3c7,
        emissive: 0xfde68a,
        emissiveIntensity: 0.35,
        roughness: 0.18,
      })
    );
    const flashMesh = new THREE.Mesh(flashGeo, flashMat);
    flashMesh.position.set(0.2, 1.46, -0.148);
    phoneRoot.add(flashMesh);

    const lidarMesh = new THREE.Mesh(flashGeo, islandMat);
    lidarMesh.position.set(0.2, 1.02, -0.148);
    phoneRoot.add(lidarMesh);

    // 11. Authentic Side Buttons (Action Button, Volume Up/Down on left; Power & Camera Control on right)
    const makeSidePill = (heightLen: number, mat: THREE.Material) => {
      const geo = trackGeo(new THREE.CapsuleGeometry(0.022, heightLen, 6, 12));
      return new THREE.Mesh(geo, mat);
    };

    // Left rail buttons
    const actionBtn = makeSidePill(0.12, accentGlowMat);
    actionBtn.position.set(-0.908, 0.88, 0);
    phoneRoot.add(actionBtn);

    const volUpBtn = makeSidePill(0.24, titaniumMat);
    volUpBtn.position.set(-0.908, 0.54, 0);
    phoneRoot.add(volUpBtn);

    const volDownBtn = makeSidePill(0.24, titaniumMat);
    volDownBtn.position.set(-0.908, 0.18, 0);
    phoneRoot.add(volDownBtn);

    // Right rail buttons (Power + Camera Control)
    const powerBtn = makeSidePill(0.36, titaniumMat);
    powerBtn.position.set(0.908, 0.48, 0);
    phoneRoot.add(powerBtn);

    const cameraCtrlBtn = makeSidePill(0.22, bezelMat);
    cameraCtrlBtn.position.set(0.904, -0.62, 0);
    phoneRoot.add(cameraCtrlBtn);

    // 12. Bottom USB-C Port & Speaker Grilles
    const usbcShape = createRoundedRectShape(0.22, 0.06, 0.028);
    const usbcGeo = trackGeo(new THREE.ShapeGeometry(usbcShape));
    usbcGeo.rotateX(Math.PI / 2);
    const usbcMesh = new THREE.Mesh(usbcGeo, islandMat);
    usbcMesh.position.set(0, -1.848, 0);
    phoneRoot.add(usbcMesh);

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
    };
    const handlePointerMove = (e: PointerEvent) => {
      if (!isDragging) return;
      const dx = e.clientX - prevPointerX;
      const dy = e.clientY - prevPointerY;
      prevPointerX = e.clientX;
      prevPointerY = e.clientY;
      userDragRotY = THREE.MathUtils.clamp(userDragRotY + dx * 0.0085, -3.14, 3.14);
      userDragRotX = THREE.MathUtils.clamp(userDragRotX + dy * 0.006, -0.75, 0.75);
    };
    const handlePointerUp = () => {
      isDragging = false;
    };

    canvasEl.addEventListener('pointerdown', handlePointerDown);
    window.addEventListener('pointermove', handlePointerMove);
    window.addEventListener('pointerup', handlePointerUp);
    window.addEventListener('pointercancel', handlePointerUp);

    // Resize listener
    const handleResize = () => {
      if (!container) return;
      const w = container.clientWidth || window.innerWidth;
      const h = container.clientHeight || window.innerHeight;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    };
    window.addEventListener('resize', handleResize);

    // Animation loop
    const clock = new THREE.Clock();
    let frameId = 0;
    let lastScreenDrawTime = -1;
    let lastRenderedSection = -1;
    let lastRenderedFinish = '';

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
      const { activeSection: secIdx, activeFinish: finish, reducedMotion: reduced } = stateRef.current;

      const section = QILO_SECTIONS[secIdx] ?? QILO_SECTIONS[0];
      const w = container?.clientWidth || window.innerWidth;
      const h = container?.clientHeight || window.innerHeight;
      const mobile = w < 1024;
      const extraNarrow = w < 640;

      const worldH = 2 * 7.4 * Math.tan(THREE.MathUtils.degToRad(17));
      const worldW = worldH * (w / Math.max(h, 1));
      const stageWidthPx = Math.min(w, 1520) - (w >= 1024 ? 128 : 48);
      const colWorldX = ((stageWidthPx * 0.25) / Math.max(w, 1)) * worldW;
      const signX = section.pose.x >= 0 ? 1 : -1;

      const mobileScale = extraNarrow
        ? Math.min(Math.max(section.pose.scale * 0.36, 0.37), 0.42)
        : Math.min(Math.max(section.pose.scale * 0.46, 0.45), 0.52);

      // Target choreography
      const targetX = mobile ? 0 : signX * colWorldX;
      const targetY = mobile
        ? (extraNarrow ? 1.04 : 0.86) + (reduced ? 0 : Math.sin(elapsed * 1.4) * 0.018)
        : section.pose.y + (reduced ? 0 : Math.sin(elapsed * 1.4) * 0.03);
      const targetScale = mobile ? mobileScale : section.pose.scale;

      // Gently spring back user drag when released
      if (!isDragging) {
        userDragRotX = THREE.MathUtils.damp(userDragRotX, 0, 3.2, delta);
        userDragRotY = THREE.MathUtils.damp(userDragRotY, 0, 3.2, delta);
      }

      const targetRotX = section.pose.rotX + userDragRotX;
      const targetRotY =
        section.pose.rotY + userDragRotY + (reduced ? 0 : Math.sin(elapsed * 0.7) * 0.035);
      const targetRotZ = section.pose.rotZ;

      const dampSpeed = reduced ? 18 : 5.5;
      phoneRoot.position.x = THREE.MathUtils.damp(phoneRoot.position.x, targetX, dampSpeed, delta);
      phoneRoot.position.y = THREE.MathUtils.damp(phoneRoot.position.y, targetY, dampSpeed, delta);
      phoneRoot.rotation.x = THREE.MathUtils.damp(phoneRoot.rotation.x, targetRotX, dampSpeed, delta);
      phoneRoot.rotation.y = THREE.MathUtils.damp(phoneRoot.rotation.y, targetRotY, dampSpeed, delta);
      phoneRoot.rotation.z = THREE.MathUtils.damp(phoneRoot.rotation.z, targetRotZ, dampSpeed, delta);

      const nextScale = THREE.MathUtils.damp(phoneRoot.scale.x, targetScale, dampSpeed, delta);
      phoneRoot.scale.setScalar(nextScale);

      // Smoothly transition finish color on MagSafe bumper, Action Button, MagSafe back ring & rim light
      _targetColor.set(finish.hex);
      bumperMat.color.lerp(_targetColor, 1 - Math.exp(-8 * delta));
      accentGlowMat.color.lerp(_targetColor, 1 - Math.exp(-8 * delta));
      accentGlowMat.emissive.lerp(_targetColor, 1 - Math.exp(-8 * delta));
      rimLight.color.lerp(_targetColor, 1 - Math.exp(-8 * delta));

      // Redraw procedural screen texture on section/finish change or ~15fps when animated
      const needsAnimatedScreen = !reduced && secIdx === 3;
      if (
        secIdx !== lastRenderedSection ||
        finish.id !== lastRenderedFinish ||
        (needsAnimatedScreen && elapsed - lastScreenDrawTime > 0.07)
      ) {
        drawQiloScreen(screenCtx, 512, 1060, secIdx, finish.hex, elapsed);
        screenTexture.needsUpdate = true;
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
  }, []);

  if (contextLost) {
    return (
      <div className="fixed inset-0 z-0 flex items-center justify-center bg-[#F6F8FB] pointer-events-none">
        <div className="w-56 h-[430px] rounded-[40px] border-2 border-slate-300 bg-[#0B111B] flex flex-col items-center justify-center p-6 text-center shadow-2xl">
          <div className="mb-auto mt-2 h-4 w-16 rounded-full bg-black" />
          <span className="font-display text-4xl font-extrabold italic tracking-tight text-[#1CE388]">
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
      className="fixed inset-0 z-10 cursor-grab active:cursor-grabbing"
    />
  );
}
