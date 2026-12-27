import { I as notFound, o as jsxRuntimeExports } from "./worker-entry-Cid0bYq6.js";
import { u as useSuspenseQuery } from "./useSuspenseQuery-lgRg8B-8.js";
import { cj as Route, u as useSearch, a as useTRPC, ck as useOverviewOptions, bD as ReportChart } from "./router-BVwpBmB0.js";
import { S as ShareEnterPassword, D as DemoShareBanner } from "./demo-share-banner-Dbmldws9.js";
import { L as LoginNavbar } from "./public-page-card-7Z4s2qpZ.js";
import { O as OverviewInterval } from "./overview-interval-Cj3PZqeN.js";
import { O as OverviewRange } from "./overview-range-D7FBQQlT.js";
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
import "./funnel-tracking-BB43Enka.js";
import "./logo-CSJnWVW-.js";
import "./menu-Bjnqbi-b.js";
import "./ReportInterval-CTZgwVbM.js";
import "./differenceInDays-7uLv_-OM.js";
import "./time-window-picker-CiSX__XF.js";
import "./index-DxXk7QJj.js";
import "./addDays-CeetVUlc.js";
import "./endOfMonth-CPozyjWg.js";
import "./startOfMonth-CdL-Es_r.js";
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
//# sourceMappingURL=share.report._shareId-Cd7x281M.js.map
