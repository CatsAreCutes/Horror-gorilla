import * as THREE from "https://cdn.jsdelivr.net/npm/three@0.180.0/build/three.module.js";

const root = document.querySelector("#game");
const menu = document.querySelector("#menu");
const hud = document.querySelector("#hud");
const pauseScreen = document.querySelector("#pauseScreen");
const procedurePanel = document.querySelector("#procedurePanel");
const playButton = document.querySelector("#playButton");
const vrButton = document.querySelector("#vrButton");
const messageEl = document.querySelector("#message");
const promptEl = document.querySelector("#prompt");
const objectiveEl = document.querySelector("#objective");
const shiftLabel = document.querySelector("#shiftLabel");
const clockLabel = document.querySelector("#clockLabel");
const interactButton = document.querySelector("#interactButton");
const flashEl = document.querySelector("#flash");

const scene = new THREE.Scene();
scene.background = new THREE.Color(0x10171b);
scene.fog = new THREE.FogExp2(0x10171b, 0.0105);

const playerRig = new THREE.Group();
scene.add(playerRig);

const camera = new THREE.PerspectiveCamera(76, innerWidth / innerHeight, 0.08, 260);
camera.position.set(0, 1.65, 0);
playerRig.add(camera);

// The rig origin is the player's feet. Its invisible capsule touches Y=0.
const bodyCollider = new THREE.Mesh(
  new THREE.CapsuleGeometry(0.28, 0.95, 4, 8),
  new THREE.MeshBasicMaterial({ transparent: true, opacity: 0, depthWrite: false })
);
bodyCollider.position.y = 0.755;
bodyCollider.visible = false;
playerRig.add(bodyCollider);
playerRig.position.set(0, 0, 8);

const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: "high-performance" });
renderer.setPixelRatio(Math.min(devicePixelRatio, 1.5));
renderer.setSize(innerWidth, innerHeight);
renderer.xr.enabled = true;
renderer.xr.setReferenceSpaceType("local-floor");
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.shadowMap.enabled = false;
root.appendChild(renderer.domElement);

const hemi = new THREE.HemisphereLight(0xc2d4d8, 0x20272b, 1.0);
scene.add(hemi);
const ceilingLight = new THREE.AmbientLight(0x88979d, 0.28);
scene.add(ceilingLight);

const mat = {
  floor: new THREE.MeshStandardMaterial({ color: 0x354047, roughness: 0.95 }),
  tile: new THREE.MeshStandardMaterial({ color: 0x465159, roughness: 0.88 }),
  wall: new THREE.MeshStandardMaterial({ color: 0x78868b, roughness: 0.94 }),
  wallDark: new THREE.MeshStandardMaterial({ color: 0x263238, roughness: 0.95 }),
  ceiling: new THREE.MeshStandardMaterial({ color: 0x303a40, roughness: 1 }),
  trim: new THREE.MeshStandardMaterial({ color: 0x9aa7a9, roughness: 0.82 }),
  door: new THREE.MeshStandardMaterial({ color: 0x29353b, roughness: 0.86 }),
  glass: new THREE.MeshStandardMaterial({ color: 0x52717b, roughness: 0.35, metalness: 0.12 }),
  light: new THREE.MeshBasicMaterial({ color: 0xd9e9e8 }),
  metal: new THREE.MeshStandardMaterial({ color: 0x68777b, metalness: 0.58, roughness: 0.42 }),
  bed: new THREE.MeshStandardMaterial({ color: 0xc5d0d0, roughness: 0.92 }),
  sheet: new THREE.MeshStandardMaterial({ color: 0x91a9ac, roughness: 1 }),
  patient: new THREE.MeshStandardMaterial({ color: 0x485a62, roughness: 1 }),
  anomaly: new THREE.MeshStandardMaterial({ color: 0x11191d, roughness: 0.45, metalness: 0.18 }),
  warning: new THREE.MeshStandardMaterial({ color: 0x7eaaa8, emissive: 0x244c4a, emissiveIntensity: 1.2 })
};

function box(parent, position, size, material, rotation) {
  const mesh = new THREE.Mesh(new THREE.BoxGeometry(size[0], size[1], size[2]), material);
  mesh.position.set(position[0], position[1], position[2]);
  if (rotation) mesh.rotation.set(rotation[0], rotation[1], rotation[2]);
  parent.add(mesh);
  return mesh;
}

function makeLabel(text, width = 2.8, height = 0.58) {
  const canvas = document.createElement("canvas");
  canvas.width = 768;
  canvas.height = 160;
  const context = canvas.getContext("2d");
  context.fillStyle = "#172329";
  context.fillRect(0, 0, canvas.width, canvas.height);
  context.strokeStyle = "#9cb3b8";
  context.lineWidth = 5;
  context.strokeRect(4, 4, canvas.width - 8, canvas.height - 8);
  context.fillStyle = "#e0eaeb";
  context.font = "bold 54px Arial";
  context.textAlign = "center";
  context.textBaseline = "middle";
  context.fillText(text, canvas.width / 2, canvas.height / 2);
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  const mesh = new THREE.Mesh(
    new THREE.PlaneGeometry(width, height),
    new THREE.MeshBasicMaterial({ map: texture, side: THREE.DoubleSide })
  );
  return mesh;
}

