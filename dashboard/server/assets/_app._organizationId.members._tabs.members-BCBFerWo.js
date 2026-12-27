import { o as jsxRuntimeExports } from "./worker-entry-Cid0bYq6.js";
import { ff as ColumnCreatedAt, M as Badge, hU as createActionColumn, ak as useQueryClient, a as useTRPC, b as useMutation, ar as Ut, o as DropdownMenuItem, H as pushModal, e as useAppParams, j as useQuery } from "./router-BVwpBmB0.js";
import { D as DataTable } from "./data-table-B7hwLjaa.js";
import { b as DataTableToolbar } from "./data-table-toolbar-C4oagNfv.js";
import { u as useTable } from "./use-table-jxPiYHt_.js";
import "node:async_hooks";
import "node:stream";
import "node:stream/web";
import "./pick-D0DuVvYG.js";
import "fs";
import "util";
import "stream";
import "zlib";
import "assert";
import "buffer";
import "./demo-share-DJyr_-8h.js";
import "./table-DoTJhf78.js";
import "./pagination-B7ufgSuD.js";
import "./useIsFetching-CLNPXXga.js";
import "./sortable.esm-BU70op4K.js";
import "./settings-2-CWECWBQM.js";
import "./index-DHgyXzPf.js";
function useColumns() {
  const columns = [
    {
      accessorKey: "user",
      header: "Name",
      cell: ({ row }) => {
        const user = row.original.user;
        if (!user) {
          return null;
        }
        return [user.firstName, user.lastName].filter(Boolean).join(" ");
      },
      meta: {
        label: "Name"
      }
    },
    {
      accessorKey: "email",
      header: "Email",
      cell: ({ row }) => {
        const user = row.original.user;
        if (!user) {
          return null;
        }
        return /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "font-medium", children: user.email });
      },
      meta: {
        label: "Email",
        placeholder: "Search email",
        variant: "text"
      }
    },
    {
      accessorKey: "role",
      header: "Role",
      cell: ({ row }) => {
        const role = row.original.role;
        return /* @__PURE__ */ jsxRuntimeExports.jsx(Badge, { variant: "outline", children: role });
      },
      meta: {
        label: "Role"
      }
    },
    {
      accessorKey: "createdAt",
      header: "Created",
      size: ColumnCreatedAt.size,
      cell: ({ row }) => {
        const item = row.original;
        return /* @__PURE__ */ jsxRuntimeExports.jsx(ColumnCreatedAt, { children: item.createdAt });
      },
      meta: {
        label: "Created"
      }
    },
    {
      accessorKey: "projects",
      header: "Access",
      cell: ({ row }) => {
        if (row.original.projectScope === "all") {
          return /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "text-muted-foreground", children: "All projects" });
        }
        if (row.original.projects.length === 0) {
          return /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "text-muted-foreground", children: "No projects" });
        }
        return /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "row flex-wrap gap-2", children: row.original.projects.map((item) => /* @__PURE__ */ jsxRuntimeExports.jsxs(Badge, { variant: "outline", children: [
          item.projectId,
          item.level === "read" || row.original.role === "viewer" ? " (read-only)" : ""
        ] }, item.projectId)) });
      },
      meta: {
        label: "Access"
      }
    },
    createActionColumn(({ row }) => {
      const queryClient = useQueryClient();
      const trpc = useTRPC();
      const revoke = useMutation(
        trpc.organization.removeMember.mutationOptions({
          onSuccess() {
            Ut.success(
              `${row.original.user?.firstName} has been removed from the organization`
            );
            queryClient.invalidateQueries(
              trpc.organization.members.pathFilter()
            );
          },
          onError() {
            Ut.error(
              `Failed to remove ${row.original.user?.firstName} from the organization`
            );
          }
        })
      );
      const canEditAccess = row.original.role !== "owner";
      return /* @__PURE__ */ jsxRuntimeExports.jsxs(jsxRuntimeExports.Fragment, { children: [
        canEditAccess && /* @__PURE__ */ jsxRuntimeExports.jsx(
          DropdownMenuItem,
          {
            onClick: () => {
              pushModal("EditMember", row.original);
            },
            children: "Edit access"
          }
        ),
        /* @__PURE__ */ jsxRuntimeExports.jsx(
          DropdownMenuItem,
          {
            className: "text-destructive",
            disabled: row.original.role === "owner",
            onClick: () => {
              revoke.mutate({
                organizationId: row.original.organizationId,
                userId: row.original.userId,
                id: row.original.id
              });
            },
            children: "Remove member"
          }
        )
      ] });
    })
  ];
  return columns;
}
const MembersTable = ({ query }) => {
  const columns = useColumns();
  const { data, isLoading, isError } = query;
  const { table } = useTable({
    name: "members",
    columns,
    data: data ?? [],
    loading: isLoading,
    pageSize: 50
  });
  return /* @__PURE__ */ jsxRuntimeExports.jsxs(jsxRuntimeExports.Fragment, { children: [
    /* @__PURE__ */ jsxRuntimeExports.jsx(DataTableToolbar, { table }),
    /* @__PURE__ */ jsxRuntimeExports.jsx(DataTable, { error: isError, loading: isLoading, table })
  ] });
};
function Component() {
  const {
    organizationId
  } = useAppParams();
  const trpc = useTRPC();
  const query = useQuery(trpc.organization.members.queryOptions({
    organizationId
  }));
  return /* @__PURE__ */ jsxRuntimeExports.jsx(MembersTable, { query });
}
export {
  Component as component
};
//# sourceMappingURL=_app._organizationId.members._tabs.members-BCBFerWo.js.map
