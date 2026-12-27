import { br as useBaseQuery, bs as QueryObserver, bt as defaultThrowOnError } from "./router-BVwpBmB0.js";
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
//# sourceMappingURL=useSuspenseQuery-lgRg8B-8.js.map