const hallCenters = [-14, 0, 14];
const hospitalLights = [];
const hospital = new THREE.Group();
scene.add(hospital);

// Shared hospital floor and three long wards.
const mainFloor = new THREE.Mesh(new THREE.PlaneGeometry(58, 100), mat.floor);
mainFloor.rotation.x = -Math.PI / 2;
mainFloor.position.set(0, -0.025, -24);
hospital.add(mainFloor);

for (let h = 0; h < hallCenters.length; h++) {
  const cx = hallCenters[h];
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(8, 78), mat.tile);
  floor.rotation.x = -Math.PI / 2;
  floor.position.set(cx, 0.002, -23);
  hospital.add(floor);

  // Leave the near end open so the three corridors connect to the lobby.
  for (const side of [-1, 1]) {
    box(hospital, [cx + side * 4, 1.72, -31], [0.28, 3.44, 52], mat.wall);
    box(hospital, [cx + side * 4, 1.72, -3.2], [0.28, 3.44, 7.6], mat.wall);
  }

  box(hospital, [cx, 3.45, -24], [8.2, 0.22, 78], mat.ceiling);
  box(hospital, [cx, 0.04, -24], [0.16, 0.08, 76], mat.trim);

  const label = makeLabel(["WEST WARD", "CENTRAL WARD", "EAST WARD"][h], 3.4, 0.64);
  label.position.set(cx, 2.55, 8.4);
  hospital.add(label);

  for (let z = -8; z >= -52; z -= 11) {
    const fixture = new THREE.Mesh(new THREE.BoxGeometry(1.25, 0.08, 0.34), mat.light);
    fixture.position.set(cx, 3.28, z);
    hospital.add(fixture);
    const light = new THREE.PointLight(0xb9d4d8, 1.05, 12, 1.7);
    light.position.set(cx, 3.05, z);
    hospital.add(light);
    hospitalLights.push({ light, base: 1.05, fixture });
  }

  // Room doors and small observation windows make each ward feel occupied.
  for (let z = -13; z >= -47; z -= 17) {
    for (const side of [-1, 1]) {
      const doorGroup = new THREE.Group();
      doorGroup.position.set(cx + side * 3.83, 0, z);
      box(doorGroup, [0, 1.12, 0], [0.12, 2.24, 1.45], mat.door);
      box(doorGroup, [0.075, 1.16, -0.38], [0.035, 0.55, 0.5], mat.glass);
      const handle = new THREE.Mesh(new THREE.SphereGeometry(0.055, 8, 8), mat.metal);
      handle.position.set(side * 0.09, 1.0, 0.48);
      doorGroup.add(handle);
      hospital.add(doorGroup);
    }
  }
}

// Lobby connector.
box(hospital, [0, 0.02, 7], [46, 0.12, 10], mat.tile);
box(hospital, [0, 3.45, 7], [46, 0.22, 10], mat.ceiling);
for (const x of [-19, -7, 7, 19]) {
  const light = new THREE.PointLight(0xaec7cc, 0.85, 14, 1.5);
  light.position.set(x, 3.05, 7);
  hospital.add(light);
  hospitalLights.push({ light, base: 0.85 });
}

const nurseDesk = new THREE.Group();
nurseDesk.position.set(0, 0, 9.2);
box(nurseDesk, [0, 0.72, 0], [4.8, 1.35, 1.45], mat.wallDark);
box(nurseDesk, [0, 1.42, 0], [4.95, 0.12, 1.55], mat.trim);
for (const x of [-1.3, 0, 1.3]) {
  box(nurseDesk, [x, 1.95, -0.25], [0.76, 0.82, 0.12], mat.glass);
  box(nurseDesk, [x, 1.95, -0.17], [0.62, 0.64, 0.035], mat.warning);
}
scene.add(nurseDesk);
const deskSign = makeLabel("NURSES STATION", 3.2, 0.55);
deskSign.position.set(0, 2.8, 8.45);
scene.add(deskSign);

// The Endless Ward is built far away and revealed only on a fifth shift.
const endlessGroup = new THREE.Group();
endlessGroup.position.x = 40;
endlessGroup.visible = false;
scene.add(endlessGroup);
const endlessFloor = new THREE.Mesh(new THREE.PlaneGeometry(7.2, 260), mat.tile);
endlessFloor.rotation.x = -Math.PI / 2;
endlessFloor.position.set(0, 0, -124);
endlessGroup.add(endlessFloor);
box(endlessGroup, [-3.75, 1.75, -124], [0.3, 3.5, 260], mat.wallDark);
box(endlessGroup, [3.75, 1.75, -124], [0.3, 3.5, 260], mat.wallDark);
box(endlessGroup, [0, 3.5, -124], [7.6, 0.22, 260], mat.ceiling);
for (let z = 5; z >= -250; z -= 8) {
  const fixture = new THREE.Mesh(new THREE.BoxGeometry(1.05, 0.07, 0.32), mat.light);
  fixture.position.set(0, 3.32, z);
  endlessGroup.add(fixture);
  const lamp = new THREE.PointLight(0xb4c9c9, 0.75, 10, 1.8);
  lamp.position.set(0, 3.05, z);
  endlessGroup.add(lamp);
  hospitalLights.push({ light: lamp, base: 0.75 });
  for (const side of [-1, 1]) {
    const door = box(endlessGroup, [side * 3.58, 1.12, z - 3.4], [0.12, 2.24, 1.25], mat.door);
    door.rotation.y = side * 0.05;
    box(endlessGroup, [side * 3.49, 1.14, z - 3.4], [0.025, 0.5, 0.42], mat.glass);
  }
}
const endlessSign = makeLabel("WARD ???", 2.5, 0.55);
endlessSign.position.set(0, 2.55, -1.5);
endlessGroup.add(endlessSign);

