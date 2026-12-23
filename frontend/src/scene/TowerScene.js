import * as THREE from 'three';
import { Sky } from 'three/addons/objects/Sky.js';
import { Water } from 'three/addons/objects/Water.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { withDetail, HOUSE, LAND, SAND, ROAD, GLASS, ROOM, STONE, LOBBY, PLASTER, LEAVES, SURF_SHADER } from './detail';
import { FLOORS, FIRST_HOME_FLOOR, FLOOR_HEIGHT, floorBase } from './tower-data';

const HEIGHT = FLOORS * FLOOR_HEIGHT;
const WIDTH = 30;
const DEPTH = 18;
const ORANGE = 0xff6a2b;

// Camera path. Each stop belongs to one screen of text on the home page.
const STOPS = [
  { pos: [-98, 52, 254], look: [6, 64, 0] },
  { pos: [140, 15, 150], look: [0, 47, 0] },
  { pos: [124, 98, 134], look: [0, 70, 0] },
  { pos: [-64, 154, -12], look: [120, 131, 18] } // over the roof, facing the sunrise
].map((s) => ({ pos: new THREE.Vector3(...s.pos), look: new THREE.Vector3(...s.look) }));

const clamp01 = (v) => Math.min(1, Math.max(0, v));
const smooth = (a, b, v) => { const t = clamp01((v - a) / (b - a)); return t * t * (3 - 2 * t); };

// Same layout on every visit
const seeded = (seed) => () => {
  seed = (seed + 0x6d2b79f5) | 0;
  let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
};

const roundedRect = (w, d, r) => {
  const s = new THREE.Shape();
  const x = w / 2; const y = d / 2;
  s.moveTo(-x + r, -y); s.lineTo(x - r, -y); s.quadraticCurveTo(x, -y, x, -y + r);
  s.lineTo(x, y - r); s.quadraticCurveTo(x, y, x - r, y);
  s.lineTo(-x + r, y); s.quadraticCurveTo(-x, y, -x, y - r);
  s.lineTo(-x, -y + r); s.quadraticCurveTo(-x, -y, -x + r, -y);
  return s;
};
const flatExtrude = (shape, height) => new THREE.ExtrudeGeometry(shape, { depth: height, bevelEnabled: false, curveSegments: 5 }).rotateX(-Math.PI / 2);

// A tiling wave normal map made in code, so no texture has to be downloaded
const waveNormals = () => {
  const size = 256; const data = new Uint8Array(size * size * 4); const rnd = seeded(7);
  const waves = Array.from({ length: 26 }, (_, i) => {
    const k = 1 + Math.floor(i / 2.4); const a = rnd() * Math.PI * 2;
    return { kx: Math.round(Math.cos(a) * k), ky: Math.round(Math.sin(a) * k), p: rnd() * 6.28, amp: 0.62 / k };
  });
  for (let y = 0; y < size; y += 1) for (let x = 0; x < size; x += 1) {
    let dx = 0; let dy = 0;
    for (const w of waves) {
      const c = Math.cos(((x * w.kx + y * w.ky) / size) * Math.PI * 2 + w.p) * w.amp;
      dx += c * w.kx; dy += c * w.ky;
    }
    const n = new THREE.Vector3(-dx * 0.32, -dy * 0.32, 1).normalize(); const i = (y * size + x) * 4;
    data[i] = (n.x * 0.5 + 0.5) * 255; data[i + 1] = (n.y * 0.5 + 0.5) * 255; data[i + 2] = (n.z * 0.5 + 0.5) * 255; data[i + 3] = 255;
  }
  const tex = new THREE.DataTexture(data, size, size);
  tex.wrapS = THREE.RepeatWrapping; tex.wrapT = THREE.RepeatWrapping;
  tex.minFilter = THREE.LinearMipmapLinearFilter; tex.magFilter = THREE.LinearFilter;
  tex.generateMipmaps = true; tex.needsUpdate = true;
  return tex;
};

// One palm frond: a rib with leaflets, drawn once on a small canvas
const frondTexture = () => {
  const c = document.createElement('canvas'); c.width = 256; c.height = 128; const g = c.getContext('2d'); const rnd = seeded(5);
  g.lineCap = 'round'; g.lineWidth = 4; g.strokeStyle = '#8c8a4c'; g.beginPath(); g.moveTo(0, 64); g.lineTo(250, 64); g.stroke();
  for (let x = 10; x < 250; x += 5) {
    const len = 60 * Math.sin(Math.PI * Math.min(1, 0.18 + (x / 256) * 0.84)) ** 0.7;
    for (const s of [-1, 1]) {
      g.strokeStyle = `hsl(${72 + rnd() * 20} ${36 + rnd() * 14}% ${30 + rnd() * 18}%)`; g.lineWidth = 3.6;
      g.beginPath(); g.moveTo(x, 64); g.quadraticCurveTo(x + 10, 64 + s * len * 0.5, x + 20 + rnd() * 8, 64 + s * len); g.stroke();
    }
  }
  const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 4; return tex;
};

// A leafy crown made of a few uneven balls
const crownGeometry = (seed, balls) => {
  const rnd = seeded(seed); const parts = [];
  for (const [x, y, z, r] of balls) {
    const ball = new THREE.IcosahedronGeometry(r, 1); const p = ball.attributes.position; const wobble = new Map();
    for (let i = 0; i < p.count; i += 1) {
      const key = `${p.getX(i).toFixed(2)},${p.getY(i).toFixed(2)},${p.getZ(i).toFixed(2)}`;
      if (!wobble.has(key)) wobble.set(key, 0.82 + rnd() * 0.36);
      const k = wobble.get(key); p.setXYZ(i, p.getX(i) * k, p.getY(i) * k * 0.85, p.getZ(i) * k);
    }
    parts.push(ball.translate(x, y, z));
  }
  const merged = mergeGeometries(parts); parts.forEach((g) => g.dispose()); return merged;
};

