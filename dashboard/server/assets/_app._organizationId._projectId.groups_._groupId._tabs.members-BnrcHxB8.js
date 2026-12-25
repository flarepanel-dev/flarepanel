import { o as jsxRuntimeExports } from "./worker-entry-QBlaIpi2.js";
import { iU as Route, a as useTRPC, bu as useQueryStates, d8 as parseAsStringEnum, iV as DEFAULT_GROUP_MEMBER_SORT, j as useQuery, iW as GROUP_MEMBER_SORT_COLUMNS, iX as GROUP_MEMBER_SORT_ORDERS, fa as keepPreviousData } from "./router-CDLxJGio.js";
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
//# sourceMappingURL=_app._organizationId._projectId.groups_._groupId._tabs.members-BnrcHxB8.js.map