// A strange silhouette sometimes appears at the far end of the active corridor.
const distantFigure = new THREE.Group();
const figureMaterial = new THREE.MeshStandardMaterial({ color: 0x080d10, roughness: 1 });
const figureBody = new THREE.Mesh(new THREE.CapsuleGeometry(0.3, 0.9, 3, 6), figureMaterial);
figureBody.position.y = 0.95;
distantFigure.add(figureBody);
const figureHead = new THREE.Mesh(new THREE.SphereGeometry(0.27, 8, 8), figureMaterial);
figureHead.position.y = 1.72;
distantFigure.add(figureHead);
distantFigure.visible = false;
scene.add(distantFigure);

// Quest controller hands are children of the player rig, so they move with the player.
const vrHands = [];
const previousHandPositions = [null, null];
for (let i = 0; i < 2; i++) {
  const controller = renderer.xr.getController(i);
  playerRig.add(controller);

  const handGroup = new THREE.Group();
  const palm = new THREE.Mesh(
    new THREE.SphereGeometry(0.105, 14, 12),
    new THREE.MeshStandardMaterial({ color: 0x9b7661, roughness: 0.88 })
  );
  palm.scale.set(1.12, 0.72, 1.3);
  handGroup.add(palm);

  const fingerMaterial = new THREE.MeshStandardMaterial({ color: 0xa98570, roughness: 0.9 });
  for (let finger = 0; finger < 3; finger++) {
    const digit = new THREE.Mesh(new THREE.CapsuleGeometry(0.022, 0.11, 2, 5), fingerMaterial);
    digit.rotation.x = Math.PI / 2;
    digit.position.set((finger - 1) * 0.052, -0.008, -0.12);
    handGroup.add(digit);
  }
  const thumb = new THREE.Mesh(new THREE.CapsuleGeometry(0.023, 0.075, 2, 5), fingerMaterial);
  thumb.rotation.set(0.2, 0.1, -0.85);
  thumb.position.set(i === 0 ? 0.1 : -0.1, -0.015, -0.035);
  handGroup.add(thumb);
  controller.add(handGroup);

  const arm = new THREE.Line(
    new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(), new THREE.Vector3()]),
    new THREE.LineBasicMaterial({ color: 0x58463d })
  );
  scene.add(arm);

  controller.addEventListener("selectstart", () => {
    if (running && !paused && !procedureOpen) interact();
  });
  vrHands.push({ controller, handGroup, arm });
}

const keys = Object.create(null);
let running = false;
let paused = false;
let procedureOpen = false;
let yaw = 0;
let pitch = 0;
let lastTime = 0;
let messageTimer = 0;
let shiftNumber = 1;
let shiftRemaining = 180;
let shiftCompleteMessageShown = false;
let patientsDone = 0;
let anomaliesDone = 0;
let activeProcedure = null;
let procedureIndex = 0;
let shiftObjects = new THREE.Group();
scene.add(shiftObjects);
let interactables = [];
let currentNearest = null;
let endlessDoor = null;
let inEndless = false;
let endlessLocked = false;
let endlessRemaining = 0;
let endlessReturnPosition = new THREE.Vector3(0, 0, 8);
let selectedEndlessHall = 0;
let randomEventTimer = 18;
let flickerTime = 0;
let figureTime = 0;
let audioContext = null;
let xrAvailable = false;

const symbols = ["△", "○", "□"];

function say(text, duration = 3.4) {
  messageEl.textContent = text;
  messageEl.style.opacity = "1";
  messageTimer = duration;
}

function initAudio() {
  try {
    if (!audioContext) audioContext = new (window.AudioContext || window.webkitAudioContext)();
    if (audioContext.state === "suspended") audioContext.resume();
  } catch (error) {
    // Sound is optional; the game still works if browser audio is unavailable.
  }
}

function tone(frequency = 72, duration = 0.7, volume = 0.035, type = "sine") {
  if (!audioContext) return;
  const oscillator = audioContext.createOscillator();
  const gain = audioContext.createGain();
  oscillator.type = type;
  oscillator.frequency.setValueAtTime(frequency, audioContext.currentTime);
  oscillator.frequency.exponentialRampToValueAtTime(Math.max(24, frequency * 0.55), audioContext.currentTime + duration);
  gain.gain.setValueAtTime(volume, audioContext.currentTime);
  gain.gain.exponentialRampToValueAtTime(0.001, audioContext.currentTime + duration);
  oscillator.connect(gain);
  gain.connect(audioContext.destination);
  oscillator.start();
  oscillator.stop(audioContext.currentTime + duration);
}

function formatTime(seconds) {
  const safe = Math.max(0, Math.ceil(seconds));
  const minutes = Math.floor(safe / 60);
  const rest = safe % 60;
  return String(minutes).padStart(2, "0") + ":" + String(rest).padStart(2, "0");
}