const NEAR_ONLY = 1; // layer left out of the sea's mirror image, which costs a second drawing of everything in it

export class TowerScene {
  constructor(canvas, { reducedMotion = false, onHover = () => {}, onPick = () => {} } = {}) {
    this.canvas = canvas; this.reducedMotion = reducedMotion;
    this.onHover = onHover; this.onPick = onPick;
    this.progress = 0; this.shownProgress = 0; this.pointer = new THREE.Vector2(); this.sway = new THREE.Vector2();
    this.night = 0; this.wind = 8; this.pickable = false; this.running = false; this.elapsed = 0;
    this.disposables = []; this.frameTimes = []; this.envAltitude = null; this.shift = { x: 0, y: 0 }; this.focus = 0; this.shownFocus = 0;

    this.renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.shadowMap.enabled = true;
    this.quality = Math.min(window.devicePixelRatio || 1, 1.5);
    this.renderer.setPixelRatio(this.quality);

    this.scene = new THREE.Scene();
    this.scene.fog = new THREE.Fog(0xb9d0d8, 500, 3600);
    this.camera = new THREE.PerspectiveCamera(38, 1, 1, 9000); this.camera.layers.enable(NEAR_ONLY);
    this.nightLevel = { value: 0 };
    this.pmrem = new THREE.PMREMGenerator(this.renderer);
    this.envScene = new THREE.Scene();

    this.buildSky(); this.buildGround(); this.buildTower(); this.buildSurroundings();

    this.onPointerMove = this.onPointerMove.bind(this);
    this.onClick = this.onClick.bind(this);
    this.frame = this.frame.bind(this);
    window.addEventListener('pointermove', this.onPointerMove, { passive: true });
    canvas.addEventListener('click', this.onClick);
  }

  keep(item) { this.disposables.push(item); return item; }

  mesh(geometry, material, { cast = true, receive = true } = {}) {
    const m = new THREE.Mesh(this.keep(geometry), this.keep(material));
    m.castShadow = cast; m.receiveShadow = receive; this.scene.add(m); return m;
  }

  instanced(geometry, material, matrices, { cast = true, receive = true } = {}) {
    const m = new THREE.InstancedMesh(this.keep(geometry), this.keep(material), matrices.length);
    matrices.forEach((mat, i) => m.setMatrixAt(i, mat));
    m.castShadow = cast; m.receiveShadow = receive; m.computeBoundingSphere();
    this.scene.add(m); return m;
  }

  buildSky() {
    this.sky = new Sky(); this.sky.scale.setScalar(8000); this.scene.add(this.sky);
    const u = this.sky.material.uniforms;
    u.rayleigh.value = 1.6; u.mieCoefficient.value = 0.006; u.mieDirectionalG.value = 0.8;

    this.nightDome = new THREE.Mesh(
      this.keep(new THREE.SphereGeometry(3900, 24, 16)),
      this.keep(new THREE.ShaderMaterial({
        side: THREE.BackSide, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
        uniforms: { amount: { value: 0 } },
        vertexShader: 'varying vec3 vPos; void main(){ vPos=normalize(position); gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0); }',
        fragmentShader: 'uniform float amount; varying vec3 vPos; void main(){ float h=clamp(vPos.y,0.0,1.0); vec3 c=mix(vec3(0.030,0.075,0.110),vec3(0.006,0.014,0.034),pow(h,0.45)); gl_FragColor=vec4(c*amount,1.0); }'
      }))
    );
    this.nightDome.renderOrder = 1; this.scene.add(this.nightDome);

    const rnd = seeded(21); const stars = [];
    for (let i = 0; i < 900; i += 1) {
      const y = 0.04 + rnd() * 0.96; const a = rnd() * Math.PI * 2; const r = Math.sqrt(1 - y * y);
      stars.push(Math.cos(a) * r * 3700, y * 3700, Math.sin(a) * r * 3700);
    }
    const starGeo = this.keep(new THREE.BufferGeometry());
    starGeo.setAttribute('position', new THREE.Float32BufferAttribute(stars, 3));
    this.stars = new THREE.Points(starGeo, this.keep(new THREE.PointsMaterial({ color: 0xdfe9ff, size: 1.7, sizeAttenuation: false, transparent: true, opacity: 0, fog: false, depthWrite: false })));
    this.scene.add(this.stars);

    this.hemi = new THREE.HemisphereLight(0xcfe4ee, 0x8d8468, 1); this.scene.add(this.hemi);
    this.sun = new THREE.DirectionalLight(0xffffff, 3);
    this.sun.castShadow = true; this.sun.shadow.mapSize.set(2048, 2048);
    Object.assign(this.sun.shadow.camera, { left: -230, right: 230, top: 200, bottom: -200, near: 20, far: 1000 });
    this.sun.shadow.normalBias = 0.6; this.sun.target.position.set(-50, 30, 0);
    this.scene.add(this.sun, this.sun.target);
    this.renderer.shadowMap.autoUpdate = false;

    // What the glass sees below the horizon: land to the west, sea to the east
    const half = (x, color) => { const m = new THREE.Mesh(this.keep(new THREE.PlaneGeometry(4000, 8000).rotateX(-Math.PI / 2)), this.keep(new THREE.MeshBasicMaterial({ color }))); m.position.set(x, -60, 0); this.envScene.add(m); return m.material; };
    this.envLand = half(-2000, 0); this.envSea = half(2000, 0);
  }

