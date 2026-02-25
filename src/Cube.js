export default class Cube {
  constructor(gl) {
    this.gl = gl;

    const P = [
      // +Z
      -0.5,-0.5, 0.5,  0.5,-0.5, 0.5,  0.5, 0.5, 0.5,
      -0.5,-0.5, 0.5,  0.5, 0.5, 0.5, -0.5, 0.5, 0.5,
      // -Z
      -0.5,-0.5,-0.5, -0.5, 0.5,-0.5,  0.5, 0.5,-0.5,
      -0.5,-0.5,-0.5,  0.5, 0.5,-0.5,  0.5,-0.5,-0.5,
      // +X
       0.5,-0.5,-0.5,  0.5, 0.5,-0.5,  0.5, 0.5, 0.5,
       0.5,-0.5,-0.5,  0.5, 0.5, 0.5,  0.5,-0.5, 0.5,
      // -X
      -0.5,-0.5,-0.5, -0.5,-0.5, 0.5, -0.5, 0.5, 0.5,
      -0.5,-0.5,-0.5, -0.5, 0.5, 0.5, -0.5, 0.5,-0.5,
      // +Y
      -0.5, 0.5,-0.5, -0.5, 0.5, 0.5,  0.5, 0.5, 0.5,
      -0.5, 0.5,-0.5,  0.5, 0.5, 0.5,  0.5, 0.5,-0.5,
      // -Y
      -0.5,-0.5,-0.5,  0.5,-0.5,-0.5,  0.5,-0.5, 0.5,
      -0.5,-0.5,-0.5,  0.5,-0.5, 0.5, -0.5,-0.5, 0.5,
    ];

    const N = [
      // +Z
      0,0,1, 0,0,1, 0,0,1,  0,0,1, 0,0,1, 0,0,1,
      // -Z
      0,0,-1,0,0,-1,0,0,-1, 0,0,-1,0,0,-1,0,0,-1,
      // +X
      1,0,0, 1,0,0, 1,0,0,  1,0,0, 1,0,0, 1,0,0,
      // -X
      -1,0,0,-1,0,0,-1,0,0, -1,0,0,-1,0,0,-1,0,0,
      // +Y
      0,1,0, 0,1,0, 0,1,0,  0,1,0, 0,1,0, 0,1,0,
      // -Y
      0,-1,0,0,-1,0,0,-1,0, 0,-1,0,0,-1,0,0,-1,0,
    ];

    this.count = 36;

    this.posBuf = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, this.posBuf);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(P), gl.STATIC_DRAW);

    this.norBuf = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, this.norBuf);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(N), gl.STATIC_DRAW);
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
    this.gl.drawArrays(this.gl.TRIANGLES, 0, this.count);
  }
}