// ElasticLine — clean-room PageLM guide-line spring inspired by Bencho Elastic
// Line (https://bencho.dev/blocks/elastic-line; Pro block, no upstream source
// copied). Used only for alignment snap guides that map to real geometry: the
// line sits on the exact world coordinate the dragged card snapped to and
// overshoots once on arrival with an under-damped spring.
'use client';

import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import './elastic-line.css';

export type ElasticGuide = {
  id: string;
  orientation: 'vertical' | 'horizontal';
  /** Screen-space coordinate along the guide axis (x for vertical, y for horizontal). */
  position: number;
  /** Screen-space start of the guide along the perpendicular axis. */
  start: number;
  /** Screen-space end of the guide along the perpendicular axis. */
  end: number;
};

export function ElasticLine({
  guide,
  reducedMotion = false,
}: {
  guide: ElasticGuide;
  reducedMotion?: boolean;
}) {
  const osReduced = useReducedMotion();
  const still = Boolean(reducedMotion || osReduced);
  const vertical = guide.orientation === 'vertical';
  const length = Math.max(8, guide.end - guide.start);
  const spring = { type: 'spring' as const, stiffness: 460, damping: 24, mass: 0.5 };

  return (
    <AnimatePresence>
      <motion.div
        key={guide.id}
        className={`pg-el-guide pg-el-guide--${guide.orientation}`}
        style={
          vertical
            ? { y: guide.start, height: length, width: 1 }
            : { x: guide.start, width: length, height: 1 }
        }
        initial={still ? { opacity: 0 } : { opacity: 0, x: vertical ? guide.position : guide.start, y: vertical ? guide.start : guide.position }}
        animate={
          vertical
            ? { opacity: 1, x: guide.position }
            : { opacity: 1, y: guide.position }
        }
        exit={{ opacity: 0, transition: { duration: 0.12 } }}
        transition={still ? { duration: 0.1 } : spring}
      >
        <motion.span
          className="pg-el-guide__stroke"
          initial={still ? { scaleY: 1, scaleX: 1 } : vertical ? { scaleY: 0.35 } : { scaleX: 0.35 }}
          animate={vertical ? { scaleY: 1 } : { scaleX: 1 }}
          transition={still ? { duration: 0.1 } : { type: 'spring', stiffness: 420, damping: 14, mass: 0.6 }}
        />
      </motion.div>
    </AnimatePresence>
  );
}

export default ElasticLine;
