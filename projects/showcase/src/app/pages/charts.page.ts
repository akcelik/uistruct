import { ChangeDetectionStrategy, Component, OnDestroy, computed, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import {
  StrctButton,
  StrctChart,
  StrctChartEmphasis,
  StrctChartAnnotation,
  StrctChartCurve,
  StrctChartSeries,
  StrctChartThreshold,
  StrctDonut,
  StrctDonutSegment,
  StrctFlow,
  StrctFlowNode,
  StrctGauge,
  StrctHeatmap,
  StrctHeatmapCell,
  StrctIcon,
  StrctFlowEdge,
  StrctFlowNodeTemplate,
  StrctLegend,
  StrctLegendItem,
  StrctMetricTile,
  StrctProgress,
  StrctSegmented,
  StrctSegmentedOption,
  StrctSparkline,
  StrctMatrixAxis,
  StrctMatrixCell,
  StrctMatrixCellEvent,
  StrctStatus,
  StrctStatusMatrix,
  StrctWiring,
  StrctWiringLink,
  StrctWiringPort,
  StrctWiringNode,
} from 'strct';
import { DemoBlock, PageHeader } from '../ui/demo';

@Component({
  selector: 'app-charts-page',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    PageHeader,
    DemoBlock,
    FormsModule,
    StrctButton,
    StrctSegmented,
    StrctSparkline,
    StrctChart,
    StrctDonut,
    StrctFlow,
    StrctGauge,
    StrctHeatmap,
    StrctIcon,
    StrctStatusMatrix,
    StrctWiring,
    StrctMetricTile,
    StrctProgress,
    StrctLegend,
    StrctFlowNodeTemplate,
  ],
  template: `
    <app-page-header
      title="Charts"
      subtitle="Lightweight, dependency-free SVG charts coloured from theme tokens — sized for dashboards and monitoring panels."
    />

    <app-demo
      anchor="sparkline"
      heading="Sparkline"
      description="Inline trend lines for tables and cards. null / NaN marks a data gap: the line breaks rather than drawing through it, so an agent that stopped reporting never reads as a flat line. A reading with a gap on both sides is drawn as a dot — one sample is still a measurement."
      code='<strct-sparkline [data]="cpu" area />'
    >
      <div class="spark-row">
        <span class="spark-lbl">CPU</span>
        <strct-sparkline [data]="cpuTrend" [width]="140" area />
        <span class="spark-val">62%</span>
      </div>
      <div class="spark-row">
        <span class="spark-lbl">Memory</span>
        <strct-sparkline [data]="memTrend" [width]="140" status="warning" area />
        <span class="spark-val">81%</span>
      </div>
      <div class="spark-row">
        <span class="spark-lbl">Net I/O</span>
        <strct-sparkline [data]="netTrend" [width]="140" status="success" />
        <span class="spark-val">340 Mb/s</span>
      </div>
      <div class="spark-row">
        <span class="spark-lbl">Disk I/O</span>
        <strct-sparkline [data]="diskTrend" [width]="140" status="warning" area />
        <span class="spark-val">—</span>
      </div>
      <div class="spark-row">
        <span class="spark-lbl">IOPS</span>
        <strct-sparkline [data]="iopsTrend" [width]="140" />
        <span class="spark-val">1 sample</span>
      </div>
    </app-demo>

    <app-demo
      anchor="line"
      heading="Line & area"
      description="Single-series time chart. Smooth monotone curves by default (no overshoot); toggle the gradient fill and the interpolation."
      code='<strct-chart [data]="cpu" [area]="true" curve="smooth" [labels]="hours" />'
    >
      <div class="chart-stack">
        <div class="chart-toolbar">
          <strct-segmented [options]="curveOptions" [(ngModel)]="curve" size="sm" />
          <button
            strct-button
            size="sm"
            [variant]="area() ? 'primary' : 'neutral'"
            (click)="area.set(!area())"
          >
            {{ area() ? 'Area on' : 'Area off' }}
          </button>
          <button
            strct-button
            size="sm"
            [variant]="glow() ? 'primary' : 'neutral'"
            (click)="glow.set(!glow())"
          >
            {{ glow() ? 'Glow on' : 'Glow off' }}
          </button>
        </div>
        <div class="chart-box">
          <strct-chart
            [data]="dayCpu"
            [area]="area()"
            [glow]="glow()"
            [curve]="curve()"
            [labels]="hours"
            status="accent"
            [height]="170"
            [max]="100"
          />
        </div>
        <span class="chart-hint">Hover the chart for a crosshair + value tooltip.</span>
      </div>
    </app-demo>

    <app-demo
      anchor="line-live"
      owner="line"
      heading="Live stream"
      description="A streaming metric: the window scrolls left as new points arrive, with a pulsing head at the leading edge. Honours prefers-reduced-motion."
      code='<strct-chart [data]="stream()" live area [interval]="1000" status="success" />'
    >
      <div class="chart-stack">
        <div class="chart-toolbar">
          <button
            strct-button
            size="sm"
            [variant]="streaming() ? 'critical' : 'primary'"
            (click)="toggleStream()"
          >
            {{ streaming() ? 'Pause stream' : 'Start stream' }}
          </button>
          <span class="spark-val">live · {{ lastValue() }} Mb/s</span>
        </div>
        <div class="chart-box">
          <strct-chart
            [data]="stream()"
            live
            area
            glow
            [interval]="streamInterval"
            status="success"
            [height]="170"
            [max]="100"
            [grid]="false"
          />
        </div>
      </div>
    </app-demo>

    <app-demo
      anchor="line-multi"
      owner="line"
      heading="Multi-series, legend, y-axis & thresholds"
      description="Compare two signals (network in vs out) with a legend, persistent y-axis scale labels and a threshold line. Hover for a per-series tooltip."
      code='<strct-chart [series]="[{data:inArr,label:&#39;In&#39;},{data:outArr,label:&#39;Out&#39;}]" legend yAxis [thresholds]="[{value:90,status:&#39;critical&#39;,label:&#39;cap&#39;}]" />'
    >
      <div class="chart-box">
        <strct-chart
          [series]="netSeries"
          legend
          yAxis
          area
          [min]="0"
          [max]="100"
          [thresholds]="netThresholds"
          [labels]="hours"
          [xTicks]="7"
          [valueFormat]="pctFormat"
          [height]="190"
        />
      </div>
    </app-demo>

    <app-demo
      anchor="line-axis-units"
      owner="line"
      heading="Axis labels that carry their unit"
      description='BUG-91-01. A tick label says which unit the axis is in, so the axis needs no separate caption. The left gutter is measured from the widest label the axis actually prints: the label stays on one line, centred on its gridline, and a longer unit widens the gutter instead of folding into it. Before 8.3.0 the gutter was a fixed 42px with a 34px label box, so "80.0 GB" broke after the space and sat half a line below the gridline it named. The two charts below carry the same shape of data and differ only in their formatter — the wider unit gets the wider gutter.'
      code='<strct-chart [data]="memMb" yAxis [axisFormat]="byteText" [valueFormat]="byteText" />'
    >
      <div class="chart-box chart-box--stack">
        <div id="axis-units-gb">
          <strct-chart
            [data]="memMb"
            yAxis
            grid
            area
            [min]="0"
            [max]="81920"
            [labels]="hours"
            [xTicks]="7"
            [axisFormat]="byteText"
            [valueFormat]="byteText"
            [height]="170"
          />
        </div>
        <div id="axis-units-iops">
          <strct-chart
            [data]="iopsSeries"
            yAxis
            grid
            area
            [min]="0"
            [max]="24000"
            [labels]="hours"
            [xTicks]="7"
            [axisFormat]="iopsText"
            [valueFormat]="iopsText"
            [height]="170"
          />
        </div>
      </div>
    </app-demo>

    <app-demo
      anchor="line-categorical"
      owner="line"
      heading="Categorical series — theme data palette"
      description="For N distinct entities (per-node CPU here) use the categorical slots color: 'chart-1..8' — theme tokens with a fixed, colorblind-validated order per palette; slot 1 tracks the theme's accent hue at data-grade chroma. Semantic statuses stay reserved for health. Switch the palette from the header to see the whole set re-skin."
      code="<strct-chart [series]=&quot;[{data: nodeA, label: 'node-a', color: 'chart-1'}, …]&quot; legend />"
    >
      <div class="chart-box">
        <strct-chart
          [series]="catSeries"
          legend
          yAxis
          [min]="0"
          [max]="100"
          [labels]="monLabels"
          [xTicks]="8"
          [valueFormat]="pctFormat"
          [height]="200"
        />
      </div>
    </app-demo>

    <app-demo
      anchor="line-monitoring"
      owner="line"
      heading="Monitoring: gaps, annotations & min–max band"
      description="A null in the data breaks the line — an agent outage never reads as a flat line (hover the gap: 'no data'). Vertical annotations anchor events ('alarm', 'reboot') to the time axis, and lower/upper per point shades a min–max envelope so downsampled spikes stay visible; the tooltip shows avg (min–max)."
      code='<strct-chart [series]="[{data:avg,lower:min,upper:max,label:&#39;CPU&#39;}]" [annotations]="[{index:14,label:&#39;alarm&#39;,status:&#39;critical&#39;}]" />'
    >
      <div class="chart-box">
        <strct-chart
          [series]="monSeries"
          [annotations]="monAnnotations"
          legend
          yAxis
          [min]="0"
          [max]="100"
          [labels]="monLabels"
          [xTicks]="8"
          [valueFormat]="pctFormat"
          [height]="200"
        />
      </div>
    </app-demo>

    <app-demo
      anchor="line-sync"
      owner="line"
      heading="Synced crosshairs (vCenter-style)"
      description="A performance dashboard stacks charts on one time axis. Wire each chart's (hoverIndex) into the other's [activeIndex] and the crosshair moves on both while you hover either — read every metric at the same instant."
      code='<strct-chart (hoverIndex)="memIdx.set($event)" [activeIndex]="cpuIdx()" … />'
    >
      <div class="chart-box chart-box--stack">
        <strct-chart
          [data]="syncCpu"
          [activeIndex]="syncIdxMem()"
          (hoverIndex)="syncIdxCpu.set($event)"
          [labels]="monLabels"
          [xTicks]="8"
          [min]="0"
          [max]="100"
          [valueFormat]="pctFormat"
          area
          [height]="130"
        />
        <strct-chart
          [data]="syncMem"
          [activeIndex]="syncIdxCpu()"
          (hoverIndex)="syncIdxMem.set($event)"
          [labels]="monLabels"
          [xTicks]="8"
          [min]="0"
          [max]="100"
          [valueFormat]="pctFormat"
          status="success"
          area
          [height]="130"
        />
      </div>
    </app-demo>

    <app-demo
      anchor="line-stacked"
      owner="line"
      heading="Stacked series"
      description="stacked draws each series on the running total of the ones below it, filling solid layer bands — composition and total read together (per-series tooltips keep the original values)."
      code='<strct-chart [series]="tiers" stacked legend />'
    >
      <div class="chart-box">
        <strct-chart
          [series]="stackSeries"
          stacked
          legend
          yAxis
          [labels]="monLabels"
          [xTicks]="8"
          [height]="200"
        />
      </div>
    </app-demo>

    <app-demo
      anchor="line-timelog"
      owner="line"
      heading="Time axis & log scale"
      description="times maps x positions to real timestamps, so uneven sampling renders honestly (watch the gap widths). scale='log' spaces decades equally — the right chart shows request latency percentiles spanning three orders of magnitude."
      code='<strct-chart [data]="lat" [times]="stamps" scale="log" yAxis />'
    >
      <div class="chart-box chart-box--stack">
        <strct-chart
          [data]="timeData"
          [times]="timeStamps"
          [labels]="timeLabels"
          curve="linear"
          dots
          yAxis
          [height]="150"
        />
        <strct-chart
          [series]="latSeries"
          scale="log"
          [min]="1"
          [max]="2000"
          legend
          yAxis
          status="warning"
          [labels]="monLabels"
          [xTicks]="8"
          [valueFormat]="msFormat"
          [height]="170"
        />
      </div>
    </app-demo>

    <app-demo
      anchor="line-zoom"
      owner="line"
      heading="Zoom into a range & export"
      description="Drag across the plot to zoom into that window (the ⟲ chip, a double-click or Escape zooms back out); (brushChange) also emits the selected index range so you can re-query it at finer resolution. toPNG() exports the rendered chart — theme colors baked in — ready for a ticket."
      code='<strct-chart zoom (brushChange)="range.set($event)" #perf /> … perf.toPNG(2)'
    >
      <div class="stack">
        <div class="chart-box">
          <strct-chart
            #zoomChart
            zoom
            (brushChange)="zoomRange.set($event)"
            [data]="zoomData"
            [labels]="zoomLabels"
            [xTicks]="10"
            yAxis
            area
            [min]="0"
            [max]="100"
            [valueFormat]="pctFormat"
            [height]="200"
          />
        </div>
        <div style="display: flex; gap: 10px; align-items: center; flex-wrap: wrap;">
          <button strct-button size="sm" variant="neutral" (click)="exportPng(zoomChart)">
            <strct-icon name="download" /> PNG olarak indir
          </button>
          <span class="echo">
            {{
              zoomRange()
                ? 'seçim: [' + zoomRange()![0] + ', ' + zoomRange()![1] + ']'
                : 'sürükleyerek bir aralık seç'
            }}
          </span>
        </div>
      </div>
    </app-demo>

    <app-demo
      anchor="bar"
      heading="Bar"
      description="Categorical comparison, e.g. VMs per host."
      code='<strct-chart [data]="perHost" type="bar" [labels]="hosts" />'
    >
      <div class="chart-box">
        <strct-chart
          [data]="perHost"
          type="bar"
          [labels]="hostNames"
          status="accent"
          [height]="170"
        />
      </div>
    </app-demo>

    <app-demo
      anchor="bar-capacity"
      owner="bar"
      heading="Bar — a capacity story"
      description="FR-90. Stacked columns answer one question: if this host goes down, can every VM land somewhere? The dashed critical thresholds are the stranded VMs' sizes, and the gap between the tallest column and the lowest line is the answer — a threshold above every column stays in the picture rather than being pinned to the plot's top edge. Members that take nothing are muted: still in the answer, because they too are shorter than the line. Hover or ←/→ lifts a whole slot; click, Enter or Space picks one, and the ring leaves the segment colours saying what they mean."
      code='<strct-chart type="bar" stacked selectable [series]="landing" [labels]="members" [thresholds]="stranded" [emphasis]="takesNothing" [(selectedIndex)]="pickedMember" />'
    >
      <div class="chart-box" id="bar-capacity-chart">
        <strct-chart
          type="bar"
          stacked
          selectable
          grid
          yAxis
          [series]="landing"
          [labels]="memberNames"
          [thresholds]="stranded"
          [emphasis]="takesNothing"
          [selectedIndex]="pickedMember()"
          (selectedIndexChange)="pickedMember.set($event)"
          [valueFormat]="gb"
          totalLabel="Free before"
          [height]="210"
        />
      </div>
      <p class="chart-note">
        picked:
        {{ pickedMember() === null ? 'nothing' : memberNames[pickedMember()!] }}
      </p>
    </app-demo>

    <app-demo
      anchor="bar-dense"
      owner="bar"
      heading="Bar — the same picture at 64 columns"
      description="A failover cluster has at most 64 nodes, so nothing in the composition may depend on there being few columns. At this density the axis labels thin out, but the column under the pointer and the column you picked keep their names — those are the two you are working with. Every column is still a target of its own: the hit area is the whole slot, top to bottom, so a 2 GB column is as easy to point at as a 60 GB one."
      code='<strct-chart type="bar" stacked selectable [series]="denseLanding" [labels]="denseNames" [xTicks]="6" />'
    >
      <div class="chart-box chart-box--wide" id="bar-dense-chart">
        <strct-chart
          type="bar"
          stacked
          selectable
          [series]="denseLanding"
          [labels]="denseNames"
          [xTicks]="6"
          [selectedIndex]="pickedDense()"
          (selectedIndexChange)="pickedDense.set($event)"
          [valueFormat]="gb"
          [height]="190"
        />
      </div>
    </app-demo>

    <app-demo
      anchor="bar-categories"
      owner="bar"
      heading="Bar — a label under its band"
      description="BUG-70-01. A category label belongs under its band, and a band keeps its slot even when its value is null. Before 7.6.1 the bars stepped by the plot width over the number of categories and the labels stepped by the plot width over one fewer, so only a two-category chart lined up: in a 784px chart the bars were 183.5px apart and the labels 245px, and the fourth label ended 34px past the chart's right edge and was cut by the card. The box is 784px wide on purpose — the width the bug was filed at."
      code='<strct-chart type="bar" [data]="[78, 61, 54, null]" [labels]="volumeNames" [min]="0" [max]="100" yAxis grid />'
    >
      <div class="chart-box chart-box--filed" id="bar-categories-chart">
        <strct-chart
          type="bar"
          [data]="volumeUse"
          [labels]="volumeNames"
          [min]="0"
          [max]="100"
          [height]="200"
          yAxis
          grid
          [thresholds]="[{ value: 75, label: 'Placement limit 75%', status: 'warning' }]"
        />
      </div>
    </app-demo>

    <app-demo
      anchor="donut"
      heading="Donut"
      description="Composition of a whole, e.g. VM power states. Hover a slice or a legend row — the others dim and the center reads out that slice's value and share."
      code='<strct-donut [segments]="states" centerValue="48" centerLabel="VMs" legend />'
    >
      <strct-donut [segments]="vmStates" [centerValue]="48" centerLabel="VMs" [size]="150" legend />
    </app-demo>

    <app-demo
      anchor="legend"
      heading="Legend"
      description="A chart's key is a component. The same swatch · label · value rows serve a line chart's series picker, a diagram's edge styles and a donut's categories — instead of 9px squares with inline backgrounds written per screen. The swatch takes a shape (square, dot, line, dash), a status tone or an explicit palette colour, and a category with nothing in it stays in the key, muted, because “0 failed” is information. With interactive each row is a toggle button carrying aria-pressed, for picking which series a chart draws. A row the host cannot offer — a counter it does not collect — takes disabled with a reason, which becomes its title and its description. appearance=“picker” turns the key into a catalogue: an unpicked row is not a hidden series, so it is plain rather than struck through, and a check marks the picked ones."
      code='<strct-legend [items]="series" orientation="vertical" interactive (itemToggle)="toggle($event)" />'
    >
      <div class="stack" style="gap: 18px; width: 100%;">
        <strct-legend [items]="edgeKey" />
        <strct-legend [items]="stateKey" orientation="vertical" style="max-width: 260px;" />
        <div>
          <strct-legend [items]="seriesKey()" interactive (itemToggle)="toggleSeries($event)" />
          <span class="echo">{{ seriesEcho() || 'click a row to switch a series off' }}</span>
        </div>
        <div>
          <strct-legend
            [items]="counterCatalogue()"
            appearance="picker"
            orientation="vertical"
            interactive
            style="max-width: 280px"
            (itemToggle)="toggleCounter($event)"
          />
          <span class="echo">{{ counterEcho() || 'a picker: pick the counters to chart' }}</span>
        </div>
      </div>
    </app-demo>

    <app-demo
      anchor="donut-legend-below"
      owner="donut"
      heading="A legend under the ring, and a zero category"
      description='legendPosition="below" stacks the key under the ring, for a card narrower than ring + key. A zero-value category keeps its row, muted — “0 failed” is information — and keepEmpty="false" drops those rows when the noise is not worth it.'
      code='<strct-donut [segments]="states" legend legendPosition="below" />'
    >
      <div style="display: flex; gap: 40px; flex-wrap: wrap;">
        <strct-donut
          [segments]="donutWithZero"
          [centerValue]="15"
          centerLabel="Nodes"
          [size]="130"
          legend
          legendPosition="below"
        />
        <strct-donut
          [segments]="donutWithZero"
          [centerValue]="15"
          centerLabel="Nodes"
          [size]="130"
          legend
          [keepEmpty]="false"
        />
      </div>
    </app-demo>

    <app-demo
      anchor="heatmap"
      heading="Heatmap"
      description="A density grid — host × hour CPU here. Missing intersections render as empty cells. 24 hourly columns cannot all carry a readable label, so colLabelEvery thins them to every third while every cell stays drawn; valueFormat gives the tooltip its unit (hover a cell); and thresholds colour by band — accent under 60%, warning to 78%, critical above — with intensity scaled inside each band, so a 90% hour cannot be mistaken for a 70% one. Without thresholds it is a single-hue luminance ramp off the status token, which stays readable under colour-vision deficiency."
      code='<strct-heatmap [data]="cells" [cols]="hours" [max]="100" [colLabelEvery]="3" [valueFormat]="cpuTip" [thresholds]="{ warning: 60, critical: 78 }" />'
    >
      <div class="chart-box">
        <strct-heatmap
          [data]="heatCells"
          [rows]="heatHosts"
          [cols]="heatHours"
          [max]="100"
          [colLabelEvery]="3"
          [valueFormat]="cpuTip"
          [thresholds]="{ warning: 60, critical: 78 }"
          ariaLabel="Host CPU by hour"
        />
      </div>
    </app-demo>

    <app-demo
      anchor="gauge"
      heading="Gauge"
      description="A 0–100 radial dial for utilisation. Pass thresholds and the gauge colors itself from the value."
      code='<strct-gauge [value]="78" [thresholds]="{ warning: 70, critical: 90 }" label="Memory" />'
    >
      <div class="gauge-row">
        <strct-gauge [value]="41" [thresholds]="meterThresholds" label="CPU" />
        <strct-gauge [value]="78" [thresholds]="meterThresholds" label="Memory" />
        <strct-gauge [value]="93" [thresholds]="meterThresholds" label="Storage" />
      </div>
    </app-demo>

    <app-demo
      anchor="metric-tile"
      heading="Metric tile"
      description="Compact KPI tiles — a value, a change indicator (sign drives the arrow + colour) and an inline sparkline. status tones the value and draws the leading rail strct-card has, so a critical tile keeps its edge in a row of tiles."
      code='<strct-metric-tile label="CPU" [value]="62" unit="%" icon="cpu" status="warning" [delta]="8" [data]="cpuTrend" />'
    >
      <div class="mt-grid">
        <strct-metric-tile
          label="CPU"
          [value]="62"
          unit="%"
          icon="cpu"
          status="warning"
          [delta]="8"
          [data]="cpuTrend"
        />
        <strct-metric-tile
          label="Memory"
          [value]="81"
          unit="%"
          icon="memory"
          status="critical"
          [delta]="4"
          [data]="memTrend"
        />
        <strct-metric-tile
          label="Network"
          [value]="340"
          unit="Mb/s"
          icon="network"
          [delta]="12"
          [data]="netTrend"
          caption="last 5 minutes"
        />
        <strct-metric-tile
          label="Errors / min"
          [value]="3"
          icon="alarm"
          status="success"
          [delta]="-40"
          invertDelta
          [data]="errTrend"
        />
      </div>
    </app-demo>

    <app-demo
      anchor="metric-tile-link"
      owner="metric-tile"
      heading="A tile you can drill into, a caption that carries the warning, a number over its bar"
      description="A KPI you can drill into is a link: href makes the whole tile the target, with the tile's own focus ring and no anchor wrapped around it by hand; interactive does the same as a button and emits (activated). In a single-page app, navigate=“app” keeps the href — the URL still shows in the status bar and a middle click or Ctrl/Cmd-click still opens a tab — but a plain click is handed to (activated) instead of reloading the whole app. captionStatus tints only the caption, because “2 down” is the warning and 14 nodes is not. And [strctMetricMeter] projects a meter under the value and above the caption, for a number shown over its bar."
      code='<strct-metric-tile href="/alarms" label="Alarms" [value]="7" caption="2 critical" captionStatus="critical" />'
    >
      <div class="mt-grid">
        <strct-metric-tile
          label="Alarms"
          [value]="7"
          icon="bell"
          href="#/components/metric-tile"
          caption="2 critical"
          captionStatus="critical"
        />
        <strct-metric-tile
          label="Capacity"
          [value]="92"
          unit="%"
          icon="database"
          status="critical"
          href="/scenarios/dashboard"
          navigate="app"
          (activated)="tileEcho.set('routed to the dashboard — the page did not reload')"
          [caption]="tileEcho() || 'a link the router follows'"
        />
        <strct-metric-tile
          label="Nodes"
          [value]="14"
          icon="cluster"
          caption="2 down"
          captionStatus="warning"
        />
        <strct-metric-tile
          label="Datastore"
          [value]="62"
          unit="%"
          icon="storage"
          caption="of 80 GB used"
        >
          <strct-progress strctMetricMeter [value]="62" size="sm" status="accent" />
        </strct-metric-tile>
        <strct-metric-tile
          label="Snapshots"
          [value]="23"
          icon="layers"
          interactive
          (activated)="tileEcho.set('opened snapshots')"
          [caption]="tileEcho() || 'click or tab to this tile'"
        />
      </div>
    </app-demo>

    <app-demo
      anchor="flow"
      heading="Flow"
      description="An animated connection between endpoints — replication, sync, a pipeline. Toggle the live flow; packets stop and the connector rests when idle (and honour reduced motion)."
      code='<strct-flow [nodes]="nodes" [live]="flowing()" label="live replication · 0 lag" status="success" />'
    >
      <div class="flow-demo">
        <strct-flow
          [nodes]="haNodes"
          [live]="flowing()"
          label="live replication · 0 lag"
          status="success"
        />

        <strct-flow
          [nodes]="pipeline"
          [live]="flowing()"
          direction="both"
          label="bidirectional sync"
          status="accent"
        />

        <button strct-button size="sm" variant="neutral" (click)="flowing.set(!flowing())">
          {{ flowing() ? 'Pause flow' : 'Start flow' }}
        </button>
      </div>
    </app-demo>
    <app-demo
      anchor="flow-topology"
      owner="flow"
      heading="A topology you can walk"
      description="A fan-out is only as good as its lines, and lines that leave one pixel and run down one lane say nothing. Every edge here leaves its source at its own anchor — ordered by where it is going, so two of them never cross on the way out — turns in a lane of its own inside the clear strip between the columns, and arrives at its own anchor on the target; where a box carries more than one on a side, a tick marks each. An edge can carry a label, a word on the line itself (“LACP · 25G”, “down 2 d”): it lives in that same strip, never over a box, bounded by the strip with an ellipsis, and repeated in its source node’s description so it is heard as well as seen. Only the strip that carries a word widens to hold it, and only until a column would fall under 112px. navigable makes the diagram one tab stop with the arrow keys inside it: ← and → follow the edges (and fall back to the next column where a node has none), ↑ and ↓ move within a column, Home and End jump to its ends, and Enter or Space — or a click — picks the node and emits (nodeActivate). Picking isolates: the edges the node is not on recede and its own path is drawn a pixel heavier, while no word is ever dimmed. Picking it again lets the whole diagram back."
      code='<strct-flow layout="fan-out" navigable [nodes]="nodes" [edges]="edges" (nodeActivate)="open($event)" />'
    >
      <div class="topo-demo">
        <strct-flow
          layout="fan-out"
          navigable
          [nodes]="mvsNodes"
          [edges]="mvsEdges"
          [columns]="['Port profiles', 'Switch', 'Members', 'Uplinks']"
          label="mvs-01 — Tab into it, then use the arrow keys"
          [(selected)]="mvsSelected"
          (nodeActivate)="mvsPicked.set($event.label)"
        />
        <span class="echo">{{
          mvsPicked()
            ? mvsPicked() + ' — pick it again to clear'
            : 'Enter or Space on a node picks it.'
        }}</span>
      </div>
    </app-demo>

    <app-demo
      anchor="flow-fanout"
      owner="flow"
      heading="Fan-out and tree"
      description="Infrastructure diagrams fan out: one host lands its VMs on several others, one switch has several hosts each with its own uplinks. layout=&quot;fan-out&quot; places the nodes in columns and draws the edges between them as orthogonal connectors, measured from the boxes' real positions rather than guessed; layout=&quot;tree&quot; derives those columns from each node's depth in the edge list. A node carries whatever an <ng-template strctFlowNode> puts in it — chips, a bar, a count — and an edge takes a status, a dashed style and an animated dash that holds still under prefers-reduced-motion. The diagram is described structurally: each column is a group with its heading, each node lists where it leads (“→ hv-02, hv-03”), and the SVG edges are hidden. Below 480px the columns stack and the connectors become a leading rail, because orthogonal edges between stacked columns say nothing. A column that no node lands in is still part of the answer, so passing it as { heading, emptyText } draws it with its note — “no other member” — instead of leaving it out; and a node that is the finding rather than a node with a state takes emphasis: 'surface', which fills it with its tone. Chain mode is unchanged."
      code='<strct-flow layout="fan-out" [nodes]="nodes" [edges]="edges" [columns]="[&apos;This host&apos;, &apos;Lands on&apos;, &apos;Stays down&apos;]" />'
    >
      <div class="stack" style="gap: 28px; width: 100%;">
        <strct-flow
          layout="fan-out"
          [nodes]="blastNodes"
          [edges]="blastEdges"
          [columns]="blastColumns"
          label="If hv-01 failed"
        >
          <ng-template strctFlowNode let-node>
            <strong>{{ node.label }}</strong>
            @if (node.data) {
              <span style="font-size: var(--text-sm); color: var(--t3);">{{ node.data }}</span>
            }
          </ng-template>
        </strct-flow>

        <strct-flow
          layout="tree"
          [nodes]="topoNodes"
          [edges]="topoEdges"
          [columns]="['Switch', 'Hosts', 'Uplinks', 'Network']"
          label="Switch topology"
        />

        <!-- The same question with a different answer: nothing lands anywhere,
             and the node that says so is the finding, not a node with a state. -->
        <strct-flow
          layout="fan-out"
          [nodes]="lastMemberNodes"
          [edges]="lastMemberEdges"
          [columns]="lastMemberColumns"
          label="If hv-09 failed — the cluster's last member"
        >
          <ng-template strctFlowNode let-node>
            <strong>{{ node.label }}</strong>
            @if (node.data) {
              <span style="font-size: var(--text-sm)">{{ node.data }}</span>
            }
          </ng-template>
        </strct-flow>
      </div>
    </app-demo>

    <app-demo
      anchor="wiring"
      owner="wiring"
      heading="A wiring map"
      description="The question a fabric review starts from is never which box talks to which box — it is which port on this lands on which port on that, and whether the two ends agree. strct-wiring draws the cable between the two port rows, not between the two cards: it leaves the device's edge at the port's own centre line and arrives at the other port's, horizontally at both ends, so a cable reads as a cable. A link carries a tone and a label that sits on the line itself; the labels are placed from their own rendered size and pushed along their own cable until they clear one another. Selecting one lifts it and its two ports and lets the rest recede, because a wiring map is read one cable at a time. Tab into it once: ↑ and ↓ walk a column's ports, → and ← follow the cable to the port at its far end, and Enter or Space selects the link it is on. Clicking the line does the same thing."
      code='<strct-wiring [nodes]="nodes" [links]="links" navigable [(selected)]="link" />'
    >
      <div class="wiring-demo">
        <strct-wiring
          [nodes]="fabricNodes"
          [links]="fabricLinks"
          [columns]="['Nodes · SET team', 'Switches']"
          navigable
          [(selected)]="wiringPick"
          label="node ports → switch ports, as LLDP heard them"
        />
        <div class="wiring-foot">
          <strct-legend [items]="wiringKey" orientation="horizontal" />
          <span class="echo">{{ pickedLink() }}</span>
        </div>
      </div>
    </app-demo>

    <app-demo
      anchor="wiring-tiers"
      owner="wiring"
      heading="Three tiers, columns derived from the cabling"
      description="A device that declares no column is placed one past the furthest device that links into it, so hosts → leaf → spine falls out of the links rather than being spelled out. A device in the middle anchors its downlinks on one edge and its uplinks on the other, which is what a leaf switch actually looks like. Without navigable the map keeps no tab stop at all — right for a picture that is only being read."
      code="<strct-wiring [nodes]=&quot;tierNodes&quot; [links]=&quot;tierLinks&quot; [columns]=&quot;['Hosts', 'Leaf', 'Spine']&quot; />"
    >
      <div class="wiring-demo">
        <strct-wiring
          [nodes]="tierNodes"
          [links]="tierLinks"
          [columns]="['Hosts', 'Leaf', 'Spine']"
          label="two uplinks per leaf, one to each spine — and one host cabled straight into a spine"
        />
      </div>
    </app-demo>

    <app-demo
      anchor="wiring-detail"
      owner="wiring"
      heading="What is behind a port"
      description="FR-81-01: a port says its name and one reading &mdash; &ldquo;SLOT 3 Port 1 · 25 GbE · up&rdquo;. What an operator asks next is the card behind it: the adapter's model, its MAC, its driver, the switch port heard on it. Squeezing that into meta makes every port two lines of noise, and the click is already taken (portActivate opens the port's page). detail on a port, or on a device head, draws a card beside it &mdash; after a 300ms rest of the pointer, and at once on keyboard focus. The pointer can travel into the card without it closing, Escape dismisses it, and it stays while hovered or focused (WCAG 1.4.13). It is placed on the side the cables do not leave by when there is room there, and never outside the viewport. Every row is also always-present text the port's aria-describedby points at, so a screen reader hears it on focus and the stacked layout &mdash; where there is no hover &mdash; writes it under the port."
      code="{ id: 'p1', label: 'SLOT 3 Port 1', meta: '25 GbE · up', detail: { rows: [{ label: 'MAC', value: '0c:42:…', mono: true }] } }"
    >
      <div class="wiring-demo" data-wd="map">
        <strct-wiring
          [nodes]="detailNodes"
          [links]="detailLinks"
          [columns]="['Host adapters', 'Virtual switch', 'Switch ports heard']"
          navigable
          [(selected)]="detailPick"
          (portActivate)="detailPort.set($event.port.label)"
          label="hover a port, or tab in and use the arrow keys"
        />
        <div class="wiring-foot">
          <span class="echo">{{ detailPort() || 'no port opened yet' }}</span>
        </div>
      </div>
    </app-demo>

    <app-demo
      anchor="wiring-compact"
      owner="wiring"
      heading="Thirty-two hosts"
      description="FR-95: 32 hosts of four adapters are 128 cables, and drawn open no single one can be followed. collapsed draws a device as its head: icon, name and a dot in the worst tone of its ports. Its cables land on the head, and all the cables between the same two ends are one line. muted draws a cable faint, and the app mutes every one that does not touch the open host. Press a host, or walk the column with ↑ and ↓ and press Enter: nodeActivate says which device, the app opens it and the switches it reaches, and focus stays where it was. An open switch here lists the ports the open host lands on, and one more row that stands for the rest, so the other hosts keep a line to it. Press the open host again to close everything."
      code='<strct-wiring [nodes]="nodes()" [links]="links()" navigable (nodeActivate)="open.set($event.id)" />'
    >
      <div class="wiring-demo">
        <strct-wiring
          [nodes]="manyNodes()"
          [links]="manyLinks()"
          [columns]="['32 hosts', 'Switches']"
          navigable
          (nodeActivate)="toggleHost($event)"
        />
      </div>
    </app-demo>

    <app-demo
      anchor="wiring-panel"
      owner="wiring"
      heading="A patch panel"
      description="FR-96: which port of each machine lands on which port of which switch, drawn the way the rack is. orientation='vertical' stands the devices of a column side by side in a row, hosts above and switches below, with their ports along the edge that faces the run; a cable leaves and arrives straight up and down. Ports that share a group are drawn in one labelled box, in their own order. tone='none' draws everything in the text colour. The arrow keys turn with the map: ← and → walk a row, ↑ and ↓ follow the cable. Binding picked makes each device's name something to press: its cables are drawn strong and the others recede, and pressing it again clears that."
      code='<strct-wiring [nodes]="nodes" [links]="links" orientation="vertical" tone="none" navigable [(picked)]="device" />'
    >
      <div class="wiring-demo">
        <strct-wiring
          [nodes]="panelNodes"
          [links]="panelLinks"
          orientation="vertical"
          tone="none"
          navigable
          [(selected)]="panelLink"
          [(picked)]="panelPick"
        />
      </div>
    </app-demo>

    <app-demo
      anchor="wiring-faceplate"
      owner="wiring"
      heading="Faceplates and states without a colour"
      description="FR-96: a device with a faceplate draws every socket it has, whether or not anything is known of it. LEAF-A has 48 access ports and 6 uplinks: the filled sockets are the ones these hosts land on, and only they are stops for the keyboard. Its numbers are drawn where they fit, and a hidden one shows on hover and on focus. LEAF-B is a model nobody has a list for, so it draws the ports that were heard and no more. Nothing here says its state with a colour. A mark sits beside the port and its markLabel is read out with it: ! for a cable on the wrong port, ? for a capture that failed, a clock for a stale reading, a ring for no baseline, and an outlined port for one that is missing. The line says it too: dashed for a cable that was expected and not heard, dotted for a last known one, thin dashes to the port where one should have been."
      code='{ id: "leaf-a", label: "LEAF-A", ports, faceplate: { slots } }  ·  { id: "p", label: "1", group: "NIC2", mark: "alert", markLabel: "Mismatch" }  ·  { id: "l", from, to, line: "thin-dashed" }'
    >
      <div class="wiring-demo">
        <strct-wiring
          [nodes]="stateNodes"
          [links]="stateLinks"
          orientation="vertical"
          tone="none"
          navigable
          [(selected)]="stateLink"
          [(picked)]="statePick"
        />
      </div>
    </app-demo>

    <app-demo
      anchor="status-matrix"
      owner="status-matrix"
      heading="Checks by node"
      description="N checks against M subjects, each cell one of five tones or one of two absences — and the two absences are the point: “not judged” is a gap in the reading, “not on this subject” is the shape of the catalogue, and a monitoring screen that draws them as one shade of nothing has lost the difference. Every state carries a shape as well as a tone, because warning against critical is 1.44:1 in luminance and hue is the one channel a deuteranope does not have. Each cell says the sentence it is drawing (“H9 Priority flow control, HV-PRD-03: critical — PFC 3 ≠ 4”), which is its accessible name and also the line that becomes visible when the columns stop fitting. navigable makes the grid one tab stop: the arrow keys move a cell on both axes, Home and End jump to the ends of a line, Ctrl+Home and Ctrl+End to the corners, and Enter or Space picks it. rollup adds the worst state in each line, and a column declared kind: 'summary' — a Cluster against four nodes — is ruled off from the subjects it summarises."
      code='<strct-status-matrix [rows]="checks" [cols]="nodes" [cells]="cells" rollup="both" navigable legend />'
    >
      <div class="matrix-demo">
        <strct-status-matrix
          [rows]="checkRows"
          [cols]="checkCols"
          [cells]="checkCells"
          rowHeading="Check"
          rollup="both"
          rollupLabel="Worst"
          navigable
          legend
          label="17 checks · cross-node rows in Cluster"
          (cellActivate)="matrixPicked.set($event)"
        />
        <span class="echo">{{ matrixEcho() }}</span>
      </div>
    </app-demo>

    <app-demo
      anchor="status-matrix-rows"
      owner="status-matrix"
      heading="Rows are whatever you judge"
      description="A matrix's rows are not always a catalogue of checks. Where they carry a code of their own — a VLAN, a port, a policy — put it in code and it is printed before the label, with a gap whatever its length; id stays the key a cell names, and the hint lines up under the label rather than under the code. Where the rows are subjects whose only id is an internal key — clusters, hosts, baselines — rowIds=&quot;false&quot; prints nothing and the label starts at the head's own edge. A single row can opt out on its own with code: ''."
      code="<strct-status-matrix [rows]=&quot;[{ id: 'v711', code: 'VLAN 711', label: '…' }]&quot; /> · <strct-status-matrix [rows]=&quot;hosts&quot; [rowIds]=&quot;false&quot; />"
    >
      <div class="matrix-demo">
        <strct-status-matrix
          [rows]="vlanRows"
          [cols]="vlanCols"
          [cells]="vlanCells"
          rowHeading="VLAN"
          rollup="col"
          rollupLabel="Fabric"
          label="a code longer than a catalogue id, with its gap"
        />
        <strct-status-matrix
          [rows]="baselineRows"
          [cols]="baselineCols"
          [cells]="baselineCells"
          [rowIds]="false"
          rowHeading="Host"
          legend
          label="rows whose only id is a key — nothing printed, nothing indented"
        />
      </div>
    </app-demo>
  `,
  styles: [
    `
      .spark-row {
        display: flex;
        align-items: center;
        gap: 14px;
        width: 100%;
        max-width: 320px;
        margin-bottom: 6px;
      }
      .spark-lbl {
        width: 70px;
        font-size: 12px;
        color: var(--t2);
      }
      .spark-val {
        margin-left: auto;
        font-size: 12px;
        font-family: var(--font-data);
        color: var(--t1);
      }
      .matrix-demo {
        display: flex;
        flex-direction: column;
        gap: var(--space-3);
        width: 100%;
      }
      .wiring-demo,
      .topo-demo {
        display: flex;
        flex-direction: column;
        gap: var(--space-4);
        width: 100%;
      }
      /* The topology demo is the widest thing on the page on purpose: a
         fan-out with words on its lines needs the strips to put them in. */
      .topo-demo {
        gap: var(--space-3);
      }
      .wiring-foot {
        display: flex;
        flex-wrap: wrap;
        align-items: center;
        justify-content: space-between;
        gap: var(--space-3);
      }
      .chart-box {
        width: 100%;
        max-width: 520px;
      }
      /* 63 columns need room to each be a target of their own, so this one is
         not capped at the reading width the other demos use. */
      .chart-box--wide {
        max-width: 880px;
      }
      .chart-note {
        margin: var(--space-2) 0 0;
        color: var(--t3);
        font-size: var(--text-sm);
        font-variant-numeric: tabular-nums;
      }
      /* The width BUG-70-01 was filed at: two thirds of a 3-column board.
         The overflow stays visible so a label that leaves the chart's box is
         seen rather than silently cut, which is how it reached a release. */
      .chart-box--filed {
        max-width: 784px;
        overflow: visible;
      }
      .chart-box--stack {
        display: flex;
        flex-direction: column;
        gap: 14px;
      }
      .stack {
        display: flex;
        flex-direction: column;
        gap: 12px;
        width: 100%;
        max-width: 520px;
      }
      .echo {
        font-size: 12px;
        font-family: var(--font-data);
        color: var(--t3);
      }
      .gauge-row {
        display: flex;
        gap: 22px;
        flex-wrap: wrap;
      }
      .mt-grid {
        display: grid;
        grid-template-columns: repeat(auto-fit, minmax(170px, 1fr));
        gap: 12px;
        width: 100%;
      }
      .flow-demo {
        display: flex;
        flex-direction: column;
        gap: 18px;
        width: 100%;
        max-width: 480px;
      }
      .flow-demo button {
        align-self: flex-start;
      }
      .chart-stack {
        display: flex;
        flex-direction: column;
        gap: 12px;
        width: 100%;
      }
      .chart-toolbar {
        display: flex;
        align-items: center;
        gap: 12px;
        flex-wrap: wrap;
      }
      .chart-toolbar .spark-val {
        margin-left: auto;
        font-family: var(--font-data);
        font-size: 12px;
        color: var(--success);
      }
      .chart-hint {
        font-size: 11px;
        color: var(--t3);
      }
    `,
  ],
})
export class ChartsPage implements OnDestroy {
  // A wiring map: the fabric review's own case — four nodes, two ports each,
  // two top-of-rack switches, and the four readings that disagree.
  // FR-81-01 — the card behind a port: HyperStruct's Host ▸ Networking ▸
  // Overview, where a host adapter, the switch it is on and the port heard
  // on the cable each carry what the operator asks next.
  protected readonly detailNodes: StrctWiringNode[] = [
    {
      id: 'hv',
      label: 'HV-PRD-01',
      sublabel: 'Host adapters',
      column: 0,
      ports: [
        {
          id: 'vmgmt',
          label: 'vEthernet (Management)',
          meta: '10.20.4.11/24',
          status: 'success',
          detail: {
            title: 'vEthernet (Management)',
            rows: [
              { label: 'Connection', value: 'Management' },
              { label: 'IPv4', value: '10.20.4.11/24', mono: true },
              { label: 'VLAN', value: '104 (access)' },
              { label: 'MTU', value: '1500' },
              { label: 'Gateway', value: '10.20.4.1', mono: true },
              { label: 'DNS', value: '10.20.4.5, 10.20.4.6', mono: true },
            ],
            note: 'Click to open it in Host adapters.',
          },
        },
        {
          id: 'vstor',
          label: 'vEthernet (Storage)',
          meta: '10.20.9.11/24 · jumbo',
          status: 'success',
          detail: {
            title: 'vEthernet (Storage)',
            rows: [
              { label: 'Connection', value: 'Storage' },
              { label: 'IPv4', value: '10.20.9.11/24', mono: true },
              { label: 'VLAN', value: '709 (access)' },
              { label: 'MTU', value: '9014' },
            ],
          },
        },
      ],
    },
    {
      id: 'set',
      label: 'SETswitch',
      sublabel: 'Switch embedded teaming',
      column: 1,
      icon: 'switch',
      detail: {
        title: 'SETswitch',
        rows: [
          { label: 'Type', value: 'External, embedded teaming' },
          { label: 'Managed by', value: 'HV-PRD-01' },
          { label: 'Teaming', value: 'Switch independent' },
          { label: 'Load balancing', value: 'Hyper-V port' },
        ],
      },
      ports: [
        {
          id: 'slot3p1',
          label: 'SLOT 3 Port 1',
          meta: '25 GbE · up',
          status: 'success',
          detail: {
            title: 'SLOT 3 Port 1 · ConnectX-4 Lx',
            rows: [
              { label: 'Model', value: 'Mellanox ConnectX-4 Lx 25GbE' },
              { label: 'MAC', value: '0c:42:a1:3b:77:04', mono: true },
              { label: 'Driver', value: 'mlx5_core 23.10.1020', mono: true },
              { label: 'Speed', value: '25 Gbps, full duplex' },
              { label: 'Link', value: 'Up for 41 days' },
              { label: 'Heard', value: 'tor-a Eth1/11, 2 min ago' },
            ],
            note: 'Click to open it in Physical adapters.',
          },
        },
        {
          id: 'slot3p2',
          label: 'SLOT 3 Port 2',
          meta: '25 GbE · 6 flaps',
          status: 'warning',
          detail: {
            title: 'SLOT 3 Port 2 · ConnectX-4 Lx',
            rows: [
              { label: 'Model', value: 'Mellanox ConnectX-4 Lx 25GbE' },
              { label: 'MAC', value: '0c:42:a1:3b:77:05', mono: true },
              { label: 'Driver', value: 'mlx5_core 23.10.1020', mono: true },
              { label: 'Speed', value: '25 Gbps, full duplex' },
              { label: 'Link', value: '6 flaps in the last hour' },
            ],
          },
        },
      ],
    },
    {
      id: 'tora',
      label: 'tor-a',
      sublabel: 'Nexus 93180 · LLDP',
      column: 2,
      icon: 'switch',
      ports: [
        {
          id: 'a11',
          label: 'Eth1/11',
          meta: 'PFC 3',
          status: 'success',
          detail: {
            title: 'tor-a Eth1/11',
            rows: [
              { label: 'Switch', value: 'tor-a.dc-east' },
              { label: 'Port', value: 'Ethernet1/11', mono: true },
              { label: 'Description', value: 'HV-PRD-01 SLOT 3 P1' },
              { label: 'Native VLAN', value: '104' },
              { label: 'Tagged', value: '709, 711' },
              { label: 'MTU', value: '9216' },
              { label: 'Platform', value: 'N9K-C93180YC-EX, 10.3(4a)' },
              { label: 'Management', value: '10.20.0.21', mono: true },
            ],
          },
        },
        {
          id: 'a12',
          label: 'Eth1/12',
          meta: 'PFC 4',
          status: 'warning',
          detail: {
            title: 'tor-a Eth1/12',
            rows: [
              { label: 'Switch', value: 'tor-a.dc-east' },
              { label: 'Port', value: 'Ethernet1/12', mono: true },
              { label: 'Description', value: 'HV-PRD-01 SLOT 3 P2' },
              { label: 'Native VLAN', value: '104' },
              { label: 'MTU', value: '9216' },
            ],
          },
        },
      ],
    },
  ];
  protected readonly detailLinks: StrctWiringLink[] = [
    { id: 'd1', from: 'vmgmt', to: 'slot3p1', status: 'success' },
    { id: 'd2', from: 'vstor', to: 'slot3p2', status: 'success' },
    { id: 'd3', from: 'slot3p1', to: 'a11', status: 'success' },
    { id: 'd4', from: 'slot3p2', to: 'a12', status: 'warning', label: 'PFC 3 ≠ 4' },
  ];
  protected readonly detailPick = signal<string | null>(null);
  protected readonly detailPort = signal('');

