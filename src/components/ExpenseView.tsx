import React, { useMemo } from 'react';
import type { MonthPeriod } from '../types';
import { computeXTotals } from '../utils/calculations';
import { fmtCurrency } from '../utils/format';
import { HxCell } from './HxCell';

type ExpKey = 'xExpEcoExt' | 'xExpEcoInt' | 'xExpInsExt' | 'xExpInsInt' | 'xExpStateInt' | 'xExpKidney';

interface Props {
  month: MonthPeriod;
  readOnly?: boolean;
  onUpdatePair: (key: ExpKey, idx: number, col: 0 | 1, val: string | number) => void;
  onAddPair: (key: ExpKey) => void;
  onRemovePair: (key: ExpKey, idx: number) => void;
}

export const ExpenseView: React.FC<Props> = ({ month, readOnly = false, onUpdatePair, onAddPair, onRemovePair }) => {
  const locked = month.locked || readOnly;
  const t = useMemo(() => computeXTotals(month), [month]);

  const blocks: Array<{ title: string; total: number; groups: Array<{ type: string; key: ExpKey }> }> = [
    { title: 'منصرف الاقتصادى', total: t.expEco, groups: [{ type: 'خارجى', key: 'xExpEcoExt' }, { type: 'داخلى', key: 'xExpEcoInt' }] },
    { title: 'منصرف التأمين', total: t.expIns, groups: [{ type: 'خارجى', key: 'xExpInsExt' }, { type: 'داخلى', key: 'xExpInsInt' }] },
    { title: 'منصرف نفقة الدولة', total: t.expState, groups: [{ type: 'داخلى', key: 'xExpStateInt' }] },
    { title: 'منصرف تحاليل الكلى (مستلزمات التحاليل)', total: t.expKidney, groups: [{ type: 'داخلى', key: 'xExpKidney' }] },
  ];

  return (
    <div className="hx hx-onepage hx-exp">
      <div className="x-note">بيان بإجمالى المنصرف عن شهر <b>{month.label}</b></div>
      {blocks.map((b) => {
        let n = 0;
        let printNo = 0;
        const empty = !b.groups.some((g) => month[g.key].some((r) => Number(r[1])));
        return (
          <div className={empty ? 'sheet-card no-print' : 'sheet-card'} key={b.title}>
            <div className="sheet-card-head"><h2>{b.title}</h2></div>
            <table className="tbl">
              <thead>
                <tr>
                  <th style={{ width: 70 }}>النوع</th>
                  <th style={{ width: 44 }}>م</th>
                  <th>القسم</th>
                  <th style={{ width: 170 }}>المبلغ (ج.م)</th>
                  <th className="no-print" style={{ width: 40 }} />
                </tr>
              </thead>
              <tbody>
                {b.groups.map((g) => {
                  const rows = month[g.key];
                  const printRows = rows.filter((r) => Number(r[1])).length;
                  const firstPrinted = rows.findIndex((r) => Number(r[1]));
                  return (
                    <React.Fragment key={g.key}>
                      {rows.map((r, i) => {
                        n += 1;
                        return (
                          <tr key={i} className={Number(r[1]) ? undefined : 'no-print'}>
                            {i === 0 && <td rowSpan={rows.length} className="xtype no-print">{g.type}</td>}
                            {i === firstPrinted && <td rowSpan={printRows} className="xtype print-only">{g.type}</td>}
                            <td style={{ textAlign: 'center' }}>
                              <span className="no-print">{n}</span>
                              <span className="print-only">{Number(r[1]) ? ++printNo : ''}</span>
                            </td>
                            <td><HxCell type="text" value={r[0]} locked={locked} onChange={(v) => onUpdatePair(g.key, i, 0, v)} /></td>
                            <td><HxCell type="num" value={r[1]} locked={locked} onChange={(v) => onUpdatePair(g.key, i, 1, v)} /></td>
                            <td className="no-print">
                              {!locked && <button className="btn-er" onClick={() => onRemovePair(g.key, i)}>✕</button>}
                            </td>
                          </tr>
                        );
                      })}
                      {!rows.length && (
                        <tr className="no-print">
                          <td className="xtype">{g.type}</td>
                          <td colSpan={4} style={{ color: 'var(--tm)', fontWeight: 600 }}>لا توجد بنود</td>
                        </tr>
                      )}
                      {!locked && (
                        <tr className="no-print">
                          <td />
                          <td colSpan={4} style={{ textAlign: 'right' }}>
                            <button className="btn btn-o btn-sm" onClick={() => onAddPair(g.key)}>➕ إضافة بند ({g.type})</button>
                          </td>
                        </tr>
                      )}
                    </React.Fragment>
                  );
                })}
              </tbody>
              <tfoot>
                <tr>
                  <td colSpan={3}>الإجمالى</td>
                  <td className="num">{fmtCurrency(b.total)}</td>
                  <td className="no-print" />
                </tr>
              </tfoot>
            </table>
          </div>
        );
      })}
      <div className="sheet-card">
        <table className="tbl">
          <tfoot>
            <tr className="x-net">
              <td>إجمالى المنصرف (الاقتصادى + التأمين + نفقة الدولة + تحاليل الكلى)</td>
              <td className="num" style={{ width: 190 }}>{fmtCurrency(t.expAll)}</td>
            </tr>
          </tfoot>
        </table>
        <div className="x-sign"><div>المختص</div><div>مدير الشئون المالية</div><div>يعتمد</div></div>
      </div>
    </div>
  );
};
