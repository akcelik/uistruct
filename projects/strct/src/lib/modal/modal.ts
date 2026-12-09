import {
  DOCUMENT,
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  Directive,
  ElementRef,
  booleanAttribute,
  computed,
  effect,
  inject,
  input,
  model,
  output,
  signal,
  TemplateRef,
  contentChild,
} from '@angular/core';
import { strctLabels } from '../labels/labels';
import { NgTemplateOutlet } from '@angular/common';
import { StrctIcon } from '../icon/icon';
import { strctDevWarn } from '../util/dev-warn';
import { lockBodyScroll, unlockBodyScroll } from '../overlay/scroll-lock';

/** Fixed modal width presets: sm 480 · md 640 · lg 860 · xl 1080 (px). */
export type StrctModalSize = 'sm' | 'md' | 'lg' | 'xl';

let modalCounter = 0;

// Currently open modals in opening order; Escape dismisses only the topmost.
const openModalStack: StrctModal[] = [];
function removeOpenModal(modal: StrctModal): void {
  const i = openModalStack.indexOf(modal);
  if (i >= 0) openModalStack.splice(i, 1);
}
function isTopmostModal(modal: StrctModal): boolean {
  return openModalStack[openModalStack.length - 1] === modal;
}

/**
 * Lazily rendered modal body. Plain projected content is created by the PARENT
 * with the parent's own view, so it is instantiated — and costs — even while
 * the modal is closed. Content inside this template is created only while the
 * modal is open, and destroyed when it closes (state does not survive a close):
 *
 *   <strct-modal [(open)]="show" title="Import hosts">
 *     <ng-template strctModalContent>
 *       <strct-datagrid [rows]="hosts" … />
 *     </ng-template>
 *   </strct-modal>
 */
@Directive({ selector: '[strctModalContent]' })
export class StrctModalContent {
  readonly template = inject<TemplateRef<void>>(TemplateRef);
}

/**
 * Overlay dialog with two-way `open`:
 *   <strct-modal [(open)]="show" title="Confirm">
 *     Body…
 *     <ng-container strctModalFooter>
 *       <button strct-button (click)="show = false">Cancel</button>
 *     </ng-container>
 *   </strct-modal>
 */
