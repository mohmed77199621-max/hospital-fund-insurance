import type {
  AppState,
  AppUser,
  DaftarRow,
  DeptDist,
  MonthPeriod,
  PairRow,
  PeopleDist,
  SupplyRow,
  TreasuryRow,
} from '../types';

export const X_EXP_ECO_EXT = [
  'المعمل',
  'الاشعة',
  'محاليل اطفال',
  'التعقيم',
  'الاسنان',
  'مخزن المستلزمات',
  'المطبوعات',
  'عيادة ايكو اطفال',
  'العلاج الطبيعى',
  'رسم العصب',
  'عيادة الايكو',
  'الاشعة التلفزيونية',
  'تحاليل بنك دم',
  'نسبة 80% قرار',
  'شهداء',
  'سموم',
  'اكياس دم',
  'غسيل',
  'استرداد',
];

export const X_EXP_INT = [
  'اكسجين',
  'الادوية',
  'مخزن المستلزمات',
  'اشعة',
  'تحاليل',
  'منصرف بنك الدم',
];

export const X_EXP_INS_EXT = [
  'اشعة رنين',
  'اشعة مقطعية',
  'اشعة ايكو كبار',
  'اشعة ايكو اطفال',
  'جلدية اشعة فوق بنفسجية',
  'علاج طبيعي',
];

export const X_REV_ECO = [
  'عيادة صباحي',
  'عيادة مسائي',
  'زيارة مريض',
  'اقتصادي صباحي',
  'اقتصادي مسائي',
  'ايرادات محولة من 33.ع ح ايرادات الداخلي',
];

export const X_SPLITS: Array<[number, string]> = [
  [50, 'للأطباء والعاملين بالمستشفى'],
  [37, 'نفقات التشغيل المختلفة بالمستشفى'],
  [7, 'لدعم صندوق تحسين الخدمة بالمديرية'],
  [2, 'لدعم صندوق تحسين بديوان عام وزارة الصحة والسكان'],
  [2, 'لمديرية الشئون الصحية لدعم الدراسات العليا'],
  [2, 'لدعم مشروعات بمراجعة قطاع الصحة والسكان'],
];

export const PEOPLE_OFFICIALS_DEFAULT = [
  'مدير المستشفى',
  'وكيل المستشفى',
  'رئيس الهيئة الطبية',
  'مدير الصيدلة',
  'المدير المالى والإدارى',
  'رئيس هيئة التمريض',
  'أحد الشخصيات العامة',
];

export const PEOPLE_DAYS: Array<[string, string]> = [
  ['sat', 'السبت'],
  ['sun', 'الأحد'],
  ['mon', 'الاثنين'],
  ['tue', 'الثلاثاء'],
  ['wed', 'الأربعاء'],
  ['thu', 'الخميس'],
];

export const PEOPLE_GROUPS = [
  {
    key: 'lab',
    title: 'المعمل — 10% من الصافى',
    color: '#c94a44',
    cols: [
      { k: 'lab_doc', label: '5% أطباء' },
      { k: 'lab_tech', label: '3% فنيين' },
      { k: 'lab_nurse', label: '2% تمريض' },
    ],
  },
  {
    key: 'radiology',
    title: 'الأشعة — 10% من الصافى',
    color: '#2e8f58',
    cols: [
      { k: 'rad_doc', label: '6% أطباء' },
      { k: 'rad_tech', label: '3% فنيين' },
      { k: 'rad_nurse', label: '1% تمريض' },
      { k: 'us_cons', label: 'استشارى الأشعة (موجات 25%)' },
    ],
  },
  {
    key: 'surgery',
    title: 'الجراحة والتخدير',
    color: '#4a5f69',
    cols: [
      { k: 'sur_cons', label: 'استشارى جراح 50%' },
      { k: 'sur_spec', label: 'أخصائى جراح 25%' },
      { k: 'sur_asst', label: 'مساعد جراح 10%' },
      { k: 'an_cons', label: 'استشارى تخدير 50%' },
      { k: 'an_spec', label: 'أخصائى تخدير 25%' },
    ],
  },
  {
    key: 'icu',
    title: 'الرعاية المركزة',
    color: '#6b3a94',
    cols: [
      { k: 'icu_neuro', label: 'عناية مخ واعصاب' },
      { k: 'icu_med', label: 'عناية مركزة باطنة' },
      { k: 'icu_heart', label: 'عناية قلب' },
      { k: 'icu_icu', label: 'عناية مركزة ICU' },
      { k: 'icu_burn', label: 'عناية حروق' },
      { k: 'icu_peds', label: 'عناية مركزة أطفال' },
      { k: 'icu_hup', label: 'عناية Hup' },
    ],
  },
  {
    key: 'clinicsMorning',
    title: 'عيادات صباحى',
    color: '#c96a21',
    cols: [
      { k: 'cl_m_doc', label: '50% أطباء' },
      { k: 'cl_m_nurse', label: '25% تمريض' },
    ],
  },
  {
    key: 'clinicsEvening',
    title: 'عيادات مسائى',
    color: '#b84722',
    cols: [
      { k: 'cl_e_doc', label: '50% أطباء' },
      { k: 'cl_e_nurse', label: '25% تمريض' },
    ],
  },
  {
    key: 'special',
    title: 'توزيعات إضافية',
    color: '#1b7a72',
    cols: [
      { k: 'x_drug', label: '5% أدوية نفقة الدولة' },
      { k: 'x_kidney', label: 'توزيعة الكلى' },
      { k: 'x_medsup', label: 'الإشراف الطبى' },
      { k: 'x_nursup', label: 'إشراف التمريض' },
    ],
  },
  {
    key: 'general',
    title: 'المتبقى — الوعاء العام',
    color: '#1f6499',
    cols: [
      { k: 'g_mgr', label: 'مدير المستشفى 2%' },
      { k: 'g_dep', label: 'وكيل ونواب المدير 1%' },
      { k: 'g_heads', label: 'رؤساء الأقسام والمديرين 2%' },
      { k: 'g_doc', label: 'الأطباء والصيادلة والأسنان 42%' },
      { k: 'g_nurse', label: 'هيئة التمريض 34%' },
      { k: 'g_admin', label: 'إداريين وفنيين وعمال 15%' },
      { k: 'g_inf', label: 'مكافحة عدوى وترصد 2%' },
      { k: 'g_bonus', label: 'مكافآت جهود غير عادية 2%' },
    ],
  },
];