  buildGround() {
    this.water = new Water(this.keep(new THREE.PlaneGeometry(7600, 7600)), {
      textureWidth: 384, textureHeight: 384, waterNormals: this.keep(waveNormals()), waterColor: 0x0b3a44, sunColor: 0xffffff, distortionScale: 2.6, fog: true
    });
    this.water.rotation.x = -Math.PI / 2; this.water.position.set(3868, -1.2, 0);
    this.water.material.uniforms.size.value = 1.6;
    // Tint the mirror image, or bright clouds turn the sea white
    this.water.material.fragmentShader = this.water.material.fragmentShader.replace('reflectionSample + specularLight', 'reflectionSample * vec3(0.40, 0.60, 0.66) + specularLight'); this.keep(this.water.material); this.scene.add(this.water);

    // Beach: slopes from the lawn into the sea with a slightly uneven edge
    const beach = new THREE.PlaneGeometry(64, 3600, 16, 180).rotateX(-Math.PI / 2); const p = beach.attributes.position;
    for (let i = 0; i < p.count; i += 1) {
      const x = p.getX(i); const z = p.getZ(i); const t = (x + 32) / 64;
      p.setX(i, x + Math.sin(z * 0.021) * 6 * t + Math.sin(z * 0.057) * 2.4 * t);
      p.setY(i, 0.15 - t * t * 3.4);
    }
    beach.computeVertexNormals();
    this.mesh(beach, withDetail(new THREE.MeshStandardMaterial({ roughness: 1 }), 'sand', SAND), { cast: false }).position.set(68, 0, 0);
    // Breaking waves along the waterline
    const surf = new THREE.PlaneGeometry(34, 1800, 4, 200).rotateX(-Math.PI / 2); const sp = surf.attributes.position;
    for (let i = 0; i < sp.count; i += 1) { const z = sp.getZ(i); sp.setX(i, sp.getX(i) + 17 + 74 + (Math.sin(z * 0.021) * 6 + Math.sin(z * 0.057) * 2.4) * 0.62); }
    this.surfMaterial = new THREE.ShaderMaterial({ ...SURF_SHADER, transparent: true, depthWrite: false, uniforms: { time: { value: 0 }, light: { value: new THREE.Color() } } });
    const surfMesh = this.mesh(surf, this.surfMaterial, { cast: false, receive: false }); surfMesh.position.y = -1.08; surfMesh.renderOrder = 2; surfMesh.layers.set(NEAR_ONLY);
    this.mesh(new THREE.PlaneGeometry(3400, 3600).rotateX(-Math.PI / 2), withDetail(new THREE.MeshStandardMaterial({ roughness: 1 }), 'land', LAND), { cast: false }).position.set(-1663.9, 0.14, 0);
    // Backwater to the west, and the East Coast Road
    this.mesh(new THREE.PlaneGeometry(420, 3600).rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial({ color: 0x2b5a62, roughness: 0.12, metalness: 0.55 }), { cast: false, receive: false }).position.set(-640, 0.3, 0);
    this.mesh(new THREE.PlaneGeometry(15, 3600).rotateX(-Math.PI / 2), withDetail(new THREE.MeshStandardMaterial({ roughness: 0.9 }), 'road', ROAD), { cast: false }).position.set(-88, 0.24, 0);
    const dashes = []; for (let z = -900; z < 900; z += 12) dashes.push(new THREE.Matrix4().makeTranslation(-88, 0.3, z));
    this.instanced(new THREE.PlaneGeometry(0.3, 5).rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial({ color: 0xe8e6dc }), dashes, { cast: false });
  }

  // The floor plates swell and narrow like a slow wave up the building
  plate(floor) {
    const wave = Math.sin(floor * 0.3) * 0.5 + 0.5;
    return { sx: 1 + wave * 0.1, sz: 1 + (1 - wave) * 0.16 };
  }

