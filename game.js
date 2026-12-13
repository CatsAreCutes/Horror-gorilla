import * as THREE from "https://cdn.jsdelivr.net/npm/three@0.180.0/build/three.module.js";

/* NIGHTWATCH — procedural hospital environment and physical Quest locomotion */
const $ = (selector) => document.querySelector(selector);
const root = $("#game");
const menu = $("#menu");
const hud = $("#hud");
const pauseScreen = $("#pauseScreen");
const procedurePanel = $("#procedurePanel");
const messageEl = $("#message");
const promptEl = $("#prompt");
const objectiveEl = $("#objective");
const shiftLabel = $("#shiftLabel");
const clockLabel = $("#clockLabel");
const interactButton = $("#interactButton");
const flashEl = $("#flash");

const scene = new THREE.Scene();
scene.background = new THREE.Color(0x111b20);
scene.fog = new THREE.FogExp2(0x111b20, 0.0088);

const playerRig = new THREE.Group();
scene.add(playerRig);
const camera = new THREE.PerspectiveCamera(76, innerWidth / innerHeight, 0.06, 240);
camera.position.set(0, 1.65, 0);
playerRig.add(camera);
playerRig.position.set(0, 0, 7.5);

// Player capsule begins exactly at floor level. In VR, local-floor supplies head height.
const bodyCollider = new THREE.Mesh(
  new THREE.CapsuleGeometry(0.29, 0.54, 4, 9),
  new THREE.MeshBasicMaterial({ transparent: true, opacity: 0, depthWrite: false })
);
bodyCollider.position.y = 0.56;
bodyCollider.visible = false;
playerRig.add(bodyCollider);

// A small visible scrub-top torso sits low on the rig, so looking down does not reveal a floating camera.
const avatarBody = new THREE.Group();
const torso = new THREE.Mesh(
  new THREE.CapsuleGeometry(0.29, 0.34, 5, 10),
  new THREE.MeshStandardMaterial({ color: 0x344d54, roughness: 0.98 })
);
torso.position.set(0, 0.42, 0.12);
torso.scale.set(1, 1, 0.78);
avatarBody.add(torso);
const chestSeam = new THREE.Mesh(
  new THREE.BoxGeometry(0.025, 0.39, 0.012),
  new THREE.MeshStandardMaterial({ color: 0x9aadb0, roughness: 1 })
);
chestSeam.position.set(0, 0.43, -0.105);
avatarBody.add(chestSeam);
playerRig.add(avatarBody);

const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: "high-performance" });
renderer.setPixelRatio(Math.min(devicePixelRatio, 1.45));
renderer.setSize(innerWidth, innerHeight);
renderer.xr.enabled = true;
renderer.xr.setReferenceSpaceType("local-floor");
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.12;
root.appendChild(renderer.domElement);

const hemi = new THREE.HemisphereLight(0xc8d9df, 0x293237, 1.15);
scene.add(hemi);
const fill = new THREE.AmbientLight(0x82969d, 0.28);
scene.add(fill);
const keyLight = new THREE.DirectionalLight(0xd6e2e2, 0.48);
keyLight.position.set(-8, 18, 7);
scene.add(keyLight);

function canvasTexture(draw, width = 512, height = 512) {
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext("2d");
  draw(ctx, width, height);
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.wrapS = texture.wrapT = THREE.RepeatWrapping;
  texture.anisotropy = Math.min(renderer.capabilities.getMaxAnisotropy(), 4);
  return texture;
}

const floorTexture = canvasTexture((ctx, w, h) => {
  ctx.fillStyle = "#535e61";
  ctx.fillRect(0, 0, w, h);
  const tile = 64;
  for (let y = 0; y < h; y += tile) {
    for (let x = 0; x < w; x += tile) {
      const shade = 77 + Math.floor(Math.random() * 9);
      ctx.fillStyle = "rgb(" + shade + "," + (shade + 8) + "," + (shade + 10) + ")";
      ctx.fillRect(x + 2, y + 2, tile - 4, tile - 4);
      ctx.strokeStyle = "rgba(17,27,30,.38)";
      ctx.lineWidth = 2;
      ctx.strokeRect(x + 1, y + 1, tile - 2, tile - 2);
    }
  }
  ctx.globalAlpha = 0.08;
  for (let i = 0; i < 1400; i++) {
    ctx.fillStyle = i % 2 ? "#10191d" : "#d4dfe0";
    ctx.fillRect(Math.random() * w, Math.random() * h, 2, 2);
  }
  ctx.globalAlpha = 1;
});
floorTexture.repeat.set(1.7, 2.6);

const wallTexture = canvasTexture((ctx, w, h) => {
  ctx.fillStyle = "#a4afb0";
  ctx.fillRect(0, 0, w, h);
  ctx.fillStyle = "rgba(255,255,255,.1)";
  for (let y = 14; y < h; y += 42) ctx.fillRect(0, y, w, 2);
  ctx.strokeStyle = "rgba(45,61,66,.08)";
  ctx.lineWidth = 1;
  for (let x = 10; x < w; x += 48) {
    ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, h); ctx.stroke();
  }
  ctx.globalAlpha = 0.08;
  for (let i = 0; i < 850; i++) {
    ctx.fillStyle = i % 2 ? "#28383d" : "#f4f6f4";
    ctx.fillRect(Math.random() * w, Math.random() * h, 2, 3);
  }
  ctx.globalAlpha = 1;
});
const wallMat = new THREE.MeshStandardMaterial({ map: wallTexture, color: 0xd0d8d6, roughness: 0.96 });
const floorMat = new THREE.MeshStandardMaterial({ map: floorTexture, roughness: 0.88 });
const ceilingMat = new THREE.MeshStandardMaterial({ color: 0x475257, roughness: 1 });
const trimMat = new THREE.MeshStandardMaterial({ color: 0xb8c3c2, roughness: 0.78 });
const darkMat = new THREE.MeshStandardMaterial({ color: 0x26343a, roughness: 0.88 });
const doorMat = new THREE.MeshStandardMaterial({ color: 0x52666a, roughness: 0.85 });
const metalMat = new THREE.MeshStandardMaterial({ color: 0x7c898a, metalness: 0.62, roughness: 0.38 });
const bedMat = new THREE.MeshStandardMaterial({ color: 0xd4dada, roughness: 0.98 });
const sheetMat = new THREE.MeshStandardMaterial({ color: 0x9fb4b6, roughness: 1 });
const blanketMat = new THREE.MeshStandardMaterial({ color: 0x53727a, roughness: 1 });
const screenMat = new THREE.MeshStandardMaterial({ color: 0x14272c, emissive: 0x1a4248, emissiveIntensity: 0.72, roughness: 0.36 });
const lightMat = new THREE.MeshBasicMaterial({ color: 0xdde9e7 });
const anomalyMat = new THREE.MeshStandardMaterial({ color: 0x182428, roughness: 0.48, metalness: 0.16 });
const cyanMat = new THREE.MeshStandardMaterial({ color: 0x7ad1d1, emissive: 0x1a777a, emissiveIntensity: 1.3 });