function removeShiftObjects() {
  scene.remove(shiftObjects);
  shiftObjects = new THREE.Group();
  scene.add(shiftObjects);
  interactables = [];
  endlessDoor = null;
}

function buildPatientBed(x, z, patientNumber) {
  const bed = new THREE.Group();
  bed.position.set(x, 0, z);
  box(bed, [0, 0.29, 0], [1.28, 0.18, 2.3], mat.metal);
  box(bed, [0, 0.52, 0], [1.22, 0.23, 2.2], mat.bed);
  box(bed, [0, 0.68, -0.79], [0.9, 0.13, 0.43], mat.sheet);
  for (const xx of [-0.5, 0.5]) {
    for (const zz of [-0.9, 0.9]) {
      box(bed, [xx, 0.14, zz], [0.08, 0.28, 0.08], mat.metal);
    }
  }
  box(bed, [0, 0.79, 0.05], [0.62, 0.22, 1.05], mat.patient);
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.25, 10, 8), mat.patient);
  head.position.set(0, 0.81, -0.73);
  bed.add(head);
  for (const side of [-1, 1]) {
    box(bed, [side * 0.67, 0.64, 0], [0.07, 0.5, 2.1], mat.metal);
  }
  const monitor = new THREE.Group();
  box(monitor, [0, 0, 0], [0.38, 0.32, 0.09], mat.wallDark);
  box(monitor, [0, 0.02, 0.055], [0.27, 0.18, 0.025], mat.warning);
  monitor.position.set(0.82, 1.18, -0.82);
  bed.add(monitor);
  shiftObjects.add(bed);

  const pattern = [];
  for (let i = 0; i < 4; i++) pattern.push(symbols[Math.floor(Math.random() * symbols.length)]);
  interactables.push({
    kind: "patient",
    label: "Patient " + patientNumber,
    position: new THREE.Vector3(x, 0, z),
    mesh: bed,
    pattern: pattern,
    done: false
  });
}

function buildAnomaly(x, z) {
  const anomaly = new THREE.Group();
  const kind = Math.floor(Math.random() * 3);

  if (kind === 0) {
    // A clock that floats without a support.
    const face = new THREE.Mesh(new THREE.CylinderGeometry(0.48, 0.48, 0.12, 24), mat.anomaly);
    face.rotation.x = Math.PI / 2;
    face.position.y = 1.75;
    anomaly.add(face);
    const ring = new THREE.Mesh(new THREE.TorusGeometry(0.5, 0.055, 8, 24), mat.warning);
    ring.position.y = 1.75;
    anomaly.add(ring);
    const handA = box(anomaly, [0, 1.78, 0.09], [0.045, 0.32, 0.035], mat.light);
    handA.rotation.z = -0.7;
    const handB = box(anomaly, [0.1, 1.78, 0.1], [0.25, 0.04, 0.035], mat.light);
    handB.rotation.z = 0.2;
  } else if (kind === 1) {
    // A chair that hangs in the air.
    box(anomaly, [0, 1.12, 0], [0.95, 0.14, 0.9], mat.anomaly);
    box(anomaly, [0, 1.7, 0.39], [0.95, 1.0, 0.14], mat.anomaly);
    for (const xx of [-0.36, 0.36]) {
      box(anomaly, [xx, 0.67, -0.31], [0.09, 0.7, 0.09], mat.metal);
      box(anomaly, [xx, 0.67, 0.31], [0.09, 0.7, 0.09], mat.metal);
    }
  } else {
    // An extra empty bed with a light above it.
    box(anomaly, [0, 0.34, 0], [1.2, 0.2, 2.1], mat.anomaly);
    box(anomaly, [0, 0.52, 0], [1.12, 0.16, 1.95], mat.sheet);
    const orb = new THREE.Mesh(new THREE.SphereGeometry(0.16, 12, 10), mat.warning);
    orb.position.set(0, 2.1, 0);
    anomaly.add(orb);
  }

  anomaly.position.set(x, 0, z);
  shiftObjects.add(anomaly);
  interactables.push({
    kind: "anomaly",
    label: "Unusual object",
    position: new THREE.Vector3(x, 0, z),
    mesh: anomaly,
    done: false
  });
}

function buildEndlessDoor(hallIndex) {
  const x = hallCenters[hallIndex];
  const door = new THREE.Group();
  door.position.set(x, 0, -50);
  box(door, [-0.98, 1.2, 0], [0.16, 2.4, 0.25], mat.trim);
  box(door, [0.98, 1.2, 0], [0.16, 2.4, 0.25], mat.trim);
  box(door, [0, 2.4, 0], [2.12, 0.16, 0.25], mat.trim);
  const slab = box(door, [0, 1.18, -0.05], [1.86, 2.28, 0.13], mat.door);
  const portal = new THREE.Mesh(
    new THREE.PlaneGeometry(1.48, 1.9),
    new THREE.MeshBasicMaterial({ color: 0x142126, transparent: true, opacity: 0.92 })
  );
  portal.position.set(0, 1.2, 0.04);
  door.add(portal);
  const sign = makeLabel("STAFF ONLY", 1.5, 0.32);
  sign.position.set(0, 2.67, 0.03);
  door.add(sign);
  shiftObjects.add(door);
  endlessDoor = {
    kind: "endlessDoor",
    label: "Unmarked door",
    position: new THREE.Vector3(x, 0, -48.8),
    mesh: door,
    done: false
  };
  interactables.push(endlessDoor);
}

