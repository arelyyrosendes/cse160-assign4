export default class Camera {
  constructor(canvas) {
    this.canvas = canvas;

    this.position = [0, 2, 8];
    this.yaw = -90;
    this.pitch = -10;
    this.speed = 6;

    this.keys = new Set();
    window.addEventListener("keydown", (e) => this.keys.add(e.key.toLowerCase()));
    window.addEventListener("keyup", (e) => this.keys.delete(e.key.toLowerCase()));

    this.dragging = false;
    this.lastX = 0;
    this.lastY = 0;

    canvas.addEventListener("mousedown", (e) => {
      this.dragging = true;
      this.lastX = e.clientX;
      this.lastY = e.clientY;
    });
    window.addEventListener("mouseup", () => (this.dragging = false));
    window.addEventListener("mousemove", (e) => {
      if (!this.dragging) return;

      const dx = e.clientX - this.lastX;
      const dy = e.clientY - this.lastY;
      this.lastX = e.clientX;
      this.lastY = e.clientY;

      const sens = 0.15;
      this.yaw += dx * sens;
      this.pitch -= dy * sens;
      this.pitch = Math.max(-89, Math.min(89, this.pitch));
    });
  }

  _normalize(v) {
    const L = Math.hypot(v[0], v[1], v[2]) || 1;
    return [v[0] / L, v[1] / L, v[2] / L];
  }

  _cross(a, b) {
    return [
      a[1] * b[2] - a[2] * b[1],
      a[2] * b[0] - a[0] * b[2],
      a[0] * b[1] - a[1] * b[0],
    ];
  }

  _add(a, b) {
    return [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
  }

  _sub(a, b) {
    return [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
  }

  _mul(v, s) {
    return [v[0] * s, v[1] * s, v[2] * s];
  }

  getForward() {
    const radYaw = (this.yaw * Math.PI) / 180;
    const radPitch = (this.pitch * Math.PI) / 180;

    const x = Math.cos(radYaw) * Math.cos(radPitch);
    const y = Math.sin(radPitch);
    const z = Math.sin(radYaw) * Math.cos(radPitch);

    return this._normalize([x, y, z]);
  }

  getRight() {
    const f = this.getForward();
    const up = [0, 1, 0];
    return this._normalize(this._cross(f, up));
  }

  update(dt) {
    const f = this.getForward();
    const r = this.getRight();
    const up = [0, 1, 0];

    let v = [0, 0, 0];

    if (this.keys.has("w")) v = this._add(v, f);
    if (this.keys.has("s")) v = this._sub(v, f);
    if (this.keys.has("d")) v = this._add(v, r);
    if (this.keys.has("a")) v = this._sub(v, r);
    if (this.keys.has("q")) v = this._add(v, up);
    if (this.keys.has("e")) v = this._sub(v, up);

    const len = Math.hypot(v[0], v[1], v[2]);
    if (len > 0) {
      v = this._mul(this._normalize(v), this.speed * dt);
      this.position = this._add(this.position, v);
    }
  }

  getViewMatrix() {
    const view = new Matrix4();
    const f = this.getForward();
    const target = this._add(this.position, f);

    view.setLookAt(
      this.position[0], this.position[1], this.position[2],
      target[0], target[1], target[2],
      0, 1, 0
    );

    return view;
  }
}