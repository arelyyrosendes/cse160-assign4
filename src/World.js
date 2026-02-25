import Camera from "./Camera.js";
import Cube from "./Cube.js";
import Sphere from "./Sphere.js";
import Model from "./Model.js";

const VSHADER = `
precision mediump float;

attribute vec3 aPosition;
attribute vec3 aNormal;

uniform mat4 uModel;
uniform mat4 uView;
uniform mat4 uProj;
uniform mat4 uNormalMatrix;

varying vec3 vWorldPos;
varying vec3 vWorldNormal;

void main() {
  vec4 worldPos = uModel * vec4(aPosition, 1.0);
  vWorldPos = worldPos.xyz;

  // correct normal transform (inverse-transpose of model matrix)
  vWorldNormal = normalize((uNormalMatrix * vec4(aNormal, 0.0)).xyz);

  gl_Position = uProj * uView * worldPos;
}
`;

const FSHADER = `
precision mediump float;

varying vec3 vWorldPos;
varying vec3 vWorldNormal;

uniform vec3 uColor;

uniform vec3 uViewPos;

uniform bool uUseLighting;
uniform bool uShowNormals;

uniform bool uPointLightOn;
uniform vec3 uLightPos;
uniform vec3 uLightColor;

uniform bool uSpotLightOn;
uniform vec3 uSpotPos;
uniform vec3 uSpotDir;     // normalized
uniform float uSpotCutoff; // cos(cutoff angle)

vec3 phong(vec3 baseColor, vec3 N, vec3 L, vec3 V, vec3 lightColor) {
  // ambient
  float ka = 0.18;
  vec3 ambient = ka * baseColor * lightColor;

  // diffuse
  float diff = max(dot(N, L), 0.0);
  vec3 diffuse = diff * baseColor * lightColor;

  // specular
  float ks = 0.55;
  float shininess = 48.0;
  vec3 R = reflect(-L, N);
  float spec = pow(max(dot(V, R), 0.0), shininess);
  vec3 specular = ks * spec * lightColor;

  return ambient + diffuse + specular;
}

void main() {
  vec3 N = normalize(vWorldNormal);

  // normal visualization
  if (uShowNormals) {
    gl_FragColor = vec4(N * 0.5 + 0.5, 1.0);
    return;
  }

  vec3 baseColor = uColor;

  if (!uUseLighting) {
    gl_FragColor = vec4(baseColor, 1.0);
    return;
  }

  vec3 V = normalize(uViewPos - vWorldPos);
  vec3 outColor = vec3(0.0);

  // Point light
  if (uPointLightOn) {
    vec3 Lp = normalize(uLightPos - vWorldPos);
    outColor += phong(baseColor, N, Lp, V, uLightColor);
  }

  // Spot light (hard cutoff)
  if (uSpotLightOn) {
    vec3 Ls = normalize(uSpotPos - vWorldPos);
    float theta = dot(normalize(-Ls), normalize(uSpotDir)); // compare against spot direction
    if (theta > uSpotCutoff) {
      outColor += phong(baseColor, N, Ls, V, uLightColor) * 0.9;
    }
  }

  gl_FragColor = vec4(outColor, 1.0);
}
`;

