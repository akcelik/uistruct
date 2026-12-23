import { ChangeDetectionStrategy, Component, computed, signal } from '@angular/core';
import { FormControl, FormsModule, ReactiveFormsModule } from '@angular/forms';
import {
  StrctButton,
  StrctCascadeOption,
  StrctCascadeSelect,
  StrctCheckbox,
  StrctChips,
  StrctColorPicker,
  StrctCombobox,
  StrctDatepicker,
  StrctDatetimePicker,
  StrctControlDescription,
  StrctField,
  StrctFieldHint,
  StrctFieldPrefix,
  StrctFieldSuffix,
  StrctFile,
  StrctInlineEdit,
  StrctInput,
  StrctInputMask,
  StrctInputOtp,
  StrctKnob,
  StrctNumber,
  StrctOption,
  StrctPassword,
  StrctRadio,
  StrctRadioGroup,
  StrctRange,
  StrctRating,
  StrctSegmented,
  StrctSegmentedOption,
  StrctSelect,
  StrctToggle,
  StrctValidationState,
  StrctTransfer,
  StrctTransferItem,
  StrctTreeNodeData,
  StrctTreeSelect,
  StrctBadge,
  StrctFieldValue,
} from 'strct';
import { DemoBlock, PageHeader } from '../ui/demo';

