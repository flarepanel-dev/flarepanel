import { o as jsxRuntimeExports } from "./worker-entry-Cid0bYq6.js";
import { d as cn } from "./router-BVwpBmB0.js";
function PageHeader({
  title,
  description,
  className,
  children,
  actions
}) {
  return /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: cn("col md:row gap-2 md:flex-wrap", className), children: [
    /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "flex-1 space-y-1 md:min-w-64", children: [
      /* @__PURE__ */ jsxRuntimeExports.jsx("h1", { className: "font-semibold text-xl", children: title }),
      description && /* @__PURE__ */ jsxRuntimeExports.jsx("p", { className: "font-medium text-base text-muted-foreground", children: description }),
      children
    ] }),
    /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "row flex-wrap items-center gap-2 md:self-start", children: actions })
  ] });
}
export {
  PageHeader as P
};
//# sourceMappingURL=page-header-CT28KKKx.js.map
