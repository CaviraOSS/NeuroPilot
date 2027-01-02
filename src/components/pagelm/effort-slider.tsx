import './effort-slider.css';

export type ModelEffort = { levels: readonly string[]; value: string };

export function EffortSlider({ levels, value }: ModelEffort) {
  if (!levels.includes(value)) return null;
  return (
    <dl className="pg-es">
      <dt>Reasoning effort</dt>
      <dd>
        <strong>{value}</strong>
        <span className="pg-es__rail" aria-label={`Supported levels: ${levels.join(', ')}`} role="img">
          {levels.map(level => <span key={level} data-active={level === value || undefined}>{level}</span>)}
        </span>
        <small>Set by the provider environment.</small>
      </dd>
    </dl>
  );
}