  protected readonly fabricNodes: StrctWiringNode[] = [
    {
      id: 'hv1',
      label: 'HV-PRD-01',
      sublabel: 'SETswitch',
      column: 0,
      ports: [
        { id: 'hv1p1', label: 'SLOT 3 Port 1', meta: '25G · RDMA', status: 'success' },
        { id: 'hv1p2', label: 'SLOT 3 Port 2', meta: '25G · RDMA', status: 'warning' },
      ],
    },
    {
      id: 'hv2',
      label: 'HV-PRD-02',
      sublabel: 'SETswitch',
      column: 0,
      ports: [
        { id: 'hv2p1', label: 'SLOT 3 Port 1', meta: '25G · 6 flaps', status: 'warning' },
        { id: 'hv2p2', label: 'SLOT 3 Port 2', meta: '25G · RDMA', status: 'success' },
      ],
    },
    {
      id: 'hv3',
      label: 'HV-PRD-03',
      sublabel: 'SETswitch',
      column: 0,
      ports: [
        { id: 'hv3p1', label: 'SLOT 3 Port 1', meta: '25G · RDMA', status: 'success' },
        { id: 'hv3p2', label: 'SLOT 3 Port 2', meta: 'PFC 3', status: 'critical' },
      ],
    },
    {
      id: 'hv4',
      label: 'HV-PRD-04',
      sublabel: 'SETswitch',
      column: 0,
      ports: [
        { id: 'hv4p1', label: 'SLOT 3 Port 1', meta: '25G · RDMA', status: 'success' },
        { id: 'hv4p2', label: 'SLOT 3 Port 2', meta: '25G · RDMA', status: 'warning' },
      ],
    },
    {
      id: 'tora',
      label: 'tor-a',
      sublabel: 'Nexus 93180 · LLDP',
      column: 1,
      icon: 'switch',
      ports: [
        { id: 'a11', label: 'Eth1/11', meta: 'PFC 3', status: 'success' },
        { id: 'a12', label: 'Eth1/12', meta: 'PFC 3', status: 'warning' },
        { id: 'a13', label: 'Eth1/13', meta: 'PFC 3', status: 'success' },
        { id: 'a16', label: 'Eth1/16', meta: 'PFC 3', status: 'success' },
      ],
    },
    {
      id: 'torb',
      label: 'tor-b',
      sublabel: 'Nexus 93180 · LLDP',
      column: 1,
      icon: 'switch',
      ports: [
        { id: 'b11', label: 'Eth1/11', meta: 'not heard' },
        { id: 'b12', label: 'Eth1/12', meta: 'PFC 3', status: 'success' },
        { id: 'b14', label: 'Eth1/14', meta: 'PFC 4', status: 'critical' },
        { id: 'b16', label: 'Eth1/16', meta: 'VLAN 711', status: 'warning' },
      ],
    },
  ];

