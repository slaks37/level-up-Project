import { useEffect, useRef, useState } from 'react';

export function LifeStage({ stage }: { stage: number }) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const current = useRef(stage);
  const [ready, setReady] = useState(false);
  useEffect(() => {
    current.current = stage;
  }, [stage]);
  useEffect(() => {
    const surface = canvas.current!;
    const motion = matchMedia('(prefers-reduced-motion: reduce)');
    let stageView: ReturnType<typeof import('./milestones').milestones> | undefined;
    let frame = 0,
      last = -100,
      disposed = false;
    function tick(timestamp: number) {
      if (!stageView || disposed) return;
      if (timestamp - last > 33) {
        stageView.draw(current.current, timestamp / 1000);
        last = timestamp;
        setReady(true);
      }
      frame = requestAnimationFrame(tick);
    }
    function stop() {
      cancelAnimationFrame(frame);
      setReady(false);
    }
    const observer = new IntersectionObserver(([entry]) => {
      cancelAnimationFrame(frame);
      if (!entry.isIntersecting || motion.matches) return;
      if (stageView) {
        frame = requestAnimationFrame(tick);
        return;
      }
      import('./milestones')
        .then(({ milestones }) => {
          if (disposed || stageView || motion.matches) return;
          stageView = milestones(surface);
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
  }, []);
  return (
    <div className="life-scene">
      {!ready && <img src={`/milestone-${stage}.webp`} alt="" />}
      <canvas ref={canvas} aria-hidden style={{ opacity: ready ? 1 : 0 }} />
    </div>
  );
}
