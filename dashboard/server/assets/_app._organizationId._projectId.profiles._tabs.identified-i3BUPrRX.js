import { o as jsxRuntimeExports } from "./worker-entry-QBlaIpi2.js";
import { iy as Route, a as useTRPC, dZ as useTableFilters, j as useQuery, fa as keepPreviousData } from "./router-CDLxJGio.js";
import { P as ProfilesTable } from "./index-DA1-wpP5.js";
import { d as useDataTablePagination, u as useSearchQueryState } from "./data-table-toolbar-Bzh98c5K.js";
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
import "./TableFilterPills-DFJDnb3N.js";
import "./properties-B42zBES-.js";
import "./data-table-BUJTS2sG.js";
import "./table-fHlLW5kV.js";
import "./pagination-DKd56Q7K.js";
import "./useIsFetching-BRAUaUU5.js";
import "./are-props-equal-BC316efX.js";
import "./sortable.esm-_TTqplG4.js";
import "./settings-2-eqS0AlVx.js";
import "./index-ct3Hd00P.js";
function Component() {
  const {
    projectId
  } = Route.useParams();
  const trpc = useTRPC();
  const {
    page
  } = useDataTablePagination(50);
  const {
    debouncedSearch
  } = useSearchQueryState();
  const [filters] = useTableFilters("f");
  const query = useQuery(trpc.profile.list.queryOptions({
    cursor: page - 1,
    projectId,
    take: 50,
    search: debouncedSearch,
    isExternal: true,
    filters
  }, {
    placeholderData: keepPreviousData
  }));
  return /* @__PURE__ */ jsxRuntimeExports.jsx(ProfilesTable, { query, type: "profiles" });
}
export {
  Component as component
};
//# sourceMappingURL=_app._organizationId._projectId.profiles._tabs.identified-i3BUPrRX.js.map