export default class World {
  constructor(gl, canvas) {
    this.gl = gl;
    this.canvas = canvas;

    if (!initShaders(gl, VSHADER, FSHADER)) {
      throw new Error("Shader compile/link failed. Check console for shader errors.");
    }
    this.prog = gl.program;

    this.camera = new Camera(canvas);

    this.cube = new Cube(gl);
    this.sphere = new Sphere(gl, 26, 26);

    this.obj = new Model(gl);
    this.obj.load("./assets/models/teapot.obj").catch(() => {
      console.warn("OBJ load failed (path or file missing). Scene will still render.");
    });

    // Toggle state
    this.state = {
      useLighting: true,
      showNormals: false,
      pointLightOn: true,
      spotLightOn: true,
    };

    // UI-controlled light base position + color
    this.uiLightPos = [2.5, 2.0, 2.5];
    this.lightColor = [1.0, 1.0, 1.0];
    this.spotCutoffDeg = 18;

    // Time for animation
    this.t = 0;

    // Uniform locations
    const u = (name) => gl.getUniformLocation(this.prog, name);

    this.uModel = u("uModel");
    this.uView = u("uView");
    this.uProj = u("uProj");
    this.uNormalMatrix = u("uNormalMatrix");

    this.uColor = u("uColor");
    this.uViewPos = u("uViewPos");

    this.uUseLighting = u("uUseLighting");
    this.uShowNormals = u("uShowNormals");

    this.uPointLightOn = u("uPointLightOn");
    this.uLightPos = u("uLightPos");
    this.uLightColor = u("uLightColor");

    this.uSpotLightOn = u("uSpotLightOn");
    this.uSpotPos = u("uSpotPos");
    this.uSpotDir = u("uSpotDir");
    this.uSpotCutoff = u("uSpotCutoff");
  }

  // Called from main.js when sliders move
  setUI({ lightPos, lightColor, spotCutoffDeg }) {
    if (lightPos) this.uiLightPos = lightPos;         // [x,y,z]
    if (lightColor) this.lightColor = lightColor;     // [r,g,b]
    if (typeof spotCutoffDeg === "number") this.spotCutoffDeg = spotCutoffDeg;
  }

  update(dt) {
    this.camera.update(dt);
    this.t += dt;
  }

  render() {
    const gl = this.gl;
    gl.useProgram(this.prog);

    gl.clearColor(0.06, 0.06, 0.08, 1);
    gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);

    // Projection + view
    const proj = new Matrix4();
    proj.setPerspective(60, gl.canvas.width / gl.canvas.height, 0.1, 100);

    const view = this.camera.getViewMatrix();

    gl.uniformMatrix4fv(this.uView, false, view.elements);
    gl.uniformMatrix4fv(this.uProj, false, proj.elements);

    // Camera position
    gl.uniform3f(this.uViewPos, this.camera.position[0], this.camera.position[1], this.camera.position[2]);

    // Toggles
    gl.uniform1i(this.uUseLighting, this.state.useLighting ? 1 : 0);
    gl.uniform1i(this.uShowNormals, this.state.showNormals ? 1 : 0);
    gl.uniform1i(this.uPointLightOn, this.state.pointLightOn ? 1 : 0);
    gl.uniform1i(this.uSpotLightOn, this.state.spotLightOn ? 1 : 0);

    // Light color
    gl.uniform3f(this.uLightColor, this.lightColor[0], this.lightColor[1], this.lightColor[2]);

    // ---------- POINT LIGHT ----------
    const orbitRadius = 1.5;
    const orbit = [
      Math.cos(this.t) * orbitRadius,
      0.0,
      Math.sin(this.t) * orbitRadius,
    ];

    const pointLightPos = [
      this.uiLightPos[0] + orbit[0],
      this.uiLightPos[1] + orbit[1],
      this.uiLightPos[2] + orbit[2],
    ];

    gl.uniform3f(this.uLightPos, pointLightPos[0], pointLightPos[1], pointLightPos[2]);

    // ---------- SPOTLIGHT ----------
    const spotPos = this.camera.position;     // [x,y,z]
    const spotDir = this.camera.getForward(); // [x,y,z] normalized
    gl.uniform3f(this.uSpotPos, spotPos[0], spotPos[1], spotPos[2]);
    gl.uniform3f(this.uSpotDir, spotDir[0], spotDir[1], spotDir[2]);

    const cutoffCos = Math.cos((this.spotCutoffDeg * Math.PI) / 180);
    gl.uniform1f(this.uSpotCutoff, cutoffCos);

    // Draw scene 
    this.drawWorldAndAnimal();
    this.drawSpheres();
    this.drawObj();