@Component({
  selector: 'app-forms-page',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    PageHeader,
    DemoBlock,
    FormsModule,
    ReactiveFormsModule,
    StrctButton,
    StrctControlDescription,
    StrctField,
    StrctFieldHint,
    StrctFieldPrefix,
    StrctFieldSuffix,
    StrctInput,
    StrctCheckbox,
    StrctToggle,
    StrctRadio,
    StrctRadioGroup,
    StrctSegmented,
    StrctSelect,
    StrctRange,
    StrctCombobox,
    StrctDatepicker,
    StrctPassword,
    StrctFile,
    StrctColorPicker,
    StrctCascadeSelect,
    StrctRating,
    StrctChips,
    StrctInputOtp,
    StrctKnob,
    StrctInputMask,
    StrctTransfer,
    StrctNumber,
    StrctDatetimePicker,
    StrctTreeSelect,
    StrctInlineEdit,
    StrctBadge,
    StrctFieldValue,
  ],
  template: `
    <app-page-header
      title="Forms"
      subtitle="Native controls styled by the strctInput directive, plus custom checkbox, toggle and radio components — all ControlValueAccessor-compatible."
    />

    <app-demo
      anchor="field"
      heading="Form field"
      description="Wrap any control for a consistent label, required marker, hint and error — aria-describedby and aria-invalid are wired automatically. Type an address without an @ to see the error state."
      code='<strct-field label="Email" required hint="…" [error]="err()"><input strctInput /></strct-field>'
    >
      <div class="field">
        <strct-field label="Email" required hint="We'll never share it." [error]="emailError()">
          <input
            strctInput
            type="email"
            placeholder="you@example.com"
            [ngModel]="fieldEmail()"
            (ngModelChange)="fieldEmail.set($event)"
          />
        </strct-field>
      </div>
    </app-demo>

    <app-demo
      anchor="field-validation"
      heading="Async validation state"
      description="A first-class checking → ok / warning / error affordance: a trailing spinner / check / warning plus the reason in the hint slot (aria-live). Simulate a live NTP-server reachability check:"
      code='<strct-field label="NTP server" [validationState]="probe()"><input strctInput /></strct-field>'
    >
      <div class="field">
        <strct-field
          label="NTP server"
          hint="We check reachability as you type."
          [validationState]="probe()"
        >
          <input strctInput placeholder="time.example.com" [(ngModel)]="ntpServer" />
        </strct-field>
        <div class="vstate-btns">
          <button strct-button size="sm" variant="flat" (click)="probe.set({ status: 'idle' })">
            Idle
          </button>
          <button
            strct-button
            size="sm"
            variant="flat"
            (click)="probe.set({ status: 'checking', message: 'Checking reachability…' })"
          >
            Checking
          </button>
          <button
            strct-button
            size="sm"
            variant="flat"
            (click)="probe.set({ status: 'ok', message: 'Reachable · stratum 3' })"
          >
            OK
          </button>
          <button
            strct-button
            size="sm"
            variant="flat"
            (click)="probe.set({ status: 'warning', message: 'High latency (420ms)' })"
          >
            Warning
          </button>
          <button
            strct-button
            size="sm"
            variant="flat"
            (click)="probe.set({ status: 'error', message: 'Unreachable' })"
          >
            Error
          </button>
        </div>
      </div>
    </app-demo>

    <app-demo
      anchor="field-inline"
      owner="field"
      heading="Label column (inline layout)"
      description='A long settings form reads as two columns: what the setting is, and its value. layout="inline" puts the label and its hint in a fixed-width column (--strct-field-label-w, 220px) and the control beside them, with a hairline between consecutive settings; the error still appears under the control, not under the label. Below 480px of field width it falls back to stacked, so the same form works in a drawer. Stacked stays the default — it suits short dialogs. Wrap a run in [strctFieldGroup] when the settings belong together and the hairlines get in the way. A row whose value is read-only here — a name, a badge, a switch that only shows state — projects it as [strctFieldValue], which puts it on the label&apos;s own line instead of 9px above it, where the control column centres on a 34px control. [strctFieldValue="control"] is the same slot holding a control rather than text: it is centred where a real control in this column would be, instead of sitting 8px low.'
      code='<strct-field layout="inline" label="vCPUs" hint="Cores presented to the guest.">&#10;  <input strctInput type="number" [(ngModel)]="cpus" />&#10;</strct-field>'
    >
      <div style="width: 100%;">
        <strct-field layout="inline" label="Display name" hint="Shown in the inventory.">
          <input strctInput [(ngModel)]="vmLabel" />
        </strct-field>
        <strct-field layout="inline" label="vCPUs" hint="Cores presented to the guest.">
          <input strctInput type="number" [(ngModel)]="vmCpus" />
        </strct-field>
        <strct-field
          layout="inline"
          label="Memory"
          hint="Between 512 MB and 1 TB."
          [error]="vmMemError()"
        >
          <input strctInput type="number" [(ngModel)]="vmMem" />
        </strct-field>
        <strct-field layout="inline" label="Boot firmware">
          <select strctInput [(ngModel)]="vmFirmware">
            <option value="uefi">UEFI</option>
            <option value="bios">BIOS</option>
          </select>
        </strct-field>
        <strct-field layout="inline" label="Notes" hint="Free text, kept with the VM.">
          <textarea strctInput rows="2" [(ngModel)]="vmNotes"></textarea>
        </strct-field>
        <strct-field layout="inline" label="Instance id">
          <span strctFieldValue class="strct-mono">vm-01m3e2e0000000000000000001</span>
        </strct-field>
        <strct-field layout="inline" label="Host key" hint="The appliance’s SSH host key.">
          <textarea strctInput mono rows="2" [(ngModel)]="hostKey"></textarea>
        </strct-field>
        <strct-field layout="inline" label="Scope">
          <span strctFieldValue="control">
            <strct-segmented
              [options]="scopeOptions"
              [ngModel]="scope()"
              (ngModelChange)="scope.set($event)"
            />
          </span>
        </strct-field>
        <strct-field layout="inline" label="Guest tools">
          <span strctFieldValue>
            <strct-badge status="success">Running</strct-badge>
            version 12.4.1
          </span>
        </strct-field>
      </div>
    </app-demo>

    <app-demo
      anchor="field-compact"
      owner="field"
      heading="Compact settings rows"
      description="FR-79-03: a settings window is a column of inline fields, and at 63&ndash;87px a row it holds seven of them. density=&quot;compact&quot; takes a row with a 34px control and a one-line hint to 42px of pitch: the separator between two rows is one --space-2 instead of 24px of margin plus padding, and the label+hint stack in the label column is exactly as tall as the control beside it. A hint too wide for the label column goes under the control instead of wrapping to a second and third line under the label &mdash; the component measures the hint's own width against the column, because CSS cannot ask whether a line wrapped. The hint is still the control's aria-describedby wherever it lands. Set it per row, or once for a whole form with provideStrctFieldDefaults({ density: &#39;compact&#39; })."
      code='providers: [provideStrctFieldDefaults({ density: &#39;compact&#39; })]&#10;&#10;<strct-field layout="inline" label="Memory" hint="512 MB to 1 TB.">&#10;  <input strctInput type="number" [(ngModel)]="mem" />&#10;</strct-field>'
    >
      <div class="fc-demo">
        <div class="fc-demo__col">
          <span class="fc-demo__cap">comfortable (default)</span>
          <div class="fc-demo__form" data-density="comfortable">
            <strct-field layout="inline" label="vCPUs" hint="Cores for the guest.">
              <input strctInput type="number" [(ngModel)]="cCpus" />
            </strct-field>
            <strct-field layout="inline" label="Memory" hint="512 MB to 1 TB.">
              <input strctInput type="number" [(ngModel)]="cMem" />
            </strct-field>
            <strct-field
              layout="inline"
              label="Smart paging"
              hint="Where the file goes when the guest is given less memory than it asked for."
            >
              <input strctInput [(ngModel)]="cPaging" />
            </strct-field>
          </div>
        </div>
        <div class="fc-demo__col">
          <span class="fc-demo__cap">compact</span>
          <div class="fc-demo__form" data-density="compact">
            <strct-field
              layout="inline"
              density="compact"
              label="vCPUs"
              hint="Cores for the guest."
            >
              <input strctInput type="number" [(ngModel)]="cCpus" />
            </strct-field>
            <strct-field layout="inline" density="compact" label="Memory" hint="512 MB to 1 TB.">
              <input strctInput type="number" [(ngModel)]="cMem" />
            </strct-field>
            <strct-field
              layout="inline"
              density="compact"
              label="Smart paging"
              hint="Where the file goes when the guest is given less memory than it asked for."
            >
              <input strctInput [(ngModel)]="cPaging" />
            </strct-field>
            <strct-field layout="inline" density="compact" label="Boot order">
              <select strctInput [(ngModel)]="cBoot">
                <option value="disk">Disk, network</option>
                <option value="net">Network, disk</option>
              </select>
            </strct-field>
            <strct-field layout="inline" density="compact" label="Instance id">
              <span strctFieldValue class="strct-mono">vm-01m3e2e00000000001</span>
            </strct-field>
          </div>
        </div>
      </div>
    </app-demo>

    <app-demo
      anchor="field-addons"
      owner="field"
      heading="Prefix and suffix"
      description="A unit belongs to its value's box. [strctFieldPrefix] and [strctFieldSuffix] render inside the control's border: the field takes the border, radius and focus ring over from the input, so one ring covers the value and its unit. A text addon joins the control's description — a screen reader hears “Minimum memory, MB” — while an addon holding its own control, such as a send button, stays a tab stop of its own and says nothing about the value."
      code='<strct-field label="Minimum memory">&#10;  <input strctInput type="number" [(ngModel)]="minMb" />&#10;  <span strctFieldSuffix>MB</span>&#10;</strct-field>'
    >
      <div class="field">
        <strct-field label="Minimum memory">
          <input strctInput type="number" [(ngModel)]="minMb" />
          <span strctFieldSuffix>MB</span>
        </strct-field>
        <strct-field label="Log directory" hint="Relative paths are resolved from the prefix.">
          <span strctFieldPrefix>/var/log/</span>
          <input strctInput [(ngModel)]="logDir" />
        </strct-field>
        <strct-field label="Ask">
          <input strctInput placeholder="Ask the assistant…" [(ngModel)]="askText" />
          <button strct-button strctFieldSuffix size="sm" variant="primary">Send</button>
        </strct-field>
      </div>
    </app-demo>

    <app-demo
      anchor="field-hint"
      owner="field"
      heading="A hint with markup in it"
      description="hint is a string, so a hint that names a thing in bold or links to where to fix it ends up as a loose paragraph under the field — one that no longer belongs to it, and that a screen reader never reads as its description. An <ng-template strctFieldHint> renders where the string hint renders, in the same style, and carries the same id, so it stays the control's description. It takes precedence over hint."
      code="<strct-field label=&quot;Switch name&quot;>&#10;  <input strctInput [(ngModel)]=&quot;switchName&quot; />&#10;  <ng-template strctFieldHint>Hosts that already have a switch named <strong>{{
        switchName()
      }}</strong> join it.</ng-template>&#10;</strct-field>"
    >
      <div class="field">
        <strct-field label="Switch name">
          <input strctInput [(ngModel)]="switchName" />
          <ng-template strctFieldHint>
            Hosts that already have a switch named <strong>{{ switchName() || 'vSwitch0' }}</strong>
            join it instead of creating a new one.
          </ng-template>
        </strct-field>
      </div>
    </app-demo>

    <app-demo
      anchor="input"
      heading="Input"
      description="Text input wearing the shared control style."
      code='<input strctInput placeholder="Your name" [(ngModel)]="name" />'
    >
      <div class="field">
        <input
          strctInput
          placeholder="Your name"
          [ngModel]="name()"
          (ngModelChange)="name.set($event)"
        />
        <span class="echo">value: {{ name() || '—' }}</span>
      </div>
    </app-demo>

    <app-demo anchor="textarea" heading="Textarea" description="Multi-line, vertically resizable.">
      <textarea strctInput rows="3" placeholder="Notes…"></textarea>
    </app-demo>

    <app-demo
      anchor="select"
      heading="Select"
      description="Select-only combobox: a token-styled listbox instead of the OS popup — ✓ on the current choice, typeahead, full keyboard. CVA-compatible."
      code='<strct-select [options]="regions" [(ngModel)]="region" placeholder="Pick a region" />'
    >
      <div class="field">
        <strct-field label="Region">
          <strct-select
            [options]="regionOptions"
            [ngModel]="region()"
            (ngModelChange)="region.set($event)"
            placeholder="Pick a region"
          />
        </strct-field>
        <span class="echo">value: {{ region() ?? '—' }}</span>
      </div>
    </app-demo>

    <app-demo
      anchor="native-select"
      heading="Native select"
      description="The strctInput-styled native select — the option popup is OS-drawn. Fine for dense/system contexts; prefer strct-select elsewhere."
      code='<select strctInput [(ngModel)]="region">…</select>'
    >
      <select strctInput [ngModel]="region()" (ngModelChange)="region.set($event)">
        <option [ngValue]="null" disabled hidden>Pick a region</option>
        <option value="eu">Europe</option>
        <option value="us">Americas</option>
        <option value="apac">Asia Pacific</option>
      </select>
    </app-demo>

    <app-demo
      anchor="checkbox"
      heading="Checkbox"
      description="Custom box with form binding."
      code='<strct-checkbox [(ngModel)]="agree">I agree</strct-checkbox>'
    >
      <div class="stack">
        <strct-checkbox [ngModel]="agree()" (ngModelChange)="agree.set($event)">
          Accept terms
        </strct-checkbox>
        <strct-checkbox [ngModel]="true" disabled>Pre-checked & disabled</strct-checkbox>
      </div>
    </app-demo>

    <app-demo anchor="toggle" heading="Toggle" description="On/off switch.">
      <div class="stack">
        <strct-toggle [ngModel]="notify()" (ngModelChange)="notify.set($event)">
          Email notifications
        </strct-toggle>
        <strct-toggle [ngModel]="false" disabled>Disabled</strct-toggle>
      </div>
    </app-demo>

    <app-demo
      anchor="radio"
      heading="Radio group"
      description="Single choice from a set."
      code='<strct-radio-group [(ngModel)]="size">…</strct-radio-group>'
    >
      <strct-radio-group [ngModel]="size()" (ngModelChange)="size.set($event)">
        <strct-radio [value]="'sm'">Small</strct-radio>
        <strct-radio [value]="'md'">Medium</strct-radio>
        <strct-radio [value]="'lg'">Large</strct-radio>
      </strct-radio-group>
      <span class="echo">selected: {{ size() }}</span>
    </app-demo>

    <app-demo
      anchor="radio-card"
      owner="radio"
      heading="Radio cards"
      description='A choice between a few kinds of thing, each needing a sentence to explain, is a set of radio cards — radio semantics with a card look. variant="card" on the group turns each option into a tile with room for an icon and a description; the tiles lay themselves out as many --strct-radio-card-min (220px) columns as fit, then stack. It stays a native radio group underneath: one tab stop, arrow keys move the choice, and the selected tile takes the accent border. Without the variant, nothing changes.'
      code='<strct-radio-group [(ngModel)]="kind" variant="card">&#10;  <strct-radio value="ldap" icon="users" description="Active Directory or any LDAP v3 directory.">LDAP</strct-radio>&#10;</strct-radio-group>'
    >
      <div style="width: 100%;">
        <strct-radio-group variant="card" [ngModel]="idKind()" (ngModelChange)="idKind.set($event)">
          <strct-radio
            value="ldap"
            icon="users"
            description="Active Directory or any LDAP v3 directory."
          >
            LDAP
          </strct-radio>
          <strct-radio
            value="oidc"
            icon="shieldCheck"
            description="Entra ID, Okta, Keycloak — any OpenID Connect provider."
          >
            OpenID Connect
          </strct-radio>
          <strct-radio value="local" icon="user">
            Local accounts
            <span strctControlDescription>
              Kept on this appliance only. <strong>No single sign-on.</strong>
            </span>
          </strct-radio>
        </strct-radio-group>
        <span class="echo">selected: {{ idKind() }}</span>
      </div>
    </app-demo>

    <app-demo
      anchor="control-description"
      owner="checkbox"
      heading="A description on a checkbox, toggle or radio"
      description="An option whose consequence needs a sentence carries that sentence as its description. It renders inside the control's own label — so clicking the sentence still toggles the option — and is tied to the control with aria-describedby rather than becoming part of its name. That replaces the wrapper pattern of an outer label with a muted span, which nests a label inside the component's own and doubles the accessible name. [strctControlDescription] projects one with markup in it."
      code='<strct-checkbox [(ngModel)]="net" description="The cluster networks, IP addresses and Windows Firewall.">Network</strct-checkbox>'
    >
      <div class="stack" style="max-width: 520px;">
        <strct-checkbox
          [ngModel]="valNetwork()"
          (ngModelChange)="valNetwork.set($event)"
          description="The cluster networks, IP addresses and Windows Firewall."
        >
          Network
        </strct-checkbox>
        <strct-checkbox
          [ngModel]="valStorage()"
          (ngModelChange)="valStorage.set($event)"
          description="Disks, storage pools and the resiliency settings of each volume."
        >
          Storage
        </strct-checkbox>
        <strct-toggle
          [ngModel]="rolling()"
          (ngModelChange)="rolling.set($event)"
          description="Hosts are put in maintenance one at a time, so the workload keeps running."
        >
          Rolling update
        </strct-toggle>
      </div>
    </app-demo>

    <app-demo
      anchor="segmented"
      heading="Segmented"
      description="One-of-N selection as a joined segmented control — for mode pickers and list filters. Keyboard accessible (role=radiogroup, arrow keys)."
      code='<strct-segmented [options]="filters" [(ngModel)]="filter" size="sm" />'
    >
      <div class="seg-demo">
        <strct-segmented
          [options]="[
            { value: false, label: 'Disabled' },
            { value: true, label: 'Enabled' },
          ]"
          [(ngModel)]="ntpEnabled"
        />
        <strct-segmented [options]="taskFilters" [(ngModel)]="filter" size="sm" />
        <span class="echo">NTP: {{ ntpEnabled() }} · filter: {{ filter() }}</span>
      </div>
    </app-demo>

    <app-demo
      anchor="range"
      heading="Slider"
      description="Range input with a filled track and live value. showValue prints the number; valueFormat says how it reads — memory is “4 GB” and a weight is “20%”, while the model stays the number."
      code='<strct-range [min]="1" [max]="64" [(ngModel)]="mem" showValue [valueFormat]="gb" />'
    >
      <div style="display: flex; flex-direction: column; gap: 18px; width: 100%; max-width: 420px">
        <strct-range
          [min]="0"
          [max]="100"
          [ngModel]="volume()"
          (ngModelChange)="volume.set($event)"
          showValue
        />
        <strct-range
          [min]="1"
          [max]="64"
          [step]="1"
          [ngModel]="memGb()"
          (ngModelChange)="memGb.set($event)"
          showValue
          [valueFormat]="formatGb"
        />
      </div>
    </app-demo>

    <app-demo
      anchor="combobox"
      heading="Combobox"
      description="Type to filter — the match is emphasised in each label, ✓ marks the current choice, and clearable adds an × reset. ControlValueAccessor-compatible."
      code='<strct-combobox [options]="cities" [(ngModel)]="city" clearable />'
    >
      <strct-combobox
        [options]="cities"
        [ngModel]="city()"
        (ngModelChange)="city.set($event)"
        placeholder="Search a city…"
        clearable
      />
      <span class="echo">value: {{ city() ?? '—' }}</span>
    </app-demo>

    <app-demo
      anchor="combobox-groups"
      owner="combobox"
      heading="Combobox — groups"
      description="Options carrying a group label render under headers; disabled options gray out and keyboard navigation skips them."
      code='<strct-combobox [options]="hosts" [(ngModel)]="host" />
// StrctOption = { value; label; disabled?; group? }'
    >
      <strct-combobox
        [options]="hostOptions"
        [ngModel]="host()"
        (ngModelChange)="host.set($event)"
        placeholder="Search a host…"
      />
      <span class="echo">value: {{ host() ?? '—' }}</span>
    </app-demo>

    <app-demo
      anchor="combobox-multiple"
      owner="combobox"
      heading="Combobox — multiple"
      description="Multi-select: the value is an array, picks render as removable chips, the list stays open while picking and Backspace removes the last chip."
      code='<strct-combobox [options]="tags" [(ngModel)]="vmTags" multiple />'
    >
      <strct-combobox
        [options]="tagOptions"
        [ngModel]="vmTags()"
        (ngModelChange)="vmTags.set($event)"
        placeholder="Add labels…"
        multiple
      />
      <span class="echo">value: {{ vmTags().length ? vmTags().join(', ') : '—' }}</span>
    </app-demo>

    <app-demo
      anchor="combobox-rich"
      owner="combobox"
      heading="Combobox — icons & descriptions"
      description="Options may carry a leading icon and a secondary description line — richer rows for pickers where the label alone is not enough."
      code='<strct-combobox [options]="images" [(ngModel)]="image" />
// StrctOption = { value; label; icon?; description? }'
    >
      <strct-combobox
        [options]="vmImages"
        [ngModel]="vmImage()"
        (ngModelChange)="vmImage.set($event)"
        placeholder="Pick a guest OS image…"
      />
      <span class="echo">value: {{ vmImage() ?? '—' }}</span>
    </app-demo>

    <app-demo
      anchor="combobox-custom"
      owner="combobox"
      heading="Combobox — custom values"
      description="allowCustomValue pins a Use “…” row to the list end while typing, so free-form text can be committed alongside the presets — Enter or click. The row hides on an exact label match."
      code='<strct-combobox [options]="dnsPresets" [(ngModel)]="dns" allowCustomValue clearable />'
    >
      <strct-combobox
        [options]="dnsPresets"
        [ngModel]="dns()"
        (ngModelChange)="dns.set($event)"
        placeholder="Pick or type a DNS server…"
        allowCustomValue
        clearable
      />
      <span class="echo">value: {{ dns() ?? '—' }}</span>
    </app-demo>

    <app-demo
      anchor="combobox-loading"
      owner="combobox"
      heading="Combobox — loading"
      description="The loading input shows a skeleton while options arrive — here a simulated fetch fills the datastore list ~2s after page load."
      code='<strct-combobox [options]="datastores()" [loading]="dsLoading()" [(ngModel)]="ds" />'
    >
      <strct-combobox
        [options]="dsOptions()"
        [loading]="dsLoading()"
        [ngModel]="datastore()"
        (ngModelChange)="datastore.set($event)"
        placeholder="Pick a datastore…"
      />
      <span class="echo">value: {{ datastore() ?? '—' }}</span>
    </app-demo>

    <app-demo
      anchor="combobox-states"
      owner="combobox"
      heading="Combobox — states"
      description="Disabled via the form control, and a localized emptyText when the filter matches nothing — try typing “xyz”."
      code='<strct-combobox [options]="cities" [formControl]="disabledCity" />
<strct-combobox [options]="cities" [(ngModel)]="city2" emptyText="Eşleşme yok" />'
    >
      <div class="stack" style="width: 100%; max-width: 320px;">
        <strct-combobox [options]="cities" [formControl]="disabledCity" />
        <strct-combobox
          [options]="cities"
          [ngModel]="city2()"
          (ngModelChange)="city2.set($event)"
          placeholder="Şehir ara — örn. “xyz”…"
          emptyText="Eşleşme yok"
        />
      </div>
    </app-demo>

    <app-demo
      anchor="datepicker"
      heading="Date picker"
      description="Calendar popover; value is an ISO date string."
      code='<strct-datepicker [(ngModel)]="date" />'
    >
      <strct-datepicker [ngModel]="date()" (ngModelChange)="date.set($event)" />
      <span class="echo">value: {{ date() || '—' }}</span>
    </app-demo>

    <app-demo
      anchor="password"
      heading="Password"
      description="Reveal toggle and an optional strength meter. It also says when Caps Lock is on — a browser cannot be asked for that state, only told it by a key event, so nothing is said until something has been typed into the field. The hint is the control's own description: it is announced politely when it appears, and a surrounding strct-field keeps it beside its own hint rather than replacing it. capsLockText renames it, an empty one draws nothing, and (capsLock) reports the change either way for a consumer putting its own words somewhere else."
      code='<strct-password [(ngModel)]="pw" meter (capsLock)="caps.set($event)" />'
    >
      <strct-password
        [ngModel]="pw()"
        (ngModelChange)="pw.set($event)"
        placeholder="Enter a password"
        meter
        (capsLock)="capsOn.set($event)"
      />
      <span class="echo">{{
        capsOn() ? 'capsLock → true' : 'Type with Caps Lock on to see the hint.'
      }}</span>
    </app-demo>

    <app-demo
      anchor="file"
      heading="File upload"
      description="Drag and drop or browse; shows selected files. Value is a File[]."
      code='<strct-file [(ngModel)]="files" multiple />'
    >
      <strct-file [ngModel]="files()" (ngModelChange)="files.set($event)" multiple />
    </app-demo>

    <app-demo
      anchor="colorpicker"
      heading="Color picker"
      description="Preset swatches plus a hex field. Value is a #rrggbb string."
      code='<strct-color-picker [(ngModel)]="color" />'
    >
      <strct-color-picker [ngModel]="color()" (ngModelChange)="color.set($event)" />
      <span class="echo">value: {{ color() || '—' }}</span>
    </app-demo>

    <app-demo
      anchor="cascade"
      heading="Cascade select"
      description="Pick a leaf from nested groups — e.g. a port group under a virtual switch."
      code='<strct-cascade-select [options]="switches" [(ngModel)]="portGroup" />'
    >
      <strct-cascade-select
        [options]="switches"
        [ngModel]="portGroup()"
        (ngModelChange)="portGroup.set($event)"
        placeholder="Select a port group…"
      />
      <span class="echo">value: {{ portGroup() ?? '—' }}</span>
    </app-demo>

    <app-demo
      anchor="rating"
      heading="Rating"
      description="Star rating; click the active star again to clear."
      code='<strct-rating [(ngModel)]="score" />'
    >
      <strct-rating [ngModel]="score()" (ngModelChange)="score.set($event)" />
      <span class="echo">value: {{ score() }}</span>
    </app-demo>

    <app-demo
      anchor="chips"
      heading="Chips"
      description="Type a tag and press Enter; Backspace removes the last. Value is a string[]."
      code='<strct-chips [(ngModel)]="labels" placeholder="Add a tag…" />'
    >
      <strct-chips
        [ngModel]="labels()"
        (ngModelChange)="labels.set($event)"
        placeholder="Add a tag…"
      />
      <span class="echo">value: [{{ labels().join(', ') }}]</span>
    </app-demo>

    <app-demo
      anchor="otp"
      heading="Input OTP"
      description="One-time-password boxes with auto-advance, backspace and paste. fill spans the row, so the code lines up with a full-width button under it instead of huddling at the start — the cells grow with it and keep their shape."
      code='<strct-input-otp [length]="6" [(ngModel)]="code" fill />'
    >
      <strct-input-otp [length]="6" [ngModel]="code()" (ngModelChange)="code.set($event)" />
      <span class="echo">value: {{ code() || '—' }}</span>
      <div style="width: 100%; max-width: 320px; margin-top: 16px">
        <strct-input-otp
          [length]="6"
          fill
          [ngModel]="code2()"
          (ngModelChange)="code2.set($event)"
        />
        <button strct-button variant="primary" style="width: 100%; margin-top: 10px">Verify</button>
      </div>
    </app-demo>

    <app-demo
      anchor="otp-row"
      owner="otp"
      heading="The row's shape, and where it sits"
      description='BUG-80-03 / FR-80-06: fill spans the field so the code lines up with the button under it, and it used to do that by widening the boxes alone &mdash; 59&times;46 in a 420px form, a landscape tile that read as pressed flat. Now the cells grow with the row and keep their 40&times;46 ratio up to a cap of 48px, and the width past the cap goes into the gaps, so the first and the last cell still sit on the row&apos;s edges. A row that is not filled is one control in the middle of a centred card: align places it (start, the default, moves nothing). size="lg" draws a 48&times;56 cell with the larger glyph &mdash; a bigger code row without a stretched one.'
      code='<strct-input-otp fill [length]="6" [groupSize]="3" [(ngModel)]="code" />&#10;<strct-input-otp align="center" size="lg" [length]="6" [(ngModel)]="code" />'
    >
      <div class="otpr-demo">
        <div class="otpr-demo__group" data-otp-group="fill">
          <div class="otpr-demo__case otpr-demo__case--300" data-otp="fill-300">
            <span class="otpr-demo__cap">fill &mdash; 300px, the row the code just fits</span>
            <strct-input-otp
              fill
              [length]="6"
              [groupSize]="3"
              [ngModel]="codeFill()"
              (ngModelChange)="codeFill.set($event)"
            />
            <button strct-button variant="primary" class="otpr-demo__btn">Verify</button>
          </div>
          <div class="otpr-demo__case otpr-demo__case--420" data-otp="fill-420">
            <span class="otpr-demo__cap">fill &mdash; 420px, the cells grow to the cap</span>
            <strct-input-otp
              fill
              [length]="6"
              [groupSize]="3"
              [ngModel]="codeFill()"
              (ngModelChange)="codeFill.set($event)"
            />
            <button strct-button variant="primary" class="otpr-demo__btn">Verify</button>
          </div>
          <div class="otpr-demo__case otpr-demo__case--560" data-otp="fill-560">
            <span class="otpr-demo__cap">fill &mdash; 560px, the rest goes into the gaps</span>
            <strct-input-otp
              fill
              [length]="6"
              [groupSize]="3"
              [ngModel]="codeFill()"
              (ngModelChange)="codeFill.set($event)"
            />
            <button strct-button variant="primary" class="otpr-demo__btn">Verify</button>
          </div>
        </div>
        <div class="otpr-demo__group" data-otp-group="place">
          <div class="otpr-demo__case otpr-demo__case--420" data-otp="start-420">
            <span class="otpr-demo__cap">align="start" (default)</span>
            <strct-field label="Verification code">
              <strct-input-otp
                [length]="6"
                [groupSize]="3"
                [ngModel]="codeAlign()"
                (ngModelChange)="codeAlign.set($event)"
              />
            </strct-field>
          </div>
          <div class="otpr-demo__case otpr-demo__case--420" data-otp="center-420">
            <span class="otpr-demo__cap">align="center"</span>
            <strct-field label="Verification code">
              <strct-input-otp
                align="center"
                [length]="6"
                [groupSize]="3"
                [ngModel]="codeAlign()"
                (ngModelChange)="codeAlign.set($event)"
              />
            </strct-field>
          </div>
          <div class="otpr-demo__case otpr-demo__case--420" data-otp="end-420">
            <span class="otpr-demo__cap">align="end"</span>
            <strct-field label="Verification code">
              <strct-input-otp
                align="end"
                [length]="6"
                [groupSize]="3"
                [ngModel]="codeAlign()"
                (ngModelChange)="codeAlign.set($event)"
              />
            </strct-field>
          </div>
          <div class="otpr-demo__case otpr-demo__case--420" data-otp="fill-center-420">
            <span class="otpr-demo__cap"
              >fill with align="center" &mdash; the row already spans it</span
            >
            <strct-field label="Verification code">
              <strct-input-otp
                fill
                align="center"
                [length]="6"
                [groupSize]="3"
                [ngModel]="codeAlign()"
                (ngModelChange)="codeAlign.set($event)"
              />
            </strct-field>
          </div>
          <div class="otpr-demo__case otpr-demo__case--420" data-otp="lg-420">
            <span class="otpr-demo__cap">size="lg" with align="center"</span>
            <strct-field label="Verification code">
              <strct-input-otp
                size="lg"
                align="center"
                [length]="6"
                [groupSize]="3"
                [ngModel]="codeLg()"
                (ngModelChange)="codeLg.set($event)"
              />
            </strct-field>
          </div>
        </div>
      </div>
    </app-demo>

    <app-demo
      anchor="knob"
      heading="Knob"
      description="Rotary dial — drag, use the arrow keys, or scroll. CVA-compatible."
      code='<strct-knob [min]="0" [max]="100" [(ngModel)]="fan" label="Fan" />'
    >
      <strct-knob
        [ngModel]="fan()"
        (ngModelChange)="fan.set($event)"
        label="Fan %"
        status="accent"
      />
      <strct-knob
        [ngModel]="temp()"
        (ngModelChange)="temp.set($event)"
        [min]="0"
        [max]="120"
        label="°C"
        status="warning"
      />
    </app-demo>

    <app-demo
      anchor="inputmask"
      heading="Input mask"
      description="Formatted entry. Tokens: 9 = digit, A = letter, * = alphanumeric; the rest are literals."
      code='<strct-input-mask mask="(999) 999 99 99" [(ngModel)]="phone" />'
    >
      <div class="field">
        <span class="echo">Phone</span>
        <strct-input-mask
          mask="(999) 999 99 99"
          [ngModel]="phone()"
          (ngModelChange)="phone.set($event)"
        />
      </div>
      <div class="field">
        <span class="echo">National ID (TR)</span>
        <strct-input-mask
          mask="99999999999"
          [ngModel]="tckn()"
          (ngModelChange)="tckn.set($event)"
        />
      </div>
      <div class="field">
        <span class="echo">Card</span>
        <strct-input-mask
          mask="9999 9999 9999 9999"
          [ngModel]="card()"
          (ngModelChange)="card.set($event)"
        />
      </div>
      <div class="field">
        <span class="echo">MAC address</span>
        <strct-input-mask
          mask="HH:HH:HH:HH:HH:HH"
          uppercase
          [ngModel]="mac()"
          (ngModelChange)="mac.set($event)"
        />
      </div>
      <div class="field">
        <span class="echo">WWPN</span>
        <strct-input-mask
          mask="HH:HH:HH:HH:HH:HH:HH:HH"
          uppercase
          [ngModel]="wwpn()"
          (ngModelChange)="wwpn.set($event)"
        />
      </div>
    </app-demo>

    <app-demo
      anchor="number"
      heading="Number"
      description="Numeric stepper — −/+ buttons flanking a free-form field; ArrowUp/Down step, PageUp/Down jump 10×, Home/End hit the bounds. Text the operator typed clamps to min/max on blur, and the buttons clamp at once. A value the form writes is shown as written even outside the bounds, and the control then reports itself invalid — the second field holds a stored 100 under [max]=64. CVA-compatible, with min/max errors through NG_VALIDATORS. ariaLabel names the field where it is not inside a strct-field — in a grid cell, or beside a label it does not own."
      code='<strct-number [min]="1" [max]="16" [step]="2" [(ngModel)]="vcpus" ariaLabel="vCPUs" />'
    >
      <div class="field">
        <strct-number
          [min]="1"
          [max]="16"
          [step]="2"
          ariaLabel="vCPUs"
          [ngModel]="vcpus()"
          (ngModelChange)="vcpus.set($event)"
        />
        <span class="echo">value: {{ vcpus() ?? '—' }}</span>
      </div>
      <div class="field">
        <strct-number
          [max]="64"
          [step]="4"
          ariaLabel="Stored vCPUs"
          [ngModel]="storedVcpus()"
          (ngModelChange)="storedVcpus.set($event)"
        />
        <span class="echo">stored: {{ storedVcpus() ?? '—' }} · max 64</span>
      </div>
    </app-demo>

    <app-demo
      anchor="number-text"
      heading="Number — what the text means"
      description="BUG-89-02. One grammar for typed text: an optional −, digits, and at most one separator (. or ,) with no more fraction digits than step has. No grouping, no exponent, no 0x, no inner spaces. So the first field — a disk size that steps by whole gigabytes — refuses 2.048 instead of quietly holding two gigabytes where the operator meant two thousand and forty-eight, and the second takes either separator because it steps by thousandths. Text the field will not take holds NaN, never the last value and never empty: an empty field is a valid answer in many forms, and unreadable text must not be saved as one. The error comes through NG_VALIDATORS as { parse: { text } }, and blur keeps the rejected text on screen so the operator can see what was not taken."
      code='<strct-number [min]="1" [max]="65536" [step]="1" [(ngModel)]="sizeGb" />'
    >
      <div class="field">
        <strct-number
          [min]="1"
          [max]="65536"
          [step]="1"
          ariaLabel="Shared disk size in GB"
          [ngModel]="sizeGb()"
          (ngModelChange)="sizeGb.set($event)"
        />
        <span class="echo">size: {{ held(sizeGb()) }} · steps by 1 GB</span>
      </div>
      <div class="field">
        <strct-number
          [min]="0"
          [max]="10"
          [step]="0.001"
          ariaLabel="Share of the host"
          [ngModel]="share()"
          (ngModelChange)="share.set($event)"
        />
        <span class="echo">share: {{ held(share()) }} · steps by 0.001</span>
      </div>
    </app-demo>

    <app-demo
      anchor="datetime-picker"
      heading="Datetime picker"
      description="Date + time in one control: the calendar popover plus hour/minute selects under a shared field skin. minuteStep sets the minute granularity; the value is an ISO local datetime string."
      code='<strct-datetime-picker [(ngModel)]="start" [minuteStep]="15" />'
    >
      <div class="field">
        <strct-datetime-picker
          [minuteStep]="15"
          [ngModel]="maintStart()"
          (ngModelChange)="maintStart.set($event)"
        />
        <span class="echo">value: {{ maintStart() || '—' }}</span>
      </div>
    </app-demo>

    <app-demo
      anchor="tree-select"
      heading="Tree select"
      description="A tree picker in a dropdown: the trigger button opens a panel hosting the data-driven tree, and the picked node's full label path shows in the field. CVA-compatible single-select of the node key."
      code='<strct-tree-select [nodes]="inventory" [(ngModel)]="hostId" clearable />'
    >
      <div class="field">
        <strct-tree-select
          [nodes]="tsNodes"
          [ngModel]="tsHost()"
          (ngModelChange)="tsHost.set($event)"
          placeholder="Pick a host…"
          clearable
        />
        <span class="echo">value: {{ tsHost() ?? '—' }}</span>
      </div>
    </app-demo>

    <app-demo
      anchor="inline-edit"
      heading="Inline edit"
      description="Click-to-edit text: a pencil affordance appears on hover/focus and swaps in an input — Enter or blur commits, Escape cancels. The committed value is announced in a live region. CVA-compatible."
      code='<strct-inline-edit [(ngModel)]="vmName" placeholder="Unnamed VM" />'
    >
      <div class="field">
        <strct-inline-edit
          [ngModel]="vmName()"
          (ngModelChange)="vmName.set($event)"
          placeholder="Unnamed VM"
        />
        <span class="echo">value: {{ vmName() || '—' }}</span>
      </div>
    </app-demo>

    <app-demo
      anchor="transfer"
      heading="Transfer"
      description="Dual-list picklist for membership editing — assign hosts to a cluster. Checkbox multi-select, move buttons, a searchbox per side; [(assigned)] is the two-way id set."
      code='<strct-transfer [items]="hosts" [(assigned)]="clusterHosts" (moved)="log($event)" />'
    >
      <div style="width: 100%; max-width: 640px; display: flex; flex-direction: column; gap: 8px;">
        <strct-transfer [items]="tfHosts" [(assigned)]="tfAssigned" />
        <span class="echo">assigned: {{ tfAssigned().join(', ') || '—' }}</span>
      </div>
    </app-demo>
  `,
  styles: [
    `
      .fc-demo {
        display: flex;
        gap: 32px;
        flex-wrap: wrap;
        align-items: flex-start;
      }
      .fc-demo__col {
        display: flex;
        flex-direction: column;
        gap: 8px;
      }
      .fc-demo__cap {
        font-size: var(--text-sm);
        color: var(--t3);
      }
      /* The width the settings window gives the form, so the label column is
         the one the hint is measured against. */
      .fc-demo__form {
        width: 520px;
        max-width: 100%;
      }
      /* The widths BUG-80-03 and FR-80-06 were measured at: the row the code
         just fits, a sign-in card, and a wide one. */
      .otpr-demo {
        display: flex;
        flex-direction: column;
        gap: 32px;
      }
      .otpr-demo__group {
        display: flex;
        flex-wrap: wrap;
        gap: 28px 32px;
        align-items: flex-start;
      }
      .otpr-demo__case {
        display: flex;
        flex-direction: column;
        gap: 8px;
      }
      .otpr-demo__case--300 {
        width: 300px;
      }
      .otpr-demo__case--420 {
        width: 420px;
      }
      .otpr-demo__case--560 {
        width: 560px;
      }
      .otpr-demo__cap {
        font-size: var(--text-sm);
        color: var(--t3);
      }
      .otpr-demo__btn {
        width: 100%;
      }
      .field {
        display: flex;
        flex-direction: column;
        gap: 8px;
        width: 100%;
        max-width: 320px;
      }
      .stack {
        display: flex;
        flex-direction: column;
        gap: 12px;
      }
      .echo {
        font-size: 12px;
        color: var(--t2);
        font-family: var(--font-data);
      }
      select,
      textarea,
      input {
        max-width: 320px;
      }
      .seg-demo {
        display: flex;
        flex-direction: column;
        gap: 14px;
        align-items: flex-start;
      }
      .vstate-btns {
        display: flex;
        flex-wrap: wrap;
        gap: 6px;
        margin-top: 10px;
      }
    `,
  ],
})
export class FormsPage {
  protected readonly tfHosts: StrctTransferItem[] = [
    { id: 'hv-01', label: 'hv-01.dc-east', icon: 'host' },
    { id: 'hv-02', label: 'hv-02.dc-east', icon: 'host' },
    { id: 'hv-03', label: 'hv-03.dc-east', icon: 'host' },
    { id: 'hv-04', label: 'hv-04.dc-west', icon: 'host' },
    { id: 'hv-05', label: 'hv-05.dc-west', icon: 'host', disabled: true },
  ];
  protected readonly tfAssigned = signal<string[]>(['hv-01']);

