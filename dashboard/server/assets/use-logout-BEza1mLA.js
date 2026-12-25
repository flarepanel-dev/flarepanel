import { a as useTRPC, b as useMutation, bi as forgetOnboardingKeys } from "./router-CDLxJGio.js";
function useLogout() {
  const trpc = useTRPC();
  const signOut = useMutation(
    trpc.auth.signOut.mutationOptions({
      onSuccess() {
        forgetOnboardingKeys();
        window.location.href = "/";
      }
    })
  );
  return signOut;
}
export {
  useLogout as u
};
//# sourceMappingURL=use-logout-BEza1mLA.js.map
