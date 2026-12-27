import { a as useTRPC, b as useMutation, bi as forgetOnboardingKeys } from "./router-BVwpBmB0.js";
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
//# sourceMappingURL=use-logout-DQKoaQKb.js.map
