import { o as jsxRuntimeExports } from "./worker-entry-QBlaIpi2.js";
import { u as useInfiniteQuery } from "./useInfiniteQuery-BMVQvFTp.js";
import { iY as Route, a as useTRPC, cg as useQueryState, bw as parseAsIsoDateTime, f as useEventQueryNamesFilter } from "./router-CDLxJGio.js";
import { E as EventsTable } from "./index-t9sAkIvU.js";
import { e as useReadColumnVisibility } from "./data-table-toolbar-Bzh98c5K.js";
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
import "./animated-number-B4XuayBe.js";
import "./use-debounce-state-CLN3wdhP.js";
import "./index-Dt5G14fd.js";
import "./use-event-drawer-Cd1NauBD.js";
import "./key-value-grid-B1PPWLwe.js";
import "./countries-CS917BhP.js";
import "./overview-filters-buttons-DRm7D_Mc.js";
import "./properties-B42zBES-.js";
import "./last-C8qJ8M9g.js";
import "./sortable.esm-_TTqplG4.js";
import "./settings-2-eqS0AlVx.js";
import "./index-ct3Hd00P.js";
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
//# sourceMappingURL=_app._organizationId._projectId.groups_._groupId._tabs.events-CPTsUbst.js.map