  protected readonly fabricLinks: StrctWiringLink[] = [
    { id: 'l1', from: 'hv1p1', to: 'a11', status: 'success' },
    { id: 'l2', from: 'hv1p2', to: 'b11', style: 'dashed', label: 'not heard for 2 d' },
    { id: 'l3', from: 'hv2p1', to: 'a12', status: 'warning', label: '6 flaps in 1 h' },
    { id: 'l4', from: 'hv2p2', to: 'b12', status: 'success' },
    { id: 'l5', from: 'hv3p1', to: 'a13', status: 'success' },
    { id: 'l6', from: 'hv3p2', to: 'b14', status: 'critical', label: 'PFC 3 ≠ 4' },
    { id: 'l7', from: 'hv4p1', to: 'a16', status: 'success' },
    { id: 'l8', from: 'hv4p2', to: 'b16', status: 'warning', label: 'VLAN 712 missing' },
  ];

  // Thirty-two hosts, four adapters each: two on one switch of a pair, two on
  // the other. One host is open at a time; everything else is a head.
  protected readonly openHost = signal<string | null>('many-h7');
  private readonly manyCables = Array.from({ length: 128 }, (_, i) => {
    const h = Math.floor(i / 4);
    const sw = (h % 2) * 2 + (i % 2);
    const status: StrctStatus = i === 26 ? 'critical' : i === 81 ? 'warning' : 'success';
    return {
      id: `many-c${i}`,
      host: `many-h${h + 1}`,
      adapter: (i % 4) + 1,
      sw,
      slot: h * 2 + 1 + (i % 4 > 1 ? 1 : 0),
      status,
    };
  });
  protected readonly manyNodes = computed<StrctWiringNode[]>(() => {
    const open = this.openHost();
    return [
      ...Array.from({ length: 32 }, (_, i) => {
        const id = `many-h${i + 1}`;
        return {
          id,
          label: `HV-PRD-${String(i + 1).padStart(2, '0')}`,
          icon: 'host',
          column: 0,
          collapsed: id !== open,
          ports: this.manyCables
            .filter((c) => c.host === id)
            .map((c) => ({
              id: c.id,
              label: `Adapter ${c.adapter}`,
              meta: '25G',
              status: c.status,
            })),
        };
      }),
      ...['tor-a', 'tor-b', 'tor-c', 'tor-d'].map((label, sw) => {
        const mine = this.manyCables.filter((c) => c.sw === sw);
        const drawn = mine.filter((c) => c.host === open);
        const rest = mine.length - drawn.length;
        return {
          id: `many-s${sw}`,
          label,
          icon: 'switch',
          column: 1,
          collapsed: !drawn.length,
          ports: [
            ...drawn.map((c) => ({ id: `${c.id}-far`, label: `Eth1/${c.slot}`, status: c.status })),
            { id: `many-s${sw}-rest`, label: `${rest} other ports` },
          ],
        };
      }),
    ];
  });
  protected readonly manyLinks = computed<StrctWiringLink[]>(() =>
    this.manyCables.map((c) => {
      const drawn = c.host === this.openHost();
      return {
        id: `${c.id}-l`,
        from: c.id,
        to: drawn ? `${c.id}-far` : `many-s${c.sw}-rest`,
        status: c.status,
        muted: !drawn,
        label:
          c.status === 'critical'
            ? 'PFC 3 ≠ 4'
            : c.status === 'warning'
              ? '6 flaps in 1 h'
              : undefined,
      };
    }),
  );
  protected toggleHost(node: StrctWiringNode): void {
    if (node.column === 0) this.openHost.update((at) => (at === node.id ? null : node.id));
  }

