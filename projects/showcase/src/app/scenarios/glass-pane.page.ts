import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { StrctButton, StrctModal } from 'strct';

/**
 * Scenario: FR-93-01 — a glass the operator is meant to read through.
 *
 * HyperStruct puts its whole interface behind glass while the appliance does
 * not answer. The values behind it are the last ones it managed to read, and
 * they are exactly what the operator still needs while they wait, so the
 * glass has to hide the interface without hiding the numbers.
 *
 * Everything a gate needs is on this one page. `#behind` holds the text to be
 * read through the glass — 13px and 11px, the two sizes the filed report
 * measured — and it sits to the left of centre so the capsule never covers
 * it. The three buttons set the strength; `scripts/glass-readable.mjs` clicks
 * them and screenshots `#behind` through each, in all six schemes, because a
 * blur composites in the compositor and no computed style reports what it did
 * to the pixels.
 */
@Component({
  selector: 'app-glass-pane-scenario',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [StrctModal, StrctButton],
  template: `
    <header class="gp__head">
      <h1 class="gp__title">A glass you can read through</h1>
      <p class="gp__sub">
        A modal that stands for a state of the whole app rather than for a question. The operator
        cannot close it; the app lifts it when the appliance answers again.
      </p>
      <div class="gp__controls">
        <button strct-button id="glass-none" size="sm" (click)="strength.set(null)">
          No glass
        </button>
        <button strct-button id="glass-light" size="sm" (click)="strength.set('light')">
          Light
        </button>
        <button strct-button id="glass-frosted" size="sm" (click)="strength.set('frosted')">
          Frosted
        </button>
      </div>
    </header>

    <!-- The values the operator still needs while they wait. Left of centre,
         so the capsule floats beside them rather than over them. -->
    <section class="gp__behind" id="behind" aria-label="Last known values">
      <h2 class="gp__h2">Last known</h2>
      <table class="gp__table" id="behind-text">
        <tbody>
          @for (row of readings; track row.name) {
            <tr>
              <td class="gp__name">{{ row.name }}</td>
              <td class="gp__value">{{ row.value }}</td>
            </tr>
          }
        </tbody>
      </table>
      <p class="gp__note" id="behind-small">
        Read 45 seconds before the appliance stopped answering. Values are not being refreshed.
      </p>
    </section>

    <strct-modal
      [open]="strength() !== null"
      variant="glass"
      [glassStrength]="strength() ?? 'frosted'"
      shape="capsule"
      [closable]="false"
      title="The appliance is not answering"
    >
      <p class="gp__msg">
        The interface is behind glass until the appliance answers again. Nothing has been lost — the
        values beside this panel are the last ones read.
      </p>
    </strct-modal>
  `,
  styles: [
    `
      :host {
        display: block;
        padding: var(--space-5);
        min-height: 100vh;
      }
      .gp__head {
        margin-bottom: var(--space-5);
      }
      .gp__title {
        margin: 0;
        font-size: var(--text-3xl);
        font-weight: 600;
      }
      .gp__sub {
        margin: var(--space-2) 0 0;
        max-width: 72ch;
        color: var(--t2);
        font-size: var(--text-md);
      }
      .gp__controls {
        display: flex;
        gap: var(--space-2);
        margin-top: var(--space-4);
      }
      /* Pinned to the viewport's left edge, not laid out in the page: the
         showcase shell puts a rail before the content, which pushed this
         into the middle of the window and under the centred capsule. The
         gate's crop was then half panel and half glass, and read the panel's
         own text as if it had been read through the glass. A fixed 380px at
         the left cannot meet a centred 480px panel at any width the gate
         uses, and the gate asserts the two rectangles stay apart. */
      .gp__behind {
        position: fixed;
        left: 16px;
        top: 120px;
        z-index: 1;
        width: 380px;
        padding: var(--space-4);
        border: 1px solid var(--b2);
        border-radius: var(--radius-lg);
        background: var(--bg-1);
      }
      .gp__h2 {
        margin: 0 0 var(--space-3);
        font-size: var(--text-lg);
        font-weight: 600;
      }
      /* 13px, the size the report measured, on the surface a table of readings
         actually sits on. */
      .gp__table {
        width: 100%;
        border-collapse: collapse;
        font-size: var(--text-md);
      }
      .gp__table td {
        padding: 5px 0;
        border-bottom: 1px solid var(--b1);
      }
      .gp__name {
        color: var(--t1);
      }
      .gp__value {
        text-align: end;
        color: var(--t1);
        font-family: var(--font-data);
        font-variant-numeric: tabular-nums;
      }
      /* 11px grey, the case the report found weakest at 1.5px of blur. */
      .gp__note {
        margin: var(--space-3) 0 0;
        font-size: var(--text-xs);
        color: var(--t2);
      }
      .gp__msg {
        margin: 0;
        font-size: var(--text-md);
        color: var(--t2);
      }
    `,
  ],
})
export class GlassPanePage {
  /** `null` is no glass at all — the control the two strengths are read against. */
  protected readonly strength = signal<'light' | 'frosted' | null>(null);

  protected readonly readings = [
    { name: 'Hypervisors up', value: '14 / 16' },
    { name: 'Datastore used', value: '62.4 TB' },
    { name: 'Running tasks', value: '3' },
    { name: 'Last successful read', value: '18:42:07' },
    { name: 'Replication lag', value: '0.8 s' },
    { name: 'Alarms', value: '2 warning' },
  ];
}
