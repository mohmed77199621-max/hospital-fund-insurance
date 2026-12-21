export const fmtCurrency = (n: number | null | undefined): string => {
  if (n === null || n === undefined || Number.isNaN(n)) return '—';
  return (
    Number(n).toLocaleString('en-US', {
      maximumFractionDigits: 2,
      minimumFractionDigits: 0,
    }) + ' ج.م'
  );
};

export const fmtNum = (n: number | null | undefined): string => {
  if (n === null || n === undefined || Number.isNaN(n)) return '0';
  return Number(n).toLocaleString('en-US', { maximumFractionDigits: 3 });
};

export const todayIso = (): string => {
  const d = new Date();
  const p = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`;
};

export const uid = (prefix = 'm'): string =>
  `${prefix}${Date.now().toString(36)}${Math.floor(Math.random() * 1000).toString(36)}`;

export const numOf = (v: string | number | null | undefined): number =>
  parseInt(String(v ?? '').replace(/\D/g, ''), 10) || 0;

export const incrementReceiptNo = (val: string | number | null | undefined): string => {
  const s = String(val ?? '').trim();
  const m = s.match(/(\d+)$/);
  if (!m) return s;
  const numPart = m[1];
  const prefix = s.slice(0, s.length - numPart.length);
  const next = (parseInt(numPart, 10) + 1).toString().padStart(numPart.length, '0');
  return prefix + next;
};

export const AR_MONTH_NAMES = [
  'يناير',
  'فبراير',
  'مارس',
  'أبريل',
  'مايو',
  'يونيو',
  'يوليو',
  'أغسطس',
  'سبتمبر',
  'أكتوبر',
  'نوفمبر',
  'ديسمبر',
];

export const normAr = (x: string | number | null | undefined): string =>
  String(x ?? '')
    .replace(/[٠-٩]/g, (d) => String('٠١٢٣٤٥٦٧٨٩'.indexOf(d)))
    .replace(/[أإآ]/g, 'ا')
    .replace(/ى/g, 'ي')
    .replace(/ة/g, 'ه')
    .replace(/[\u064B-\u065F\u0640]/g, '');

export const normNid = (x: string | number | null | undefined): string =>
  String(x ?? '')
    .replace(/[٠-٩]/g, (d) => String('٠١٢٣٤٥٦٧٨٩'.indexOf(d)))
    .replace(/\D/g, '');

export const monthLabelToPeriods = (label: string): Array<{ n: number; y: number | null }> => {
  const t = normAr(label);
  const defs: Array<[number, string]> = [
    [1, 'يناير'],
    [2, 'فبراير'],
    [3, 'مارس'],
    [4, 'ابريل'],
    [5, 'ماي'],
    [6, 'يوني'],
    [7, 'يولي'],
    [8, 'اغسطس'],
    [9, 'سبتمبر'],
    [10, 'اكتوبر'],
    [11, 'نوفمبر'],
    [12, 'ديسمبر'],
  ];
  const found: Array<{ n: number; pos: number }> = [];
  defs.forEach(([n, nm]) => {
    let i = t.indexOf(nm);
    while (i >= 0) {
      found.push({ n, pos: i });
      i = t.indexOf(nm, i + 1);
    }
  });
  const years: Array<{ y: number; pos: number }> = [];
  const re = /\d{4}/g;
  let mt: RegExpExecArray | null;
  while ((mt = re.exec(t))) {
    years.push({ y: Number(mt[0]), pos: mt.index });
  }
  const out: Array<{ n: number; y: number | null }> = [];
  found
    .sort((p, q) => p.pos - q.pos)
    .forEach((f) => {
      const after = years.find((y) => y.pos > f.pos);
      const y = after ? after.y : years.length ? years[years.length - 1].y : null;
      if (!out.some((o) => o.n === f.n && o.y === y)) out.push({ n: f.n, y });
    });
  return out;
};

export const parseDateYM = (x: string | null | undefined): { y: number; n: number } | null => {
  const t = normAr(x).trim();
  if (!t) return null;
  let a = t.match(/(\d{4})[-/.](\d{1,2})[-/.](\d{1,2})/);
  if (a) return { y: Number(a[1]), n: Number(a[2]) };
  a = t.match(/(\d{1,2})[-/.](\d{1,2})[-/.](\d{4})/);
  if (a) return { y: Number(a[3]), n: Number(a[2]) };
  return null;
};

export const sanitizeFilename = (name: string): string =>
  String(name || '').replace(/[\\/:*?"<>|]/g, '-').trim();