export const PEOPLE_ALL_COLS = PEOPLE_GROUPS.flatMap((g) => g.cols);
export const PEOPLE_GENERAL_KEYS = PEOPLE_GROUPS[PEOPLE_GROUPS.length - 1].cols.map((c) => c.k);

export const defaultDeptDist = (): DeptDist => ({
  lab: { income: 0, supplies: 0, maintenance: 0 },
  radiology: { income: 0, supplies: 0, maintenance: 0 },
  surgery: { income: 0 },
  icu: { income: 0, drugs: 0, supplies: 0 },
  clinicsMorning: { income: 0 },
  clinicsEvening: { income: 0 },
  ultrasound: { income: 0, supplies: 0 },
  clinicsBooks: { expense: 0 },
});

export const defaultPeopleDist = (): PeopleDist => ({
  officials: PEOPLE_OFFICIALS_DEFAULT.map((role) => ({ role, nid: '', name: '', amount: 300 })),
  clinicDepts: [{ dept: '', days: {} }],
  rows: [],
  pool: {},
  groupPool: {},
});

export const SUPPLY_SEED_P4: SupplyRow[] = [
  ['اشعة عادية', 154600, 167470, 3180, 3063],
  ['اشعة تليفزيونية', 59475, 70120, 634, 781],
  ['اشعة مقطعية', 78987, 260435, 298, 974],
  ['اشعة حج', 9860, 1595, 68, 11],
  ['رنين', 81625, 51650, 142, 93],
  ['معمل', 144390, 159010, 2025, 1425],
  ['معمل حج', 13600, 2200, 68, 11],
  ['كيس دم', 3380, 24530, 12, 83],
  ['تحاليل بنك دم', 1115, 11355, 16, 126],
  ['اشعة ايكو', 28000, 3600, 140, 18],
  ['ايكو حج', 13600, 2200, 68, 11],
  ['خدمات حج', 44540, 7205, 68, 11],
  ['ايكو اطفال', 9020, 1000, 36, 4],
  ['غيار حروق', 75, 0, 3, 0],
  ['كشك عظام', 18932, 68670, 414, 1014],
  ['جراحة', 12265, 21325, 426, 384],
  ['استقبال اطفال', 10725, 56275, 143, 751],
  ['استقبال كبار', 6775, 25415, 271, 1049],
  ['رسم قلب', 5850, 0, 234, 0],
  ['سمعيات', 12420, 780, 95, 6],
  ['تخاطب', 565, 0, 19, 0],
  ['اسنان', 31130, 1450, 391, 21],
  ['انف واذن', 5010, 170, 150, 5],
  ['مسالك', 450, 90, 10, 2],
  ['جلدية/فوق البنفسجية', 4340, 75, 69, 3],
  ['رسم عصب', 0, 0, 0, 0],
  ['علاج طبيعي', 25750, 950, 284, 14],
  ['رسم كشف', 5400, 360, 135, 9],
  ['خطاب', 14775, 4125, 591, 165],
  ['شهداء', 55415, 52055, 11083, 10411],
  ['رباعية الابعاد', 2280, 4180, 6, 11],
  ['اشعة نسا', 6800, 400, 170, 10],
  ['عمليات', 28445, 88789, 60, 88],
  ['جهاز C.arm', 600, 300, 2, 1],
  ['سموم', 220, 0, 2, 0],
  ['قرارات', 12020, 2550, 1202, 255],
  ['إيجار بوفية', 0, 0, 0, 0],
  ['مرافق', 0, 4235, 0, 121],
  ['نيابة', 17495, 5770, 24, 8],
  ['غسيل كلى', 0, 0, 0, 0],
  ['عنايات', 0, 1100, 0, 2],
  ['تأمين', 0, 0, 0, 0],
];

