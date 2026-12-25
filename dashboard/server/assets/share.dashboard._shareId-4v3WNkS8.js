import { a as reactExports, I as notFound, o as jsxRuntimeExports } from "./worker-entry-QBlaIpi2.js";
import { dT as Route, u as useSearch, a as useTRPC, ck as useOverviewOptions, j as useQuery, E as EmptyState } from "./router-CDLxJGio.js";
import { u as useSuspenseQuery } from "./useSuspenseQuery-BKv0zK8F.js";
import { S as ShareEnterPassword, D as DemoShareBanner } from "./demo-share-banner-CUkoh5KB.js";
import { u as useDashboardLayout, D as DashboardGrid } from "./dashboard-grid-CMZ0u6pE.js";
import { R as ReadOnlyFilterPills } from "./TableFilterPills-DFJDnb3N.js";
import { L as LoginNavbar } from "./public-page-card-D845zv4J.js";
import { O as OverviewInterval } from "./overview-interval-DWs-3LS7.js";
import { O as OverviewRange } from "./overview-range-7K2gnJed.js";
import { P as PageHeader } from "./page-header-BDpINkb6.js";
import { R as ReportItemSkeleton, a as ReportItemReadOnly } from "./report-item-D_hQDvjx.js";
import { L as LayoutPanelTop } from "./layout-panel-top-Do3FyUx7.js";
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
import "./properties-B42zBES-.js";
import "./logo-COcspXtm.js";
import "./menu-Cj8hQ7BW.js";
import "./ReportInterval-B7UTnKVt.js";
import "./differenceInDays-D8IAuPXe.js";
import "./time-window-picker-D6TNSErF.js";
import "./index-DxXk7QJj.js";
import "./addDays-CUBiCtNK.js";
import "./endOfMonth-BT-0rE7e.js";
import "./startOfMonth--LGCXNGY.js";
import "./table-B5mydzAo.js";
function RouteComponent() {
  const {
    shareId
  } = Route.useParams();
  const {
    header
  } = useSearch({
    from: "/share/dashboard/$shareId"
  });
  const trpc = useTRPC();
  const {
    range,
    startDate,
    endDate,
    interval
  } = useOverviewOptions();
  const shareQuery = useSuspenseQuery(trpc.share.dashboard.queryOptions({
    shareId
  }));
  const reportsQuery = useQuery({
    ...trpc.share.dashboardReports.queryOptions({
      shareId
    }),
    enabled: !shareQuery.data?.requiresPassword
  });
  const share = shareQuery.data;
  const reports = reactExports.useMemo(() => reportsQuery.data ?? [], [reportsQuery.data]);
  const [layout] = useDashboardLayout(reports);
  if (!share) {
    throw notFound();
  }
  if (share.requiresPassword) {
    return /* @__PURE__ */ jsxRuntimeExports.jsx(ShareEnterPassword, { shareId: share.id, shareType: "dashboard" });
  }
  const isHeaderVisible = header !== "0" && header !== 0 && header !== "false" && header !== false;
  return /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { children: [
    /* @__PURE__ */ jsxRuntimeExports.jsx(DemoShareBanner, { shareId }),
    isHeaderVisible && /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "mx-auto max-w-7xl", children: [
      /* @__PURE__ */ jsxRuntimeExports.jsx(LoginNavbar, { className: "relative p-4" }),
      /* @__PURE__ */ jsxRuntimeExports.jsx(PageHeader, { className: "px-4", description: [share.project?.name, share.organization?.name].filter(Boolean).join(" · "), title: share.dashboard.name })
    ] }),
    /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "sticky-header [animation-range:50px_100px]!", children: /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "col mx-auto max-w-7xl gap-2 p-4", children: [
      /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "row justify-between", children: /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "flex gap-2", children: [
        /* @__PURE__ */ jsxRuntimeExports.jsx(OverviewRange, {}),
        /* @__PURE__ */ jsxRuntimeExports.jsx(OverviewInterval, {})
      ] }) }),
      /* @__PURE__ */ jsxRuntimeExports.jsx(ReadOnlyFilterPills, { cohortNames: share.dashboard.cohortNames, filters: share.dashboard.filters })
    ] }) }),
    /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "mx-auto max-w-7xl p-4", children: reportsQuery.isLoading ? /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "grid grid-cols-1 gap-4 md:grid-cols-2", children: [
      /* @__PURE__ */ jsxRuntimeExports.jsx(ReportItemSkeleton, {}),
      /* @__PURE__ */ jsxRuntimeExports.jsx(ReportItemSkeleton, {}),
      /* @__PURE__ */ jsxRuntimeExports.jsx(ReportItemSkeleton, {}),
      /* @__PURE__ */ jsxRuntimeExports.jsx(ReportItemSkeleton, {}),
      /* @__PURE__ */ jsxRuntimeExports.jsx(ReportItemSkeleton, {}),
      /* @__PURE__ */ jsxRuntimeExports.jsx(ReportItemSkeleton, {})
    ] }) : reports.length === 0 ? /* @__PURE__ */ jsxRuntimeExports.jsx(EmptyState, { description: "Reports added to this dashboard will show up here.", icon: LayoutPanelTop, title: "This dashboard is empty" }) : /* @__PURE__ */ jsxRuntimeExports.jsx(DashboardGrid, { layout, children: reports.map((report) => /* @__PURE__ */ jsxRuntimeExports.jsx("div", { children: /* @__PURE__ */ jsxRuntimeExports.jsx(ReportItemReadOnly, { endDate, interval, range, report, shareId, startDate }) }, report.id)) }) })
  ] });
}
export {
  RouteComponent as component
};
//# sourceMappingURL=share.dashboard._shareId-4v3WNkS8.js.map
