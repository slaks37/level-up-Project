import { roadster } from './roadster';
import { flightScenes } from './flightScenes';
import * as T from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';

export function createStage(canvas: HTMLCanvasElement) {
  const renderer = new T.WebGLRenderer({ canvas, alpha: true, antialias: true });
  const scene = new T.Scene(),
    camera = new T.OrthographicCamera(-4, 4, 4, -4, 0.1, 50);
  const sun = new T.DirectionalLight(0xffedd3, 2.42);
  sun.position.set(5, 8, 4);
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = T.PCFShadowMap;
  sun.castShadow = true;
  sun.shadow.mapSize.set(1024, 1024);
  sun.shadow.normalBias = 0.018;
  const rim = new T.DirectionalLight(0x8cbfff, 1.6);
  rim.position.set(-3, 4, -4);
  scene.add(sun, rim, new T.HemisphereLight(0xfffaff, 0xffdfcb, 1.84));
  const navy = 0x182944,
    wall = 0xffedc4,
    blue = 0x346fe5,
    light = 0x72dcff,
    gold = 0xffb923,
    wood = 0xb7693f,
    oak = 0xe1a46f,
    white = 0xfff5e3,
    black = 0x111422,
    green = 0x248579,
    red = 0xec4943;
  const sphere = new T.SphereGeometry(0.5, 24, 18),
    cube = new T.BoxGeometry();
  const fabrics: T.Material[] = [];
  const mats = new Map<number, T.Material>();
  const shapes = new Map<string, T.BufferGeometry>();
  function group(p: T.Object3D, x = 0, y = 0, z = 0) {
    const g = new T.Group();
    g.position.set(x, y, z);
    p.add(g);
    return g;
  }
  function mesh(p: T.Object3D, c: number, geo: T.BufferGeometry, x: number, y: number, z: number) {
    if (!mats.has(c)) mats.set(c, new T.MeshStandardMaterial({ color: c, roughness: 0.79 }));
    const m = new T.Mesh(geo, mats.get(c));
    p.add(m);
    m.position.set(x, y, z);
    m.castShadow = m.receiveShadow = true;
    return m;
  }
  function box(
    p: T.Object3D,
    c: number,
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    d: number,
    r = 0,
  ) {
    if (r <= 0) {
      const m = mesh(p, c, r < 0 ? sphere : cube, x, y, z);
      m.scale.set(w, h, d);
      return m;
    }
    const key = [w, h, d, r].join();
    if (!shapes.has(key)) shapes.set(key, new RoundedBoxGeometry(w, h, d, 2, r));
    return mesh(p, c, shapes.get(key)!, x, y, z);
  }
  function round(p: T.Object3D, c: number, x: number, y: number, z: number, w: number, h: number, d: number) {
    return box(p, c, x, y, z, w, h, d, -1);
  }
  function tube(p: T.Object3D, c: number, x: number, y: number, z: number, a: number, b: number, h: number) {
    return mesh(p, c, new T.CylinderGeometry(a, b, h, 16), x, y, z);
  }
  // Articulated figures. Each limb pivots at its proximal joint.
  function person(parent: T.Group, color: number, skin: number, female = false) {
    const body = group(parent),
      torso = group(body),
      head = group(torso, 0, 1.13, 0);
    head.scale.setScalar(0.79);
    const fabric = new T.MeshStandardMaterial({ color, roughness: 0.95 });
    fabrics.push(fabric);
    const shirtShape = new T.LatheGeometry(
      [
        [0, -0.04],
        [0.405, -0.04],
        [0.408, 0.024],
        [0.374, 0.26],
        [0.426, 0.68],
        [0.438, 0.815],
        [0.371, 0.914],
        [0.19, 0.987],
        [0, 0.987],
      ].map(([r, y]) => new T.Vector2(r, y)),
      32,
    );
    const shirt = mesh(torso, color, shirtShape, 0, 0, 0);
    shirt.scale.z = 0.616;
    shirt.material = fabric;
    tube(torso, skin, 0, 1.02, 0, 0.135, 0.15, 0.28);
    tube(torso, navy, 0, 0.974, 0, 0.165, 0.197, 0.048);
    const detail = group(torso);
    box(detail, white, 0.215, 0.603, 0.214, 0.155, 0.174, 0.016, 0.008).rotation.y = 0.34;
    box(detail, green, 0.215, 0.655, 0.226, 0.154, 0.022, 0.016).rotation.y = 0.34;
    const polo = group(torso);
    box(polo, navy, 0, 0.785, 0.258, 0.065, 0.291, 0.022);
    for (const side of [-1, 1])
      box(polo, navy, 0.116 * side, 0.889, 0.183, 0.128, 0.191, 0.052, 0.014).rotation.z = side * 0.55;
    for (const y of [0.765, 0.685]) round(polo, white, 0, y, 0.276, 0.024, 0.024, 0.014);
    // Tapered jaw, dark lashes, amber irises and swept bangs.
    const face = new T.LatheGeometry(
      [
        [0, 0],
        [0.14, 0.047],
        [0.34, 0.19],
        [0.425, 0.38],
        [0.447, 0.62],
        [0.39, 0.82],
        [0.2, 0.97],
        [0, 1],
      ].map(([x, y]) => new T.Vector2(x, y)),
      48,
    );
    mesh(head, skin, face, 0, 0, 0).scale.z = 0.93;
    round(head, black, 0, 0.66, -0.092, 1, 1.01, 0.96);
    if (female) {
      // Layered shoulder-length hair follows the head in every pose.
      round(head, black, 0, 0.30, -0.30, 1.14, 1.58, 0.71);
      for (const side of [-1, 1]) {
        round(head, black, side * 0.465, 0.29, -0.035, 0.259, 1.22, 0.52).rotation.z = side * 0.10;
        round(head, 0x282336, side * 0.448, 0.37, 0.186, 0.145, 0.91, 0.21).rotation.z = side * 0.12;
        round(head, 0xffcf75, side * 0.411, 0.232, 0.187, 0.076, 0.091, 0.075);
      }
      for (const y of [0.68, 0.79])
        box(head, 0xffbd65, 0.43, y, 0.308, 0.186, 0.041, 0.048, 0.017).rotation.z = -0.31;
    }
    for (const s of [-1, 1]) {
      round(head, skin, s * 0.42, 0.36, -0.01, 0.156, 0.234, 0.144);
      const eye = group(head, s * 0.177, 0.38, 0.357);
      eye.rotation.y = 0.42 * s;
      round(eye, white, 0, 0, 0, 0.226, 0.142, 0.056);
      round(eye, 0x522d28, -s * 0.013, 0.002, 0.022, 0.125, 0.144, 0.035);
      round(eye, black, -s * 0.014, 0.02, 0.043, 0.083, 0.107, 0.018);
      round(eye, white, -0.035, 0.045, 0.056, 0.039, 0.042, 0.015);
      round(eye, black, 0, 0.069, 0.03, 0.245, 0.038, 0.03).rotation.z = s * 0.13;
      round(eye, black, 0, 0.167, 0.038, 0.224, 0.037, 0.036).rotation.z = s * 0.055;
      round(head, black, s * 0.42, 0.61, 0.12, 0.133, 0.56, 0.24).rotation.z = -s * 0.14;
    }
    round(head, 0x9b4b38, 0, 0.269, 0.368, 0.044, 0.04, 0.046);
    const smile = mesh(head, 0x722e26, new T.TorusGeometry(0.1, 0.012, 6, 18, 1.65), 0, 0.267, 0.36);
    smile.rotation.z = 3.89;
    smile.rotation.x = 0.52;
    // Vary the length and sweep of individual tapered locks.
    for (let i = 0; i < 15; i++) {
      const x = (i - 7) * 0.064;
      const tip = female ? 0.89 - 0.59 * Math.abs(x + 0.1) : 0.66 + 0.119 * Math.cos(i * 1.47) - 0.13 * Math.abs(x);
      const curve = new T.QuadraticBezierCurve3(
        new T.Vector3(x * 0.47, 1.05, 0.05),
        new T.Vector3(x * 1.29 + 0.12, 0.98, 0.58 - x * x),
        new T.Vector3(x - 0.067, tip, 0.476 - x * x),
      );
      const geo = new T.TubeGeometry(curve, 10, 0.14, 9, false);
      const attr = geo.attributes.position,
        v = new T.Vector3();
      for (let j = 0; j < attr.count; j++) {
        const t = Math.floor(j / 10) / 10;
        v.fromBufferAttribute(attr, j).lerp(curve.getPointAt(t), t * t);
        attr.setXYZ(j, v.x, v.y, v.z);
      }
      geo.computeVertexNormals();
      mesh(head, i % 3 ? black : 0x242032, geo, 0, 0, 0);
    }
    const limbs = [-1, 1].map((s) => {
      const arm = group(torso, s * 0.444, 0.811, 0),
        fore = group(arm, 0, -0.49, 0);
      tube(arm, color, 0, -0.183, 0, 0.137, 0.145, 0.41).material = fabric;
      round(arm, color, 0, 0, 0, 0.275, 0.259, 0.275).material = fabric;
      tube(arm, skin, 0, -0.441, 0, 0.114, 0.101, 0.158);
      if (s === 1) {
        box(arm, red, 0.073, -0.18, 0.128, 0.155, 0.055, 0.03);
        box(arm, white, 0.073, -0.235, 0.128, 0.155, 0.055, 0.03);
      }
      tube(fore, skin, 0, -0.19, 0, 0.105, 0.073, 0.408);
      round(fore, skin, 0, 0, 0, 0.207, 0.204, 0.207);
      if (s === -1) {
        tube(fore, black, 0, -0.335, 0, 0.091, 0.09, 0.069);
        round(fore, navy, -0.084, -0.335, 0, 0.04, 0.123, 0.125);
      }
      round(fore, skin, -s * 0.066, -0.419, 0.066, 0.076, 0.139, 0.082);
      round(fore, skin, 0, -0.449, 0, 0.168, 0.244, 0.182);
      const leg = group(body, s * 0.2, 0.02, 0),
        shin = group(leg, 0, -0.674, 0);
      tube(leg, navy, 0, -0.298, 0, 0.198, 0.153, 0.738);
      round(leg, navy, 0, -0.65, 0, 0.309, 0.316, 0.319);
      tube(shin, navy, 0, -0.292, 0, 0.155, 0.119, 0.613);
      box(shin, white, 0, -0.63, 0.083, 0.34, 0.244, 0.562, 0.097);
      box(shin, black, 0, -0.72, 0.083, 0.35, 0.077, 0.576, 0.036);
      box(shin, color, 0, -0.601, 0.329, 0.28, 0.07, 0.05);
      return { arm, fore, leg, shin, s };
    });
    return { body, head, torso, limbs, fabric, detail, polo };
  }
  return {
    renderer,
    scene,
    camera,
    group,
    box,
    tube,
    mesh,
    round,
    person,
    navy,
    wall,
    blue,
    light,
    gold,
    wood,
    oak,
    white,
    black,
    green,
    red,
    dispose() {
      const geometries = new Set<T.BufferGeometry>();
      scene.traverse((m) => {
        if (m instanceof T.Mesh) geometries.add(m.geometry);
      });
      geometries.forEach((g) => g.dispose());
      fabrics.forEach((m) => m.dispose());
      mats.forEach((m) => m.dispose());
      sun.shadow.dispose();
      renderer.dispose();
    },
  };
}

