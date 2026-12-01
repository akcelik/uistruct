# BUG-85-01 / BUG-85-02 — `strct-qr` draws codes no reader can scan

**Filed by:** HyperStruct, 2026-11-30 (field report: second-factor enrolment).
**Severity:** high — the component's only job is to be scanned, and it cannot be. HyperStruct's TOTP
enrolment shows `strct-qr`; Microsoft Authenticator and Apple Passwords both refused to read it on the
operator's appliance, so every enrolment had to fall back to typing the key.

## What was measured

`strctQrMatrix` from `@akcelik/strct` **7.27.0**, rendered black on white with a 4-module quiet zone,
decoded with **jsQR 1.4.0**; the same values encoded by **`qrcode` 1.5.4** as the reference.

| Values (L, M, Q, H × "hello", "HELLO WORLD", two otpauth URIs of 133 and 173 bytes, 200 × "x") | decoded                     |
| ---------------------------------------------------------------------------------------------- | --------------------------- |
| `qrcode` 1.5.4                                                                                 | all                         |
| `strct-qr` 7.27.0                                                                              | **1 of 15**                 |
| `strct-qr` with BUG-85-01 fixed                                                                | 9 of 15 (every version ≤ 6) |
| `strct-qr` with BUG-85-01 and BUG-85-02 fixed                                                  | **15 of 15**                |

With both fixes the matrix is **module-for-module identical** to `qrcode` 1.5.4 (forced to one byte
segment, same version and mask) in **13 of 13** cases. For "hello" at M, 7.27.0 differs from it in
**122 of 441** modules, all of them format bits once the mask is matched.

## BUG-85-01 — the format bits are transposed

`writeFormat` (`projects/strct/src/lib/qr/encoder.ts`) reads like a port of a reference written in
`(x, y)` — e.g. Nayuki's `setFunctionModule(8, i, …)` — but indexes the matrix `m[row][col]`, so
every format bit lands on the mirror cell: the first copy runs along row 8 where ISO/IEC 18004 puts
it in column 8, and the second copy is transposed too (which is also why its split is 0–6 / 7–14
instead of 0–7 / 8–14 — the transposed run would otherwise hit the dark module). A reader takes the
error-correction level and the mask from these bits, so the code is unreadable at every version.

The existing test _"writes the same format bits in both of their places"_ passes, because the two
copies agree with each other; nothing checks where ISO puts them.

## BUG-85-02 — versions 7–10 have no version information

The encoder accepts versions 1–10, but versions 7 and up must carry the 18-bit version information
(a BCH(18,6) code, generator `0x1F25`) twice, as 6 × 3 blocks above the bottom-left finder and left of
the top-right finder. `functionPatterns` neither reserves those cells nor writes them, so data
modules land there. Any value over 106 bytes at M (an otpauth URI with an issuer is typically 130–180)
is a version 7+ code and unreadable even with BUG-85-01 fixed.

## Fix (verified as above)

```ts
function writeFormat(m: number[][], ecc: StrctQrEcc, mask: number): void {
  const size = m.length;
  const bits = FORMAT_BITS[ecc][mask];
  const at = (i: number) => (bits >> i) & 1;
  // ISO/IEC 18004 §7.9.1, in m[row][col]: bits 0–7 down column 8 (skipping row 6), 8–14 along row 8.
  for (let i = 0; i <= 5; i++) m[i][8] = at(i);
  m[7][8] = at(6);
  m[8][8] = at(7);
  m[8][7] = at(8);
  for (let i = 9; i <= 14; i++) m[8][14 - i] = at(i);
  // The second copy: bits 0–7 along row 8 from the right edge, 8–14 down column 8 to the bottom.
  for (let i = 0; i <= 7; i++) m[8][size - 1 - i] = at(i);
  for (let i = 8; i <= 14; i++) m[size - 15 + i][8] = at(i);
  m[size - 8][8] = 1; // the dark module, which is not a format bit
}

/** ISO/IEC 18004 §7.10: the version information of versions 7 and up, written into both blocks. */
function writeVersion(m: number[][], version: number): void {
  if (version < 7) return;
  let rem = version;
  for (let i = 0; i < 12; i++) rem = (rem << 1) ^ ((rem >>> 11) * 0x1f25);
  const bits = (version << 12) | rem;
  const size = m.length;
  for (let i = 0; i < 18; i++) {
    const bit = (bits >> i) & 1;
    const a = size - 11 + (i % 3);
    const b = Math.floor(i / 3);
    m[b][a] = bit; // above the bottom-left finder… (column a, row b in x/y terms)
    m[a][b] = bit; // …and left of the top-right finder
  }
}
```

