import React, { useMemo } from 'react';
import type { MonthPeriod } from '../types';
import { computeXTotals } from '../utils/calculations';
import { fmtCurrency } from '../utils/format';
import { exportRevenueToExcel } from '../utils/excel';
import { HxCell } from './HxCell';

type RevKey = 'xRevEco' | 'xRevIns' | 'xRevState' | 'xRevKidney';

interface Props {
  month: MonthPeriod;
  readOnly?: boolean;
  onUpdatePair: (key: RevKey, idx: number, col: 0 | 1, val: string | number) => void;
  onAddPair: (key: RevKey) => void;
  onRemovePair: (key: RevKey, idx: number) => void;
  onNotify: (msg: string) => void;
}

export const RevenueView: React.FC<Props> = ({ month, readOnly = false, onUpdatePair, onAddPair, onRemovePair, onNotify }) => {
  const locked = month.locked || readOnly;
  const t = useMemo(() => computeXTotals(month), [month]);

  const blocks: Array<{ key: RevKey; title: string; label: string; total: number; fixed: boolean }> = [
    { key: 'xRevEco', title: 'إيرادات الاقتصادى', label: 'القسم', total: t.revEco, fixed: true },
    { key: 'xRevIns', title: 'إيرادات التأمين', label: 'أمر الدفع', total: t.revIns, fixed: false },
    { key: 'xRevState', title: 'إيرادات نفقة الدولة', label: 'أمر الدفع', total: t.revState, fixed: false },
    { key: 'xRevKidney', title: 'إيرادات تحاليل الكلى', label: 'أمر الدفع', total: t.revKidney, fixed: false },
  ];

  return (
    <div className="hx hx-onepage hx-rev">
      {blocks.map((b) => {
        const rows = month[b.key];
        const canEdit = !(locked || b.fixed);
        let printNo = 0;
        const empty = !rows.some((r) => Number(r[1]));
        return (
          <div className={empty ? 'sheet-card no-print' : 'sheet-card'} key={b.key}>
            <div className="sheet-card-head">
              <h2>{b.title}</h2>
              {canEdit && (
                <div className="head-btns no-print">
                  <button className="btn btn-p btn-sm" onClick={() => onAddPair(b.key)}>➕ إضافة صف</button>
                </div>
              )}
            </div>
            <table className="tbl">
              <thead>
                <tr>
                  <th style={{ width: 44 }}>م</th>
                  <th>{b.label}</th>
                  <th style={{ width: 190 }}>المبلغ (ج.م)</th>
                  <th className="no-print" style={{ width: 40 }} />
                </tr>
              </thead>
              <tbody>
                {rows.map((r, i) => (
                  <tr key={i} className={Number(r[1]) ? undefined : 'no-print'}>
                    <td style={{ textAlign: 'center' }}>
                      <span className="no-print">{i + 1}</span>
                      <span className="print-only">{Number(r[1]) ? ++printNo : ''}</span>
                    </td>
                    <td><HxCell type="text" value={r[0]} locked={locked} onChange={(v) => onUpdatePair(b.key, i, 0, v)} /></td>
                    <td><HxCell type="num" value={r[1]} locked={locked} onChange={(v) => onUpdatePair(b.key, i, 1, v)} /></td>
                    <td className="no-print">
                      {canEdit && <button className="btn-er" onClick={() => onRemovePair(b.key, i)}>✕</button>}
                    </td>
                  </tr>
                ))}
              </tbody>
              <tfoot>
                <tr>
                  <td colSpan={2}>الإجمالى</td>
                  <td className="num">{fmtCurrency(b.total)}</td>
                  <td className="no-print" />
                </tr>
              </tfoot>
            </table>
          </div>
        );
      })}

      <div className="sheet-card">
        <div className="sheet-card-head">
          <h2>صافى الإيراد وقابل للتوزيع — {month.label}</h2>
          <div className="head-btns no-print">
            <button
              className="btn btn-o btn-sm"
              onClick={() => {
                exportRevenueToExcel(month);
                onNotify('تم تصدير ملف Excel');
              }}
            >
              📤 Excel
            </button>
          </div>
        </div>
        <table className="tbl">
          <tbody>
            <tr><td style={{ textAlign: 'right' }}>إجمالى الإيرادات (الاقتصادى + التأمين + نفقة الدولة + تحاليل الكلى)</td><td className="num" style={{ width: 190 }}>{fmtCurrency(t.revAll)}</td></tr>
            <tr><td style={{ textAlign: 'right' }}>إجمالى المنصرف (من صفحة المنصرف)</td><td className="num">{fmtCurrency(t.expAll)}</td></tr>
            <tr className="x-net"><td style={{ textAlign: 'right' }}>صافى الإيراد وقابل للتوزيع</td><td className="num">{fmtCurrency(t.net)}</td></tr>
          </tbody>
        </table>
        <table className="tbl" style={{ marginTop: 14 }}>
          <thead>
            <tr><th>النسبة</th><th style={{ textAlign: 'right' }}>البند</th><th>المبلغ (ج.م)</th></tr>
          </thead>
          <tbody>
            {t.splits.map((sp) => (
              <tr key={sp.label}>
                <td style={{ textAlign: 'center', width: 80 }}>{sp.pct}%</td>
                <td style={{ textAlign: 'right' }}>{sp.label}</td>
                <td className="num" style={{ width: 190 }}>{fmtCurrency(sp.amount)}</td>
              </tr>
            ))}
          </tbody>
        </table>
        <div className="x-sign"><div>المختص</div><div>المدير المالى</div><div>المدير المالى والإدارى</div><div>يعتمد</div></div>
      </div>
    </div>
  );
};