export const DEFAULT_SERVICES: string[] = SUPPLY_SEED_P4.map((r) => r[0]);

const makeBlankPairs = (names: string[]): PairRow[] => names.map((n) => [n, 0]);

export const createEmptyMonth = (id: string, label: string): MonthPeriod => ({
  id,
  label,
  locked: false,
  income: [],
  expense: [],
  deduct15: false,
  distRows: [],
  supply: SUPPLY_SEED_P4.map((r) => [r[0], 0, 0, 0, 0]),
  daftar: [],
  deptExpense: [],
  xExpEcoExt: makeBlankPairs(X_EXP_ECO_EXT),
  xExpEcoInt: makeBlankPairs(X_EXP_INT),
  xExpInsExt: makeBlankPairs(X_EXP_INS_EXT),
  xExpInsInt: makeBlankPairs(X_EXP_INT),
  xExpStateInt: makeBlankPairs(X_EXP_INT),
  xExpKidney: [['مستلزمات التحاليل', 0]],
  xRevEco: makeBlankPairs(X_REV_ECO),
  xRevIns: [1, 2, 3, 4, 5].map(() => ['', 0]),
  xRevState: [1, 2, 3, 4, 5].map(() => ['', 0]),
  xRevKidney: [1, 2, 3, 4, 5].map(() => ['', 0]),
  receiptLogMorning: [],
  receiptLogEvening: [],
  booklet: {
    morning: { start: null, end: null, current: null },
    evening: { start: null, end: null, current: null },
  },
  lastGroup: '',
  deptDist: defaultDeptDist(),
  peopleDist: defaultPeopleDist(),
});

