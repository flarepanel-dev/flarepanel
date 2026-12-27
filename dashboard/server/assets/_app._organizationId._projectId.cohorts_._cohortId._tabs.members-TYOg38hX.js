import { o as jsxRuntimeExports } from "./worker-entry-Cid0bYq6.js";
import { i_ as Route, a as useTRPC, j as useQuery, fb as keepPreviousData } from "./router-BVwpBmB0.js";
import { P as ProfilesTable } from "./index-BR8Vf8TW.js";
import { u as useSearchQueryState, d as useDataTablePagination } from "./data-table-toolbar-C4oagNfv.js";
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
//# sourceMappingURL=_app._organizationId._projectId.cohorts_._cohortId._tabs.members-TYOg38hX.js.map
