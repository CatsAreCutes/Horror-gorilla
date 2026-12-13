import * as THREE from "https://cdn.jsdelivr.net/npm/three@0.180.0/build/three.module.js";

const root = document.querySelector("#game");
const menu = document.querySelector("#menu");
const hud = document.querySelector("#hud");
const pauseScreen = document.querySelector("#pauseScreen");
const playButton = document.querySelector("#playButton");
const vrButton = document.querySelector("#vrButton");
const messageEl = document.querySelector("#message");
const flashEl = document.querySelector("#flash");

const scene = new THREE.Scene();
scene.background = new THREE.Color(0x080d0b);
scene.fog = new THREE.FogExp2(0x080d0b, 0.035);

const camera = new THREE.PerspectiveCamera(75, innerWidth / innerHeight, 0.1, 100);
// Move the whole player rig in VR. Moving the XR camera directly gets
// overwritten by headset tracking, which made the old VR controls fail.
const playerRig = new THREE.Group();
scene.add(playerRig);
camera.position.set(0, 1.7, 0);
playerRig.add(camera);
playerRig.position.set(0, 0, 7);

const renderer = new THREE.WebGLRenderer({ antialias: true });
renderer.setPixelRatio(Math.min(devicePixelRatio, 1.7));
renderer.setSize(innerWidth, innerHeight);
renderer.xr.enabled = true;
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
root.appendChild(renderer.domElement);

// VR hands: controller-tracked palms plus simple forearms.
const vrHands = [];
const previousHandPositions = [null, null];
const handWorld = new THREE.Vector3();
for (let i = 0; i < 2; i++) {
  const controller = renderer.xr.getController(i);
  scene.add(controller);
  const hand = new THREE.Mesh(
    new THREE.SphereGeometry(0.13, 14, 12),
    new THREE.MeshStandardMaterial({ color: 0x493b30, roughness: 0.9 })
  );
  hand.castShadow = true;
  controller.add(hand);
  const armGeometry = new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(), new THREE.Vector3()]);
  const arm = new THREE.Line(armGeometry, new THREE.LineBasicMaterial({ color: 0x302820 }));
  scene.add(arm);
  vrHands.push({ controller, hand, arm });
}

scene.add(new THREE.HemisphereLight(0x9aa99c, 0x101510, 0.65));
const moon = new THREE.DirectionalLight(0x9aab9d, 0.55);
moon.position.set(-5, 12, 4);
moon.castShadow = true;
scene.add(moon);

const ground = new THREE.Mesh(new THREE.PlaneGeometry(180, 180), new THREE.MeshStandardMaterial({ color: 0x101812, roughness: 1 }));
ground.rotation.x = -Math.PI / 2;
ground.position.y = -0.08;
ground.receiveShadow = true;
scene.add(ground);

const pathMat = new THREE.MeshStandardMaterial({ color: 0x242b24, roughness: 1 });
const path = new THREE.Mesh(new THREE.PlaneGeometry(5, 100), pathMat);
path.rotation.x = -Math.PI / 2;
path.position.set(0, -0.045, -28);
scene.add(path);

const trunkMat = new THREE.MeshStandardMaterial({ color: 0x171d18, roughness: 1 });
const leafMat = new THREE.MeshStandardMaterial({ color: 0x17251b, roughness: 1 });
const trees = [];
function makeTree(x, z, scale = 1) {
  const group = new THREE.Group();
  const trunk = new THREE.Mesh(new THREE.CylinderGeometry(.22 * scale, .42 * scale, 5.2 * scale, 7), trunkMat);
  trunk.position.y = 2.6 * scale;
  trunk.castShadow = true;
  group.add(trunk);
  for (let i = 0; i < 3; i++) {
    const crown = new THREE.Mesh(new THREE.ConeGeometry((2.1 - i * .25) * scale, 3.4 * scale, 7), leafMat);
    crown.position.set(0, (5 + i * 1.25) * scale, 0);
    crown.castShadow = true;
    group.add(crown);
  }
  group.position.set(x, 0, z);
  scene.add(group);
  trees.push(group);
}
for (let z = -78; z < 18; z += 7) {
  makeTree(-5 - Math.random() * 7, z + Math.random() * 4, .75 + Math.random() * .8);
  makeTree(5 + Math.random() * 7, z + Math.random() * 4, .75 + Math.random() * .8);
}

const stonesMat = new THREE.MeshStandardMaterial({ color: 0x303830, roughness: 1 });
for (let i = 0; i < 35; i++) {
  const stone = new THREE.Mesh(new THREE.DodecahedronGeometry(.18 + Math.random() * .32, 0), stonesMat);
  stone.position.set((Math.random() - .5) * 12, .05, -Math.random() * 78);
  stone.rotation.set(Math.random(), Math.random(), Math.random());
  scene.add(stone);
}