function box(parent, position, size, material, rotation = null) {
  const mesh = new THREE.Mesh(new THREE.BoxGeometry(size[0], size[1], size[2]), material);
  mesh.position.set(position[0], position[1], position[2]);
  if (rotation) mesh.rotation.set(rotation[0], rotation[1], rotation[2]);
  parent.add(mesh);
  return mesh;
}
function addCollider(x, z, width, depth) {
  colliders.push({ x, z, halfX: width / 2, halfZ: depth / 2 });
}
function makeLabel(text, width = 2.4, height = 0.48, background = "#263b41") {
  const canvas = document.createElement("canvas");
  canvas.width = 768; canvas.height = 160;
  const ctx = canvas.getContext("2d");
  ctx.fillStyle = background; ctx.fillRect(0, 0, 768, 160);
  ctx.strokeStyle = "#b9c9c9"; ctx.lineWidth = 5; ctx.strokeRect(4, 4, 760, 152);
  ctx.fillStyle = "#e4eded"; ctx.textAlign = "center"; ctx.textBaseline = "middle";
  ctx.font = "bold 54px Arial"; ctx.fillText(text, 384, 83, 720);
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  const mesh = new THREE.Mesh(
    new THREE.PlaneGeometry(width, height),
    new THREE.MeshBasicMaterial({ map: texture, side: THREE.DoubleSide })
  );
  return mesh;
}
function makePoster(title, lines, width = 0.9, height = 1.15) {
  const canvas = document.createElement("canvas");
  canvas.width = 320; canvas.height = 420;
  const ctx = canvas.getContext("2d");
  ctx.fillStyle = "#e2e5df"; ctx.fillRect(0, 0, 320, 420);
  ctx.fillStyle = "#405b60"; ctx.fillRect(0, 0, 320, 72);
  ctx.fillStyle = "#eff4f1"; ctx.font = "bold 25px Arial"; ctx.fillText(title, 18, 45);
  ctx.fillStyle = "#52666a"; ctx.font = "18px Arial";
  lines.forEach((line, i) => ctx.fillText(line, 20, 120 + i * 39));
  ctx.strokeStyle = "#acb7b4"; ctx.lineWidth = 7; ctx.strokeRect(4, 4, 312, 412);
  const texture = new THREE.CanvasTexture(canvas); texture.colorSpace = THREE.SRGBColorSpace;
  return new THREE.Mesh(new THREE.PlaneGeometry(width, height), new THREE.MeshStandardMaterial({ map: texture, roughness: 1 }));
}

const hospital = new THREE.Group();
scene.add(hospital);
const hallCenters = [-22, 0, 22];
const roomSlots = [-14, -32, -50];
const roomCatalog = [];
const hallLights = [];
const colliders = [];
const hospitalObjects = [];
let shiftObjects = new THREE.Group();
scene.add(shiftObjects);
let interactables = [];
let activeEndlessDoor = null;
let selectedEndlessHall = 0;
let endlessGroup = new THREE.Group();
scene.add(endlessGroup);
endlessGroup.visible = false;
let endlessLights = [];

function buildFluorescent(parent, x, z, y = 3.28, intensity = 1.15) {
  box(parent, [x, y, z], [1.65, 0.075, 0.42], darkMat);
  box(parent, [x, y - 0.045, z], [1.48, 0.025, 0.31], lightMat);
  const point = new THREE.PointLight(0xc7e0e2, intensity, 13, 1.65);
  point.position.set(x, y - 0.2, z);
  parent.add(point);
  hallLights.push({ light: point, base: intensity, phase: Math.random() * 10 });
}
function buildClock(parent, x, y, z, rotationY = 0) {
  const group = new THREE.Group();
  group.position.set(x, y, z);
  group.rotation.y = rotationY;
  const rim = new THREE.Mesh(new THREE.CylinderGeometry(0.34, 0.34, 0.09, 28), metalMat);
  rim.rotation.x = Math.PI / 2; group.add(rim);
  const face = new THREE.Mesh(new THREE.CircleGeometry(0.29, 28), new THREE.MeshBasicMaterial({ color: 0xe1e5dc }));
  face.position.z = 0.052; group.add(face);
  for (let i = 0; i < 12; i++) {
    const a = i / 12 * Math.PI * 2;
    const tick = box(group, [Math.sin(a) * 0.235, Math.cos(a) * 0.235, 0.066], [0.022, 0.05, 0.008], darkMat);
    tick.rotation.z = -a;
  }
  const hand1 = box(group, [0.018, 0.06, 0.075], [0.025, 0.15, 0.012], darkMat, [0, 0, -0.3]);
  const hand2 = box(group, [0.045, -0.02, 0.08], [0.19, 0.018, 0.012], darkMat, [0, 0, 0.35]);
  parent.add(group);
  return { group, hand1, hand2 };
}

function buildBed(parent, x, z, occupied = false) {
  const bed = new THREE.Group();
  bed.position.set(x, 0, z);
  box(bed, [0, 0.28, 0], [1.26, 0.12, 2.25], metalMat);
  box(bed, [0, 0.48, 0], [1.22, 0.28, 2.18], bedMat);
  box(bed, [0, 0.64, -0.76], [0.82, 0.14, 0.44], sheetMat);
  box(bed, [0, 0.65, 0.25], [1.12, 0.11, 1.08], blanketMat);
  for (const sx of [-0.52, 0.52]) {
    for (const sz of [-0.92, 0.92]) {
      box(bed, [sx, 0.14, sz], [0.075, 0.28, 0.075], metalMat);
      const wheel = new THREE.Mesh(new THREE.TorusGeometry(0.07, 0.025, 5, 10), darkMat);
      wheel.rotation.y = Math.PI / 2; wheel.position.set(sx, 0.07, sz); bed.add(wheel);
    }
    box(bed, [sx, 0.67, 0], [0.055, 0.48, 2.05], metalMat);
  }
  box(bed, [0, 0.9, -1.1], [1.25, 0.11, 0.09], metalMat);
  box(bed, [0, 0.9, 1.1], [1.25, 0.11, 0.09], metalMat);

  const monitor = new THREE.Group();
  box(monitor, [0, 0, 0], [0.55, 0.43, 0.13], darkMat);
  const screen = box(monitor, [0, 0.015, 0.075], [0.45, 0.32, 0.018], screenMat);
  const trace = new THREE.Line(
    new THREE.BufferGeometry().setFromPoints([
      new THREE.Vector3(-0.18, -0.035, 0.09), new THREE.Vector3(-0.1, -0.035, 0.09),
      new THREE.Vector3(-0.06, 0.07, 0.09), new THREE.Vector3(-0.01, -0.12, 0.09),
      new THREE.Vector3(0.04, 0.02, 0.09), new THREE.Vector3(0.18, 0.02, 0.09)
    ]),
    new THREE.LineBasicMaterial({ color: 0x78d1c5 })
  );
  monitor.add(trace);
  monitor.position.set(0.82, 1.17, -0.8);
  bed.add(monitor);

  const iv = new THREE.Group();
  const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.035, 1.8, 8), metalMat);
  pole.position.y = 0.9; iv.add(pole);
  const bag = new THREE.Mesh(new THREE.BoxGeometry(0.25, 0.4, 0.12), new THREE.MeshStandardMaterial({ color: 0xb9d3d0, transparent: true, opacity: 0.78 }));
  bag.position.set(0, 1.55, 0); iv.add(bag);
  for (const sx of [-0.22, 0.22]) box(iv, [sx, 0.07, 0], [0.45, 0.04, 0.06], metalMat);
  iv.position.set(-0.86, 0, 0.82); bed.add(iv);

  if (occupied) {
    const patient = new THREE.Group();
    const head = new THREE.Mesh(new THREE.SphereGeometry(0.19, 14, 12), new THREE.MeshStandardMaterial({ color: 0xb5a69a, roughness: 1 }));
    head.position.set(0, 0.84, -0.76); patient.add(head);
    const body = new THREE.Mesh(new THREE.CapsuleGeometry(0.22, 0.65, 4, 9), blanketMat);
    body.position.set(0, 0.73, 0.02); body.rotation.x = Math.PI / 2; patient.add(body);
    bed.add(patient);
  }

  parent.add(bed);
  return bed;
}