  // FR-96: the drawing HyperStruct's operators approved, hosts above and the
  // two switches below. Each host has two adapters of two ports, and each
  // adapter reaches both switches.
  private static panel(hosts: number): { nodes: StrctWiringNode[]; links: StrctWiringLink[] } {
    const nodes: StrctWiringNode[] = [];
    const links: StrctWiringLink[] = [];
    const heard: Record<string, StrctWiringPort[]> = { a: [], b: [] };
    for (let h = 1; h <= hosts; h++) {
      const ports: StrctWiringPort[] = [];
      for (let nic = 1; nic <= 2; nic++) {
        for (const [i, leaf] of ['a', 'b'].entries()) {
          const id = `h${h}n${nic}p${i + 1}`;
          const eth = (h - 1) * 2 + nic;
          ports.push({ id, label: `${i + 1}`, group: `NIC${nic}` });
          heard[leaf].push({ id: `${leaf}${eth}`, label: `${eth}` });
          links.push({ id: `c-${id}`, from: id, to: `${leaf}${eth}` });
        }
      }
      nodes.push({ id: `h${h}`, label: `hv-node-0${h}`, column: 0, ports });
    }
    for (const leaf of ['a', 'b']) {
      nodes.push({
        id: `leaf-${leaf}`,
        label: `LEAF-${leaf.toUpperCase()}`,
        column: 1,
        ports: heard[leaf],
      });
    }
    return { nodes, links };
  }

