import { iu as zChartEvent, d_ as zChartEventFilter } from "./router-CDLxJGio.js";
import { g as array, l as literal, o as object, h as boolean, s as string, j as _null, d as _enum, i as discriminatedUnion } from "./pick-D0DuVvYG.js";
const zProjectType = _enum(["website", "app", "backend"]);
object({
  name: string().min(1),
  domain: string().url().or(literal("")).or(_null()).optional(),
  cors: array(string()).default([]),
  crossDomain: boolean().optional().default(false),
  types: array(zProjectType).optional().default([])
});
object({
  name: string().min(1).optional(),
  domain: string().url().or(literal("")).or(_null()).optional(),
  cors: array(string()).optional(),
  crossDomain: boolean().optional(),
  allowUnsafeRevenueTracking: boolean().optional(),
  aiStoreContent: boolean().optional()
});
const zProjectFilterIp = object({
  type: literal("ip"),
  ip: string()
});
const zProjectFilterProfileId = object({
  type: literal("profile_id"),
  profileId: string()
});
function isUnfilledFilter(filter) {
  if (filter.operator === "isNull" || filter.operator === "isNotNull") {
    return false;
  }
  return filter.value.length === 0 || filter.value.some((value) => value === null || String(value).trim() === "");
}
const zProjectEventFilter = zChartEventFilter.superRefine((filter, ctx) => {
  if (isUnfilledFilter(filter)) {
    ctx.addIssue({
      code: "custom",
      message: `Enter a value for the "${filter.name}" filter, or remove it`
    });
  }
});
const zProjectFilterEvent = zChartEvent.extend({
  type: literal("event"),
  filters: array(zProjectEventFilter).default([])
});
const zProjectFilters = discriminatedUnion("type", [
  zProjectFilterIp,
  zProjectFilterProfileId,
  zProjectFilterEvent
]);
const zProject = object({
  id: string(),
  name: string().min(1),
  filters: array(zProjectFilters).default([]),
  domain: string().url().or(literal("").or(_null())),
  cors: array(string()).default([]),
  crossDomain: boolean().default(false),
  allowUnsafeRevenueTracking: boolean().default(false),
  aiStoreContent: boolean().default(true)
});
object({
  id: string(),
  name: string().min(1).optional(),
  filters: array(zProjectFilters).optional(),
  domain: string().url().or(literal("").or(_null())).optional(),
  cors: array(string()).optional(),
  crossDomain: boolean().optional(),
  allowUnsafeRevenueTracking: boolean().optional(),
  aiStoreContent: boolean().optional()
});
export {
  zProject as a,
  isUnfilledFilter as i,
  zProjectFilterEvent as z
};
//# sourceMappingURL=project.constants-CrkYoFZq.js.map
