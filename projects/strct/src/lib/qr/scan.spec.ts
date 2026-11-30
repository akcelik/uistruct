import jsQR from 'jsqr';
import { strctQrMatrix, StrctQrEcc } from './encoder';

/**
 * BUG-85-01 / BUG-85-02, 7.28.0. A QR code's only job is to be scanned, and
 * for every version this library can draw it could not be: of 16 encodable
 * test values, **one** decoded.
 *
 * Two tests should have caught that and neither did, for the same reason.
 * `encoder.spec.ts` checked that the two copies of the format information
 * agreed with each other, which they did — in the wrong place. And
 * `roundtrip.spec.ts`, which says in its own header that it is written from
 * the spec rather than from the encoder, read the format bits out of row 8
 * because that is where the encoder put them. A hand-written reader that
 * shares the encoder's misreading of ISO/IEC 18004 will always agree with it.
 *
 * So this one does not read the matrix itself. jsQR is an independent
 * implementation that knows nothing about this encoder, and it is the only
 * check here that could not have been written wrong in the same direction.
 */
describe('strctQrMatrix — scanned by an independent decoder', () => {
  /** Black on white, 4 px a module, with the 4-module quiet zone a reader needs. */
  function raster(matrix: boolean[][], scale = 4, quiet = 4) {
    const n = matrix.length;
    const side = (n + quiet * 2) * scale;
    const data = new Uint8ClampedArray(side * side * 4).fill(255);
    for (let r = 0; r < n; r++) {
      for (let c = 0; c < n; c++) {
        if (!matrix[r][c]) continue;
        for (let dy = 0; dy < scale; dy++) {
          for (let dx = 0; dx < scale; dx++) {
            const o = (((r + quiet) * scale + dy) * side + ((c + quiet) * scale + dx)) * 4;
            data[o] = data[o + 1] = data[o + 2] = 0;
          }
        }
      }
    }
    return { data, side };
  }
  const scan = (matrix: boolean[][]) => {
    const { data, side } = raster(matrix);
    return jsQR(data, side, side)?.data ?? null;
  };

  // 112 bytes is a version 7 code at M — the shape of an authenticator
  // enrolment URI, and exactly the case BUG-85-02 made unreadable.
  const otp =
    'otpauth://totp/UIStruct:ada@example.com?secret=JBSWY3DPEHPK3PXP&issuer=UIStruct&algorithm=SHA1&digits=6';
  const long = 'x'.repeat(200);

  const cases: [string, string, StrctQrEcc][] = [
    ['version 1', 'hello', 'M'],
    ['alphanumeric text', 'HELLO WORLD', 'Q'],
    ['a URL', 'https://akcelik.github.io/uistruct/', 'L'],
    ['multi-byte UTF-8', 'ıış çğü — unicode', 'H'],
    ['an enrolment URI', otp, 'L'],
    ['an enrolment URI past version 6', otp, 'M'],
    ['the same at Q', otp, 'Q'],
    ['the same at H', otp, 'H'],
    ['200 bytes', long, 'L'],
    ['200 bytes at the version ceiling', long, 'M'],
  ];

  for (const [name, value, ecc] of cases) {
    it(`${name} decodes at ${ecc}`, () => {
      expect(scan(strctQrMatrix(value, ecc))).toBe(value);
    });
  }

  it('decodes at every correction level', () => {
    for (const ecc of ['L', 'M', 'Q', 'H'] as const) {
      expect(scan(strctQrMatrix('hello', ecc))).toBe('hello');
    }
  });

  it('still decodes with only the minimum quiet zone the spec asks for', () => {
    const { data, side } = raster(strctQrMatrix('HELLO WORLD', 'M'), 4, 4);
    expect(jsQR(data, side, side)?.data).toBe('HELLO WORLD');
  });
});