  private static readonly PANEL = ChartsPage.panel(4);
  protected readonly panelNodes = ChartsPage.PANEL.nodes;
  protected readonly panelLinks = ChartsPage.PANEL.links;
  protected readonly panelLink = signal<string | null>(null);
  protected readonly panelPick = signal<string | null>(null);

  /** The same fabric with eight hosts, and one of everything that goes wrong. */
  private static states(): { nodes: StrctWiringNode[]; links: StrctWiringLink[] } {
    const { nodes, links } = ChartsPage.panel(8);
    const marks: Record<string, Partial<StrctWiringPort>> = {
      h3n2p1: { mark: 'alert', markLabel: 'Mismatch, expected LEAF-A Eth1/6' },
      h5n1p2: { mark: 'hollow', markLabel: 'Missing, nothing heard on it' },
      h6n2p2: { mark: 'clock', markLabel: 'Stale, last heard 26 hours ago' },
      h8n2p1: { mark: 'unknown', markLabel: 'Capture failed', unlinked: 'not read' },
      h8n2p2: { mark: 'unknown', markLabel: 'Capture failed', unlinked: 'not read' },
      a16: { unlinked: 'no host heard on it' },
      h2n1p1: {
        detail: {
          title: 'hv-node-02 · NIC1 port 1',
          rows: [
            { label: 'Adapter', value: 'ConnectX-6 Dx' },
            { label: 'MAC', value: '0c:42:a1:7b:20:1e', mono: true },
            { label: 'Speed', value: '25 Gbps' },
          ],
        },
      },
    };
    for (const p of ['h7n1p1', 'h7n1p2', 'h7n2p1', 'h7n2p2']) {
      marks[p] = { mark: 'ring', markLabel: 'No baseline' };
    }
    const cables = links
      .filter((l) => !l.from.startsWith('h8n2'))
      .map((l): StrctWiringLink => {
        if (l.from === 'h3n2p1') return { ...l, line: 'thin-dashed' };
        if (l.from === 'h5n1p2') return { ...l, line: 'dashed' };
        if (l.from === 'h6n2p2') return { ...l, line: 'dotted' };
        return l;
      });
    // Where the mismatched cable really goes.
    cables.push({ id: 'c-h3n2p1-heard', from: 'h3n2p1', to: 'b16' });
    return {
      nodes: nodes.map((n) => ({
        ...n,
        sublabel:
          n.id === 'leaf-a'
            ? 'Nexus 93180YC-FX · 48 + 6 ports'
            : n.id === 'leaf-b'
              ? 'Model not recognised, only the ports heard are drawn'
              : undefined,
        // The switch names its ports in full; the faceplate prints the number.
        ports: n.ports.map((p) => ({
          ...p,
          ...marks[p.id],
          label: n.id === 'leaf-a' ? `Eth1/${p.label}` : p.label,
        })),
        faceplate:
          n.id === 'leaf-a'
            ? {
                slots: Array.from({ length: 54 }, (_, i) => ({
                  id: `a${i + 1}`,
                  label: `${i + 1}`,
                  gapBefore: i === 48,
                })),
              }
            : undefined,
      })),
      links: cables,
    };
  }

