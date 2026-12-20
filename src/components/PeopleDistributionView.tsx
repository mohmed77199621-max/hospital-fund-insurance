import React, { useMemo, useState } from 'react';
import type { ClinicDeptRow, MonthPeriod, OfficialRow, PeopleDist, PersonRow } from '../types';
import { PEOPLE_ALL_COLS, PEOPLE_DAYS, PEOPLE_GENERAL_KEYS, PEOPLE_GROUPS } from '../data/seed';
import { computeXTotals, personRowTotal } from '../utils/calculations';
import { fmtNum, normNid } from '../utils/format';
import { downloadPeopleTemplate, exportPeopleToExcel } from '../utils/excel';
import { CommitInput } from './CommitInput';

interface Props {
  month: MonthPeriod;
  allMonths: MonthPeriod[];
  readOnly?: boolean;
  onAddPerson: (person: PersonRow) => void;
  onUpdatePersonVal: (personIdx: number, colKey: string, val: number) => void;
  onDeletePerson: (personIdx: number) => void;
  onUpdateOfficial: (idx: number, field: 'nid' | 'name' | 'amount', val: string | number) => void;
  onUpdatePeopleDist?: (updater: (pd: PeopleDist) => PeopleDist) => void;
  onNotify: (msg: string, isError?: boolean) => void;
}

const bd: React.CSSProperties = { border: '1px solid var(--b)' };
const poolOf = (pd: PeopleDist, k: string): number | null => {
  const v = (pd.pool as Record<string, unknown>)?.[k];
  return v === undefined || v === null || v === '' ? null : Number(v) || 0;
};