export function createWorld(canvas: HTMLCanvasElement) {
  const kit = createStage(canvas);
  const {
    renderer,
    scene,
    camera,
    group,
    box,
    tube,
    mesh,
    round,
    person,
    navy,
    wall,
    blue,
    light,
    gold,
    wood,
    oak,
    white,
    black,
    green,
    red,
    dispose,
  } = kit;
  const room = group(scene);

  box(room, oak, 0, -0.24, 0, 6.9, 0.46, 5.25, 0.14);
  box(room, light, 0, -0.22, 0, 6.92, 0.04, 5.26, 0.02);
  for (let i = 0; i < 13; i++) box(room, i % 2 ? oak : 0xd09363, 0, 0, -2.4 + 0.4 * i, 6.77, 0.09, 0.393);
  box(room, wall, 0, 2, -2.56, 6.85, 4, 0.16);
  box(room, 0xa0dccf, -3.35, 2, 0, 0.16, 4, 5.2);
  box(room, white, -3.24, 3.93, 0, 0.03, 0.04, 5.08);
  box(room, white, 0, 3.93, -2.45, 6.62, 0.04, 0.03);
  box(room, navy, 0, 0.066, 0.8, 4.41, 0.04, 2.72, 0.02);
  box(room, blue, 0, 0.09, 0.8, 4.23, 0.02, 2.55);
  box(room, 0x81cde0, 0, 0.11, 0.8, 4.1, 0.02, 2.41);
  // A painted skyline behind the window, with physical mullions and sill.
  const sky = document.createElement('canvas');
  sky.width = 768;
  sky.height = 480;
  const ctx = sky.getContext('2d')!;
  const grad = ctx.createLinearGradient(0, 0, 0, 480);
  ['#51bbf5', '#a2e7ff', '#fff8c7', '#85caa9'].forEach((c, i) => grad.addColorStop(i / 3, c));
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 768, 480);
  ctx.fillStyle = '#fff5ba';
  ctx.beginPath();
  ctx.arc(530, 212, 65, 0, 7);
  ctx.fill();
  for (let i = 0; i < 2; i++) {
    ctx.fillStyle = ['#76bdbe', '#58a981'][i];
    ctx.beginPath();
    ctx.moveTo(0, 480);
    for (let x = 0; x <= 768; x += 8)
      ctx.lineTo(
        x,
        Math.min(325, 130 + Math.abs(x - 225 - i * 185) * 0.62) + i * 83 + 6 * Math.sin(x * 0.08),
      );
    ctx.lineTo(768, 480);
    ctx.fill();
  }
  for (let i = 0; i < 39; i++) {
    const h = 40 + ((i * 37) % 113);
    ctx.fillStyle = '#458399';
    ctx.fillRect(i * 20, 480 - h, 22, h);
    ctx.fillStyle = '#ffca7a';
    for (let j = 0; j < h - 12; j += 16) ctx.fillRect(i * 20 + 6, 490 - h + j, 6, 5);
  }
  const tex = new T.CanvasTexture(sky);
  tex.colorSpace = T.SRGBColorSpace;
  const pane = new T.Mesh(new T.PlaneGeometry(3.5, 2.25), new T.MeshBasicMaterial({ map: tex }));
  pane.position.set(-1.2, 2.52, -2.44);
  room.add(pane);
  for (const x of [-2.97, -1.96, -0.45, 0.56]) box(room, navy, x, 2.52, -2.38, 0.085, 2.36, 0.11);
  for (const y of [1.38, 3.2, 3.67]) box(room, navy, -1.2, y, -2.37, 3.62, 0.08, 0.11);
  box(room, oak, -1.2, 1.35, -2.31, 3.77, 0.09, 0.36);
  for (const x of [-2.7, 0.15]) for (const z of [-2, -1.09]) box(room, navy, x, 0.62, z, 0.12, 1.22, 0.12);
  box(room, wood, -1.28, 1.23, -1.54, 3.28, 0.17, 1.38, 0.05);
  box(room, white, -1.38, 1.34, -1.22, 0.94, 0.04, 0.58).rotation.y = 0.18;
  box(room, gold, -1.42, 1.38, -1.24, 0.04, 0.04, 0.56).rotation.y = 0.65;
  tube(room, navy, -2.55, 1.35, -1.6, 0.21, 0.23, 0.08);
  box(room, navy, -2.55, 1.8, -1.6, 0.06, 0.89, 0.06);
  box(room, navy, -2.34, 2.18, -1.6, 0.54, 0.065, 0.065);
  tube(room, gold, -2.1, 2.08, -1.6, 0.11, 0.26, 0.27);
  round(room, white, -2.1, 1.94, -1.6, 0.34, 0.16, 0.34);
  function plant(p: T.Group, x: number, z: number) {
    const pot = group(p, x, 0.05, z);
    tube(pot, white, 0, 0.3, 0, 0.37, 0.27, 0.6);
    tube(pot, wood, 0, 0.6, 0, 0.33, 0.33, 0.04);
    for (let i = 0; i < 9; i++) {
      const g = group(pot, 0, 0.59, 0);
      g.rotation.y = i * 2.4;
      round(g, i % 2 ? green : 0x55b472, 0.21, 0.36 + i * 0.041, 0, 0.31, 0.98, 0.13).rotation.z =
        -0.57 + i * 0.045;
    }
    return pot;
  }
  // Window trim, folds in the curtains, baseboards and a wall clock.
  box(room, white, 0, 0.178, -2.44, 6.56, 0.235, 0.078);
  box(room, white, -3.24, 0.178, 0, 0.075, 0.235, 4.96);
  box(room, wood, -1.19, 3.79, -2.22, 4.07, 0.057, 0.06);
  for (const edge of [-2.99, 0.33])
    for (let j = 0; j < 4; j++) {
      const fold = box(
        room,
        j % 2 ? 0xf5ead8 : white,
        edge + j * 0.09,
        2.597,
        -2.216 + 0.047 * (j % 2),
        0.125,
        2.379,
        0.113,
        0.05,
      );
      fold.rotation.z = (edge < 0 ? -1 : 1) * 0.049;
    }
  const clock = group(room, -3.202, 3.414, -0.33);
  clock.rotation.y = 1.571;
  for (const [r, c, z] of [
    [0.425, wood, 0],
    [0.376, white, 0.036],
  ])
    tube(clock, c, 0, 0, z, r, r, 0.066).rotation.x = 1.571;
  for (let i = 0; i < 12; i++) {
    const tick = group(clock);
    tick.rotation.z = (i * Math.PI) / 6;
    box(tick, navy, 0, 0.31, 0.077, 0.017, 0.054, 0.012);
  }
  box(clock, navy, 0.063, 0.08, 0.087, 0.022, 0.223, 0.02).rotation.z = -0.66;
  box(clock, navy, -0.105, 0.046, 0.09, 0.257, 0.023, 0.018).rotation.z = -0.426;
  const tree = plant(room, 2.68, -1.68);
  const seat = group(room, -0.37, 0.12, 0.48);
  tube(seat, navy, 0, 0.075, 0, 0.44, 0.45, 0.12);
  tube(seat, black, 0, 0.43, 0, 0.1, 0.1, 0.7);
  box(seat, blue, 0, 0.8, 0, 1, 0.22, 0.85, 0.1);
  box(seat, blue, 0, 1.35, -0.38, 1, 1.26, 0.22, 0.11);
  const hero = person(room, 0x197e89, 0xcc8054);
  const sketch = group(hero.limbs[0].fore, 0, -0.52, 0.05);
  box(sketch, green, 0, -0.12, 0.02, 0.56, 0.09, 0.68, 0.025);
  box(sketch, white, 0, -0.12, 0.07, 0.51, 0.105, 0.55);
  for (let i = 0; i < 4; i++) box(sketch, blue, 0, -0.179, -0.12 + 0.083 * i, 0.31, 0.013, 0.018);
  const mug = group(room, -1.96, 1.33, -1.67);
  tube(mug, light, 0, 0.14, 0, 0.124, 0.107, 0.28);
  tube(mug, black, 0, 0.281, 0, 0.109, 0.109, 0.01);
  mesh(mug, light, new T.TorusGeometry(0.08, 0.021, 6, 16), 0.117, 0.16, 0);
  tree.scale.setScalar(0.81);
  seat.rotation.y = 0.45;
  const office = group(scene),
    meeting = group(scene),
    road = group(scene),
    home = group(scene),
    airport = group(scene),
    skyScene = group(scene);
  const sets = [room, office, meeting, road, home, airport, skyScene];
  const flight = flightScenes(kit, airport, skyScene);
  const pearl = 0xf9fbff;
  const glassBlue = 0x89d3eb;
  function floor(g: T.Group, c: number) {
    box(g, c, 0, -0.18, 0, 7.35, 0.36, 5.17, 0.105);
  }
  function skyline(g: T.Group) {
    for (let i = 0; i < 9; i++) {
      const h = 1.35 + ((i * 1.37) % 2.77);
      const tower = group(g, -3.21 + i * 0.8, 0, -2.22);
      box(tower, i % 2 ? 0x91bfda : 0x6392b4, 0, h / 2, 0, 0.744, h, 0.55);
      for (let j = 0.3; j < h; j += 0.43) box(tower, 0xe1f6fa, 0, j, 0.284, 0.624, 0.178, 0.025);
    }
  }
  floor(office, 0xcbdce7);
  skyline(office);
  for (let i = -2; i <= 2; i++) box(office, navy, i * 1.75, 2.09, -1.87, 0.065, 4.18, 0.08);
  for (const y of [0.1, 3.34, 4.14]) box(office, navy, 0, y, -1.87, 7.07, 0.066, 0.085);
  box(office, white, -3.56, 2, 0, 0.14, 4, 5);
  for (let i = 0; i < 13; i++) box(office, oak, -3.45, 2, -2.1 + i * 0.23, 0.131, 3.97, 0.082);
  const desk = group(office, -0.51, 0, 0.11);
  for (const x of [-1.88, 1.88]) box(desk, navy, x, 0.713, 0, 0.161, 1.426, 1.52);
  box(desk, oak, 0, 1.491, 0, 4.33, 0.163, 1.88, 0.057);
  box(desk, white, 0, 0.94, 0.76, 3.84, 0.989, 0.054);
  for (const x of [-0.47]) {
    const monitor = group(desk, x, 1.581, 0.091);
    monitor.rotation.y = x * 0.24;
    box(monitor, navy, 0, 0.28, 0, 0.128, 0.56, 0.148);
    box(monitor, navy, 0, 0.81, 0, 1.61, 1.02, 0.12, 0.059);
    box(monitor, blue, 0, 0.81, -0.066, 1.52, 0.933, 0.017);
    for (let j = 0; j < 6; j++)
      box(monitor, j % 2 ? white : light, 0.1, 0.51 + j * 0.112, -0.078, 0.82 + (j % 3) * 0.15, 0.044, 0.012);
    box(monitor, 0x506584, 0, 0.821, 0.079, 1.38, 0.782, 0.031, 0.015);
    round(monitor, white, 0, 0.82, 0.1, 0.184, 0.185, 0.02);
  }
  const coffee = mug.clone();
  desk.add(coffee);
  coffee.position.set(0.84, 1.58, -0.2);
  for (let i = 0; i < 3; i++)
    box(desk, [green, white, blue][i], 1.49, 1.626 + i * 0.092, 0.22, 0.56, 0.085, 0.77, 0.028).rotation.y =
      0.11 * i;
  box(desk, navy, 0, 1.597, -0.594, 1.12, 0.05, 0.378, 0.021);
  plant(office, 2.8, -1.17);
  const swivel = group(office, -0.54, 0, -1.211);
  tube(swivel, navy, 0, 0.47, 0, 0.087, 0.1, 0.884);
  box(swivel, navy, 0, 0.922, 0, 1, 0.154, 0.841, 0.075);
  box(swivel, navy, 0, 1.58, -0.345, 1, 1.43, 0.16, 0.08);
  floor(meeting, oak);
  box(meeting, 0xe3f4ed, 0, 2.1, -2.44, 7.32, 4.2, 0.16);
  box(meeting, navy, 0.12, 2.52, -2.281, 4.58, 2.64, 0.146, 0.07);
  box(meeting, pearl, 0.12, 2.52, -2.197, 4.39, 2.472, 0.034);
  const bars = Array.from({ length: 5 }, (_, j) =>
    box(
      meeting,
      j === 4 ? gold : green,
      -0.1 + j * 0.478,
      1.759 + j * 0.158,
      -2.15,
      0.33,
      0.391 + j * 0.317,
      0.062,
    ),
  );
  for (let j = 0; j < 3; j++)
    box(meeting, navy, -1.212, 3.269 - j * 0.194, -2.149, 1.087 - j * 0.199, 0.087, 0.052);
  plant(meeting, -3.01, -1.74);
  box(meeting, wood, 0.55, 1.231, 1.43, 4.221, 0.141, 1.29, 0.064);
  for (const x of [-1.29, 2.41]) box(meeting, navy, x, 0.6, 1.44, 0.155, 1.201, 1.071);
  const audience: T.Group[] = [];
  for (const x of [-0.544, 1.441]) {
    const colleague = person(meeting, x < 0 ? green : red, 0xc78862);
    audience.push(colleague.head);
    colleague.body.position.set(x, 0.981, 2.02);
    colleague.body.scale.setScalar(0.8);
    colleague.body.rotation.y = Math.PI + 0.24;
    box(meeting, navy, x, 0.84, 2.109, 0.882, 0.144, 0.72);
    box(meeting, navy, x, 1.178, 2.405, 0.882, 0.787, 0.14);
    tube(meeting, navy, x, 0.432, 2.109, 0.128, 0.141, 0.787);
    colleague.limbs.forEach((l) => {
      l.leg.rotation.x = -1.36;
      l.shin.rotation.x = 1.36;
      l.fore.rotation.x = -1.44;
    });
    tube(meeting, white, x, 1.441, 1.348, 0.125, 0.119, 0.286);
  }
  const { car, wheels, glass } = roadster(kit, road);
  car.rotation.y = 0;
  box(road, 0x627589, 0, -0.155, 0, 8.49, 0.305, 4.32, 0.117);
  box(road, 0x47cee2, 0, -0.228, -3, 8.47, 0.272, 2.04, 0.1);
  for (const z of [-1.968, 1.968]) box(road, white, 0, 0.01, z, 8.33, 0.016, 0.07);
  const dashes = Array.from({ length: 6 }, () => box(road, gold, 0, 0.01, 1.584, 0.81, 0.018, 0.083));
  for (let i = -4; i <= 4; i++) box(road, white, i, 0.41, -2.061, 0.096, 0.81, 0.082);
  box(road, white, 0, 0.784, -2.061, 8.39, 0.111, 0.127);
  for (const x of [-2.94, 2.74]) {
    const palm = group(road, x, 0, -2.35);
    tube(palm, wood, 0, 1.396, 0, 0.081, 0.15, 2.793);
    for (let j = 0; j < 8; j++) {
      const branch = group(palm, 0, 2.786, 0);
      branch.rotation.y = j * 0.7854;
      round(branch, j % 2 ? 0x52ae6d : green, 0.57, 0, 0, 1.34, 0.199, 0.438).rotation.z =
        j % 2 ? 0.22 : -0.379;
    }
  }
  floor(home, 0x96d179);
  box(home, white, 0, 1.741, -1.441, 6.16, 3.484, 2.147);
  for (const s of [-1, 1]) {
    box(home, 0xc95b39, s * 1.59, 4.102, -1.392, 3.632, 0.211, 2.739, 0.053).rotation.z = -s * 0.377;
    box(home, glassBlue, s * 1.94, 1.896, -0.345, 1.512, 1.622, 0.102);
    for (const i of [-1, 0, 1]) box(home, white, s * 1.94 + i * 0.736, 1.896, -0.269, 0.077, 1.698, 0.066);
    for (const i of [-1, 0, 1]) box(home, white, s * 1.94, 1.896 + i * 0.809, -0.269, 1.57, 0.076, 0.069);
    plant(home, s * 2.815, 0.349).scale.setScalar(0.85);
  }
  const gable = new T.Shape();
  gable.moveTo(-3.12, 3.41);
  gable.lineTo(0, 4.658);
  gable.lineTo(3.12, 3.41);
  mesh(home, white, new T.ExtrudeGeometry(gable, { depth: 2.11, bevelEnabled: false }), 0, 0, -2.51);
  round(home, navy, 0, 3.843, -0.331, 0.612, 0.612, 0.083);
  round(home, light, 0, 3.843, -0.278, 0.483, 0.483, 0.067);
  box(home, wood, 0, 1.29, -0.334, 1.39, 2.58, 0.182);
  round(home, gold, 0.473, 1.361, -0.201, 0.122, 0.122, 0.103);
  for (let i = 0; i < 4; i++) box(home, white, 0, 0.025, 0.111 + i * 0.639, 1.917, 0.05, 0.543, 0.024);
  const kid = person(home, green, 0xce865b);
  kid.body.position.set(0.41, 0.851, 1.199);
  kid.body.scale.setScalar(0.55);
  kid.head.scale.setScalar(1.012);
  kid.head.rotation.x = -0.4;
  kid.limbs[0].arm.rotation.z = -2.254;
  const partner = person(home, 0xc96250, 0xd18c67);
  partner.body.position.set(1.491, 1.344, 1.04);
  partner.body.scale.setScalar(0.916);
  partner.body.rotation.y = -0.477;
  round(partner.head, black, 0, 0.144, -0.322, 1.016, 1.47, 0.578);
  partner.limbs[0].arm.rotation.z = -0.291;
  kid.limbs[1].arm.rotation.z = 2.087;
  const luggage = group(scene);
  box(luggage, blue, 0, 0.347, 0, 0.389, 0.671, 0.272, 0.072);
  for (const x of [-0.135, 0.135]) {
    box(luggage, navy, x, 0.766, 0, 0.031, 0.388, 0.043);
    round(luggage, black, x, 0.059, 0, 0.108, 0.108, 0.102);
  }
  box(luggage, navy, 0, 0.949, 0, 0.316, 0.048, 0.04);
  const angles = [-0.42, -0.68, 0.34, -0.51, 0.23, -0.16, 0];
  const heights = [1.69, 1.81, 1.88, 1.18, 2.03, 1.37, 1.98];
  const spans = [7.55, 8.01, 7.66, 6.84, 7.89, 6.75, 7.73];
  // Keep the actor in world space while the surrounding sets change.
  scene.add(hero.body);
  const smooth = T.MathUtils.smoothstep,
    lerp = T.MathUtils.lerp;
  const palette = [0x197e89, 0x3970ae, 0x25456a, green, 0xb45737, 0x167971, 0x167971].map(
    (c) => new T.Color(c),
  );
  const startPos = [
    [-0.37, 1.021, 0.561],
    [-0.54, 1.084, -1.22],
    [-2.18, 1.456, -0.376],
    [-0.238, 1.021, 0.518],
    [-0.801, 1.462, 1.167],
    [1.92, 0.64, 1.54],
    [1.92, 0.64, 1.54],
  ];
  const axis = new T.Vector3(0, 1, 0);
  const anchors = startPos.map((a, i) => new T.Vector3(...a).applyAxisAngle(axis, angles[i]));
  const wayPoint = new T.Vector3();
  const ground = group(scene);
  box(ground, 0x61afc3, 0, -0.177, 0, 7.8, 0.29, 5.28, 0.12);
  box(ground, pearl, 0, -0.063, 0, 7.76, 0.134, 5.24, 0.063);
  const trail = Array.from({ length: 8 }, () => box(ground, gold, 0, 0.015, 1.83, 0.49, 0.019, 0.082, 0.009));
  const pencil = group(hero.limbs[1].fore, 0, -0.48, 0);
  tube(pencil, gold, 0, 0, 0, 0.032, 0.032, 0.61).rotation.x = 0.56;
  const palms = road.children.filter((c) => c instanceof T.Group && c !== car);
  const leaves = tree.children.filter((c) => c instanceof T.Group);
  const stepTimes = [0, 0, 0, 0, 0, 0, 0];
  let prev = -1;
  let w = 0,
    h = 0;
  function draw(p: number, t: number) {
    if (!canvas.clientWidth || !canvas.clientHeight) return;
    if (w !== canvas.clientWidth || h !== canvas.clientHeight) {
      w = canvas.clientWidth;
      h = canvas.clientHeight;
      renderer.setPixelRatio(Math.min(devicePixelRatio, 1.5));
      renderer.setSize(w, h, false);
    }

    p = T.MathUtils.clamp(p, 0, 6);
    const page = Math.min(5, Math.floor(p));
    const u = p - page,
      phase = smooth(u, 0.06, 0.94);
    const index = Math.round(p);
    if (prev !== index) {
      stepTimes[index] = t;
      prev = index;
    }
    const time = t - stepTimes[index];
    const mix = (values: number[]) => lerp(values[page], values[page + 1], phase);
    const bridge = page === 5 ? 0 : Math.sin(Math.PI * phase);
    const span = Math.max(mix(spans), (9.42 * h) / w) * (1 - 0.28 * bridge);
    const viewWidth = (span * w) / h;
    // Scenery drops away behind the walking character, never crossing their face.
    sets.forEach((set, i) => {
      if (i === 6) {
        set.visible = p > 5.48;
        return;
      }
      const arrival = i === 0 ? 1 : smooth(p - i + 1, 0.48, 0.89);
      const departure = i === 5 ? 0 : smooth(p - i, 0.13, 0.52);
      const amount = arrival * (1 - departure);
      set.visible = amount > 0.0001;
      set.position.y = -0.22 * (1 - amount);
      set.scale.setScalar(0.55 + 0.45 * amount);
      set.position.x = (i > page ? 1 : -1) * 8.7 * (1 - amount);
      set.rotation.y = angles[i] + 0.21 * (1 - amount) * (i > page ? 1 : -1);
    });
    ground.visible = bridge > 0.001;
    ground.position.y = -0.45 * (1 - smooth(bridge, 0.2, 0.68));
    ground.scale.x = smooth(bridge, 0.07, 0.57);
    desk.position.x = -0.51 + 5.3 * (1 - smooth(1 - smooth(Math.abs(p - 1), 0.04, 0.39), 0.53, 0.98));
    ground.rotation.y = mix(angles) * 0.46;
    trail.forEach((mark, i) => (mark.position.x = 3.44 - ((i * 0.872 + phase * 3.488) % 6.976)));
    flight(t, p);
    // Small independent actions keep every chapter alive at rest.
    leaves.forEach((g, i) => (g.rotation.z = 0.08 * Math.sin(t * 1.8 + i)));
    const typing = Math.sin(7 * t);
    swivel.rotation.y = 0.097 * Math.sin(t * 1.4);
    bars.forEach((bar, i) => {
      const amount = 0.12 + 0.88 * smooth(time + 0.18, 0.1 * i, 0.1 * i + 0.42);
      bar.scale.y = amount * (0.935 + 0.065 * Math.sin(t * 2.6 - i));
      bar.position.y = 1.563 + (bar.scale.y * (0.391 + i * 0.317)) / 2;
    });
    audience.forEach((head, i) => {
      head.rotation.y = 0.26 * Math.sin(t * 1.2 + i);
      head.rotation.x = -0.14 + 0.113 * Math.sin(t * 2.6 + i);
    });
    wheels.forEach((wheel) => (wheel.rotation.z = -t * 6.2));
    dashes.forEach((dash, i) => (dash.position.x = 3.75 - ((i * 1.25 + t * 3.25) % 7.5)));
    palms.forEach((palm, i) => {
      const x = 4 - ((t * 1.56 + i * 4) % 8);
      palm.position.x = x * 0.84;
      palm.scale.setScalar(1 - smooth(Math.abs(x), 3.28, 4));
    });
    car.position.x = 0.185 * Math.sin(t * 1.4);
    car.position.y = 0.018 * Math.sin(t * 6);
    kid.body.position.y = 0.851 + 0.083 * Math.max(0, Math.sin(3.51 * t));
    kid.head.rotation.y = 0.44 * Math.sin(1.64 * t);
    kid.limbs[1].arm.rotation.z = 2.25 + 0.45 * Math.sin(t * 4);
    partner.head.rotation.x = 0.18 + 0.1 * Math.sin(t * 1.51);
    partner.limbs[1].arm.rotation.z = 0.33 + 1.85 * (0.5 + 0.5 * Math.sin(t * 1.47));
    partner.limbs[1].fore.rotation.z = 0.68 + 0.35 * Math.sin(t * 4);
    const climb = smooth(p, 5, 5.25);
    const walk = page === 5 ? 0 : smooth(u, 0.08, 0.4) * (1 - smooth(u, 0.58, 0.94));
    const stride = walk * Math.sin(phase * Math.PI * 6 + 0.42);
    const at = (n: number) => 1 - smooth(Math.abs(p - n), 0.04, 0.39);
    const reading = at(0),
      work = at(1),
      pitch = at(2),
      drive = at(3),
      family = at(4);
    const seated = reading + work + drive;
    const boarding = smooth(p, 4.59, 4.96);
    const pace = 0.5 + 0.5 * Math.sin(t * 1.74);
    const boardStep = Math.sin(6 * Math.PI * climb);
    const size = 1 - 0.22 * drive - 0.57 * boarding;
    hero.body.visible = p < 5.25;
    hero.body.scale.setScalar(size * (1 - smooth(climb, 0.79, 1)));
    hero.body.position.copy(anchors[page]).lerp(anchors[page + 1], phase);
    wayPoint.set(0.44 * (phase - 0.5), 1.47, 1.24);
    hero.body.position.lerp(wayPoint, walk);
    hero.body.position.y = lerp(hero.body.position.y, 1.47 + 0.06 * Math.abs(stride), walk);
    if (page !== 5) hero.body.position.y = Math.max(hero.body.position.y, 1.47 * bridge);
    hero.body.position.x += car.position.x * drive;
    hero.body.position.y += car.position.y * drive;
    if (boarding > 0) {
      wayPoint.set(
        1.92 - 0.63 * climb,
        0.64 + 0.62 * climb + 0.034 * Math.abs(boardStep),
        1.54 - 1.58 * climb,
      );
      wayPoint.applyAxisAngle(axis, angles[5]);
      hero.body.position.lerp(wayPoint, boarding);
    }
    luggage.visible = boarding > 0 && climb < 0.99;
    luggage.position.copy(hero.body.position);
    luggage.position.x -= 0.444;
    luggage.position.y -= 0.635;
    luggage.rotation.z = 0.15 * boarding * Math.sin(t * 2);
    luggage.scale.setScalar(boarding * (1 - smooth(climb, 0.72, 1)));
    hero.body.rotation.y = lerp(mix([0.03, -0.68, 1.117, 1.061, 0.6, 2.88, 2.88]), 1.25, walk);
    hero.fabric.color.copy(palette[page]).lerp(palette[page + 1], phase);
    hero.polo.visible = index !== 0 && index !== 4;
    hero.detail.visible = index === 0;
    hero.head.scale.setScalar(0.748 + 0.057 * reading);
    hero.head.rotation.x =
      -0.146 +
      family * (0.33 + 0.24 * pace) +
      work * (0.21 + 0.36 * pace) +
      reading * 0.49 * pace +
      0.043 * Math.sin(t * 1.85);
    hero.head.rotation.y =
      -drive * 0.47 +
      family * 0.46 +
      pitch * 0.58 * Math.sin(t * 1.51) -
      work * 0.36 * pace +
      0.145 * Math.sin(t);
    hero.torso.rotation.x =
      0.041 + 0.197 * work * pace + 0.12 * reading * pace + 0.14 * family * pace + 0.026 * Math.sin(t * 2);
    hero.torso.rotation.y = 0.15 * pitch * Math.sin(t * 1.51) + 0.09 * stride;
    sketch.scale.setScalar(reading);
    pencil.scale.setScalar(reading);
    hero.limbs.forEach(({ leg, shin, arm, fore, s }) => {
      leg.rotation.x = -1.417 * seated + s * (stride * 0.58 + boardStep * 0.51);
      shin.rotation.x = 1.409 * seated + Math.max(0, -s * stride) * 0.61;
      arm.rotation.z = s * 0.136 * (1 - walk);
      arm.rotation.x = -0.11 + s * stride * 0.61;
      fore.rotation.x = -0.166;
      fore.rotation.z = 0;
      if (s === -1) {
        arm.rotation.x -= reading * (0.45 + 0.42 * pace);
        fore.rotation.x -= reading * (0.88 + 0.23 * pace);
        arm.rotation.z -= boarding * (0.21 + 0.16 * Math.sin(t * 2));
      } else {
        arm.rotation.z += pitch * (1.32 + 0.64 * Math.sin(t * 1.51)) + 0.41 * family;
        fore.rotation.x -= pitch * 0.49;
        arm.rotation.x -= reading * (0.48 + 0.26 * pace);
        fore.rotation.x -= reading * (0.73 + 0.38 * pace);
        fore.rotation.z = -reading * (0.79 + 0.12 * Math.sin(t * 5));
        arm.rotation.z += boarding * (1.59 + 0.57 * Math.sin(t * 3.2)) * (1 - climb);
      }
      arm.rotation.x -= work * (0.84 + s * 0.108 * typing) + drive * 1.01;
      fore.rotation.x -=
        work * (0.59 + 0.18 * Math.sin(t * 7 + s)) + drive * (0.45 + s * 0.081 * Math.sin(t * 2));
    });
    camera.top = span / 2;
    camera.bottom = -span / 2;
    camera.left = -viewWidth / 2;
    camera.right = viewWidth / 2;
    camera.position.set(0, mix([6.78, 6.65, 6.32, 5.02, 5.88, 5.69, 5.31]), 11);
    camera.lookAt(0, mix(heights), 0);
    camera.updateProjectionMatrix();
    renderer.render(scene, camera);
  }
  return {
    draw,
    dispose() {
      glass.dispose();
      tex.dispose();
      pane.material.dispose();
      dispose();
    },
  };
}
