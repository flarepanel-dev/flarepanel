import { b as useRouter, o as jsxRuntimeExports, O as Outlet } from "./worker-entry-Cid0bYq6.js";
import { P as PageHeader } from "./page-header-CT28KKKx.js";
import { T as Tabs, a as TabsList, b as TabsTrigger } from "./tabs-H_7fywNh.js";
import { u as useRangePageContext } from "./use-page-context-helpers-CMcxOEKS.js";
import { u as usePageTabs } from "./use-page-tabs-CcX-NM2c.js";
import { i7 as Route } from "./router-BVwpBmB0.js";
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
//# sourceMappingURL=_app._organizationId._projectId.events._tabs-CF7KRcUT.js.map