const SEED_PERIODS: Array<{
  id: string;
  label: string;
  income: PairRow[];
  expense: PairRow[];
  pct15: boolean;
  dist: PairRow[];
}> = [
  {
    id: 'p1',
    label: 'سبتمبر واكتوبر 2024',
    income: [
      ['عيادة صباحى', 435000],
      ['عيادة مسائي', 337500],
      ['زيارة', 56100],
      ['اقتصادى صباحى', 1624530],
      ['اقتصادى مسائي', 1643817.35],
    ],
    expense: [
      ['كيماويات المعمل', 36059.71],
      ['افلام اشعة', 291616.5],
      ['جيلى كلار', 3049.76],
      ['بكر رسم قلب', 5407.3],
      ['مستلزمات محاليل', 26173.27],
      ['شهداء', 9550],
      ['نسبة 80% قرار', 23408],
      ['اكياس الدم', 94035],
      ['تحاليل بنك الدم', 29560.65],
      ['مستلزمات اسنان', 19748.18],
      ['التعقيم', 107780.69],
      ['السموم', 6270],
      ['غسيل كلى', 1650],
      ['مطبوعات', 91830.98],
    ],
    pct15: true,
    dist: [
      ['50% للأطباء والعاملين بالمستشفى', 50],
      ['37% نفقات التشغيل المختلف بالمستشفى', 37],
      ['7% لدعم صندوق تحسين الخدمة بالمديرية', 7],
      ['2% لدعم صندوق تحسين بديوان عام وزارة الصحة والسكان', 2],
      ['2% لمديرية الشئون الصحية لدعم الدراسات العليا', 2],
      ['2% لدعم مشروعات بمراجعة قطاع الصحة والسكان', 2],
    ],
  },
  {
    id: 'p2',
    label: 'نوفمبر وديسمبر 2024',
    income: [
      ['عيادة صباحى', 872000],
      ['عيادة مسائي', 335000],
      ['زيارة', 56900],
      ['اقتصادى صباحى', 1866118],
      ['اقتصادى مسائي', 1450885],
    ],
    expense: [
      ['كيماويات المعمل', 63782.7],
      ['افلام اشعة', 305707],
      ['مخزن مستلزمات', 5003.44],
      ['مستلزمات محاليل', 24515.34],
      ['شهداء', 8580],
      ['نسبة 80% قرار', 23392],
      ['اكياس الدم', 60460],
      ['تحاليل بنك الدم', 26460.95],
      ['مستلزمات اسنان', 17897.57],
      ['التعقيم', 143347.74],
      ['السموم', 3960],
      ['استرداد', 30704.3],
      ['منصرف عيادات', 33094.55],
      ['مطبوعات', 121604.74],
    ],
    pct15: true,
    dist: [
      ['50% للأطباء والعاملين بالمستشفى', 50],
      ['37% نفقات التشغيل المختلف بالمستشفى', 37],
      ['7% لدعم صندوق تحسين الخدمة بالمديرية', 7],
      ['2% لدعم صندوق تحسين بديوان عام وزارة الصحة والسكان', 2],
      ['2% لمديرية الشئون الصحية لدعم الدراسات العليا', 2],
      ['2% لدعم مشروعات بمراجعة قطاع الصحة والسكان', 2],
    ],
  },
  {
    id: 'p3',
    label: 'يناير وفبراير 2025',
    income: [
      ['عيادة صباحى', 841000],
      ['عيادة مسائي', 340000],
      ['زيارة', 55000],
      ['اقتصادى صباحى', 1475787],
      ['اقتصادى مسائي', 1328800],
    ],
    expense: [
      ['كيماويات المعمل', 49144.71],
      ['افلام اشعة', 291240.9],
      ['مخزن مستلزمات', 6276.82],
      ['محاليل اطفال', 16996.05],
      ['شهداء', 6745],
      ['نسبة 80% قرار', 20960],
      ['اكياس الدم', 58125],
      ['تحاليل بنك الدم', 32955.94],
      ['مستلزمات اسنان', 14767.48],
      ['التعقيم', 138400.33],
      ['عيادة ايكو اطفال', 2526.57],
      ['العلاج الطبيعى', 3093.19],
      ['عيادة ايكو', 6619.27],
      ['الاشعة التلفيزيونية', 8402.65],
      ['السموم', 1650],
      ['استرداد', 29905],
      ['مطبوعات', 117220.56],
    ],
    pct15: true,
    dist: [
      ['50% للأطباء والعاملين بالمستشفى', 50],
      ['37% نفقات التشغيل المختلف بالمستشفى', 37],
      ['7% لدعم صندوق تحسين الخدمة بالمديرية', 7],
      ['2% لدعم صندوق تحسين بديوان عام وزارة الصحة والسكان', 2],
      ['2% لمديرية الشئون الصحية لدعم الدراسات العليا', 2],
      ['2% لدعم مشروعات بمراجعة قطاع الصحة والسكان', 2],
    ],
  },
  {
    id: 'p4',
    label: 'يناير 2026',
    income: [
      ['عيادة صباحى', 444000],
      ['عيادة مسائي', 225000],
      ['زيارة', 35400],
      ['اقتصادى صباحى', 919929],
      ['اقتصادي مسائي', 1101484],
      ['ايرادات محولة من 33.ع ح', 0],
    ],
    expense: [
      ['كيماويات المعمل', 35594.38],
      ['افلام اشعة', 248260.15],
      ['محاليل اطفال', 19614.99],
      ['التعقيم', 61680.51],
      ['الاسنان', 9466.48],
      ['مخزن المستلزمات', 3414.92],
      ['المطبوعات', 64757.94],
      ['عيادة ايكو اطفال', 1876.09],
      ['العلاج الطبيعى', 1785],
      ['عيادة الايكو ورسم العصب', 4202.68],
      ['الاشعة التلفيزيونية', 1049.94],
      ['تحاليل بنك دم', 19147.94],
      ['نسبة 80% قرار', 11656],
      ['شهداء', 107470],
      ['السموم', 220],
      ['اكياس دم', 0],
      ['غسيل', 0],
      ['استرداد', 17483],
    ],
    pct15: false,
    dist: [
      ['50% للأطباء والعاملين بالمستشفى', 50],
      ['37% نفقات التشغيل المختلف بالمستشفى', 37],
      ['7% لدعم صندوق تحسين الخدمة بالمديرية', 7],
      ['2% لدعم صندوق تحسين بديوان عام وزارة الصحة والسكان', 2],
      ['2% لمديرية الشئون الصحية لدعم الدراسات العليا', 2],
      ['2% لدعم مشروعات بمراجعة قطاع الصحة والسكان', 2],
    ],
  },
];

