import { o as jsxRuntimeExports } from "./worker-entry-QBlaIpi2.js";
import { ei as Route, a as useTRPC, $ as useNavigate, j as useQuery, b as useMutation, e2 as handleError, B as Button, aF as CircleAlert } from "./router-CDLxJGio.js";
import { u as useSuspenseQuery } from "./useSuspenseQuery-BKv0zK8F.js";
import { a as AuthHeading } from "./auth-shell-BSUF71ua.js";
import { u as useLogout } from "./use-logout-BEza1mLA.js";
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
import "./logo-COcspXtm.js";
function Component() {
  const {
    inviteId
  } = Route.useParams();
  const trpc = useTRPC();
  const navigate = useNavigate();
  const logout = useLogout();
  const {
    data: session
  } = useSuspenseQuery(trpc.auth.session.queryOptions());
  const {
    data: invite,
    isError
  } = useQuery(trpc.organization.getInvite.queryOptions({
    inviteId
  }));
  const accept = useMutation(trpc.organization.acceptInvite.mutationOptions({
    onSuccess({
      organizationId
    }) {
      navigate({
        to: "/$organizationId",
        params: {
          organizationId
        }
      });
    },
    onError: handleError
  }));
  if (isError) {
    return /* @__PURE__ */ jsxRuntimeExports.jsx(InviteProblem, { description: "It may have been revoked or already accepted.", title: "Invitation not found" });
  }
  if (!invite) {
    return null;
  }
  const organizationName = invite.organization?.name ?? "the workspace";
  if (invite.isExpired) {
    return /* @__PURE__ */ jsxRuntimeExports.jsx(InviteProblem, { description: "Ask the workspace owner for a new one.", title: `The invitation to ${organizationName} has expired` });
  }
  const signedInEmail = session.user?.email ?? "";
  const isInvitedAccount = signedInEmail.toLowerCase() === invite.email.toLowerCase();
  return /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "col w-full gap-8", children: [
    /* @__PURE__ */ jsxRuntimeExports.jsx(AuthHeading, { description: isInvitedAccount ? `You were invited as ${invite.email}.` : `This invitation was sent to ${invite.email}, but you are signed in as ${signedInEmail}. Sign in with that address to accept it.`, title: `Join ${organizationName}` }),
    isInvitedAccount ? /* @__PURE__ */ jsxRuntimeExports.jsx(Button, { className: "w-full", loading: accept.isPending, onClick: () => accept.mutate({
      inviteId
    }), size: "xl", children: "Accept invitation" }) : /* @__PURE__ */ jsxRuntimeExports.jsx(Button, { className: "w-full", loading: logout.isPending, onClick: () => logout.mutate(), size: "xl", variant: "outline", children: "Sign out" })
  ] });
}
function InviteProblem({
  title,
  description
}) {
  return /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "row items-start gap-3 rounded-xl bg-destructive/10 p-4", children: [
    /* @__PURE__ */ jsxRuntimeExports.jsx(CircleAlert, { className: "mt-0.5 shrink-0 text-destructive", size: 18 }),
    /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "col gap-0.5", children: [
      /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "font-medium", children: title }),
      /* @__PURE__ */ jsxRuntimeExports.jsx("p", { className: "text-muted-foreground text-sm", children: description })
    ] })
  ] });
}
export {
  Component as component
};
//# sourceMappingURL=_public.invite._inviteId-xovghvAL.js.map