@Component({
  selector: 'strct-modal',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [StrctIcon, NgTemplateOutlet],
  template: `
    @if (open()) {
      <!-- Backdrop: pointer-only dismiss target. No role/tabindex — keyboard users
           dismiss via Escape, and the focus trap makes the backdrop unreachable
           anyway (a role="button" here was an unnamed phantom stop for AT). -->
      <!-- eslint-disable-next-line @angular-eslint/template/click-events-have-key-events, @angular-eslint/template/interactive-supports-focus -->
      <div
        class="strct-modal__overlay {{ backdropClass() }}"
        [class.strct-modal__overlay--glass]="variant() === 'glass'"
        (click)="onBackdrop($event)"
      >
        <div
          #dialog
          class="strct-modal__dialog strct-modal__dialog--{{ size() }} {{ panelClass() }}"
          [class.strct-modal__dialog--glass]="variant() === 'glass'"
          [class.strct-modal__dialog--chromeless]="chromeless()"
          [style.transform]="dragTransform()"
          role="dialog"
          aria-modal="true"
          [attr.aria-labelledby]="title() && !chromeless() ? titleId : null"
          [attr.aria-label]="chromeless() ? title() || null : null"
          tabindex="-1"
          (keydown.tab)="onTab($event)"
          (keydown.shift.tab)="onTab($event)"
        >
          @if (!chromeless()) {
            <div
              class="strct-modal__head"
              [class.strct-modal__head--drag]="draggable()"
              (pointerdown)="onHeadPointerDown($event)"
              (pointermove)="onHeadPointerMove($event)"
              (pointerup)="onHeadPointerEnd()"
              (lostpointercapture)="onHeadPointerEnd()"
            >
              <span class="strct-modal__title" [id]="titleId">{{ title() }}</span>
              <button
                type="button"
                class="strct-modal__close"
                [attr.aria-label]="closeLabel()"
                (click)="close()"
              >
                <strct-icon name="close" [size]="14" />
              </button>
            </div>
          }
          <div class="strct-modal__body">
            <ng-content />
            @if (lazyContent(); as lazy) {
              <ng-container [ngTemplateOutlet]="lazy.template" />
            }
          </div>
          @if (!hideFooter() && !chromeless()) {
            <div class="strct-modal__foot"><ng-content select="[strctModalFooter]" /></div>
          }
        </div>
      </div>
    }
  `,
  host: {
    '(document:keydown.escape)': 'onEscape($event)',
  },
  styles: [
    `
      .strct-modal__overlay {
        position: fixed;
        inset: 0;
        z-index: var(--z-modal);
        display: flex;
        align-items: center;
        justify-content: center;
        padding: var(--space-5);
        background: var(--backdrop);
        backdrop-filter: blur(2px);
        animation: strct-modal-fade 0.12s ease;
      }
      @media (max-width: 768px) {
        .strct-modal__overlay {
          padding: var(--space-3);
        }
      }
      .strct-modal__dialog {
        width: 100%;
        max-height: calc(100vh - 48px);
        display: flex;
        flex-direction: column;
        background: var(--bg-1);
        border: 1px solid var(--b2);
        border-radius: var(--radius-xl);
        box-shadow: var(--shadow-elevated);
        overflow: hidden;
        animation: strct-modal-rise 0.14s ease;
      }
      /* Fixed width scale — the only widths a modal can take. */
      .strct-modal__dialog--sm {
        max-width: min(480px, calc(100vw - 32px));
      }
      .strct-modal__dialog--md {
        max-width: min(640px, calc(100vw - 32px));
      }
      .strct-modal__dialog--lg {
        max-width: min(860px, calc(100vw - 32px));
      }
      .strct-modal__dialog--xl {
        max-width: min(1080px, calc(100vw - 32px));
      }
      .strct-modal__head {
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: var(--space-3);
        padding: var(--space-3) var(--space-4);
        border-bottom: 1px solid var(--b1);
      }
      /* Drag handle: empty header space repositions the dialog. */
      .strct-modal__head--drag {
        cursor: move;
        user-select: none;
        touch-action: none;
      }

      /* Frosted-glass preset — theme-aware (derives from the surface tokens). */
      .strct-modal__overlay--glass {
        background: rgba(0, 0, 0, 0.38);
        backdrop-filter: blur(10px) saturate(1.25);
      }
      .strct-modal__dialog--glass {
        background: color-mix(in srgb, var(--bg-1) 72%, transparent);
        backdrop-filter: blur(24px) saturate(1.4);
      }
      .strct-modal__dialog--glass .strct-modal__foot {
        background: color-mix(in srgb, var(--bg-2) 55%, transparent);
      }
      .strct-modal__title {
        font-size: var(--text-lg);
        font-weight: 600;
        color: var(--t1);
      }
      .strct-modal__close {
        display: inline-flex;
        padding: 4px;
        border: 0;
        border-radius: var(--radius-sm);
        background: transparent;
        color: var(--t3);
        cursor: pointer;
      }
      .strct-modal__close:hover {
        color: var(--t1);
        background: var(--bg-3);
      }
      .strct-modal__body {
        padding: var(--space-4);
        overflow-y: auto;
        color: var(--t2);
        font-size: var(--text-md);
      }
      /* Chromeless: the hosted content (a flush vertical wizard) IS the
         dialog — no head, no body inset, no footer. Keep cancelable on the
         wizard: the head's X is gone. */
      /* FR-17-03: a chromeless (wizard-hosting) dialog derives its width from
         the wizard's geometry (rail + guaranteed content column [+ aside]),
         so an aside GROWS the dialog instead of narrowing the form. Explicit
         calc, not fit-content: the wizard is an inline-size container and
         cannot size its own container intrinsically. Only the viewport caps
         it: a size-class cap below the wizard's geometry would squeeze the
         very form this width exists to protect. When the viewport bites, the
         wizard's own container queries degrade gracefully (aside yields,
         content shrinks, rail compacts). */
      .strct-modal__dialog--chromeless {
        /* +2px: the dialog's own border, so the CONTENT box (the wizard's
           container) still measures rail + content-min exactly. */
        width: calc(232px + var(--strct-wiz-content-min, 864px) + 2px);
        max-width: calc(100vw - 32px);
      }
      .strct-modal__dialog--chromeless:has(.strct-wiz__layout--aside) {
        width: calc(232px + var(--strct-wiz-content-min, 864px) + 280px + 2px);
      }
      .strct-modal__dialog--chromeless .strct-modal__body {
        padding: 0;
        overflow: hidden;
        display: flex;
        flex-direction: column;
        /* BUG-41-01: grow inside the dialog's flex column instead of sizing to
           content, so a tall step cannot push the wizard's footer past the
           dialog's clipped bottom edge. */
        flex: 1;
        min-height: 0;
      }
      .strct-modal__dialog--chromeless .strct-modal__body > * {
        flex: 1;
        min-height: 0;
      }
      .strct-modal__foot {
        display: flex;
        align-items: center;
        justify-content: flex-end;
        gap: var(--space-2);
        padding: var(--space-3) var(--space-4);
        border-top: 1px solid var(--b1);
        background: var(--bg-2);
      }
      @keyframes strct-modal-fade {
        from {
          opacity: 0;
        }
      }
      @keyframes strct-modal-rise {
        from {
          opacity: 0;
          transform: translateY(8px) scale(0.98);
        }
      }

      @media (prefers-reduced-motion: reduce) {
        .strct-modal__overlay,
        .strct-modal__dialog {
          animation: none;
        }
      }
    `,
  ],
})
export class StrctModal {
  private readonly appText = strctLabels('modal');