export const buildSeedMonths = (): MonthPeriod[] => {
  const historical = SEED_PERIODS.map((p) => {
    const revEco: PairRow[] = p.income.map((r) => [r[0], r[1]]);
    const expEcoExt: PairRow[] = p.expense.map((r) => [r[0], r[1]]);
    return {
      id: p.id,
      label: p.label,
      locked: true,
      income: p.income.map((r) => [r[0], r[1]] as PairRow),
      expense: p.expense.map((r) => [r[0], r[1]] as PairRow),
      deduct15: p.pct15,
      distRows: p.dist.map((d) => [d[0], d[1]] as PairRow),
      supply: p.id === 'p4' ? SUPPLY_SEED_P4.map((r) => [...r] as SupplyRow) : [],
      daftar:
        p.id === 'p4'
          ? ([
              ['عيادة صباحى', 444, 106],
              ['عيادة مسائي', 45, 115],
              ['زيارة مريض', 17.7, 54],
              ['دفتر 33/40', 0, 44],
              ['دفتر 33/80', 13, 54],
              ['دفتر 37', 2, 44],
              ['دفتر 19/د', 21986, 0.49],
            ] as DaftarRow[])
          : [],
      deptExpense:
        p.id === 'p4'
          ? ([
              ['المعمل', 36423.56],
              ['الاشعة', 126629.25],
              ['محاليل اطفال', 281.82],
              ['التعقيم', 92565.61],
              ['الاسنان', 10562.34],
              ['مخزن المستلزمات', 3909.23],
              ['المطبوعات', 64757.94],
              ['عيادة ايكو اطفال', 2312.984],
              ['العلاج الطبيعى', 2352.37],
              ['رسم العصب', 425.66],
              ['عيادة الايكو', 2669.9],
              ['الاشعة التلفزيونية', 2918.73],
              ['تحاليل بنك دم', 14407.2],
            ] as PairRow[])
          : [],
      xExpEcoExt: expEcoExt,
      xExpEcoInt: [],
      xExpInsExt: [],
      xExpInsInt: [],
      xExpStateInt: [],
      xExpKidney: [],
      xRevEco: revEco,
      xRevIns: [],
      xRevState: [],
      xRevKidney: [],
      receiptLogMorning: [],
      receiptLogEvening: [],
      booklet: {
        morning: { start: null, end: null, current: null },
        evening: { start: null, end: null, current: null },
      },
      lastGroup: '',
      deptDist: defaultDeptDist(),
      peopleDist: defaultPeopleDist(),
    };
  });

  // Add an active editable month so mobile receipt entry works immediately out of the box
  const activeMonth = createEmptyMonth('m-active-2026', 'مايو 2026');
  activeMonth.booklet = {
    morning: { start: '333001', end: '333100', current: '333001' },
    evening: { start: '444001', end: '444100', current: '444001' },
  };
  activeMonth.xRevEco = [
    ['عيادة صباحي', 444000],
    ['عيادة مسائي', 225000],
    ['زيارة مريض', 35400],
    ['اقتصادي صباحي', 0],
    ['اقتصادي مسائي', 0],
    ['ايرادات محولة من 33.ع ح ايرادات الداخلي', 0],
  ];

  return [...historical, activeMonth];
};

