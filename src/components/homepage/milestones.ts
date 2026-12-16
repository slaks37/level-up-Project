import { roadster } from './roadster';
import * as T from 'three';
import { createStage } from './world';

export function milestones(canvas: HTMLCanvasElement, female = false) {
  const stageKit = createStage(canvas);
  const {
    scene,
    renderer,
    camera,
    group,
    box,
    tube,

    person,
    navy,
    black,
    white,
    blue,
    gold,
    green,

    dispose,
  } = stageKit;
  const hero = person(group(scene), 0x197e89, 0xcc8054, female);
  const { body, head, torso, limbs } = hero;
  const bag = group(limbs[0].fore, 0, -0.49, 0);
  box(bag, 0x8d492b, 0, -0.363, 0, 0.265, 0.546, 0.74, 0.06);
  box(bag, 0x5b321f, 0, -0.32, 0, 0.284, 0.05, 0.754);
  box(bag, black, 0, -0.081, 0, 0.06, 0.156, 0.26, 0.026);
  const notebook = group(limbs[0].fore, 0, -0.485, 0);
  box(notebook, green, 0, -0.17, 0, 0.56, 0.09, 0.71, 0.026);
  box(notebook, white, 0, -0.17, 0.055, 0.51, 0.109, 0.56);
  for (let i = 0; i < 4; i++) box(notebook, blue, 0, -0.17 + i * 0.065, 0.115, 0.36, 0.017, 0.01);
  const strap = group(torso);
  box(strap, navy, 0, 0.61, 0.289, 0.101, 1.09, 0.041).rotation.z = -0.72;
  box(strap, navy, 0.325, 0.211, 0.313, 0.49, 0.372, 0.181, 0.06);
  box(strap, gold, 0.33, 0.26, 0.408, 0.29, 0.031, 0.015);
  const child = person(group(scene), green, 0xce865b);
  child.body.scale.setScalar(0.56);
  child.body.position.set(0.73, 0.815, 0);
  child.head.scale.setScalar(1.03);
  child.body.rotation.y = -0.32;
  child.limbs[0].arm.rotation.z = -2.25;
  child.limbs[0].fore.rotation.z = -0.29;
  child.head.rotation.x = -0.45;
  const base = group(scene);
  tube(base, 0x83d5cb, 0, -0.116, 0, 1.65, 1.57, 0.18);
  tube(base, white, 0, -0.015, 0, 1.65, 1.65, 0.051);
  const { car, wheels, glass, driverAngle } = roadster(stageKit, scene);
  let previous = -1,
    change = 0;
  function draw(stage: number, t: number, tint?: number) {
    const w = canvas.clientWidth,
      h = canvas.clientHeight;
    if (!w || !h) return;
    if (stage !== previous) {
      change = t;
      previous = stage;
    }
    const travel = Math.min(1, (t - change) * 1.9);
    const driving = stage === 3,
      family = stage === 4,
      formal = stage === 2 || driving;
    const radius = Math.min(devicePixelRatio, 2);
    if (canvas.width !== Math.floor(w * radius) || canvas.height !== Math.floor(h * radius)) {
      renderer.setPixelRatio(radius);
      renderer.setSize(w, h, false);
    }
    const span = driving ? Math.max(4.46, (6.82 * h) / w) : Math.max(4.74, (3.68 * h) / w);
    camera.top = span / 2;
    camera.bottom = -span / 2;
    camera.left = (-span * w) / h / 2;
    camera.right = -camera.left;
    camera.position.set(0, 4.2, 11);
    camera.lookAt(0, driving ? 1.35 : 1.81, 0);
    camera.updateProjectionMatrix();
    child.body.visible = family;
    car.visible = driving;
    base.visible = !driving;
    hero.fabric.color.set(tint ?? [0x197e89, 0x3970ae, 0x264f81, 0x1a776d, 0xb45737][stage]);
    hero.detail.visible = stage === 0;
    hero.polo.visible = formal;
    head.scale.setScalar(stage >= 2 ? 0.748 : 0.803);
    bag.visible = stage === 2;
    strap.visible = stage === 1;
    notebook.visible = stage === 0;
    const enter = (1 - travel) ** 3;
    car.position.x = -enter * 4.9;
    wheels.forEach((g) => (g.rotation.z = enter * 9));
    body.position.set(family ? -0.53 : 0, 1.46, 0);
    body.rotation.y = (family ? 0.38 : 0.24) + enter * 1.2 + 0.047 * Math.sin(t);
    body.scale.setScalar(1);
    if (driving) {
      body.scale.setScalar(0.78);
      body.position
        .set(-0.238, 1.021, 0.518)
        .applyAxisAngle(new T.Vector3(0, 1, 0), driverAngle)
        .add(car.position);
      body.rotation.y = Math.PI / 2 + driverAngle;
    }
    torso.rotation.x = 0.014 * Math.sin(t * 2);
    head.rotation.x = (family ? 0.27 : -0.11) + 0.039 * Math.cos(t * 1.81);
    head.rotation.y = driving ? -0.48 : family ? 0.36 : -0.11;
    for (const { arm, fore, leg, shin, s } of limbs) {
      leg.rotation.x = driving ? -1.48 : 0;
      shin.rotation.x = driving ? 1.31 : 0;
      arm.rotation.z = s * 0.136;
      arm.rotation.x = -0.082;
      fore.rotation.x = -0.16;
      if (driving) {
        arm.rotation.x = -1.12;
        fore.rotation.x = -0.62;
      } else if (family && s === 1) {
        arm.rotation.z = 0.562;
        fore.rotation.x = -0.12;
      } else if (s === 1 && stage === 1) {
        arm.rotation.z = 2.08;
        fore.rotation.z = 0.54 + 0.27 * Math.sin(t * 4);
      } else if (stage === 0 && s === -1) {
        arm.rotation.x = -0.456;
        fore.rotation.x = -1.13;
      }
      if (stage !== 1) fore.rotation.z = 0;
    }
    child.limbs[1].arm.rotation.z = 2.04 + 0.28 * Math.sin(t * 4);
    renderer.render(scene, camera);
  }
  return {
    draw,
    dispose() {
      glass.dispose();

      dispose();
    },
  };
}