  private static readonly STATES = ChartsPage.states();
  protected readonly stateNodes = ChartsPage.STATES.nodes;
  protected readonly stateLinks = ChartsPage.STATES.links;
  protected readonly stateLink = signal<string | null>(null);
  protected readonly statePick = signal<string | null>(null);

  protected readonly wiringKey: StrctLegendItem[] = [
    { label: 'agrees', status: 'success', shape: 'line' },
    { label: 'to review', status: 'warning', shape: 'line' },
    { label: 'critical', status: 'critical', shape: 'line' },
    { label: 'not in the latest capture', shape: 'dash', muted: true },
  ];

  protected readonly wiringPick = signal<string | null>('l6');
  protected readonly pickedLink = computed(() => {
    const link = this.fabricLinks.find((l) => l.id === this.wiringPick());
    if (!link) return 'Pick a cable or a port.';
    const name = (id: string) => {
      for (const n of this.fabricNodes) {
        const p = n.ports.find((q) => q.id === id);
        if (p) return `${n.label} ${p.label}`;
      }
      return id;
    };
    return `${name(link.from)} ↔ ${name(link.to)}${link.label ? ` · ${link.label}` : ''}`;
  });

  // Columns nobody declared: the tiers come out of the cabling.
  // BUG-74-01: a code longer than 2.4em used to run into its label —
  // "VLAN 711DC2.mVS.Prd.Int.Gen.1". FR-75-01: rows whose only id is an
  // internal key, printed as "c:PROD-CL02PROD-CL02".
  protected readonly vlanRows: StrctMatrixAxis[] = [
    { id: 'v711', code: 'VLAN 711', label: 'DC2.mVS.Prd.Int.Gen.1' },
    { id: 'v712', code: 'VLAN 712', label: 'DC2.mVS.Prd.Int.Mng.1', hint: 'management, untagged' },
    { id: 'pv100', code: 'PVLAN 100', label: 'DC2.mVS.Prd.Isolated' },
  ];
  protected readonly vlanCols: StrctMatrixAxis[] = [
    { id: 'a', label: 'tor-a' },
    { id: 'b', label: 'tor-b' },
  ];
  protected readonly vlanCells: StrctMatrixCell[] = [
    { row: 'v711', col: 'a', state: 'success' },
    { row: 'v711', col: 'b', state: 'success' },
    { row: 'v712', col: 'a', state: 'success' },
    { row: 'v712', col: 'b', state: 'warning', detail: 'tagged on tor-b, untagged on tor-a' },
    { row: 'pv100', col: 'a', state: 'success' },
    { row: 'pv100', col: 'b', state: 'critical', detail: 'promiscuous port missing' },
  ];

  protected readonly baselineRows: StrctMatrixAxis[] = [
    { id: 'h:1', label: 'HV-PRD-01' },
    { id: 'h:2', label: 'HV-PRD-02', hint: 'in maintenance' },
    { id: 'h:3', label: 'HV-PRD-03' },
  ];
  protected readonly baselineCols: StrctMatrixAxis[] = [
    { id: 'sec', label: 'Security' },
    { id: 'fw', label: 'Firmware' },
    { id: 'drv', label: 'Drivers' },
  ];
  protected readonly baselineCells: StrctMatrixCell[] = [
    { row: 'h:1', col: 'sec', state: 'success' },
    { row: 'h:1', col: 'fw', state: 'success' },
    { row: 'h:1', col: 'drv', state: 'warning', detail: 'NIC driver 2.1.4, baseline wants 2.2.0' },
    { row: 'h:2', col: 'sec', state: 'unjudged', detail: 'host in maintenance, not scanned' },
    { row: 'h:2', col: 'fw', state: 'unjudged', detail: 'host in maintenance, not scanned' },
    { row: 'h:2', col: 'drv', state: 'unjudged', detail: 'host in maintenance, not scanned' },
    { row: 'h:3', col: 'sec', state: 'critical', detail: '3 patches missing since 2026-09' },
    { row: 'h:3', col: 'fw', state: 'success' },
    { row: 'h:3', col: 'drv', state: 'success' },
  ];

  // FR-72-01's own case: the CHECKS BY NODE card of the Network Health
  // reference. The codes are the reference's own states — p passed, w warning,
  // c critical, n note, u not judged, . not on this subject — so the fixture
  // is the screenshot rather than a paraphrase of it.
  private static readonly CHECKS: [string, string, string][] = [
    ['H2', 'Team members alike, same on every node', 'ppppp'],
    ['H3', 'Driver', 'npppp'],
    ['H4', 'Link stability', 'pwpp.'],
    ['H5', 'PCI Express slot', 'ppup.'],
    ['H6', 'Switch side heard', 'wppp.'],
    ['H7', 'VLANs on the switch port', 'uppwp'],
    ['H8', 'Frame size end to end', 'ppppp'],
    ['H9', 'Priority flow control', 'ppcpp'],
    ['H10', 'Traffic classes (ETS)', 'ppppp'],
    ['H11', 'RDMA where SMB runs', 'pppup'],
    ['H12', 'RDMA vNIC pinning', 'pppw.'],
    ['H13', 'No aggregation under SET', 'pppp.'],
    ['H14', 'Two switches per team', 'ppppp'],
    ['H15', 'Addresses and subnets', 'pppp.'],
    ['H16', 'Cluster network roles', '....p'],
    ['H17', 'Live migration path', '....p'],
    ['H19', 'Other controllers', 'ppppp'],
  ];
  private static readonly STATE: Record<string, StrctMatrixCell['state']> = {
    p: 'success',
    w: 'warning',
    c: 'critical',
    n: 'accent',
    u: 'unjudged',
    '.': 'off-subject',
  };
  private static readonly DETAIL: Record<string, string> = {
    'H9|n3': 'PFC 3 · policy and adapter ≠ 4 · LLDP and link peer',
    'H6|n1': 'nothing heard on the switch side for 2 d',
    'H4|n2': '6 flaps in 1 h',
    'H3|n1': 'driver 2.1.4 · newer than the other three',
    'H12|n4': 'two RDMA vNICs on one pNIC',
    'H7|n4': 'VLAN 712 missing on the switch port',
  };

  protected readonly checkRows: StrctMatrixAxis[] = ChartsPage.CHECKS.map(([id, label]) => ({
    id,
    label,
    // One row with a second line, so the grid is always drawn with a head
    // taller than one line — the case BUG-70-01 was filed about one chart
    // over, where a label that wrapped dragged its row's marks off the row.
    ...(id === 'H2' ? { hint: 'members, drivers and firmware alike' } : {}),
  }));
  protected readonly checkCols: StrctMatrixAxis[] = [
    { id: 'n1', label: 'HV-PRD-01' },
    { id: 'n2', label: 'HV-PRD-02' },
    { id: 'n3', label: 'HV-PRD-03' },
    { id: 'n4', label: 'HV-PRD-04' },
    { id: 'cl', label: 'Cluster', hint: 'cross-node rows', kind: 'summary' },
  ];
  protected readonly checkCells: StrctMatrixCell[] = ChartsPage.CHECKS.flatMap(([id, , codes]) =>
    [...codes].map((code, i) => {
      const col = ['n1', 'n2', 'n3', 'n4', 'cl'][i];
      const detail = ChartsPage.DETAIL[`${id}|${col}`];
      return { row: id, col, state: ChartsPage.STATE[code], ...(detail ? { detail } : {}) };
    }),
  );
  protected readonly matrixPicked = signal<StrctMatrixCellEvent | null>(null);
  protected readonly matrixEcho = computed(() => {
    const p = this.matrixPicked();
    return p
      ? `${p.row.id} ${p.row.label} · ${p.col.label}: ${p.state}${p.cell?.detail ? ` — ${p.cell.detail}` : ''}`
      : 'Tab into the grid, then use the arrow keys. Enter picks a cell.';
  });

