import { o as jsxRuntimeExports } from "./worker-entry-QBlaIpi2.js";
import { u as useInfiniteQuery } from "./useInfiniteQuery-BMVQvFTp.js";
import { P as PageContainer } from "./page-container-Dw_559J_.js";
import { P as PageHeader } from "./page-header-BDpINkb6.js";
import { a as useTRPC, j as useQuery, aJ as Alert, fb as Video, aK as AlertTitle, aL as AlertDescription, A as Link, fc as Route, dZ as useTableFilters } from "./router-CDLxJGio.js";
import { S as SessionsTable } from "./index-DoqS9IpN.js";
import { u as useSearchQueryState } from "./data-table-toolbar-Bzh98c5K.js";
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
import "./index-ct3Hd00P.js";
import "./TableFilterPills-DFJDnb3N.js";
import "./properties-B42zBES-.js";
import "./last-C8qJ8M9g.js";
import "./rotate-cw-Bdyg97-8.js";
import "./sortable.esm-_TTqplG4.js";
import "./settings-2-eqS0AlVx.js";
const numberFormat = new Intl.NumberFormat();
const WARN_AT = 0.8;
function nextMonthStart() {
  const now = /* @__PURE__ */ new Date();
  return new Date(
    Date.UTC(now.getUTCFullYear(), now.getUTCMonth() + 1, 1)
  ).toLocaleDateString(void 0, { day: "numeric", month: "long" });
}
function ReplayStatus({
  organizationId,
  projectId
}) {
  const trpc = useTRPC();
  const { data } = useQuery(
    trpc.session.replayStatus.queryOptions({ projectId })
  );
  if (!data) {
    return null;
  }
  if (!data.allowed) {
    if (data.reason === "off") {
      return /* @__PURE__ */ jsxRuntimeExports.jsxs(Alert, { className: "mb-6", children: [
        /* @__PURE__ */ jsxRuntimeExports.jsx(Video, { className: "size-4" }),
        /* @__PURE__ */ jsxRuntimeExports.jsx(AlertTitle, { children: "Session replay is turned off" }),
        /* @__PURE__ */ jsxRuntimeExports.jsx(AlertDescription, { children: "Sessions of this organization are not recorded." })
      ] });
    }
    return /* @__PURE__ */ jsxRuntimeExports.jsxs(Alert, { className: "mb-6", variant: "warning", children: [
      /* @__PURE__ */ jsxRuntimeExports.jsx(Video, { className: "size-4" }),
      /* @__PURE__ */ jsxRuntimeExports.jsx(AlertTitle, { children: "Session replay needs an active plan" }),
      /* @__PURE__ */ jsxRuntimeExports.jsxs(AlertDescription, { children: [
        "The trial or plan of this organization has ended, so new sessions are not recorded. Existing recordings stay for 30 days.",
        " ",
        /* @__PURE__ */ jsxRuntimeExports.jsx(
          Link,
          {
            className: "font-medium underline underline-offset-4",
            params: { organizationId },
            to: "/$organizationId/billing",
            children: "Choose a plan"
          }
        )
      ] })
    ] });
  }
  if (data.limit === null || data.used < data.limit * WARN_AT) {
    return null;
  }
  const reached = data.used >= data.limit;
  return /* @__PURE__ */ jsxRuntimeExports.jsxs(Alert, { className: "mb-6", variant: "warning", children: [
    /* @__PURE__ */ jsxRuntimeExports.jsx(Video, { className: "size-4" }),
    /* @__PURE__ */ jsxRuntimeExports.jsx(AlertTitle, { children: reached ? "Monthly session replay limit reached" : `${Math.floor(data.used / data.limit * 100)}% of this month's session replays used` }),
    /* @__PURE__ */ jsxRuntimeExports.jsxs(AlertDescription, { children: [
      numberFormat.format(Math.min(data.used, data.limit)),
      " of",
      " ",
      numberFormat.format(data.limit),
      " recorded sessions across this organization.",
      " ",
      reached ? `New sessions are recorded again from ${nextMonthStart()}; sessions already recording finish. Nothing is charged for going over.` : "Past the limit, new sessions are not recorded until next month; nothing is charged.",
      data.hosted && /* @__PURE__ */ jsxRuntimeExports.jsxs(jsxRuntimeExports.Fragment, { children: [
        " ",
        /* @__PURE__ */ jsxRuntimeExports.jsx(
          Link,
          {
            className: "font-medium underline underline-offset-4",
            params: { organizationId },
            to: "/$organizationId/billing",
            children: "Plans"
          }
        )
      ] })
    ] })
  ] });
}
function Component() {
  const {
    organizationId,
    projectId
  } = Route.useParams();
  const trpc = useTRPC();
  const {
    debouncedSearch
  } = useSearchQueryState();
  const [filters] = useTableFilters("f");
  const query = useInfiniteQuery(trpc.session.list.infiniteQueryOptions({
    projectId,
    take: 50,
    search: debouncedSearch,
    filters
  }, {
    getNextPageParam: (lastPage) => lastPage.meta.next
  }));
  return /* @__PURE__ */ jsxRuntimeExports.jsxs(PageContainer, { children: [
    /* @__PURE__ */ jsxRuntimeExports.jsx(PageHeader, { className: "mb-8", description: "Access all your sessions here", title: "Sessions" }),
    /* @__PURE__ */ jsxRuntimeExports.jsx(ReplayStatus, { organizationId, projectId }),
    /* @__PURE__ */ jsxRuntimeExports.jsx(SessionsTable, { query })
  ] });
}
export {
  Component as component
};
//# sourceMappingURL=_app._organizationId._projectId.sessions-BjisjPMa.js.map
