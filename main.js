/* ==========================================================================
   CYBERPUNK DEV 3D PORTFOLIO - THREE.JS WEBGL ENGINE (ENHANCED)
   ========================================================================== */

import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { soundFx } from './sound.js';
import { ArcadeGameEngine } from './arcade-game.js';

// Project Database
const PROJECTS = [
  {
    id: 'cyber-runner',
    title: 'CYBER RUNNER 2099',
    tags: ['UNITY 6', 'URP', 'C# JOB SYSTEM', 'STEAM'],
    img: './game1.jpg',
    desc: 'High-speed 3D synthwave arcade racer built in Unity URP using C# Job System & Burst Compiler for zero-allocation performance at 144 FPS.',
    specs: [
      'Custom HLSL Speed Blur & Chromatic Aberration Shaders',
      'Procedural Road & Barrier Generation via ScriptableObjects',
      'Photon Fusion 2.0 Real-time 8-Player Multiplayer Integration',
      'Steam Achievements & Global Cloud Leaderboards'
    ],
    code: `// C# Job System & Burst Physics Controller
[BurstCompile]
public struct VehiclePhysicsJob : IJobParallelFor {
    [ReadOnly] public NativeArray<float3> InputVectors;
    public NativeArray<RigidBodyState> States;
    public float DeltaTime;

    public void Execute(int index) {
        var state = States[index];
        state.Velocity += InputVectors[index] * 45.0f * DeltaTime;
        States[index] = state;
    }
}`
  },
  {
    id: 'quantum-vr',
    title: 'QUANTUM REALM VR',
    tags: ['UNITY VR', 'OPENXR', 'PHYSICS INTERACTION', 'QUEST 3'],
    img: './game2.jpg',
    desc: 'Immersive physics-driven VR puzzle adventure featuring gravity manipulation, modular hand tracking, and spatial audio.',
    specs: [
      'Built using Unity XR Interaction Toolkit & OpenXR',
      'Custom Rigidbody Physics Force Field Controllers',
      'Bespoke Oculus Quest 3 Performance Optimization (Rock-solid 90 FPS)',
      'Spatialized Audio & Dynamic Haptic Feedback System'
    ],
    code: `// VR Physics Hand Grab & Gravity Control
public class VRPhysicsGrabber : XRBaseInteractable {
    [SerializeField] private LayerMask _physicsMask;
    private ConfigurableJoint _grabJoint;

    protected override void OnSelectEntered(SelectEnterEventArgs args) {
        base.OnSelectEntered(args);
        AttachJoint(args.interactorObject.transform);
    }
}`
  },
  {
    id: 'shader-lab',
    title: 'SHADERCRAFT // URP ENGINE',
    tags: ['UNITY SHADER GRAPH', 'HLSL', 'COMPUTE SHADERS', 'VFX GRAPH'],
    img: './game3.jpg',
    desc: 'Comprehensive AAA Graphics & Shader package for Unity featuring procedural ocean water, volumetric fog, dynamic dissolve, and sci-fi shield effects.',
    specs: [
      'Compute Shader Accelerated Particle Swarms (1 Million Particles @ 60 FPS)',
      'Multi-pass PBR Surface Shaders with Custom Lighting Functions',
      'Interactive Shader Graph GUI Nodes for Unity Asset Store',
      'Screen-Space Subsurface Scattering & Raymarched Fog'
    ],
    code: `// Custom HLSL Raymarched Volumetric Cloud Pass
half4 FragRaymarch(Varyings input) : SV_Target {
    float3 rayOrigin = _WorldSpaceCameraPos;
    float3 rayDir = normalize(input.worldPos - rayOrigin);
    float density = 0.0;
    
    for(int i = 0; i < 32; i++) {
        float3 p = rayOrigin + rayDir * (i * 0.2);
        density += SampleCloudNoise(p);
    }
    return half4(_CloudColor.rgb, density * 0.05);
}`
  }
];

