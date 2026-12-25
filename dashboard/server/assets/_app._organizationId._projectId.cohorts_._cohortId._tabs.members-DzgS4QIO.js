import { o as jsxRuntimeExports } from "./worker-entry-QBlaIpi2.js";
import { iZ as Route, a as useTRPC, j as useQuery, fa as keepPreviousData } from "./router-CDLxJGio.js";
import { P as ProfilesTable } from "./index-DA1-wpP5.js";
import { u as useSearchQueryState, d as useDataTablePagination } from "./data-table-toolbar-Bzh98c5K.js";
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
    projectId,
    cohortId
  } = Route.useParams();
  const trpc = useTRPC();
  const {
    debouncedSearch
  } = useSearchQueryState();
  const {
    page
  } = useDataTablePagination(50);
  const query = useQuery({
    ...trpc.cohort.listProfiles.queryOptions({
      projectId,
      cohortId,
      cursor: page - 1,
      take: 50,
      search: debouncedSearch || void 0
    }),
    placeholderData: keepPreviousData
  });
  return /* @__PURE__ */ jsxRuntimeExports.jsx(ProfilesTable, { pageSize: 50, query, type: "profiles" });
}
export {
  Component as component
};
//# sourceMappingURL=_app._organizationId._projectId.cohorts_._cohortId._tabs.members-DzgS4QIO.js.map
