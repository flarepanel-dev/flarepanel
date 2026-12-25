import { b as useRouter, o as jsxRuntimeExports, O as Outlet } from "./worker-entry-QBlaIpi2.js";
import { P as PageHeader } from "./page-header-BDpINkb6.js";
import { T as Tabs, a as TabsList, b as TabsTrigger } from "./tabs-DXfEOJex.js";
import { u as usePageTabs } from "./use-page-tabs-DNbWeXho.js";
import { i3 as Route } from "./router-CDLxJGio.js";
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
  const {
    activeTab,
    tabs
  } = usePageTabs([{
    id: "identified",
    label: "Identified"
  }, {
    id: "anonymous",
    label: "Anonymous"
  }, {
    id: "power-users",
    label: "Power users"
  }]);
  const handleTabChange = (tabId) => {
    router.navigate({
      from: Route.fullPath,
      to: tabId
    });
  };
  return /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "container p-8", children: [
    /* @__PURE__ */ jsxRuntimeExports.jsx(PageHeader, { description: "If you haven't called identify your profiles will be anonymous", title: "Profiles" }),
    /* @__PURE__ */ jsxRuntimeExports.jsx(Tabs, { className: "mt-2 mb-8", onValueChange: handleTabChange, value: activeTab, children: /* @__PURE__ */ jsxRuntimeExports.jsx(TabsList, { children: tabs.map((tab) => /* @__PURE__ */ jsxRuntimeExports.jsx(TabsTrigger, { value: tab.id, children: tab.label }, tab.id)) }) }),
    /* @__PURE__ */ jsxRuntimeExports.jsx(Outlet, {})
  ] });
}
export {
  Component as component
};
//# sourceMappingURL=_app._organizationId._projectId.profiles._tabs-GMD8_5y9.js.map
