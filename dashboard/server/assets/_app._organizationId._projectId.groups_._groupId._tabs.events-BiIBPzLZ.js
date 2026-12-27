import { o as jsxRuntimeExports } from "./worker-entry-Cid0bYq6.js";
import { u as useInfiniteQuery } from "./useInfiniteQuery-B5vl2Q2C.js";
import { iZ as Route, a as useTRPC, cg as useQueryState, bw as parseAsIsoDateTime, f as useEventQueryNamesFilter } from "./router-BVwpBmB0.js";
import { E as EventsTable } from "./index-ClODHD7o.js";
import { e as useReadColumnVisibility } from "./data-table-toolbar-C4oagNfv.js";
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
import "./animated-number-BhancisF.js";
import "./use-debounce-state-BHkovy-L.js";
import "./index-CIgMusxx.js";
import "./use-event-drawer-IKyNawBk.js";
import "./key-value-grid-ZRUeOkBn.js";
import "./countries-CS917BhP.js";
import "./overview-filters-buttons-B_c6hA7u.js";
import "./properties-B42zBES-.js";
import "./last-DJ7UKEud.js";
import "./sortable.esm-BU70op4K.js";
import "./settings-2-CWECWBQM.js";
import "./index-DHgyXzPf.js";
function Component() {
  const {
    projectId,
    groupId
  } = Route.useParams();
  const trpc = useTRPC();
  const [startDate] = useQueryState("startDate", parseAsIsoDateTime);
  const [endDate] = useQueryState("endDate", parseAsIsoDateTime);
  const [eventNames] = useEventQueryNamesFilter();
  const columnVisibility = useReadColumnVisibility("events");
  const query = useInfiniteQuery(trpc.event.events.infiniteQueryOptions({
    projectId,
    groupId,
    filters: [],
    // Always scope to group only; date + event names from toolbar still apply
    startDate: startDate || void 0,
    endDate: endDate || void 0,
    events: eventNames,
    columnVisibility: columnVisibility ?? {}
  }, {
    enabled: columnVisibility !== null,
    getNextPageParam: (lastPage) => lastPage.meta.next
  }));
  return /* @__PURE__ */ jsxRuntimeExports.jsx(EventsTable, { query });
}
export {
  Component as component
};
//# sourceMappingURL=_app._organizationId._projectId.groups_._groupId._tabs.events-BiIBPzLZ.js.map