function buildRoom(hallX, side, z, roomNumber) {
  const room = new THREE.Group();
  const centerX = hallX + side * 6.95;
  room.position.set(centerX, 0, z);
  room.rotation.y = side > 0 ? 0 : Math.PI;

  box(room, [0, 0.015, 0], [7.0, 0.08, 7.1], floorMat);
  box(room, [3.55, 1.7, 0], [0.22, 3.4, 7.1], wallMat);
  box(room, [0.1, 1.7, -3.55], [6.9, 3.4, 0.22], wallMat);
  box(room, [0.1, 1.7, 3.55], [6.9, 3.4, 0.22], wallMat);
  box(room, [0, 3.42, 0], [7.0, 0.18, 7.1], ceilingMat);
  box(room, [3.41, 0.14, 0], [0.12, 0.22, 7.0], trimMat);

  // A partly-open door and a chunky frame make the room entrance readable.
  box(room, [-3.42, 1.18, -1.35], [0.16, 2.36, 0.16], trimMat);
  box(room, [-3.42, 1.18, 1.35], [0.16, 2.36, 0.16], trimMat);
  box(room, [-3.42, 2.38, 0], [0.16, 0.16, 2.85], trimMat);
  const ajar = box(room, [-3.18, 1.12, -0.48], [0.12, 2.22, 1.55], doorMat);
  ajar.rotation.y = -0.13;
  box(room, [-3.08, 1.12, -0.88], [0.03, 0.42, 0.44], screenMat);

  const roomSign = makeLabel("ROOM " + roomNumber, 1.55, 0.34, "#31474d");
  roomSign.position.set(-3.53, 2.72, 0);
  roomSign.rotation.y = side > 0 ? Math.PI / 2 : -Math.PI / 2;
  room.add(roomSign);

  const bed = buildBed(room, 0.55, 0.28, false);
  addCollider(centerX + side * 0.55, z + 0.28, 1.35, 2.35);
  box(room, [-1.75, 0.66, 2.2], [0.95, 1.28, 0.72], darkMat);
  addCollider(centerX - side * 1.75, z + 2.2, 1.0, 0.82);
  box(room, [-1.75, 1.33, 2.2], [1.0, 0.08, 0.76], trimMat);
  for (const y of [0.42, 0.76, 1.08]) box(room, [-1.75, y, 2.58], [0.78, 0.035, 0.035], metalMat);
  const chair = new THREE.Group();
  box(chair, [0, 0.48, 0], [0.72, 0.12, 0.7], doorMat);
  box(chair, [0, 0.9, 0.3], [0.72, 0.8, 0.12], doorMat);
  for (const sx of [-0.28, 0.28]) for (const sz of [-0.25, 0.25]) box(chair, [sx, 0.22, sz], [0.055, 0.42, 0.055], metalMat);
  chair.position.set(1.85, 0, 2.0);
  room.add(chair);
  addCollider(centerX + side * 1.85, z + 2.0, 0.82, 0.82);

  const curtainRail = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 2.8, 7), metalMat);
  curtainRail.rotation.z = Math.PI / 2;
  curtainRail.position.set(1.0, 2.45, -1.5);
  room.add(curtainRail);
  for (let i = 0; i < 5; i++) {
    const curtain = box(room, [0.15 + i * 0.34, 1.62, -1.5], [0.34, 1.6, 0.045],
      new THREE.MeshStandardMaterial({ color: 0x8da9aa, roughness: 1, transparent: true, opacity: 0.8 }));
    curtain.rotation.y = (i % 2 ? 0.04 : -0.04);
  }

  const poster = makePoster("PATIENT CARE", ["Please use call bell", "Keep this area clear", "Thank you"], 0.78, 1.0);
  poster.position.set(3.36, 2.0, 2.2);
  poster.rotation.y = side > 0 ? Math.PI / 2 : -Math.PI / 2;
  room.add(poster);

  for (const [x, zc, w, d] of [
    [3.55, -3.55, 0.3, 7.1], [0.1, -3.55, 6.9, 0.3], [0.1, 3.55, 6.9, 0.3]
  ]) {
    const worldX = centerX + (side > 0 ? x : -x);
    const worldZ = z + zc;
    addCollider(worldX, worldZ, w, d);
  }

  hospital.add(room);
  const entryX = hallX + side * 4.35;
  const roomInfo = {
    x: centerX, z, hallX, side, number: roomNumber, group: room, bed,
    entry: new THREE.Vector3(entryX, 0, z)
  };
  roomCatalog.push(roomInfo);
  return roomInfo;
}

function buildHallway(cx, index) {
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(7.2, 74), floorMat);
  floor.rotation.x = -Math.PI / 2;
  floor.position.set(cx, 0, -34);
  hospital.add(floor);

  const ceiling = box(hospital, [cx, 3.48, -34], [7.35, 0.2, 74], ceilingMat);
  for (const side of [-1, 1]) {
    const wallX = cx + side * 3.62;
    let current = 2;
    for (const opening of roomSlots) {
      const segmentEnd = opening + 1.72;
      const length = current - segmentEnd;
      if (length > 0.2) {
        box(hospital, [wallX, 1.72, (current + segmentEnd) / 2], [0.24, 3.44, length], wallMat);
        addCollider(wallX, (current + segmentEnd) / 2, 0.3, length);
      }
      current = opening - 1.72;
    }
    const lastLength = current - (-71);
    if (lastLength > 0.2) {
      box(hospital, [wallX, 1.72, (current - 71) / 2], [0.24, 3.44, lastLength], wallMat);
      addCollider(wallX, (current - 71) / 2, 0.3, lastLength);
    }
  }

  // Hallway baseboards, ceiling panels, doors, and wall fixtures.
  for (const side of [-1, 1]) {
    box(hospital, [cx + side * 3.49, 0.15, -34], [0.06, 0.25, 70], trimMat);
    for (const z of roomSlots) {
      const jambX = cx + side * 3.63;
      box(hospital, [jambX, 1.18, z - 1.57], [0.18, 2.36, 0.16], trimMat);
      box(hospital, [jambX, 1.18, z + 1.57], [0.18, 2.36, 0.16], trimMat);
      box(hospital, [jambX, 2.34, z], [0.18, 0.16, 3.26], trimMat);
      // Slightly open door slab, leaving a clear walk-through gap.
      const slab = box(hospital, [cx + side * 3.53, 1.1, z - 0.72], [0.1, 2.18, 1.55], doorMat);
      slab.rotation.y = side * 0.04;
      box(hospital, [cx + side * 3.47, 1.13, z - 0.92], [0.035, 0.43, 0.35], metalMat);
      buildRoom(cx, side, z, String(100 + index * 20 + (side > 0 ? 1 : 2) + Math.abs(z) / 2).replace(".", ""));
    }
  }

  for (let z = -7; z >= -64; z -= 9.5) {
    buildFluorescent(hospital, cx, z, 3.29, 0.9 + Math.random() * 0.3);
  }

  // Recessed wall panels and occasional posters break up the repeating corridor.
  for (const z of [-8, -25, -43, -61]) {
    box(hospital, [cx - 3.48, 1.55, z], [0.035, 0.9, 1.25], darkMat);
    box(hospital, [cx - 3.45, 1.62, z], [0.02, 0.64, 0.98], screenMat);
    const poster = makePoster("WARD NOTICE", ["Quiet after 10 PM", "Wash hands", "Staff only"], 0.78, 1.02);
    poster.position.set(cx + 3.46, 1.9, z + 3.1);
    poster.rotation.y = -Math.PI / 2;
    hospital.add(poster);
  }
}