const lanterns = [];
for (const z of [-9, -23, -39, -57]) {
  const pole = new THREE.Mesh(new THREE.CylinderGeometry(.07, .09, 3, 6), trunkMat);
  pole.position.set(2.4, 1.5, z);
  scene.add(pole);
  const bulb = new THREE.PointLight(0x9dbb9f, 2.2, 10, 2);
  bulb.position.set(2.4, 2.9, z);
  scene.add(bulb);
  const glow = new THREE.Mesh(new THREE.SphereGeometry(.13, 8, 8), new THREE.MeshBasicMaterial({ color: 0xb4d1b5 }));
  glow.position.copy(bulb.position);
  scene.add(glow);
  lanterns.push({ bulb, glow, base: 2.2 });
}

// A distant, deliberately indistinct silhouette. It never attacks the player.
const figure = new THREE.Group();
const figureMat = new THREE.MeshStandardMaterial({ color: 0x030504, roughness: 1 });
const body = new THREE.Mesh(new THREE.CapsuleGeometry(.42, 1.15, 4, 7), figureMat);
body.position.y = 1.15;
figure.add(body);
const head = new THREE.Mesh(new THREE.SphereGeometry(.34, 8, 8), figureMat);
head.position.y = 2.05;
figure.add(head);
figure.position.set(-2.5, 0, -24);
figure.visible = false;
scene.add(figure);

const keys = {};
let running = false;
let paused = false;
let yaw = 0;
let pitch = 0;
let lastTime = 0;
let nextEvent = 0;
let eventCooldown = 0;
let messageTimer = 0;
let walkTime = 0;
let audioContext = null;
let scareCount = 0;
let xrAvailable = false;

