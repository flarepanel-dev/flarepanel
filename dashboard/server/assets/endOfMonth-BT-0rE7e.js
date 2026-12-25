import { bX as toDate } from "./router-CDLxJGio.js";
function endOfMonth(date) {
  const _date = toDate(date);
  const month = _date.getMonth();
  _date.setFullYear(_date.getFullYear(), month + 1, 0);
  _date.setHours(23, 59, 59, 999);
  return _date;
}
export {
  endOfMonth as e
};
//# sourceMappingURL=endOfMonth-BT-0rE7e.js.map