function buildLobby() {
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(61, 15), floorMat);
  floor.rotation.x = -Math.PI / 2;
  floor.position.set(0, 0, 6.0);
  hospital.add(floor);
  box(hospital, [0, 3.5, 6], [61, 0.22, 15], ceilingMat);
  box(hospital, [0, 1.72, 13.4], [61, 3.44, 0.28], wallMat);
  addCollider(0, 13.55, 61, 0.35);
  for (const x of [-28, 28]) {
    box(hospital, [x, 1.72, 6], [0.25, 3.44, 15], wallMat);
    addCollider(x, 6, 0.3, 15);
  }
  for (const x of [-25, -16, -8, 0, 8, 16, 25]) buildFluorescent(hospital, x, 5.5, 3.32, 0.8);

  const desk = new THREE.Group();
  desk.position.set(0, 0, 10.2);
  box(desk, [0, 0.72, 0], [6.3, 1.35, 1.5], darkMat);
  box(desk, [0, 1.42, 0], [6.48, 0.12, 1.62], trimMat);
  for (const x of [-1.8, 0, 1.8]) {
    box(desk, [x, 2.0, -0.34], [1.05, 0.85, 0.12], darkMat);
    box(desk, [x, 2.0, -0.265], [0.88, 0.64, 0.025], screenMat);
  }
  hospital.add(desk);
  const sign = makeLabel("NURSES  STATION", 5.2, 0.72, "#263c42");
  sign.position.set(0, 2.85, 9.25);
  hospital.add(sign);

  const clock = buildClock(hospital, -6.4, 2.48, 6.1);
  hospitalObjects.push(clock);
  const directory = makePoster("NIGHT STAFF", ["WEST WARD  ←", "CENTRAL WARD", "→ EAST WARD"], 1.4, 1.8);
  directory.position.set(9.7, 1.8, 13.23);
  directory.rotation.y = Math.PI;
  hospital.add(directory);
  for (const x of [-10, 10]) {
    const bench = new THREE.Group();
    box(bench, [0, 0.6, 0], [2.3, 0.16, 0.62], doorMat);
    box(bench, [0, 0.94, 0.24], [2.3, 0.72, 0.12], doorMat);
    for (const xx of [-0.9, 0.9]) box(bench, [xx, 0.29, 0], [0.07, 0.58, 0.07], metalMat);
    bench.position.set(x, 0, 5.8);
    hospital.add(bench);
  }
  const plant = new THREE.Group();
  const pot = new THREE.Mesh(new THREE.CylinderGeometry(0.3, 0.22, 0.55, 12), darkMat);
  pot.position.y = 0.28; plant.add(pot);
  for (let i = 0; i < 7; i++) {
    const leaf = new THREE.Mesh(new THREE.ConeGeometry(0.12, 1.0, 6), new THREE.MeshStandardMaterial({ color: 0x536f60, roughness: 1 }));
    leaf.position.set(Math.sin(i * 2.4) * 0.23, 0.9 + (i % 3) * 0.12, Math.cos(i * 2.4) * 0.23);
    leaf.rotation.z = Math.sin(i * 2.4) * 0.35;
    plant.add(leaf);
  }
  plant.position.set(-25.2, 0, 10.5); hospital.add(plant);
}

buildLobby();
hallCenters.forEach((cx, index) => buildHallway(cx, index));

// Long corridor appears far beyond the selected ward, with repeating doors and lamps.
function buildEndlessWard() {
  endlessGroup.clear();
  endlessLights = [];
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(7.2, 240), floorMat);
  floor.rotation.x = -Math.PI / 2; floor.position.set(0, 0, -116);
  endlessGroup.add(floor);
  box(endlessGroup, [0, 3.48, -116], [7.35, 0.2, 240], ceilingMat);
  for (const x of [-3.62, 3.62]) {
    box(endlessGroup, [x, 1.72, -116], [0.24, 3.44, 240], wallMat);
    for (const z of [-12, -30, -48, -66, -84, -102, -120, -138, -156, -174, -192, -210]) {
      const door = box(endlessGroup, [x * 0.985, 1.12, z], [0.1, 2.22, 1.65], doorMat);
      door.rotation.y = x > 0 ? 0.04 : -0.04;
      box(endlessGroup, [x * 0.99, 1.15, z - 0.52], [0.025, 0.46, 0.48], screenMat);
    }
    // Endless-ward wall collision is handled in the endless-local movement bounds.
  }
  for (let z = -8; z >= -228; z -= 9) {
    box(endlessGroup, [0, 3.3, z], [1.5, 0.06, 0.36], lightMat);
    const lamp = new THREE.PointLight(0xb9d2d4, 0.72, 12, 1.7);
    lamp.position.set(0, 3.0, z); endlessGroup.add(lamp);
    endlessLights.push(lamp);
  }
  const exitLabel = makeLabel("← HOSPITAL", 2.5, 0.55, "#21353b");
  exitLabel.position.set(0, 2.6, 0.0);
  endlessGroup.add(exitLabel);
  for (const z of [-36, -91, -147, -204]) {
    const chair = new THREE.Group();
    box(chair, [0, 0.48, 0], [0.75, 0.13, 0.72], darkMat);
    box(chair, [0, 0.94, 0.28], [0.75, 0.82, 0.12], darkMat);
    for (const x of [-0.3, 0.3]) box(chair, [x, 0.22, 0], [0.06, 0.42, 0.06], metalMat);
    chair.position.set(z % 2 ? 1.8 : -1.7, 0, z);
    endlessGroup.add(chair);
  }
}
buildEndlessWard();
endlessGroup.visible = false;

const figure = new THREE.Group();
const figureMat = new THREE.MeshStandardMaterial({ color: 0x070b0d, roughness: 1 });
const figureBody = new THREE.Mesh(new THREE.CapsuleGeometry(0.31, 1.02, 4, 7), figureMat);
figureBody.position.y = 1.0; figure.add(figureBody);
const figureHead = new THREE.Mesh(new THREE.SphereGeometry(0.26, 10, 8), figureMat);
figureHead.position.y = 1.78; figure.add(figureHead);
const figureEyes = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.025, 0.02), new THREE.MeshBasicMaterial({ color: 0x8b9997 }));
figureEyes.position.set(0, 1.8, -0.24); figure.add(figureEyes);
figure.visible = false; scene.add(figure);

// Quest controller hands and elbow-connected arms.
const vrHands = [];
const handPlant = [{ active: false, anchor: new THREE.Vector3() }, { active: false, anchor: new THREE.Vector3() }];
const pairPlant = { active: false, anchor: new THREE.Vector3() };
const handVelocity = new THREE.Vector3();
let handMovementActive = false;

function createHand(controller, index) {
  const hand = new THREE.Group();
  const skin = new THREE.MeshStandardMaterial({ color: 0x9d7864, roughness: 0.88 });
  const palm = new THREE.Mesh(new THREE.SphereGeometry(0.108, 14, 12), skin);
  palm.scale.set(1.05, 0.72, 1.28);
  hand.add(palm);
  for (let finger = 0; finger < 3; finger++) {
    const digit = new THREE.Mesh(new THREE.CapsuleGeometry(0.022, 0.105, 2, 6), skin);
    digit.rotation.x = Math.PI / 2;
    digit.position.set((finger - 1) * 0.052, -0.005, -0.125);
    hand.add(digit);
  }
  const thumb = new THREE.Mesh(new THREE.CapsuleGeometry(0.024, 0.08, 2, 6), skin);
  thumb.rotation.set(0.15, 0.1, index === 0 ? 0.85 : -0.85);
  thumb.position.set(index === 0 ? -0.105 : 0.105, -0.01, -0.035);
  hand.add(thumb);
  controller.add(hand);

  const upperArm = new THREE.Line(
    new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(), new THREE.Vector3()]),
    new THREE.LineBasicMaterial({ color: 0x425a5e })
  );
  const forearm = new THREE.Line(
    new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(), new THREE.Vector3()]),
    new THREE.LineBasicMaterial({ color: 0x52696c })
  );
  const elbow = new THREE.Mesh(new THREE.SphereGeometry(0.075, 9, 8), new THREE.MeshStandardMaterial({ color: 0x40565b }));
  scene.add(upperArm, forearm, elbow);
  return { controller, hand, upperArm, forearm, elbow };
}
for (let i = 0; i < 2; i++) {
  const controller = renderer.xr.getController(i);
  playerRig.add(controller);
  const parts = createHand(controller, i);
  controller.addEventListener("selectstart", () => {
    if (running && !paused && !procedureOpen) interact();
  });
  vrHands.push(parts);
}

// Scanner attached near the right wrist: a harmless anomaly-reading tool.
const scanner = new THREE.Group();
box(scanner, [0, 0, -0.05], [0.14, 0.2, 0.32], darkMat);
box(scanner, [0, 0, -0.22], [0.09, 0.1, 0.12], cyanMat);
const scannerLens = new THREE.Mesh(new THREE.CircleGeometry(0.07, 16), new THREE.MeshBasicMaterial({ color: 0x8be5dd }));
scannerLens.position.set(0, 0, -0.285); scanner.add(scannerLens);
vrHands[1].controller.add(scanner);
scanner.position.set(0.08, -0.07, -0.17);
scanner.rotation.x = -0.18;

