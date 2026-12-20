import React from 'react';
import { fmtNum } from '../utils/format';

interface Props {
  type: 'text' | 'num';
  value: string | number;
  locked?: boolean;
  placeholder?: string;
  className?: string;
  onChange?: (v: string) => void;
}

/** خلية إدخال بنفس شكل النظام الأصلى: نص أو رقم، أو نص ثابت عند القفل. */
export const HxCell: React.FC<Props> = ({ type, value, locked, placeholder, className = '', onChange }) => {
  if (locked) {
    return (
      <span className={`locked-cell ${className} ${type === 'text' ? 'name-locked' : ''}`}>
        {type === 'text' ? String(value ?? '') : fmtNum(Number(value))}
      </span>
    );
  }
  if (type === 'text') {
    return (
      <input
        className={`cell-input name-input ${className}`}
        value={String(value ?? '')}
        placeholder={placeholder}
        onChange={(e) => onChange?.(e.target.value)}
      />
    );
  }
  return (
    <input
      className={`cell-input ${className}`}
      type="number"
      step="0.01"
      inputMode="decimal"
      placeholder="0"
      value={Number(value) === 0 ? '' : value}
      onFocus={(e) => e.currentTarget.select()}
      onChange={(e) => onChange?.(e.target.value)}
    />
  );
};
