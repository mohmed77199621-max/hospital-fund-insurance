import React, { useMemo } from 'react';
import type { MonthPeriod } from '../types';
import { supplyAfterMartyrs } from '../utils/calculations';
import { fmtNum } from '../utils/format';
import { HxCell } from './HxCell';

interface Props {
  month: MonthPeriod;
  readOnly?: boolean;
  onUpdateSupply: (idx: number, col: 0 | 1 | 2 | 3 | 4, val: string | number) => void;
  onAddSupply: () => void;
  onRemoveSupply: (idx: number) => void;
}

export const SupplyView: React.FC<Props> = ({ month, readOnly = false, onUpdateSupply, onAddSupply, onRemoveSupply }) => {
  const locked = month.locked || readOnly;
  const rows = month.supply;
  const sum = useMemo(() => {
    const c = (k: 1 | 2 | 3 | 4) => rows.reduce((s, r) => s + (Number(r[k]) || 0), 0);
    return { ms: c(1), es: c(2), mr: c(3), er: c(4) };
  }, [rows]);

  const filled = (r: (typeof rows)[number]) => [1, 2, 3, 4].some((k) => Number(r[k as 1]) || 0);

  return (
    <div className="hx hx-onepage hx-sup" style={{ '--fit': Math.min(1, 34 / (rows.filter(filled).length || 1)) } as React.CSSProperties}>
      <div className="sheet-card">
        <div className="sheet-card-head">
          <h2>تفصيل التوريد والإيصالات</h2>
          {!locked && (
            <div className="head-btns no-print">
              <button className="btn btn-p btn-sm" onClick={onAddSupply}>➕ إضافة بند</button>
            </div>
          )}
        </div>
        <div style={{ overflowX: 'auto' }}>
          <table className="tbl">
            <thead>
              <tr>
                <th style={{ minWidth: 130 }}>البيان</th><th>توريد صباحى</th><th>توريد مسائى</th><th>إجمالى التوريد</th>
                <th>إيصالات صباحى</th><th>إيصالات مسائى</th><th>إجمالى الإيصالات</th><th className="no-print" style={{ width: 40 }} />
              </tr>
            </thead>
            <tbody>
              {rows.length ? rows.map((r, i) => (
                <tr key={i} className={filled(r) ? undefined : 'no-print'}>
                  <td><HxCell type="text" value={r[0]} locked={locked} onChange={(v) => onUpdateSupply(i, 0, v)} /></td>
                  <td><HxCell type="num" value={r[1]} locked={locked} onChange={(v) => onUpdateSupply(i, 1, v)} /></td>
                  <td><HxCell type="num" value={r[2]} locked={locked} onChange={(v) => onUpdateSupply(i, 2, v)} /></td>
                  <td className="num" style={{ fontWeight: 800 }}>{fmtNum((Number(r[1]) || 0) + (Number(r[2]) || 0))}</td>
                  <td><HxCell type="num" value={r[3]} locked={locked} onChange={(v) => onUpdateSupply(i, 3, v)} /></td>
                  <td><HxCell type="num" value={r[4]} locked={locked} onChange={(v) => onUpdateSupply(i, 4, v)} /></td>
                  <td className="num" style={{ fontWeight: 800 }}>{fmtNum((Number(r[3]) || 0) + (Number(r[4]) || 0))}</td>
                  <td className="no-print">{!locked && <button className="btn-er" onClick={() => onRemoveSupply(i)}>✕</button>}</td>
                </tr>
              )) : (
                <tr className="no-print"><td colSpan={8} style={{ color: 'var(--tm)', fontWeight: 600 }}>لا توجد بيانات بعد{locked ? '' : ' — اضغط "➕ إضافة بند"'}</td></tr>
              )}
            </tbody>
            <tfoot>
              <tr>
                <td>الإجمالى</td>
                <td className="num">{fmtNum(sum.ms)}</td>
                <td className="num">{fmtNum(sum.es)}</td>
                <td className="num">{fmtNum(sum.ms + sum.es)}</td>
                <td className="num">{fmtNum(sum.mr)}</td>
                <td className="num">{fmtNum(sum.er)}</td>
                <td className="num">{fmtNum(sum.mr + sum.er)}</td>
                <td className="no-print" />
              </tr>
              <tr>
                <td colSpan={6}>الإجمالى بعد حذف عدد طابع الشهداء</td>
                <td className="num">{fmtNum(supplyAfterMartyrs(rows))}</td>
                <td className="no-print" />
              </tr>
            </tfoot>
          </table>
        </div>
      </div>
    </div>
  );
};
