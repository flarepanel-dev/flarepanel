import { o as jsxRuntimeExports } from "./worker-entry-Cid0bYq6.js";
import { iV as Route, a as useTRPC, bu as useQueryStates, d8 as parseAsStringEnum, iW as DEFAULT_GROUP_MEMBER_SORT, j as useQuery, iX as GROUP_MEMBER_SORT_COLUMNS, iY as GROUP_MEMBER_SORT_ORDERS, fb as keepPreviousData } from "./router-BVwpBmB0.js";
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
const PAGE_SIZE = 50;
function isSortColumn(id) {
  return GROUP_MEMBER_SORT_COLUMNS.includes(id);
}
function Component() {
  const {
    projectId,
    groupId
  } = Route.useParams();
  const trpc = useTRPC();
  const {
    debouncedSearch
  } = useSearchQueryState();
  const {
    page
  } = useDataTablePagination(PAGE_SIZE);
  const [{
    sortBy,
    sortOrder
  }, setSort] = useQueryStates({
    sortBy: parseAsStringEnum([...GROUP_MEMBER_SORT_COLUMNS]).withDefault(DEFAULT_GROUP_MEMBER_SORT.sortBy),
    sortOrder: parseAsStringEnum([...GROUP_MEMBER_SORT_ORDERS]).withDefault(DEFAULT_GROUP_MEMBER_SORT.sortOrder)
  }, {
    clearOnDefault: true,
    history: "push"
  });
  const query = useQuery({
    ...trpc.group.listProfiles.queryOptions({
      projectId,
      groupId,
      cursor: page - 1,
      take: PAGE_SIZE,
      search: debouncedSearch || void 0,
      sortBy,
      sortOrder
    }),
    placeholderData: keepPreviousData
  });
  return /* @__PURE__ */ jsxRuntimeExports.jsx(ProfilesTable, { pageSize: PAGE_SIZE, query, sort: {
    columns: GROUP_MEMBER_SORT_COLUMNS,
    value: {
      id: sortBy,
      desc: sortOrder === "desc"
    },
    onChange: (next) => setSort(next && isSortColumn(next.id) ? {
      sortBy: next.id,
      sortOrder: next.desc ? "desc" : "asc"
    } : null)
  }, type: "profiles" });
}
export {
  Component as component
};
//# sourceMappingURL=_app._organizationId._projectId.groups_._groupId._tabs.members-DbBGrc3V.js.map