function updateObjective() {
  if (inEndless) {
    if (endlessLocked) {
      objectiveEl.textContent = "TRAPPED IN THE ENDLESS WARD · Next shift in " + formatTime(endlessRemaining);
    } else {
      objectiveEl.textContent = "Find the entrance again. Go too far and the door will disappear.";
    }
    return;
  }
  const careText = "Care tasks " + patientsDone + "/2";
  const anomalyText = "Anomalies contained " + anomaliesDone + "/1";
  const eventText = shiftNumber % 5 === 0 ? " · Endless Ward door reported" : "";
  objectiveEl.textContent = careText + " · " + anomalyText + eventText;
}

function startShift(number) {
  shiftNumber = number;
  shiftRemaining = 180;
  patientsDone = 0;
  anomaliesDone = 0;
  shiftCompleteMessageShown = false;
  inEndless = false;
  endlessLocked = false;
  endlessRemaining = 0;
  endlessGroup.visible = false;
  procedureOpen = false;
  procedurePanel.hidden = true;
  removeShiftObjects();

  const slots = [
    [-14, -13], [-14, -29], [-14, -44],
    [0, -16], [0, -34], [0, -47],
    [14, -12], [14, -27], [14, -43]
  ];
  for (let i = slots.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    const temp = slots[i];
    slots[i] = slots[j];
    slots[j] = temp;
  }
  buildPatientBed(slots[0][0] - 1.0, slots[0][1], 1);
  buildPatientBed(slots[1][0] + 1.0, slots[1][1], 2);
  buildAnomaly(slots[2][0], slots[2][1]);

  if (shiftNumber % 5 === 0) {
    selectedEndlessHall = Math.floor(Math.random() * hallCenters.length);
    buildEndlessDoor(selectedEndlessHall);
    say("Shift " + shiftNumber + ": an unmarked door has appeared in one of the wards.", 5);
  } else {
    say("Shift " + shiftNumber + " has begun. The hospital is unusually quiet.", 4);
  }
  updateObjective();
  updateHUD();
}

function updateHUD() {
  shiftLabel.textContent = inEndless ? "ENDLESS WARD" : "SHIFT " + String(shiftNumber).padStart(2, "0");
  clockLabel.textContent = inEndless && endlessLocked ? formatTime(endlessRemaining) : formatTime(shiftRemaining);
  updateObjective();
}

function completeShiftDuties() {
  if (patientsDone >= 2 && anomaliesDone >= 1 && !shiftCompleteMessageShown) {
    shiftCompleteMessageShown = true;
    say("All assigned duties are complete. Keep watch until 06:00.", 5);
    tone(540, 0.18, 0.025, "sine");
  }
}

function openProcedure(patient) {
  activeProcedure = patient;
  procedureIndex = 0;
  procedureOpen = true;
  document.querySelector("#procedureTitle").textContent = "PATIENT " + (patientsDone + 1) + " · STABILIZATION";
  document.querySelector("#sequenceDisplay").textContent = patient.pattern.join("   →   ");
  document.querySelector("#procedureHint").textContent = "Repeat the monitor pattern. This is a fictional symbol puzzle, not a real medical procedure.";
  document.querySelector("#procedureStatus").textContent = "Choose the symbols in order.";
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
    document.querySelector("#procedureStatus").textContent = "Pattern reset. Try again from the first symbol.";
    tone(125, 0.16, 0.025, "triangle");
    return;
  }
  procedureIndex++;
  if (procedureIndex >= activeProcedure.pattern.length) {
    const patient = activeProcedure;
    patient.done = true;
    if (patient.mesh) shiftObjects.remove(patient.mesh);
    interactables = interactables.filter(item => item !== patient);
    patientsDone++;
    closeProcedure();
    say("Patient stable. The monitor is steady again.", 3.5);
    tone(620, 0.22, 0.03, "sine");
    completeShiftDuties();
    updateObjective();
  } else {
    document.querySelector("#procedureStatus").textContent = "Good. " + procedureIndex + " of " + activeProcedure.pattern.length + " matched.";
  }
}

document.querySelectorAll(".symbol-choice").forEach(button => {
  button.addEventListener("click", () => chooseSymbol(button.dataset.symbol));
});
document.querySelector("#closeProcedure").addEventListener("click", closeProcedure);

function enterEndlessWard() {
  if (!endlessDoor || endlessDoor.done) return;
  endlessReturnPosition.copy(playerRig.position);
  endlessDoor.done = true;
  inEndless = true;
  endlessLocked = false;
  endlessRemaining = 0;
  endlessGroup.visible = true;
  playerRig.position.set(40, 0, 2.5);
  yaw = 0;
  playerRig.rotation.y = yaw;
  previousHandPositions[0] = null;
  previousHandPositions[1] = null;
  interactables = [];
  say("The door closes behind you. The hallway seems much longer from this side.", 5);
  tone(52, 1.2, 0.04, "triangle");
  updateHUD();
}

