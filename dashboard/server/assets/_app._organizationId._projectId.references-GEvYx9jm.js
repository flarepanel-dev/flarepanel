import { o as jsxRuntimeExports } from "./worker-entry-Cid0bYq6.js";
import { gJ as Route, a as useTRPC, j as useQuery, fb as keepPreviousData, B as Button, G as Plus, H as pushModal, gK as columnDefs } from "./router-BVwpBmB0.js";
import { P as PageContainer } from "./page-container-CgRvPzsS.js";
import { P as PageHeader } from "./page-header-CT28KKKx.js";
import { D as DataTable } from "./data-table-B7hwLjaa.js";
import { b as DataTableToolbar } from "./data-table-toolbar-C4oagNfv.js";
import { u as useTable } from "./use-table-jxPiYHt_.js";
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
import "./table-DoTJhf78.js";
import "./pagination-B7ufgSuD.js";
import "./useIsFetching-CLNPXXga.js";
import "./sortable.esm-BU70op4K.js";
import "./settings-2-CWECWBQM.js";
import "./index-DHgyXzPf.js";
function Component() {
  const {
    projectId
  } = Route.useParams();
  const trpc = useTRPC();
  const query = useQuery(trpc.reference.getReferences.queryOptions({
    projectId
  }, {
    placeholderData: keepPreviousData
  }));
  const data = query.data ?? [];
  const {
    table,
    loading
  } = useTable({
    name: "references",
    columns: columnDefs,
    data,
    pageSize: 30,
    loading: query.isLoading
  });
  return /* @__PURE__ */ jsxRuntimeExports.jsxs(PageContainer, { children: [
    /* @__PURE__ */ jsxRuntimeExports.jsx(PageHeader, { className: "mb-8", description: "References is a good way to keep track of important events. They will show up in your reports.", title: "References" }),
    /* @__PURE__ */ jsxRuntimeExports.jsx(DataTableToolbar, { table, children: /* @__PURE__ */ jsxRuntimeExports.jsxs(Button, { icon: Plus, onClick: () => pushModal("AddReference"), children: [
      /* @__PURE__ */ jsxRuntimeExports.jsx("span", { className: "max-sm:hidden", children: "Create reference" }),
      /* @__PURE__ */ jsxRuntimeExports.jsx("span", { className: "sm:hidden", children: "Reference" })
    ] }) }),
    /* @__PURE__ */ jsxRuntimeExports.jsx(DataTable, { error: query.isError, loading, table })
  ] });
}
export {
  Component as component
};
//# sourceMappingURL=_app._organizationId._projectId.references-GEvYx9jm.js.map