  private readonly elementRef = inject(ElementRef<HTMLElement>);
  private readonly doc = inject(DOCUMENT);

  /** Whether the panel is open (two-way). */
  readonly open = model(false);
  /** Dialog title. */
  readonly title = input('');
  /** Size variant (fixed scale; defaults to `sm` = 480px). Ignored by
   *  `chromeless`, which sizes from the wizard it hosts. */
  readonly size = input<StrctModalSize>('sm');
  /** Hide the footer slot. */
  readonly hideFooter = input(false, { transform: booleanAttribute });
  /**
   * Wizard-hosting mode: no head, no body padding, no footer — the projected
   * content (a `flush` vertical wizard) is the dialog surface. `title` still
   * names the dialog for assistive tech; backdrop/Escape dismissal follow
   * `dismissible` as usual.
   *
   * The dialog's width comes from the wizard's geometry, not from `size`:
   * rail + `--strct-wiz-content-min` (default 864px) [+ aside]. To change it,
   * set that variable on this `strct-modal` or an ancestor — the dialog reads
   * it on itself, so setting it on the `strct-wizard` inside does not reach it.
   */
  readonly chromeless = input(false, { transform: booleanAttribute });
  /** Accessible label of the X close button (localizable). */
  readonly closeLabel = input(this.appText.closeLabel ?? 'Close');
  /**
   * Allow closing via a backdrop click / the Escape key. **Off by default** —
   * a modal closes only through its X button or an explicit action button, so a
   * stray click outside (or Escape) never discards in-progress work. Set
   * `dismissible` for lightweight, transient dialogs where quick dismissal is fine.
   */
  readonly dismissible = input(false, { transform: booleanAttribute });
  /**
   * Escape closes the dialog. Defaults to `dismissible`; set it on its own for
   * a window that should close on Escape — nothing is lost — but not on a
   * stray click outside it. An Escape a focused control already handled
   * (`defaultPrevented`) is left alone.
   */
  readonly closeOnEscape = input<boolean | null, boolean | string | null | undefined>(null, {
    transform: (v) => (v === null || v === undefined ? null : booleanAttribute(v)),
  });
  /** A click on the backdrop closes it. Defaults to `dismissible`. */
  readonly closeOnBackdrop = input<boolean | null, boolean | string | null | undefined>(null, {
    transform: (v) => (v === null || v === undefined ? null : booleanAttribute(v)),
  });
  /** Allow repositioning the dialog by dragging its header (mouse + touch). */
  readonly draggable = input(false, { transform: booleanAttribute });
  /** Extra class(es) added to the dialog panel — style it from app-global CSS. */
  readonly panelClass = input('');
  /** Extra class(es) added to the backdrop / overlay. */
  readonly backdropClass = input('');
  /** Built-in look: `glass` is a theme-aware frosted preset (translucent panel + blurred backdrop). */
  readonly variant = input<'solid' | 'glass'>('solid');
  /** Emitted when the alert is dismissed. */
  readonly closed = output<void>();

