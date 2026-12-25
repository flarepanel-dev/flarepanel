import { o as jsxRuntimeExports } from "./worker-entry-QBlaIpi2.js";
import { ck as useOverviewOptions } from "./router-CDLxJGio.js";
import { T as TimeWindowPicker } from "./time-window-picker-D6TNSErF.js";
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
//# sourceMappingURL=overview-range-7K2gnJed.js.map
