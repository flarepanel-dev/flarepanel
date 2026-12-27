import { o as jsxRuntimeExports } from "./worker-entry-Cid0bYq6.js";
import { bD as ReportChart } from "./router-BVwpBmB0.js";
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
//# sourceMappingURL=shortcut-DUBjn94r.js.map