    // Light marker cube 
    this.drawLightMarker(pointLightPos);
  }

  // Sets model + normal matrix uniforms 
  setModelAndNormal(modelMatrix) {
    const gl = this.gl;
    gl.uniformMatrix4fv(this.uModel, false, modelMatrix.elements);

    const normalMatrix = new Matrix4();
    normalMatrix.setInverseOf(modelMatrix);
    normalMatrix.transpose();
    gl.uniformMatrix4fv(this.uNormalMatrix, false, normalMatrix.elements);
  }

  drawColoredCube(model, color) {
    const gl = this.gl;
    gl.uniform3f(this.uColor, color[0], color[1], color[2]);
    this.setModelAndNormal(model);
    this.cube.bind(this.prog);
    this.cube.draw();
  }

  drawColoredSphere(model, color) {
    const gl = this.gl;
    gl.uniform3f(this.uColor, color[0], color[1], color[2]);
    this.setModelAndNormal(model);
    this.sphere.bind(this.prog);
    this.sphere.draw();
  }

  drawWorldAndAnimal() {
    // Ground
    {
      const m = new Matrix4();
      m.setTranslate(0, -1, 0);
      m.scale(12, 0.2, 12);
      this.drawColoredCube(m, [0.25, 0.35, 0.25]);
    }

    // Walls
    {
      const m1 = new Matrix4();
      m1.setTranslate(0, 0.0, -6);
      m1.scale(12, 3, 0.2);
      this.drawColoredCube(m1, [0.20, 0.22, 0.28]);

      const m2 = new Matrix4();
      m2.setTranslate(-6, 0.0, 0);
      m2.scale(0.2, 3, 12);
      this.drawColoredCube(m2, [0.20, 0.22, 0.28]);
    }

    // Pig body
    {
      const m = new Matrix4();
      m.setTranslate(0.8, -0.2, 0.6);
      m.scale(1.6, 0.9, 1.0);
      this.drawColoredCube(m, [0.85, 0.55, 0.70]);
    }
    // Pig head
    {
      const m = new Matrix4();
      m.setTranslate(2.0, 0.05, 0.6);
      m.scale(0.7, 0.6, 0.7);
      this.drawColoredCube(m, [0.88, 0.60, 0.75]);
    }
    // Snout
    {
      const m = new Matrix4();
      m.setTranslate(2.45, 0.0, 0.6);
      m.scale(0.35, 0.28, 0.35);
      this.drawColoredCube(m, [0.95, 0.70, 0.82]);
    }

    // Legs
    const legs = [
      [0.2, -0.75, 0.2], [0.2, -0.75, 1.0],
      [1.4, -0.75, 0.2], [1.4, -0.75, 1.0],
    ];
    for (const [x, y, z] of legs) {
      const m = new Matrix4();
      m.setTranslate(x, y, z);
      m.scale(0.25, 0.6, 0.25);
      this.drawColoredCube(m, [0.45, 0.25, 0.35]);
    }
  }

  drawSpheres() {
    // Sphere 1
    {
      const m = new Matrix4();
      m.setTranslate(-1.5, 0.2, -0.5);
      m.scale(1.4, 1.4, 1.4);
      this.drawColoredSphere(m, [0.20, 0.55, 0.85]);
    }

    // Sphere 2
    {
      const m = new Matrix4();
      m.setTranslate(-2.8, -0.1, 2.0);
      m.scale(1.0, 1.0, 1.0);
      this.drawColoredSphere(m, [0.85, 0.55, 0.20]);
    }
  }

  drawObj() {
    if (!this.obj || !this.obj.ready) return;

    const m = new Matrix4();
    m.setTranslate(-0.5, -0.8, -2.2);
    m.scale(0.8, 0.8, 0.8);
    m.rotate(35, 0, 1, 0);

    this.gl.uniform3f(this.uColor, 0.85, 0.85, 0.88);
    this.setModelAndNormal(m);

    this.obj.bind(this.prog);
    this.obj.draw();
  }

  drawLightMarker(lightPosArray) {
    const m = new Matrix4();
    m.setTranslate(lightPosArray[0], lightPosArray[1], lightPosArray[2]);
    m.scale(0.15, 0.15, 0.15);
    this.drawColoredCube(m, [1.0, 1.0, 0.2]);
  }
}