// Color Themes for 3D Lighting
const THEMES = [
  { name: 'CYBERPUNK', class: 'theme-cyberpunk', cyan: 0x00f0ff, pink: 0xff007f },
  { name: 'MATRIX', class: 'theme-matrix', cyan: 0x00ff66, pink: 0x00ffaa },
  { name: 'SOLAR', class: 'theme-solar', cyan: 0xffd700, pink: 0xff4500 },
  { name: 'NORDIC', class: 'theme-nordic', cyan: 0x90e0ef, pink: 0x0077b6 }
];

class Application {
  constructor() {
    this.canvas = document.getElementById('webgl-canvas');
    this.scene = new THREE.Scene();
    this.camera = new THREE.PerspectiveCamera(60, window.innerWidth / window.innerHeight, 0.1, 100);
    this.renderer = new THREE.WebGLRenderer({ canvas: this.canvas, antialias: true, alpha: false });
    
    this.controls = null;
    this.raycaster = new THREE.Raycaster();
    this.mouse = new THREE.Vector2();
    this.interactiveObjects = [];
    this.hoveredObject = null;
    this.selectedObject = null;

    // Theme index
    this.currentThemeIdx = 0;

    // Camera preset targets
    this.cameraViews = {
      room: { pos: new THREE.Vector3(0, 5, 12), target: new THREE.Vector3(0, 2, 0) },
      arcade: { pos: new THREE.Vector3(-4, 3, 5), target: new THREE.Vector3(-4, 2.5, 0) },
      desk: { pos: new THREE.Vector3(3.5, 3.2, 4.5), target: new THREE.Vector3(3.5, 2.4, 0) },
      trophies: { pos: new THREE.Vector3(0, 4.2, 4), target: new THREE.Vector3(0, 3.8, -2) },
      contact: { pos: new THREE.Vector3(0, 3, 8), target: new THREE.Vector3(0, 2, 0) }
    };

    this.targetCamPos = this.cameraViews.room.pos.clone();
    this.targetCamLookAt = this.cameraViews.room.target.clone();

    // FPS Counter
    this.lastTime = performance.now();
    this.frameCount = 0;
    this.fpsEl = document.getElementById('fps-val');

    // References for dynamic shaders & anims
    this.floatingHolograms = [];
    this.audioBars = [];
    this.shaderPlasmaOrb = null;
    this.plasmaMat = null;

    this.init();
  }

  init() {
    // Setup Renderer
    this.renderer.setSize(window.innerWidth, window.innerHeight);
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.2;

    // Setup Camera & Controls
    this.camera.position.copy(this.cameraViews.room.pos);
    this.controls = new OrbitControls(this.camera, this.renderer.domElement);
    this.controls.enableDamping = true;
    this.controls.dampingFactor = 0.05;
    this.controls.maxPolarAngle = Math.PI / 2 - 0.02;
    this.controls.minDistance = 2;
    this.controls.maxDistance = 20;

    // Build 3D World
    this.setupLighting();
    this.buildRoom();
    this.buildArcadeCabinets();
    this.buildDeveloperDesk();
    this.buildShaderPlasmaOrb();
    this.buildTrophyShelf();
    this.buildAudioVisualizer();
    this.buildParticleDust();

    // Setup UI & Events
    this.setupEventListeners();
    this.setupCodeScreenCanvas();

    // Init Mini-game
    this.arcadeGame = new ArcadeGameEngine(
      'mini-game-canvas',
      'game-score',
      'game-health',
      'game-over-screen',
      'final-score'
    );

    // Animation Loop
    this.animate();
  }

