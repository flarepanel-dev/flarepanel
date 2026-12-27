import { a as reactExports, o as jsxRuntimeExports } from "./worker-entry-Cid0bYq6.js";
import { a as OverviewFilterButton, O as OverviewFiltersButtons } from "./overview-filters-buttons-B_c6hA7u.js";
import { O as OverviewInterval } from "./overview-interval-Cj3PZqeN.js";
import { O as OverviewRange } from "./overview-range-D7FBQQlT.js";
import { iI as Route, ck as useOverviewOptions, g as useEventQueryFilters, f as useEventQueryNamesFilter, g4 as useEventNames, g6 as ComboboxEvents } from "./router-BVwpBmB0.js";
import { R as ReportChartShortcut } from "./shortcut-DUBjn94r.js";
import { b as Widget, a as WidgetHead, W as WidgetBody } from "./widget-C-aWeSyB.js";
import "node:async_hooks";
import "node:stream";
import "node:stream/web";
import "./properties-B42zBES-.js";
import "./ReportInterval-CTZgwVbM.js";
import "./differenceInDays-7uLv_-OM.js";
import "./time-window-picker-CiSX__XF.js";
import "./index-DxXk7QJj.js";
import "./addDays-CeetVUlc.js";
import "./endOfMonth-CPozyjWg.js";
import "./startOfMonth-CdL-Es_r.js";
import "./pick-D0DuVvYG.js";
import "fs";
import "util";
import "stream";
import "zlib";
import "assert";
import "buffer";
import "./demo-share-DJyr_-8h.js";
const BREAKDOWN_BY_EVENT_NAME = [{
  id: "A",
  name: "name"
}];
const STACKED_HISTOGRAM = {
  type: "histogram",
  stacked: true
};
const breakdownChartOptions = {
  hideTable: true,
  renderSerieName(names) {
    return names.at(-1);
  }
};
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
  const [filters] = useEventQueryFilters();
  const [eventNames, setEventNames] = useEventQueryNamesFilter();
  const availableEvents = useEventNames({
    projectId,
    anyEvents: false
  });
  const series = reactExports.useMemo(() => {
    const names = eventNames.length > 0 ? eventNames : ["*"];
    return names.map((name) => ({
      id: name,
      name,
      displayName: name === "*" ? "All events" : name,
      segment: "event",
      filters: filters ?? [],
      type: "event"
    }));
  }, [eventNames, filters]);
  const timeWindow = {
    range,
    startDate,
    endDate,
    interval
  };
  return /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { children: [
    /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "col mb-2 gap-2", children: [
      /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "flex flex-wrap items-center gap-2", children: [
        /* @__PURE__ */ jsxRuntimeExports.jsx(OverviewRange, {}),
        /* @__PURE__ */ jsxRuntimeExports.jsx(OverviewInterval, {}),
        /* @__PURE__ */ jsxRuntimeExports.jsx(ComboboxEvents, { items: availableEvents, maxDisplayItems: 2, multiple: true, onChange: setEventNames, placeholder: "All events", searchable: true, value: eventNames }),
        /* @__PURE__ */ jsxRuntimeExports.jsx(OverviewFilterButton, { enableEventsFilter: true })
      ] }),
      /* @__PURE__ */ jsxRuntimeExports.jsx(OverviewFiltersButtons, { className: "p-0", filterModal: {
        enableEventsFilter: true
      } })
    ] }),
    /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "grid grid-cols-1 gap-2 md:grid-cols-2", children: [
      /* @__PURE__ */ jsxRuntimeExports.jsxs(Widget, { className: "w-full", children: [
        /* @__PURE__ */ jsxRuntimeExports.jsx(WidgetHead, { children: /* @__PURE__ */ jsxRuntimeExports.jsx("span", { className: "title", children: "Events over time" }) }),
        /* @__PURE__ */ jsxRuntimeExports.jsx(WidgetBody, { children: /* @__PURE__ */ jsxRuntimeExports.jsx(ReportChartShortcut, { breakdowns: BREAKDOWN_BY_EVENT_NAME, chartType: "histogram", options: breakdownChartOptions, projectId, reportOptions: STACKED_HISTOGRAM, series, ...timeWindow }) })
      ] }),
      /* @__PURE__ */ jsxRuntimeExports.jsxs(Widget, { className: "w-full", children: [
        /* @__PURE__ */ jsxRuntimeExports.jsx(WidgetHead, { children: /* @__PURE__ */ jsxRuntimeExports.jsx("span", { className: "title", children: "Share of events" }) }),
        /* @__PURE__ */ jsxRuntimeExports.jsx(WidgetBody, { children: /* @__PURE__ */ jsxRuntimeExports.jsx(ReportChartShortcut, { breakdowns: BREAKDOWN_BY_EVENT_NAME, chartType: "pie", options: breakdownChartOptions, projectId, series, ...timeWindow }) })
      ] }),
      /* @__PURE__ */ jsxRuntimeExports.jsxs(Widget, { className: "w-full", children: [
        /* @__PURE__ */ jsxRuntimeExports.jsx(WidgetHead, { children: /* @__PURE__ */ jsxRuntimeExports.jsx("span", { className: "title", children: "Events by name" }) }),
        /* @__PURE__ */ jsxRuntimeExports.jsx(WidgetBody, { children: /* @__PURE__ */ jsxRuntimeExports.jsx(ReportChartShortcut, { breakdowns: BREAKDOWN_BY_EVENT_NAME, chartType: "bar", options: breakdownChartOptions, projectId, series, ...timeWindow }) })
      ] }),
      /* @__PURE__ */ jsxRuntimeExports.jsxs(Widget, { className: "w-full", children: [
        /* @__PURE__ */ jsxRuntimeExports.jsx(WidgetHead, { children: /* @__PURE__ */ jsxRuntimeExports.jsx("span", { className: "title", children: "Trend by event" }) }),
        /* @__PURE__ */ jsxRuntimeExports.jsx(WidgetBody, { children: /* @__PURE__ */ jsxRuntimeExports.jsx(ReportChartShortcut, { breakdowns: BREAKDOWN_BY_EVENT_NAME, chartType: "linear", options: breakdownChartOptions, projectId, series, ...timeWindow }) })
      ] })
    ] })
  ] });
}
export {
  Component as component
};
//# sourceMappingURL=_app._organizationId._projectId.events._tabs.stats-B6CvG5Ui.js.map
