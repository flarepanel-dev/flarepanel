import { o as jsxRuntimeExports } from "./worker-entry-QBlaIpi2.js";
import { u as useInfiniteQuery } from "./useInfiniteQuery-BMVQvFTp.js";
import { S as SessionsTable } from "./index-DoqS9IpN.js";
import { u as useSearchQueryState } from "./data-table-toolbar-Bzh98c5K.js";
import { iS as Route, a as useTRPC } from "./router-CDLxJGio.js";
import "node:async_hooks";
import "node:stream";
import "node:stream/web";
import "./index-ct3Hd00P.js";
import "./TableFilterPills-DFJDnb3N.js";
import "./properties-B42zBES-.js";
import "./last-C8qJ8M9g.js";
import "./rotate-cw-Bdyg97-8.js";
import "./sortable.esm-_TTqplG4.js";
import "./settings-2-eqS0AlVx.js";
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
//# sourceMappingURL=_app._organizationId._projectId.profiles._profileId._tabs.sessions-DZFjAN4z.js.map