  buildTower() {
    const m4 = new THREE.Matrix4(); const slabs = []; const rails = []; const glass = []; const fins = []; const lamps = []; const lampColors = [];
    const rnd = seeded(41); const warm = [0xffc37a, 0xffd9a0, 0xffb45e, 0xfff0d2];
    const at = (x, y, z, rot = 0, sx = 1, sy = 1, sz = 1) => m4.clone().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), rot), new THREE.Vector3(sx, sy, sz));

    for (let f = FIRST_HOME_FLOOR; f <= FLOORS + 1; f += 1) {
      const y = floorBase(f); const { sx, sz } = this.plate(f);
      slabs.push(at(0, y - 0.2, 0, 0, sx, 1, sz));
      if (f > FLOORS) break;
      rails.push(at(0, y + 0.15, 0, 0, sx, 1, sz));
      glass.push(at(0, y + FLOOR_HEIGHT / 2, 0));
      const bays = [];
      for (let i = 0; i < 10; i += 1) { const x = -WIDTH / 2 + 1.5 + i * 3; bays.push([x, DEPTH / 2, 0], [x, -DEPTH / 2, Math.PI]); }
      for (let i = 0; i < 6; i += 1) { const z = -DEPTH / 2 + 1.5 + i * 3; bays.push([WIDTH / 2, z, Math.PI / 2], [-WIDTH / 2, z, -Math.PI / 2]); }
      for (const [x, z, rot] of bays) {
        const ox = Math.sin(rot); const oz = Math.cos(rot);
        fins.push(at(x + Math.cos(rot) * 1.5, y + 1.55, z - Math.sin(rot) * 1.5, rot));
        if (rnd() < 0.46) { lamps.push(at(x + ox * 0.05, y + 1.5, z + oz * 0.05, rot)); lampColors.push(new THREE.Color(warm[Math.floor(rnd() * 4)]).multiplyScalar(0.8 + rnd() * 0.9)); }
      }
    }
    const white = withDetail(new THREE.MeshStandardMaterial({ color: 0xe9e5da, roughness: 0.7 }), 'plaster', PLASTER);
    const outline = roundedRect(WIDTH + 5, DEPTH + 5, 5);
    this.instanced(flatExtrude(outline, 0.42), white, slabs);
    const rail = roundedRect(WIDTH + 4.8, DEPTH + 4.8, 4.9); rail.holes.push(roundedRect(WIDTH + 4.6, DEPTH + 4.6, 4.8));
    this.instanced(flatExtrude(rail, 1.05), new THREE.MeshStandardMaterial({ color: 0xbfe0e2, roughness: 0.08, metalness: 0.3, transparent: true, opacity: 0.32 }), rails, { cast: false, receive: false }).layers.set(NEAR_ONLY);
    this.balconies(at, white);
    this.instanced(new THREE.BoxGeometry(WIDTH, FLOOR_HEIGHT - 0.3, DEPTH), withDetail(new THREE.MeshStandardMaterial({ color: 0x5d7f88, roughness: 0.05, metalness: 0.82 }), 'glass', GLASS), glass);
    this.instanced(new THREE.BoxGeometry(0.16, 3, 0.36), new THREE.MeshStandardMaterial({ color: 0xc9c4b8, roughness: 0.5 }), fins, { cast: false }).layers.set(NEAR_ONLY);
    this.lampMaterial = withDetail(new THREE.MeshBasicMaterial({ transparent: true, opacity: 0, depthWrite: false }), 'room', ROOM);
    const lampMesh = this.instanced(new THREE.PlaneGeometry(2.6, 2.5), this.lampMaterial, lamps, { cast: false, receive: false });
    lampColors.forEach((c, i) => lampMesh.setColorAt(i, c)); this.lamps = lampMesh;

    // Podium, pool, stair cores and roof lounge
    const stone = () => withDetail(new THREE.MeshStandardMaterial({ color: 0xbfa988, roughness: 0.85 }), 'stone', STONE);
    const podiumTop = floorBase(FIRST_HOME_FLOOR) - 0.5;
    this.mesh(flatExtrude(roundedRect(74, 44, 6), podiumTop), stone()).position.set(2, 0.1, 2);
    this.podiumGlow = this.mesh(flatExtrude(roundedRect(74.3, 44.3, 6), 5.2), withDetail(new THREE.MeshStandardMaterial({ color: 0x31494f, roughness: 0.12, metalness: 0.6, emissive: 0xffb866, emissiveIntensity: 0 }), 'lobby', LOBBY));
    this.podiumGlow.position.set(2, 1.2, 2);
    this.pool = this.mesh(flatExtrude(roundedRect(15, 30, 4), 0.2), new THREE.MeshStandardMaterial({ color: 0x2fb5c0, roughness: 0.05, metalness: 0.2, emissive: 0x1aa6b5, emissiveIntensity: 0 }), { cast: false });
    this.pool.position.set(29, podiumTop + 0.1, 2);
    const core = new THREE.BoxGeometry(6, HEIGHT + 7, 5.6); core.translate(0, (HEIGHT + 7) / 2, 0);
    this.mesh(core, new THREE.MeshStandardMaterial({ color: 0xd8d2c4, roughness: 0.8 })).position.set(0, 0, -DEPTH / 2 - 1.2);
    this.mesh(flatExtrude(roundedRect(24, 13, 4), 0.5), white).position.set(0, HEIGHT + 4.4, 1);
    this.crown = this.mesh(new THREE.BoxGeometry(18, 3.8, 9), new THREE.MeshStandardMaterial({ color: 0x4b7079, roughness: 0.1, metalness: 0.7, emissive: 0xffb866, emissiveIntensity: 0 }));
    this.crown.position.set(0, HEIGHT + 2.4, 1);

    // One invisible box per floor for picking, plus the selected and held bands
    const zones = []; for (let f = FIRST_HOME_FLOOR; f <= FLOORS; f += 1) zones.push(at(0, floorBase(f) + FLOOR_HEIGHT / 2, 0));
    this.zones = new THREE.InstancedMesh(this.keep(new THREE.BoxGeometry(WIDTH + 6, FLOOR_HEIGHT, DEPTH + 6)), this.keep(new THREE.MeshBasicMaterial()), zones.length);
    zones.forEach((z, i) => this.zones.setMatrixAt(i, z)); this.zones.computeBoundingSphere(); this.zones.updateMatrixWorld();

    const band = flatExtrude(roundedRect(WIDTH + 7, DEPTH + 7.4, 5), FLOOR_HEIGHT - 0.5);
    this.selected = this.mesh(band, new THREE.MeshBasicMaterial({ color: ORANGE, transparent: true, opacity: 0.62, depthWrite: false }), { cast: false, receive: false });
    this.selected.visible = false;
    this.held = new THREE.InstancedMesh(band, this.keep(new THREE.MeshBasicMaterial({ color: 0xffd166, transparent: true, opacity: 0.4, depthWrite: false })), zones.length);
    this.held.count = 0; this.held.frustumCulled = false; this.scene.add(this.held);
    this.raycaster = new THREE.Raycaster();
  }

  // Walls between flats, handrails and plants give each floor its small, uneven detail
  balconies(at, white) {
    const rnd = seeded(77); const walls = []; const bars = []; const plants = [];
    for (let f = FIRST_HOME_FLOOR; f <= FLOORS; f += 1) {
      const y = floorBase(f) + 0.2; const { sx, sz } = this.plate(f); const zEdge = ((DEPTH + 4.6) / 2) * sz; const xEdge = ((WIDTH + 4.6) / 2) * sx;
      const zMid = (DEPTH / 2 + zEdge) / 2; const zLen = zEdge - DEPTH / 2 - 0.15;
      for (const s of [-1, 1]) for (const x of [-7.5, 0, 7.5]) walls.push(at(x, y + 1.42, s * zMid, 0, 0.16, 2.85, zLen));
      bars.push(at(0, y + 1.08, zEdge, 0, WIDTH - 4, 0.07, 0.09), at(0, y + 1.08, -zEdge, 0, WIDTH - 4, 0.07, 0.09), at(xEdge, y + 1.08, 0, 0, 0.09, 0.07, DEPTH - 4), at(-xEdge, y + 1.08, 0, 0, 0.09, 0.07, DEPTH - 4));
      for (let i = 0; i < 9; i += 1) {
        const side = rnd() < 0.7; const s = rnd() < 0.5 ? -1 : 1; const k = 0.1 + rnd() * 0.13;
        plants.push(side ? at((rnd() - 0.5) * (WIDTH - 3), y, s * (zEdge - 0.55), rnd() * 6, k, k * 1.2, k) : at(s * (xEdge - 0.55), y, (rnd() - 0.5) * (DEPTH - 3), rnd() * 6, k, k * 1.2, k));
      }
    }
    // Garden on the podium roof
    const top = floorBase(FIRST_HOME_FLOOR) - 0.4;
    for (let i = 0; i < 70; i += 1) { const a = rnd() * Math.PI * 2; const k = 0.25 + rnd() * 0.5; const x = 2 + Math.cos(a) * (31 + rnd() * 3); const z = 2 + Math.sin(a) * (17.5 + rnd() * 2); if (x < 20 || Math.abs(z - 2) > 16) plants.push(at(x, top, z, rnd() * 6, k, k, k)); }
    const box = new THREE.BoxGeometry(1, 1, 1); this.instanced(box, white, walls); this.instanced(box, new THREE.MeshStandardMaterial({ color: 0x565b5c, roughness: 0.35, metalness: 0.8 }), bars, { cast: false }).layers.set(NEAR_ONLY);
    this.leafMaterial = withDetail(new THREE.MeshStandardMaterial({ color: 0x6f9147, roughness: 0.85 }), 'leaves', LEAVES);
    this.instanced(crownGeometry(3, [[0, 2.6, 0, 2.7]]), this.leafMaterial, plants, { cast: false }).layers.set(NEAR_ONLY);
  }

  buildSurroundings() {
    const rnd = seeded(99); const up = new THREE.Vector3(0, 1, 0);
    const place = (x, y, z, rot, sx, sy = sx, sz = sx) => new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromAxisAngle(up, rot), new THREE.Vector3(sx, sy, sz));

    // Houses stand in rows along the lanes, with trees in the gaps
    const houses = []; const colors = []; const tones = [0xd8cfbc, 0xc4b096, 0xe6dfd0, 0xb4bcb6, 0xbd9880, 0xcdb88a, 0xaab6ba, 0xcfc8bc]; const extras = []; const trees = []; const glows = [];
    for (let col = 0; col < 18; col += 1) for (let row = -52; row < 52; row += 1) {
      const x = -112.5 - col * 17; const z = row * 15 + 7.5; const near = 1 - col / 26; const r = rnd();
      if (r < 0.2) { trees.push(place(x + rnd() * 5, 0, z + rnd() * 4, rnd() * 6.3, 0.8 + rnd() * 0.8)); continue; }
      const h = 3.4 * Math.ceil(1 + Math.pow(rnd(), 1.8) * 4.4 * near); const w = 8 + rnd() * 3.5; const d = 8 + rnd() * 4; const rot = (rnd() - 0.5) * 0.08;
      houses.push(place(x, h / 2, z, rot, w, h, d)); colors.push(new THREE.Color(tones[Math.floor(rnd() * tones.length)]));
      if (rnd() < 0.6) { houses.push(place(x + (rnd() - 0.5) * 3, h + 1.2, z + (rnd() - 0.5) * 3, rot, 3, 2.4, 3.2)); colors.push(colors[colors.length - 1]); }
      if (rnd() < 0.7) extras.push(place(x + (rnd() - 0.5) * (w - 3), h + 0.8, z + (rnd() - 0.5) * (d - 3), 0, 0.8, 1.6, 0.8));
      if (rnd() < 0.4) trees.push(place(x + w / 2 + 1.5, 0, z + rnd() * 6 - 3, rnd() * 6.3, 0.55 + rnd() * 0.6));
      if (rnd() < 0.16) glows.push(x + w / 2 + 1, 5, z);
    }
    const town = this.instanced(new THREE.BoxGeometry(1, 1, 1), withDetail(new THREE.MeshStandardMaterial({ roughness: 0.9 }), 'house', HOUSE, { night: this.nightLevel }), houses);
    colors.forEach((c, i) => town.setColorAt(i, c));
    const tanks = this.instanced(new THREE.CylinderGeometry(1, 1, 1, 10), new THREE.MeshStandardMaterial({ color: 0x1d1f21, roughness: 0.6 }), extras, { cast: false });
    for (let i = 0; i < 190; i += 1) { const x = -52 - rnd() * 26; const z = (rnd() - 0.5) * 620; if (Math.abs(z - 2) > 14) trees.push(place(x, 0, z, rnd() * 6.3, 0.7 + rnd() * 0.9)); }
    for (let i = 0; i < 260; i += 1) { const z = (rnd() - 0.5) * 900; if (Math.abs(z - 2) > 40) trees.push(place(-42 + rnd() * 66, 0, z, rnd() * 6.3, 0.6 + rnd() * 1)); }
    const wood = this.instanced(crownGeometry(4, [[0, 3.2, 0, 2.6], [1.6, 2.4, 0.7, 1.9], [-1.4, 2.7, -0.9, 2]]), this.leafMaterial, trees); [town, tanks, wood].forEach((m) => m.layers.set(NEAR_ONLY));
    for (let z = -860; z < 860; z += 34) glows.push(-79, 8, z);
    const glowGeo = this.keep(new THREE.BufferGeometry()); glowGeo.setAttribute('position', new THREE.Float32BufferAttribute(glows, 3));
    this.glows = new THREE.Points(glowGeo, this.keep(new THREE.PointsMaterial({ color: 0xffc27a, size: 3.4, transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending })));
    this.scene.add(this.glows);

    // Coconut palms: a leaning trunk and drooping fronds
    const trunk = new THREE.CylinderGeometry(0.16, 0.3, 8.6, 5).translate(0, 4.3, 0); const tp = trunk.attributes.position;
    for (let i = 0; i < tp.count; i += 1) tp.setX(i, tp.getX(i) + Math.pow(tp.getY(i) / 8.6, 2) * 1.3);
    const fronds = [];
    for (let i = 0; i < 15; i += 1) {
      const lift = 0.6 + (i % 3) * 1.1; const leaf = new THREE.PlaneGeometry(4.8, 2, 6, 2).rotateX(-Math.PI / 2).translate(2.4, 0, 0); const lp = leaf.attributes.position;
      for (let v = 0; v < lp.count; v += 1) { const t = lp.getX(v) / 4.8; lp.setY(v, t * lift - t * t * (lift + 2.1) - Math.abs(lp.getZ(v)) * 0.45); }
      leaf.computeVertexNormals(); fronds.push(leaf.rotateY(i * 2.4).translate(1.3, 8.6, 0));
    }
    const palms = [];
    for (let i = 0; i < 150; i += 1) palms.push(place(33 + rnd() * 10 + (Math.abs((i / 150 - 0.5) * 900) < 28 ? 8 : 0), 0, (i / 150 - 0.5) * 900 + rnd() * 5, rnd() * 6.3, 0.8 + rnd() * 0.55));
    for (let i = 0; i < 90; i += 1) palms.push(place(-46 - rnd() * 28, 0, (rnd() - 0.5) * 520, rnd() * 6.3, 0.75 + rnd() * 0.5));
    this.instanced(trunk, new THREE.MeshStandardMaterial({ color: 0x8a7358, roughness: 1 }), palms);
    const leafGeo = mergeGeometries(fronds); fronds.forEach((g) => g.dispose());
    this.instanced(leafGeo, new THREE.MeshStandardMaterial({ map: this.keep(frondTexture()), roughness: 0.7, side: THREE.DoubleSide, alphaTest: 0.4 }), palms).layers.set(NEAR_ONLY);

    // Traffic on the ECR and fishing boats off the beach
    this.cars = Array.from({ length: 26 }, (_, i) => ({ z: (rnd() - 0.5) * 1400, dir: i % 2 ? 1 : -1, speed: 11 + rnd() * 9 }));
    this.carMesh = new THREE.InstancedMesh(this.keep(new THREE.BoxGeometry(1.8, 1.4, 4.2)), this.keep(new THREE.MeshStandardMaterial({ roughness: 0.35, metalness: 0.4 })), this.cars.length);
    const paints = [0xffffff, 0xc8ccd0, 0x9c2f22, 0x30474f, 0xf2c14e];
    this.cars.forEach((_, i) => this.carMesh.setColorAt(i, new THREE.Color(paints[i % paints.length]))); this.carMesh.frustumCulled = false; this.carMesh.layers.set(NEAR_ONLY); this.scene.add(this.carMesh);
    const lightGeo = this.keep(new THREE.BufferGeometry()); lightGeo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(this.cars.length * 3), 3));
    this.carLights = new THREE.Points(lightGeo, this.keep(new THREE.PointsMaterial({ color: 0xfff1cf, size: 4.5, transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending })));
    this.carLights.frustumCulled = false; this.scene.add(this.carLights);

    const hull = new THREE.CylinderGeometry(1.15, 0.5, 9.5, 8, 1, false, 0, Math.PI).rotateZ(Math.PI / 2).rotateX(Math.PI / 2).scale(1, 0.8, 1);
    this.keep(hull); const hullMat = this.keep(new THREE.MeshStandardMaterial({ color: ORANGE, roughness: 0.6, side: THREE.DoubleSide }));
    this.boats = [[168, 62], [205, -70], [262, 24], [330, -150], [240, 150]].map(([x, z], i) => {
      const b = new THREE.Mesh(hull, hullMat); b.position.set(x, -0.4, z); b.rotation.y = i * 1.3; this.scene.add(b); return b;
    });
    this.moveTraffic(0);
  }

  moveTraffic(dt) {
    const m = new THREE.Matrix4(); const lights = this.carLights.geometry.attributes.position;
    this.cars.forEach((c, i) => {
      c.z += c.dir * c.speed * dt; if (Math.abs(c.z) > 720) c.z = -c.dir * 720;
      const x = -88 + c.dir * -3.6; this.carMesh.setMatrixAt(i, m.makeTranslation(x, 1, c.z)); lights.setXYZ(i, x, 1.1, c.z + c.dir * 2.4);
    });
    this.carMesh.instanceMatrix.needsUpdate = true; lights.needsUpdate = true;
  }

  setSun({ altitude, direction }) {
    const day = smooth(-4, 14, altitude); this.night = 1 - smooth(-9, 3, altitude); const low = 1 - smooth(2, 26, Math.abs(altitude));
    const u = this.sky.material.uniforms; u.sunPosition.value.copy(direction);
    const moon = new THREE.Vector3(-0.42, 0.72, 0.55);
    const isDay = altitude > -1; const from = isDay ? direction : moon;
    this.sun.position.copy(from).normalize(); if (this.sun.position.y < 0.05) this.sun.position.y = 0.05;
    this.sun.position.multiplyScalar(420).add(this.sun.target.position);
    this.sun.color.set(isDay ? 0xfff4e2 : 0x9db7ff).lerp(new THREE.Color(0xff9a52), isDay ? low * 0.8 : 0);
    this.sun.intensity = isDay ? 0.4 + 2.5 * smooth(-1, 12, altitude) : 0.75 * this.night;
    this.hemi.intensity = 0.42 + 0.1 * day; this.hemi.color.set(0x5d7aa6).lerp(new THREE.Color(0xd4e6ee), day);
    this.scene.fog.color.set(0x07131c).lerp(new THREE.Color(0xb7ced6), day).lerp(new THREE.Color(0xd89a78), low * day * (1 - this.night) * 0.55);
    const w = this.water.material.uniforms; w.sunDirection.value.copy(from).normalize();
    w.sunColor.value.copy(this.sun.color).multiplyScalar(isDay ? 0.9 : 0.25); w.waterColor.value.set(0x03141b).lerp(new THREE.Color(0x1a7481), day);
    this.nightLevel.value = this.night; this.surfMaterial.uniforms.light.value.copy(this.sun.color).lerp(new THREE.Color(0xffffff), 0.5).multiplyScalar(0.07 + 1.15 * day);
    this.envLand.color.setRGB(0.16, 0.17, 0.1).multiplyScalar(0.03 + day); this.envSea.color.setRGB(0.07, 0.16, 0.19).multiplyScalar(0.04 + day);
    this.renderer.toneMappingExposure = 0.95 - 0.47 * day;
    this.nightDome.material.uniforms.amount.value = this.night; this.stars.material.opacity = this.night * 0.9 * (1 - u.cloudCoverage.value * 0.65);
    this.lampMaterial.opacity = this.night; this.lamps.visible = this.night > 0.02;
    this.glows.material.opacity = this.night * 0.85; this.carLights.material.opacity = this.night;
    this.podiumGlow.material.emissiveIntensity = this.night * 0.55; this.crown.material.emissiveIntensity = this.night * 0.7; this.pool.material.emissiveIntensity = this.night * 0.9;

    if (this.envAltitude === null || Math.abs(this.envAltitude - altitude) > 1.5) {
      this.envAltitude = altitude; u.showSunDisc.value = 0;
      this.envScene.add(this.sky, this.nightDome); const target = this.pmrem.fromScene(this.envScene, 0, 1, 9000);
      this.scene.add(this.sky, this.nightDome); u.showSunDisc.value = 1;
      this.envTarget?.dispose(); this.envTarget = target; this.scene.environment = target.texture;
    }
    this.scene.environmentIntensity = 0.4 - 0.12 * day;
    this.renderer.shadowMap.needsUpdate = true; this.draw();
  }

  setWeather({ cloud = 40, wind = 8 }) {
    const u = this.sky.material.uniforms; u.cloudCoverage.value = 0.12 + (cloud / 100) * 0.46; u.cloudDensity.value = 0.25 + (cloud / 100) * 0.4;
    this.wind = wind; this.envAltitude = null;
  }

  setProgress(p) { this.progress = clamp01(p); this.draw(); }
  setPickable(on) { this.pickable = on; if (!on) this.canvas.style.cursor = ''; }
  setSelected(floor) {
    this.selected.visible = Boolean(floor); if (floor) this.selected.position.y = floorBase(floor) + 0.22; this.draw();
  }
  // Raises or lowers the camera towards the chosen floor
  setFocus(floor) { this.focus = floorBase(floor) - 70; this.draw(); }
  setHolds(floors) {
    const m = new THREE.Matrix4(); floors.forEach((f, i) => this.held.setMatrixAt(i, m.makeTranslation(0, floorBase(f) + 0.22, 0)));
    this.held.count = floors.length; this.held.instanceMatrix.needsUpdate = true; this.draw();
  }

  floorAt(event) {
    const box = this.canvas.getBoundingClientRect();
    this.raycaster.setFromCamera(new THREE.Vector2(((event.clientX - box.left) / box.width) * 2 - 1, -((event.clientY - box.top) / box.height) * 2 + 1), this.camera);
    const [hit] = this.raycaster.intersectObject(this.zones); return hit ? hit.instanceId + FIRST_HOME_FLOOR : null;
  }
  onPointerMove(e) {
    this.pointer.set((e.clientX / window.innerWidth) * 2 - 1, (e.clientY / window.innerHeight) * 2 - 1);
    if (!this.pickable || e.target !== this.canvas) return;
    const floor = this.floorAt(e); this.canvas.style.cursor = floor ? 'pointer' : ''; this.onHover(floor);
  }
  onClick(e) { if (!this.pickable) return; const floor = this.floorAt(e); if (floor) this.onPick(floor); }

  resize(width, height) {
    if (!width || !height) return;
    this.size = { width, height }; this.renderer.setSize(width, height, false); this.camera.aspect = width / height;
    // Keep the tower beside the text on wide screens and above it on phones
    const wide = width / height > 1.05; this.shift = wide ? { x: -0.17, y: 0 } : { x: 0, y: 0.17 };
    this.camera.fov = wide ? 38 : 56; this.camera.updateProjectionMatrix(); this.draw();
  }

  placeCamera() {
    const s = this.shownProgress * (STOPS.length - 1); const i = Math.min(Math.floor(s), STOPS.length - 2); const t = smooth(0.12, 0.88, s - i);
    const a = STOPS[i]; const b = STOPS[i + 1]; const { width, height } = this.size;
    // Swing around the tower instead of cutting through it
    const ra = Math.hypot(a.pos.x, a.pos.z); const rb = Math.hypot(b.pos.x, b.pos.z); const aa = Math.atan2(a.pos.z, a.pos.x); let ab = Math.atan2(b.pos.z, b.pos.x);
    if (ab - aa > Math.PI) ab -= Math.PI * 2; if (aa - ab > Math.PI) ab += Math.PI * 2;
    const angle = THREE.MathUtils.lerp(aa, ab, t) + this.sway.x * 0.05; const r = THREE.MathUtils.lerp(ra, rb, t);
    this.camera.position.set(Math.cos(angle) * r, Math.max(3, THREE.MathUtils.lerp(a.pos.y, b.pos.y, t) - this.sway.y * 5), Math.sin(angle) * r);
    const target = a.look.clone().lerp(b.look, t); const near = Math.max(0, 1 - Math.abs(i + t - 2));
    this.camera.position.y += this.shownFocus * near * 0.45; target.y += this.shownFocus * near * 0.55;
    this.camera.lookAt(target);
    const last = smooth(2.2, 2.9, s);
    this.camera.setViewOffset(width, height, width * this.shift.x * (1 - last * 0.25), height * this.shift.y * (1 - last * 0.25 + near * 0.5), width, height);
  }

  // Without the running loop (reduced motion) every change draws one still frame
  draw() {
    if (this.running || !this.size || this.pending) return;
    this.pending = requestAnimationFrame(() => { this.pending = 0; this.shownProgress = this.progress; this.shownFocus = this.focus; this.placeCamera(); this.renderer.render(this.scene, this.camera); });
  }

  start() { if (this.reducedMotion) { this.draw(); return; } if (this.running) return; this.running = true; this.last = performance.now(); this.raf = requestAnimationFrame(this.frame); }
  stop() { this.running = false; cancelAnimationFrame(this.raf); }

  frame(now) {
    if (!this.running) return;
    this.raf = requestAnimationFrame(this.frame); if (!this.size) return;
    const raw = now - this.last; this.last = now; const dt = Math.min(raw / 1000, 0.05); this.elapsed += dt;
    const ease = 1 - Math.exp(-dt * 5); this.shownProgress += (this.progress - this.shownProgress) * ease; this.shownFocus += (this.focus - this.shownFocus) * ease;
    this.sway.lerp(this.pointer, 1 - Math.exp(-dt * 2)); this.placeCamera();
    this.water.material.uniforms.time.value += dt * (0.35 + Math.min(this.wind, 40) / 40); this.sky.material.uniforms.time.value = this.elapsed * (1 + this.wind / 10);
    this.moveTraffic(dt); this.surfMaterial.uniforms.time.value = this.elapsed;
    this.boats.forEach((b, i) => { b.position.y = -0.4 + Math.sin(this.elapsed * 0.9 + i) * 0.28; b.rotation.z = Math.sin(this.elapsed * 0.7 + i * 2) * 0.07; });
    this.renderer.render(this.scene, this.camera); this.adapt(raw);
  }

  // Slower computers get fewer pixels instead of a jerky page
  adapt(ms) {
    if (ms > 250) return; this.frameTimes.push(ms); if (this.frameTimes.length < 45) return;
    const median = this.frameTimes.sort((a, b) => a - b)[22]; this.frameTimes = [];
    if (median > 33 && this.quality > 0.72) { this.quality = Math.max(0.72, this.quality * 0.85); this.renderer.setPixelRatio(this.quality); this.renderer.setSize(this.size.width, this.size.height, false); }
  }

  dispose() {
    this.stop(); cancelAnimationFrame(this.pending); window.removeEventListener('pointermove', this.onPointerMove); this.canvas.removeEventListener('click', this.onClick);
    this.disposables.forEach((d) => d.dispose()); this.scene.traverse((o) => { if (o.isInstancedMesh) o.dispose(); });
    this.zones.dispose(); this.sky.material.dispose(); this.sky.geometry.dispose(); this.envTarget?.dispose(); this.pmrem.dispose(); this.renderer.dispose();
  }
}