function say(text, duration = 3) {
  messageEl.textContent = text;
  messageEl.style.opacity = "1";
  messageTimer = duration;
}
function initAudio() {
  if (!audioContext) audioContext = new (window.AudioContext || window.webkitAudioContext)();
  if (audioContext.state === "suspended") audioContext.resume();
}
function tone(freq = 75, duration = .7, volume = .045, type = "sine") {
  if (!audioContext) return;
  const osc = audioContext.createOscillator();
  const gain = audioContext.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, audioContext.currentTime);
  osc.frequency.exponentialRampToValueAtTime(Math.max(25, freq * .55), audioContext.currentTime + duration);
  gain.gain.setValueAtTime(volume, audioContext.currentTime);
  gain.gain.exponentialRampToValueAtTime(.001, audioContext.currentTime + duration);
  osc.connect(gain); gain.connect(audioContext.destination);
  osc.start(); osc.stop(audioContext.currentTime + duration);
}
function softScare() {
  scareCount++;
  figure.position.set((Math.random() < .5 ? -1 : 1) * (2.2 + Math.random() * 2), 0, playerRig.position.z - 13 - Math.random() * 8);
  figure.rotation.y = Math.PI + yaw;
  figure.visible = true;
  say(["Did you hear that?", "Don't stop walking.", "Was that there before?", "Something moved between the trees."][Math.floor(Math.random() * 4)], 2.8);
  tone(48 + Math.random() * 18, 1.8, .035, "triangle");
  setTimeout(() => { figure.visible = false; }, 1500 + Math.random() * 900);
  eventCooldown = 12 + Math.random() * 10;
}
function surprise() {
  // A brief atmospheric flash and low sound; no graphic imagery.
  flashEl.style.transition = "none";
  flashEl.style.opacity = ".22";
  tone(110, .38, .075, "sawtooth");
  setTimeout(() => {
    flashEl.style.transition = "opacity .5s";
    flashEl.style.opacity = "0";
  }, 90);
  say("YOU ARE NOT ALONE.", 2.2);
  eventCooldown = 18 + Math.random() * 15;
}
function scheduleEvent() {
  nextEvent = 14 + Math.random() * 22;
}
function startGame() {
  initAudio();
  running = true; paused = false;
  menu.hidden = true; pauseScreen.hidden = true; hud.hidden = false;
  playerRig.position.set(0, 0, 7);
  yaw = 0; pitch = 0;
  scheduleEvent();
  say("The forest is quiet.", 4);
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
document.querySelector("#pauseButton").addEventListener("click", pauseGame);
document.querySelector("#resumeButton").addEventListener("click", resumeGame);
document.querySelector("#menuButton").addEventListener("click", () => {
  running = false; paused = false; pauseScreen.hidden = true; hud.hidden = true; menu.hidden = false;
});
document.addEventListener("keydown", e => {
  keys[e.code] = true;
  if (e.code === "Escape" && running && !paused) pauseGame();
});
document.addEventListener("keyup", e => keys[e.code] = false);
document.addEventListener("mousemove", e => {
  if (document.pointerLockElement && running && !paused && !renderer.xr.isPresenting) {
    yaw -= e.movementX * .0022;
    pitch -= e.movementY * .0018;
    pitch = THREE.MathUtils.clamp(pitch, -1.1, 1.1);
  }
});
renderer.domElement.addEventListener("click", () => {
  if (running && !paused && !renderer.xr.isPresenting) renderer.domElement.requestPointerLock?.();
});

// Keep the VR button visible on Quest browsers and explain any unsupported state.
vrButton.hidden = false;
vrButton.addEventListener("click", async () => {
  initAudio();
  if (!navigator.xr || !renderer.xr.enabled) {
    say("This browser does not provide WebXR. Open the game in Meta Quest Browser.", 5);
    return;
  }
  try {
    xrAvailable = await navigator.xr.isSessionSupported("immersive-vr");
    if (!xrAvailable) {
      say("Immersive VR is not available. Try Meta Quest Browser in a secure tab.", 5);
      return;
    }
    const session = await navigator.xr.requestSession("immersive-vr", {
      optionalFeatures: ["local-floor", "bounded-floor"]
    });
    await renderer.xr.setSession(session);
    initAudio();
  } catch (error) {
    console.error("WebXR start failed:", error);
    say("VR could not start. Make sure this page is open in Meta Quest Browser.", 5);
  }
});
renderer.xr.addEventListener("sessionstart", () => {
  running = true; paused = false; menu.hidden = true; hud.hidden = false;
  scheduleEvent();
});
renderer.xr.addEventListener("sessionend", () => {
  running = false; hud.hidden = true; menu.hidden = false;
  previousHandPositions[0] = null;
  previousHandPositions[1] = null;
});

function updateGorillaHands() {
  if (!renderer.xr.isPresenting) return;
  const floorY = 0.12;
  for (let i = 0; i < vrHands.length; i++) {
    const { controller, arm } = vrHands[i];
    controller.getWorldPosition(handWorld);
    const current = handWorld.clone();
    const previous = previousHandPositions[i];

    // A planted hand pushes the player opposite to the hand's movement.
    if (previous && current.y < floorY && previous.y < floorY) {
      const push = previous.clone().sub(current);
      push.y = 0;
      const distance = push.length();
      if (distance > 0.0005) {
        push.clampLength(0, 0.22);
        playerRig.position.add(push);
      }
    }
    previousHandPositions[i] = current;

    // Draw a simple arm from the tracked hand toward the player's shoulder.
    const shoulder = new THREE.Vector3(
      (i === 0 ? -0.22 : 0.22), 1.25, 0
    );
    camera.localToWorld(shoulder);
    const points = [shoulder, current];
    arm.geometry.setFromPoints(points);
  }
  playerRig.position.x = THREE.MathUtils.clamp(playerRig.position.x, -12, 12);
  playerRig.position.z = THREE.MathUtils.clamp(playerRig.position.z, -85, 10);
}


function update(dt, time) {
  if (!running || paused) return;
  let forward = 0, side = 0;
  if (!renderer.xr.isPresenting) {
    if (keys.KeyW || keys.ArrowUp) forward += 1;
    if (keys.KeyS || keys.ArrowDown) forward -= 1;
    if (keys.KeyD || keys.ArrowRight) side += 1;
    if (keys.KeyA || keys.ArrowLeft) side -= 1;
    const length = Math.hypot(forward, side);
    if (length > 1) { forward /= length; side /= length; }
    const speed = 4.1;
    const dx = (Math.sin(yaw) * forward + Math.cos(yaw) * side) * speed * dt;
    const dz = (-Math.cos(yaw) * forward + Math.sin(yaw) * side) * speed * dt;
    playerRig.position.x += dx;
    playerRig.position.z += dz;
    walkTime += dt * (length > .1 ? 8 : 1.2);
    camera.position.y = 1.7 + (length > .1 ? Math.sin(walkTime) * .035 : 0);
    camera.rotation.order = "YXZ";
    camera.rotation.y = yaw;
    camera.rotation.x = pitch;
  } else {
    // Gorilla Tag-style movement: plant a controller-hand and push away.
    updateGorillaHands();
    const session = renderer.xr.getSession();
    if (session) {
      for (const source of session.inputSources) {
        if (source.handedness !== "right" || !source.gamepad) continue;
        const axes = source.gamepad.axes;
        const turnX = axes.length >= 4 ? axes[2] : axes[0];
        if (Math.abs(turnX) > 0.18) yaw -= turnX * dt * 2.2;
      }
    }
    playerRig.rotation.y = yaw;
  }
  for (const item of lanterns) {
    const flicker = Math.random() > .997 ? .15 + Math.random() * .5 : 1;
    item.bulb.intensity = item.base * flicker;
  }
  if (messageTimer > 0) {
    messageTimer -= dt;
    if (messageTimer <= 0) messageEl.style.opacity = "0";
  }
  eventCooldown = Math.max(0, eventCooldown - dt);
  nextEvent -= dt;
  if (nextEvent <= 0 && eventCooldown <= 0) {
    const roll = Math.random();
    if (roll < .58) softScare();
    else surprise();
    scheduleEvent();
  }
  // The silhouette occasionally appears far ahead, then vanishes.
  if (figure.visible && Math.abs(figure.position.z - playerRig.position.z) < 2) figure.visible = false;
}

renderer.setAnimationLoop((time) => {
  const dt = Math.min((time - (lastTime || time)) / 1000, .05);
  lastTime = time;
  update(dt, time);
  renderer.render(scene, camera);
});

addEventListener("resize", () => {
  camera.aspect = innerWidth / innerHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(innerWidth, innerHeight);
});