function leaveEndlessWard() {
  if (endlessLocked) return;
  inEndless = false;
  endlessGroup.visible = false;
  playerRig.position.copy(endlessReturnPosition);
  playerRig.position.y = 0;
  playerRig.rotation.y = yaw;
  previousHandPositions[0] = null;
  previousHandPositions[1] = null;
  interactables = interactables.filter(item => item.kind !== "endlessExit");
  say("You made it back. The door is gone.", 4);
  updateHUD();
}

function lockEndlessWard() {
  if (endlessLocked) return;
  endlessLocked = true;
  endlessRemaining = 300;
  interactables = [];
  say("You have gone too far. The entrance is no longer there.", 5);
  tone(42, 1.6, 0.05, "sawtooth");
  flashEl.style.transition = "none";
  flashEl.style.opacity = "0.2";
  setTimeout(() => {
    flashEl.style.transition = "opacity 1s";
    flashEl.style.opacity = "0";
  }, 100);
  updateHUD();
}

function findNearestInteractable() {
  if (inEndless) {
    if (!endlessLocked) {
      const exitPosition = new THREE.Vector3(40, 0, 2.5);
      const dx = playerRig.position.x - exitPosition.x;
      const dz = playerRig.position.z - exitPosition.z;
      if (Math.hypot(dx, dz) < 3.1) {
        return { kind: "endlessExit", label: "Return to the hospital", position: exitPosition };
      }
    }
    return null;
  }

  const head = new THREE.Vector3();
  camera.getWorldPosition(head);
  let nearest = null;
  let best = 3.1;
  for (const item of interactables) {
    if (item.done) continue;
    const dx = head.x - item.position.x;
    const dz = head.z - item.position.z;
    const distance = Math.hypot(dx, dz);
    if (distance < best) {
      best = distance;
      nearest = item;
    }
  }
  return nearest;
}

function interact() {
  if (!running || paused || procedureOpen) return;
  if (inEndless) {
    if (!endlessLocked && playerRig.position.z > 0.1) leaveEndlessWard();
    return;
  }
  const item = currentNearest || findNearestInteractable();
  if (!item) {
    say("Nothing nearby responds.", 1.7);
    return;
  }
  if (item.kind === "patient") {
    openProcedure(item);
  } else if (item.kind === "anomaly") {
    item.done = true;
    if (item.mesh) shiftObjects.remove(item.mesh);
    interactables = interactables.filter(entry => entry !== item);
    anomaliesDone++;
    say("Anomaly contained. The scanner returns to normal.", 3.5);
    tone(390, 0.28, 0.035, "sine");
    completeShiftDuties();
    updateObjective();
  } else if (item.kind === "endlessDoor") {
    enterEndlessWard();
  } else if (item.kind === "endlessExit") {
    leaveEndlessWard();
  }
  updateHUD();
}

function updatePrompt() {
  currentNearest = findNearestInteractable();
  if (!running || paused || procedureOpen || !currentNearest) {
    promptEl.hidden = true;
    interactButton.disabled = !currentNearest || !running || paused || procedureOpen;
    return;
  }
  const action = currentNearest.kind === "patient" ? "TREAT " + currentNearest.label.toUpperCase()
    : currentNearest.kind === "anomaly" ? "SCAN ANOMALY"
    : currentNearest.kind === "endlessDoor" ? "OPEN THE UNMARKED DOOR"
    : "RETURN TO THE HOSPITAL";
  promptEl.textContent = (renderer.xr.isPresenting ? "TRIGGER" : "E") + "  ·  " + action;
  promptEl.hidden = false;
  interactButton.disabled = false;
  interactButton.textContent = "INTERACT";
}

function applyHandPush(localPush, strength = 2.2) {
  localPush.y = 0;
  if (localPush.lengthSq() < 0.000025) return;
  localPush.multiplyScalar(strength);
  localPush.clampLength(0, 0.18);
  localPush.applyAxisAngle(new THREE.Vector3(0, 1, 0), yaw);
  playerRig.position.add(localPush);
}

function updateVRLocomotion() {
  if (!renderer.xr.isPresenting || inEndless && endlessLocked && false) return;
  const current = [
    vrHands[0].controller.position.clone(),
    vrHands[1].controller.position.clone()
  ];
  const previous = previousHandPositions;
  const palmsTogether = current[0].distanceTo(current[1]) < 0.34 &&
    current[0].y < 1.35 && current[1].y < 1.35;
  const wereTogether = previous[0] && previous[1] &&
    previous[0].distanceTo(previous[1]) < 0.48;

  if (palmsTogether && wereTogether) {
    const oldMidpoint = previous[0].clone().add(previous[1]).multiplyScalar(0.5);
    const newMidpoint = current[0].clone().add(current[1]).multiplyScalar(0.5);
    const push = oldMidpoint.sub(newMidpoint);
    applyHandPush(push, 2.25);
  } else {
    for (let i = 0; i < 2; i++) {
      if (!previous[i]) continue;
      // A hand close to the floor plants; moving it pushes the whole body the other way.
      if (current[i].y < 0.19 && previous[i].y < 0.3) {
        const push = previous[i].clone().sub(current[i]);
        applyHandPush(push, 2.35);
      }
    }
  }

  previousHandPositions[0] = current[0];
  previousHandPositions[1] = current[1];

  // Draw arms from shoulder points to the controller-tracked hands.
  for (let i = 0; i < 2; i++) {
    const shoulderLocal = new THREE.Vector3(i === 0 ? -0.22 : 0.22, 1.22, -0.1);
    const shoulderWorld = playerRig.localToWorld(shoulderLocal);
    const handWorld = vrHands[i].controller.getWorldPosition(new THREE.Vector3());
    vrHands[i].arm.geometry.setFromPoints([shoulderWorld, handWorld]);
  }
}