const keys = Object.create(null);
let running = false;
let paused = false;
let procedureOpen = false;
let yaw = 0;
let pitch = 0;
let lastTime = 0;
let messageTimer = 0;
let shiftNumber = 1;
let shiftRemaining = 240;
let endlessRemaining = 0;
let inEndless = false;
let endlessLocked = false;
let endlessReturn = new THREE.Vector3(0, 0, 7.5);
let endlessX = 70;
let patientsDone = 0;
let anomaliesDone = 0;
let patientGoal = 2;
let anomalyGoal = 2;
let activeProcedure = null;
let procedureIndex = 0;
let currentNearest = null;
let shiftPerfect = false;
let eventTimer = 19;
let ambientPulse = 0;
let flickerClock = 0;
let audioContext = null;
let ambienceNodes = null;
let powerOutTimer = 0;
let randomEventsCount = 0;
const symbolSet = ["△", "○", "□", "◇"];

function say(text, duration = 3.4) {
  messageEl.textContent = text;
  messageEl.style.opacity = "1";
  messageTimer = duration;
}
function initAudio() {
  try {
    if (!audioContext) audioContext = new (window.AudioContext || window.webkitAudioContext)();
    if (audioContext.state === "suspended") audioContext.resume();
    if (audioContext && !ambienceNodes) {
      const hum = audioContext.createOscillator();
      const humGain = audioContext.createGain();
      hum.type = "sine"; hum.frequency.value = 47;
      humGain.gain.value = 0.008;
      hum.connect(humGain); humGain.connect(audioContext.destination); hum.start();
      const highHum = audioContext.createOscillator();
      const highGain = audioContext.createGain();
      highHum.type = "sine"; highHum.frequency.value = 59;
      highGain.gain.value = 0.0028;
      highHum.connect(highGain); highGain.connect(audioContext.destination); highHum.start();
      ambienceNodes = [hum, humGain, highHum, highGain];
    }
  } catch (error) {}
}
function tone(freq = 72, duration = 0.7, volume = 0.03, type = "sine") {
  if (!audioContext) return;
  const osc = audioContext.createOscillator();
  const gain = audioContext.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, audioContext.currentTime);
  osc.frequency.exponentialRampToValueAtTime(Math.max(24, freq * 0.55), audioContext.currentTime + duration);
  gain.gain.setValueAtTime(volume, audioContext.currentTime);
  gain.gain.exponentialRampToValueAtTime(0.001, audioContext.currentTime + duration);
  osc.connect(gain); gain.connect(audioContext.destination);
  osc.start(); osc.stop(audioContext.currentTime + duration);
}
function formatTime(seconds) {
  const v = Math.max(0, Math.ceil(seconds));
  return String(Math.floor(v / 60)).padStart(2, "0") + ":" + String(v % 60).padStart(2, "0");
}
function clearShiftObjects() {
  scene.remove(shiftObjects);
  shiftObjects = new THREE.Group();
  scene.add(shiftObjects);
  interactables = [];
  activeEndlessDoor = null;
}
function randomChoice(array) {
  return array[Math.floor(Math.random() * array.length)];
}

function addPatientToRoom(roomInfo, patientNumber) {
  // Reuse the bed already built into the room; add only the patient visual for this shift.
  const patientVisual = new THREE.Group();
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.19, 14, 12), new THREE.MeshStandardMaterial({ color: 0xb8a99e, roughness: 1 }));
  head.position.set(0, 0.84, -0.76);
  patientVisual.add(head);
  const patientBody = new THREE.Mesh(new THREE.CapsuleGeometry(0.21, 0.62, 4, 9), blanketMat);
  patientBody.position.set(0, 0.73, 0.03);
  patientBody.rotation.x = Math.PI / 2;
  patientVisual.add(patientBody);
  roomInfo.bed.add(patientVisual);
  roomInfo.patientVisual = patientVisual;

  const pattern = Array.from({ length: shiftNumber > 7 ? 5 : 4 }, () => randomChoice(symbolSet));
  const console = new THREE.Group();
  box(console, [0, 0.7, 0], [0.55, 0.9, 0.28], darkMat);
  box(console, [0, 1.0, 0.16], [0.44, 0.35, 0.035], screenMat);
  console.position.set(roomInfo.x - roomInfo.side * 1.1, 0, roomInfo.z + 1.25);
  shiftObjects.add(console);
  interactables.push({
    kind: "patient", label: "Patient " + patientNumber,
    position: roomInfo.entry.clone(), mesh: patientVisual, console,
    pattern, done: false
  });
}

function createAnomalyVisual(type, x, z) {
  const group = new THREE.Group();
  let clue = "";
  if (type === 0) {
    // Suspended wheelchair, with no contact shadows.
    const seat = box(group, [0, 1.0, 0], [0.85, 0.14, 0.82], anomalyMat);
    box(group, [0, 1.58, 0.34], [0.85, 1.0, 0.12], anomalyMat);
    for (const sx of [-0.42, 0.42]) {
      const wheel = new THREE.Mesh(new THREE.TorusGeometry(0.34, 0.045, 8, 22), metalMat);
      wheel.rotation.y = Math.PI / 2; wheel.position.set(sx, 1.0, 0); group.add(wheel);
      box(group, [sx * 0.7, 0.55, 0], [0.05, 0.8, 0.05], metalMat);
    }
    clue = "A wheelchair is hovering above the tiles.";
    group.position.set(x, 0.9, z);
  } else if (type === 1) {
    const clock = buildClock(group, 0, 1.85, 0);
    clock.hand1.rotation.z = 2.6;
    clock.hand2.rotation.z = -1.1;
    clue = "The clock is running backwards.";
    group.position.set(x, 0, z);
  } else if (type === 2) {
    const doorFrame = box(group, [0, 1.15, 0], [0.18, 2.3, 1.75], darkMat);
    const portal = box(group, [0, 1.17, -0.03], [0.05, 1.95, 1.35], screenMat);
    const number = makeLabel("ROOM 000", 1.4, 0.35, "#18272c");
    number.position.set(0, 2.45, 0);
    group.add(number);
    clue = "A room number that is not on the hospital directory.";
    group.position.set(x, 0, z);
  } else {
    const bed = buildBed(group, 0, 0, false);
    bed.position.y = 0.85;
    const orb = new THREE.Mesh(new THREE.SphereGeometry(0.13, 12, 10), cyanMat);
    orb.position.set(0, 2.65, 0);
    group.add(orb);
    clue = "An extra bed has appeared in the corridor.";
    group.position.set(x, 0, z);
  }
  shiftObjects.add(group);
  const beacon = new THREE.Mesh(
    new THREE.TorusGeometry(0.62, 0.025, 6, 36),
    new THREE.MeshBasicMaterial({ color: 0x78c6c4, transparent: true, opacity: 0.0 })
  );
  beacon.rotation.x = Math.PI / 2;
  beacon.position.set(x, 0.07, z);
  shiftObjects.add(beacon);
  interactables.push({
    kind: "anomaly", label: "Unusual reading",
    position: new THREE.Vector3(x, 0, z), mesh: group, beacon, clue,
    scanned: false, done: false
  });
}

function createEndlessDoor() {
  const cx = hallCenters[selectedEndlessHall];
  const door = new THREE.Group();
  const wallX = cx + 3.61;
  door.position.set(wallX, 0, -59);
  box(door, [0, 1.25, 0], [0.16, 2.5, 2.55], trimMat);
  box(door, [0.1, 1.2, 0], [0.1, 2.28, 2.22], doorMat);
  box(door, [0.17, 1.25, 0], [0.025, 1.9, 1.7], screenMat);
  const sign = makeLabel("STAFF ONLY", 1.5, 0.35, "#18272c");
  sign.position.set(0.18, 2.72, 0); sign.rotation.y = Math.PI / 2; door.add(sign);
  shiftObjects.add(door);
  activeEndlessDoor = {
    kind: "endlessDoor", label: "Unmarked door",
    position: new THREE.Vector3(cx + 2.7, 0, -59),
    mesh: door, done: false
  };
  interactables.push(activeEndlessDoor);
}

