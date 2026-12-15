import * as T from 'three';
import type { createStage } from './world';
export function roadster(stage: ReturnType<typeof createStage>, scene: T.Object3D) {
  const { group, box, mesh, tube, round, navy, white, black, red, gold } = stage;
  // Open-top roadster. The driver sits between the wheels, facing +X.
  const car = group(scene);
  const wheels: T.Group[] = [];
  box(car, red, 0, 0.611, 0, 5.35, 0.727, 2.42, 0.28);
  box(car, black, 0, 0.276, 0, 5.26, 0.141, 2.38, 0.059);
  box(car, red, 1.775, 1, 0, 1.93, 0.45, 2.39, 0.196).rotation.z = -0.165;
  box(car, red, -1.89, 1.014, 0, 1.62, 0.456, 2.39, 0.177);
  box(car, black, -0.1, 0.986, 0, 2.13, 0.15, 2.08, 0.065);
  box(car, black, 2.672, 0.575, 0, 0.062, 0.345, 1.245, 0.027);
  box(car, white, 2.71, 0.65, 0, 0.05, 0.108, 0.327);
  for (const s of [-1, 1]) {
    box(car, red, -0.1, 0.955, 1.12 * s, 2.61, 0.375, 0.241, 0.096);
    box(car, black, -0.65, 1.239, s * 0.525, 0.32, 0.955, 0.811, 0.134).rotation.z = 0.17;
    box(car, white, 2.569, 0.91, s * 0.809, 0.326, 0.143, 0.548, 0.061).rotation.z = -0.18;
    box(car, black, 2.649, 0.624, s * 0.902, 0.079, 0.207, 0.386, 0.027);
    box(car, red, 0.725, 1.301, s * 1.24, 0.292, 0.143, 0.301, 0.07);
    box(car, navy, 0.798, 1.484, s * 1.019, 0.068, 0.913, 0.062).rotation.z = 0.707;
    box(car, black, -0.775, 0.755, s * 1.207, 0.366, 0.445, 0.04).rotation.z = 0.42;
    for (const x of [-1.721, 1.744]) {
      const wheel = group(car, x, 0.524, s * 1.172);
      wheels.push(wheel);
      tube(wheel, black, 0, 0, 0, 0.524, 0.524, 0.341).rotation.x = 1.571;
      tube(wheel, 0x465471, 0, 0, s * 0.176, 0.376, 0.376, 0.035).rotation.x = 1.571;
      for (let j = 0; j < 5; j++)
        box(wheel, white, 0, 0, s * 0.202, 0.676, 0.042, 0.034).rotation.z = (j * Math.PI) / 5;
      round(wheel, gold, 0, 0, s * 0.226, 0.152, 0.152, 0.053);
    }
  }
  const glass = new T.MeshBasicMaterial({
    color: 0x96e5ff,
    transparent: true,
    opacity: 0.29,
    side: T.DoubleSide,
  });
  const windshield = new T.Mesh(new T.PlaneGeometry(2.025, 0.888), glass);
  car.add(windshield);
  windshield.position.set(0.798, 1.48, 0);
  windshield.rotation.set(0, 1.571, 0.706, 'ZYX');
  mesh(car, black, new T.TorusGeometry(0.32, 0.041, 8, 24), 0.461, 1.448, 0.506).rotation.y = 1.27;
  const driverAngle = -0.61;
  car.rotation.y = driverAngle;
  return { car, wheels, glass, driverAngle };
}
