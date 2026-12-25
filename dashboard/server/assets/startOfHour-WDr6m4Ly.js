import { bX as toDate, cB as constructFrom, en as millisecondsInHour } from "./router-CDLxJGio.js";
function addMilliseconds(date, amount) {
  const timestamp = +toDate(date);
  return constructFrom(date, timestamp + amount);
}
function addHours(date, amount) {
  return addMilliseconds(date, amount * millisecondsInHour);
}
function startOfHour(date) {
  const _date = toDate(date);
  _date.setMinutes(0, 0, 0);
  return _date;
}
export {
  addHours as a,
  startOfHour as s
};
//# sourceMappingURL=startOfHour-WDr6m4Ly.js.map
