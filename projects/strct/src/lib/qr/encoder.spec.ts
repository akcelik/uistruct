import { strctQrMatrix } from './encoder';
import { __qrInternals } from './encoder';

/**
 * A QR code that does not scan is worse than none, so the encoder is checked
 * against published vectors rather than against itself: the data codewords and
 * the Reed–Solomon parity for the standard "HELLO WORLD" 1-Q example, and the
 * structure every reader looks for first.
 */
describe('strctQrMatrix', () => {
  it('encodes HELLO WORLD in byte mode at 1-Q, padded to capacity', () => {
    // 0100 (byte mode) · 00001011 (11 bytes) · the bytes · terminator · 0xEC/0x11
    // padding, derived by hand from the bit stream.
    expect(__qrInternals.dataCodewords(new TextEncoder().encode('HELLO WORLD'), 1, 'Q')).toEqual([
      64, 180, 132, 84, 196, 196, 242, 5, 116, 245, 36, 196, 64,
    ]);
  });

  it('produces the published Reed–Solomon parity for the standard 1-M example', () => {
    const data = [32, 91, 11, 120, 209, 114, 220, 77, 67, 64, 236, 17, 236, 17, 236, 17];
    expect(__qrInternals.remainder(data, 10)).toEqual([
      196, 35, 39, 119, 235, 215, 231, 226, 93, 23,
    ]);
  });

  it('sizes the matrix by version, and grows with the value', () => {
    expect(strctQrMatrix('HELLO WORLD', 'Q').length).toBe(21); // version 1
    const long = strctQrMatrix(
      'otpauth://totp/UIStruct:ada@example.com?secret=JBSWY3DPEHPK3PXP&issuer=UIStruct',
    );
    expect(long.length).toBeGreaterThan(21);
    expect((long.length - 17) % 4).toBe(0); // a valid version size
  });

  it('draws the three finder patterns a reader looks for', () => {
    const m = strctQrMatrix('HELLO WORLD', 'Q');
    const size = m.length;
    const finderAt = (r0: number, c0: number) => {
      for (let r = 0; r < 7; r++) {
        for (let c = 0; c < 7; c++) {
          const ring = Math.max(Math.abs(r - 3), Math.abs(c - 3));
          const expected = ring === 2 ? false : true;
          if (m[r0 + r][c0 + c] !== expected) return false;
        }
      }
      return true;
    };
    expect(finderAt(0, 0)).toBe(true);
    expect(finderAt(0, size - 7)).toBe(true);
    expect(finderAt(size - 7, 0)).toBe(true);
    // the separator around the top-left finder is light
    expect(m[7].slice(0, 8).every((v) => !v)).toBe(true);
  });

  it('draws the timing patterns and the dark module', () => {
    const m = strctQrMatrix('HELLO WORLD', 'Q');
    const size = m.length;
    for (let i = 8; i < size - 8; i++) {
      expect(m[6][i]).toBe(i % 2 === 0);
      expect(m[i][6]).toBe(i % 2 === 0);
    }
    expect(m[size - 8][8]).toBe(true);
  });

  /**
   * BUG-85-01. What used to stand here asked only that the two copies of the
   * format information agree with each other. They did — in the wrong place.
   * The encoder was writing the first copy along row 8 where ISO/IEC 18004
   * §7.9.1 puts it down column 8, and since both copies were transposed the
   * same way they matched, so the test passed on a code no reader could read.
   *
   * Agreement is not the property worth checking; position is. The format
   * words below are built from ISO's own rule (5 data bits, BCH(15,10) with
   * generator 0x537, the whole thing masked with 0x5412) rather than from the
   * library's table, and anchored on a published value.
   */
  const FORMAT_WORDS = (() => {
    const ECC_BITS: Record<string, number> = { L: 1, M: 0, Q: 3, H: 2 };
    const words: Record<string, number[]> = { L: [], M: [], Q: [], H: [] };
    for (const level of ['L', 'M', 'Q', 'H']) {
      for (let mask = 0; mask < 8; mask++) {
        const data = (ECC_BITS[level] << 3) | mask;
        let rem = data;
        for (let i = 0; i < 10; i++) rem = (rem << 1) ^ ((rem >>> 9) * 0x537);
        words[level].push(((data << 10) | rem) ^ 0x5412);
      }
    }
    return words;
  })();

  it('builds the format table ISO publishes', () => {
    // The one value the field report quotes, so a mistake in the rule above
    // cannot quietly agree with a mistake in the encoder.
    expect(FORMAT_WORDS['M'][2]).toBe(0x5e7c);
    expect(FORMAT_WORDS['L'][0]).toBe(0x77c4);
  });

  it('puts the format bits where ISO puts them, in both copies', () => {
    for (const ecc of ['L', 'M', 'Q', 'H'] as const) {
      for (const value of ['HELLO WORLD', 'x'.repeat(40)]) {
        const m = strctQrMatrix(value, ecc);
        const size = m.length;
        const bit = (r: number, c: number) => (m[r][c] ? 1 : 0);

        // First copy: bits 0–7 down column 8 (row 6 is the timing line),
        // 8–14 along row 8.
        const first = [
          ...[0, 1, 2, 3, 4, 5].map((i) => bit(i, 8)),
          bit(7, 8),
          bit(8, 8),
          bit(8, 7),
          ...[9, 10, 11, 12, 13, 14].map((i) => bit(8, 14 - i)),
        ];
        // Second copy: bits 0–7 along row 8 from the right edge, 8–14 down
        // column 8. (size-8, 8) is the dark module, not a format bit.
        const second = [
          ...[0, 1, 2, 3, 4, 5, 6, 7].map((i) => bit(8, size - 1 - i)),
          ...[8, 9, 10, 11, 12, 13, 14].map((i) => bit(size - 15 + i, 8)),
        ];
        expect(second).toEqual(first);

        const word = first.reduce((acc, b, i) => acc | (b << i), 0);
        // A transposed write still makes the two copies agree; it does not
        // make the word a real one.
        expect(FORMAT_WORDS[ecc]).toContain(word);
        expect(FORMAT_WORDS[ecc].indexOf(word)).toBeGreaterThanOrEqual(0);
      }
    }
  });

  /**
   * The sharp end of BUG-85-01, and the one assertion the old test could
   * never have made: reading the format area the transposed way — bits 0–5
   * along row 8, the rest up column 8, which is exactly what 7.27.0 wrote and
   * what `roundtrip.spec.ts` used to read — must not produce a word that is
   * in the table at all. Measured over these 16 cases it produces one in
   * none of them, so a re-transposition cannot slip through on a coincidence.
   */
  it('does not read as a valid code the transposed way', () => {
    let valid = 0;
    let cases = 0;
    for (const ecc of ['L', 'M', 'Q', 'H'] as const) {
      for (const value of ['HELLO WORLD', 'x'.repeat(40), 'hello', 'x'.repeat(100)]) {
        const m = strctQrMatrix(value, ecc);
        const bit = (r: number, c: number) => (m[r][c] ? 1 : 0);
        const transposed = [
          ...[0, 1, 2, 3, 4, 5].map((i) => bit(8, i)),
          bit(8, 7),
          bit(8, 8),
          bit(7, 8),
          ...[9, 10, 11, 12, 13, 14].map((i) => bit(14 - i, 8)),
        ].reduce((acc, b, i) => acc | (b << i), 0);
        cases++;
        if (FORMAT_WORDS[ecc].includes(transposed)) valid++;
      }
    }
    expect(cases).toBe(16);
    expect(valid).toBe(0);
  });

  /**
   * BUG-85-02. The encoder accepts versions 1–10 but wrote no version
   * information at all, and did not reserve its cells either, so data modules
   * landed in both blocks. An otpauth URI with an issuer is 130–180 bytes —
   * version 7 or more at M, which is the whole reason this component exists.
   */
  it('carries the version information of versions 7 and up, in both blocks', () => {
    const PUBLISHED: Record<number, number> = {
      7: 0x07c94,
      8: 0x085bc,
      9: 0x09a99,
      10: 0x0a4d3,
    };
    for (const [version, expected] of Object.entries(PUBLISHED)) {
      const v = Number(version);
      // Measured byte lengths that land on each version at L (v7 starts at
      // 135 bytes, v8 at 155, v9 at 193, v10 at 231).
      const sizes: Record<number, number> = { 7: 140, 8: 170, 9: 200, 10: 240 };
      const m = strctQrMatrix('x'.repeat(sizes[v]), 'L');
      const size = m.length;
      expect((size - 17) / 4).toBe(v);

      let topRight = 0;
      let bottomLeft = 0;
      for (let i = 0; i < 18; i++) {
        const far = size - 11 + (i % 3);
        const near = Math.floor(i / 3);
        topRight |= (m[near][far] ? 1 : 0) << i;
        bottomLeft |= (m[far][near] ? 1 : 0) << i;
      }
      expect(topRight).toBe(expected);
      expect(bottomLeft).toBe(expected);
    }
  });

  it('leaves versions 1–6 alone, where there is no version information', () => {
    // The boundary: 134 bytes at L is still version 6, 135 is version 7.
    expect((strctQrMatrix('x'.repeat(134), 'L').length - 17) / 4).toBe(6);
    expect((strctQrMatrix('x'.repeat(135), 'L').length - 17) / 4).toBe(7);
  });

  it('refuses a value it cannot hold rather than emitting a broken code', () => {
    expect(() => strctQrMatrix('x'.repeat(400), 'H')).toThrow(/too long/);
  });
});
