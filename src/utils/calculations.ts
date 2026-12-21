import type {
  Booklet,
  Journal,
  MonthPeriod,
  PairRow,
  ReceiptRow,
  SupplyRow,
  TreasuryRow,
} from '../types';
import { X_SPLITS } from '../data/seed';
import { monthLabelToPeriods, numOf, parseDateYM } from './format';

export const sumPair = (rows: PairRow[] | undefined): number =>
  (rows || []).reduce((s, r) => s + (Number(r[1]) || 0), 0);

export const computeXTotals = (m: MonthPeriod) => {
  const expEco = sumPair(m.xExpEcoExt) + sumPair(m.xExpEcoInt);
  const expIns = sumPair(m.xExpInsExt) + sumPair(m.xExpInsInt);
  const expState = sumPair(m.xExpStateInt);
  const expKidney = sumPair(m.xExpKidney);
  const revEco = sumPair(m.xRevEco);
  const revIns = sumPair(m.xRevIns);
  const revState = sumPair(m.xRevState);
  const revKidney = sumPair(m.xRevKidney);
  const revAll = revEco + revIns + revState + revKidney;
  const expAll = expEco + expIns + expState + expKidney;
  const net = revAll - expAll;
  const splits = X_SPLITS.map(([pct, label]) => ({
    pct,
    label,
    amount: (net * pct) / 100,
  }));
  return {
    expEco,
    expIns,
    expState,
    expKidney,
    expAll,
    revEco,
    revIns,
    revState,
    revKidney,
    revAll,
    net,
    splits,
  };
};

export const treasuryRowTotal = (r: TreasuryRow): number =>
  (Number(r.clinics) || 0) +
  (Number(r.visit) || 0) +
  (Number(r.econ) || 0) +
  (Number(r.deficit) || 0) +
  (Number(r.martyrs) || 0) +
  (Number(r.companion) || 0) +
  (Number(r.decisions) || 0);

export const xBankRowsFor = (m: MonthPeriod, treasuryRows: TreasuryRow[]) => {
  const periods = monthLabelToPeriods(m.label);
  let noDate = 0;
  const rows = treasuryRows.filter((r) => {
    const d = parseDateYM(r.bankDate);
    if (!d) {
      noDate += 1;
      return false;
    }
    return periods.some((p) => p.n === d.n && (p.y === null || p.y === d.y));
  });
  return { rows, periods, noDate };
};

export const computeBankSummary = (rows: TreasuryRow[]) => {
  const empty = () => ({
    clinics: 0,
    visit: 0,
    econ: 0,
    deficit: 0,
    martyrs: 0,
    companion: 0,
    decisions: 0,
    total: 0,
    count: 0,
  });
  const morning = empty();
  const evening = empty();

  rows.forEach((r) => {
    const target = r.period.includes('مسائ') ? evening : r.period.includes('صباح') ? morning : null;
    if (!target) return;
    target.clinics += Number(r.clinics) || 0;
    target.visit += Number(r.visit) || 0;
    target.econ += Number(r.econ) || 0;
    target.deficit += Number(r.deficit) || 0;
    target.martyrs += Number(r.martyrs) || 0;
    target.companion += Number(r.companion) || 0;
    target.decisions += Number(r.decisions) || 0;
    target.total += treasuryRowTotal(r);
    target.count += 1;
  });

  const total = {
    clinics: morning.clinics + evening.clinics,
    visit: morning.visit + evening.visit,
    econ: morning.econ + evening.econ,
    deficit: morning.deficit + evening.deficit,
    martyrs: morning.martyrs + evening.martyrs,
    companion: morning.companion + evening.companion,
    decisions: morning.decisions + evening.decisions,
    total: morning.total + evening.total,
    count: morning.count + evening.count,
  };

  return { morning, evening, total };
};

export const getBookletStatus = (bk: Booklet | undefined): { ok: boolean; reason?: 'none' | 'finished' } => {
  if (!bk || !bk.start || !bk.end) return { ok: false, reason: 'none' };
  if (numOf(bk.current) > numOf(bk.end)) return { ok: false, reason: 'finished' };
  return { ok: true };
};

export const receiptRowTotal = (row: ReceiptRow): number =>
  row.void ? 0 : row.svc.reduce((s, v) => s + (Number(v) || 0), 0);

export const computeReceiptSummary = (m: MonthPeriod) => {
  const sumRows = (rows: ReceiptRow[]) =>
    rows.filter((r) => !r.void).reduce((s, r) => s + receiptRowTotal(r), 0);
  const totalMorning = sumRows(m.receiptLogMorning);
  const totalEvening = sumRows(m.receiptLogEvening);
  return {
    totalBoth: totalMorning + totalEvening,
    totalMorning,
    totalEvening,
    countMorning: m.receiptLogMorning.filter((r) => !r.void).length,
    countEvening: m.receiptLogEvening.filter((r) => !r.void).length,
    voidMorning: m.receiptLogMorning.filter((r) => r.void).length,
    voidEvening: m.receiptLogEvening.filter((r) => r.void).length,
  };
};

export const recomputeSupplyFromLogs = (m: MonthPeriod, services: string[]): SupplyRow[] => {
  const next: SupplyRow[] = m.supply.map((r) => [r[0], r[1], r[2], r[3], r[4]]);
  services.forEach((name, idx) => {
    const mc = m.receiptLogMorning.filter((r) => !r.void && (Number(r.svc[idx]) || 0) > 0).length;
    const ec = m.receiptLogEvening.filter((r) => !r.void && (Number(r.svc[idx]) || 0) > 0).length;
    if (mc === 0 && ec === 0) return;
    const ma = m.receiptLogMorning
      .filter((r) => !r.void)
      .reduce((s, r) => s + (Number(r.svc[idx]) || 0), 0);
    const ea = m.receiptLogEvening
      .filter((r) => !r.void)
      .reduce((s, r) => s + (Number(r.svc[idx]) || 0), 0);
    const ri = next.findIndex((r) => r[0] === name);
    if (ri > -1) next[ri] = [name, ma, ea, mc, ec];
    else next.push([name, ma, ea, mc, ec]);
  });
  return next;
};

export const supplyAfterMartyrs = (rows: SupplyRow[]): number => {
  const totalReceipts = rows.reduce((s, r) => s + (Number(r[3]) || 0) + (Number(r[4]) || 0), 0);
  const martyrs = rows.find((r) => r[0].includes('شهداء'));
  const mCount = martyrs ? (Number(martyrs[3]) || 0) + (Number(martyrs[4]) || 0) : 0;
  return totalReceipts - mCount;
};

export const personRowTotal = (v: Record<string, number> | undefined): number =>
  Object.values(v || {}).reduce((s, n) => s + (Number(n) || 0), 0);

/** مبلغ اليومية = مجموع إيصالات (غير الملغاة) التى يقع رقمها فى أى دفتر من دفاتر اليومية. */
export const journalAmount = (rows: ReceiptRow[], j: Journal): number => {
  const ranges = j.booklets
    .map((b) => [numOf(b.start), numOf(b.end)] as const)
    .filter(([a, b]) => a > 0 && b >= a);
  return rows.reduce((s, r) => {
    if (r.void) return s;
    const n = numOf(r.receiptNo);
    return ranges.some(([a, b]) => n >= a && n <= b) ? s + receiptRowTotal(r) : s;
  }, 0);
};