  // FR-48-05 / 06 / 07 — a settings form, a unit in the box, a hint with markup.
  protected readonly idKind = signal('ldap');
  protected readonly valNetwork = signal(true);
  protected readonly valStorage = signal(false);
  protected readonly rolling = signal(true);
  protected readonly vmLabel = signal('web-01');
  protected readonly vmCpus = signal(4);
  protected readonly vmMem = signal(8192);
  protected readonly vmFirmware = signal('uefi');
  // FR-79-03 — the compact settings rows. "Smart paging" is the hint that is
  // wider than a 220px label column, which is the case the component has to
  // measure rather than wrap.
  protected readonly cCpus = signal(8);
  protected readonly cMem = signal(65536);
  protected readonly cPaging = signal('C:\\ProgramData\\Microsoft\\Windows\\Hyper-V');
  protected readonly cBoot = signal('disk');
  protected readonly vmNotes = signal('');
  protected readonly hostKey = signal('ssh-ed25519 AAAAC3NzaC1lZDI1NTE5AAAAIL8k2v9h6Q0fJp7T3xW1');
  protected readonly scope = signal('all');
  protected readonly scopeOptions = [
    { value: 'all', label: 'All' },
    { value: 'cluster', label: 'This cluster' },
  ];
  protected readonly vmMemError = computed(() =>
    Number(this.vmMem()) < 512 ? 'At least 512 MB.' : '',
  );
  protected readonly minMb = signal(1024);
  protected readonly logDir = signal('uistruct');
  protected readonly askText = signal('');
  protected readonly switchName = signal('vSwitch0');

