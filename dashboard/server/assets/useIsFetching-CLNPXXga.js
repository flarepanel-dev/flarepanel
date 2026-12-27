import { a as reactExports } from "./worker-entry-Cid0bYq6.js";
import { ak as useQueryClient, fq as notifyManager } from "./router-BVwpBmB0.js";
function useIsFetching(filters, queryClient) {
  const client = useQueryClient();
  const queryCache = client.getQueryCache();
  return reactExports.useSyncExternalStore(
    reactExports.useCallback(
      (onStoreChange) => queryCache.subscribe(notifyManager.batchCalls(onStoreChange)),
      [queryCache]
    ),
    () => client.isFetching(filters),
    () => client.isFetching(filters)
  );
}
export {
  useIsFetching as u
};
//# sourceMappingURL=useIsFetching-CLNPXXga.js.map