  protected readonly tierNodes: StrctWiringNode[] = [
    {
      // BUG-72-03's own case: a 14-character host name beside a sublabel
      // wider than the column, which used to put the name down the card one
      // letter a line.
      id: 'hva',
      label: 'PDASHPVGENC201',
      sublabel: 'SET DC2.mVS.Prd.Int.Mng.1, SET DC2.mVS.Prd.Int.Gen.1',
      ports: [{ id: 'hva1', label: 'nic0', meta: '25G', status: 'success' }],
    },
    {
      id: 'hvb',
      label: 'hv-b',
      sublabel: 'compute',
      ports: [
        { id: 'hvb1', label: 'nic0', meta: '25G', status: 'success' },
        { id: 'hvb2', label: 'nic1', meta: '25G', status: 'critical' },
      ],
    },
    {
      id: 'leaf',
      label: 'leaf-01',
      sublabel: 'Nexus 93180',
      icon: 'switch',
      ports: [
        { id: 'ld1', label: 'Eth1/1', meta: 'access', status: 'success' },
        { id: 'ld2', label: 'Eth1/2', meta: 'access', status: 'success' },
        { id: 'lu1', label: 'Eth1/49', meta: 'uplink', status: 'success' },
        { id: 'lu2', label: 'Eth1/50', meta: 'uplink', status: 'warning' },
      ],
    },
    {
      id: 'sp1',
      label: 'spine-01',
      sublabel: 'Nexus 9336',
      icon: 'switch',
      ports: [
        { id: 'sp1a', label: 'Eth1/7', meta: '100G', status: 'success' },
        { id: 'sp1b', label: 'Eth1/8', meta: '100G', status: 'critical' },
      ],
    },
    {
      id: 'sp2',
      label: 'spine-02',
      sublabel: 'Nexus 9336',
      icon: 'switch',
      ports: [{ id: 'sp2a', label: 'Eth1/7', meta: '100G', status: 'warning' }],
    },
  ];

  protected readonly tierLinks: StrctWiringLink[] = [
    { id: 't1', from: 'hva1', to: 'ld1', status: 'success' },
    { id: 't2', from: 'hvb1', to: 'ld2', status: 'success' },
    { id: 't3', from: 'lu1', to: 'sp1a', status: 'success' },
    { id: 't4', from: 'lu2', to: 'sp2a', status: 'warning', label: 'CRC errors rising' },
    // The picture's own finding: a host cabled straight into a spine, two
    // tiers in one hop. The cable has to cross the leaf to say so.
    { id: 't5', from: 'hvb2', to: 'sp1b', status: 'critical', label: 'cabled past the leaf' },
  ];

  // FR-48-31 — the blast radius, and a two-level topology.
  protected readonly blastNodes: StrctFlowNode[] = [
    { id: 'src', label: 'hv-01.dc-west', column: 0, status: 'warning', data: '6 VMs running' },
    {
      id: 't1',
      label: 'hv-02.dc-west',
      column: 1,
      status: 'success',
      data: '4 VMs would land here',
    },
    {
      id: 't2',
      label: 'hv-03.dc-west',
      column: 1,
      status: 'success',
      data: '1 VM would land here',
    },
    {
      id: 'down',
      label: 'sql-vm-02',
      column: 2,
      status: 'critical',
      data: 'no host with enough memory',
    },
  ];
  /** The third column is part of the answer even when nothing lands in it. */
  protected readonly blastColumns = [
    'This host',
    'Lands on',
    { heading: 'Stays down', emptyText: 'no other member' },
  ];

  /** Nothing lands: the second column is empty and the third is the finding. */
  protected readonly lastMemberNodes: StrctFlowNode[] = [
    { id: 'src9', label: 'hv-09.dc-east', column: 0, status: 'warning', data: '3 VMs running' },
    {
      id: 'nowhere',
      label: 'Nowhere',
      column: 2,
      status: 'critical',
      emphasis: 'surface',
      data: 'all 3 VMs stay down',
    },
  ];
  protected readonly lastMemberColumns = [
    'This host',
    { heading: 'Lands on', emptyText: 'no other member' },
    'Stays down',
  ];
  protected readonly lastMemberEdges: StrctFlowEdge[] = [
    { from: 'src9', to: 'nowhere', status: 'critical', style: 'dashed' },
  ];

  protected readonly blastEdges: StrctFlowEdge[] = [
    { from: 'src', to: 't1', status: 'success' },
    { from: 'src', to: 't2', status: 'success' },
    { from: 'src', to: 'down', status: 'critical', style: 'dashed' },
  ];
  // A virtual switch's topology: port profiles feed the switch, the switch
  // has members, each member has its uplinks (FR-59-08).
  protected readonly mvsNodes: StrctFlowNode[] = [
    { id: 'pp-mgmt', label: 'mgmt', column: 0, icon: 'tag', sublabel: 'VLAN 10' },
    { id: 'pp-vm', label: 'vm-traffic', column: 0, icon: 'tag', sublabel: 'VLAN 200–209' },
    {
      id: 'mvs',
      label: 'mvs-01',
      column: 1,
      icon: 'network',
      status: 'success',
      sublabel: '2 members',
    },
    { id: 'hv-01', label: 'hv-01', column: 2, icon: 'host', status: 'success' },
    {
      id: 'hv-02',
      label: 'hv-02',
      column: 2,
      icon: 'host',
      status: 'warning',
      sublabel: '1 uplink down',
    },
    { id: 'u1', label: 'ToR-A · 1/0/7', column: 3, icon: 'link' },
    { id: 'u2', label: 'ToR-B · 1/0/7', column: 3, icon: 'link' },
    { id: 'u3', label: 'ToR-A · 1/0/8', column: 3, icon: 'link', status: 'critical' },
  ];
  protected readonly mvsEdges: StrctFlowEdge[] = [
    { from: 'pp-mgmt', to: 'mvs' },
    { from: 'pp-vm', to: 'mvs' },
    { from: 'mvs', to: 'hv-01' },
    { from: 'mvs', to: 'hv-02' },
    // What the lines are, not only how they are: two members of one team on
    // two different switches is the answer to "is this host dual-homed", and
    // the picture cannot give it without the words.
    { from: 'hv-01', to: 'u1', label: 'LACP · 25G' },
    { from: 'hv-01', to: 'u2', label: 'LACP · 25G' },
    { from: 'hv-02', to: 'u3', status: 'critical', style: 'dashed', label: 'down 2 d' },
  ];
  protected readonly mvsPicked = signal('');
  protected readonly mvsSelected = signal<string | null>(null);

  protected readonly topoNodes: StrctFlowNode[] = [
    { id: 'sw', label: 'vSwitch0', status: 'accent' },
    { id: 'h1', label: 'hv-01', status: 'success' },
    { id: 'h2', label: 'hv-02', status: 'success' },
    { id: 'u1', label: 'uplink 1', sublabel: '10 GbE' },
    { id: 'u2', label: 'uplink 2', sublabel: '10 GbE', status: 'warning' },
    { id: 'net', label: 'Production', status: 'accent' },
  ];
  protected readonly topoEdges: StrctFlowEdge[] = [
    { from: 'sw', to: 'h1', status: 'accent' },
    { from: 'sw', to: 'h2', status: 'accent' },
    { from: 'h1', to: 'u1', animated: true },
    { from: 'h2', to: 'u2', status: 'warning', style: 'dashed' },
    { from: 'u1', to: 'net', status: 'accent' },
    { from: 'u2', to: 'net', status: 'warning', style: 'dashed' },
  ];

  // FR-48-23 — one key, three shapes.
  protected readonly edgeKey: StrctLegendItem[] = [
    { label: 'Uplink', color: 'var(--chart-1)', shape: 'line' },
    { label: 'Standby', color: 'var(--chart-4)', shape: 'dash' },
    { label: 'Down', status: 'critical', shape: 'dot' },
  ];
  protected readonly stateKey: StrctLegendItem[] = [
    { label: 'Running', value: 12, status: 'success', shape: 'dot' },
    { label: 'Migrating', value: 3, status: 'accent', shape: 'dot' },
    { label: 'Failed', value: 0, status: 'critical', shape: 'dot', muted: true },
  ];
  private readonly seriesOff = signal<string[]>([]);
  protected readonly seriesKey = computed<StrctLegendItem[]>(() =>
    ['CPU', 'Memory', 'Network'].map((label, i) => ({
      label,
      color: `var(--chart-${i + 1})`,
      shape: 'line',
      off: this.seriesOff().includes(label),
    })),
  );
  protected readonly seriesEcho = signal('');

  /** A catalogue, not a key: some counters this host does not collect. */
  protected readonly counterCatalogue = signal<StrctLegendItem[]>([
    { label: 'CPU ready', value: '12 ms', status: 'accent', shape: 'line' },
    { label: 'Memory ballooned', off: true, status: 'warning', shape: 'line' },
    { label: 'Disk latency', value: '3 ms', status: 'success', shape: 'line' },
    {
      label: 'Swap in',
      off: true,
      disabled: true,
      reason: 'Not collected on this host',
      shape: 'line',
    },
  ]);
  protected readonly counterEcho = signal('');
  protected toggleCounter(label: string): void {
    this.counterCatalogue.update((items) =>
      items.map((i) => (i.label === label ? { ...i, off: !i.off } : i)),
    );
    const on = this.counterCatalogue()
      .filter((i) => !i.off)
      .map((i) => i.label);
    this.counterEcho.set(on.length ? `charting: ${on.join(', ')}` : 'nothing picked');
  }
  protected toggleSeries(label: string): void {
    this.seriesOff.update((off) =>
      off.includes(label) ? off.filter((l) => l !== label) : [...off, label],
    );
    this.seriesEcho.set(
      this.seriesOff().length ? `off: ${this.seriesOff().join(', ')}` : 'all series on',
    );
  }
  protected readonly donutWithZero = [
    { label: 'Healthy', value: 12 },
    { label: 'Degraded', value: 3 },
    { label: 'Failed', value: 0 },
  ];

  protected readonly tileEcho = signal('');

  // Line & area demo controls.
  protected readonly area = signal(true);
  protected readonly glow = signal(true);
  protected readonly curve = signal<StrctChartCurve>('smooth');
  protected readonly curveOptions: StrctSegmentedOption[] = [
    { value: 'smooth', label: 'Smooth' },
    { value: 'linear', label: 'Linear' },
    { value: 'step', label: 'Step' },
  ];

  // Live-stream demo: a fixed-length sliding window of values.
  protected readonly streamInterval = 900;
  protected readonly stream = signal<number[]>(
    Array.from({ length: 40 }, (_, i) => 45 + Math.round(18 * Math.sin(i / 4))),
  );
  protected readonly streaming = signal(false);
  protected readonly lastValue = computed(() => {
    const s = this.stream();
    return s.length ? s[s.length - 1] : 0;
  });
  private streamTimer: ReturnType<typeof setInterval> | null = null;
  private streamSeed = 40;

  protected toggleStream(): void {
    if (this.streaming()) {
      this.stopStream();
      return;
    }
    this.streaming.set(true);
    this.streamTimer = setInterval(() => {
      // Bounded random walk in [8, 96].
      this.streamSeed += 1;
      const drift = 10 * Math.sin(this.streamSeed / 5);
      const next = Math.max(8, Math.min(96, this.lastValue() + drift + (this.streamSeed % 7) - 3));
      this.stream.update((w) => [...w.slice(1), Math.round(next)]);
    }, this.streamInterval);
  }

  private stopStream(): void {
    if (this.streamTimer !== null) {
      clearInterval(this.streamTimer);
      this.streamTimer = null;
    }
    this.streaming.set(false);
  }

  ngOnDestroy(): void {
    this.stopStream();
  }

  protected readonly meterThresholds = { warning: 70, critical: 90 };
  protected readonly flowing = signal(true);
  protected readonly haNodes: StrctFlowNode[] = [
    { id: 'a', label: 'hyperstruct01', role: 'ACTIVE', status: 'success' },
    { id: 'b', label: 'hyperstruct02', role: 'STANDBY', status: 'accent' },
  ];
  protected readonly pipeline: StrctFlowNode[] = [
    { id: 's', label: 'primary', sublabel: 'us-east' },
    { id: 'r', label: 'replica', sublabel: 'us-west' },
  ];

