import { o as jsxRuntimeExports } from "./worker-entry-Cid0bYq6.js";
import { R as ReportInterval } from "./ReportInterval-CTZgwVbM.js";
import { ck as useOverviewOptions } from "./router-BVwpBmB0.js";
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
//# sourceMappingURL=overview-interval-Cj3PZqeN.js.map
