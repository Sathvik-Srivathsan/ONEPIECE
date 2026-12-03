interface SectionHeadProps {
  index: string;
  label: string;
  title: string;
  lede?: string;
}

export function SectionHead({ index, label, title, lede }: SectionHeadProps) {
  return (
    <header className="section-head">
      <p className="eyebrow">
        <span className="eyebrow__index">{index}</span>
        <span className="eyebrow__label">{label}</span>
      </p>
      <h2 className="section-head__title">{title}</h2>
      {lede ? <p className="section-head__lede">{lede}</p> : null}
    </header>
  );
}
