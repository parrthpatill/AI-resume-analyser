export function Card({ children, className = '', ...props }) {
  return (
    <div
      className={`bg-surface rounded-xl border border-border shadow-sm p-6 ${className}`}
      {...props}
    >
      {children}
    </div>
  );
}
