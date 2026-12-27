import { bX as toDate, cB as constructFrom, eo as millisecondsInHour } from "./router-BVwpBmB0.js";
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
//# sourceMappingURL=startOfHour-DQm7rT7W.js.map
