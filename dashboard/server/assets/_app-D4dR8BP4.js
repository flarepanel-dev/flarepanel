import { a as reactExports, o as jsxRuntimeExports, b as useRouter, O as Outlet } from "./worker-entry-Cid0bYq6.js";
import { c as createLucideIcon, e as useAppParams, f as useEventQueryNamesFilter, g as useEventQueryFilters, a as useTRPC, B as Button, X, d as cn, P as ProjectLink, h as getProfileName, S as SerieIcon, i as fancyMinutes, F as Funnel, j as useQuery, k as useParams, l as useTheme, D as DropdownMenu, m as DropdownMenuTrigger, U as User, n as DropdownMenuContent, o as DropdownMenuItem, p as DropdownMenuSeparator, q as DropdownMenuSub, r as DropdownMenuSubTrigger, s as DropdownMenuShortcut, t as themeConfig, v as DropdownMenuSubContent, C as Check, w as Building2, x as ChevronsUpDown, y as DropdownMenuLabel, z as DropdownMenuGroup, A as Link, G as Plus, H as pushModal, I as useAppContext, J as Cog, K as CreditCard, M as Badge, N as Users, O as AnimatePresence, Q as motion, R as ChevronDown, T as Bot, V as Layers, W as Search, Y as ChartNoAxesGantt, Z as Target, _ as Bell, $ as useNavigate, a0 as ChartLine, a1 as Sparkles, a2 as useLocation, E as EmptyState, a3 as buttonVariants } from "./router-BVwpBmB0.js";
import { u as useChatLaunch } from "./chat-launch-D8bPBFSv.js";
import { u as useSuspenseQuery } from "./useSuspenseQuery-lgRg8B-8.js";
import { u as useEventDrawer } from "./use-event-drawer-IKyNawBk.js";
import { A as AiEventDetail, W as Workflow } from "./ai-event-detail-CnMPIYwj.js";
import { W as WidgetHead, a as WidgetButtons } from "./overview-widget-v6rQk4kR.js";
import { R as ReportChartShortcut } from "./shortcut-DUBjn94r.js";
import { S as Syntax } from "./syntax-BD0_d6jA.js";
import { K as KeyValueGrid, F as FieldValue } from "./key-value-grid-ZRUeOkBn.js";
import { W as WidgetBody } from "./widget-C-aWeSyB.js";
import { b as _curry2 } from "./pick-D0DuVvYG.js";
import { F as FeedbackButton } from "./feedback-button-D1h04vCH.js";
import { L as LogoSquare } from "./logo-CSJnWVW-.js";
import { u as useLogout } from "./use-logout-DQKoaQKb.js";
import { u as useOrganizationAccess } from "./use-organization-access-D5f2AYwQ.js";
import { g as getSubscriptionStateMeta } from "./subscription-state-meta-CxBylqDx.js";
import { L as LayoutPanelTop } from "./layout-panel-top-DKlPkdG-.js";
import { R as Radar } from "./radar-BlJprAPc.js";
import { G as Gauge } from "./gauge-KBMzBUIJ.js";
import { E as Earth } from "./earth-DyiWWvD-.js";
import { M as Menu } from "./menu-Bjnqbi-b.js";
import { B as BookOpen } from "./book-open-C_BASXn5.js";
import { C as Code } from "./code-CVPCtY49.js";
import "node:async_hooks";
import "node:stream";
import "node:stream/web";
import "fs";
import "util";
import "stream";
import "zlib";
import "assert";
import "buffer";
import "./demo-share-DJyr_-8h.js";
import "./ai-cost-DXEHr2PR.js";
import "./last-DJ7UKEud.js";
import "./countries-CS917BhP.js";
const __iconNode$7 = [
  ["circle", { cx: "12", cy: "12", r: "10", key: "1mglay" }],
  ["path", { d: "m16 12-4-4-4 4", key: "177agl" }],
  ["path", { d: "M12 16V8", key: "1sbj14" }]
];
const CircleArrowUp = createLucideIcon("circle-arrow-up", __iconNode$7);
const __iconNode$6 = [
  ["circle", { cx: "12", cy: "12", r: "10", key: "1mglay" }],
  ["circle", { cx: "12", cy: "10", r: "3", key: "ilqhr7" }],
  ["path", { d: "M7 20.662V19a2 2 0 0 1 2-2h6a2 2 0 0 1 2 2v1.662", key: "154egf" }]
];
const CircleUser = createLucideIcon("circle-user", __iconNode$6);
const __iconNode$5 = [
  ["rect", { x: "2", y: "6", width: "20", height: "8", rx: "1", key: "1estib" }],
  ["path", { d: "M17 14v7", key: "7m2elx" }],
  ["path", { d: "M7 14v7", key: "1cm7wv" }],
  ["path", { d: "M17 3v3", key: "1v4jwn" }],
  ["path", { d: "M7 3v3", key: "7o6guu" }],
  ["path", { d: "M10 14 2.3 6.3", key: "1023jk" }],
  ["path", { d: "m14 6 7.7 7.7", key: "1s8pl2" }],
  ["path", { d: "m8 6 8 8", key: "hl96qh" }]
];
const Construction = createLucideIcon("construction", __iconNode$5);
const __iconNode$4 = [
  ["rect", { width: "18", height: "18", x: "3", y: "3", rx: "2", key: "afitv7" }],
  ["path", { d: "M3 9h18", key: "1pudct" }],
  ["path", { d: "M3 15h18", key: "5xshup" }],
  ["path", { d: "M9 3v18", key: "fh3hqa" }],
  ["path", { d: "M15 3v18", key: "14nvp0" }]
];
const Grid3x3 = createLucideIcon("grid-3x3", __iconNode$4);
const __iconNode$3 = [
  ["rect", { width: "7", height: "7", x: "3", y: "3", rx: "1", key: "1g98yp" }],
  ["rect", { width: "7", height: "7", x: "3", y: "14", rx: "1", key: "1bb6yr" }],
  ["path", { d: "M14 4h7", key: "3xa0d5" }],
  ["path", { d: "M14 9h7", key: "1icrd9" }],
  ["path", { d: "M14 15h7", key: "1mj8o2" }],
  ["path", { d: "M14 20h7", key: "11slyb" }]
];
const LayoutList = createLucideIcon("layout-list", __iconNode$3);
const __iconNode$2 = [
  ["path", { d: "M14.828 14.828 21 21", key: "ar5fw7" }],
  ["path", { d: "M21 16v5h-5", key: "1ck2sf" }],
  ["path", { d: "m21 3-9 9-4-4-6 6", key: "1h02xo" }],
  ["path", { d: "M21 8V3h-5", key: "1qoq8a" }]
];
const TrendingUpDown = createLucideIcon("trending-up-down", __iconNode$2);
const __iconNode$1 = [
  ["path", { d: "M21 17a9 9 0 0 0-15-6.7L3 13", key: "8mp6z9" }],
  ["path", { d: "M3 7v6h6", key: "1v2h90" }],
  ["circle", { cx: "12", cy: "17", r: "1", key: "1ixnty" }]
];
const UndoDot = createLucideIcon("undo-dot", __iconNode$1);
const __iconNode = [
  ["path", { d: "M12 17v4", key: "1riwvh" }],
  ["path", { d: "M8 21h8", key: "1ev6f3" }],
  ["path", { d: "m9 17 6.1-6.1a2 2 0 0 1 2.81.01L22 15", key: "1sl52q" }],
  ["circle", { cx: "8", cy: "9", r: "2", key: "gjzl9d" }],
  ["rect", { x: "2", y: "3", width: "20", height: "14", rx: "2", key: "x3v2xh" }]
];
const Wallpaper = createLucideIcon("wallpaper", __iconNode);
var omit = /* @__PURE__ */ _curry2(function omit2(names, obj) {
  var result = {};
  var index = {};
  var idx = 0;
  var len = names.length;
  while (idx < len) {
    index[names[idx]] = 1;
    idx += 1;
  }
  for (var prop in obj) {
    if (!index.hasOwnProperty(prop)) {
      result[prop] = obj[prop];
    }
  }
  return result;
});
class ErrorBoundary extends reactExports.Component {
  state = { error: null };
  static getDerivedStateFromError(error) {
    return { error };
  }
  render() {
    if (this.state.error) {
      return this.props.fallback(this.state.error);
    }
    return this.props.children;
  }
}
function useResizableDrawer({
  defaultWidth,
  minWidth,
  maxWidth,
  storageKey,
  edge = "left"
}) {
  const [width, setWidth] = reactExports.useState(defaultWidth);
  reactExports.useEffect(() => {
    if (typeof window === "undefined") {
      return;
    }
    const raw = window.localStorage.getItem(storageKey);
    if (!raw) {
      return;
    }
    const n = Number(raw);
    if (Number.isNaN(n)) {
      return;
    }
    setWidth(Math.min(maxWidth, Math.max(minWidth, n)));
  }, [storageKey, minWidth, maxWidth]);
  reactExports.useEffect(() => {
    if (typeof window === "undefined") {
      return;
    }
    const t = window.setTimeout(() => {
      window.localStorage.setItem(storageKey, String(width));
    }, 300);
    return () => window.clearTimeout(t);
  }, [width, storageKey]);
  const dragRef = reactExports.useRef(null);
  const onMouseDown = reactExports.useCallback(
    (e) => {
      e.preventDefault();
      dragRef.current = { startX: e.clientX, startWidth: width };
      const onMove = (ev) => {
        if (!dragRef.current) {
          return;
        }
        const dx = edge === "left" ? dragRef.current.startX - ev.clientX : ev.clientX - dragRef.current.startX;
        const next = Math.min(
          maxWidth,
          Math.max(minWidth, dragRef.current.startWidth + dx)
        );
        setWidth(next);
      };
      const onUp = () => {
        dragRef.current = null;
        document.body.style.cursor = "";
        document.body.style.userSelect = "";
        window.removeEventListener("mousemove", onMove);
        window.removeEventListener("mouseup", onUp);
      };
      document.body.style.cursor = "ew-resize";
      document.body.style.userSelect = "none";
      window.addEventListener("mousemove", onMove);
      window.addEventListener("mouseup", onUp);
    },
    [width, minWidth, maxWidth, edge]
  );
  return {
    width,
    dragHandleProps: {
      onMouseDown,
      role: "separator",
      "aria-orientation": "vertical"
    }
  };
}
const WIDTH_STORAGE_KEY = "op-event-drawer-width";
const DEFAULT_WIDTH = 480;
const MIN_WIDTH = 380;
const MAX_WIDTH = 800;
const filterable = {
  name: "name",
  referrer: "referrer",
  referrerName: "referrer_name",
  referrerType: "referrer_type",
  brand: "brand",
  model: "model",
  browser: "browser",
  browserVersion: "browser_version",
  os: "os",
  osVersion: "os_version",
  city: "city",
  region: "region",
  country: "country",
  device: "device",
  properties: "properties",
  path: "path",
  origin: "origin"
};
const TABS = {
  pretty: { id: "pretty", title: "Pretty" },
  raw: { id: "raw", title: "Raw" }
};
function EventDrawer() {
  const { projectId } = useAppParams();
  const { eventId, createdAt, chatId, closeEvent } = useEventDrawer();
  const { width, dragHandleProps } = useResizableDrawer({
    defaultWidth: DEFAULT_WIDTH,
    minWidth: MIN_WIDTH,
    maxWidth: MAX_WIDTH,
    storageKey: WIDTH_STORAGE_KEY
  });
  const isOpen = Boolean(projectId && eventId);
  reactExports.useEffect(() => {
    if (isOpen && chatId !== null) {
      closeEvent({ history: "replace" });
    }
  }, [isOpen, chatId, closeEvent]);
  reactExports.useEffect(() => {
    if (!isOpen) {
      return;
    }
    const handler = (e) => {
      if (e.key !== "Escape" || e.defaultPrevented) {
        return;
      }
      const target = e.target instanceof Element ? e.target : null;
      const insideOverlay = target?.closest(
        '[role="dialog"], [role="menu"], [role="listbox"]'
      );
      const overlayOpen = document.querySelector(
        '[role="dialog"][data-state="open"]'
      );
      if (insideOverlay || overlayOpen) {
        return;
      }
      closeEvent();
    };
    window.addEventListener("keydown", handler);
    return () => window.removeEventListener("keydown", handler);
  }, [isOpen, closeEvent]);
  if (!(projectId && eventId)) {
    return null;
  }
  return /* @__PURE__ */ jsxRuntimeExports.jsxs(jsxRuntimeExports.Fragment, { children: [
    /* @__PURE__ */ jsxRuntimeExports.jsx("div", { "aria-hidden": true, className: "hidden shrink-0 lg:block", style: { width } }),
    /* @__PURE__ */ jsxRuntimeExports.jsxs(
      "aside",
      {
        "aria-label": "Event details",
        className: "fixed top-0 right-0 z-40 flex h-screen flex-col border-l bg-background shadow-2xl",
        style: { width },
        children: [
          /* @__PURE__ */ jsxRuntimeExports.jsx(
            "div",
            {
              "aria-label": "Resize event details",
              "aria-valuemax": MAX_WIDTH,
              "aria-valuemin": MIN_WIDTH,
              "aria-valuenow": width,
              className: "absolute top-0 left-0 z-10 h-full w-1 cursor-ew-resize transition-colors hover:bg-border",
              ...dragHandleProps,
              role: "separator"
            }
          ),
          /* @__PURE__ */ jsxRuntimeExports.jsx(
            ErrorBoundary,
            {
              fallback: (error) => /* @__PURE__ */ jsxRuntimeExports.jsx(EventDetailsError, { message: error.message, onClose: closeEvent }),
              children: /* @__PURE__ */ jsxRuntimeExports.jsx(reactExports.Suspense, { fallback: /* @__PURE__ */ jsxRuntimeExports.jsx(EventDetailsSkeleton, { onClose: closeEvent }), children: /* @__PURE__ */ jsxRuntimeExports.jsx(
                EventDetailsContent,
                {
                  createdAt,
                  id: eventId,
                  onClose: closeEvent,
                  projectId
                }
              ) })
            },
            `${projectId}:${eventId}:${createdAt?.toISOString() ?? ""}`
          )
        ]
      }
    )
  ] });
}
function EventDetailsContent({
  id,
  createdAt,
  projectId,
  onClose
}) {
  const [, setEvents] = useEventQueryNamesFilter();
  const [, setFilter] = useEventQueryFilters();
  const [tab, setTab] = reactExports.useState(TABS.pretty);
  const trpc = useTRPC();
  const query = useSuspenseQuery(
    trpc.event.details.queryOptions({
      id,
      projectId,
      createdAt
    })
  );
  const { event, session } = query.data;
  const profile = event.profile;
  const data = (() => {
    const data2 = [
      {
        name: "createdAt",
        value: event.createdAt
      },
      {
        name: "name",
        value: event.name
      },
      {
        name: "origin",
        value: event.origin
      },
      {
        name: "path",
        value: event.path
      },
      {
        name: "country",
        value: event.country
      },
      {
        name: "region",
        value: event.region
      },
      {
        name: "city",
        value: event.city
      },
      {
        name: "referrer",
        value: event.referrer
      },
      {
        name: "referrerName",
        value: event.referrerName
      },
      {
        name: "referrerType",
        value: event.referrerType
      },
      {
        name: "brand",
        value: event.brand
      },
      {
        name: "model",
        value: event.model
      }
    ].map((item) => ({ ...item, event }));
    return data2.filter((item) => !!item.value);
  })();
  const properties = Object.entries(event.properties).filter(([name]) => !name.startsWith("__")).map(([name, value]) => ({
    name,
    value,
    event
  }));
  const eventJson = JSON.stringify(omit(["profile"], event), null, 2);
  return /* @__PURE__ */ jsxRuntimeExports.jsxs(jsxRuntimeExports.Fragment, { children: [
    /* @__PURE__ */ jsxRuntimeExports.jsxs(WidgetHead, { className: "shrink-0 rounded-none", children: [
      /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "row items-center justify-between", children: [
        /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "title truncate", children: event.name }),
        /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "row items-center gap-2 pr-2", children: /* @__PURE__ */ jsxRuntimeExports.jsx(
          Button,
          {
            "aria-label": "Close event details",
            onClick: onClose,
            size: "icon",
            variant: "ghost",
            children: /* @__PURE__ */ jsxRuntimeExports.jsx(X, { className: "size-4" })
          }
        ) })
      ] }),
      /* @__PURE__ */ jsxRuntimeExports.jsx(WidgetButtons, { children: Object.values(TABS).map((item) => /* @__PURE__ */ jsxRuntimeExports.jsx(
        "button",
        {
          "aria-pressed": item.id === tab.id,
          className: cn(item.id === tab.id && "active"),
          onClick: () => setTab(item),
          type: "button",
          children: item.title
        },
        item.id
      )) })
    ] }),
    /* @__PURE__ */ jsxRuntimeExports.jsxs(WidgetBody, { className: "col flex-1 gap-4 overflow-y-auto bg-def-100", children: [
      tab.id === TABS.raw.id && /* @__PURE__ */ jsxRuntimeExports.jsx(Syntax, { code: eventJson, language: "json" }),
      tab.id === TABS.pretty.id && event.name.startsWith("ai_") && /* @__PURE__ */ jsxRuntimeExports.jsx(
        AiEventSection,
        {
          createdAt: event.createdAt,
          id: event.id,
          projectId
        }
      ),
      tab.id === TABS.pretty.id && profile && /* @__PURE__ */ jsxRuntimeExports.jsxs(
        ProjectLink,
        {
          className: "card col gap-2 p-4 py-2 hover:bg-def-100",
          params: { profileId: profile.id },
          to: "/profiles/$profileId",
          children: [
            /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "row items-center justify-between gap-2", children: [
              /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "row min-w-0 items-center gap-2", children: [
                profile.avatar && /* @__PURE__ */ jsxRuntimeExports.jsx(
                  "img",
                  {
                    alt: "",
                    className: "size-4 rounded-full bg-border",
                    height: 16,
                    src: profile.avatar,
                    width: 16
                  }
                ),
                /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "truncate font-medium", children: getProfileName(profile, false) })
              ] }),
              /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "row shrink-0 items-center gap-2", children: [
                /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "row items-center gap-1", children: [
                  /* @__PURE__ */ jsxRuntimeExports.jsx(SerieIcon, { name: event.country }),
                  /* @__PURE__ */ jsxRuntimeExports.jsx(SerieIcon, { name: event.os }),
                  /* @__PURE__ */ jsxRuntimeExports.jsx(SerieIcon, { name: event.browser })
                ] }),
                /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "max-w-40 truncate text-muted-foreground", children: event.referrerName || event.referrer })
              ] })
            ] }),
            !!session && /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "text-muted-foreground", children: [
              "This session has",
              " ",
              /* @__PURE__ */ jsxRuntimeExports.jsxs("span", { className: "font-medium text-foreground", children: [
                session.screenViewCount,
                " screen views"
              ] }),
              " ",
              "and",
              " ",
              /* @__PURE__ */ jsxRuntimeExports.jsxs("span", { className: "font-medium text-foreground", children: [
                session.eventCount,
                " events"
              ] }),
              ". Visit duration is",
              " ",
              /* @__PURE__ */ jsxRuntimeExports.jsx("span", { className: "font-medium text-foreground", children: fancyMinutes(session.duration / 1e3) }),
              "."
            ] })
          ]
        }
      ),
      tab.id === TABS.pretty.id && properties.length > 0 && /* @__PURE__ */ jsxRuntimeExports.jsxs("section", { children: [
        /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "mb-2 flex justify-between font-medium", children: /* @__PURE__ */ jsxRuntimeExports.jsx("div", { children: "Properties" }) }),
        /* @__PURE__ */ jsxRuntimeExports.jsx(
          KeyValueGrid,
          {
            columns: 1,
            copyable: true,
            data: properties,
            onItemClick: (item) => {
              setFilter(`properties.${item.name}`, item.value);
            },
            renderValue: (item) => /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "flex items-center gap-2", children: [
              /* @__PURE__ */ jsxRuntimeExports.jsx("span", { className: "tabular-nums", children: String(item.value) }),
              /* @__PURE__ */ jsxRuntimeExports.jsx(Funnel, { className: "size-3 shrink-0" })
            ] })
          }
        )
      ] }),
      tab.id === TABS.pretty.id && /* @__PURE__ */ jsxRuntimeExports.jsxs("section", { children: [
        /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "mb-2 flex justify-between font-medium", children: /* @__PURE__ */ jsxRuntimeExports.jsx("div", { children: "Information" }) }),
        /* @__PURE__ */ jsxRuntimeExports.jsx(
          KeyValueGrid,
          {
            columns: 1,
            copyable: true,
            data,
            onItemClick: (item) => {
              const isFilterable = item.value && filterable[item.name];
              if (isFilterable) {
                setFilter(item.name, item.value);
              }
            },
            renderValue: (item) => {
              const isFilterable = item.value && filterable[item.name];
              if (isFilterable) {
                return /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "flex items-center gap-2", children: [
                  /* @__PURE__ */ jsxRuntimeExports.jsx(
                    FieldValue,
                    {
                      event,
                      name: item.name,
                      value: item.value
                    }
                  ),
                  /* @__PURE__ */ jsxRuntimeExports.jsx(Funnel, { className: "size-3 shrink-0" })
                ] });
              }
              return /* @__PURE__ */ jsxRuntimeExports.jsx(
                FieldValue,
                {
                  event,
                  name: item.name,
                  value: item.value
                }
              );
            }
          }
        )
      ] }),
      tab.id === TABS.pretty.id && /* @__PURE__ */ jsxRuntimeExports.jsxs("section", { children: [
        /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "mb-2 flex justify-between font-medium", children: [
          /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { children: [
            "All events for ",
            event.name
          ] }),
          /* @__PURE__ */ jsxRuntimeExports.jsx(
            "button",
            {
              className: "text-muted-foreground hover:underline",
              onClick: () => {
                setEvents([event.name]);
              },
              type: "button",
              children: "Show all"
            }
          )
        ] }),
        /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "card p-4", children: /* @__PURE__ */ jsxRuntimeExports.jsx(
          ReportChartShortcut,
          {
            chartType: "linear",
            options: { hideTable: true },
            projectId: event.projectId,
            series: [
              {
                id: "A",
                name: event.name,
                displayName: "Similar events",
                segment: "event",
                filters: [],
                type: "event"
              }
            ]
          }
        ) })
      ] })
    ] })
  ] });
}
function EventDetailsError({
  message,
  onClose
}) {
  return /* @__PURE__ */ jsxRuntimeExports.jsxs(jsxRuntimeExports.Fragment, { children: [
    /* @__PURE__ */ jsxRuntimeExports.jsx(WidgetHead, { className: "shrink-0 rounded-none", children: /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "row items-center justify-between", children: [
      /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "p-4 font-semibold", children: "Event details" }),
      /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "row items-center gap-2 pr-2", children: /* @__PURE__ */ jsxRuntimeExports.jsx(
        Button,
        {
          "aria-label": "Close event details",
          onClick: onClose,
          size: "icon",
          variant: "ghost",
          children: /* @__PURE__ */ jsxRuntimeExports.jsx(X, { className: "size-4" })
        }
      ) })
    ] }) }),
    /* @__PURE__ */ jsxRuntimeExports.jsx(WidgetBody, { className: "col flex-1 gap-2 bg-def-100", children: /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "card p-4", children: [
      /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "font-medium", children: "This event could not be loaded" }),
      /* @__PURE__ */ jsxRuntimeExports.jsx("p", { className: "mt-1 text-muted-foreground", children: message })
    ] }) })
  ] });
}
function EventDetailsSkeleton({ onClose }) {
  return /* @__PURE__ */ jsxRuntimeExports.jsxs(jsxRuntimeExports.Fragment, { children: [
    /* @__PURE__ */ jsxRuntimeExports.jsxs(WidgetHead, { className: "shrink-0 rounded-none", children: [
      /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "row items-center justify-between", children: [
        /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "p-4", children: /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "h-6 w-32 animate-pulse rounded bg-muted" }) }),
        /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "row items-center gap-2 pr-2", children: /* @__PURE__ */ jsxRuntimeExports.jsx(
          Button,
          {
            "aria-label": "Close event details",
            onClick: onClose,
            size: "icon",
            variant: "ghost",
            children: /* @__PURE__ */ jsxRuntimeExports.jsx(X, { className: "size-4" })
          }
        ) })
      ] }),
      /* @__PURE__ */ jsxRuntimeExports.jsxs(WidgetButtons, { children: [
        /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "h-8 w-20 animate-pulse rounded bg-muted" }),
        /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "h-8 w-20 animate-pulse rounded bg-muted" })
      ] })
    ] }),
    /* @__PURE__ */ jsxRuntimeExports.jsxs(WidgetBody, { className: "col flex-1 gap-4 overflow-y-auto bg-def-100", children: [
      /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "card col gap-2 p-4 py-2", children: [
        /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "row items-center justify-between gap-2", children: [
          /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "row min-w-0 items-center gap-2", children: [
            /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "size-4 animate-pulse rounded-full bg-muted" }),
            /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "h-4 w-24 animate-pulse rounded bg-muted" })
          ] }),
          /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "h-4 w-32 animate-pulse rounded bg-muted" })
        ] }),
        /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "h-4 w-64 animate-pulse rounded bg-muted" })
      ] }),
      [3, 6].map((rowCount) => /* @__PURE__ */ jsxRuntimeExports.jsxs("section", { children: [
        /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "mb-2 flex justify-between font-medium", children: /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "h-5 w-20 animate-pulse rounded bg-muted" }) }),
        /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "space-y-2", children: Array.from({ length: rowCount }).map((_, i) => /* @__PURE__ */ jsxRuntimeExports.jsxs(
          "div",
          {
            className: "flex items-center justify-between rounded bg-muted/50 p-3",
            children: [
              /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "h-4 w-24 animate-pulse rounded bg-muted" }),
              /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "h-4 w-32 animate-pulse rounded bg-muted" })
            ]
          },
          i.toString()
        )) })
      ] }, rowCount))
    ] })
  ] });
}
function AiEventSection({
  id,
  createdAt,
  projectId
}) {
  const trpc = useTRPC();
  const query = useQuery(
    trpc.ai.event.queryOptions(
      { id, projectId, around: createdAt.toISOString() },
      { retry: false }
    )
  );
  if (!query.data) {
    return null;
  }
  return /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "card p-4", children: /* @__PURE__ */ jsxRuntimeExports.jsx(AiEventDetail, { event: query.data }) });
}
function ProfileToggle({ className }) {
  const router = useRouter();
  const { organizationId } = useParams({ strict: false });
  const { setTheme, userTheme, themes } = useTheme();
  const logout = useLogout();
  const goToAccount = () => {
    if (organizationId) {
      router.navigate({
        to: "/$organizationId/account",
        params: { organizationId }
      });
      return;
    }
    router.navigate({ to: "/account" });
  };
  return /* @__PURE__ */ jsxRuntimeExports.jsxs(DropdownMenu, { children: [
    /* @__PURE__ */ jsxRuntimeExports.jsx(DropdownMenuTrigger, { asChild: true, children: /* @__PURE__ */ jsxRuntimeExports.jsxs("button", { className: cn("outline-0", className), type: "button", children: [
      /* @__PURE__ */ jsxRuntimeExports.jsx(User, { className: "size-4" }),
      /* @__PURE__ */ jsxRuntimeExports.jsx("span", { className: "sr-only", children: "Profile" })
    ] }) }),
    /* @__PURE__ */ jsxRuntimeExports.jsxs(DropdownMenuContent, { align: "center", className: "w-56", children: [
      /* @__PURE__ */ jsxRuntimeExports.jsx(DropdownMenuItem, { onClick: goToAccount, children: "Account" }),
      /* @__PURE__ */ jsxRuntimeExports.jsx(DropdownMenuSeparator, {}),
      /* @__PURE__ */ jsxRuntimeExports.jsxs(DropdownMenuSub, { children: [
        /* @__PURE__ */ jsxRuntimeExports.jsxs(DropdownMenuSubTrigger, { className: "flex w-full items-center justify-between", children: [
          "Theme",
          /* @__PURE__ */ jsxRuntimeExports.jsxs(DropdownMenuShortcut, { children: [
            /* @__PURE__ */ jsxRuntimeExports.jsx("span", { className: "mr-2", children: themeConfig[userTheme].icon }),
            themeConfig[userTheme].label
          ] })
        ] }),
        /* @__PURE__ */ jsxRuntimeExports.jsx(DropdownMenuSubContent, { className: "p-0", children: themes.map((themeOption) => /* @__PURE__ */ jsxRuntimeExports.jsxs(
          DropdownMenuItem,
          {
            className: "capitalize",
            onClick: () => setTheme(themeOption.key),
            children: [
              /* @__PURE__ */ jsxRuntimeExports.jsx("span", { className: "mr-2", children: themeOption.icon }),
              themeOption.label,
              userTheme === themeOption.key && /* @__PURE__ */ jsxRuntimeExports.jsx(Check, { className: "ml-2 h-4 w-4" })
            ]
          },
          themeOption.key
        )) })
      ] }),
      /* @__PURE__ */ jsxRuntimeExports.jsx(DropdownMenuSeparator, {}),
      /* @__PURE__ */ jsxRuntimeExports.jsx(
        DropdownMenuItem,
        {
          className: "text-red-600",
          onClick: () => logout.mutate(),
          children: "Logout"
        }
      )
    ] })
  ] });
}
function ProjectSelector({
  projects,
  organizations,
  align = "start"
}) {
  const router = useRouter();
  const { organizationId, projectId } = useAppParams();
  const { isAdmin } = useOrganizationAccess(organizationId);
  const [open, setOpen] = reactExports.useState(false);
  const changeProject = (newProjectId) => {
    if (organizationId && projectId) {
      router.navigate({
        to: "/$organizationId/$projectId",
        params: {
          organizationId,
          projectId: newProjectId
        }
      });
    } else {
      router.navigate({
        to: "/$organizationId/$projectId",
        params: {
          organizationId,
          projectId: newProjectId
        }
      });
    }
  };
  const changeOrganization = (newOrganizationId) => {
    router.navigate({
      to: "/$organizationId",
      params: {
        organizationId: newOrganizationId
      }
    });
  };
  return /* @__PURE__ */ jsxRuntimeExports.jsxs(DropdownMenu, { onOpenChange: setOpen, open, children: [
    /* @__PURE__ */ jsxRuntimeExports.jsx(DropdownMenuTrigger, { asChild: true, children: /* @__PURE__ */ jsxRuntimeExports.jsxs(
      Button,
      {
        "aria-expanded": open,
        className: "flex h-9 min-w-0 flex-1 items-center justify-start",
        role: "combobox",
        size: "sm",
        variant: "outline",
        children: [
          /* @__PURE__ */ jsxRuntimeExports.jsx(Building2, { className: "shrink-0", size: 16 }),
          /* @__PURE__ */ jsxRuntimeExports.jsx("span", { className: "mx-2 truncate", children: projectId ? projects.find((p) => p.id === projectId)?.name : organizationId ? organizations?.find((o) => o.id === organizationId)?.name : "Select project" }),
          /* @__PURE__ */ jsxRuntimeExports.jsx(ChevronsUpDown, { className: "ml-auto h-4 w-4 shrink-0 opacity-50" })
        ]
      }
    ) }),
    /* @__PURE__ */ jsxRuntimeExports.jsxs(DropdownMenuContent, { align, className: "w-[200px]", children: [
      /* @__PURE__ */ jsxRuntimeExports.jsx(DropdownMenuLabel, { children: "Projects" }),
      /* @__PURE__ */ jsxRuntimeExports.jsxs(DropdownMenuGroup, { children: [
        projects.slice(0, 10).map((project) => /* @__PURE__ */ jsxRuntimeExports.jsxs(
          DropdownMenuItem,
          {
            onClick: () => changeProject(project.id),
            children: [
              project.name,
              project.id === projectId && /* @__PURE__ */ jsxRuntimeExports.jsx(DropdownMenuShortcut, { children: /* @__PURE__ */ jsxRuntimeExports.jsx(Check, { size: 16 }) })
            ]
          },
          project.id
        )),
        projects.length > 10 && /* @__PURE__ */ jsxRuntimeExports.jsx(DropdownMenuItem, { asChild: true, children: /* @__PURE__ */ jsxRuntimeExports.jsx(
          Link,
          {
            params: {
              organizationId
            },
            to: "/$organizationId",
            children: "All projects"
          }
        ) }),
        isAdmin && /* @__PURE__ */ jsxRuntimeExports.jsxs(
          DropdownMenuItem,
          {
            className: "text-emerald-600",
            onClick: () => {
              pushModal("AddProject");
            },
            children: [
              "Create new project",
              /* @__PURE__ */ jsxRuntimeExports.jsx(DropdownMenuShortcut, { children: /* @__PURE__ */ jsxRuntimeExports.jsx(Plus, { size: 16 }) })
            ]
          }
        )
      ] }),
      !!organizations && /* @__PURE__ */ jsxRuntimeExports.jsxs(jsxRuntimeExports.Fragment, { children: [
        /* @__PURE__ */ jsxRuntimeExports.jsx(DropdownMenuSeparator, {}),
        /* @__PURE__ */ jsxRuntimeExports.jsx(DropdownMenuLabel, { children: "Organizations" }),
        /* @__PURE__ */ jsxRuntimeExports.jsxs(DropdownMenuGroup, { children: [
          organizations.map((organization) => /* @__PURE__ */ jsxRuntimeExports.jsxs(
            DropdownMenuItem,
            {
              onClick: () => changeOrganization(organization.id),
              children: [
                organization.name,
                organization.id === organizationId && /* @__PURE__ */ jsxRuntimeExports.jsx(DropdownMenuShortcut, { children: /* @__PURE__ */ jsxRuntimeExports.jsx(Check, { size: 16 }) })
              ]
            },
            organization.id
          )),
          /* @__PURE__ */ jsxRuntimeExports.jsx(DropdownMenuSeparator, {}),
          /* @__PURE__ */ jsxRuntimeExports.jsx(DropdownMenuItem, { asChild: true, children: /* @__PURE__ */ jsxRuntimeExports.jsxs(Link, { to: "/onboarding/project", children: [
            "New organization",
            /* @__PURE__ */ jsxRuntimeExports.jsx(DropdownMenuShortcut, { children: /* @__PURE__ */ jsxRuntimeExports.jsx(Plus, { size: 16 }) })
          ] }) })
        ] })
      ] })
    ] })
  ] });
}
const SIDEBAR_ICON_SIZE = 16;
const SIDEBAR_ICON_STROKE_WIDTH = 1.75;
const sidebarItemClassName = cn(
  "group flex h-8 shrink-0 items-center gap-2.5 rounded-md px-2.5 text-foregroundish text-nav",
  "transition-colors hover:bg-def-200 hover:text-foreground",
  "data-[status=active]:bg-def-200 data-[status=active]:text-foreground"
);
const sidebarIconClassName = cn(
  "shrink-0 text-muted-foreground transition-colors",
  "group-hover:text-foreground group-data-[status=active]:text-foreground"
);
function SidebarIcon({ icon: Icon }) {
  return /* @__PURE__ */ jsxRuntimeExports.jsx(
    Icon,
    {
      className: sidebarIconClassName,
      size: SIDEBAR_ICON_SIZE,
      strokeWidth: SIDEBAR_ICON_STROKE_WIDTH
    }
  );
}
function SidebarSectionLabel({
  children,
  className
}) {
  return /* @__PURE__ */ jsxRuntimeExports.jsx(
    "div",
    {
      className: cn(
        "mt-4 mb-1 shrink-0 px-2.5 font-medium text-muted-foreground text-xs first:mt-0",
        className
      ),
      children
    }
  );
}
function SidebarLink({
  href,
  icon,
  label,
  className,
  exact
}) {
  return /* @__PURE__ */ jsxRuntimeExports.jsxs(
    ProjectLink,
    {
      className: cn(sidebarItemClassName, className),
      exact,
      href,
      children: [
        /* @__PURE__ */ jsxRuntimeExports.jsx(SidebarIcon, { icon }),
        /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "flex-1 truncate", children: label })
      ]
    }
  );
}
function SidebarOrganizationMenu({
  organization
}) {
  const { isSelfHosted } = useAppContext();
  const { organizationId } = useParams({ strict: false });
  const { isAdmin } = useOrganizationAccess(organizationId);
  return /* @__PURE__ */ jsxRuntimeExports.jsxs(jsxRuntimeExports.Fragment, { children: [
    /* @__PURE__ */ jsxRuntimeExports.jsxs(
      Link,
      {
        activeOptions: { exact: true },
        className: sidebarItemClassName,
        from: "/$organizationId",
        to: "/$organizationId",
        children: [
          /* @__PURE__ */ jsxRuntimeExports.jsx(SidebarIcon, { icon: LayoutList }),
          /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "flex-1", children: "Projects" })
        ]
      }
    ),
    /* @__PURE__ */ jsxRuntimeExports.jsxs(
      Link,
      {
        activeOptions: { exact: true },
        className: sidebarItemClassName,
        from: "/$organizationId",
        to: "/$organizationId/settings",
        children: [
          /* @__PURE__ */ jsxRuntimeExports.jsx(SidebarIcon, { icon: Cog }),
          /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "flex-1", children: "Settings" })
        ]
      }
    ),
    isAdmin && !isSelfHosted && /* @__PURE__ */ jsxRuntimeExports.jsxs(
      Link,
      {
        activeOptions: { exact: true },
        className: sidebarItemClassName,
        from: "/$organizationId",
        to: "/$organizationId/billing",
        children: [
          /* @__PURE__ */ jsxRuntimeExports.jsx(SidebarIcon, { icon: CreditCard }),
          /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "flex-1", children: "Billing" }),
          (() => {
            if (!organization) {
              return null;
            }
            const badge = getSubscriptionStateMeta(
              organization.subscriptionState,
              {
                endsAt: organization.subscriptionEndsAt,
                canceledAt: organization.subscriptionCanceledAt
              }
            ).badge;
            return badge ? /* @__PURE__ */ jsxRuntimeExports.jsx(Badge, { variant: badge.variant, children: badge.label }) : null;
          })()
        ]
      }
    ),
    isAdmin && /* @__PURE__ */ jsxRuntimeExports.jsxs(
      Link,
      {
        className: sidebarItemClassName,
        from: "/$organizationId",
        to: "/$organizationId/members",
        children: [
          /* @__PURE__ */ jsxRuntimeExports.jsx(SidebarIcon, { icon: Users }),
          /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "flex-1", children: "Members" })
        ]
      }
    )
  ] });
}
function ActionCTAButton() {
  const { organizationId } = useParams({ strict: false });
  const { isAdmin } = useOrganizationAccess(organizationId);
  const ACTIONS = [
    ...isAdmin ? [
      {
        label: "Create a project",
        icon: Plus,
        onClick: () => pushModal("AddProject")
      },
      {
        label: "Invite a user",
        icon: Users,
        onClick: () => pushModal("CreateInvite")
      }
    ] : []
  ];
  const [currentActionIndex, setCurrentActionIndex] = reactExports.useState(0);
  const actionCount = ACTIONS.length;
  reactExports.useEffect(() => {
    if (actionCount === 0) {
      return;
    }
    const interval = setInterval(() => {
      setCurrentActionIndex((prevIndex) => (prevIndex + 1) % actionCount);
    }, 2e3);
    return () => clearInterval(interval);
  }, [actionCount]);
  const currentAction = ACTIONS[currentActionIndex];
  if (!currentAction) {
    return null;
  }
  return /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "mb-3 shrink-0", children: /* @__PURE__ */ jsxRuntimeExports.jsxs(DropdownMenu, { children: [
    /* @__PURE__ */ jsxRuntimeExports.jsx(DropdownMenuTrigger, { asChild: true, children: /* @__PURE__ */ jsxRuntimeExports.jsxs(
      "button",
      {
        className: cn(
          "group flex h-9 w-full items-center gap-2.5 rounded-lg border border-border bg-def-200 px-2.5 text-left",
          "text-foreground text-nav",
          "transition-colors hover:bg-def-300",
          "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
        ),
        type: "button",
        children: [
          /* @__PURE__ */ jsxRuntimeExports.jsx(Plus, { className: "size-4 shrink-0", strokeWidth: 1.75 }),
          /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "relative flex h-5 flex-1 items-center overflow-hidden", children: /* @__PURE__ */ jsxRuntimeExports.jsx(AnimatePresence, { initial: false, mode: "popLayout", children: /* @__PURE__ */ jsxRuntimeExports.jsx(
            motion.span,
            {
              animate: { y: 0, opacity: 1 },
              className: "absolute whitespace-nowrap",
              exit: { y: -16, opacity: 0 },
              initial: { y: 16, opacity: 0 },
              transition: {
                type: "spring",
                stiffness: 300,
                damping: 25,
                duration: 0.3
              },
              children: currentAction.label
            },
            currentActionIndex
          ) }) }),
          /* @__PURE__ */ jsxRuntimeExports.jsx(ChevronDown, { className: "size-4 shrink-0 text-muted-foreground transition-transform group-data-[state=open]:rotate-180" })
        ]
      }
    ) }),
    /* @__PURE__ */ jsxRuntimeExports.jsx(DropdownMenuContent, { align: "start", className: "w-56", children: ACTIONS.map((action) => /* @__PURE__ */ jsxRuntimeExports.jsxs(
      DropdownMenuItem,
      {
        className: "cursor-pointer",
        onClick: action.onClick,
        children: [
          /* @__PURE__ */ jsxRuntimeExports.jsx(action.icon, { className: "mr-2 size-4" }),
          action.label
        ]
      },
      action.label
    )) })
  ] }) });
}
function SidebarProjectMenu({
  dashboards
}) {
  return /* @__PURE__ */ jsxRuntimeExports.jsxs(jsxRuntimeExports.Fragment, { children: [
    /* @__PURE__ */ jsxRuntimeExports.jsx(SidebarReportLink, {}),
    /* @__PURE__ */ jsxRuntimeExports.jsx(SidebarChatButton, {}),
    /* @__PURE__ */ jsxRuntimeExports.jsx(SidebarSectionLabel, { children: "Analytics" }),
    /* @__PURE__ */ jsxRuntimeExports.jsx(SidebarLink, { href: "/", icon: Wallpaper, label: "Overview" }),
    /* @__PURE__ */ jsxRuntimeExports.jsx(
      SidebarLink,
      {
        href: "/dashboards",
        icon: LayoutPanelTop,
        label: "Dashboards"
      }
    ),
    /* @__PURE__ */ jsxRuntimeExports.jsx(
      SidebarLink,
      {
        href: "/insights",
        icon: TrendingUpDown,
        label: "Insights"
      }
    ),
    /* @__PURE__ */ jsxRuntimeExports.jsx(SidebarLink, { exact: false, href: "/ai", icon: Bot, label: "AI" }),
    /* @__PURE__ */ jsxRuntimeExports.jsx(SidebarLink, { href: "/pages", icon: Layers, label: "Pages" }),
    /* @__PURE__ */ jsxRuntimeExports.jsx(SidebarLink, { href: "/seo", icon: Search, label: "SEO" }),
    /* @__PURE__ */ jsxRuntimeExports.jsx(SidebarLink, { href: "/bots", icon: Radar, label: "Bots & AI crawlers" }),
    /* @__PURE__ */ jsxRuntimeExports.jsx(SidebarLink, { href: "/web-vitals", icon: Gauge, label: "Web Vitals" }),
    /* @__PURE__ */ jsxRuntimeExports.jsx(SidebarLink, { href: "/realtime", icon: Earth, label: "Realtime" }),
    /* @__PURE__ */ jsxRuntimeExports.jsx(SidebarLink, { href: "/events", icon: ChartNoAxesGantt, label: "Events" }),
    /* @__PURE__ */ jsxRuntimeExports.jsx(SidebarLink, { href: "/sessions", icon: Users, label: "Sessions" }),
    /* @__PURE__ */ jsxRuntimeExports.jsx(SidebarLink, { href: "/profiles", icon: CircleUser, label: "Profiles" }),
    /* @__PURE__ */ jsxRuntimeExports.jsx(SidebarLink, { href: "/groups", icon: Building2, label: "Groups" }),
    /* @__PURE__ */ jsxRuntimeExports.jsx(SidebarLink, { href: "/cohorts", icon: Target, label: "Cohorts" }),
    /* @__PURE__ */ jsxRuntimeExports.jsx(SidebarSectionLabel, { children: "Manage" }),
    /* @__PURE__ */ jsxRuntimeExports.jsx(
      SidebarLink,
      {
        exact: false,
        href: "/settings",
        icon: Cog,
        label: "Settings"
      }
    ),
    /* @__PURE__ */ jsxRuntimeExports.jsx(SidebarLink, { href: "/references", icon: Grid3x3, label: "References" }),
    /* @__PURE__ */ jsxRuntimeExports.jsx(
      SidebarLink,
      {
        exact: false,
        href: "/notifications",
        icon: Bell,
        label: "Notifications"
      }
    ),
    /* @__PURE__ */ jsxRuntimeExports.jsx(
      SidebarLink,
      {
        exact: false,
        href: "/integrations",
        icon: Workflow,
        label: "Integrations"
      }
    ),
    /* @__PURE__ */ jsxRuntimeExports.jsx(SidebarLink, { href: "..", icon: UndoDot, label: "Back to workspace" })
  ] });
}
const REPORT_SHORTCUT_KEY = "i";
function isShortcut(event, key) {
  return (event.metaKey || event.ctrlKey) && event.key.toLowerCase() === key;
}
function SidebarKbd({ children }) {
  return /* @__PURE__ */ jsxRuntimeExports.jsx("kbd", { className: "font-mono text-2xs text-muted-foreground opacity-0 transition-opacity group-hover:opacity-100 group-focus-visible:opacity-100", children });
}
function SidebarReportLink() {
  const navigate = useNavigate();
  const { organizationId, projectId } = useAppParams();
  reactExports.useEffect(() => {
    const handler = (event) => {
      if (!isShortcut(event, REPORT_SHORTCUT_KEY)) {
        return;
      }
      event.preventDefault();
      navigate({
        to: "/$organizationId/$projectId/reports",
        params: { organizationId, projectId }
      });
    };
    window.addEventListener("keydown", handler);
    return () => window.removeEventListener("keydown", handler);
  }, [navigate, organizationId, projectId]);
  return /* @__PURE__ */ jsxRuntimeExports.jsxs(ProjectLink, { className: sidebarItemClassName, href: "/reports", children: [
    /* @__PURE__ */ jsxRuntimeExports.jsx(SidebarIcon, { icon: ChartLine }),
    /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "flex-1 truncate", children: "Report" }),
    /* @__PURE__ */ jsxRuntimeExports.jsx(SidebarKbd, { children: "⌘I" })
  ] });
}
function SidebarChatButton() {
  const launchChat = useChatLaunch();
  return /* @__PURE__ */ jsxRuntimeExports.jsxs(
    "button",
    {
      className: cn(sidebarItemClassName, "w-full text-left"),
      onClick: () => launchChat(),
      type: "button",
      children: [
        /* @__PURE__ */ jsxRuntimeExports.jsx(SidebarIcon, { icon: Sparkles }),
        /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "flex-1 truncate", children: "Chat" }),
        /* @__PURE__ */ jsxRuntimeExports.jsx(SidebarKbd, { children: "⌘J" })
      ]
    }
  );
}
const DISMISSED_KEY = "update-notice-dismissed";
const HOUR_MS = 60 * 60 * 1e3;
function UpdateNotice() {
  const trpc = useTRPC();
  const { isSelfHosted, isDemo } = useAppContext();
  const { data: update } = useQuery({
    ...trpc.misc.update.queryOptions(),
    enabled: isSelfHosted && !isDemo,
    staleTime: HOUR_MS
  });
  const [dismissed, setDismissed] = reactExports.useState(null);
  reactExports.useEffect(() => {
    try {
      setDismissed(localStorage.getItem(DISMISSED_KEY) ?? "");
    } catch {
      setDismissed("");
    }
  }, []);
  if (!update || dismissed === null || dismissed === update.version) {
    return null;
  }
  const dismiss = () => {
    setDismissed(update.version);
    try {
      localStorage.setItem(DISMISSED_KEY, update.version);
    } catch {
    }
  };
  return /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "mx-3 mb-2 flex items-center gap-2 rounded-md border border-border bg-def-100 py-1.5 pr-1 pl-2 text-xs", children: [
    /* @__PURE__ */ jsxRuntimeExports.jsx(CircleArrowUp, { className: "size-4 shrink-0 text-muted-foreground" }),
    /* @__PURE__ */ jsxRuntimeExports.jsxs(
      "a",
      {
        className: "min-w-0 flex-1 truncate font-medium hover:underline",
        href: update.url,
        rel: "noopener noreferrer",
        target: "_blank",
        children: [
          "Version ",
          update.version,
          " is available"
        ]
      }
    ),
    /* @__PURE__ */ jsxRuntimeExports.jsx(
      "button",
      {
        "aria-label": "Hide this note",
        className: "flex size-6 items-center justify-center rounded text-muted-foreground transition-colors hover:bg-def-200 hover:text-foreground",
        onClick: dismiss,
        type: "button",
        children: /* @__PURE__ */ jsxRuntimeExports.jsx(X, { className: "size-3.5" })
      }
    )
  ] });
}
function Sidebar() {
  const { organizationId, projectId } = useParams({ strict: false });
  const trpc = useTRPC();
  const { data: organizations = [] } = useQuery(
    trpc.organization.list.queryOptions()
  );
  const { data: projects = [] } = useQuery({
    ...trpc.project.list.queryOptions({
      organizationId: organizationId || null
    }),
    enabled: !!organizationId
  });
  const { data: dashboards = [] } = useQuery({
    ...trpc.dashboard.list.queryOptions({
      projectId: projectId || ""
    }),
    enabled: !!projectId
  });
  if (projectId && organizationId) {
    return /* @__PURE__ */ jsxRuntimeExports.jsx(SidebarContainer, { organizations, projects, children: /* @__PURE__ */ jsxRuntimeExports.jsx(SidebarProjectMenu, { dashboards }) });
  }
  return /* @__PURE__ */ jsxRuntimeExports.jsxs(SidebarContainer, { organizations, projects, children: [
    /* @__PURE__ */ jsxRuntimeExports.jsx(ActionCTAButton, {}),
    /* @__PURE__ */ jsxRuntimeExports.jsx(SidebarSectionLabel, { className: "mt-2", children: "Organization" }),
    /* @__PURE__ */ jsxRuntimeExports.jsx(
      SidebarOrganizationMenu,
      {
        organization: organizations.find((o) => o.id === organizationId)
      }
    )
  ] });
}
const SIDEBAR_FOOTER_BUTTON = cn(
  "flex h-8 items-center justify-center gap-1.5 rounded-md font-medium text-muted-foreground text-xs",
  "transition-colors hover:bg-def-200 hover:text-foreground"
);
function SidebarContainer({
  organizations,
  projects,
  children
}) {
  const [active, setActive] = reactExports.useState(false);
  const location = useLocation();
  reactExports.useEffect(() => {
    setActive(false);
  }, [location]);
  return /* @__PURE__ */ jsxRuntimeExports.jsxs(jsxRuntimeExports.Fragment, { children: [
    /* @__PURE__ */ jsxRuntimeExports.jsx(
      "button",
      {
        className: cn(
          "fixed top-0 right-0 bottom-0 left-0 z-40 backdrop-blur-sm transition-opacity",
          active ? "pointer-events-auto opacity-100" : "pointer-events-none opacity-0"
        ),
        onClick: () => setActive(false),
        type: "button"
      }
    ),
    /* @__PURE__ */ jsxRuntimeExports.jsxs(
      "div",
      {
        className: cn(
          "fixed top-0 left-0 z-40 flex h-screen w-72 flex-col border-border border-r bg-card transition-transform",
          "-translate-x-72 lg:-translate-x-0",
          // responsive
          active && "translate-x-0"
          // force active on mobile
        ),
        children: [
          /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "absolute -right-12 flex h-16 items-center lg:hidden", children: /* @__PURE__ */ jsxRuntimeExports.jsx(
            Button,
            {
              onClick: () => setActive((p) => !p),
              size: "icon",
              variant: "outline",
              children: active ? /* @__PURE__ */ jsxRuntimeExports.jsx(X, { size: 16 }) : /* @__PURE__ */ jsxRuntimeExports.jsx(Menu, { size: 16 })
            }
          ) }),
          /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "flex h-16 shrink-0 items-center gap-2 px-3", children: [
            /* @__PURE__ */ jsxRuntimeExports.jsx(Link, { to: "/", children: /* @__PURE__ */ jsxRuntimeExports.jsx(LogoSquare, { className: "max-h-8" }) }),
            /* @__PURE__ */ jsxRuntimeExports.jsx(
              ProjectSelector,
              {
                align: "start",
                organizations,
                projects
              }
            )
          ] }),
          /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "hide-scrollbar flex flex-1 flex-col gap-0.5 overflow-auto px-3 pb-4", children }),
          /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "relative shrink-0", children: [
            /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "pointer-events-none absolute right-0 bottom-full left-0 h-8 bg-gradient-to-t from-card to-card/0" }),
            /* @__PURE__ */ jsxRuntimeExports.jsx(UpdateNotice, {}),
            /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "flex items-center gap-0.5 border-border border-t px-3 py-2", children: [
              /* @__PURE__ */ jsxRuntimeExports.jsx(FeedbackButton, { className: cn(SIDEBAR_FOOTER_BUTTON, "px-2") }),
              /* @__PURE__ */ jsxRuntimeExports.jsxs(
                "a",
                {
                  className: cn(SIDEBAR_FOOTER_BUTTON, "px-2"),
                  href: "https://docs.flarepanel.dev",
                  rel: "noopener noreferrer",
                  target: "_blank",
                  children: [
                    /* @__PURE__ */ jsxRuntimeExports.jsx(BookOpen, { className: "size-4" }),
                    "Docs"
                  ]
                }
              ),
              /* @__PURE__ */ jsxRuntimeExports.jsx(
                "a",
                {
                  "aria-label": "Source code (AGPL-3.0)",
                  className: cn(SIDEBAR_FOOTER_BUTTON, "size-8 justify-center"),
                  href: "https://github.com/flarepanel-dev/flarepanel",
                  rel: "noopener noreferrer",
                  target: "_blank",
                  title: "Source code (AGPL-3.0)",
                  children: /* @__PURE__ */ jsxRuntimeExports.jsx(Code, { className: "size-4" })
                }
              ),
              /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "flex-1" }),
              /* @__PURE__ */ jsxRuntimeExports.jsx(ProfileToggle, { className: cn(SIDEBAR_FOOTER_BUTTON, "size-8") })
            ] })
          ] })
        ]
      }
    )
  ] });
}
function AppLayout() {
  const {
    isMaintenance
  } = useAppContext();
  useChatShortcut();
  if (isMaintenance) {
    return /* @__PURE__ */ jsxRuntimeExports.jsx(EmptyState, { description: "We're doing maintenance right now. Check back in a little while.", icon: Construction, title: "Maintenance mode", variant: "page", children: /* @__PURE__ */ jsxRuntimeExports.jsx("a", { className: cn(buttonVariants()), href: "https://status.flarepanel.dev/", rel: "noopener noreferrer", target: "_blank", children: "Check out our status page" }) });
  }
  return /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "flex h-dvh w-full", children: [
    /* @__PURE__ */ jsxRuntimeExports.jsx(Sidebar, {}),
    /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "flex w-full min-w-0 flex-1 flex-col lg:pl-72", children: [
      /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "fixed top-0 z-10 block h-16 w-full border-b bg-background lg:hidden" }),
      /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "h-16 shrink-0 lg:hidden" }),
      /* @__PURE__ */ jsxRuntimeExports.jsx(Outlet, {})
    ] }),
    /* @__PURE__ */ jsxRuntimeExports.jsx(EventDrawer, {})
  ] });
}
function useChatShortcut() {
  const launchChat = useChatLaunch();
  const {
    organizationId,
    projectId
  } = useParams({
    strict: false
  });
  reactExports.useEffect(() => {
    if (!(organizationId && projectId)) {
      return;
    }
    const handler = (event) => {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "j") {
        event.preventDefault();
        launchChat();
      }
    };
    window.addEventListener("keydown", handler);
    return () => window.removeEventListener("keydown", handler);
  }, [launchChat, organizationId, projectId]);
}
export {
  AppLayout as component
};
//# sourceMappingURL=_app-D4dR8BP4.js.map
