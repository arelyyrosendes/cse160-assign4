var Matrix4 = function(opt_src) {
  var i, s, d;
  if (opt_src && typeof opt_src === 'object' && opt_src.hasOwnProperty('elements')) {
    s = opt_src.elements;
    d = new Float32Array(16);
    for (i = 0; i < 16; ++i) {
      d[i] = s[i];
    }
    this.elements = d;
  } else {
    this.elements = new Float32Array([
      1,0,0,0,
      0,1,0,0,
      0,0,1,0,
      0,0,0,1
    ]);
  }
};

Matrix4.prototype.setIdentity = function() {
  var e = this.elements;
  e[0]=1; e[4]=0; e[8]=0;  e[12]=0;
  e[1]=0; e[5]=1; e[9]=0;  e[13]=0;
  e[2]=0; e[6]=0; e[10]=1; e[14]=0;
  e[3]=0; e[7]=0; e[11]=0; e[15]=1;
  return this;
};

Matrix4.prototype.set = function(src) {
  var i, s, d;
  s = src.elements;
  d = this.elements;
  if (s === d) return;
  for (i = 0; i < 16; ++i) {
    d[i] = s[i];
  }
  return this;
};

Matrix4.prototype.concat = function(other) {
  var i, e, a, b, ai0, ai1, ai2, ai3;
  e = this.elements;
  a = this.elements;
  b = other.elements;

  var result = new Float32Array(16);

  for (i = 0; i < 4; i++) {
    ai0=a[i];  ai1=a[i+4];  ai2=a[i+8];  ai3=a[i+12];
    result[i]    = ai0*b[0] + ai1*b[1] + ai2*b[2]  + ai3*b[3];
    result[i+4]  = ai0*b[4] + ai1*b[5] + ai2*b[6]  + ai3*b[7];
    result[i+8]  = ai0*b[8] + ai1*b[9] + ai2*b[10] + ai3*b[11];
    result[i+12] = ai0*b[12]+ ai1*b[13]+ ai2*b[14] + ai3*b[15];
  }
  this.elements = result;
  return this;
};

Matrix4.prototype.multiply = Matrix4.prototype.concat;

Matrix4.prototype.setTranslate = function(x, y, z) {
  this.setIdentity();
  var e = this.elements;
  e[12] = x;
  e[13] = y;
  e[14] = z;
  return this;
};

Matrix4.prototype.translate = function(x, y, z) {
  return this.concat(new Matrix4().setTranslate(x, y, z));
};

Matrix4.prototype.setScale = function(x, y, z) {
  this.setIdentity();
  var e = this.elements;
  e[0] = x;
  e[5] = y;
  e[10] = z;
  return this;
};

Matrix4.prototype.scale = function(x, y, z) {
  return this.concat(new Matrix4().setScale(x, y, z));
};

Matrix4.prototype.setRotate = function(angle, x, y, z) {
  var e, s, c, len, rlen, nc, xy, yz, zx, xs, ys, zs;

  angle = Math.PI * angle / 180;
  e = this.elements;

  s = Math.sin(angle);
  c = Math.cos(angle);

  if (0 !== x && 0 === y && 0 === z) {
    if (x < 0) s = -s;
    e[0] = 1; e[4] = 0;  e[8] = 0;   e[12] = 0;
    e[1] = 0; e[5] = c;  e[9] = -s;  e[13] = 0;
    e[2] = 0; e[6] = s;  e[10] = c;  e[14] = 0;
    e[3] = 0; e[7] = 0;  e[11] = 0;  e[15] = 1;
  } else {
    len = Math.sqrt(x*x + y*y + z*z);
    if (len !== 1) {
      rlen = 1 / len;
      x *= rlen;
      y *= rlen;
      z *= rlen;
    }
    nc = 1 - c;
    xy = x * y;
    yz = y * z;
    zx = z * x;
    xs = x * s;
    ys = y * s;
    zs = z * s;

    e[0] = x*x*nc + c;
    e[1] = xy*nc + zs;
    e[2] = zx*nc - ys;
    e[3] = 0;

    e[4] = xy*nc - zs;
    e[5] = y*y*nc + c;
    e[6] = yz*nc + xs;
    e[7] = 0;

    e[8] = zx*nc + ys;
    e[9] = yz*nc - xs;
    e[10] = z*z*nc + c;
    e[11] = 0;

    e[12] = 0;
    e[13] = 0;
    e[14] = 0;
    e[15] = 1;
  }
  return this;
};

Matrix4.prototype.rotate = function(angle, x, y, z) {
  return this.concat(new Matrix4().setRotate(angle, x, y, z));
};

