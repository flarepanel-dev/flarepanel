import { o as jsxRuntimeExports } from "./worker-entry-Cid0bYq6.js";
import { ck as useOverviewOptions } from "./router-BVwpBmB0.js";
import { T as TimeWindowPicker } from "./time-window-picker-CiSX__XF.js";
function OverviewRange() {
  const {
    range,
    setRange,
    setStartDate,
    setEndDate,
    endDate,
    startDate,
    interval,
    setInterval
  } = useOverviewOptions();
  return /* @__PURE__ */ jsxRuntimeExports.jsx(
    TimeWindowPicker,
    {
      endDate,
      interval,
      onChange: setRange,
      onEndDateChange: setEndDate,
      onIntervalChange: setInterval,
      onStartDateChange: setStartDate,
      startDate,
      value: range
    }
  );
}
export {
  OverviewRange as O
};
//# sourceMappingURL=overview-range-D7FBQQlT.js.map