function updateObjective() {
  if (inEndless) {
    objectiveEl.textContent = endlessLocked
      ? "TRAPPED IN THE ENDLESS WARD · NEXT SHIFT IN " + formatTime(endlessRemaining)
      : "Find the entrance. Do not follow the hallway too far.";
    return;
  }
  objectiveEl.textContent = "Patients " + patientsDone + "/" + patientGoal +
    "  ·  Anomalies " + anomaliesDone + "/" + anomalyGoal +
    (shiftNumber % 5 === 0 ? "  ·  ENDLESS DOOR REPORTED" : "");
}
function updateHeader() {
  shiftLabel.textContent = inEndless ? "THE ENDLESS WARD" : "SHIFT " + String(shiftNumber).padStart(2, "0");
  clockLabel.textContent = inEndless && endlessLocked ? formatTime(endlessRemaining) : formatTime(shiftRemaining);
  updateObjective();
}
function shiftDutiesComplete() {
  if (patientsDone >= patientGoal && anomaliesDone >= anomalyGoal && !shiftPerfect) {
    shiftPerfect = true;
    say("All assigned tasks are complete. Keep watch until 06:00.", 4.8);
    tone(520, 0.22, 0.026, "sine");
  }
}

function startShift(number, skipMessage = false) {
  shiftNumber = number;
  shiftRemaining = 240;
  patientsDone = 0;
  anomaliesDone = 0;
  patientGoal = 2;
  anomalyGoal = Math.min(2 + Math.floor((shiftNumber - 1) / 4), 4);
  shiftPerfect = false;
  inEndless = false;
  endlessLocked = false;
  endlessRemaining = 0;
  endlessGroup.visible = false;
  procedureOpen = false;
  procedurePanel.hidden = true;
  clearShiftObjects();
  roomCatalog.forEach(room => {
    if (room.patientVisual && room.patientVisual.parent) room.patientVisual.parent.remove(room.patientVisual);
    room.patientVisual = null;
  });

  const shuffledRooms = roomCatalog.slice().sort(() => Math.random() - 0.5);
  shuffledRooms.slice(0, patientGoal).forEach((room, i) => addPatientToRoom(room, i + 1));

  const usedPositions = [];
  for (let i = 0; i < anomalyGoal; i++) {
    const hall = Math.floor(Math.random() * hallCenters.length);
    const z = randomChoice([-9, -21, -28, -39, -46, -55]);
    const type = (Math.floor(Math.random() * 4) + shiftNumber + i) % 4;
    const x = hallCenters[hall] + (Math.random() - 0.5) * 2.4;
    if (usedPositions.some(p => Math.hypot(p.x - x, p.z - z) < 5)) {
      i--; continue;
    }
    usedPositions.push({ x, z });
    createAnomalyVisual(type, x, z);
  }

  if (shiftNumber % 5 === 0) {
    selectedEndlessHall = Math.floor(Math.random() * hallCenters.length);
    createEndlessDoor();
    if (!skipMessage) say("Shift " + shiftNumber + ". One hallway has an extra door. It was not on yesterday's floor plan.", 5.5);
  } else if (!skipMessage) {
    say("Shift " + shiftNumber + ". The ward is open. Check the patient rooms and the corridors.", 4.5);
  }
  eventTimer = 18 + Math.random() * 10;
  updateHeader();
}

function openProcedure(patient) {
  activeProcedure = patient;
  procedureIndex = 0;
  procedureOpen = true;
  $("#procedureTitle").textContent = patient.label.toUpperCase() + " · STABILIZATION";
  $("#sequenceDisplay").textContent = patient.pattern.join("   →   ");
  $("#procedureHint").textContent = "Repeat the monitor's symbol pattern to complete this fictional patient-care task.";
  $("#procedureStatus").textContent = "Choose the symbols in order.";
  procedurePanel.hidden = false;
}
function closeProcedure() {
  procedureOpen = false;
  activeProcedure = null;
  procedurePanel.hidden = true;
}
function chooseSymbol(symbol) {
  if (!procedureOpen || !activeProcedure) return;
  if (activeProcedure.pattern[procedureIndex] !== symbol) {
    procedureIndex = 0;
    $("#procedureStatus").textContent = "That pattern did not match. Start again.";
    tone(115, 0.16, 0.024, "triangle");
    return;
  }
  procedureIndex++;
  if (procedureIndex >= activeProcedure.pattern.length) {
    const task = activeProcedure;
    task.done = true;
    if (task.mesh && task.mesh.parent) task.mesh.parent.remove(task.mesh);
    if (task.console) shiftObjects.remove(task.console);
    interactables = interactables.filter(item => item !== task);
    patientsDone++;
    closeProcedure();
    say(task.label + " is stable. The monitor settles into a steady rhythm.", 3.5);
    tone(610, 0.2, 0.026, "sine");
    shiftDutiesComplete();
    updateHeader();
  } else {
    $("#procedureStatus").textContent = "Correct. " + procedureIndex + " of " + taskLength(activeProcedure) + " symbols.";
  }
}
function taskLength(task) { return task && Array.isArray(task.pattern) ? task.pattern.length : 0; }
document.querySelectorAll(".symbol-choice").forEach(button => {
  button.addEventListener("click", () => chooseSymbol(button.dataset.symbol));
});
$("#closeProcedure").addEventListener("click", closeProcedure);

function enterEndlessWard() {
  if (!activeEndlessDoor || activeEndlessDoor.done) return;
  const cx = hallCenters[selectedEndlessHall];
  endlessReturn.copy(playerRig.position);
  activeEndlessDoor.done = true;
  inEndless = true;
  endlessLocked = false;
  endlessX = 72;
  endlessGroup.position.set(endlessX, 0, 0);
  endlessGroup.visible = true;
  playerRig.position.set(endlessX, 0, -1.2);
  yaw = 0;
  playerRig.rotation.y = 0;
  clearHandPlants();
  say("The door shuts behind you. The hallway keeps going.", 4.8);
  tone(48, 1.25, 0.035, "triangle");
  updateHeader();
}
function leaveEndlessWard() {
  if (endlessLocked) return;
  inEndless = false;
  endlessGroup.visible = false;
  playerRig.position.copy(endlessReturn);
  playerRig.position.y = 0;
  clearHandPlants();
  say("You are back in the ward. The door has disappeared.", 4);
  updateHeader();
}
function lockEndlessWard() {
  if (endlessLocked) return;
  endlessLocked = true;
  endlessRemaining = 300;
  tone(39, 1.65, 0.045, "sawtooth");
  say("The entrance is gone. You have lost your way. The next shift begins in five minutes.", 5);
  flashEl.style.transition = "none";
  flashEl.style.opacity = "0.12";
  setTimeout(() => { flashEl.style.transition = "opacity 1.2s"; flashEl.style.opacity = "0"; }, 120);
  updateHeader();
}

// Collision is kept simple and cheap: the body capsule slides along walls instead of passing through them.
function collidesAt(x, z) {
  const r = 0.31;
  if (inEndless) {
    return x < endlessX - 3.15 || x > endlessX + 3.15 || z < -238 || z > 2.6;
  }
  for (const c of colliders) {
    if (Math.abs(x - c.x) < c.halfX + r && Math.abs(z - c.z) < c.halfZ + r) return true;
  }
  return z < -68.5 || z > 13.0 || x < -33.5 || x > 33.5;
}
function movePlayer(delta) {
  const nextX = playerRig.position.x + delta.x;
  if (!collidesAt(nextX, playerRig.position.z)) playerRig.position.x = nextX;
  const nextZ = playerRig.position.z + delta.z;
  if (!collidesAt(playerRig.position.x, nextZ)) playerRig.position.z = nextZ;
}
function clearHandPlants() {
  handPlant.forEach(p => { p.active = false; p.anchor.set(0, 0, 0); });
  pairPlant.active = false;
  handVelocity.set(0, 0, 0);
  handMovementActive = false;
}

