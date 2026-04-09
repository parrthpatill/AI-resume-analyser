import { useResumeStore } from '../../stores/resumeStore';

function WordChanges({ words }) {
  return (
    <span>
      {words.map((w, i) => {
        if (w.type === 'equal') return <span key={i}>{w.text}</span>;
        if (w.type === 'add') {
          return (
            <span key={i} className="bg-success/20 text-success rounded px-0.5">
              {w.text}
            </span>
          );
        }
        if (w.type === 'remove') {
          return (
            <span key={i} className="bg-error/20 text-error line-through rounded px-0.5">
              {w.text}
            </span>
          );
        }
        return <span key={i}>{w.text}</span>;
      })}
    </span>
  );
}

function DiffBlock({ change }) {
  const { type, old_text, new_text, section_hint, word_changes } = change;

  if (type === 'unchanged') {
    return (
      <div className="px-4 py-2 text-sm text-text-secondary/60 border-l-2 border-border/40 whitespace-pre-wrap leading-relaxed">
        {new_text}
      </div>
    );
  }

  if (type === 'added') {
    return (
      <div className="relative">
        {section_hint && (
          <span className="absolute -top-2.5 left-4 text-[10px] font-medium text-text-secondary bg-surface px-1.5 rounded">
            {section_hint}
          </span>
        )}
        <div className="px-4 py-2.5 text-sm bg-success/8 border-l-2 border-success whitespace-pre-wrap leading-relaxed text-text">
          {new_text}
        </div>
      </div>
    );
  }

  if (type === 'removed') {
    return (
      <div className="relative">
        {section_hint && (
          <span className="absolute -top-2.5 left-4 text-[10px] font-medium text-text-secondary bg-surface px-1.5 rounded">
            {section_hint}
          </span>
        )}
        <div className="px-4 py-2.5 text-sm bg-error/8 border-l-2 border-error whitespace-pre-wrap leading-relaxed text-text line-through opacity-70">
          {old_text}
        </div>
      </div>
    );
  }

  // type === 'changed'
  return (
    <div className="relative">
      {section_hint && (
        <span className="absolute -top-2.5 left-4 text-[10px] font-medium text-text-secondary bg-surface px-1.5 rounded">
          {section_hint}
        </span>
      )}
      <div className="border-l-2 border-warning">
        <div className="px-4 py-2 text-sm bg-error/6 whitespace-pre-wrap leading-relaxed text-text/60 line-through">
          {old_text}
        </div>
        <div className="px-4 py-2 text-sm bg-success/6 whitespace-pre-wrap leading-relaxed text-text">
          {word_changes ? <WordChanges words={word_changes} /> : new_text}
        </div>
      </div>
    </div>
  );
}

export function VersionDiffView({ fromVersion, toVersion, onClose }) {
  const { diff, isDiffLoading } = useResumeStore();

  if (isDiffLoading) {
    return (
      <div className="bg-surface rounded-xl border border-border p-8 text-center">
        <div className="animate-spin h-6 w-6 border-2 border-primary border-t-transparent rounded-full mx-auto" />
        <p className="text-sm text-text-secondary mt-3">Computing diff...</p>
      </div>
    );
  }

  if (!diff) return null;

  const { changes, stats } = diff;

  return (
    <div className="bg-surface rounded-xl border border-border overflow-hidden">
      {/* Header */}
      <div className="flex items-center justify-between px-5 py-3 border-b border-border bg-surface-alt/50">
        <div className="flex items-center gap-3">
          <span className="text-sm font-semibold text-text">
            v{fromVersion} → v{toVersion}
          </span>
          <div className="flex items-center gap-2 text-xs">
            {stats.added > 0 && (
              <span className="text-success font-medium">+{stats.added} added</span>
            )}
            {stats.removed > 0 && (
              <span className="text-error font-medium">-{stats.removed} removed</span>
            )}
            {stats.changed > 0 && (
              <span className="text-warning font-medium">~{stats.changed} changed</span>
            )}
          </div>
        </div>
        {onClose && (
          <button
            onClick={onClose}
            className="text-xs text-text-secondary hover:text-text transition-colors"
          >
            Close
          </button>
        )}
      </div>

      {/* Diff blocks */}
      <div className="divide-y divide-border/30 max-h-[500px] overflow-y-auto">
        {changes.map((change, i) => (
          <DiffBlock key={i} change={change} />
        ))}
        {changes.length === 0 && (
          <div className="px-5 py-8 text-center text-sm text-text-secondary">
            No differences found between these versions.
          </div>
        )}
      </div>
    </div>
  );
}