export const TREASURY_SEED: TreasuryRow[] = [
  { m: '491', period: 'المسائية', from: '2025-12-31', to: '2026-01-03', group: '', receiptNo: '276399', clinics: 30000, visit: 0, econ: 146136, deficit: 0, martyrs: 6780, companion: 0, decisions: 0, bankRef: '1', bankDate: '2026-01-04', notes: '' },
  { m: '492', period: 'الصباحية', from: '2026-01-01', to: '2026-01-01', group: '', receiptNo: '276400', clinics: 55000, visit: 4350, econ: 111215, deficit: 0, martyrs: 5515, companion: 0, decisions: 900, bankRef: '2', bankDate: '2026-01-04', notes: '' },
  { m: '3', period: 'الصباحية', from: '2026-01-05', to: '2026-01-05', group: '', receiptNo: '276452', clinics: 22000, visit: 850, econ: 35280, deficit: 0, martyrs: 1995, companion: 0, decisions: 380, bankRef: '2', bankDate: '2026-01-05', notes: '' },
  { m: '4', period: 'المسائية', from: '2026-01-05', to: '2026-01-05', group: '', receiptNo: '276453', clinics: 5000, visit: 0, econ: 38685, deficit: 0, martyrs: 1800, companion: 0, decisions: 0, bankRef: '1', bankDate: '2026-01-06', notes: '' },
  { m: '5', period: 'الصباحية', from: '2026-01-06', to: '2026-01-06', group: '', receiptNo: '276454', clinics: 18000, visit: 1000, econ: 50120, deficit: 0, martyrs: 3000, companion: 0, decisions: 660, bankRef: '2', bankDate: '2026-01-06', notes: '' },
  { m: '6', period: 'المسائية', from: '2026-01-06', to: '2026-01-07', group: '', receiptNo: '276455', clinics: 20000, visit: 0, econ: 70890, deficit: 0, martyrs: 3435, companion: 0, decisions: 0, bankRef: '3', bankDate: '2026-01-08', notes: '' },
  { m: '7', period: 'الصباحية', from: '2026-01-07', to: '2026-01-08', group: '', receiptNo: '276456', clinics: 21000, visit: 3350, econ: 39870, deficit: 0, martyrs: 3000, companion: 0, decisions: 580, bankRef: '2', bankDate: '2026-01-08', notes: '' },
  { m: '8', period: 'المسائية', from: '2026-01-08', to: '2026-01-10', group: '', receiptNo: '276457', clinics: 25000, visit: 0, econ: 116115, deficit: 0, martyrs: 5435, companion: 0, decisions: 0, bankRef: '1', bankDate: '2026-01-11', notes: '' },
  { m: '9', period: 'الصباحية', from: '2026-01-09', to: '2026-01-11', group: '', receiptNo: '276458', clinics: 42000, visit: 3700, econ: 73250, deficit: 0, martyrs: 4995, companion: 0, decisions: 1310, bankRef: '2', bankDate: '2026-01-11', notes: '' },
  { m: '10', period: 'المسائية', from: '2026-01-11', to: '2026-01-11', group: '', receiptNo: '276459', clinics: 5000, visit: 0, econ: 26810, deficit: 0, martyrs: 1520, companion: 0, decisions: 0, bankRef: '3', bankDate: '2026-01-12', notes: '' },
  { m: '11', period: 'الصباحية', from: '2026-01-12', to: '2026-01-12', group: '', receiptNo: '276460', clinics: 21000, visit: 1250, econ: 30890, deficit: 0, martyrs: 2000, companion: 0, decisions: 530, bankRef: '2', bankDate: '2026-01-12', notes: '' },
  { m: '12', period: 'المسائية', from: '2026-01-12', to: '2026-01-12', group: '', receiptNo: '276461', clinics: 5000, visit: 0, econ: 26470, deficit: 0, martyrs: 1460, companion: 0, decisions: 0, bankRef: '2', bankDate: '2026-01-13', notes: '' },
  { m: '13', period: 'الصباحية', from: '2026-01-13', to: '2026-01-13', group: '', receiptNo: '276462', clinics: 20000, visit: 1800, econ: 32695, deficit: 0, martyrs: 1990, companion: 0, decisions: 440, bankRef: '3', bankDate: '2026-01-13', notes: '' },
  { m: '14', period: 'المسائية', from: '2026-01-13', to: '2026-01-13', group: '', receiptNo: '276463', clinics: 5000, visit: 0, econ: 37575, deficit: 0, martyrs: 1675, companion: 0, decisions: 0, bankRef: '6', bankDate: '2026-01-14', notes: '' },
  { m: '15', period: 'الصباحية', from: '2026-01-14', to: '2026-01-14', group: '', receiptNo: '276464', clinics: 19000, visit: 1400, econ: 51960, deficit: 0, martyrs: 3980, companion: 0, decisions: 850, bankRef: '5', bankDate: '2026-01-14', notes: '' },
  { m: '16', period: 'المسائية', from: '2026-01-14', to: '2026-01-14', group: '', receiptNo: '276465', clinics: 10000, visit: 0, econ: 25330, deficit: 0, martyrs: 1560, companion: 0, decisions: 0, bankRef: '3', bankDate: '2026-01-15', notes: '' },
  { m: '17', period: 'الصباحية', from: '2026-01-15', to: '2026-01-15', group: '', receiptNo: '276466', clinics: 19000, visit: 800, econ: 32472, deficit: 0, martyrs: 1995, companion: 0, decisions: 420, bankRef: '4', bankDate: '2026-01-15', notes: '' },
  { m: '18', period: 'المسائية', from: '2026-01-15', to: '2026-01-17', group: '', receiptNo: '276467', clinics: 20000, visit: 0, econ: 90285, deficit: 0, martyrs: 4330, companion: 0, decisions: 0, bankRef: '6', bankDate: '2026-01-18', notes: '' },
  { m: '19', period: 'الصباحية', from: '2026-01-16', to: '2026-01-18', group: '', receiptNo: '276468', clinics: 41000, visit: 4000, econ: 82355, deficit: 0, martyrs: 5500, companion: 0, decisions: 1220, bankRef: '5', bankDate: '2026-01-18', notes: '' },
  { m: '20', period: 'المسائية', from: '2026-01-18', to: '2026-01-18', group: '', receiptNo: '276469', clinics: 5000, visit: 0, econ: 34575, deficit: 0, martyrs: 1725, companion: 0, decisions: 0, bankRef: '', bankDate: '2026-01-19', notes: '' },
  { m: '21', period: 'الصباحية', from: '2026-01-19', to: '2026-01-19', group: '', receiptNo: '276470', clinics: 22000, visit: 1400, econ: 33785, deficit: 0, martyrs: 2500, companion: 0, decisions: 490, bankRef: '', bankDate: '2026-01-19', notes: '' },
  { m: '22', period: 'المسائية', from: '2026-01-19', to: '2026-01-19', group: '', receiptNo: '276471', clinics: 5000, visit: 0, econ: 30095, deficit: 0, martyrs: 1555, companion: 0, decisions: 0, bankRef: '1', bankDate: '2026-01-20', notes: '' },
  { m: '23', period: 'الصباحية', from: '2026-01-20', to: '2026-01-20', group: '', receiptNo: '276472', clinics: 18000, visit: 1100, econ: 27120, deficit: 0, martyrs: 1995, companion: 0, decisions: 470, bankRef: '2', bankDate: '2026-01-20', notes: '' },
  { m: '24', period: 'المسائية', from: '2026-01-20', to: '2026-01-20', group: '', receiptNo: '276473', clinics: 5000, visit: 0, econ: 30450, deficit: 0, martyrs: 1700, companion: 0, decisions: 0, bankRef: '', bankDate: '2026-01-21', notes: '' },
  { m: '25', period: 'الصباحية', from: '2026-01-21', to: '2026-01-21', group: '', receiptNo: '276474', clinics: 18000, visit: 1350, econ: 51275, deficit: 0, martyrs: 2990, companion: 0, decisions: 460, bankRef: '', bankDate: '2026-01-21', notes: '' },
  { m: '26', period: 'المسائية', from: '2026-01-21', to: '2026-01-21', group: '', receiptNo: '276475', clinics: 10000, visit: 0, econ: 29365, deficit: 0, martyrs: 1550, companion: 0, decisions: 0, bankRef: '9', bankDate: '2026-01-22', notes: '' },
  { m: '27', period: 'الصباحية', from: '2026-01-22', to: '2026-01-22', group: '', receiptNo: '276476', clinics: 16000, visit: 1000, econ: 43515, deficit: 0, martyrs: 2990, companion: 0, decisions: 870, bankRef: '8', bankDate: '2026-01-22', notes: '' },
  { m: '28', period: 'المسائية', from: '2026-01-22', to: '2026-01-24', group: '', receiptNo: '276477', clinics: 20000, visit: 0, econ: 101475, deficit: 0, martyrs: 5215, companion: 0, decisions: 0, bankRef: '2', bankDate: '2026-01-25', notes: '' },
  { m: '29', period: 'الصباحية', from: '2026-01-23', to: '2026-01-25', group: '', receiptNo: '276478', clinics: 38000, visit: 3800, econ: 58575, deficit: 0, martyrs: 3990, companion: 0, decisions: 600, bankRef: '1', bankDate: '2026-01-25', notes: '' },
  { m: '30', period: 'المسائية', from: '2026-01-25', to: '2026-01-26', group: '', receiptNo: '276479', clinics: 5000, visit: 0, econ: 34878, deficit: 0, martyrs: 1780, companion: 0, decisions: 0, bankRef: '6', bankDate: '2026-01-26', notes: '' },
  { m: '31', period: 'الصباحية', from: '2026-01-26', to: '2026-01-26', group: '', receiptNo: '276480', clinics: 19000, visit: 1050, econ: 26500, deficit: 0, martyrs: 1995, companion: 0, decisions: 440, bankRef: '5', bankDate: '2026-01-26', notes: '' },
  { m: '32', period: 'المسائية', from: '2026-01-26', to: '2026-01-26', group: '', receiptNo: '276481', clinics: 10000, visit: 0, econ: 32135, deficit: 0, martyrs: 1560, companion: 0, decisions: 0, bankRef: '1', bankDate: '2026-01-27', notes: '' },
  { m: '33', period: 'الصباحية', from: '2026-01-27', to: '2026-01-27', group: '', receiptNo: '276482', clinics: 16000, visit: 1600, econ: 47057, deficit: 0, martyrs: 2995, companion: 0, decisions: 870, bankRef: '2', bankDate: '2026-01-27', notes: '' },
  { m: '34', period: 'المسائية', from: '2026-01-28', to: '2026-01-28', group: '', receiptNo: '276483', clinics: 5000, visit: 0, econ: 23625, deficit: 0, martyrs: 1540, companion: 0, decisions: 0, bankRef: '3', bankDate: '2026-01-28', notes: '' },
  { m: '35', period: 'الصباحية', from: '2026-01-28', to: '2026-01-28', group: '', receiptNo: '276484', clinics: 19000, visit: 1600, econ: 24555, deficit: 0, martyrs: 1995, companion: 0, decisions: 530, bankRef: '4', bankDate: '2026-01-28', notes: '' },
  { m: '36', period: 'المسائية', from: '2026-01-28', to: '2026-01-31', group: '', receiptNo: '276485', clinics: 25000, visit: 0, econ: 123990, deficit: 0, martyrs: 6035, companion: 0, decisions: 0, bankRef: '15', bankDate: '2026-02-01', notes: '' },
  { m: '37', period: 'الصباحية', from: '2026-01-29', to: '2026-02-01', group: '', receiptNo: '276486', clinics: 35000, visit: 3200, econ: 65780, deficit: 0, martyrs: 4990, companion: 0, decisions: 1400, bankRef: '14', bankDate: '2026-02-01', notes: '' },
  { m: '38', period: 'المسائية', from: '2026-02-01', to: '2026-02-01', group: '', receiptNo: '276487', clinics: 5000, visit: 0, econ: 35960, deficit: 0, martyrs: 1560, companion: 0, decisions: 0, bankRef: '1', bankDate: '2026-02-02', notes: '' },
  { m: '39', period: 'الصباحية', from: '2026-02-02', to: '2026-02-02', group: '', receiptNo: '276488', clinics: 19000, visit: 1050, econ: 48995, deficit: 0, martyrs: 3000, companion: 0, decisions: 640, bankRef: '2', bankDate: '2026-02-02', notes: '' },
  { m: '40', period: 'المسائية', from: '2026-02-02', to: '2026-02-02', group: '', receiptNo: '276489', clinics: 10000, visit: 0, econ: 31840, deficit: 0, martyrs: 1495, companion: 0, decisions: 0, bankRef: '2', bankDate: '2026-02-03', notes: '' },
];

