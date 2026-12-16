import { useEffect, useRef, useState } from 'react';

export function milestoneImage(stage: number, female: boolean) {
  return `/milestone-${female ? 'female-' : ''}${stage}.webp`;
}

export function LifeStage({ stage, female = false, tint }: { stage: number; female?: boolean; tint?: number }) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const current = useRef({stage, tint});
  const [ready, setReady] = useState(false);
  useEffect(() => {
    current.current = {stage, tint};
  }, [stage, tint]);
  useEffect(() => {
    const surface = canvas.current!;
    const motion = matchMedia('(prefers-reduced-motion: reduce)');
    let stageView: ReturnType<typeof import('./milestones').milestones> | undefined;
    let frame = 0,
      last = -100,
      disposed = false;
    let drawn: typeof current.current | undefined;
    function tick(timestamp: number) {
      if (!stageView || disposed) return;
      if (timestamp - last > 33 && (!motion.matches || drawn !== current.current)) {
        if (motion.matches) stageView.draw(current.current.stage, 0, current.current.tint);
        drawn = current.current;
        stageView.draw(current.current.stage, motion.matches ? 1 : timestamp / 1000, current.current.tint);
        last = timestamp;
        setReady(true);
      }
      frame = requestAnimationFrame(tick);
    }
    function stop() {
      cancelAnimationFrame(frame);
      drawn = undefined;
      setReady(false);
    }
    const observer = new IntersectionObserver(([entry]) => {
      cancelAnimationFrame(frame);
      if (!entry.isIntersecting) return;
      if (stageView) {
        frame = requestAnimationFrame(tick);
        return;
      }
      import('./milestones')
        .then(({ milestones }) => {
          if (disposed || stageView) return;
          stageView = milestones(surface, female);
          frame = requestAnimationFrame(tick);
        })
        .catch(stop);
    });
    function reset() {
      stop();
      observer.disconnect();
      observer.observe(surface);
    }
    motion.addEventListener('change', reset);
    surface.addEventListener('webglcontextlost', stop);
    observer.observe(surface);
    return () => {
      disposed = true;
      cancelAnimationFrame(frame);
      observer.disconnect();
      motion.removeEventListener('change', reset);
      surface.removeEventListener('webglcontextlost', stop);
      stageView?.dispose();
    };
  }, [female]);
  return (
    <div className="life-scene">
      {!ready && <img src={milestoneImage(stage, female)} alt="" />}
      <canvas ref={canvas} aria-hidden style={{ opacity: ready ? 1 : 0 }} />
    </div>
  );
}