  setupLighting() {
    const ambientLight = new THREE.AmbientLight(0x0a101d, 1.5);
    this.scene.add(ambientLight);

    const keyLight = new THREE.DirectionalLight(0xffffff, 0.8);
    keyLight.position.set(5, 12, 8);
    keyLight.castShadow = true;
    keyLight.shadow.mapSize.width = 2048;
    keyLight.shadow.mapSize.height = 2048;
    this.scene.add(keyLight);

    // Cyberpunk Neon Point Lights
    this.cyanLight = new THREE.PointLight(0x00f0ff, 4, 15);
    this.cyanLight.position.set(-5, 4, 2);
    this.scene.add(this.cyanLight);

    this.pinkLight = new THREE.PointLight(0xff007f, 4, 15);
    this.pinkLight.position.set(4, 4, 2);
    this.scene.add(this.pinkLight);
  }

  buildRoom() {
    // Floor
    const floorGeo = new THREE.PlaneGeometry(30, 30);
    const floorMat = new THREE.MeshStandardMaterial({
      color: 0x080c14,
      roughness: 0.2,
      metalness: 0.8
    });
    const floor = new THREE.Mesh(floorGeo, floorMat);
    floor.rotation.x = -Math.PI / 2;
    floor.receiveShadow = true;
    this.scene.add(floor);

    // Grid Overlay Line Helper
    this.gridHelper = new THREE.GridHelper(30, 30, 0x00f0ff, 0x1a2638);
    this.gridHelper.position.y = 0.01;
    this.scene.add(this.gridHelper);

    // Back Wall
    const wallGeo = new THREE.PlaneGeometry(30, 15);
    const wallMat = new THREE.MeshStandardMaterial({ color: 0x0a0e1a, roughness: 0.5, metalness: 0.5 });
    const backWall = new THREE.Mesh(wallGeo, wallMat);
    backWall.position.set(0, 7.5, -6);
    this.scene.add(backWall);

    // Neon Wall Strips
    const stripGeo = new THREE.BoxGeometry(28, 0.1, 0.1);
    const stripMat = new THREE.MeshBasicMaterial({ color: 0x00f0ff });
    const strip1 = new THREE.Mesh(stripGeo, stripMat);
    strip1.position.set(0, 10, -5.9);
    this.scene.add(strip1);
  }

  buildArcadeCabinets() {
    const cabinetPositions = [-6.5, -4.0, -1.5];
    const textureLoader = new THREE.TextureLoader();

    PROJECTS.forEach((proj, idx) => {
      const posX = cabinetPositions[idx];
      const cabGroup = new THREE.Group();
      cabGroup.position.set(posX, 0, 0);

      // Cabinet Base Shell
      const bodyGeo = new THREE.BoxGeometry(1.8, 4.2, 2.0);
      const bodyMat = new THREE.MeshStandardMaterial({ color: 0x121622, roughness: 0.3, metalness: 0.7 });
      const body = new THREE.Mesh(bodyGeo, bodyMat);
      body.position.y = 2.1;
      body.castShadow = true;
      body.receiveShadow = true;
      cabGroup.add(body);

      // Marquee Header
      const marqueeGeo = new THREE.BoxGeometry(1.7, 0.6, 1.9);
      const marqueeMat = new THREE.MeshStandardMaterial({
        color: idx === 0 ? 0x00f0ff : (idx === 1 ? 0xff007f : 0x00ff66),
        emissive: idx === 0 ? 0x00f0ff : (idx === 1 ? 0xff007f : 0x00ff66),
        emissiveIntensity: 0.6
      });
      const marquee = new THREE.Mesh(marqueeGeo, marqueeMat);
      marquee.position.set(0, 3.8, 0.1);
      cabGroup.add(marquee);

      // CRT Screen
      const screenGeo = new THREE.PlaneGeometry(1.5, 1.2);
      const screenTex = textureLoader.load(proj.img);
      const screenMat = new THREE.MeshBasicMaterial({ map: screenTex });
      const screen = new THREE.Mesh(screenGeo, screenMat);
      screen.position.set(0, 2.6, 0.96);
      screen.rotation.x = -0.15;
      cabGroup.add(screen);

      // Controls Desk
      const deskGeo = new THREE.BoxGeometry(1.7, 0.2, 0.8);
      const deskMat = new THREE.MeshStandardMaterial({ color: 0x1e2436 });
      const desk = new THREE.Mesh(deskGeo, deskMat);
      desk.position.set(0, 1.7, 0.7);
      cabGroup.add(desk);

      // Joystick
      const joyGeo = new THREE.CylinderGeometry(0.03, 0.03, 0.4);
      const joyMat = new THREE.MeshStandardMaterial({ color: 0xff007f });
      const joystick = new THREE.Mesh(joyGeo, joyMat);
      joystick.position.set(-0.4, 2.0, 0.7);
      cabGroup.add(joystick);

      // Raycast Metadata
      const metadata = {
        type: 'arcade',
        name: proj.title,
        tag: proj.tags[0],
        shader: 'Universal RP / Lit',
        script: `${proj.id.replace('-', '')}Manager.cs`,
        project: proj
      };

      body.userData = metadata;
      screen.userData = metadata;
      this.interactiveObjects.push(body, screen);

      this.scene.add(cabGroup);
    });
  }