function updateArmModels() {
  for (let i = 0; i < 2; i++) {
    const handWorld = vrHands[i].controller.getWorldPosition(new THREE.Vector3());
    const shoulder = playerRig.localToWorld(new THREE.Vector3(i === 0 ? -0.23 : 0.23, 0.91, -0.13));
    const elbow = shoulder.clone().lerp(handWorld, 0.53);
    elbow.y = Math.max(0.28, elbow.y + 0.12);
    elbow.x += i === 0 ? -0.12 : 0.12;
    vrHands[i].upperArm.geometry.setFromPoints([shoulder, elbow]);
    vrHands[i].forearm.geometry.setFromPoints([elbow, handWorld]);
    vrHands[i].elbow.position.copy(elbow);
  }
}

// Physical hand anchors: a planted palm stays in place while the rig moves in the opposite direction.
// Clasp both hands together to use them as one wider push surface.
function updateVRLocomotion(dt) {
  if (!renderer.xr.isPresenting || procedureOpen) return;
  const hands = vrHands.map(part => part.controller.getWorldPosition(new THREE.Vector3()));
  const together = hands[0].distanceTo(hands[1]) < 0.31 && (hands[0].y + hands[1].y) * 0.5 < 1.35;
  let correction = new THREE.Vector3();
  let activeCount = 0;

  if (together) {
    if (!pairPlant.active) {
      pairPlant.active = true;
      pairPlant.anchor.copy(hands[0]).add(hands[1]).multiplyScalar(0.5);
    } else {
      const midpoint = hands[0].clone().add(hands[1]).multiplyScalar(0.5);
      correction.copy(pairPlant.anchor).sub(midpoint);
      if (correction.length() > 0.0007) {
        correction.clampLength(0, 0.18);
        movePlayer(correction);
        handVelocity.copy(correction).multiplyScalar(1 / Math.max(dt, 0.012));
        handMovementActive = true;
      }
    }
    handPlant.forEach(p => p.active = false);
  } else {
    pairPlant.active = false;
    for (let i = 0; i < 2; i++) {
      if (!handPlant[i].active && hands[i].y < 0.22) {
        handPlant[i].active = true;
        handPlant[i].anchor.copy(hands[i]);
      }
      if (handPlant[i].active && hands[i].y > 0.42) {
        handPlant[i].active = false;
      }
      if (handPlant[i].active) {
        const push = handPlant[i].anchor.clone().sub(hands[i]);
        if (push.length() > 0.0007) {
          push.clampLength(0, 0.18);
          correction.add(push);
          activeCount++;
        }
      }
    }
    if (activeCount > 0) {
      correction.multiplyScalar(1 / activeCount);
      movePlayer(correction);
      handVelocity.copy(correction).multiplyScalar(1 / Math.max(dt, 0.012));
      handMovementActive = true;
    }
  }

  // A little carry-through after releasing the hands makes movement feel physical, not like teleport steps.
  if (!handMovementActive) {
    handVelocity.multiplyScalar(Math.exp(-5.5 * dt));
    if (handVelocity.length() > 0.06) {
      const drift = handVelocity.clone().multiplyScalar(dt);
      drift.clampLength(0, 0.07);
      movePlayer(drift);
    } else {
      handVelocity.set(0, 0, 0);
    }
  } else {
    handVelocity.clampLength(0, 5.5);
  }
  handMovementActive = false;
  updateArmModels();
}

function nearestInteractable() {
  const head = camera.getWorldPosition(new THREE.Vector3());
  let nearest = null;
  let best = 2.6;
  if (inEndless) {
    if (!endlessLocked && playerRig.position.z > -4.2) {
      return { kind: "endlessExit", label: "Return to the hospital", position: new THREE.Vector3(endlessX, 0, -1.2) };
    }
    return null;
  }
  for (const item of interactables) {
    if (item.done) continue;
    const distance = Math.hypot(head.x - item.position.x, head.z - item.position.z);
    if (distance < best) { nearest = item; best = distance; }
  }
  return nearest;
}
function updatePrompt() {
  currentNearest = nearestInteractable();
  if (!running || paused || procedureOpen || !currentNearest) {
    promptEl.hidden = true;
    interactButton.disabled = true;
    return;
  }
  let label = "INTERACT";
  if (currentNearest.kind === "patient") label = "TREAT " + currentNearest.label.toUpperCase();
  if (currentNearest.kind === "anomaly") label = currentNearest.scanned ? "CONTAIN SCANNED ANOMALY" : "SCAN ANOMALY";
  if (currentNearest.kind === "endlessDoor") label = "OPEN THE UNMARKED DOOR";
  if (currentNearest.kind === "endlessExit") label = "RETURN TO HOSPITAL";
  promptEl.textContent = (renderer.xr.isPresenting ? "RIGHT TRIGGER" : "E") + "  ·  " + label;
  promptEl.hidden = false;
  interactButton.disabled = false;
}
function interact() {
  if (!running || paused || procedureOpen) return;
  const item = currentNearest || nearestInteractable();
  if (!item) { say("Nothing nearby responds.", 1.7); return; }

  if (item.kind === "patient") {
    openProcedure(item);
  } else if (item.kind === "anomaly") {
    if (!item.scanned) {
      item.scanned = true;
      if (item.beacon) item.beacon.material.opacity = 0.9;
      say("SCANNER: " + item.clue, 4);
      tone(280, 0.18, 0.03, "sine");
      updatePrompt();
    } else {
      item.done = true;
      shiftObjects.remove(item.mesh);
      if (item.beacon) shiftObjects.remove(item.beacon);
      interactables = interactables.filter(entry => entry !== item);
      anomaliesDone++;
      say("Anomaly contained. The ward's readings settle.", 3.4);
      tone(440, 0.24, 0.03, "sine");
      shiftDutiesComplete();
      updateHeader();
    }
  } else if (item.kind === "endlessDoor") {
    enterEndlessWard();
  } else if (item.kind === "endlessExit") {
    leaveEndlessWard();
  }
  updatePrompt();
}
interactButton.addEventListener("click", interact);

function triggerAtmosphereEvent() {
  randomEventsCount++;
  const roll = Math.random();
  if (roll < 0.22) {
    powerOutTimer = 2.8;
    say("POWER INTERRUPTION. The emergency lights are struggling.", 4.2);
    tone(38, 1.5, 0.04, "triangle");
  } else if (roll < 0.48 && !inEndless) {
    const hall = randomChoice(hallCenters);
    figure.position.set(hall + (Math.random() - 0.5) * 1.8, 0, playerRig.position.z - 15);
    const viewPosition = camera.getWorldPosition(new THREE.Vector3());
    figure.lookAt(viewPosition.x, 1.4, viewPosition.z);
    figure.visible = true;
    figure.userData.time = 2.2;
    say("Someone is standing at the end of the corridor.", 3.8);
    tone(52, 1.25, 0.028, "triangle");
  } else {
    const events = [
      "A call bell rings in a room with no patient.",
      "The intercom clicks on. A voice whispers a room number.",
      "A trolley rattles somewhere beyond the next doorway.",
      "The clock above reception has stopped.",
      "A door closes at the far end of the ward.",
      "Someone has written your shift number on the whiteboard.",
      "A patient monitor beeps from an empty room.",
      "A room sign changes after you walk past it."
    ];
    say(randomChoice(events), 3.8);
    if (Math.random() < 0.52) tone(45 + Math.random() * 32, 1.15, 0.024, "triangle");
  }
  eventTimer = 20 + Math.random() * 28;
}