  protected readonly fieldEmail = signal('');
  protected readonly emailError = computed(() => {
    const v = this.fieldEmail();
    return v && !v.includes('@') ? 'Enter a valid email address.' : '';
  });

  protected readonly name = signal('');
  protected readonly region = signal<string | null>(null);
  protected readonly regionOptions: StrctOption[] = [
    { value: 'eu', label: 'Europe' },
    { value: 'us', label: 'Americas' },
    { value: 'apac', label: 'Asia Pacific' },
    { value: 'moon', label: 'Moon (coming soon)', disabled: true },
  ];
  protected readonly agree = signal(false);
  protected readonly notify = signal(true);
  protected readonly size = signal('md');
  protected readonly ntpServer = signal('');
  protected readonly probe = signal<StrctValidationState>({ status: 'idle' });
  protected readonly ntpEnabled = signal<unknown>(true);
  protected readonly filter = signal<unknown>('all');
  protected readonly taskFilters: StrctSegmentedOption[] = [
    { value: 'all', label: 'All' },
    { value: 'active', label: 'Active' },
    { value: 'failed', label: 'Failed' },
  ];
  protected readonly volume = signal(60);
  protected readonly memGb = signal(4);
  /** A slider's label is a quantity, not a number — FR-49-10. */
  protected readonly formatGb = (v: number) => (v >= 1024 ? `${v / 1024} TB` : `${v} GB`);
  protected readonly city = signal<unknown>(null);
  protected readonly date = signal('');
  protected readonly pw = signal('');
  protected readonly capsOn = signal(false);
  protected readonly files = signal<File[]>([]);
  protected readonly color = signal('#7b9ec8');
  protected readonly portGroup = signal<unknown>(null);
  protected readonly score = signal(3);
  protected readonly labels = signal<string[]>(['production', 'eu-west']);
  protected readonly code = signal('');
  protected readonly code2 = signal('');
  // BUG-80-03 / FR-80-06 — the filled rows share one code, the placed rows
  // another, so typing in a case shows the row it is about, not eight rows.
  protected readonly codeFill = signal('4719');
  protected readonly codeAlign = signal('82');
  protected readonly codeLg = signal('503');
  protected readonly fan = signal(45);
  protected readonly temp = signal(60);
  protected readonly phone = signal('');
  protected readonly tckn = signal('');
  protected readonly card = signal('');
  protected readonly mac = signal('');
  protected readonly wwpn = signal('');

