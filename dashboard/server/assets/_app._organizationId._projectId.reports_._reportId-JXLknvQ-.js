import { o as jsxRuntimeExports } from "./worker-entry-QBlaIpi2.js";
import { u as useSuspenseQuery } from "./useSuspenseQuery-BKv0zK8F.js";
import { R as ReportEditor } from "./report-editor-DlCvBn2K.js";
import { b as useReportEditorContext } from "./use-page-context-helpers-Ck0gBVDt.js";
import { i2 as Route, a as useTRPC } from "./router-CDLxJGio.js";
import "node:async_hooks";
import "node:stream";
import "node:stream/web";
import "./pencil-CB_t3vWC.js";
import "./git-branch-BiCmHNG0.js";
import "./earth-5S3V4sS4.js";
import "./gauge-CHudXv5E.js";
import "./chart-bar-D4ibdRYD.js";
import "./chart-area-BTO7EkoN.js";
import "./ReportInterval-B7UTnKVt.js";
import "./differenceInDays-D8IAuPXe.js";
import "./useIsFetching-BRAUaUU5.js";
import "./sortable.esm-_TTqplG4.js";
import "./history-C69WzDWa.js";
import "./index-Dt5G14fd.js";
import "./time-window-picker-D6TNSErF.js";
import "./index-DxXk7QJj.js";
import "./addDays-CUBiCtNK.js";
import "./endOfMonth-BT-0rE7e.js";
import "./startOfMonth--LGCXNGY.js";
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
//# sourceMappingURL=_app._organizationId._projectId.reports_._reportId-JXLknvQ-.js.map
