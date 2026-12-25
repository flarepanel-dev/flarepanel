import { a as reactExports, o as jsxRuntimeExports } from "./worker-entry-QBlaIpi2.js";
import { e as useAppParams, a as useTRPC, I as useAppContext, j as useQuery, e7 as Combobox } from "./router-CDLxJGio.js";
import { I as InstallGuide } from "./install-guide-BKRGx1ID.js";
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
import "./syntax-DkNWtvwV.js";
import "./funnel-tracking-BrudDNij.js";
function Component() {
  const {
    projectId
  } = useAppParams();
  const trpc = useTRPC();
  const {
    apiUrl,
    isSelfHosted
  } = useAppContext();
  const {
    data: project
  } = useQuery(trpc.project.getProjectWithClients.queryOptions({
    projectId
  }));
  const [selectedClientId, setSelectedClientId] = reactExports.useState(null);
  const clients = (project?.clients ?? []).filter((candidate) => candidate.type !== "read");
  const client = clients.find((candidate) => candidate.id === selectedClientId) ?? clients[0];
  if (!(project && client)) {
    return null;
  }
  return /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "col gap-6", children: [
    clients.length > 1 && /* @__PURE__ */ jsxRuntimeExports.jsx(Combobox, { items: clients.map((candidate) => ({
      value: candidate.id,
      label: candidate.name
    })), onChange: setSelectedClientId, placeholder: "Select client", searchable: true, value: client.id }),
    /* @__PURE__ */ jsxRuntimeExports.jsx(InstallGuide, { context: {
      clientId: client.id,
      // Secrets are stored hashed; after creation only the snippet
      // placeholder remains.
      clientSecret: null,
      apiUrl: isSelfHosted ? apiUrl : null
    }, defaultMethod: "manual", projectId: project.id, projectName: project.name, projectTypes: project.types })
  ] });
}
export {
  Component as component
};
//# sourceMappingURL=_app._organizationId._projectId.settings._tabs.tracking-sIVdDvCw.js.map