  // A catalogue that once allowed 100 now caps at 64. The field shows 100 and
  // marks itself invalid; it does not quietly become 64 (BUG-88-02).
  protected readonly storedVcpus = signal<number | null>(100);
  protected readonly sizeGb = signal<number | null>(2048);
  protected readonly share = signal<number | null>(1.5);
  /** What the form holds — and "NaN" is a thing it can hold (BUG-89-02). */
  protected readonly held = (v: number | null) =>
    v === null ? '— (empty)' : Number.isNaN(v) ? 'NaN (not a number)' : String(v);
  protected readonly vcpus = signal<number | null>(4);
  protected readonly maintStart = signal('');
  protected readonly tsHost = signal<string | null>(null);
  protected readonly tsNodes: StrctTreeNodeData[] = [
    {
      id: 'dc-east',
      label: 'dc-east',
      children: [
        {
          id: 'cl-east-01',
          label: 'cluster-01',
          children: [
            { id: 'hv-01', label: 'hv-01', icon: 'host' },
            { id: 'hv-02', label: 'hv-02', icon: 'host' },
          ],
        },
        {
          id: 'cl-east-02',
          label: 'cluster-02',
          children: [{ id: 'hv-03', label: 'hv-03', icon: 'host' }],
        },
      ],
    },
    {
      id: 'dc-west',
      label: 'dc-west',
      children: [
        {
          id: 'cl-west-01',
          label: 'cluster-01',
          children: [
            { id: 'hv-10', label: 'hv-10', icon: 'host' },
            { id: 'hv-11', label: 'hv-11 (maintenance)', icon: 'host' },
          ],
        },
      ],
    },
  ];
  protected readonly vmName = signal('web-01');

