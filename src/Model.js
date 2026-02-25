export default class Model {
  constructor(gl) {
    this.gl = gl;
    this.ready = false;
    this.count = 0;
    this.posBuf = null;
    this.norBuf = null;
  }

  async load(url) {
    const gl = this.gl;
    const text = await (await fetch(url)).text();

    const verts = [];
    const norms = [];
    const faces = [];

    const lines = text.split("\n");
    for (const line of lines) {
      const s = line.trim();
      if (!s || s.startsWith("#")) continue;
      const parts = s.split(/\s+/);
      if (parts[0] === "v") {
        verts.push([+parts[1], +parts[2], +parts[3]]);
      } else if (parts[0] === "vn") {
        norms.push([+parts[1], +parts[2], +parts[3]]);
      } else if (parts[0] === "f") {
        // triangulate fan
        const f = parts.slice(1).map(tok => tok.split("/").map(x => (x ? +x : 0)));
        for (let i = 1; i + 1 < f.length; i++) {
          faces.push([f[0], f[i], f[i+1]]);
        }
      }
    }

    const outPos = [];
    const outNor = [];

    function sub(a,b){ return [a[0]-b[0], a[1]-b[1], a[2]-b[2]]; }
    function cross(a,b){ return [a[1]*b[2]-a[2]*b[1], a[2]*b[0]-a[0]*b[2], a[0]*b[1]-a[1]*b[0]]; }
    function norm(v){
      const L = Math.hypot(v[0],v[1],v[2]) || 1;
      return [v[0]/L, v[1]/L, v[2]/L];
    }

    for (const tri of faces) {
      const p = tri.map(vtn => verts[vtn[0]-1]);
      let faceN = null;

      // If vn missing, compute per-face normal
      if (norms.length === 0 || tri.some(vtn => !vtn[2])) {
        const e1 = sub(p[1], p[0]);
        const e2 = sub(p[2], p[0]);
        faceN = norm(cross(e1, e2));
      }

      for (const vtn of tri) {
        const pos = verts[vtn[0]-1];
        outPos.push(pos[0], pos[1], pos[2]);

        let n;
        if (faceN) n = faceN;
        else n = norms[vtn[2]-1];

        outNor.push(n[0], n[1], n[2]);
      }
    }

    this.count = outPos.length / 3;

    this.posBuf = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, this.posBuf);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(outPos), gl.STATIC_DRAW);

    this.norBuf = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, this.norBuf);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(outNor), gl.STATIC_DRAW);

    this.ready = true;
  }

  bind(program) {
    const gl = this.gl;
    const aPos = gl.getAttribLocation(program, "aPosition");
    const aNor = gl.getAttribLocation(program, "aNormal");

    gl.bindBuffer(gl.ARRAY_BUFFER, this.posBuf);
    gl.vertexAttribPointer(aPos, 3, gl.FLOAT, false, 0, 0);
    gl.enableVertexAttribArray(aPos);

    gl.bindBuffer(gl.ARRAY_BUFFER, this.norBuf);
    gl.vertexAttribPointer(aNor, 3, gl.FLOAT, false, 0, 0);
    gl.enableVertexAttribArray(aNor);
  }

  draw() {
    if (!this.ready) return;
    this.gl.drawArrays(this.gl.TRIANGLES, 0, this.count);
  }
}