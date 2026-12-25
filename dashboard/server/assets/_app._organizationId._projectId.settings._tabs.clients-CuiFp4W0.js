import { o as jsxRuntimeExports } from "./worker-entry-QBlaIpi2.js";
import { fe as ColumnCreatedAt, eP as CopyInput, hT as createActionColumn, a as useTRPC, ak as useQueryClient, b as useMutation, e2 as handleError, ar as Ut, o as DropdownMenuItem, bK as clipboard, H as pushModal, iw as DropdownMenuSeparator, hy as showConfirm, B as Button, G as Plus, e as useAppParams, j as useQuery } from "./router-CDLxJGio.js";
import { D as DataTable } from "./data-table-BUJTS2sG.js";
import { b as DataTableToolbar } from "./data-table-toolbar-Bzh98c5K.js";
import { u as useTable } from "./use-table-vghcemHi.js";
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
import "./table-fHlLW5kV.js";
import "./pagination-DKd56Q7K.js";
import "./useIsFetching-BRAUaUU5.js";
import "./sortable.esm-_TTqplG4.js";
import "./settings-2-eqS0AlVx.js";
import "./index-ct3Hd00P.js";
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
//# sourceMappingURL=_app._organizationId._projectId.settings._tabs.clients-CuiFp4W0.js.map
