import World from "./World.js";

const canvas = document.getElementById("webgl");
const gl = canvas.getContext("webgl", { antialias: true });
if (!gl) throw new Error("WebGL not supported");


function resize() {
  const dpr = window.devicePixelRatio || 1;
  const w = Math.floor(canvas.clientWidth * dpr);
  const h = Math.floor(canvas.clientHeight * dpr);
  if (canvas.width !== w || canvas.height !== h) {
    canvas.width = w; canvas.height = h;
    gl.viewport(0, 0, w, h);
  }
}
window.addEventListener("resize", resize);
resize();

gl.enable(gl.DEPTH_TEST);

const world = new World(gl, canvas);

// UI wiring
function $(id) { return document.getElementById(id); }
const ui = {
  toggleLighting: $("toggleLighting"),
  toggleNormals: $("toggleNormals"),
  togglePoint: $("togglePoint"),
  toggleSpot: $("toggleSpot"),
  lx: $("lx"), ly: $("ly"), lz: $("lz"),
  lr: $("lr"), lg: $("lg"), lb: $("lb"),
  cut: $("cut"),
  lxv: $("lxv"), lyv: $("lyv"), lzv: $("lzv"),
  cutv: $("cutv"),
};

function syncLabels() {
  ui.lxv.textContent = Number(ui.lx.value).toFixed(2);
  ui.lyv.textContent = Number(ui.ly.value).toFixed(2);
  ui.lzv.textContent = Number(ui.lz.value).toFixed(2);
  ui.cutv.textContent = Number(ui.cut.value).toFixed(1);
}
syncLabels();

["lx","ly","lz","lr","lg","lb","cut"].forEach(k => {
  ui[k].addEventListener("input", () => {
    syncLabels();
    world.setUI({
      lightPos: [Number(ui.lx.value), Number(ui.ly.value), Number(ui.lz.value)],
      lightColor: [Number(ui.lr.value), Number(ui.lg.value), Number(ui.lb.value)],
      spotCutoffDeg: Number(ui.cut.value),
    });
  });
});

ui.toggleLighting.onclick = () => {
  world.state.useLighting = !world.state.useLighting;
  ui.toggleLighting.textContent = `Lighting: ${world.state.useLighting ? "ON" : "OFF"}`;
};
ui.toggleNormals.onclick = () => {
  world.state.showNormals = !world.state.showNormals;
  ui.toggleNormals.textContent = `Normals: ${world.state.showNormals ? "ON" : "OFF"}`;
};
ui.togglePoint.onclick = () => {
  world.state.pointLightOn = !world.state.pointLightOn;
  ui.togglePoint.textContent = `Point Light: ${world.state.pointLightOn ? "ON" : "OFF"}`;
};
ui.toggleSpot.onclick = () => {
  world.state.spotLightOn = !world.state.spotLightOn;
  ui.toggleSpot.textContent = `Spot Light: ${world.state.spotLightOn ? "ON" : "OFF"}`;
};

// Initialize UI values into world
world.setUI({
  lightPos: [Number(ui.lx.value), Number(ui.ly.value), Number(ui.lz.value)],
  lightColor: [Number(ui.lr.value), Number(ui.lg.value), Number(ui.lb.value)],
  spotCutoffDeg: Number(ui.cut.value),
});

// Render loop
let last = performance.now();
function tick(now) {
  resize();
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;

  world.update(dt);
  world.render();

  requestAnimationFrame(tick);
}
requestAnimationFrame(tick);