  buildDeveloperDesk() {
    const deskGroup = new THREE.Group();
    deskGroup.position.set(3.5, 0, 0);

    const tableGeo = new THREE.BoxGeometry(4.0, 0.15, 2.2);
    const tableMat = new THREE.MeshStandardMaterial({ color: 0x181e2e, roughness: 0.1, metalness: 0.9 });
    const table = new THREE.Mesh(tableGeo, tableMat);
    table.position.y = 1.4;
    table.castShadow = true;
    deskGroup.add(table);

    // Dual Curved Monitors
    const monGeo = new THREE.BoxGeometry(2.2, 1.3, 0.1);
    const monFrameMat = new THREE.MeshStandardMaterial({ color: 0x0a0d14 });
    const monitor1 = new THREE.Mesh(monGeo, monFrameMat);
    monitor1.position.set(-0.9, 2.3, -0.2);
    monitor1.rotation.y = 0.2;
    deskGroup.add(monitor1);

    const monitor2 = new THREE.Mesh(monGeo, monFrameMat);
    monitor2.position.set(1.1, 2.3, -0.2);
    monitor2.rotation.y = -0.2;
    deskGroup.add(monitor2);

    // Code Screen
    const codeScreenGeo = new THREE.PlaneGeometry(2.1, 1.2);
    this.codeScreenMat = new THREE.MeshBasicMaterial({ color: 0xffffff });
    const codeDisplay = new THREE.Mesh(codeScreenGeo, this.codeScreenMat);
    codeDisplay.position.set(-0.9, 2.3, -0.14);
    codeDisplay.rotation.y = 0.2;
    deskGroup.add(codeDisplay);

    // Shader Screen
    const shaderScreenGeo = new THREE.PlaneGeometry(2.1, 1.2);
    const shaderScreenMat = new THREE.MeshBasicMaterial({ color: 0x00f0ff, wireframe: false });
    const shaderDisplay = new THREE.Mesh(shaderScreenGeo, shaderScreenMat);
    shaderDisplay.position.set(1.1, 2.3, -0.14);
    shaderDisplay.rotation.y = -0.2;
    deskGroup.add(shaderDisplay);

    const metadata = {
      type: 'desk',
      name: 'Developer_Workstation',
      tag: 'C# Code Lab',
      shader: 'Custom/URP_CodeCanvas',
      script: 'DevEnvironmentController.cs'
    };

    codeDisplay.userData = metadata;
    shaderDisplay.userData = metadata;
    table.userData = metadata;
    this.interactiveObjects.push(codeDisplay, shaderDisplay, table);

    this.scene.add(deskGroup);
  }

