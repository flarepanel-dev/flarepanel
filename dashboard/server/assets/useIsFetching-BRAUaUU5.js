import { a as reactExports } from "./worker-entry-QBlaIpi2.js";
import { ak as useQueryClient, fp as notifyManager } from "./router-CDLxJGio.js";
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
//# sourceMappingURL=useIsFetching-BRAUaUU5.js.map
