import { br as useBaseQuery, bs as QueryObserver, bt as defaultThrowOnError } from "./router-CDLxJGio.js";
function useSuspenseQuery(options, queryClient) {
  return useBaseQuery(
    {
      ...options,
      enabled: true,
      suspense: true,
      throwOnError: defaultThrowOnError,
      placeholderData: void 0
    },
    QueryObserver
  );
}
export {
  useSuspenseQuery as u
};
//# sourceMappingURL=useSuspenseQuery-BKv0zK8F.js.map
