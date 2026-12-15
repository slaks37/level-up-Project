import * as T from 'three';
import type { createStage } from './world';

export function flightScenes(kit: ReturnType<typeof createStage>, airport: T.Group, sky: T.Group) {
  const { group, mesh, round, tube, box, navy, gold, black, white } = kit;
  const pearl = 0xfafcff;
  box(airport, 0xaabdc9, 0, -0.16, 0, 8.5, 0.32, 5, 0.13);
  for (let i = -3; i <= 3; i++) box(airport, white, i * 1.18, 0.009, 1.94, 0.68, 0.018, 0.09);
  box(airport, gold, 0, 0.009, -1.63, 8.37, 0.018, 0.07);
  const clouds = Array.from({ length: 12 }, (_, i) => {
    const cloud = group(sky, 0, i % 2 ? -0.43 : 4.42, -2 - (i % 3));
    for (let j = -1; j <= 1; j++)
      round(cloud, pearl, j * 0.49, j === 0 ? 0.21 : 0, 0, j === 0 ? 1.38 : 1, j === 0 ? 1.05 : 0.65, 0.96);
    cloud.scale.setScalar(0.39 + (i % 4) * 0.17);
    return cloud;
  });
  function aircraft(parent: T.Group) {
    const jet = group(parent);
    const gear = group(jet),
      stairs = group(jet);
    const hull = new T.LatheGeometry(
      [
        [-4, 0],
        [-3.9, 0.14],
        [-2.1, 0.58],
        [-1.55, 0.64],
        [2.36, 0.64],
        [2.75, 0.59],
        [3.24, 0.46],
        [3.69, 0.23],
        [3.83, 0.08],
        [3.85, 0],
      ].map(([x, r]) => new T.Vector2(r, x)),
      48,
    );
    mesh(jet, pearl, hull, 0, 0, 0).rotation.z = -Math.PI / 2;
    round(jet, navy, 2.908, 0.176, 0, 1.06, 0.697, 1.055);
    const fin = new T.Shape();
    fin.moveTo(-3.77, 0.05);
    fin.lineTo(-4.21, 1.94);
    fin.lineTo(-3.72, 1.94);
    fin.lineTo(-2.31, 0.34);
    mesh(jet, navy, new T.ExtrudeGeometry(fin, { depth: 0.095, bevelEnabled: false }), 0, 0, -0.05);
    box(jet, gold, -3.82, 1.72, 0, 0.73, 0.116, 0.112);
    for (const s of [-1, 1]) {
      const wing = new T.Shape();
      wing.moveTo(0.87, 0.23);
      wing.lineTo(-1.72, 3.96);
      wing.lineTo(-2.08, 3.98);
      wing.lineTo(-1.08, 0.22);
      const plane = mesh(
        jet,
        pearl,
        new T.ExtrudeGeometry(wing, { depth: 0.088, bevelEnabled: false }),
        0,
        -0.214,
        0,
      );
      plane.rotation.x = (s * Math.PI) / 2;
      box(jet, navy, -1.904, -0.024, s * 3.945, 0.37, 0.45, 0.074).rotation.x = s * 0.32;
      box(jet, pearl, -3.58, 0.43, s * 0.74, 0.6, 0.088, 1.45, 0.04).rotation.y = -s * 0.29;
      tube(jet, navy, -2.18, 0.32, s * 0.78, 0.313, 0.26, 1.39).rotation.z = -1.571;
      tube(jet, pearl, -1.46, 0.32, s * 0.78, 0.31, 0.31, 0.08).rotation.z = 1.571;
      tube(jet, black, -1.406, 0.32, s * 0.78, 0.248, 0.248, 0.03).rotation.z = 1.571;
      box(jet, gold, 0.38, -0.163, s * 0.619, 4.36, 0.062, 0.024);
      for (let j = 0; j < 7; j++) round(jet, navy, -1.29 + 0.435 * j, 0.114, s * 0.624, 0.217, 0.298, 0.06);
      box(gear, navy, -0.56, -0.754, s * 0.54, 0.085, 0.56, 0.079);
      tube(gear, black, -0.56, -1.01, s * 0.54, 0.202, 0.202, 0.179).rotation.x = 1.571;
    }
    box(gear, navy, 2.7, -0.75, 0, 0.081, 0.602, 0.082);
    tube(gear, black, 2.7, -1.01, 0, 0.2, 0.2, 0.198).rotation.x = 1.571;
    const door = box(jet, navy, 2.014, 0.013, 0.642, 0.539, 0.946, 0.065, 0.03);
    for (let i = 0; i < 6; i++)
      box(stairs, pearl, 2.014, -0.508 - i * 0.121, 0.805 + i * 0.174, 0.63, 0.127, 0.194);
    return { jet, gear, stairs, door };
  }
  const { jet, gear, stairs, door } = aircraft(airport);
  const runway = group(airport);
  for (const child of [...airport.children]) if (child !== jet && child !== runway) runway.add(child);
  return (t: number, progress: number) => {
    const smooth = T.MathUtils.smoothstep;
    const lift = smooth(progress, 5.48, 6);
    const taxi = smooth(progress, 5.35, 5.68);
    const close = smooth(progress, 5.23, 5.36);
    door.scale.set(1 - 0.61 * close, 1 - 0.7 * close, 1);
    door.position.y = 0.013 + 0.085 * close;
    stairs.scale.y = 1 - close;
    stairs.visible = close < 1;
    gear.position.y = 0.95 * smooth(progress, 5.6, 5.87);
    gear.visible = progress < 5.87;
    runway.position.set(-0.72 * taxi, -5.9 * lift, 0);
    runway.visible = lift < 1;
    jet.scale.setScalar(0.87 + 0.13 * lift);
    jet.position.set(-0.37 + 0.5 * taxi, 1.05 + lift * (0.88 + 0.12 * Math.sin(t)), -0.74 + 0.74 * lift);
    jet.rotation.set(
      lift * (0.11 + 0.075 * Math.cos(t * 0.91)),
      -0.08 - 0.5 * taxi,
      0.36 * taxi - lift * (0.15 - 0.055 * Math.sin(t * 0.69)),
    );
    sky.position.y = 5 * (1 - lift);
    sky.scale.setScalar(lift);
    clouds.forEach((cloud, i) => {
      cloud.position.x = 6 - ((i * 5.71 + t * (0.88 + (i % 3) * 0.14)) % 12);
    });
  };
}