  buildShaderPlasmaOrb() {
    // 3D Shader Plasma Sphere floating above workstation
    const orbGeo = new THREE.IcosahedronGeometry(0.5, 4);
    this.plasmaMat = new THREE.MeshStandardMaterial({
      color: 0x00f0ff,
      emissive: 0x00f0ff,
      emissiveIntensity: 0.8,
      wireframe: false,
      metalness: 0.9,
      roughness: 0.1
    });
    this.shaderPlasmaOrb = new THREE.Mesh(orbGeo, this.plasmaMat);
    this.shaderPlasmaOrb.position.set(3.5, 3.2, 0.4);

    this.shaderPlasmaOrb.userData = {
      type: 'desk',
      name: 'Interactive_Plasma_Shader',
      tag: 'HLSL Shader',
      shader: 'Custom/URP_PlasmaDissolve',
      script: 'ShaderParamController.cs'
    };

    this.interactiveObjects.push(this.shaderPlasmaOrb);
    this.floatingHolograms.push(this.shaderPlasmaOrb);
    this.scene.add(this.shaderPlasmaOrb);
  }

  buildTrophyShelf() {
    const shelfGroup = new THREE.Group();
    shelfGroup.position.set(0, 3.5, -5.5);

    const shelfGeo = new THREE.BoxGeometry(6.0, 0.1, 1.0);
    const shelfMat = new THREE.MeshStandardMaterial({ color: 0x00f0ff, transparent: true, opacity: 0.4 });
    const shelf = new THREE.Mesh(shelfGeo, shelfMat);
    shelfGroup.add(shelf);

    // Unity Golden Cube
    const cubeGeo = new THREE.BoxGeometry(0.6, 0.6, 0.6);
    const goldMat = new THREE.MeshStandardMaterial({ color: 0xffd700, metalness: 0.9, roughness: 0.1 });
    const unityTrophy = new THREE.Mesh(cubeGeo, goldMat);
    unityTrophy.position.set(-2.0, 0.5, 0);

    // VR Oculus Torus Mesh
    const vrGeo = new THREE.TorusGeometry(0.35, 0.12, 16, 32);
    const vrMat = new THREE.MeshStandardMaterial({ color: 0x00f0ff, metalness: 0.8 });
    const vrTrophy = new THREE.Mesh(vrGeo, vrMat);
    vrTrophy.position.set(0, 0.5, 0);

    // Shader Octahedron Crystal
    const starGeo = new THREE.OctahedronGeometry(0.4);
    const starMat = new THREE.MeshStandardMaterial({ color: 0xff007f, emissive: 0xff007f, emissiveIntensity: 0.5 });
    const starTrophy = new THREE.Mesh(starGeo, starMat);
    starTrophy.position.set(2.0, 0.5, 0);

    const trophyData = (name, tag) => ({
      type: 'trophy',
      name,
      tag,
      shader: 'Universal RP / GoldPBR',
      script: 'AchievementSystem.cs'
    });

    unityTrophy.userData = trophyData('UNITY_CERTIFIED_ARCHITECT', 'Award');
    vrTrophy.userData = trophyData('BEST_XR_EXPERIENCE_AWARD', 'Award');
    starTrophy.userData = trophyData('OPTIMIZATION_MASTER_STAR', 'Award');

    shelfGroup.add(unityTrophy, vrTrophy, starTrophy);
    this.interactiveObjects.push(unityTrophy, vrTrophy, starTrophy);
    this.floatingHolograms.push(unityTrophy, vrTrophy, starTrophy);

    this.scene.add(shelfGroup);
  }

  buildAudioVisualizer() {
    const visualizerGroup = new THREE.Group();
    visualizerGroup.position.set(0, 6.0, -5.8);

    const barGeo = new THREE.BoxGeometry(0.3, 2.0, 0.1);
    const barMat = new THREE.MeshStandardMaterial({ color: 0x00f0ff, emissive: 0x00f0ff, emissiveIntensity: 0.4 });

    for (let i = 0; i < 16; i++) {
      const bar = new THREE.Mesh(barGeo, barMat.clone());
      bar.position.set(-4.5 + i * 0.6, 0, 0);
      visualizerGroup.add(bar);
      this.audioBars.push(bar);
    }

    this.scene.add(visualizerGroup);
  }

