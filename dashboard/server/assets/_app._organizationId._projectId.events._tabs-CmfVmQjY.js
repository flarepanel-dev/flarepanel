import { b as useRouter, o as jsxRuntimeExports, O as Outlet } from "./worker-entry-QBlaIpi2.js";
import { P as PageHeader } from "./page-header-BDpINkb6.js";
import { T as Tabs, a as TabsList, b as TabsTrigger } from "./tabs-DXfEOJex.js";
import { u as useRangePageContext } from "./use-page-context-helpers-Ck0gBVDt.js";
import { u as usePageTabs } from "./use-page-tabs-DNbWeXho.js";
import { i6 as Route } from "./router-CDLxJGio.js";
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
function Component() {
  const router = useRouter();
  useRangePageContext("events");
  const {
    activeTab,
    tabs
  } = usePageTabs([{
    id: "events",
    label: "Events"
  }, {
    id: "conversions",
    label: "Conversions"
  }, {
    id: "stats",
    label: "Stats"
  }]);
  const handleTabChange = (tabId) => {
    router.navigate({
      from: Route.fullPath,
      to: tabId
    });
  };
  return /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "container p-8", children: [
    /* @__PURE__ */ jsxRuntimeExports.jsx(PageHeader, { description: "Paginate through your events, conversions and overall stats", title: "Events" }),
    /* @__PURE__ */ jsxRuntimeExports.jsx(Tabs, { className: "mt-2 mb-8", onValueChange: handleTabChange, value: activeTab, children: /* @__PURE__ */ jsxRuntimeExports.jsx(TabsList, { children: tabs.map((tab) => /* @__PURE__ */ jsxRuntimeExports.jsx(TabsTrigger, { value: tab.id, children: tab.label }, tab.id)) }) }),
    /* @__PURE__ */ jsxRuntimeExports.jsx(Outlet, {})
  ] });
}
export {
  Component as component
};
//# sourceMappingURL=_app._organizationId._projectId.events._tabs-CmfVmQjY.js.map
