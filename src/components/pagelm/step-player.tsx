'use client';

import { useState, type KeyboardEvent, type ReactNode } from 'react';
import './step-player.css';

export type StepPlayerStep = {
  title: string;
  detail: ReactNode;
  meta?: ReactNode;
  /** Render the detail in monospace (formulas, expressions, code lines). */
  mono?: boolean;
};

export type StepPlayerProps = {
  label?: string;
  steps: StepPlayerStep[];
  emptyLabel?: string;
  className?: string;
};

export function StepPlayer({ label = 'Step player', steps, emptyLabel = 'No steps to show yet.', className }: StepPlayerProps) {
  const [selected, setSelected] = useState(0);
  const last = steps.length - 1;

  if (!steps.length) {
    return <p className={className ? `pg-sp-empty ${className}` : 'pg-sp-empty'}>{emptyLabel}</p>;
  }

  const index = Math.min(selected, last);
  const step = steps[index];
  const move = (next: number) => setSelected(Math.max(0, Math.min(last, next)));

  const onKeyDown = (event: KeyboardEvent<HTMLElement>) => {
    if (event.target !== event.currentTarget) return;
    if (event.key === 'ArrowLeft') { event.preventDefault(); move(index - 1); }
    else if (event.key === 'ArrowRight') { event.preventDefault(); move(index + 1); }
    else if (event.key === 'Home') { event.preventDefault(); move(0); }
    else if (event.key === 'End') { event.preventDefault(); move(last); }
  };

  return (
    <section className={className ? `pg-sp ${className}` : 'pg-sp'} aria-label={label}>
      <header className="pg-sp__head">
        <span className="pg-sp__label">{label}</span>
        <span className="pg-sp__count" aria-live="polite">Step {index + 1} of {steps.length}</span>
      </header>

      <div className="pg-sp__rail">
        {steps.map((item, stepIndex) => (
          <button
            key={stepIndex}
            type="button"
            className="pg-sp__seg"
            aria-current={stepIndex === index ? 'step' : undefined}
            aria-label={`Step ${stepIndex + 1}: ${item.title}`}
            tabIndex={-1}
            onClick={() => move(stepIndex)}
          >
            <i data-done={stepIndex < index || undefined} data-on={stepIndex === index || undefined} />
          </button>
        ))}
      </div>

      <div
        className="pg-sp__panel"
        role="group"
        aria-roledescription="step player"
        aria-label={`${label}, step ${index + 1} of ${steps.length}`}
        tabIndex={0}
        onKeyDown={onKeyDown}
      >
        {step.meta ? <div className="pg-sp__meta">{step.meta}</div> : null}
        <h4 className="pg-sp__title">{step.title}</h4>
        <div className={step.mono ? 'pg-sp__detail is-mono' : 'pg-sp__detail'}>{step.detail}</div>
      </div>

      <footer className="pg-sp__foot">
        <button type="button" className="pg-sp__nav" onClick={() => move(index - 1)} disabled={index === 0}>
          Previous
        </button>
        <span className="pg-sp__pos" aria-hidden="true">{index + 1} / {steps.length}</span>
        <button type="button" className="pg-sp__nav" onClick={() => move(index + 1)} disabled={index >= last}>
          Next
        </button>
      </footer>
    </section>
  );
}

export default StepPlayer;
