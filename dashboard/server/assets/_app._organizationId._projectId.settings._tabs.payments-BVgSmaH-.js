import { o as jsxRuntimeExports, a as reactExports } from "./worker-entry-QBlaIpi2.js";
import { R as ChevronDown, K as CreditCard, M as Badge, ek as ExternalLink, a as useTRPC, ak as useQueryClient, e as useAppParams, b as useMutation, e2 as handleError, ar as Ut, er as LoaderCircle, hO as formatTimeAgoOrDateTime, bA as TriangleAlert, hH as Info, B as Button, hA as RefreshCw, hy as showConfirm, A as Link, dQ as ArrowRight, ce as Label, aQ as Input, j as useQuery, be as Skeleton } from "./router-CDLxJGio.js";
import { o as object, s as string, d as _enum } from "./pick-D0DuVvYG.js";
import { S as Syntax } from "./syntax-DkNWtvwV.js";
import "node:async_hooks";
import "node:stream";
import "node:stream/web";
import "fs";
import "util";
import "stream";
import "zlib";
import "assert";
import "buffer";
import "./demo-share-DJyr_-8h.js";
const PAYMENT_PROVIDERS = ["polar"];
const PAYMENT_METADATA_KEYS = {
  sessionId: "flarepanel_session_id"
};
const TOKEN = /^[A-Za-z0-9._-]{20,512}$/;
const zPaymentProvider = _enum(PAYMENT_PROVIDERS);
const zPaymentConnectInput = object({
  projectId: string(),
  provider: zPaymentProvider,
  token: string().trim().regex(TOKEN, "That does not look like an access token.")
});
object({
  projectId: string(),
  provider: zPaymentProvider
});
const PAYMENTS_DOCS_URL = "https://docs.flarepanel.dev/tracking/payments";
const NUMBER = new Intl.NumberFormat("en");
const STATUS_TEXT = {
  success: "Up to date",
  error: "Failed, tries again within the hour",
  auth_error: "Needs a new token",
  rate_limited: "Waiting for Polar’s rate limit"
};
function paymentSyncSummary(connection) {
  const status = connection.lastSyncStatus;
  if (!status) {
    return { text: "First sync is running", tone: "muted" };
  }
  return {
    text: STATUS_TEXT[status],
    tone: status === "success" || status === "rate_limited" ? "muted" : "error"
  };
}
function matchedPaymentsText(connection) {
  const { matchedCount, paymentCount } = connection;
  if (paymentCount === 0) {
    return "–";
  }
  const share = Math.round(matchedCount / paymentCount * 100);
  return `${NUMBER.format(matchedCount)} of ${NUMBER.format(paymentCount)} (${share}%)`;
}
function needsMatchGuide(connection) {
  return connection.matchedCount * 2 < Math.max(connection.paymentCount, 1);
}
function paymentNotices(connection) {
  const notices = [];
  const currency = connection.currency?.toUpperCase();
  if (!connection.refundsReadable) {
    notices.push(
      "Refunds are not subtracted: this token cannot read them. Use a token that also has the refunds:read scope."
    );
  }
  if (connection.otherCurrencyCount > 0) {
    notices.push(
      `Only ${currency} payments are counted. The last sync left out ${NUMBER.format(connection.otherCurrencyCount)} in other currencies.`
    );
  }
  if (currency && currency !== "USD") {
    notices.push(
      `Your payments are in ${currency}. The dashboard shows them with a $ sign, without converting them.`
    );
  }
  return notices;
}
const CODE = `// In the browser: send this with your checkout request
const sessionId = op.getSessionId();

// On your server: pass it to Polar
await polar.checkouts.create({
  products: [productId],
  metadata: { ${PAYMENT_METADATA_KEYS.sessionId}: sessionId },
});`;
function PaymentMatchGuide({
  connection
}) {
  return /* @__PURE__ */ jsxRuntimeExports.jsxs(
    "details",
    {
      className: "card group overflow-hidden",
      open: needsMatchGuide(connection),
      children: [
        /* @__PURE__ */ jsxRuntimeExports.jsxs("summary", { className: "flex cursor-pointer list-none items-center justify-between gap-2 px-4 py-3 font-medium text-sm", children: [
          "Show the source of every payment",
          /* @__PURE__ */ jsxRuntimeExports.jsx(ChevronDown, { className: "size-4 text-muted-foreground transition-transform group-open:rotate-180 motion-reduce:transition-none" })
        ] }),
        /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "space-y-3 border-t p-4 text-sm", children: [
          /* @__PURE__ */ jsxRuntimeExports.jsx("p", { className: "text-muted-foreground", children: "Pass the visitor’s session ID into the checkout. New payments then go to the source that brought the customer." }),
          /* @__PURE__ */ jsxRuntimeExports.jsx(Syntax, { code: CODE, wrapLines: true }),
          /* @__PURE__ */ jsxRuntimeExports.jsx("p", { className: "text-muted-foreground text-xs", children: "Payments made before this change keep their source. Without the ID, FlarePanel looks for a visitor you identified with the same customer ID or email." })
        ] })
      ]
    }
  );
}
const POLAR_URL = "https://polar.sh/dashboard";
const SYNC_POLL_MS = 2e3;
const SYNC_WAIT_MAX_MS = 6e4;
const PROVIDER = "polar";
function PolarConnectCard({
  projectId,
  connection
}) {
  const [editing, setEditing] = reactExports.useState(false);
  return /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "max-w-screen-md space-y-4", children: [
    /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "card overflow-hidden", children: [
      /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "flex items-center justify-between gap-2 border-b px-4 py-3", children: [
        /* @__PURE__ */ jsxRuntimeExports.jsxs("h3", { className: "flex items-center gap-2 font-medium text-sm", children: [
          /* @__PURE__ */ jsxRuntimeExports.jsx(CreditCard, { className: "size-4 text-muted-foreground" }),
          "Polar",
          connection && /* @__PURE__ */ jsxRuntimeExports.jsx(Badge, { variant: "success", children: "Connected" })
        ] }),
        /* @__PURE__ */ jsxRuntimeExports.jsxs(
          "a",
          {
            className: "flex items-center gap-1 text-muted-foreground text-xs hover:text-foreground",
            href: PAYMENTS_DOCS_URL,
            rel: "noopener noreferrer",
            target: "_blank",
            children: [
              "How it works",
              /* @__PURE__ */ jsxRuntimeExports.jsx(ExternalLink, { className: "size-3" })
            ]
          }
        )
      ] }),
      /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "p-4", children: connection && !editing ? /* @__PURE__ */ jsxRuntimeExports.jsx(
        ConnectedView,
        {
          connection,
          onEdit: () => setEditing(true),
          projectId
        }
      ) : /* @__PURE__ */ jsxRuntimeExports.jsx(
        ConnectForm,
        {
          onCancel: connection ? () => setEditing(false) : void 0,
          onDone: () => setEditing(false),
          projectId
        }
      ) })
    ] }),
    connection && !editing && /* @__PURE__ */ jsxRuntimeExports.jsx(PaymentMatchGuide, { connection })
  ] });
}
function ConnectedView({
  projectId,
  connection,
  onEdit
}) {
  const trpc = useTRPC();
  const queryClient = useQueryClient();
  const { organizationId } = useAppParams();
  const syncedAt = connection.lastSyncedAt ? new Date(connection.lastSyncedAt).getTime() : 0;
  const [waitingSince, setWaitingSince] = reactExports.useState(null);
  const waiting = !connection.lastSyncedAt || waitingSince !== null && syncedAt <= waitingSince;
  const refresh = () => queryClient.invalidateQueries(
    trpc.paymentConnections.getSetup.pathFilter()
  );
  reactExports.useEffect(() => {
    if (!waiting) {
      setWaitingSince(null);
      return;
    }
    const filter = trpc.paymentConnections.getSetup.pathFilter();
    const poll = setInterval(
      () => queryClient.invalidateQueries(filter),
      SYNC_POLL_MS
    );
    const stop = setTimeout(() => {
      clearInterval(poll);
      setWaitingSince(null);
    }, SYNC_WAIT_MAX_MS);
    return () => {
      clearInterval(poll);
      clearTimeout(stop);
    };
  }, [waiting, queryClient, trpc]);
  const syncNow = useMutation(
    trpc.paymentConnections.syncNow.mutationOptions({
      onMutate: () => setWaitingSince(syncedAt),
      onError(error) {
        setWaitingSince(null);
        handleError(error);
      }
    })
  );
  const disconnect = useMutation(
    trpc.paymentConnections.disconnect.mutationOptions({
      onSuccess() {
        Ut.success("Polar disconnected", {
          description: "Payments already recorded stay. Delete the token in Polar too."
        });
        refresh();
      },
      onError: handleError
    })
  );
  const summary = paymentSyncSummary(connection);
  return /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "space-y-3 text-sm", children: [
    /* @__PURE__ */ jsxRuntimeExports.jsxs("dl", { className: "grid grid-cols-[auto_1fr] gap-x-6 gap-y-1.5", children: [
      /* @__PURE__ */ jsxRuntimeExports.jsx("dt", { className: "text-muted-foreground", children: "Payments" }),
      /* @__PURE__ */ jsxRuntimeExports.jsx("dd", { className: "tabular-nums", children: connection.lastSyncedAt ? connection.paymentCount : "–" }),
      /* @__PURE__ */ jsxRuntimeExports.jsx("dt", { className: "text-muted-foreground", children: "Source known" }),
      /* @__PURE__ */ jsxRuntimeExports.jsx("dd", { className: "tabular-nums", children: matchedPaymentsText(connection) }),
      /* @__PURE__ */ jsxRuntimeExports.jsx("dt", { className: "text-muted-foreground", children: "Token" }),
      /* @__PURE__ */ jsxRuntimeExports.jsxs("dd", { className: "tabular-nums", children: [
        "····",
        connection.tokenHint
      ] }),
      /* @__PURE__ */ jsxRuntimeExports.jsx("dt", { className: "text-muted-foreground", children: "Last sync" }),
      /* @__PURE__ */ jsxRuntimeExports.jsx("dd", { "aria-live": "polite", children: waiting ? /* @__PURE__ */ jsxRuntimeExports.jsxs("span", { className: "flex items-center gap-1.5", children: [
        /* @__PURE__ */ jsxRuntimeExports.jsx(LoaderCircle, { className: "size-3.5 animate-spin text-muted-foreground" }),
        connection.lastSyncedAt ? "Checking for new payments" : "Reading the last 12 months"
      ] }) : /* @__PURE__ */ jsxRuntimeExports.jsxs(jsxRuntimeExports.Fragment, { children: [
        connection.lastSyncedAt && `${formatTimeAgoOrDateTime(new Date(connection.lastSyncedAt))} · `,
        /* @__PURE__ */ jsxRuntimeExports.jsx(
          "span",
          {
            className: summary.tone === "error" ? "text-destructive" : void 0,
            children: summary.text
          }
        )
      ] }) })
    ] }),
    connection.lastSyncError && /* @__PURE__ */ jsxRuntimeExports.jsxs("p", { className: "flex items-start gap-2 rounded-md border border-destructive/40 bg-destructive/5 p-2 text-xs", children: [
      /* @__PURE__ */ jsxRuntimeExports.jsx(TriangleAlert, { className: "mt-0.5 size-3.5 shrink-0 text-destructive" }),
      /* @__PURE__ */ jsxRuntimeExports.jsx("span", { className: "break-words", children: connection.lastSyncError })
    ] }),
    paymentNotices(connection).map((notice) => /* @__PURE__ */ jsxRuntimeExports.jsxs(
      "p",
      {
        className: "flex items-start gap-2 rounded-md border p-2 text-muted-foreground text-xs",
        children: [
          /* @__PURE__ */ jsxRuntimeExports.jsx(Info, { className: "mt-0.5 size-3.5 shrink-0" }),
          /* @__PURE__ */ jsxRuntimeExports.jsx("span", { children: notice })
        ]
      },
      notice
    )),
    /* @__PURE__ */ jsxRuntimeExports.jsxs("p", { className: "text-muted-foreground text-xs", children: [
      "Synced every hour. Amounts are after discounts and before tax. If your code also calls ",
      /* @__PURE__ */ jsxRuntimeExports.jsx("code", { children: "op.revenue()" }),
      " for these payments, remove it, or they count twice."
    ] }),
    /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "flex flex-wrap items-center gap-2", children: [
      /* @__PURE__ */ jsxRuntimeExports.jsx(
        Button,
        {
          disabled: waiting,
          icon: RefreshCw,
          onClick: () => syncNow.mutate({ projectId, provider: PROVIDER }),
          size: "sm",
          variant: "outline",
          children: "Sync now"
        }
      ),
      /* @__PURE__ */ jsxRuntimeExports.jsx(Button, { onClick: onEdit, size: "sm", variant: "outline", children: "Change token" }),
      /* @__PURE__ */ jsxRuntimeExports.jsx(
        Button,
        {
          loading: disconnect.isPending,
          onClick: () => showConfirm({
            title: "Disconnect Polar?",
            text: "New payments stop coming in. Payments already recorded stay.",
            onConfirm: () => disconnect.mutate({ projectId, provider: PROVIDER })
          }),
          size: "sm",
          variant: "ghost",
          children: "Disconnect"
        }
      ),
      connection.paymentCount > 0 && /* @__PURE__ */ jsxRuntimeExports.jsxs(
        Link,
        {
          className: "ml-auto flex items-center gap-1 text-muted-foreground text-xs hover:text-foreground",
          params: { organizationId, projectId },
          search: { range: "12m" },
          to: "/$organizationId/$projectId",
          children: [
            "See revenue by source",
            /* @__PURE__ */ jsxRuntimeExports.jsx(ArrowRight, { className: "size-3" })
          ]
        }
      )
    ] })
  ] });
}
function ConnectForm({
  projectId,
  onCancel,
  onDone
}) {
  const trpc = useTRPC();
  const queryClient = useQueryClient();
  const tokenId = reactExports.useId();
  const errorId = reactExports.useId();
  const [token, setToken] = reactExports.useState("");
  const [formatError, setFormatError] = reactExports.useState(null);
  const connect = useMutation(
    trpc.paymentConnections.connect.mutationOptions({
      onSuccess() {
        Ut.success("Polar connected");
        setToken("");
        queryClient.invalidateQueries(
          trpc.paymentConnections.getSetup.pathFilter()
        );
        onDone();
      }
    })
  );
  const trimmed = token.trim();
  const error = formatError ?? connect.error?.message ?? null;
  return /* @__PURE__ */ jsxRuntimeExports.jsxs(
    "form",
    {
      className: "space-y-4 text-sm",
      onSubmit: (event) => {
        event.preventDefault();
        const valid = zPaymentConnectInput.shape.token.safeParse(trimmed);
        if (!valid.success) {
          setFormatError(
            valid.error.issues[0]?.message ?? "Check the token and try again."
          );
          return;
        }
        connect.mutate({ projectId, provider: PROVIDER, token: valid.data });
      },
      children: [
        /* @__PURE__ */ jsxRuntimeExports.jsx("p", { className: "text-muted-foreground", children: "See which sources, pages and countries bring paying customers." }),
        /* @__PURE__ */ jsxRuntimeExports.jsxs("ol", { className: "list-decimal space-y-1 pl-5 text-muted-foreground", children: [
          /* @__PURE__ */ jsxRuntimeExports.jsxs("li", { children: [
            "Open",
            " ",
            /* @__PURE__ */ jsxRuntimeExports.jsx(
              "a",
              {
                className: "underline underline-offset-2 hover:text-foreground",
                href: POLAR_URL,
                rel: "noopener noreferrer",
                target: "_blank",
                children: "Polar"
              }
            ),
            " ",
            "and go to your organization’s settings."
          ] }),
          /* @__PURE__ */ jsxRuntimeExports.jsxs("li", { children: [
            "Create an access token with only",
            " ",
            /* @__PURE__ */ jsxRuntimeExports.jsx("strong", { className: "text-foreground", children: "orders:read" }),
            " and",
            " ",
            /* @__PURE__ */ jsxRuntimeExports.jsx("strong", { className: "text-foreground", children: "refunds:read" }),
            "."
          ] }),
          /* @__PURE__ */ jsxRuntimeExports.jsx("li", { children: "Paste it here." })
        ] }),
        /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "space-y-1.5", children: [
          /* @__PURE__ */ jsxRuntimeExports.jsx(Label, { htmlFor: tokenId, children: "Organization access token" }),
          /* @__PURE__ */ jsxRuntimeExports.jsx(
            Input,
            {
              "aria-describedby": error ? errorId : void 0,
              "aria-invalid": Boolean(error),
              autoComplete: "off",
              id: tokenId,
              onChange: (event) => {
                setToken(event.target.value);
                setFormatError(null);
                connect.reset();
              },
              placeholder: "polar_oat_…",
              spellCheck: false,
              type: "password",
              value: token
            }
          ),
          error && /* @__PURE__ */ jsxRuntimeExports.jsx("p", { className: "text-destructive text-xs", id: errorId, role: "alert", children: error }),
          /* @__PURE__ */ jsxRuntimeExports.jsx("p", { className: "text-muted-foreground text-xs", children: "Stored encrypted. With only these two scopes it can read, not move money." })
        ] }),
        /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "flex gap-2", children: [
          /* @__PURE__ */ jsxRuntimeExports.jsx(Button, { disabled: !trimmed, loading: connect.isPending, type: "submit", children: "Connect" }),
          onCancel && /* @__PURE__ */ jsxRuntimeExports.jsx(Button, { onClick: onCancel, type: "button", variant: "ghost", children: "Cancel" })
        ] })
      ]
    }
  );
}
function PaymentsSettings() {
  const {
    projectId
  } = useAppParams();
  const trpc = useTRPC();
  const {
    data: setup,
    isError
  } = useQuery(trpc.paymentConnections.getSetup.queryOptions({
    projectId
  }));
  if (isError) {
    return /* @__PURE__ */ jsxRuntimeExports.jsx("p", { className: "text-muted-foreground text-sm", children: "Payment settings could not be loaded. Reload the page to try again." });
  }
  if (!setup) {
    return /* @__PURE__ */ jsxRuntimeExports.jsx(Skeleton, { className: "h-56 max-w-screen-md" });
  }
  if (!setup.available) {
    return /* @__PURE__ */ jsxRuntimeExports.jsx("p", { className: "text-muted-foreground text-sm", children: "Payment connections need the Cloudflare Workers deployment of FlarePanel." });
  }
  return /* @__PURE__ */ jsxRuntimeExports.jsx(PolarConnectCard, { connection: setup.connections.find((item) => item.provider === "polar") ?? null, projectId });
}
export {
  PaymentsSettings as component
};
//# sourceMappingURL=_app._organizationId._projectId.settings._tabs.payments-BVgSmaH-.js.map
