import { o as jsxRuntimeExports } from "./worker-entry-QBlaIpi2.js";
import { bD as ReportChart } from "./router-CDLxJGio.js";
const ReportChartShortcut = ({
  projectId,
  range = "7d",
  startDate,
  endDate,
  previous = false,
  chartType = "linear",
  interval = "day",
  series,
  breakdowns,
  lineType = "monotone",
  reportOptions,
  options
}) => {
  return /* @__PURE__ */ jsxRuntimeExports.jsx(
    ReportChart,
    {
      options: options ?? {},
      report: {
        projectId,
        range,
        startDate,
        endDate,
        breakdowns: breakdowns ?? [],
        previous,
        chartType,
        interval,
        series,
        lineType,
        metric: "sum",
        options: reportOptions
      }
    }
  );
};
export {
  ReportChartShortcut as R
};
//# sourceMappingURL=shortcut-1W0MPlLi.js.map
