import { o as jsxRuntimeExports } from "./worker-entry-Cid0bYq6.js";
import { u as useSuspenseQuery } from "./useSuspenseQuery-lgRg8B-8.js";
import { R as ReportEditor } from "./report-editor-CYvsBYV7.js";
import { b as useReportEditorContext } from "./use-page-context-helpers-CMcxOEKS.js";
import { i3 as Route, a as useTRPC } from "./router-BVwpBmB0.js";
import "node:async_hooks";
import "node:stream";
import "node:stream/web";
import "./pencil-iqcQZ2z7.js";
import "./git-branch-BWzbSnb1.js";
import "./earth-DyiWWvD-.js";
import "./gauge-KBMzBUIJ.js";
import "./chart-bar-CA__F4gE.js";
import "./chart-area-DYIso4gC.js";
import "./ReportInterval-CTZgwVbM.js";
import "./differenceInDays-7uLv_-OM.js";
import "./useIsFetching-CLNPXXga.js";
import "./sortable.esm-BU70op4K.js";
import "./history-CYByIt_w.js";
import "./index-CIgMusxx.js";
import "./time-window-picker-CiSX__XF.js";
import "./index-DxXk7QJj.js";
import "./addDays-CeetVUlc.js";
import "./endOfMonth-CPozyjWg.js";
import "./startOfMonth-CdL-Es_r.js";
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
    reportId
  } = Route.useParams();
  const trpc = useTRPC();
  const query = useSuspenseQuery(trpc.report.get.queryOptions({
    reportId
  }));
  useReportEditorContext(query.data?.id ?? null);
  return /* @__PURE__ */ jsxRuntimeExports.jsx(ReportEditor, { report: query.data });
}
export {
  Component as component
};
//# sourceMappingURL=_app._organizationId._projectId.reports_._reportId-C7DdPvhx.js.map
