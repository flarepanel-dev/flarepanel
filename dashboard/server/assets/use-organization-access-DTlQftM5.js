import { a as useTRPC, j as useQuery, b2 as isOrganizationAdminRole } from "./router-CDLxJGio.js";
function useOrganizationAccess(organizationId) {
  const trpc = useTRPC();
  const { data } = useQuery({
    ...trpc.organization.myAccess.queryOptions({
      organizationId: organizationId ?? ""
    }),
    enabled: !!organizationId
  });
  return {
    role: data?.role ?? null,
    isAdmin: !!data && isOrganizationAdminRole(data.role)
  };
}
export {
  useOrganizationAccess as u
};
//# sourceMappingURL=use-organization-access-DTlQftM5.js.map