  protected readonly switches: StrctCascadeOption[] = [
    {
      label: 'Switch-A',
      children: [
        { label: 'Management', value: 'pg-mgmt' },
        { label: 'Live Migration', value: 'pg-livemig' },
        { label: 'Storage', value: 'pg-storage' },
      ],
    },
    {
      label: 'Switch-B',
      children: [
        { label: 'Production', value: 'pg-prod' },
        { label: 'DMZ', value: 'pg-dmz' },
      ],
    },
    {
      label: 'Core-Switch',
      children: [
        { label: 'App Tier', value: 'pg-app' },
        { label: 'DB Tier', value: 'pg-db' },
      ],
    },
  ];

  protected readonly cities: StrctOption[] = [
    { value: 'ist', label: 'Istanbul' },
    { value: 'ams', label: 'Amsterdam' },
    { value: 'ber', label: 'Berlin' },
    { value: 'lon', label: 'London' },
    { value: 'par', label: 'Paris' },
    { value: 'mad', label: 'Madrid' },
    { value: 'rom', label: 'Rome' },
  ];

  protected readonly host = signal<string | null>(null);
  protected readonly hostOptions: StrctOption[] = [
    { value: 'hv-01', label: 'hv-01.fra.corp', group: 'Frankfurt' },
    { value: 'hv-02', label: 'hv-02.fra.corp', group: 'Frankfurt' },
    { value: 'hv-03', label: 'hv-03.fra.corp (maintenance)', group: 'Frankfurt', disabled: true },
    { value: 'hv-10', label: 'hv-10.ist.corp', group: 'Istanbul' },
    { value: 'hv-11', label: 'hv-11.ist.corp', group: 'Istanbul' },
  ];

