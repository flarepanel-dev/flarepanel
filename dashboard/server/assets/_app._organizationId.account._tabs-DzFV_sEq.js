import { b as useRouter, o as jsxRuntimeExports, O as Outlet } from "./worker-entry-Cid0bYq6.js";
import { P as PageContainer } from "./page-container-CgRvPzsS.js";
import { P as PageHeader } from "./page-header-CT28KKKx.js";
import { T as Tabs, a as TabsList, b as TabsTrigger } from "./tabs-H_7fywNh.js";
import { u as usePageTabs } from "./use-page-tabs-CcX-NM2c.js";
import { f9 as Route } from "./router-BVwpBmB0.js";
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
    organizationId
  } = Route.useParams();
  const {
    activeTab,
    tabs
  } = usePageTabs([{
    id: "account",
    label: "Profile"
  }, {
    id: "email-preferences",
    label: "Email preferences"
  }, {
    id: "two-factor",
    label: "Two-factor auth"
  }]);
  const handleTabChange = (tabId) => {
    if (tabId === "account") {
      router.navigate({
        to: "/$organizationId/account",
        params: {
          organizationId
        }
      });
      return;
    }
    router.navigate({
      from: Route.fullPath,
      to: tabId
    });
  };
  return /* @__PURE__ */ jsxRuntimeExports.jsxs(PageContainer, { children: [
    /* @__PURE__ */ jsxRuntimeExports.jsx(PageHeader, { title: "Your account" }),
    /* @__PURE__ */ jsxRuntimeExports.jsx(Tabs, { className: "mt-2 mb-8", onValueChange: handleTabChange, value: activeTab, children: /* @__PURE__ */ jsxRuntimeExports.jsx(TabsList, { children: tabs.map((tab) => /* @__PURE__ */ jsxRuntimeExports.jsx(TabsTrigger, { value: tab.id, children: tab.label }, tab.id)) }) }),
    /* @__PURE__ */ jsxRuntimeExports.jsx(Outlet, {})
  ] });
}
export {
  Component as component
};
//# sourceMappingURL=_app._organizationId.account._tabs-DzFV_sEq.js.map