Matrix4.prototype.setPerspective = function(fovy, aspect, near, far) {
  var e, rd, s, ct;

  if (near === far || aspect === 0) return;

  fovy = Math.PI * fovy / 180 / 2;
  s = Math.sin(fovy);
  if (s === 0) return;

  rd = 1 / (far - near);
  ct = Math.cos(fovy) / s;

  e = this.elements;

  e[0] = ct / aspect;
  e[1] = 0;
  e[2] = 0;
  e[3] = 0;

  e[4] = 0;
  e[5] = ct;
  e[6] = 0;
  e[7] = 0;

  e[8] = 0;
  e[9] = 0;
  e[10] = -(far + near) * rd;
  e[11] = -1;

  e[12] = 0;
  e[13] = 0;
  e[14] = -2 * near * far * rd;
  e[15] = 0;

  return this;
};

Matrix4.prototype.setLookAt = function(ex, ey, ez, cx, cy, cz, ux, uy, uz) {
  var e, fx, fy, fz, rlf, sx, sy, sz, rls, ux2, uy2, uz2;

  fx = cx - ex;
  fy = cy - ey;
  fz = cz - ez;

  rlf = 1 / Math.sqrt(fx*fx + fy*fy + fz*fz);
  fx *= rlf;
  fy *= rlf;
  fz *= rlf;

  sx = fy * uz - fz * uy;
  sy = fz * ux - fx * uz;
  sz = fx * uy - fy * ux;

  rls = 1 / Math.sqrt(sx*sx + sy*sy + sz*sz);
  sx *= rls;
  sy *= rls;
  sz *= rls;

  ux2 = sy * fz - sz * fy;
  uy2 = sz * fx - sx * fz;
  uz2 = sx * fy - sy * fx;

  e = this.elements;

  e[0] = sx;
  e[1] = ux2;
  e[2] = -fx;
  e[3] = 0;

  e[4] = sy;
  e[5] = uy2;
  e[6] = -fy;
  e[7] = 0;

  e[8] = sz;
  e[9] = uz2;
  e[10] = -fz;
  e[11] = 0;

  e[12] = 0;
  e[13] = 0;
  e[14] = 0;
  e[15] = 1;

  return this.translate(-ex, -ey, -ez);
};

Matrix4.prototype.setInverseOf = function(other) {
  var i, s, d, inv, det;

  s = other.elements;
  d = this.elements;
  inv = new Float32Array(16);

  inv[0] = s[5]  * s[10] * s[15] -
           s[5]  * s[11] * s[14] -
           s[9]  * s[6]  * s[15] +
           s[9]  * s[7]  * s[14] +
           s[13] * s[6]  * s[11] -
           s[13] * s[7]  * s[10];

  inv[4] = -s[4]  * s[10] * s[15] +
            s[4]  * s[11] * s[14] +
            s[8]  * s[6]  * s[15] -
            s[8]  * s[7]  * s[14] -
            s[12] * s[6]  * s[11] +
            s[12] * s[7]  * s[10];

  inv[8] = s[4]  * s[9] * s[15] -
           s[4]  * s[11] * s[13] -
           s[8]  * s[5] * s[15] +
           s[8]  * s[7] * s[13] +
           s[12] * s[5] * s[11] -
           s[12] * s[7] * s[9];

  inv[12] = -s[4]  * s[9] * s[14] +
             s[4]  * s[10] * s[13] +
             s[8]  * s[5] * s[14] -
             s[8]  * s[6] * s[13] -
             s[12] * s[5] * s[10] +
             s[12] * s[6] * s[9];

  det = s[0] * inv[0] + s[1] * inv[4] + s[2] * inv[8] + s[3] * inv[12];
  if (det === 0) return this;

  det = 1 / det;
  for (i = 0; i < 16; i++) {
    d[i] = inv[i] * det;
  }
  return this;
};

Matrix4.prototype.transpose = function() {
  var e = this.elements;
  var t;
  t = e[1]; e[1] = e[4]; e[4] = t;
  t = e[2]; e[2] = e[8]; e[8] = t;
  t = e[3]; e[3] = e[12]; e[12] = t;
  t = e[6]; e[6] = e[9]; e[9] = t;
  t = e[7]; e[7] = e[13]; e[13] = t;
  t = e[11]; e[11] = e[14]; e[14] = t;
  return this;
};

// Simple Vector3 for your camera
var Vector3 = function(opt_src) {
  var v = new Float32Array(3);
  if (opt_src && typeof opt_src === 'object') {
    v[0] = opt_src[0];
    v[1] = opt_src[1];
    v[2] = opt_src[2];
  }
  this.elements = v;
};

Vector3.prototype.normalize = function() {
  var v = this.elements;
  var c = v[0], d = v[1], e = v[2];
  var g = Math.sqrt(c*c + d*d + e*e);
  if (g) {
    if (g === 1) return this;
  } else {
    v[0] = 0; v[1] = 0; v[2] = 0;
    return this;
  }
  g = 1 / g;
  v[0] = c * g;
  v[1] = d * g;
  v[2] = e * g;
  return this;
};