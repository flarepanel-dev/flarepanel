import { o as jsxRuntimeExports } from "./worker-entry-QBlaIpi2.js";
import { R as ReportInterval } from "./ReportInterval-B7UTnKVt.js";
import { ck as useOverviewOptions } from "./router-CDLxJGio.js";
function OverviewInterval() {
  const { interval, setInterval, range, startDate, endDate } = useOverviewOptions();
  return /* @__PURE__ */ jsxRuntimeExports.jsx(
    ReportInterval,
    {
      chartType: "linear",
      endDate,
      interval,
      onChange: setInterval,
      range,
      startDate
    }
  );
}
export {
  OverviewInterval as O
};
//# sourceMappingURL=overview-interval-DWs-3LS7.js.map
