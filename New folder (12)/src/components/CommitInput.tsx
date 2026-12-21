import React, { useEffect, useState } from 'react';

interface Props {
  value: string | number | undefined | null;
  onCommit: (v: string) => void;
  type?: 'text' | 'number';
  className?: string;
  style?: React.CSSProperties;
  placeholder?: string;
  title?: string;
  list?: string;
  inputMode?: 'numeric' | 'decimal' | 'text';
}

/** حقل يحفظ عند الخروج منه أو Enter (مثل onchange فى الأصل). */
export const CommitInput: React.FC<Props> = ({ value, onCommit, type = 'text', className, style, placeholder, title, list, inputMode }) => {
  const ext = value === undefined || value === null ? '' : String(value);
  const [v, setV] = useState(ext);
  useEffect(() => setV(ext), [ext]);
  const commit = () => { if (v !== ext) onCommit(v); };
  return (
    <input
      className={className}
      style={style}
      type={type}
      step={type === 'number' ? '0.01' : undefined}
      inputMode={inputMode ?? (type === 'number' ? 'decimal' : undefined)}
      placeholder={placeholder}
      title={title}
      list={list}
      value={v}
      onChange={(e) => setV(e.target.value)}
      onBlur={commit}
      onKeyDown={(e) => { if (e.key === 'Enter') (e.target as HTMLInputElement).blur(); }}
      onFocus={(e) => type === 'number' && e.currentTarget.select()}
    />
  );
};
