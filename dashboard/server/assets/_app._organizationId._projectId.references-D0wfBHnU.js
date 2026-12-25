import { o as jsxRuntimeExports } from "./worker-entry-QBlaIpi2.js";
import { gI as Route, a as useTRPC, j as useQuery, fa as keepPreviousData, B as Button, G as Plus, H as pushModal, gJ as columnDefs } from "./router-CDLxJGio.js";
import { P as PageContainer } from "./page-container-Dw_559J_.js";
import { P as PageHeader } from "./page-header-BDpINkb6.js";
import { D as DataTable } from "./data-table-BUJTS2sG.js";
import { b as DataTableToolbar } from "./data-table-toolbar-Bzh98c5K.js";
import { u as useTable } from "./use-table-vghcemHi.js";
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
import "./table-fHlLW5kV.js";
import "./pagination-DKd56Q7K.js";
import "./useIsFetching-BRAUaUU5.js";
import "./sortable.esm-_TTqplG4.js";
import "./settings-2-eqS0AlVx.js";
import "./index-ct3Hd00P.js";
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
//# sourceMappingURL=_app._organizationId._projectId.references-D0wfBHnU.js.map