export const DEFAULT_USERS: AppUser[] = [
  {
    id: 'u-admin',
    username: 'admin',
    name: 'المدير العام',
    role: 'admin',
    active: true,
    perms: {},
  },
  {
    id: 'u-finance',
    username: 'finance',
    name: 'مدير الشئون المالية',
    role: 'finance',
    active: true,
    perms: {
      page_xrevenue: true,
      page_xexpense: true,
      page_xbank: true,
      page_supply: true,
      page_people: true,
      page_treasury: true,
      page_services: true,
      edit_data: true,
    },
  },
  {
    id: 'u-morning',
    username: 'morning',
    name: 'مسئول الفترة الصباحية',
    role: 'entry',
    session: 'morning',
    active: true,
    perms: {
      entry_morning: true,
    },
  },
  {
    id: 'u-evening',
    username: 'evening',
    name: 'مسئول الفترة المسائية',
    role: 'entry',
    session: 'evening',
    active: true,
    perms: {
      entry_evening: true,
    },
  },
];

export const STORAGE_KEY = 'sohag_fund_mobile_app_v1';

export const loadInitialState = (): AppState => {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<AppState>;
      if (Array.isArray(parsed.months)) {
        return {
          months: parsed.months,
          services: Array.isArray(parsed.services) && parsed.services.length ? parsed.services : DEFAULT_SERVICES,
          servicePrices: parsed.servicePrices ?? {},
          serviceMartyrPrices: parsed.serviceMartyrPrices ?? {},
          hiddenServices: Array.isArray(parsed.hiddenServices) ? parsed.hiddenServices : [],
          treasuryRows: Array.isArray(parsed.treasuryRows) ? parsed.treasuryRows : TREASURY_SEED,
          users: Array.isArray(parsed.users) && parsed.users.length ? parsed.users : DEFAULT_USERS,
          currentUserId: parsed.currentUserId || 'u-admin',
        };
      }
    }
  } catch {
    // Fallback to seed data
  }

  return {
    months: buildSeedMonths(),
    services: [...DEFAULT_SERVICES],
    servicePrices: {},
    serviceMartyrPrices: {},
    hiddenServices: [],
    treasuryRows: TREASURY_SEED.map((r) => ({ ...r })),
    users: DEFAULT_USERS.map((u) => ({ ...u, perms: { ...u.perms } })),
    currentUserId: 'u-admin',
  };
};

export const saveState = (state: AppState): boolean => {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    return true;
  } catch {
    return false;
  }
};