function startGame() {
  initAudio();
  running = true; paused = false; procedureOpen = false;
  menu.hidden = true; pauseScreen.hidden = true; hud.hidden = false; procedurePanel.hidden = true;
  playerRig.position.set(0, 0, 7.5);
  camera.position.set(0, 1.65, 0);
  yaw = 0; pitch = 0; playerRig.rotation.y = 0;
  clearHandPlants();
  startShift(1);
  if (!renderer.xr.isPresenting) renderer.domElement.requestPointerLock?.();
}
function pauseGame() {
  if (!running || renderer.xr.isPresenting) return;
  paused = true; pauseScreen.hidden = false;
  document.exitPointerLock?.();
}
function resumeGame() {
  paused = false; pauseScreen.hidden = true;
  renderer.domElement.requestPointerLock?.();
}
$("#playButton").addEventListener("click", startGame);
$("#pauseButton").addEventListener("click", pauseGame);
$("#resumeButton").addEventListener("click", resumeGame);
$("#menuButton").addEventListener("click", () => {
  running = false; paused = false; procedureOpen = false;
  pauseScreen.hidden = true; procedurePanel.hidden = true; hud.hidden = true; menu.hidden = false;
  document.exitPointerLock?.();
});

document.addEventListener("keydown", event => {
  keys[event.code] = true;
  if (event.code === "Escape") {
    if (procedureOpen) closeProcedure();
    else if (running && !paused) pauseGame();
  }
  if (event.code === "KeyE" && running && !paused && !procedureOpen) interact();
});
document.addEventListener("keyup", event => { keys[event.code] = false; });
document.addEventListener("mousemove", event => {
  if (document.pointerLockElement && running && !paused && !renderer.xr.isPresenting && !procedureOpen) {
    yaw -= event.movementX * 0.0022;
    pitch = THREE.MathUtils.clamp(pitch - event.movementY * 0.0018, -1.15, 1.15);
  }
});
renderer.domElement.addEventListener("click", () => {
  if (running && !paused && !renderer.xr.isPresenting && !procedureOpen) renderer.domElement.requestPointerLock?.();
});

$("#vrButton").addEventListener("click", async () => {
  initAudio();
  if (!navigator.xr || !renderer.xr.enabled) { say("WebXR is not available. Open this game in Meta Quest Browser.", 5); return; }
  try {
    const supported = await navigator.xr.isSessionSupported("immersive-vr");
    if (!supported) { say("Immersive VR is not available in this browser session.", 5); return; }
    const session = await navigator.xr.requestSession("immersive-vr", {
      requiredFeatures: ["local-floor"],
      optionalFeatures: ["bounded-floor", "hand-tracking", "dom-overlay"],
      domOverlay: { root: document.body }
    });
    await renderer.xr.setSession(session);
  } catch (error) {
    console.error("WebXR start failed:", error);
    say("VR could not start. Check that Meta Quest Browser is open on the HTTPS game page.", 5);
  }
});

renderer.xr.addEventListener("sessionstart", () => {
  running = true; paused = false; menu.hidden = true; pauseScreen.hidden = true; hud.hidden = false;
  camera.position.set(0, 0, 0); // local-floor places the tracked headset at real standing height.
  playerRig.position.y = 0;
  clearHandPlants();
  if (shiftNumber === 1 && interactables.length === 0) startShift(1, true);
  say("Your feet are at floor level. Push with one palm, or bring both palms together.", 4.8);
});
renderer.xr.addEventListener("sessionend", () => {
  running = false; paused = false; hud.hidden = true; procedurePanel.hidden = true; menu.hidden = false;
  camera.position.set(0, 1.65, 0);
  clearHandPlants();
});

function updateDesktopMovement(dt) {
  let forward = 0, side = 0;
  if (keys.KeyW || keys.ArrowUp) forward += 1;
  if (keys.KeyS || keys.ArrowDown) forward -= 1;
  if (keys.KeyD || keys.ArrowRight) side += 1;
  if (keys.KeyA || keys.ArrowLeft) side -= 1;
  const len = Math.hypot(forward, side);
  if (len > 0) {
    if (len > 1) { forward /= len; side /= len; }
    const speed = 3.1;
    const movement = new THREE.Vector3(
      (Math.sin(yaw) * forward + Math.cos(yaw) * side) * speed * dt,
      0,
      (-Math.cos(yaw) * forward + Math.sin(yaw) * side) * speed * dt
    );
    movePlayer(movement);
  }
  camera.rotation.order = "YXZ";
  camera.rotation.y = yaw; camera.rotation.x = pitch;
}
function updateVRTurn(dt) {
  const session = renderer.xr.getSession();
  if (!session) return;
  for (const source of session.inputSources) {
    if (source.handedness !== "right" || !source.gamepad) continue;
    const axes = source.gamepad.axes;
    const x = axes.length >= 4 ? axes[2] : axes[0];
    if (Math.abs(x) > 0.18) yaw -= x * dt * 2.1;
  }
  playerRig.rotation.y = yaw;
}

function update(dt, time) {
  if (!running || paused) return;
  if (!procedureOpen) {
    if (renderer.xr.isPresenting) {
      updateVRLocomotion(dt);
      updateVRTurn(dt);
    } else updateDesktopMovement(dt);
  }

  powerOutTimer = Math.max(0, powerOutTimer - dt);
  for (const entry of hallLights) {
    const flick = powerOutTimer > 0 ? 0.07 : (Math.random() < 0.0012 ? 0.08 : (0.95 + Math.sin(time * 0.0012 + entry.phase) * 0.035));
    entry.light.intensity = entry.base * flick;
  }
  if (messageTimer > 0) {
    messageTimer -= dt;
    if (messageTimer <= 0) messageEl.style.opacity = "0";
  }
  for (const item of interactables) {
    if (item.kind === "anomaly" && item.scanned && item.beacon) {
      item.beacon.rotation.z += dt * 0.7;
      item.beacon.material.opacity = 0.62 + Math.sin(time * 0.004) * 0.2;
    }
  }
  if (figure.visible) {
    figure.userData.time -= dt;
    if (figure.userData.time <= 0) figure.visible = false;
  }

  if (inEndless) {
    const depth = Math.max(0, -playerRig.position.z);
    if (!endlessLocked && depth > 43) lockEndlessWard();
    if (endlessLocked) {
      endlessRemaining = Math.max(0, endlessRemaining - dt);
      clockLabel.textContent = formatTime(endlessRemaining);
      objectiveEl.textContent = "TRAPPED IN THE ENDLESS WARD · NEXT SHIFT IN " + formatTime(endlessRemaining);
      if (endlessRemaining <= 0) {
        endlessGroup.visible = false;
        playerRig.position.set(0, 0, 7.5);
        yaw = 0; playerRig.rotation.y = 0;
        clearHandPlants();
        startShift(shiftNumber + 1);
        say("The next shift begins. You are back at the nurses station.", 4.5);
      }
    } else {
      clockLabel.textContent = "KEEP WALKING?";
      objectiveEl.textContent = "The doors repeat. Find the entrance before the corridor takes you farther.";
    }
  } else {
    shiftRemaining = Math.max(0, shiftRemaining - dt);
    clockLabel.textContent = formatTime(shiftRemaining);
    if (shiftRemaining <= 0) {
      if (!shiftPerfect) say("06:00. Some duties were left unfinished.", 4);
      else say("06:00. You completed the shift.", 4);
      playerRig.position.set(0, 0, 7.5);
      yaw = 0; playerRig.rotation.y = 0;
      clearHandPlants();
      startShift(shiftNumber + 1, true);
    }
  }

  eventTimer -= dt;
  if (eventTimer <= 0) {
    if (inEndless) {
      say(randomChoice([
        "The exit sign is pointing the wrong way.",
        "You pass the same chair for the third time.",
        "A room number changes after you walk past.",
        "There are footsteps, but they match your pace."
      ]), 3.8);
      tone(43 + Math.random() * 18, 1.25, 0.028, "triangle");
      eventTimer = 15 + Math.random() * 22;
    } else triggerAtmosphereEvent();
  }
  updatePrompt();
  if (!renderer.xr.isPresenting) {
    camera.rotation.order = "YXZ";
    camera.rotation.y = yaw; camera.rotation.x = pitch;
  }
}
renderer.setAnimationLoop((time) => {
  const dt = Math.min((time - (lastTime || time)) / 1000, 0.05);
  lastTime = time;
  update(dt, time);
  renderer.render(scene, camera);
});
window.addEventListener("resize", () => {
  camera.aspect = innerWidth / innerHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(innerWidth, innerHeight);
});
