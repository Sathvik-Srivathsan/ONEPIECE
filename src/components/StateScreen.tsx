interface StateScreenProps {
  variant: 'loading' | 'error';
  title: string;
  body: string;
  onRetry?: () => void;
}

export function StateScreen({ variant, title, body, onRetry }: StateScreenProps) {
  return (
    <div
      className={`state-screen${variant === 'error' ? ' state-screen--error' : ''}`}
      role={variant === 'error' ? 'alert' : 'status'}
    >
      <div className="state-screen__inner">
        <p className="state-screen__eyebrow">The Grand Line Archive</p>
        <h1 className="state-screen__title">{title}</h1>
        <p className="state-screen__body">{body}</p>
        <div className="state-screen__bar" aria-hidden="true" />
        {variant === 'error' && onRetry ? (
          <button type="button" className="btn" onClick={onRetry}>
            Try again
          </button>
        ) : null}
      </div>
    </div>
  );
}
