import { b as useRouter, a as reactExports, o as jsxRuntimeExports, O as Outlet } from "./worker-entry-QBlaIpi2.js";
import { eZ as Zap, ej as KeyRound, T as Bot, eQ as Download, K as CreditCard, W as Search, a1 as Sparkles, a2 as useLocation, I as useAppContext, d as cn, hV as Route } from "./router-CDLxJGio.js";
import { P as PageHeader } from "./page-header-BDpINkb6.js";
import { S as Settings2 } from "./settings-2-eqS0AlVx.js";
import { C as Code } from "./code-DcOGmuBR.js";
import { L as LayoutGrid } from "./layout-grid-CxU6_H98.js";
import { T as Tabs, a as TabsList, b as TabsTrigger } from "./tabs-DXfEOJex.js";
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
const PROJECT_SETTINGS_TABS = [
  {
    id: "details",
    label: "Details",
    icon: Settings2,
    accent: "var(--chart-0)"
  },
  {
    id: "events",
    label: "Events",
    icon: Zap,
    accent: "var(--chart-2)"
  },
  {
    id: "clients",
    label: "Clients / API keys",
    icon: KeyRound,
    accent: "var(--chart-1)"
  },
  {
    id: "tracking",
    label: "Tracking script",
    icon: Code,
    accent: "var(--chart-4)"
  },
  {
    id: "mcp",
    label: "MCP",
    icon: Bot,
    accent: "var(--chart-3)"
  },
  {
    id: "widgets",
    label: "Widgets",
    icon: LayoutGrid,
    accent: "var(--chart-11)"
  },
  {
    id: "imports",
    label: "Imports",
    icon: Download,
    accent: "var(--chart-7)"
  },
  {
    id: "payments",
    label: "Payments",
    icon: CreditCard,
    accent: "var(--chart-5)"
  },
  {
    id: "gsc",
    label: "Google Search",
    icon: Search,
    accent: "var(--chart-10)"
  },
  {
    id: "ai",
    label: "AI",
    icon: Sparkles,
    accent: "var(--chart-9)"
  }
];
function ProjectDashboard() {
  const router = useRouter();
  const location = useLocation();
  const tab = location.pathname.split("/").pop();
  const {
    isSelfHosted
  } = useAppContext();
  const hosted = !isSelfHosted;
  const active = PROJECT_SETTINGS_TABS.find((item) => item.id === tab);
  const tabsRef = reactExports.useRef(null);
  reactExports.useEffect(() => {
    if (tab) {
      tabsRef.current?.querySelector("[role=tab][data-state=active]")?.scrollIntoView({
        block: "nearest",
        inline: "center"
      });
    }
  }, [tab]);
  const handleTabChange = (tabId) => {
    router.navigate({
      from: Route.fullPath,
      to: `/$organizationId/$projectId/settings/${tabId}`
    });
  };
  return /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "container p-8", "data-edition": hosted ? "hosted" : "self-hosted", style: active ? {
    "--tab-accent": active.accent
  } : void 0, children: [
    /* @__PURE__ */ jsxRuntimeExports.jsx(PageHeader, { description: "Manage your project settings here", title: "Project settings" }),
    /* @__PURE__ */ jsxRuntimeExports.jsx(Tabs, { className: "mt-2 mb-8", onValueChange: handleTabChange, ref: tabsRef, value: tab, children: /* @__PURE__ */ jsxRuntimeExports.jsx(TabsList, { className: "hide-scrollbar max-w-full overflow-x-auto", children: PROJECT_SETTINGS_TABS.map((item) => /* @__PURE__ */ jsxRuntimeExports.jsx(TabsTrigger, { className: cn(hosted && "data-[state=active]:border-(--item-accent)"), style: {
      "--item-accent": item.accent
    }, value: item.id, children: /* @__PURE__ */ jsxRuntimeExports.jsxs("span", { className: "flex items-center gap-1.5", children: [
      hosted && /* @__PURE__ */ jsxRuntimeExports.jsx(item.icon, { "aria-hidden": true, className: "size-3.5 shrink-0 text-(--item-accent)" }),
      item.label
    ] }) }, item.id)) }) }),
    /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "settings-tab-body", children: /* @__PURE__ */ jsxRuntimeExports.jsx(Outlet, {}) })
  ] });
}
export {
  ProjectDashboard as component
};
//# sourceMappingURL=_app._organizationId._projectId.settings._tabs-BWcNHK5S.js.map
