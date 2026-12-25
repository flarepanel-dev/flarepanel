import { I as notFound, o as jsxRuntimeExports } from "./worker-entry-QBlaIpi2.js";
import { u as useSuspenseQuery } from "./useSuspenseQuery-BKv0zK8F.js";
import { cj as Route, u as useSearch, a as useTRPC, ck as useOverviewOptions, bD as ReportChart } from "./router-CDLxJGio.js";
import { S as ShareEnterPassword, D as DemoShareBanner } from "./demo-share-banner-CUkoh5KB.js";
import { L as LoginNavbar } from "./public-page-card-D845zv4J.js";
import { O as OverviewInterval } from "./overview-interval-DWs-3LS7.js";
import { O as OverviewRange } from "./overview-range-7K2gnJed.js";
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
import "./logo-COcspXtm.js";
import "./menu-Cj8hQ7BW.js";
import "./ReportInterval-B7UTnKVt.js";
import "./differenceInDays-D8IAuPXe.js";
import "./time-window-picker-D6TNSErF.js";
import "./index-DxXk7QJj.js";
import "./addDays-CUBiCtNK.js";
import "./endOfMonth-BT-0rE7e.js";
import "./startOfMonth--LGCXNGY.js";
function RouteComponent() {
  const {
    shareId
  } = Route.useParams();
  const {
    header
  } = useSearch({
    from: "/share/report/$shareId"
  });
  const trpc = useTRPC();
  const {
    range,
    startDate,
    endDate,
    interval
  } = useOverviewOptions();
  const shareQuery = useSuspenseQuery(trpc.share.report.queryOptions({
    shareId
  }));
  const share = shareQuery.data;
  if (!share) {
    throw notFound();
  }
  if (share.requiresPassword) {
    return /* @__PURE__ */ jsxRuntimeExports.jsx(ShareEnterPassword, { shareId: share.id, shareType: "report" });
  }
  const isHeaderVisible = header !== "0" && header !== 0 && header !== "false" && header !== false;
  return /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { children: [
    /* @__PURE__ */ jsxRuntimeExports.jsx(DemoShareBanner, { shareId }),
    isHeaderVisible && /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "mx-auto max-w-7xl", children: /* @__PURE__ */ jsxRuntimeExports.jsx(LoginNavbar, { className: "relative p-4" }) }),
    /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "sticky-header [animation-range:50px_100px]!", children: /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "col mx-auto max-w-7xl gap-2 p-4", children: /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "row justify-between", children: /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "flex gap-2", children: [
      /* @__PURE__ */ jsxRuntimeExports.jsx(OverviewRange, {}),
      /* @__PURE__ */ jsxRuntimeExports.jsx(OverviewInterval, {})
    ] }) }) }) }),
    /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "mx-auto max-w-7xl p-4", children: /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "card", children: [
      /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "border-b p-4", children: /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "font-medium text-xl", children: share.report.name }) }),
      /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "p-4", children: /* @__PURE__ */ jsxRuntimeExports.jsx(ReportChart, { report: {
        ...share.report,
        range: range ?? share.report.range,
        startDate: startDate ?? share.report.startDate,
        endDate: endDate ?? share.report.endDate,
        interval: interval ?? share.report.interval
      }, shareId }) })
    ] }) })
  ] });
}
export {
  RouteComponent as component
};
//# sourceMappingURL=share.report._shareId-DaPPg4P_.js.map