and in `strctQrMatrix`, right after `functionPatterns`, so the cells are reserved before the data is
placed and are never masked:

```ts
const base = functionPatterns(size, version);
writeVersion(base, version);
const reserved = base.map((row) => row.map((v) => v !== Cell.Empty));
```

## Tests that would have caught it

- A **decode** test: encode → render → decode (jsQR as a dev dependency) for each ECC level and for a
  version 1, 6, 7 and 10 value; assert the decoded text equals the input.
- Or **golden matrices** from a reference encoder for the same cases.
- Positional checks: for 1-M mask 2 the format word is `0x5e7c`; its bit 0 is at `m[0][8]` and bit 14
  at `m[8][0]`; for version 7 both version blocks hold `0x07c94`.

## Meanwhile in HyperStruct

The enrolment screens keep showing the key as text for manual entry; once a fixed `strct-qr` ships,
HyperStruct adopts it and adds the decode check to its own display-integrity tests.

## Addendum (HyperStruct, 2026-11-30, second field report) — please release as a patch

**Still open in 7.27.0, and the field is blocked by it.** The operator enrolled again today: the QR code still could not
be scanned, and typing the 32-character key into a phone failed too (one typo, or the code of an older entry). This is
the bank's first-day path for every administrator.

**Why the library's own tests did not catch it — fix the test with the encoder.** `roundtrip.spec.ts` reads the format
bits from the same transposed cells the encoder writes (`bitAt(8, i)`, `bitAt(14 - i, 8)` …) and its `reservedMap` has no
version-information blocks, so the reader agrees with the encoder's mistakes and the round trip passes. A reader written
from ISO/IEC 18004 must:

- read the first format copy at `m[0..5][8]`, `m[7][8]`, `m[8][8]`, `m[8][7]`, `m[8][5..0]` and the second at
  `m[8][size-1-i]` (bits 0–7) and `m[size-15+i][8]` (bits 8–14), and require the two copies to be equal;
- for version 7 and up, read both 6 × 3 version blocks (`m[i/3][size-11+i%3]` and `m[size-11+i%3][i/3]`) and require
  the table value: v7 `0x07c94`, v8 `0x085bc`, v9 `0x09a99`, v10 `0x0a4d3`;
- reserve those blocks before reading the data.

Checked: that reader rejects every code `strctQrMatrix` 7.27.0 draws for `"hello"` and for an otpauth URI, and reads back
every value at L, M, Q and H (versions 1–10) once the two fixes above are applied.

**Meanwhile in HyperStruct (v10.506).** HyperStruct carries a temporary copy of this encoder with the two fixes
(`web/hyperstruct-ui/src/app/core/auth/qr-encoder.ts`, drawn by `app-otp-qr`) and the ISO reader as its test
(`core/auth/otp-qr.spec.ts`). It is removed as soon as a fixed `strct-qr` ships: please release the fix as a patch
(7.27.1) with the corrected round-trip test; HyperStruct then adopts it and keeps its own reader as the decode check.

**Adopted in HyperStruct (2026-12-01).** HyperStruct is on 7.27.1. The temporary encoder and `app-otp-qr` are deleted;
both enrolment screens draw `strct-qr` again. HyperStruct's ISO reader (`core/auth/otp-qr.spec.ts`) now decodes the
library's `strctQrMatrix` at L, M, Q and H for every test value (versions 1–10), and also the code as `strct-qr` draws
it: the matrix rebuilt from the rendered `rect.strct-qr__module` runs equals `strctQrMatrix` and reads back. All pass.
Nothing further is asked here; ready to archive.