  protected readonly vmTags = signal<unknown[]>(['prod']);
  protected readonly tagOptions: StrctOption[] = [
    { value: 'prod', label: 'production' },
    { value: 'stage', label: 'staging' },
    { value: 'db', label: 'database' },
    { value: 'gpu', label: 'gpu-passthrough' },
    { value: 'ha', label: 'high-availability' },
  ];

  protected readonly vmImage = signal<unknown>(null);
  protected readonly vmImages: StrctOption[] = [
    {
      value: 'ubuntu',
      label: 'Ubuntu 24.04 LTS',
      icon: 'vm',
      description: 'Cloud image · 2.1 GiB',
    },
    { value: 'debian', label: 'Debian 12', icon: 'vm', description: 'netinst · 640 MiB' },
    {
      value: 'photon',
      label: 'Photon OS 5',
      icon: 'container',
      description: 'Minimal Linux · 420 MiB',
    },
    {
      value: 'win2025',
      label: 'Windows Server 2025',
      icon: 'monitor',
      description: 'Evaluation — license required',
      disabled: true,
    },
  ];

  protected readonly dns = signal<unknown>('dns-cf');
  protected readonly dnsPresets: StrctOption[] = [
    { value: 'dns-cf', label: '1.1.1.1', description: 'Cloudflare' },
    { value: 'dns-g', label: '8.8.8.8', description: 'Google' },
    { value: 'dns-q9', label: '9.9.9.9', description: 'Quad9' },
  ];

  protected readonly datastore = signal<unknown>(null);
  protected readonly dsLoading = signal(true);
  protected readonly dsOptions = signal<StrctOption[]>([]);

  protected readonly disabledCity = new FormControl({ value: 'ist', disabled: true });
  protected readonly city2 = signal<unknown>(null);

  constructor() {
    // Simulated fetch — the loading skeleton shows until options arrive.
    setTimeout(() => {
      this.dsOptions.set([
        { value: 'ds-ssd-01', label: 'ssd-01 (NVMe)', group: 'Cluster A' },
        { value: 'ds-ssd-02', label: 'ssd-02 (NVMe)', group: 'Cluster A' },
        { value: 'ds-hdd-01', label: 'hdd-01 (SAS)', group: 'Cluster B' },
      ]);
      this.dsLoading.set(false);
    }, 2000);
  }
}
