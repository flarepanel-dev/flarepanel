import { o as jsxRuntimeExports, I as notFound } from "./worker-entry-QBlaIpi2.js";
import { u as useSuspenseQuery } from "./useSuspenseQuery-BKv0zK8F.js";
import { cC as Route, u as useSearch, a as useTRPC } from "./router-CDLxJGio.js";
import { S as ShareEnterPassword, D as DemoShareBanner } from "./demo-share-banner-CUkoh5KB.js";
import { L as LazyComponent } from "./lazy-component-BfBKB8oH.js";
import { L as LoginNavbar } from "./public-page-card-D845zv4J.js";
import { O as OverviewFiltersButtons } from "./overview-filters-buttons-DRm7D_Mc.js";
import { L as LiveCounter, O as OverviewMetrics, a as OverviewTopSources, b as OverviewTopPages, c as OverviewTopDevices, d as OverviewTopEvents, e as OverviewTopGeo, f as OverviewWeeklyTrends, g as OverviewUserJourney } from "./overview-weekly-trends-DCjlz4ob.js";
import { O as OverviewRange } from "./overview-range-7K2gnJed.js";
import { P as PageHeader } from "./page-header-BDpINkb6.js";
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
import "./properties-B42zBES-.js";
import "./animated-number-B4XuayBe.js";
import "./use-live-counter-GB7h97rD.js";
import "./use-debounce-state-CLN3wdhP.js";
import "./index-Dt5G14fd.js";
import "./rotate-cw-Bdyg97-8.js";
import "./widget-bvNHsibQ.js";
import "./overview-widget-D-URVdBX.js";
import "./last-C8qJ8M9g.js";
import "./countries-CS917BhP.js";
import "./earth-5S3V4sS4.js";
import "./table-B5mydzAo.js";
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
    ] })
  ] });
}
export {
  RouteComponent as component
};
//# sourceMappingURL=share.overview._shareId-C4AbhMUZ.js.map
