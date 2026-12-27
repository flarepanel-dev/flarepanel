import { o as jsxRuntimeExports } from "./worker-entry-Cid0bYq6.js";
import { u as useInfiniteQuery } from "./useInfiniteQuery-B5vl2Q2C.js";
import { S as SessionsTable } from "./index-B6WoGkj4.js";
import { u as useSearchQueryState } from "./data-table-toolbar-C4oagNfv.js";
import { iT as Route, a as useTRPC } from "./router-BVwpBmB0.js";
import "node:async_hooks";
import "node:stream";
import "node:stream/web";
import "./index-DHgyXzPf.js";
import "./TableFilterPills-DvM78RXG.js";
import "./properties-B42zBES-.js";
import "./last-DJ7UKEud.js";
import "./rotate-cw-Db6Xz6-q.js";
import "./sortable.esm-BU70op4K.js";
import "./settings-2-CWECWBQM.js";
import "./pick-D0DuVvYG.js";
import "fs";
import "util";
import "stream";
import "zlib";
import "assert";
import "buffer";
import "./demo-share-DJyr_-8h.js";
function Component() {
  const {
    projectId,
    profileId
  } = Route.useParams();
  const trpc = useTRPC();
  const {
    debouncedSearch
  } = useSearchQueryState();
  const query = useInfiniteQuery(trpc.session.list.infiniteQueryOptions({
    projectId,
    profileId,
    take: 50,
    search: debouncedSearch
  }, {
    getNextPageParam: (lastPage) => lastPage.meta.next
  }));
  return /* @__PURE__ */ jsxRuntimeExports.jsx(SessionsTable, { query });
}
export {
  Component as component
};
//# sourceMappingURL=_app._organizationId._projectId.profiles._profileId._tabs.sessions-BNxBOshW.js.map
