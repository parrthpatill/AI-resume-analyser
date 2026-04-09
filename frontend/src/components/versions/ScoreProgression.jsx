import { Badge } from '../ui/Badge';

function DeltaArrow({ delta }) {
  if (delta === null) return null;
  const isPositive = delta > 0;
  return (
    <div className="flex items-center mx-1">
      <svg width="24" height="12" viewBox="0 0 24 12" className="text-border">
        <line x1="0" y1="6" x2="18" y2="6" stroke="currentColor" strokeWidth="1.5" />
        <polyline points="15,2 19,6 15,10" fill="none" stroke="currentColor" strokeWidth="1.5" />
      </svg>
      <span className={`text-xs font-mono font-semibold ml-0.5 ${isPositive ? 'text-success' : 'text-error'}`}>
        {isPositive ? '+' : ''}{delta}
      </span>
    </div>
  );
}

export function ScoreProgression({ versions }) {
  // Only show versions that have scores, sorted by version_num ascending
  const scored = versions
    .filter((v) => v.score != null)
    .sort((a, b) => a.version_num - b.version_num);

  if (scored.length < 2) return null;

  return (
    <div className="bg-surface rounded-xl border border-border p-5">
      <h4 className="text-sm font-semibold text-text mb-4">Score Progression</h4>
      <div className="flex items-center overflow-x-auto pb-1 gap-1">
        {scored.map((v, i) => {
          const prev = i > 0 ? scored[i - 1] : null;
          const delta = prev ? v.score - prev.score : null;
          const variant = v.score >= 75 ? 'success' : v.score >= 50 ? 'warning' : 'error';

          return (
            <div key={v.id} className="flex items-center shrink-0">
              {delta !== null && <DeltaArrow delta={delta} />}
              <div className="flex flex-col items-center gap-1.5">
                <div className={`w-10 h-10 rounded-xl flex items-center justify-center
                  ${variant === 'success' ? 'bg-success/10' : variant === 'warning' ? 'bg-warning/10' : 'bg-error/10'}`}
                >
                  <span className={`font-mono font-bold text-sm
                    ${variant === 'success' ? 'text-success' : variant === 'warning' ? 'text-warning' : 'text-error'}`}
                  >
                    {v.score}
                  </span>
                </div>
                <Badge variant="neutral">v{v.version_num}</Badge>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