  /** Lazily rendered body, if one is provided (see {@link StrctModalContent}). */
  protected readonly lazyContent = contentChild(StrctModalContent);

  // Dev mode only: `size` is accepted alongside `chromeless` but cannot apply.
  private readonly sizeDiagnostic =
    typeof ngDevMode !== 'undefined' && ngDevMode
      ? effect(() => {
          const size = this.size();
          if (this.chromeless() && size !== 'sm') {
            strctDevWarn(
              `modal:chromeless-size:${size}`,
              `[strct-modal] size="${size}" has no effect with chromeless: a chromeless ` +
                `dialog sizes itself from the wizard it hosts (rail + --strct-wiz-content-min, ` +
                `default 864px). To change its width, set --strct-wiz-content-min on the ` +
                `strct-modal or an ancestor — on the strct-wizard alone it does not reach ` +
                `the dialog.`,
            );
          }
        })
      : null;

  protected readonly titleId = `strct-modal-${++modalCounter}`;
  /** Element that had focus before the dialog opened, restored on close. */
  private previousActive: HTMLElement | null = null;
  /** Whether this instance currently holds a scroll lock. */
  private locked = false;

  constructor() {
    effect(() => {
      const open = this.open();
      if (open && !this.locked) {
        this.locked = true;
        // Position is per-open: every open starts centered again.
        this.dragOffset.set({ x: 0, y: 0 });
        this.dragStart = null;
        lockBodyScroll(this.doc);
        this.previousActive = this.doc.activeElement as HTMLElement | null;
        openModalStack.push(this);
        // Move focus into the dialog once it has rendered.
        setTimeout(() => this.focusInitial());
      } else if (!open && this.locked) {
        this.locked = false;
        unlockBodyScroll(this.doc);
        removeOpenModal(this);
        if (this.previousActive) {
          this.previousActive.focus?.();
          this.previousActive = null;
        }
      }
    });

    // Release the lock if the modal is destroyed while still open.
    inject(DestroyRef).onDestroy(() => {
      removeOpenModal(this);
      if (this.locked) {
        this.locked = false;
        unlockBodyScroll(this.doc);
      }
    });
  }

  close(): void {
    this.open.set(false);
    this.closed.emit();
  }

  protected onBackdrop(event?: Event): void {
    // Only act on interactions that originated on the overlay itself — a real
    // backdrop click, or Enter/Space while the backdrop is focused. Ignore events
    // that bubbled up from a child (e.g. a space typed in an input/textarea).
    //
    // This test is the whole reason the dialog needs no `stopPropagation` of
    // its own, and it must not get one: until 7.29.0 the dialog stopped every
    // click, so no click inside a modal ever reached `document`, and the
    // thirteen components that close their popup from a
    // `@HostListener('document:click')` could not close it while the modal was
    // open (BUG-87-01). A click in the dialog now travels as it should and is
    // ignored here, where it was already being ignored.
    if (event && event.target !== event.currentTarget) return;
    if (this.closeOnBackdrop() ?? this.dismissible()) this.close();
  }