  protected readonly cpuTrend = [40, 52, 48, 61, 55, 68, 62, 70, 62];
  protected readonly memTrend = [70, 72, 75, 74, 78, 80, 79, 82, 81];
  protected readonly netTrend = [120, 180, 90, 260, 200, 340, 280, 310, 340];
  // FR-90: a host's failover. Two series — what arrives, and what stays free
  // — read as one column per member, plus the stranded VMs as thresholds.
  protected readonly memberNames = ['hv-02', 'hv-03', 'hv-04', 'hv-05', 'hv-06', 'hv-07'];
  protected readonly landing = [
    { data: [18, 24, 12, null, null, null], label: 'Arriving', color: 'success' as const },
    { data: [24, 18, 26, 31, 29, 34], label: 'Left free', color: 'neutral' as const },
  ];
  // Two VMs within 4 GB of each other: at this height their lines are ~11px
  // apart, closer than a label is tall, which is the case the labels have to
  // survive — and the names are how the reader knows which VM is stranded.
  protected readonly stranded = [
    { value: 64, label: 'sql-prd-01, sql-prd-02', status: 'critical' as const, dashed: true },
    { value: 60, label: 'erp-app-01', status: 'critical' as const, dashed: true },
  ];
  // The three that take nothing step back; they are still part of the answer.
  protected readonly takesNothing: StrctChartEmphasis[] = [
    'normal',
    'normal',
    'normal',
    'muted',
    'muted',
    'muted',
  ];
  protected readonly pickedMember = signal<number | null>(null);
  protected readonly gb = (v: number) => `${v} GB`;
  // Every member of a 64-node cluster — the most the product allows, so this is
  // the density the composition has to survive without changing.
  protected readonly denseNames = Array.from(
    { length: 64 },
    (_, i) => `hv-${String(i + 1).padStart(2, '0')}`,
  );
  protected readonly denseLanding = [
    {
      data: this.denseNames.map((_, i) => (i % 4 === 0 ? null : 4 + ((i * 7) % 19))),
      label: 'Arriving',
      color: 'success' as const,
    },
    {
      data: this.denseNames.map((_, i) => 6 + ((i * 11) % 23)),
      label: 'Left free',
      color: 'neutral' as const,
    },
  ];
  protected readonly pickedDense = signal<number | null>(null);
  // The agent stopped reporting twice. Drawn as two broken runs, not a dip.
  protected readonly diskTrend = [48, 55, null, null, 61, 58, 64, null, 70];
  // One reading in the whole window: a dot, because a one-point polyline
  // paints nothing at all.
  protected readonly iopsTrend = [null, null, null, 42, null, null, null];
  protected readonly errTrend = [8, 6, 7, 5, 4, 3];

  protected readonly hours = ['00', '04', '08', '12', '16', '20', '24'];
  protected readonly dayCpu = [22, 35, 48, 72, 65, 58, 44];

  // Multi-series demo: network in vs out (% of link capacity).
  protected readonly netSeries: StrctChartSeries[] = [
    { data: [30, 45, 38, 62, 55, 78, 48], label: 'In', status: 'accent' },
    { data: [18, 28, 22, 40, 35, 52, 30], label: 'Out', status: 'success', dash: true },
  ];
  protected readonly netThresholds: StrctChartThreshold[] = [
    { value: 90, status: 'critical', label: 'cap' },
  ];
  protected readonly pctFormat = (v: number) => v.toFixed(0) + '%';

  // BUG-91-01 fixture: HyperStruct's own size text — the label carries its unit,
  // because a bare number hides which unit the axis is in. Input is MB.
  protected readonly byteText = (mb: number): string => {
    if (mb <= 0) return '0 B';
    if (mb >= 1024 * 1024) return (mb / (1024 * 1024)).toFixed(2) + ' TB';
    if (mb >= 1024) return (mb / 1024).toFixed(1) + ' GB';
    return mb.toFixed(0) + ' MB';
  };
  /** A deliberately wider unit, so the gutter cannot be a constant that happens to fit. */
  protected readonly iopsText = (v: number): string =>
    v >= 1000 ? (v / 1000).toFixed(1) + 'k IOPS' : v.toFixed(0) + ' IOPS';
  protected readonly memMb = [20480, 30720, 26624, 51200, 45056, 65536, 40960];
  protected readonly iopsSeries = [4200, 9800, 7400, 15600, 12400, 21000, 11800];

  // Monitoring demo: 30-minute CPU window with an agent outage (nulls) and a
  // min–max envelope around the per-bucket average.
  protected readonly monLabels = Array.from({ length: 30 }, (_, i) => `${i}m`);
  protected readonly monSeries: StrctChartSeries[] = (() => {
    const avg: (number | null)[] = [];
    const lo: (number | null)[] = [];
    const hi: (number | null)[] = [];
    for (let i = 0; i < 30; i++) {
      if (i >= 12 && i <= 15) {
        avg.push(null);
        lo.push(null);
        hi.push(null);
        continue;
      }
      const base = 38 + 18 * Math.sin(i / 4) + (i > 20 ? 14 : 0);
      avg.push(Math.round(base));
      lo.push(Math.round(base - 6 - (i % 4)));
      hi.push(Math.round(base + 8 + ((i * 3) % 11)));
    }
    return [{ data: avg, lower: lo, upper: hi, label: 'CPU avg (min–max)' }];
  })();
  protected readonly monAnnotations: StrctChartAnnotation[] = [
    { index: 11, label: 'alarm', status: 'critical' },
    { index: 21, label: 'reboot', status: 'warning' },
  ];

  // Categorical demo: 4 distinct nodes on the theme's data palette.
  protected readonly catSeries: StrctChartSeries[] = ['node-a', 'node-b', 'node-c', 'node-d'].map(
    (label, n) => ({
      label,
      color: (['chart-1', 'chart-2', 'chart-3', 'chart-4'] as const)[n],
      data: Array.from({ length: 30 }, (_, i) =>
        Math.round(38 + 22 * Math.sin(i / (3.1 + n * 0.7) + n * 1.9) + 6 * Math.sin(i * 1.3 + n)),
      ),
    }),
  );

  // Synced crosshair demo: two metrics on one time axis.
  protected readonly syncCpu = Array.from({ length: 30 }, (_, i) =>
    Math.round(45 + 22 * Math.sin(i / 3.4) + 6 * Math.sin(i * 1.7)),
  );
  protected readonly syncMem = Array.from({ length: 30 }, (_, i) =>
    Math.round(62 + 9 * Math.sin(i / 5 + 2) + 4 * Math.cos(i * 1.3)),
  );
  protected readonly syncIdxCpu = signal<number | null>(null);
  protected readonly syncIdxMem = signal<number | null>(null);

  // Zoom & export demo: a dense 24h window.
  protected readonly zoomLabels = Array.from({ length: 96 }, (_, i) => {
    const m = i * 15;
    return `${String(Math.floor(m / 60)).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`;
  });
  protected readonly zoomData = Array.from({ length: 96 }, (_, i) =>
    Math.round(34 + 20 * Math.sin(i / 8) + 9 * Math.sin(i / 2.1) + (i > 60 && i < 66 ? 28 : 0)),
  );
  protected readonly zoomRange = signal<[number, number] | null>(null);

  // Stacked demo: storage tiers composing a total.
  protected readonly stackSeries: StrctChartSeries[] = [
    {
      data: Array.from({ length: 30 }, (_, i) => Math.round(20 + 6 * Math.sin(i / 4))),
      label: 'Hot tier',
      status: 'accent',
    },
    {
      data: Array.from({ length: 30 }, (_, i) => Math.round(14 + 5 * Math.cos(i / 5))),
      label: 'Warm tier',
      status: 'success',
    },
    {
      data: Array.from({ length: 30 }, (_, i) => Math.round(9 + 3 * Math.sin(i / 3 + 2))),
      label: 'Cold tier',
      status: 'warning',
    },
  ];

  // Time-axis demo: uneven sampling (bursts + quiet stretches).
  protected readonly timeStamps = [0, 1, 2, 3, 8, 9, 15, 16, 17, 25].map((m) => m * 60000);
  protected readonly timeData = [42, 45, 51, 48, 62, 58, 41, 44, 49, 46];
  protected readonly timeLabels = this.timeStamps.map((ms) => `${ms / 60000}m`);

  // Log demo: latency percentiles across three orders of magnitude.
  protected readonly latSeries: StrctChartSeries[] = [
    {
      data: Array.from({ length: 30 }, (_, i) => Math.round(3 + Math.abs(Math.sin(i / 5)) * 4)),
      label: 'p50',
      status: 'success',
    },
    {
      data: Array.from({ length: 30 }, (_, i) => Math.round(20 + Math.abs(Math.sin(i / 4)) * 40)),
      label: 'p95',
      status: 'accent',
    },
    {
      data: Array.from({ length: 30 }, (_, i) =>
        Math.round(150 + Math.abs(Math.sin(i / 6)) * 1400),
      ),
      label: 'p99',
      status: 'warning',
    },
  ];
  protected readonly msFormat = (v: number) => `${v} ms`;
  protected exportPng(chart: StrctChart): void {
    void chart.toPNG(2).then((url) => {
      const a = document.createElement('a');
      a.href = url;
      a.download = 'chart.png';
      a.click();
    });
  }

  protected readonly hostNames = ['hv-01', 'hv-02', 'hv-03', 'hv-04', 'hv-05'];
  /**
   * BUG-70-01, as filed: four volumes, the fourth never read, so its band has
   * a slot and a label but no bar.
   */
  protected readonly volumeUse: (number | null)[] = [78, 61, 54, null];
  protected readonly volumeNames = ['CSV-PROD-01', 'CSV-PROD-02', 'CSV-ARCH-01', 'CSV-PROD-04'];

  protected readonly perHost = [18, 24, 12, 30, 21];

  // Heatmap demo: host × hour CPU utilisation (%), busier during work hours.
  protected readonly heatHosts = ['hv-01', 'hv-02', 'hv-03', 'hv-04'];
  // Columns are keyed by the hour they mean ("14:00"), not by a bare number:
  // with colLabelEvery there is room to show it in full.
  protected readonly heatHours = Array.from(
    { length: 24 },
    (_, h) => `${String(h).padStart(2, '0')}:00`,
  );
  protected readonly cpuTip = (value: number, row: string, col: string): string =>
    `${row} · ${col} — ${value}% CPU`;
  protected readonly heatCells: StrctHeatmapCell[] = this.heatHosts.flatMap((row, r) =>
    this.heatHours
      .filter((_, h) => !(r === 2 && h >= 3 && h <= 5)) // hv-03: an agent outage
      .map((col, h) => ({
        row,
        col,
        value: Math.round(
          18 + 52 * Math.abs(Math.sin(h / 3.2 + r * 1.4)) + (h >= 9 && h <= 17 ? 14 : 0),
        ),
      })),
  );

  protected readonly vmStates: StrctDonutSegment[] = [
    { value: 36, label: 'Running', color: 'var(--success)' },
    { value: 8, label: 'Stopped', color: 'var(--t3)' },
    { value: 3, label: 'Suspended', color: 'var(--warning)' },
    { value: 1, label: 'Error', color: 'var(--critical)' },
  ];
}
