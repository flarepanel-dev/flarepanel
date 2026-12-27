import { o as jsxRuntimeExports } from "./worker-entry-Cid0bYq6.js";
import { iz as Route, a as useTRPC, dZ as useTableFilters, j as useQuery, fb as keepPreviousData } from "./router-BVwpBmB0.js";
import { P as ProfilesTable } from "./index-BR8Vf8TW.js";
import { d as useDataTablePagination, u as useSearchQueryState } from "./data-table-toolbar-C4oagNfv.js";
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
import "./TableFilterPills-DvM78RXG.js";
import "./properties-B42zBES-.js";
import "./data-table-B7hwLjaa.js";
import "./table-DoTJhf78.js";
import "./pagination-B7ufgSuD.js";
import "./useIsFetching-CLNPXXga.js";
import "./are-props-equal-CRC4wt_6.js";
import "./sortable.esm-BU70op4K.js";
import "./settings-2-CWECWBQM.js";
import "./index-DHgyXzPf.js";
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
//# sourceMappingURL=_app._organizationId._projectId.profiles._tabs.identified-Cht18KX2.js.map
