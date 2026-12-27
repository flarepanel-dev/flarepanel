import { o as jsxRuntimeExports } from "./worker-entry-Cid0bYq6.js";
import { ff as ColumnCreatedAt, eQ as CopyInput, hU as createActionColumn, a as useTRPC, ak as useQueryClient, b as useMutation, e3 as handleError, ar as Ut, o as DropdownMenuItem, bK as clipboard, H as pushModal, ix as DropdownMenuSeparator, hz as showConfirm, B as Button, G as Plus, e as useAppParams, j as useQuery } from "./router-BVwpBmB0.js";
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
      accessorKey: "name",
      header: "Name",
      cell: ({ row }) => {
        return /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "font-medium", children: row.original.name });
      }
    },
    {
      accessorKey: "id",
      header: "Client ID",
      cell: ({ row }) => /* @__PURE__ */ jsxRuntimeExports.jsx(CopyInput, { label: null, value: row.original.id })
    },
    {
      accessorKey: "createdAt",
      header: "Created at",
      size: ColumnCreatedAt.size,
      cell: ({ row }) => {
        const item = row.original;
        return /* @__PURE__ */ jsxRuntimeExports.jsx(ColumnCreatedAt, { children: item.createdAt });
      }
    },
    createActionColumn(({ row }) => {
      const client = row.original;
      const trpc = useTRPC();
      const queryClient = useQueryClient();
      const deletion = useMutation(
        trpc.client.remove.mutationOptions({
          onSuccess() {
            Ut("Success", {
              description: "Client revoked, incoming requests will be rejected."
            });
            queryClient.invalidateQueries(trpc.client.list.pathFilter());
          },
          onError: handleError
        })
      );
      return /* @__PURE__ */ jsxRuntimeExports.jsxs(jsxRuntimeExports.Fragment, { children: [
        /* @__PURE__ */ jsxRuntimeExports.jsx(DropdownMenuItem, { onClick: () => clipboard(client.id), children: "Copy client ID" }),
        /* @__PURE__ */ jsxRuntimeExports.jsx(
          DropdownMenuItem,
          {
            onClick: () => {
              pushModal("EditClient", client);
            },
            children: "Edit"
          }
        ),
        /* @__PURE__ */ jsxRuntimeExports.jsx(DropdownMenuSeparator, {}),
        /* @__PURE__ */ jsxRuntimeExports.jsx(
          DropdownMenuItem,
          {
            onClick: () => {
              showConfirm({
                title: "Revoke client",
                text: "Are you sure you want to revoke this client? This action cannot be undone.",
                onConfirm() {
                  deletion.mutate({
                    id: client.id
                  });
                }
              });
            },
            variant: "destructive",
            children: "Revoke"
          }
        )
      ] });
    })
  ];
  return columns;
}
const ClientsTable = ({ query }) => {
  const columns = useColumns();
  const { data, isLoading, isError } = query;
  const { table } = useTable({
    name: "clients",
    columns,
    data: data ?? [],
    loading: isLoading,
    pageSize: 50
  });
  return /* @__PURE__ */ jsxRuntimeExports.jsxs(jsxRuntimeExports.Fragment, { children: [
    /* @__PURE__ */ jsxRuntimeExports.jsx(DataTableToolbar, { table, children: /* @__PURE__ */ jsxRuntimeExports.jsx(
      Button,
      {
        icon: Plus,
        onClick: () => pushModal("AddClient"),
        responsive: true,
        children: "Create client"
      }
    ) }),
    /* @__PURE__ */ jsxRuntimeExports.jsx(DataTable, { error: isError, loading: isLoading, table })
  ] });
};
function Component() {
  const {
    projectId
  } = useAppParams();
  const trpc = useTRPC();
  const query = useQuery(trpc.client.list.queryOptions({
    projectId
  }));
  return /* @__PURE__ */ jsxRuntimeExports.jsx(ClientsTable, { query });
}
export {
  Component as component
};
//# sourceMappingURL=_app._organizationId._projectId.settings._tabs.clients-CP9bpmdd.js.map