  buildParticleDust() {
    const count = 300;
    const geometry = new THREE.BufferGeometry();
    const positions = new Float32Array(count * 3);

    for (let i = 0; i < count * 3; i += 3) {
      positions[i] = (Math.random() - 0.5) * 25;
      positions[i + 1] = Math.random() * 10;
      positions[i + 2] = (Math.random() - 0.5) * 20;
    }

    geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));

    const material = new THREE.PointsMaterial({
      color: 0x00f0ff,
      size: 0.05,
      transparent: true,
      opacity: 0.6
    });

    this.particles = new THREE.Points(geometry, material);
    this.scene.add(this.particles);
  }

  setupCodeScreenCanvas() {
    this.codeScreenCanvas = document.createElement('canvas');
    this.codeScreenCanvas.width = 512;
    this.codeScreenCanvas.height = 300;
    this.codeCtx = this.codeScreenCanvas.getContext('2d');
    
    this.codeScreenTexture = new THREE.CanvasTexture(this.codeScreenCanvas);
    this.codeScreenMat.map = this.codeScreenTexture;
  }

  updateCodeScreenText() {
    if (!this.codeCtx) return;
    const ctx = this.codeCtx;
    ctx.fillStyle = '#0a0d16';
    ctx.fillRect(0, 0, 512, 300);

    ctx.font = '14px JetBrains Mono, monospace';
    ctx.fillStyle = '#00f0ff';
    ctx.fillText('// UNITY C# SYSTEM ARCHITECTURE', 20, 30);

    const lines = [
      'public class GameManager : MonoBehaviour {',
      '    [SerializeField] private URPPipelineSO _pipeline;',
      '    public void InitializeEngine() {',
      '        BurstCompiler.SetExecutionMode(BurstMode.Fast);',
      '        Physics.autoSimulation = true;',
      '    }',
      '}'
    ];

    const offset = (Date.now() * 0.02) % 40;
    lines.forEach((line, idx) => {
      ctx.fillStyle = idx === 0 ? '#ff007f' : '#c9d1d9';
      ctx.fillText(line, 20, 60 + idx * 24 - offset);
    });

    this.codeScreenTexture.needsUpdate = true;
  }

  setupEventListeners() {
    window.addEventListener('resize', () => {
      this.camera.aspect = window.innerWidth / window.innerHeight;
      this.camera.updateProjectionMatrix();
      this.renderer.setSize(window.innerWidth, window.innerHeight);
    });

    window.addEventListener('mousemove', (e) => {
      this.mouse.x = (e.clientX / window.innerWidth) * 2 - 1;
      this.mouse.y = -(e.clientY / window.innerHeight) * 2 + 1;
    });

    window.addEventListener('click', () => {
      if (this.hoveredObject) {
        soundFx.playClick();
        this.selectedObject = this.hoveredObject;
        this.updateUnityInspector(this.selectedObject);
        this.handleObjectClick(this.selectedObject);
      }
    });

    // Nav Preset Buttons
    document.querySelectorAll('.nav-btn').forEach(btn => {
      btn.addEventListener('click', (e) => {
        const viewKey = e.currentTarget.getAttribute('data-view');
        this.switchCameraView(viewKey);
        document.querySelectorAll('.nav-btn').forEach(b => b.classList.remove('active'));
        e.currentTarget.classList.add('active');
        soundFx.playClick();
      });
    });

    // Unity Inspector Panel Toggle
    document.getElementById('unity-inspector-toggle-btn').addEventListener('click', () => {
      const panel = document.getElementById('unity-inspector-panel');
      panel.classList.toggle('open');
      soundFx.playClick();
    });

    document.getElementById('inspector-close-btn').addEventListener('click', () => {
      document.getElementById('unity-inspector-panel').classList.remove('open');
      soundFx.playClick();
    });

    // Color Theme Switcher Button
    document.getElementById('theme-btn').addEventListener('click', () => {
      this.cycleTheme();
      soundFx.playClick();
    });

    // Modal Close Buttons
    document.getElementById('modal-close-btn').addEventListener('click', () => {
      document.getElementById('project-modal').classList.remove('open');
      soundFx.playClick();
    });

    document.getElementById('drawer-close-btn').addEventListener('click', () => {
      document.getElementById('shader-lab-drawer').classList.remove('open');
      soundFx.playClick();
    });

    document.getElementById('contact-close-btn').addEventListener('click', () => {
      document.getElementById('contact-modal').classList.remove('open');
      soundFx.playClick();
    });

    // Mini Game Overlay Trigger
    document.getElementById('modal-play-btn').addEventListener('click', () => {
      document.getElementById('project-modal').classList.remove('open');
      this.launchMiniGame();
    });

    document.getElementById('arcade-exit-btn').addEventListener('click', () => {
      document.getElementById('arcade-game-overlay').classList.remove('open');
      if (this.arcadeGame) this.arcadeGame.stop();
      soundFx.playClick();
    });

    document.getElementById('game-restart-btn').addEventListener('click', () => {
      if (this.arcadeGame) this.arcadeGame.start();
    });

    // Sound FX Toggle
    const soundBtn = document.getElementById('sound-toggle-btn');
    soundBtn.addEventListener('click', () => {
      const isEnabled = soundFx.toggleSound();
      soundBtn.querySelector('.sound-state').textContent = isEnabled ? 'SFX ON' : 'SFX OFF';
      soundFx.playClick();
    });

    // Code Copy Button
    document.getElementById('copy-code-btn').addEventListener('click', (e) => {
      const codeText = document.getElementById('modal-code').textContent;
      navigator.clipboard.writeText(codeText);
      e.target.textContent = 'COPIED!';
      setTimeout(() => e.target.textContent = 'COPY', 2000);
      soundFx.playClick();
    });

    // Shader Drawer Sliders & Inputs
    document.getElementById('slider-glow').addEventListener('input', (e) => {
      if (this.plasmaMat) this.plasmaMat.emissiveIntensity = parseFloat(e.target.value);
    });

    document.getElementById('slider-wireframe').addEventListener('change', (e) => {
      if (this.plasmaMat) this.plasmaMat.wireframe = e.target.checked;
    });

    document.getElementById('color-picker-neon').addEventListener('input', (e) => {
      const colorVal = e.target.value;
      if (this.plasmaMat) {
        this.plasmaMat.color.set(colorVal);
        this.plasmaMat.emissive.set(colorVal);
      }
    });
  }

  updateUnityInspector(obj) {
    if (!obj || !obj.userData) return;
    const data = obj.userData;
    const panel = document.getElementById('unity-inspector-panel');

    // Populate Inspector UI fields
    document.getElementById('insp-name').value = data.name || obj.name || 'GameObject';
    document.getElementById('insp-tag').textContent = data.tag || 'Untagged';

    // Vector3 Position
    document.getElementById('insp-pos-x').value = obj.position.x.toFixed(1);
    document.getElementById('insp-pos-y').value = obj.position.y.toFixed(1);
    document.getElementById('insp-pos-z').value = obj.position.z.toFixed(1);

    // Vector3 Rotation
    document.getElementById('insp-rot-x').value = `${Math.round(THREE.MathUtils.radToDeg(obj.rotation.x))}°`;
    document.getElementById('insp-rot-y').value = `${Math.round(THREE.MathUtils.radToDeg(obj.rotation.y))}°`;
    document.getElementById('insp-rot-z').value = `${Math.round(THREE.MathUtils.radToDeg(obj.rotation.z))}°`;

    // Scale
    document.getElementById('insp-scale-x').value = obj.scale.x.toFixed(1);
    document.getElementById('insp-scale-y').value = obj.scale.y.toFixed(1);
    document.getElementById('insp-scale-z').value = obj.scale.z.toFixed(1);

    document.getElementById('insp-shader-name').textContent = data.shader || 'Universal RP / Lit';
    document.getElementById('insp-script-name').textContent = data.script || 'GameController.cs';

    panel.classList.add('open');
  }

  cycleTheme() {
    this.currentThemeIdx = (this.currentThemeIdx + 1) % THEMES.length;
    const theme = THEMES[this.currentThemeIdx];

    document.body.className = theme.class;
    document.getElementById('theme-name').textContent = theme.name;

    this.cyanLight.color.setHex(theme.cyan);
    this.pinkLight.color.setHex(theme.pink);
  }

  switchCameraView(viewKey) {
    if (viewKey === 'contact') {
      document.getElementById('contact-modal').classList.add('open');
      return;
    }

    const view = this.cameraViews[viewKey];
    if (view) {
      this.targetCamPos.copy(view.pos);
      this.targetCamLookAt.copy(view.target);
    }
  }

  handleObjectClick(obj) {
    const data = obj.userData;
    if (!data) return;

    if (data.type === 'arcade') {
      const proj = data.project;
      document.getElementById('modal-title').textContent = proj.title;
      document.getElementById('modal-desc').textContent = proj.desc;
      document.getElementById('modal-img').src = proj.img;
      document.getElementById('modal-code').textContent = proj.code;

      const specsUl = document.getElementById('modal-specs');
      specsUl.innerHTML = '';
      proj.specs.forEach(s => {
        const li = document.createElement('li');
        li.textContent = s;
        specsUl.appendChild(li);
      });

      document.getElementById('project-modal').classList.add('open');
    } else if (data.type === 'desk') {
      document.getElementById('shader-lab-drawer').classList.add('open');
    }
  }

  launchMiniGame() {
    const overlay = document.getElementById('arcade-game-overlay');
    overlay.classList.add('open');
    if (this.arcadeGame) {
      this.arcadeGame.start();
    }
  }

  animate() {
    requestAnimationFrame(this.animate.bind(this));

    this.camera.position.lerp(this.targetCamPos, 0.05);
    this.controls.target.lerp(this.targetCamLookAt, 0.05);
    this.controls.update();

    // Rotate Holograms & Trophies
    const time = Date.now() * 0.002;
    this.floatingHolograms.forEach((holo, i) => {
      holo.rotation.y += 0.01 * (i % 2 === 0 ? 1 : -1);
      holo.position.y = (holo.userData.type === 'desk' ? 3.2 : 0.5) + Math.sin(time + i) * 0.08;
    });

    // Pulsing 3D Audio Visualizer Bars
    this.audioBars.forEach((bar, idx) => {
      const scaleY = 0.4 + Math.abs(Math.sin(time * 3 + idx * 0.4)) * 1.5;
      bar.scale.y = scaleY;
    });

    if (this.particles) {
      this.particles.rotation.y += 0.0005;
    }

    this.updateCodeScreenText();

    // Raycasting
    this.raycaster.setFromCamera(this.mouse, this.camera);
    const intersects = this.raycaster.intersectObjects(this.interactiveObjects);

    if (intersects.length > 0) {
      const hit = intersects[0].object;
      if (this.hoveredObject !== hit) {
        this.hoveredObject = hit;
        document.body.style.cursor = 'pointer';
        soundFx.playHover();
      }
    } else {
      if (this.hoveredObject) {
        this.hoveredObject = null;
        document.body.style.cursor = 'default';
      }
    }

    // Calculate FPS
    this.frameCount++;
    const now = performance.now();
    if (now - this.lastTime >= 1000) {
      if (this.fpsEl) this.fpsEl.textContent = this.frameCount;
      this.frameCount = 0;
      this.lastTime = now;
    }

    this.renderer.render(this.scene, this.camera);
  }
}

window.addEventListener('DOMContentLoaded', () => {
  new Application();
});