function resetHandHistory() {
  previousHandPositions[0] = null;
  previousHandPositions[1] = null;
}

function keepPlayerGrounded() {
  // The feet/origin remain on the real floor. Local-floor tracking supplies headset height.
  playerRig.position.y = 0;
  if (inEndless) {
    playerRig.position.x = THREE.MathUtils.clamp(playerRig.position.x, 36.2, 43.8);
    playerRig.position.z = THREE.MathUtils.clamp(playerRig.position.z, -255, 8);
  } else {
    playerRig.position.x = THREE.MathUtils.clamp(playerRig.position.x, -21, 21);
    playerRig.position.z = THREE.MathUtils.clamp(playerRig.position.z, -58, 13);
  }
}

function triggerAtmosphereEvent() {
  const events = [
    "A call bell rings in an empty room.",
    "The intercom clicks on, but nobody speaks.",
    "A light turns off behind you.",
    "You hear a trolley rolling somewhere out of sight.",
    "A room number looks different when you look back.",
    "The monitor at the nurses station flickers once."
  ];
  say(events[Math.floor(Math.random() * events.length)], 3.2);
  if (Math.random() < 0.5) tone(55 + Math.random() * 32, 1.1, 0.025, "triangle");
  if (Math.random() < 0.3) {
    distantFigure.position.set(hallCenters[Math.floor(Math.random() * hallCenters.length)], 0, playerRig.position.z - 17);
    distantFigure.visible = true;
    figureTime = 1.6;
  }
  randomEventTimer = 22 + Math.random() * 28;
}

function startGame() {
  initAudio();
  running = true;
  paused = false;
  menu.hidden = true;
  pauseScreen.hidden = true;
  hud.hidden = false;
  procedurePanel.hidden = true;
  procedureOpen = false;
  playerRig.position.set(0, 0, 8);
  camera.position.set(0, 1.65, 0);
  yaw = 0;
  pitch = 0;
  playerRig.rotation.y = 0;
  startShift(1);
  if (!renderer.xr.isPresenting) renderer.domElement.requestPointerLock?.();
}

function pauseGame() {
  if (!running || renderer.xr.isPresenting) return;
  paused = true;
  pauseScreen.hidden = false;
  document.exitPointerLock?.();
}

function resumeGame() {
  paused = false;
  pauseScreen.hidden = true;
  renderer.domElement.requestPointerLock?.();
}

