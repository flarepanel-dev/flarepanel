import { o as jsxRuntimeExports, I as notFound } from "./worker-entry-Cid0bYq6.js";
import { u as useSuspenseQuery } from "./useSuspenseQuery-lgRg8B-8.js";
import { cC as Route, u as useSearch, a as useTRPC } from "./router-BVwpBmB0.js";
import { S as ShareEnterPassword, D as DemoShareBanner, a as DemoShareEnd } from "./demo-share-banner-Dbmldws9.js";
import { L as LazyComponent } from "./lazy-component-CHGtBQPk.js";
import { L as LoginNavbar } from "./public-page-card-7Z4s2qpZ.js";
import { O as OverviewFiltersButtons } from "./overview-filters-buttons-B_c6hA7u.js";
import { L as LiveCounter, O as OverviewMetrics, a as OverviewTopSources, b as OverviewTopPages, c as OverviewTopDevices, d as OverviewTopEvents, e as OverviewTopGeo, f as OverviewWeeklyTrends, g as OverviewUserJourney } from "./overview-weekly-trends-DJxYqibT.js";
import { O as OverviewRange } from "./overview-range-D7FBQQlT.js";
import { P as PageHeader } from "./page-header-CT28KKKx.js";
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
import "./properties-B42zBES-.js";
import "./animated-number-BhancisF.js";
import "./use-live-counter-CJBd1mUs.js";
import "./use-debounce-state-BHkovy-L.js";
import "./index-CIgMusxx.js";
import "./rotate-cw-Db6Xz6-q.js";
import "./widget-C-aWeSyB.js";
import "./overview-widget-v6rQk4kR.js";
import "./last-DJ7UKEud.js";
import "./countries-CS917BhP.js";
import "./earth-DyiWWvD-.js";
import "./table-Jbh7I-AW.js";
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
    from: "/share/overview/$shareId"
  });
  const trpc = useTRPC();
  const shareQuery = useSuspenseQuery(trpc.share.overview.queryOptions({
    shareId
  }));
  if (shareQuery.isLoading) {
    return /* @__PURE__ */ jsxRuntimeExports.jsx("div", { children: "Loading..." });
  }
  const share = shareQuery.data;
  if (!share) {
    throw notFound();
  }
  if (share.requiresPassword) {
    return /* @__PURE__ */ jsxRuntimeExports.jsx(ShareEnterPassword, { shareId: share.id });
  }
  const projectId = share.projectId;
  const isHeaderVisible = header !== "0" && header !== 0 && header !== "false" && header !== false;
  return /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { children: [
    /* @__PURE__ */ jsxRuntimeExports.jsx(DemoShareBanner, { shareId }),
    isHeaderVisible && /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "mx-auto max-w-7xl", children: [
      /* @__PURE__ */ jsxRuntimeExports.jsx(LoginNavbar, { className: "relative p-4" }),
      /* @__PURE__ */ jsxRuntimeExports.jsx(PageHeader, { className: "px-4", description: share.organization?.name, title: share.project?.name })
    ] }),
    /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "sticky-header [animation-range:50px_100px]!", children: /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "col mx-auto max-w-7xl gap-2 p-4", children: [
      /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "row justify-between", children: [
        /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "flex gap-2", children: /* @__PURE__ */ jsxRuntimeExports.jsx(OverviewRange, {}) }),
        /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "flex gap-2", children: /* @__PURE__ */ jsxRuntimeExports.jsx(LiveCounter, { projectId, shareId }) })
      ] }),
      /* @__PURE__ */ jsxRuntimeExports.jsx(OverviewFiltersButtons, { filterModal: {
        mode: "events"
      } })
    ] }) }),
    /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "mx-auto grid max-w-7xl grid-cols-6 gap-4 p-4", children: [
      /* @__PURE__ */ jsxRuntimeExports.jsx(OverviewMetrics, { projectId, shareId }),
      /* @__PURE__ */ jsxRuntimeExports.jsx(OverviewTopSources, { projectId, shareId }),
      /* @__PURE__ */ jsxRuntimeExports.jsx(OverviewTopPages, { projectId, shareId }),
      /* @__PURE__ */ jsxRuntimeExports.jsx(OverviewTopDevices, { projectId, shareId }),
      /* @__PURE__ */ jsxRuntimeExports.jsx(OverviewTopEvents, { projectId, shareId }),
      /* @__PURE__ */ jsxRuntimeExports.jsx(OverviewTopGeo, { projectId, shareId }),
      /* @__PURE__ */ jsxRuntimeExports.jsx(LazyComponent, { className: "col-span-6", children: /* @__PURE__ */ jsxRuntimeExports.jsx(OverviewWeeklyTrends, { projectId, shareId }) }),
      /* @__PURE__ */ jsxRuntimeExports.jsx(LazyComponent, { className: "col-span-6", children: /* @__PURE__ */ jsxRuntimeExports.jsx(OverviewUserJourney, { projectId, shareId }) })
    ] }),
    /* @__PURE__ */ jsxRuntimeExports.jsx(DemoShareEnd, { shareId })
  ] });
}
export {
  RouteComponent as component
};
//# sourceMappingURL=share.overview._shareId-VU24NpEZ.js.map
