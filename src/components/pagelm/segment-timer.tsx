// SegmentTimer — clean-room PageLM segmented countdown inspired by Bencho Segment Timer
// (https://bencho.dev/blocks/segment-timer; Bencho Pro block — no upstream source copied).
// Observable behaviour matched:
// - Remaining time as a row of segments that deplete as the real block elapses,
//   plus the same mm:ss readout the caller already computes.
// - Quiet while idle; segments light one by one only while a real block is running.
'use client';

import './segment-timer.css';

export type SegmentTimerProps = {
  /** Remaining seconds of the real timed block. */
  secondsRemaining: number;
  /** Total duration of that block in seconds. */
  totalSeconds: number;
  /** Exact mm:ss string from the caller (kept verbatim). */
  clock: string;
  label?: string;
  running?: boolean;
  segments?: number;
};

export function SegmentTimer({
  secondsRemaining,
  totalSeconds,
  clock,
  label,
  running = false,
  segments = 24,
}: SegmentTimerProps) {
  const total = totalSeconds > 0 ? totalSeconds : 1;
  const ratio = Math.max(0, Math.min(1, secondsRemaining / total));
  const lit = Math.ceil(ratio * segments);

  return (
    <div className="pg-st" data-running={running || undefined}>
      <div className="pg-st__readout">
        <span className="pg-st__clock" role="timer">{clock}</span>
        {label ? <span className="pg-st__label">{label}</span> : null}
      </div>
      <div className="pg-st__segments" aria-hidden="true">
        {Array.from({ length: segments }, (_, index) => (
          <i key={index} data-on={index < lit || undefined} data-spent={index >= lit || undefined} />
        ))}
      </div>
    </div>
  );
}

export default SegmentTimer;
