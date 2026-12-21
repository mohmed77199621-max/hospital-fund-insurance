// Pure JS SHA-256 + 1500-round password hashing matching the existing Firestore users_v1 schema

const K: number[] = [];
const H0: number[] = [];

(() => {
  const primes: number[] = [];
  for (let c = 2; primes.length < 64; c++) {
    if (primes.every((p) => c % p !== 0)) primes.push(c);
  }
  primes.forEach((p) => K.push(((Math.cbrt(p) % 1) * 4294967296) | 0));
  primes.slice(0, 8).forEach((p) => H0.push(((Math.sqrt(p) % 1) * 4294967296) | 0));
})();

export function sha256(msg: string): string {
  const rr = (x: number, n: number) => (x >>> n) | (x << (32 - n));
  const b = unescape(encodeURIComponent(msg));
  const l = b.length;
  const n = (((l + 8) >> 6) + 1) * 16;
  const w = new Array<number>(n).fill(0);
  for (let i = 0; i < l; i++) {
    w[i >> 2] |= b.charCodeAt(i) << (24 - (i % 4) * 8);
  }
  w[l >> 2] |= 0x80 << (24 - (l % 4) * 8);
  w[n - 1] = l * 8;
  const H = H0.slice();
  for (let i = 0; i < n; i += 16) {
    const x = w.slice(i, i + 16);
    for (let t = 16; t < 64; t++) {
      const a = x[t - 15];
      const c = x[t - 2];
      x[t] = (x[t - 16] + (rr(a, 7) ^ rr(a, 18) ^ (a >>> 3)) + x[t - 7] + (rr(c, 17) ^ rr(c, 19) ^ (c >>> 10))) | 0;
    }
    let [a, b2, c, d, e, f, g, h] = H;
    for (let t = 0; t < 64; t++) {
      const t1 = (h + (rr(e, 6) ^ rr(e, 11) ^ rr(e, 25)) + ((e & f) ^ (~e & g)) + K[t] + x[t]) | 0;
      const t2 = ((rr(a, 2) ^ rr(a, 13) ^ rr(a, 22)) + ((a & b2) ^ (a & c) ^ (b2 & c))) | 0;
      h = g;
      g = f;
      f = e;
      e = (d + t1) | 0;
      d = c;
      c = b2;
      b2 = a;
      a = (t1 + t2) | 0;
    }
    H[0] = (H[0] + a) | 0;
    H[1] = (H[1] + b2) | 0;
    H[2] = (H[2] + c) | 0;
    H[3] = (H[3] + d) | 0;
    H[4] = (H[4] + e) | 0;
    H[5] = (H[5] + f) | 0;
    H[6] = (H[6] + g) | 0;
    H[7] = (H[7] + h) | 0;
  }
  return H.map((v) => (v >>> 0).toString(16).padStart(8, '0')).join('');
}

export function hashPassword(pw: string, salt: string): string {
  let h = pw;
  for (let i = 0; i < 1500; i++) {
    h = sha256(`${salt}:${h}`);
  }
  return h;
}