playButton.addEventListener("click", startGame);
interactButton.addEventListener("click", interact);
document.querySelector("#pauseButton").addEventListener("click", pauseGame);
document.querySelector("#resumeButton").addEventListener("click", resumeGame);
document.querySelector("#menuButton").addEventListener("click", () => {
  running = false;
  paused = false;
  procedureOpen = false;
  procedurePanel.hidden = true;
  pauseScreen.hidden = true;
  hud.hidden = true;
  menu.hidden = false;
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
document.addEventListener("keyup", event => {
  keys[event.code] = false;
});
document.addEventListener("mousemove", event => {
  if (document.pointerLockElement && running && !paused && !renderer.xr.isPresenting && !procedureOpen) {
    yaw -= event.movementX * 0.0022;
    pitch -= event.movementY * 0.0018;
    pitch = THREE.MathUtils.clamp(pitch, -1.15, 1.15);
  }
});
renderer.domElement.addEventListener("click", () => {
  if (running && !paused && !renderer.xr.isPresenting && !procedureOpen) renderer.domElement.requestPointerLock?.();
});

vrButton.addEventListener("click", async () => {
  initAudio();
  if (!navigator.xr || !renderer.xr.enabled) {
    say("WebXR is not available here. Open the game in Meta Quest Browser.", 5);
    return;
  }
  try {
    xrAvailable = await navigator.xr.isSessionSupported("immersive-vr");
    if (!xrAvailable) {
      say("Immersive VR is not available. Try Meta Quest Browser over HTTPS.", 5);
      return;
    }
    const session = await navigator.xr.requestSession("immersive-vr", {
      requiredFeatures: ["local-floor"],
      optionalFeatures: ["bounded-floor", "dom-overlay"],
      domOverlay: { root: document.body }
    });
    await renderer.xr.setSession(session);
    initAudio();
  } catch (error) {
    console.error("WebXR start failed:", error);
    say("VR could not start. Check that this page is open in Meta Quest Browser.", 5);
  }
});

renderer.xr.addEventListener("sessionstart", () => {
  running = true;
  paused = false;
  menu.hidden = true;
  pauseScreen.hidden = true;
  hud.hidden = false;
  procedurePanel.hidden = true;
  procedureOpen = false;
  // Do not add a fake 1.65m camera offset in VR: local-floor gives the real tracked head height.
  camera.position.set(0, 0, 0);
  playerRig.position.y = 0;
  resetHandHistory();
  if (shiftNumber === 1 && patientsDone === 0 && anomaliesDone === 0 && interactables.length === 0) startShift(1);
  say("Your feet are on the hospital floor. Check the wards.", 4);
});

renderer.xr.addEventListener("sessionend", () => {
  running = false;
  paused = false;
  hud.hidden = true;
  procedurePanel.hidden = true;
  menu.hidden = false;
  camera.position.set(0, 1.65, 0);
  resetHandHistory();
});

function updateDesktopMovement(dt) {
  let forward = 0;
  let sideways = 0;
  if (keys.KeyW || keys.ArrowUp) forward += 1;
  if (keys.KeyS || keys.ArrowDown) forward -= 1;
  if (keys.KeyD || keys.ArrowRight) sideways += 1;
  if (keys.KeyA || keys.ArrowLeft) sideways -= 1;
  const length = Math.hypot(forward, sideways);
  if (length <= 0) return;
  if (length > 1) {
    forward /= length;
    sideways /= length;
  }
  const speed = 3.3;
  playerRig.position.x += (Math.sin(yaw) * forward + Math.cos(yaw) * sideways) * speed * dt;
  playerRig.position.z += (-Math.cos(yaw) * forward + Math.sin(yaw) * sideways) * speed * dt;
  camera.rotation.order = "YXZ";
  camera.rotation.y = yaw;
  camera.rotation.x = pitch;
}

function updateVRTurn(dt) {
  if (!renderer.xr.isPresenting) return;
  const session = renderer.xr.getSession();
  if (!session) return;
  for (const source of session.inputSources) {
    if (source.handedness !== "right" || !source.gamepad) continue;
    const axes = source.gamepad.axes;
    const turnX = axes.length >= 4 ? axes[2] : axes[0];
    if (Math.abs(turnX) > 0.17) yaw -= turnX * dt * 2.0;
  }
  playerRig.rotation.y = yaw;
}

function update(dt) {
  if (!running || paused) return;

  if (!procedureOpen) {
    if (renderer.xr.isPresenting) {
      updateVRLocomotion();
      updateVRTurn(dt);
    } else {
      updateDesktopMovement(dt);
    }
  }
  keepPlayerGrounded();

  for (const item of hospitalLights) {
    flickerTime -= dt;
    if (flickerTime <= 0) flickerTime = 0.05 + Math.random() * 0.13;
    const glitch = Math.random() < 0.0009 ? 0.06 : 1;
    item.light.intensity = item.base * glitch;
  }

  if (messageTimer > 0) {
    messageTimer -= dt;
    if (messageTimer <= 0) messageEl.style.opacity = "0";
  }

  if (distantFigure.visible) {
    figureTime -= dt;
    if (figureTime <= 0) distantFigure.visible = false;
  }

  if (inEndless) {
    const depth = Math.max(0, -playerRig.position.z);
    if (!endlessLocked && depth >= 45) lockEndlessWard();
    if (endlessLocked) {
      endlessRemaining = Math.max(0, endlessRemaining - dt);
      clockLabel.textContent = formatTime(endlessRemaining);
      objectiveEl.textContent = "TRAPPED IN THE ENDLESS WARD · NEXT SHIFT IN " + formatTime(endlessRemaining);
      if (endlessRemaining <= 0) {
        say("The next shift begins. You are back at the nurses station.", 5);
        endlessGroup.visible = false;
        startShift(shiftNumber + 1);
        playerRig.position.set(0, 0, 8);
        yaw = 0;
        playerRig.rotation.y = 0;
        resetHandHistory();
      }
    } else {
      clockLabel.textContent = "FIND EXIT";
      objectiveEl.textContent = "The endless hallway repeats. Find the entrance before you go too far.";
    }
  } else {
    shiftRemaining = Math.max(0, shiftRemaining - dt);
    clockLabel.textContent = formatTime(shiftRemaining);
    if (shiftRemaining <= 0) {
      say("06:00. The next shift is beginning.", 4);
      startShift(shiftNumber + 1);
      playerRig.position.set(0, 0, 8);
      yaw = 0;
      playerRig.rotation.y = 0;
      resetHandHistory();
    }
    if (patientsDone >= 2 && anomaliesDone >= 1 && !shiftCompleteMessageShown) completeShiftDuties();
  }

  randomEventTimer -= dt;
  if (randomEventTimer <= 0 && !inEndless) triggerAtmosphereEvent();
  else if (randomEventTimer <= 0 && inEndless) {
    say(["You hear a door close far behind you.", "The ceiling lights repeat in the same pattern.", "A room number counts down instead of up.", "Your footsteps stop echoing."][Math.floor(Math.random() * 4)], 3.4);
    tone(45 + Math.random() * 20, 1.3, 0.03, "triangle");
    randomEventTimer = 16 + Math.random() * 22;
  }

  updatePrompt();
  if (!renderer.xr.isPresenting) {
    camera.rotation.order = "YXZ";
    camera.rotation.y = yaw;
    camera.rotation.x = pitch;
  }
}

renderer.setAnimationLoop(time => {
  const dt = Math.min((time - (lastTime || time)) / 1000, 0.05);
  lastTime = time;
  update(dt);
  renderer.render(scene, camera);
});

window.addEventListener("resize", () => {
  camera.aspect = innerWidth / innerHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(innerWidth, innerHeight);
});
