import { a as reactExports, o as jsxRuntimeExports } from "./worker-entry-QBlaIpi2.js";
import { f9 as Route, ck as useOverviewOptions, a as useTRPC, j as useQuery, fa as keepPreviousData, L as LinkButton, E as EmptyState, be as Skeleton } from "./router-CDLxJGio.js";
import { O as OverviewInterval } from "./overview-interval-DWs-3LS7.js";
import { O as OverviewRange } from "./overview-range-7K2gnJed.js";
import { P as PageContainer } from "./page-container-Dw_559J_.js";
import { P as PageHeader } from "./page-header-BDpINkb6.js";
import { R as ReportChartShortcut } from "./shortcut-1W0MPlLi.js";
import { b as Widget, a as WidgetHead, W as WidgetBody } from "./widget-bvNHsibQ.js";
import { B as BookOpen } from "./book-open-Bwj27ERT.js";
import { G as Gauge } from "./gauge-CHudXv5E.js";
import "node:async_hooks";
import "node:stream";
import "node:stream/web";
import "./pick-D0DuVvYG.js";
import "fs";
import "util";
import "stream";
import "zlib";
import "assert";
import "buffer";
import "./demo-share-DJyr_-8h.js";
import "./ReportInterval-B7UTnKVt.js";
import "./differenceInDays-D8IAuPXe.js";
import "./time-window-picker-D6TNSErF.js";
import "./index-DxXk7QJj.js";
import "./addDays-CUBiCtNK.js";
import "./endOfMonth-BT-0rE7e.js";
import "./startOfMonth--LGCXNGY.js";
const WEB_VITALS_EVENT = "web_vitals";
const WEB_VITALS_DOCS_URL = "https://docs.flarepanel.dev/tracking/web-vitals";
const VITALS = [
  {
    id: "lcp",
    label: "LCP",
    name: "Largest Contentful Paint",
    good: 2500,
    poor: 4e3,
    core: true
  },
  {
    id: "inp",
    label: "INP",
    name: "Interaction to Next Paint",
    good: 200,
    poor: 500,
    core: true
  },
  {
    id: "cls",
    label: "CLS",
    name: "Cumulative Layout Shift",
    good: 0.1,
    poor: 0.25,
    core: true
  },
  {
    id: "fcp",
    label: "FCP",
    name: "First Contentful Paint",
    good: 1800,
    poor: 3e3,
    core: false
  },
  {
    id: "ttfb",
    label: "TTFB",
    name: "Time to First Byte",
    good: 800,
    poor: 1800,
    core: false
  }
];
function rateVital(vital, value) {
  if (value <= vital.good) {
    return "good";
  }
  return value <= vital.poor ? "needs-improvement" : "poor";
}
function formatVital(id, value) {
  if (id === "cls") {
    return value.toFixed(2);
  }
  return value >= 1e3 ? `${(value / 1e3).toFixed(2)} s` : `${Math.round(value)} ms`;
}
const RATING_LABEL = {
  good: "Good",
  "needs-improvement": "Needs improvement",
  poor: "Poor"
};
const RATING_DOT = {
  good: "bg-emerald-500",
  "needs-improvement": "bg-amber-500",
  poor: "bg-red-500"
};
const RATING_TEXT = {
  good: "text-emerald-600 dark:text-emerald-400",
  "needs-improvement": "text-amber-600 dark:text-amber-400",
  poor: "text-red-600 dark:text-red-400"
};
function vitalSeries(ids = VITALS.map((v) => v.id)) {
  return ids.map((id) => ({
    id,
    name: WEB_VITALS_EVENT,
    displayName: `${VITALS.find((v) => v.id === id)?.label} p75`,
    segment: "property_p75",
    property: `properties.${id}`,
    filters: [
      {
        id: `${id}-set`,
        name: `properties.${id}`,
        operator: "isNotNull",
        value: []
      }
    ],
    type: "event"
  }));
}
const SAMPLE_SERIES = {
  id: "count",
  name: WEB_VITALS_EVENT,
  displayName: "Page loads measured",
  segment: "event",
  filters: [],
  type: "event"
};
const PATH_BREAKDOWN = [{
  id: "path",
  name: "path"
}];
const MAX_PAGES = 20;
function Component() {
  const {
    projectId
  } = Route.useParams();
  const {
    range,
    startDate,
    endDate,
    interval
  } = useOverviewOptions();
  const trpc = useTRPC();
  const base = {
    projectId,
    range,
    startDate,
    endDate,
    interval,
    chartType: "bar",
    previous: false,
    lineType: "monotone",
    metric: "sum"
  };
  const totals = useQuery(trpc.chart.aggregate.queryOptions({
    ...base,
    breakdowns: [],
    series: [SAMPLE_SERIES, ...vitalSeries()]
  }, {
    placeholderData: keepPreviousData
  }));
  const byPage = useQuery(trpc.chart.aggregate.queryOptions({
    ...base,
    breakdowns: PATH_BREAKDOWN,
    series: [SAMPLE_SERIES, ...vitalSeries(["lcp", "inp", "cls"])]
  }, {
    placeholderData: keepPreviousData
  }));
  const values = reactExports.useMemo(() => {
    const out = {};
    for (const serie of totals.data?.series ?? []) {
      const id = serieId(serie);
      if (id) {
        out[id] = serie.metrics.sum;
      }
    }
    return out;
  }, [totals.data]);
  const pages = reactExports.useMemo(() => pageRows(byPage.data?.series ?? []), [byPage.data]);
  const measured = values.count ?? 0;
  const loading = totals.isLoading;
  return /* @__PURE__ */ jsxRuntimeExports.jsxs(PageContainer, { children: [
    /* @__PURE__ */ jsxRuntimeExports.jsx(PageHeader, { actions: /* @__PURE__ */ jsxRuntimeExports.jsx(LinkButton, { href: WEB_VITALS_DOCS_URL, icon: BookOpen, target: "_blank", variant: "outline", children: "Setup guide" }), className: "mb-8", description: "How fast your pages load and respond for real visitors, at the 75th percentile, the value Google uses for search ranking.", title: "Web Vitals" }),
    /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "mb-6 flex flex-wrap items-center gap-2", children: [
      /* @__PURE__ */ jsxRuntimeExports.jsx(OverviewRange, {}),
      /* @__PURE__ */ jsxRuntimeExports.jsx(OverviewInterval, {})
    ] }),
    !loading && measured === 0 ? /* @__PURE__ */ jsxRuntimeExports.jsx(EmptyState, { description: "Turn on trackWebVitals in the tracker. Each page load then sends one web_vitals event, with LCP, INP, CLS, FCP and TTFB, when the visitor leaves the page.", icon: Gauge, title: "No Web Vitals yet", variant: "page", children: /* @__PURE__ */ jsxRuntimeExports.jsx(LinkButton, { href: WEB_VITALS_DOCS_URL, target: "_blank", children: "How to turn it on" }) }) : /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "space-y-8", children: [
      /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "card grid grid-cols-2 overflow-hidden rounded-md md:grid-cols-3 lg:grid-cols-5", children: VITALS.map((vital) => /* @__PURE__ */ jsxRuntimeExports.jsx(VitalCard, { loading, value: values[vital.id], vital }, vital.id)) }),
      /* @__PURE__ */ jsxRuntimeExports.jsx("p", { className: "-mt-5 text-muted-foreground text-xs tabular-nums", children: loading ? " " : `From ${measured.toLocaleString()} ${measured === 1 ? "page load" : "page loads"}. Browsers without the API for a metric leave it out, so some metrics come mostly from Chromium browsers.` }),
      /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "grid grid-cols-1 gap-4 lg:grid-cols-3", children: VITALS.filter((v) => v.core).map((vital) => /* @__PURE__ */ jsxRuntimeExports.jsxs(Widget, { className: "w-full", children: [
        /* @__PURE__ */ jsxRuntimeExports.jsx(WidgetHead, { children: /* @__PURE__ */ jsxRuntimeExports.jsxs("span", { className: "title", children: [
          vital.label,
          " p75 over time"
        ] }) }),
        /* @__PURE__ */ jsxRuntimeExports.jsx(WidgetBody, { children: /* @__PURE__ */ jsxRuntimeExports.jsx(ReportChartShortcut, { chartType: "linear", endDate, interval, options: {
          hideTable: true
        }, projectId, range, series: vitalSeries([vital.id]), startDate }) })
      ] }, vital.id)) }),
      /* @__PURE__ */ jsxRuntimeExports.jsx(PagesTable, { loading: byPage.isLoading, rows: pages })
    ] })
  ] });
}
function serieId(serie) {
  const id = serie.event.id;
  if (id === "count") {
    return "count";
  }
  return VITALS.find((v) => v.id === id)?.id ?? null;
}
function pageRows(series) {
  const rows = /* @__PURE__ */ new Map();
  for (const serie of series) {
    const path = serie.event.breakdowns?.path ?? serie.names.at(-1) ?? "";
    const id = serieId(serie);
    if (!(path && id)) {
      continue;
    }
    const row = rows.get(path) ?? {
      path,
      count: 0
    };
    if (id === "count") {
      row.count = serie.metrics.sum;
    } else if (id === "lcp" || id === "inp" || id === "cls") {
      row[id] = serie.metrics.sum;
    }
    rows.set(path, row);
  }
  return [...rows.values()].filter((row) => row.count > 0).sort((a, b) => b.count - a.count).slice(0, MAX_PAGES);
}
function VitalCard({
  vital,
  value,
  loading
}) {
  const rating = value === void 0 ? null : rateVital(vital, value);
  return /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "border-r border-b p-4 last:border-r-0", children: [
    /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "flex items-center justify-between gap-2", children: [
      /* @__PURE__ */ jsxRuntimeExports.jsx("span", { className: "font-medium text-sm", children: vital.label }),
      vital.core ? /* @__PURE__ */ jsxRuntimeExports.jsx("span", { className: "rounded-full border px-1.5 py-px text-[10px] text-muted-foreground", children: "Core" }) : null
    ] }),
    /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "mt-0.5 truncate text-muted-foreground text-xs", children: vital.name }),
    loading ? /* @__PURE__ */ jsxRuntimeExports.jsx(Skeleton, { className: "mt-3 h-7 w-20" }) : /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "mt-3 font-semibold text-2xl tabular-nums", children: value === void 0 ? "—" : formatVital(vital.id, value) }),
    /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "mt-1 flex items-center gap-1.5 text-xs", children: rating ? /* @__PURE__ */ jsxRuntimeExports.jsxs(jsxRuntimeExports.Fragment, { children: [
      /* @__PURE__ */ jsxRuntimeExports.jsx("span", { "aria-hidden": true, className: `size-1.5 rounded-full ${RATING_DOT[rating]}` }),
      /* @__PURE__ */ jsxRuntimeExports.jsx("span", { className: RATING_TEXT[rating], children: RATING_LABEL[rating] })
    ] }) : /* @__PURE__ */ jsxRuntimeExports.jsx("span", { className: "text-muted-foreground", children: loading ? " " : "No data" }) })
  ] });
}
function Cell({
  vital,
  value
}) {
  const def = VITALS.find((v) => v.id === vital);
  if (value === void 0) {
    return /* @__PURE__ */ jsxRuntimeExports.jsx("span", { className: "text-muted-foreground", children: "—" });
  }
  const rating = rateVital(def, value);
  return /* @__PURE__ */ jsxRuntimeExports.jsxs("span", { className: "inline-flex items-center justify-end gap-1.5 tabular-nums", children: [
    /* @__PURE__ */ jsxRuntimeExports.jsx("span", { "aria-hidden": true, className: `size-1.5 rounded-full ${RATING_DOT[rating]}` }),
    /* @__PURE__ */ jsxRuntimeExports.jsxs("span", { className: "sr-only", children: [
      RATING_LABEL[rating],
      ": "
    ] }),
    formatVital(vital, value)
  ] });
}
function PagesTable({
  rows,
  loading
}) {
  return /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "card overflow-hidden", children: [
    /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "flex items-center justify-between gap-2 border-b px-4 py-3", children: [
      /* @__PURE__ */ jsxRuntimeExports.jsx("h3", { className: "font-medium text-sm", children: "Pages" }),
      /* @__PURE__ */ jsxRuntimeExports.jsx("span", { className: "text-muted-foreground text-xs", children: "p75 per page, busiest first" })
    ] }),
    /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "overflow-x-auto", children: [
      /* @__PURE__ */ jsxRuntimeExports.jsxs("table", { className: "w-full text-sm", children: [
        /* @__PURE__ */ jsxRuntimeExports.jsx("thead", { children: /* @__PURE__ */ jsxRuntimeExports.jsxs("tr", { className: "border-b text-left text-muted-foreground text-xs", children: [
          /* @__PURE__ */ jsxRuntimeExports.jsx("th", { className: "px-4 py-2 font-medium", children: "Page" }),
          /* @__PURE__ */ jsxRuntimeExports.jsx("th", { className: "px-4 py-2 text-right font-medium", children: "Loads" }),
          /* @__PURE__ */ jsxRuntimeExports.jsx("th", { className: "px-4 py-2 text-right font-medium", children: "LCP" }),
          /* @__PURE__ */ jsxRuntimeExports.jsx("th", { className: "px-4 py-2 text-right font-medium", children: "INP" }),
          /* @__PURE__ */ jsxRuntimeExports.jsx("th", { className: "px-4 py-2 text-right font-medium", children: "CLS" })
        ] }) }),
        /* @__PURE__ */ jsxRuntimeExports.jsx("tbody", { children: loading ? [1, 2, 3].map((n) => /* @__PURE__ */ jsxRuntimeExports.jsx("tr", { className: "border-b last:border-b-0", children: /* @__PURE__ */ jsxRuntimeExports.jsx("td", { className: "px-4 py-2.5", colSpan: 5, children: /* @__PURE__ */ jsxRuntimeExports.jsx(Skeleton, { className: "h-4 w-2/3" }) }) }, n)) : rows.map((row) => /* @__PURE__ */ jsxRuntimeExports.jsxs("tr", { className: "border-b last:border-b-0", children: [
          /* @__PURE__ */ jsxRuntimeExports.jsx("td", { className: "max-w-[420px] truncate px-4 py-2.5 font-medium", children: row.path }),
          /* @__PURE__ */ jsxRuntimeExports.jsx("td", { className: "px-4 py-2.5 text-right text-muted-foreground tabular-nums", children: row.count.toLocaleString() }),
          /* @__PURE__ */ jsxRuntimeExports.jsx("td", { className: "px-4 py-2.5 text-right", children: /* @__PURE__ */ jsxRuntimeExports.jsx(Cell, { value: row.lcp, vital: "lcp" }) }),
          /* @__PURE__ */ jsxRuntimeExports.jsx("td", { className: "px-4 py-2.5 text-right", children: /* @__PURE__ */ jsxRuntimeExports.jsx(Cell, { value: row.inp, vital: "inp" }) }),
          /* @__PURE__ */ jsxRuntimeExports.jsx("td", { className: "px-4 py-2.5 text-right", children: /* @__PURE__ */ jsxRuntimeExports.jsx(Cell, { value: row.cls, vital: "cls" }) })
        ] }, row.path)) })
      ] }),
      !loading && rows.length === 0 ? /* @__PURE__ */ jsxRuntimeExports.jsx("p", { className: "px-4 py-10 text-center text-muted-foreground text-xs", children: "No pages measured in this period." }) : null
    ] })
  ] });
}
export {
  Component as component
};
//# sourceMappingURL=_app._organizationId._projectId.web-vitals-BPF1Bon7.js.map