  protected onEscape(event?: Event): void {
    // A control that used Escape first keeps it: a searchbox that clears
    // marks the event handled (it did not, until 5.23.0).
    if (event?.defaultPrevented) return;
    // An IME composition ends on Escape, and the keystroke is the composer's.
    if ((event as KeyboardEvent | undefined)?.isComposing) return;
    // An Escape raised inside another surface on top — a command palette
    // opened over this modal, a menu, a listbox — belongs to that surface.
    // isTopmostModal only knows about modals, so the palette's Escape used to
    // close the palette AND the modal. An Escape with the focus on nothing in
    // particular is still ours.
    const target = event?.target;
    const surface =
      target instanceof Element
        ? target.closest('[role="dialog"], [role="menu"], [role="listbox"], [role="tree"]')
        : null;
    const dialog = (this.elementRef.nativeElement as HTMLElement).querySelector(
      '.strct-modal__dialog',
    );
    if (surface && dialog && surface !== dialog && !dialog.contains(surface)) return;
    // With several modals open, only the topmost one reacts to Escape.
    const allowed = this.closeOnEscape() ?? this.dismissible();
    if (this.open() && allowed && isTopmostModal(this)) this.close();
  }

  /** Wrap Tab focus within the dialog. */
  protected onTab(event: Event): void {
    const e = event as KeyboardEvent;
    const items = this.focusable();
    if (!items.length) {
      e.preventDefault();
      return;
    }
    const first = items[0];
    const last = items[items.length - 1];
    const active = this.doc.activeElement;
    if (e.shiftKey && (active === first || !this.dialog()?.contains(active))) {
      e.preventDefault();
      last.focus();
    } else if (!e.shiftKey && active === last) {
      e.preventDefault();
      first.focus();
    }
  }

  // ── Drag-to-reposition (opt-in via `draggable`) ─────
  /** Dialog translation from its centered position; reset on every open. */
  private readonly dragOffset = signal({ x: 0, y: 0 });
  /** Pointer + clamp bounds captured at drag start; null while not dragging. */
  private dragStart: {
    px: number;
    py: number;
    ox: number;
    oy: number;
    minX: number;
    maxX: number;
    minY: number;
    maxY: number;
  } | null = null;

  protected readonly dragTransform = computed(() => {
    const { x, y } = this.dragOffset();
    return x || y ? `translate(${x}px, ${y}px)` : null;
  });

  protected onHeadPointerDown(event: PointerEvent): void {
    if (!this.draggable()) return;
    // Only empty header space starts a drag — never the close button or other controls.
    if ((event.target as HTMLElement).closest('button, a, input, select, textarea')) return;
    const dialog = this.dialog();
    const view = this.doc.defaultView;
    if (!dialog || !view) return;
    const rect = dialog.getBoundingClientRect();
    const o = this.dragOffset();
    const pad = 8;
    this.dragStart = {
      px: event.clientX,
      py: event.clientY,
      ox: o.x,
      oy: o.y,
      // Allowed offset range keeping the dialog inside the viewport (pad margin).
      minX: o.x + pad - rect.left,
      maxX: o.x + view.innerWidth - pad - rect.right,
      minY: o.y + pad - rect.top,
      maxY: o.y + view.innerHeight - pad - rect.bottom,
    };
    (event.currentTarget as HTMLElement).setPointerCapture?.(event.pointerId);
    event.preventDefault();
  }

  protected onHeadPointerMove(event: PointerEvent): void {
    const s = this.dragStart;
    if (!s) return;
    // A dialog larger than the viewport pins to the axis midpoint instead.
    const clamp = (v: number, lo: number, hi: number) =>
      lo > hi ? (lo + hi) / 2 : Math.min(hi, Math.max(lo, v));
    this.dragOffset.set({
      x: clamp(s.ox + event.clientX - s.px, s.minX, s.maxX),
      y: clamp(s.oy + event.clientY - s.py, s.minY, s.maxY),
    });
  }

  protected onHeadPointerEnd(): void {
    this.dragStart = null;
  }

  private dialog(): HTMLElement | null {
    return this.elementRef.nativeElement.querySelector('.strct-modal__dialog');
  }

  private focusable(): HTMLElement[] {
    const dialog = this.dialog();
    if (!dialog) return [];
    return Array.from(
      dialog.querySelectorAll<HTMLElement>(
        'a[href],button:not([disabled]),input:not([disabled]),select:not([disabled]),textarea:not([disabled]),[tabindex]:not([tabindex="-1"])',
      ),
    ).filter((el) => el.offsetParent !== null || el === this.doc.activeElement);
  }

  private focusInitial(): void {
    const items = this.focusable();
    (items[0] ?? this.dialog())?.focus();
  }
}
