import { TestBed } from '@angular/core/testing';
import { StrctInputMask, STRCT_MASKS } from './input-mask';

/**
 * Up to 7.29.0 this component had three specs, and one of them —
 * `expect(fixture.nativeElement).toBeTruthy()` — passed no matter what the
 * mask did. Between them they drove exactly one mask, `999-999`, so three of
 * the four mask tokens were never exercised at all: `A`, `*`, and `H`.
 *
 * `H` is the one that matters here. The library publishes two ready-made
 * masks built entirely out of it — `mac` (6 hex octets) and `wwpn` (8) — and
 * a MAC address and a fibre-channel WWPN are the two identifiers this
 * library's own audience types most. Both worked; nothing held them in place.
 */
describe('StrctInputMask', () => {
  /** A component with its mask set, rendered, with the real <input> to hand. */
  function mount(mask: string, opts: { uppercase?: boolean } = {}) {
    const fixture = TestBed.createComponent(StrctInputMask);
    fixture.componentRef.setInput('mask', mask);
    if (opts.uppercase !== undefined) fixture.componentRef.setInput('uppercase', opts.uppercase);
    fixture.detectChanges();
    const input = fixture.nativeElement.querySelector('.strct-mask__input') as HTMLInputElement;
    return { fixture, cmp: fixture.componentInstance, input };
  }

  /** Type into the real field the way a browser does, and report what the CVA emitted. */
  function type(
    ctx: ReturnType<typeof mount>,
    text: string,
  ): { emitted: string; fieldText: string } {
    let emitted = '';
    ctx.cmp.registerOnChange((v: string) => (emitted = v));
    ctx.input.value = text;
    ctx.input.dispatchEvent(new Event('input'));
    ctx.fixture.detectChanges();
    return { emitted, fieldText: ctx.input.value };
  }

  it('renders an input carrying the control class and the mask as its placeholder', () => {
    const { input } = mount('999-999');
    // The old spec asserted `nativeElement` was truthy, which it is for every
    // component ever written. What is worth asserting: the field is a real
    // text input, it joins the shared control scale by class, and an unset
    // placeholder falls back to the mask so the shape is visible when empty.
    expect(input.tagName).toBe('INPUT');
    expect(input.type).toBe('text');
    expect(input.classList.contains('strct-control')).toBe(true);
    expect(input.placeholder).toBe('999-999');
  });

  describe('the token dictionary', () => {
    it('9 takes a digit and drops a letter', () => {
      expect(type(mount('999'), '1a2b3').emitted).toBe('123');
    });

    it('A takes a letter and drops a digit', () => {
      expect(type(mount('AAA'), '1a2b3c').emitted).toBe('abc');
    });

    it('* takes either', () => {
      expect(type(mount('****'), 'a1b2').emitted).toBe('a1b2');
    });

    it('H takes the sixteen hex digits in both cases', () => {
      expect(type(mount('HHHHHHHHHHHHHHHH'), '0123456789abcdefABCDEF').emitted).toBe(
        '0123456789abcdef',
      );
    });

    it('H drops a letter past f', () => {
      // 'g' is the first letter that is not a hex digit, and a typo away from
      // 'f' on no keyboard — but it is one keystroke away from a pasted MAC
      // that carries a stray character.
      expect(type(mount('HHHH'), 'abgcd').emitted).toBe('abcd');
    });
  });

  describe('the published masks', () => {
    it('mac is six hex octets and wwpn is eight', () => {
      // The constants are API: HyperStruct binds `STRCT_MASKS.mac` directly.
      expect(STRCT_MASKS.mac).toBe('HH:HH:HH:HH:HH:HH');
      expect(STRCT_MASKS.wwpn).toBe('HH:HH:HH:HH:HH:HH:HH:HH');
      expect(STRCT_MASKS.mac.match(/HH/g)).toHaveLength(6);
      expect(STRCT_MASKS.wwpn.match(/HH/g)).toHaveLength(8);
    });

    it('formats a MAC address, inserting the colons', () => {
      const { emitted, fieldText } = type(mount(STRCT_MASKS.mac), '001b44113ab7');
      expect(emitted).toBe('00:1b:44:11:3a:b7');
      // The field text is rewritten too, so the caret sits after what was kept.
      expect(fieldText).toBe('00:1b:44:11:3a:b7');
    });

    it('upper-cases a MAC when asked, which is how a MAC is read', () => {
      expect(type(mount(STRCT_MASKS.mac, { uppercase: true }), '001b44113ab7').emitted).toBe(
        '00:1B:44:11:3A:B7',
      );
    });

    it('keeps only the hex characters out of text that is not a MAC at all', () => {
      // An operator who pastes the wrong thing into the MAC field — a
      // hostname off a ticket — must not see it accepted as an address. Only
      // the hex characters survive, in order: w s r v r are dropped.
      expect(type(mount(STRCT_MASKS.mac), 'web-server-01').emitted).toBe('eb:ee:01');
    });

    it('accepts a MAC that already carries its colons', () => {
      // Pasting from `ip link` gives the separators back; they are literals in
      // the mask, so they must not be mistaken for data.
      expect(type(mount(STRCT_MASKS.mac), '00:1b:44:11:3a:b7').emitted).toBe('00:1b:44:11:3a:b7');
    });

    it('formats an 8-octet WWPN', () => {
      expect(type(mount(STRCT_MASKS.wwpn, { uppercase: true }), '20000025b51a000f').emitted).toBe(
        '20:00:00:25:B5:1A:00:0F',
      );
    });

    it('stops at the mask length, so a 9th octet cannot be typed', () => {
      expect(type(mount(STRCT_MASKS.mac), '001b44113ab7ffff').emitted).toBe('00:1b:44:11:3a:b7');
    });

    it('holds a partial MAC without a trailing separator', () => {
      // A literal is only emitted once there is data to put after it, so the
      // field never shows a colon the operator has not reached yet.
      expect(type(mount(STRCT_MASKS.mac), '001b').emitted).toBe('00:1b');
      expect(type(mount(STRCT_MASKS.mac), '001b4').emitted).toBe('00:1b:4');
    });

    it('keeps the digit-only masks working', () => {
      expect(type(mount(STRCT_MASKS.phoneTr), '5551234567').emitted).toBe('(555) 123 45 67');
      expect(type(mount(STRCT_MASKS.creditCard), '4111111111111111').emitted).toBe(
        '4111 1111 1111 1111',
      );
    });
  });

  describe('as a form control', () => {
    it('reports every keystroke through registerOnChange', () => {
      expect(type(mount('999-999'), '12345').emitted).toBe('123-45');
    });

    it('formats what the form writes', () => {
      const { cmp, fixture, input } = mount(STRCT_MASKS.mac, { uppercase: true });
      cmp.writeValue('001b44113ab7');
      fixture.detectChanges();
      expect(cmp.display()).toBe('00:1B:44:11:3A:B7');
      expect(input.value).toBe('00:1B:44:11:3A:B7');
    });

    it('treats a null or undefined model value as empty', () => {
      const { cmp } = mount(STRCT_MASKS.mac);
      cmp.writeValue(null as unknown as string);
      expect(cmp.display()).toBe('');
      cmp.writeValue(undefined as unknown as string);
      expect(cmp.display()).toBe('');
    });

    it('writeValue does not report back to the form', () => {
      // A form writing its own value must not mark itself dirty. This is the
      // half of the contract that is right; the other half — that a written
      // value the mask cannot hold is shown as something else, while the form
      // still holds the original — is the same question BUG-88-02 asks of
      // StrctNumber, and it is answered there, not here.
      const { cmp } = mount(STRCT_MASKS.mac);
      let reported: string | null = null;
      cmp.registerOnChange((v: string) => (reported = v));
      cmp.writeValue('001b44113ab7');
      expect(reported).toBeNull();
    });

    it('goes disabled through setDisabledState, and the field says so', () => {
      const { cmp, fixture, input } = mount('999-999');
      cmp.setDisabledState(true);
      fixture.detectChanges();
      expect(input.disabled).toBe(true);
      cmp.setDisabledState(false);
      fixture.detectChanges();
      expect(input.disabled).toBe(false);
    });

    it('marks itself touched on blur', () => {
      const ctx = mount('999-999');
      let touched = false;
      ctx.cmp.registerOnTouched(() => (touched = true));
      ctx.input.dispatchEvent(new Event('blur'));
      expect(touched).toBe(true);
    });
  });
});