export const PeopleDistributionView: React.FC<Props> = ({
  month, allMonths, readOnly = false, onAddPerson, onUpdatePersonVal, onDeletePerson, onUpdateOfficial, onUpdatePeopleDist, onNotify,
}) => {
  const locked = month.locked || readOnly;
  const pd = month.peopleDist;
  const upd = (fn: (pd: PeopleDist) => PeopleDist) => onUpdatePeopleDist?.(fn);
  const [np, setNp] = useState({ nid: '', name: '', spec: '', dept: '' });

  const totals = useMemo(() => computeXTotals(month), [month]);
  const cap = Math.max(0, (totals.net * 50) / 100);
  const dist = (k: string) => pd.rows.reduce((s, r) => s + (Number(r.v?.[k]) || 0), 0);
  const generalDist = PEOPLE_GENERAL_KEYS.reduce((s, k) => s + dist(k), 0);
  const generalPools = PEOPLE_GENERAL_KEYS.reduce((s, k) => s + (poolOf(pd, k) || 0), 0);
  const left = cap - generalDist;
  const poolTotal = PEOPLE_ALL_COLS.reduce((s, c) => s + (poolOf(pd, c.k) || 0), 0);
  const grandDist = pd.rows.reduce((s, r) => s + personRowTotal(r.v), 0);
  const offTotal = pd.officials.reduce((s, o) => s + (Number(o.amount) || 0), 0);
  const deptNames = useMemo(() => Array.from(new Set(pd.rows.map((r) => String(r.dept || '').trim()).filter(Boolean))), [pd.rows]);

  const nidCount: Record<string, number> = {};
  pd.rows.forEach((r) => { const k = normNid(r.nid); if (k) nidCount[k] = (nidCount[k] || 0) + 1; });
  const dupTotal = Object.keys(nidCount).filter((k) => nidCount[k] > 1).length;

  /* قاعدة الأصل: لا يُحفظ مبلغ يجعل الموزَّع أو الأوعية أكبر من الوعاء العام */
  const check = (next: PeopleDist) => {
    const d = PEOPLE_GENERAL_KEYS.reduce((s, k) => s + next.rows.reduce((a, r) => a + (Number(r.v?.[k]) || 0), 0), 0);
    const p = PEOPLE_GENERAL_KEYS.reduce((s, k) => s + (poolOf(next, k) || 0), 0);
    return { d, p };
  };
  const worsened = (next: PeopleDist) => {
    const a = check(next), E = 0.005;
    return (a.d > cap + E && a.d > generalDist + E) || (a.p > cap + E && a.p > generalPools + E);
  };
  const reject = () => onNotify(`لم يُحفظ الرقم: لا يجوز أن يزيد الموزَّع أو القابل للتوزيع عن الوعاء العام (${fmtNum(cap)})`, true);

  const setCell = (i: number, k: string, value: string) => {
    const t = value.trim();
    const next: PeopleDist = { ...pd, rows: pd.rows.map((r, idx) => {
      if (idx !== i) return r;
      const v = { ...r.v };
      if (t === '') delete v[k]; else v[k] = parseFloat(t) || 0;
      return { ...r, v };
    }) };
    if (worsened(next)) return reject();
    onUpdatePersonVal(i, k, t === '' ? 0 : parseFloat(t) || 0);
  };
  const setPool = (which: 'pool' | 'groupPool', k: string, value: string) => {
    const t = value.trim();
    const m = { ...(pd[which] as Record<string, number>) };
    if (t === '') delete m[k]; else m[k] = parseFloat(t) || 0;
    const next = { ...pd, [which]: m } as PeopleDist;
    if (worsened(next)) return reject();
    upd(() => next);
  };
  const setPersonText = (i: number, field: 'nid' | 'name' | 'spec' | 'dept', value: string) =>
    upd((p) => ({ ...p, rows: p.rows.map((r, idx) => (idx === i ? { ...r, [field]: value } : r)) }));

  const handleNidBlur = () => {
    const key = normNid(np.nid);
    if (key.length < 10) return;
    for (let i = allMonths.length - 1; i >= 0; i--) {
      const hit = allMonths[i].peopleDist.rows.find((r) => normNid(r.nid) === key);
      if (hit) {
        setNp((s) => ({ nid: s.nid, name: s.name || hit.name, spec: s.spec || hit.spec, dept: s.dept || hit.dept }));
        onNotify('تم جلب بيانات الموظف من الشهور السابقة');
        break;
      }
    }
  };
  const addPerson = () => {
    if (!np.name.trim()) return onNotify('أدخل اسم الموظف أولاً', true);
    const k = normNid(np.nid);
    if (k && pd.rows.some((r) => normNid(r.nid) === k)) return onNotify('الرقم القومى مسجل بالفعل فى هذا الشهر', true);
    onAddPerson({ nid: np.nid.trim(), name: np.name.trim(), spec: np.spec.trim(), dept: np.dept.trim(), v: {} });
    setNp({ nid: '', name: '', spec: '', dept: '' });
    onNotify('تمت إضافة الموظف');
  };

  const txt = (r: PersonRow, i: number, field: 'nid' | 'name' | 'spec' | 'dept', ph: string, w: number) =>
    locked ? <td>{r[field]}</td> : (
      <td><CommitInput className="cell-input name-input" style={{ ...bd, minWidth: w }} placeholder={ph} value={r[field]} onCommit={(v) => setPersonText(i, field, v)} /></td>
    );

  const colCount = 5 + PEOPLE_ALL_COLS.length + 2;

  return (
    <div className="hx big-font">
      {!locked && (
        <div className="sheet-card no-print">
          <h2>إضافة موظف جديد</h2>
          <div className="entry-form-grid" style={{ marginTop: 14 }}>
            <div className="ef-field"><label>الرقم القومى</label>
              <input className="cell-input" style={{ ...bd, textAlign: 'center' }} inputMode="numeric" maxLength={14} placeholder="14 رقم" value={np.nid}
                onChange={(e) => setNp({ ...np, nid: e.target.value })} onBlur={handleNidBlur} onKeyDown={(e) => e.key === 'Enter' && addPerson()} /></div>
            <div className="ef-field"><label>الاسم *</label>
              <input className="cell-input name-input" style={bd} placeholder="اسم الموظف" value={np.name} onChange={(e) => setNp({ ...np, name: e.target.value })} onKeyDown={(e) => e.key === 'Enter' && addPerson()} /></div>
            <div className="ef-field"><label>التخصص</label>
              <input className="cell-input name-input" style={bd} placeholder="مثال: باطنة" value={np.spec} onChange={(e) => setNp({ ...np, spec: e.target.value })} onKeyDown={(e) => e.key === 'Enter' && addPerson()} /></div>
            <div className="ef-field"><label>القسم</label>
              <input className="cell-input name-input" list="pd-dept-list" style={bd} placeholder="مثال: الباطنة" value={np.dept} onChange={(e) => setNp({ ...np, dept: e.target.value })} onKeyDown={(e) => e.key === 'Enter' && addPerson()} /></div>
          </div>
          <div className="head-btns" style={{ marginTop: 6 }}>
            <button className="btn btn-p" onClick={addPerson}>➕ إضافة موظف</button>
            <button className="btn btn-o" onClick={downloadPeopleTemplate}>📄 تحميل نموذج الاستيراد</button>
          </div>
        </div>
      )}

      {/* كبار المسئولين */}
      <div className="sheet-card">
        <div style={{ textAlign: 'center', fontWeight: 900, color: 'var(--p)', lineHeight: 1.8, marginBottom: 6 }}>مديرية الشئون الصحية بسوهاج<br />مستشفى سوهاج العام</div>
        <div className="sheet-card-head" style={{ marginTop: 14 }}>
          <h2>كبار المسئولين — مقابل حضور جلسة مجلس الإدارة</h2>
          {!locked && <div className="head-btns no-print"><button className="btn btn-p btn-sm" onClick={() => upd((p) => ({ ...p, officials: [...p.officials, { role: '', nid: '', name: '', amount: 300, custom: true } as OfficialRow] }))}>➕ إضافة مسئول</button></div>}
        </div>
        <div style={{ overflowX: 'auto' }}>
          <table className="tbl bordered-tbl" style={{ maxWidth: 980 }}>
            <thead><tr><th style={{ width: 44 }}>م</th><th>الرقم القومى</th><th>الاسم</th><th>المنصب</th><th style={{ width: 190 }}>مقابل حضور جلسة مجلس الإدارة</th><th className="no-print" style={{ width: 40 }} /></tr></thead>
            <tbody>
              {pd.officials.map((o, i) => (
                <tr key={i}>
                  <td className="num">{i + 1}</td>
                  <td>{locked ? <span className="locked-cell">{o.nid}</span> : <CommitInput className="cell-input name-input" style={bd} placeholder="الرقم القومى" value={o.nid} onCommit={(v) => onUpdateOfficial(i, 'nid', v)} />}</td>
                  <td>{locked ? <span className="locked-cell">{o.name}</span> : <CommitInput className="cell-input name-input" style={bd} placeholder="الاسم" value={o.name} onCommit={(v) => onUpdateOfficial(i, 'name', v)} />}</td>
                  <td style={{ fontWeight: 800, background: '#fff9c4', color: '#142e2a' }}>
                    {o.custom && !locked
                      ? <CommitInput className="cell-input name-input" style={bd} placeholder="المنصب" value={o.role} onCommit={(v) => upd((p) => ({ ...p, officials: p.officials.map((x, k) => (k === i ? { ...x, role: v } : x)) }))} />
                      : o.role}
                  </td>
                  <td>{locked ? <span className="locked-cell">{fmtNum(Number(o.amount))}</span> : <CommitInput type="number" className="cell-input" style={{ ...bd, textAlign: 'center' }} value={o.amount} onCommit={(v) => onUpdateOfficial(i, 'amount', parseFloat(v) || 0)} />}</td>
                  <td className="no-print">{!locked && o.custom && <button className="btn-er" onClick={() => { if (window.confirm('حذف هذا المسئول من الجدول؟')) upd((p) => ({ ...p, officials: p.officials.filter((_, k) => k !== i) })); }}>✕</button>}</td>
                </tr>
              ))}
            </tbody>
            <tfoot><tr><td colSpan={4}>الإجمالى</td><td className="num">{fmtNum(offTotal)}</td><td className="no-print" /></tr></tfoot>
          </table>
        </div>
      </div>

      {/* المجموعة حسب العيادات */}
      <div className="sheet-card">
        <div className="sheet-card-head">
          <h2>المجموعة حسب العيادات</h2>
          {!locked && <div className="head-btns no-print"><button className="btn btn-p btn-sm" onClick={() => upd((p) => ({ ...p, clinicDepts: [...p.clinicDepts, { dept: '', days: {} } as ClinicDeptRow] }))}>➕ إضافة قسم</button></div>}
        </div>
        <datalist id="pd-dept-list">{deptNames.map((d) => <option key={d} value={d} />)}</datalist>
        <div style={{ overflowX: 'auto' }}>
          <table className="tbl bordered-tbl">
            <thead><tr><th style={{ width: 44 }}>م</th><th style={{ minWidth: 170 }}>القسم</th>{PEOPLE_DAYS.map(([k, l]) => <th key={k}>{l}</th>)}<th className="no-print" style={{ width: 40 }} /></tr></thead>
            <tbody>
              {pd.clinicDepts.length ? pd.clinicDepts.map((cd, i) => (
                <tr key={i}>
                  <td className="num">{i + 1}</td>
                  <td>{locked ? cd.dept : <CommitInput className="cell-input name-input" list="pd-dept-list" style={{ ...bd, minWidth: 160 }} placeholder="القسم" value={cd.dept} onCommit={(v) => upd((p) => ({ ...p, clinicDepts: p.clinicDepts.map((x, k) => (k === i ? { ...x, dept: v } : x)) }))} />}</td>
                  {PEOPLE_DAYS.map(([k]) => (
                    <td key={k}>{locked ? (cd.days?.[k] || '') : <CommitInput className="cell-input" style={{ ...bd, textAlign: 'center', minWidth: 90 }} value={cd.days?.[k] || ''} onCommit={(v) => upd((p) => ({ ...p, clinicDepts: p.clinicDepts.map((x, j) => (j === i ? { ...x, days: { ...x.days, [k]: v } } : x)) }))} />}</td>
                  ))}
                  <td className="no-print">{!locked && <button className="btn-er" onClick={() => { if (window.confirm('حذف هذا القسم من الجدول؟')) upd((p) => ({ ...p, clinicDepts: p.clinicDepts.filter((_, k) => k !== i) })); }}>✕</button>}</td>
                </tr>
              )) : <tr><td colSpan={PEOPLE_DAYS.length + 3} style={{ color: 'var(--tm)', fontWeight: 600 }}>لا توجد أقسام{locked ? '' : ' — اضغط "➕ إضافة قسم"'}</td></tr>}
            </tbody>
          </table>
        </div>
      </div>

      {/* توزيع المستحقات */}
      <div className="sheet-card">
        <div className="sheet-card-head">
          <h2>توزيع مستحقات صندوق تحسين الخدمة على الأشخاص</h2>
          <div className="head-btns no-print">
            {!locked && <button className="btn btn-p btn-sm" onClick={() => onAddPerson({ nid: '', name: '', spec: '', dept: '', v: {} })}>➕ إضافة شخص</button>}
            <button className="btn btn-ok btn-sm" onClick={() => { exportPeopleToExcel(month); onNotify('تم تصدير ملف Excel'); }}>⬇ تصدير إكسل</button>
          </div>
        </div>
        <div style={{ fontSize: '.72rem', fontWeight: 700, color: 'var(--tm)', marginBottom: 12, lineHeight: 1.7 }}>
          اكتب "الوعاء المتاح" لكل مجموعة (المعمل، الأشعة، ...) فى الخانة اللى فوق اسمها، ولكل عمود فى الصفوف اللى تحتها، بنفسك. بعدها اكتب نصيب كل شخص فى العمود المناسب، وصف "المتبقى" بيوضح الفرق بين الوعاء وما تم توزيعه (لو ظهر بالأحمر يبقى الموزَّع أكبر من الوعاء).
        </div>
        <div style={{ fontSize: '1.02rem', fontWeight: 800, lineHeight: 1.9, background: 'var(--hx-pool)', border: '1px solid #eccf9c', borderRadius: 9, padding: '9px 14px', marginBottom: 12 }}>
          الوعاء العام المتاح للتوزيع على العاملين: <b className="num" style={{ color: 'var(--a)' }}>{fmtNum(cap)}</b>
          &nbsp;|&nbsp; الموزَّع منه: <b className="num">{fmtNum(generalDist)}</b>
          &nbsp;|&nbsp; القابل للتوزيع (الأوعية المُدخلة): <b className="num">{fmtNum(generalPools)}</b>
          &nbsp;|&nbsp; المتبقى للتوزيع: <b className="num" style={left < -0.005 ? { color: 'var(--er)' } : undefined}>{fmtNum(left)}</b>
          <div style={{ fontSize: '.85em', fontWeight: 700, color: 'var(--tm)' }}>لا يُسمح بحفظ أى مبلغ يجعل الموزَّع أو القابل للتوزيع أكبر من هذا الوعاء.</div>
        </div>
        {dupTotal > 0 && (
          <div className="load-more-bar no-print" style={{ background: 'var(--hx-dup)', borderColor: 'var(--b)', marginBottom: 8 }}>
            <span>⚠ يوجد {dupTotal} رقم قومى مكرر فى هذا الشهر (الصفوف المظللة بالأحمر) — صحّح أو احذف الصف المكرر</span>
          </div>
        )}
        <div style={{ overflowX: 'auto' }}>
          <table className="tbl wide-log-tbl people-dist-tbl bordered-tbl">
            <thead>
              <tr className="pd-foot">
                <td colSpan={5}>الوعاء المتاح للمجموعة (إدخال يدوى)</td>
                {PEOPLE_GROUPS.map((g) => {
                  const gk = g.cols[0].k;
                  const gv = poolOf({ ...pd, pool: pd.groupPool } as PeopleDist, gk);
                  return (
                    <td key={g.key} colSpan={g.cols.length} className="pd-pool" style={{ textAlign: 'center' }}>
                      <div style={{ fontSize: '.6rem', fontWeight: 800, marginBottom: 3, whiteSpace: 'normal' }}>الوعاء المتاح: {g.title.split('—')[0].trim()}</div>
                      {locked ? <b className="num">{gv === null ? '' : fmtNum(gv)}</b>
                        : <CommitInput type="number" className="cell-input" style={{ ...bd, textAlign: 'center', maxWidth: 170, fontWeight: 900 }} value={gv ?? ''} onCommit={(v) => setPool('groupPool', gk, v)} />}
                    </td>
                  );
                })}
                <td className="no-print" colSpan={2} />
              </tr>
              <tr>
                <td colSpan={5} style={{ background: 'var(--s2)' }} />
                {PEOPLE_GROUPS.map((g) => <th key={g.key} colSpan={g.cols.length} style={{ background: g.color, color: '#fff' }}>{g.title}</th>)}
                <th /><th className="no-print" />
              </tr>
              <tr className="pd-foot">
                <td colSpan={5}>الوعاء المتاح لكل عمود (إدخال يدوى)</td>
                {PEOPLE_ALL_COLS.map((c) => {
                  const pv = poolOf(pd, c.k);
                  return locked ? <td key={c.k} className="num pd-pool">{pv === null ? '' : fmtNum(pv)}</td>
                    : <td key={c.k} className="pd-pool"><CommitInput type="number" className="cell-input" style={{ ...bd, textAlign: 'center', minWidth: 84, fontWeight: 900 }} value={pv ?? ''} onCommit={(v) => setPool('pool', c.k, v)} /></td>;
                })}
                <td className="num">{fmtNum(poolTotal)}</td><td className="no-print" />
              </tr>
              <tr className="pd-foot">
                <td colSpan={5}>الموزَّع فعلًا ({pd.rows.length} شخص)</td>
                {PEOPLE_ALL_COLS.map((c) => <td key={c.k} className="num">{fmtNum(dist(c.k))}</td>)}
                <td className="num">{fmtNum(grandDist)}</td><td className="no-print" />
              </tr>
              <tr className="pd-foot">
                <td colSpan={5}>المتبقى غير الموزَّع</td>
                {PEOPLE_ALL_COLS.map((c) => {
                  const pv = poolOf(pd, c.k);
                  if (pv === null) return <td key={c.k} className="num" />;
                  const rem = pv - dist(c.k);
                  return <td key={c.k} className="num" style={rem < -0.005 ? { color: 'var(--er)', fontWeight: 900 } : undefined}>{fmtNum(rem)}</td>;
                })}
                <td className="num">{fmtNum(poolTotal - grandDist)}</td><td className="no-print" />
              </tr>
              <tr>
                <th style={{ width: 40 }}>م</th>
                {['الرقم القومى', 'الاسم', 'التخصص', 'القسم'].map((h) => <th key={h} style={{ background: '#fff59d', color: '#0b3d3a' }}>{h}</th>)}
                {PEOPLE_GROUPS.map((g) => g.cols.map((c) => <th key={c.k} style={{ background: g.color, color: '#fff', minWidth: 96, whiteSpace: 'normal', fontSize: '.62rem' }}>{c.label}</th>))}
                <th>إجمالى الشخص</th><th className="no-print" />
              </tr>
            </thead>
            <tbody>
              {pd.rows.length ? pd.rows.map((r, i) => {
                const isDup = (nidCount[normNid(r.nid)] || 0) > 1;
                return (
                  <tr key={i} style={isDup ? { background: 'var(--hx-dup)' } : undefined} title={isDup ? 'رقم قومى مكرر' : undefined}>
                    <td className="num">{i + 1}</td>
                    {txt(r, i, 'nid', 'الرقم القومى', 130)}
                    {txt(r, i, 'name', 'الاسم', 160)}
                    {txt(r, i, 'spec', 'التخصص', 100)}
                    {txt(r, i, 'dept', 'القسم', 100)}
                    {PEOPLE_GROUPS.map((g) => g.cols.map((c) => {
                      const val = Number(r.v?.[c.k]) || 0;
                      return locked ? <td key={c.k} className="num">{val ? fmtNum(val) : ''}</td>
                        : <td key={c.k}><CommitInput type="number" className="cell-input" style={{ ...bd, textAlign: 'center', minWidth: 84 }} value={val || ''} onCommit={(v) => setCell(i, c.k, v)} /></td>;
                    }))}
                    <td className="num" style={{ fontWeight: 900, color: 'var(--a)' }}>{fmtNum(personRowTotal(r.v))}</td>
                    <td className="no-print">{!locked && <button className="btn-er" onClick={() => onDeletePerson(i)}>✕</button>}</td>
                  </tr>
                );
              }) : <tr><td colSpan={colCount} style={{ color: 'var(--tm)', fontWeight: 600 }}>لا توجد بيانات بعد{locked ? '' : ' — اضغط "➕ إضافة شخص"'}</td></tr>}
            </tbody>
          </table>
        </div>
      </div>

      <div className="sheet-card">
        <div className="sign-row no-print">
          {['أمين الصندوق', 'المدير المالى', 'المدير المالى والإدارى', 'يعتمد'].map((t) => <div className="sign-item" key={t}>{t}<span>...............</span></div>)}
        </div>
      </div>
    </div>
  );
};
