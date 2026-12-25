import { o as jsxRuntimeExports, a as reactExports } from "./worker-entry-QBlaIpi2.js";
import { ed as Route, a as useTRPC, j as useQuery, aF as CircleAlert, aM as Spinner, B as Button, b as useMutation, e2 as handleError, ee as CircleCheck, ce as Label, az as Select, aA as SelectTrigger, aB as SelectValue, aC as SelectContent, aD as SelectItem, ef as RadioGroup, eg as rememberReturnPath, eh as RadioGroupItem } from "./router-CDLxJGio.js";
import { a as AuthHeading } from "./auth-shell-BSUF71ua.js";
import { P as Plug } from "./plug-BKXduM-P.js";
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
function ConsentPage() {
  const {
    request
  } = Route.useSearch();
  const trpc = useTRPC();
  const session = useQuery(trpc.auth.session.queryOptions());
  if (!request) {
    return /* @__PURE__ */ jsxRuntimeExports.jsx(Problem, { description: "Start the connection again from the AI app.", title: "This link is incomplete" });
  }
  if (session.isPending) {
    return /* @__PURE__ */ jsxRuntimeExports.jsx(Loading, {});
  }
  if (!session.data?.session) {
    return /* @__PURE__ */ jsxRuntimeExports.jsx(SignInFirst, {});
  }
  return /* @__PURE__ */ jsxRuntimeExports.jsx(Consent, { request });
}
function SignInFirst() {
  const goTo = (path) => {
    rememberReturnPath(window.location.pathname + window.location.search);
    window.location.assign(path);
  };
  return /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "col w-full gap-8", children: [
    /* @__PURE__ */ jsxRuntimeExports.jsx(AuthHeading, { description: "An AI app wants to read your FlarePanel analytics. Sign in to choose what it can see.", title: "Connect an AI app" }),
    /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "col gap-3", children: [
      /* @__PURE__ */ jsxRuntimeExports.jsx(Button, { className: "w-full", onClick: () => goTo("/login"), size: "xl", children: "Sign in to continue" }),
      /* @__PURE__ */ jsxRuntimeExports.jsx(Button, { className: "w-full", onClick: () => goTo("/onboarding"), size: "xl", variant: "outline", children: "Create an account" })
    ] })
  ] });
}
function Consent({
  request
}) {
  const trpc = useTRPC();
  const orgFieldId = reactExports.useId();
  const projectFieldId = reactExports.useId();
  const readId = reactExports.useId();
  const rootId = reactExports.useId();
  const pending = useQuery({
    ...trpc.mcpOauth.describe.queryOptions({
      request
    }),
    retry: false
  });
  const organizations = useQuery(trpc.organization.list.queryOptions());
  const [organizationId, setOrganizationId] = reactExports.useState(null);
  const [projectId, setProjectId] = reactExports.useState(null);
  const [access, setAccess] = reactExports.useState("read");
  const [leaving, setLeaving] = reactExports.useState(null);
  reactExports.useEffect(() => {
    const first = organizations.data?.[0];
    if (!organizationId && first) {
      setOrganizationId(first.id);
    }
  }, [organizations.data, organizationId]);
  const projects = useQuery({
    ...trpc.project.list.queryOptions({
      organizationId
    }),
    enabled: Boolean(organizationId)
  });
  reactExports.useEffect(() => {
    const list = projects.data ?? [];
    if (!list.some((project) => project.id === projectId)) {
      setProjectId(list[0]?.id ?? null);
    }
  }, [projects.data, projectId]);
  const decide = useMutation(trpc.mcpOauth.decide.mutationOptions({
    onSuccess({
      redirectTo
    }, variables) {
      setLeaving(variables.decision);
      window.location.assign(redirectTo);
    },
    onError: handleError
  }));
  if (pending.isError) {
    return /* @__PURE__ */ jsxRuntimeExports.jsx(Problem, { description: pending.error.message, title: "This sign-in request can't be used" });
  }
  if (!(pending.data && organizations.data)) {
    return /* @__PURE__ */ jsxRuntimeExports.jsx(Loading, {});
  }
  const app = pending.data.clientName;
  if (leaving) {
    return /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "col w-full gap-6", children: [
      /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "row items-center gap-3", children: [
        /* @__PURE__ */ jsxRuntimeExports.jsx(CircleCheck, { className: "shrink-0 text-emerald-500", size: 22 }),
        /* @__PURE__ */ jsxRuntimeExports.jsx("h1", { className: "font-semibold text-2xl tracking-tight", children: leaving === "allow" ? `${app} is connected` : "Request declined" })
      ] }),
      /* @__PURE__ */ jsxRuntimeExports.jsxs("p", { className: "text-base text-muted-foreground", children: [
        "Returning you to ",
        app,
        ". If nothing happens, switch back to the app; you can close this tab."
      ] })
    ] });
  }
  if (organizations.data.length === 0) {
    return /* @__PURE__ */ jsxRuntimeExports.jsx(Problem, { description: "Create a project first, then start the connection again from the app.", title: "You have no projects yet" });
  }
  const canAllow = Boolean(projectId) && !decide.isPending;
  return /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "col w-full gap-8", children: [
    /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "col gap-4", children: [
      /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "grid size-11 place-items-center rounded-xl border bg-def-100", children: /* @__PURE__ */ jsxRuntimeExports.jsx(Plug, { className: "text-muted-foreground", size: 20 }) }),
      /* @__PURE__ */ jsxRuntimeExports.jsx(AuthHeading, { description: /* @__PURE__ */ jsxRuntimeExports.jsxs(jsxRuntimeExports.Fragment, { children: [
        /* @__PURE__ */ jsxRuntimeExports.jsx("strong", { className: "font-medium text-foreground", children: app }),
        " ",
        "wants to read your analytics through FlarePanel's MCP server."
      ] }), title: `Connect ${app}` })
    ] }),
    /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "col gap-5", children: [
      organizations.data.length > 1 && /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "col gap-2", children: [
        /* @__PURE__ */ jsxRuntimeExports.jsx(Label, { htmlFor: orgFieldId, children: "Workspace" }),
        /* @__PURE__ */ jsxRuntimeExports.jsxs(Select, { onValueChange: (value) => {
          setOrganizationId(value);
          setProjectId(null);
        }, value: organizationId ?? "", children: [
          /* @__PURE__ */ jsxRuntimeExports.jsx(SelectTrigger, { className: "w-full", id: orgFieldId, children: /* @__PURE__ */ jsxRuntimeExports.jsx(SelectValue, { placeholder: "Choose a workspace" }) }),
          /* @__PURE__ */ jsxRuntimeExports.jsx(SelectContent, { children: organizations.data.map((org) => /* @__PURE__ */ jsxRuntimeExports.jsx(SelectItem, { value: org.id, children: org.name }, org.id)) })
        ] })
      ] }),
      /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "col gap-2", children: [
        /* @__PURE__ */ jsxRuntimeExports.jsx(Label, { htmlFor: projectFieldId, children: "Project" }),
        /* @__PURE__ */ jsxRuntimeExports.jsxs(Select, { disabled: !projects.data?.length, onValueChange: setProjectId, value: projectId ?? "", children: [
          /* @__PURE__ */ jsxRuntimeExports.jsx(SelectTrigger, { className: "w-full", id: projectFieldId, children: /* @__PURE__ */ jsxRuntimeExports.jsx(SelectValue, { placeholder: projects.isPending ? "Loading projects" : "No projects" }) }),
          /* @__PURE__ */ jsxRuntimeExports.jsx(SelectContent, { children: projects.data?.map((project) => /* @__PURE__ */ jsxRuntimeExports.jsx(SelectItem, { value: project.id, children: project.name }, project.id)) })
        ] })
      ] }),
      /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "col gap-2", children: [
        /* @__PURE__ */ jsxRuntimeExports.jsx(Label, { children: "Access" }),
        /* @__PURE__ */ jsxRuntimeExports.jsxs(RadioGroup, { className: "col gap-2", onValueChange: (value) => setAccess(value), value: access, children: [
          /* @__PURE__ */ jsxRuntimeExports.jsx(AccessOption, { description: "Reads this project's analytics. Nothing else.", id: readId, title: "This project, read only", value: "read" }),
          /* @__PURE__ */ jsxRuntimeExports.jsx(AccessOption, { description: "Full access: reads every project, edits dashboards and reports, and its key can also manage and delete projects, API clients and people's data. Only for apps you trust completely.", id: rootId, title: "Whole workspace", value: "root" })
        ] })
      ] }),
      /* @__PURE__ */ jsxRuntimeExports.jsxs("p", { className: "text-muted-foreground text-sm", children: [
        app,
        " goes back to",
        " ",
        /* @__PURE__ */ jsxRuntimeExports.jsx("span", { className: "font-medium text-foreground", children: pending.data.returnTo }),
        ". Only allow this if you started it from ",
        app,
        ". To revoke access, delete the key named “MCP: ",
        app,
        "” in the project's settings under Clients."
      ] })
    ] }),
    /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "col gap-3", children: [
      /* @__PURE__ */ jsxRuntimeExports.jsx(Button, { className: "w-full", disabled: !canAllow, loading: decide.isPending && decide.variables?.decision === "allow", onClick: () => projectId && decide.mutate({
        decision: "allow",
        request,
        projectId,
        access
      }), size: "xl", children: "Allow" }),
      /* @__PURE__ */ jsxRuntimeExports.jsx(Button, { className: "w-full", disabled: decide.isPending, loading: decide.isPending && decide.variables?.decision === "deny", onClick: () => decide.mutate({
        decision: "deny",
        request
      }), size: "xl", variant: "outline", children: "Decline" })
    ] })
  ] });
}
function AccessOption({
  id,
  value,
  title,
  description
}) {
  return /* @__PURE__ */ jsxRuntimeExports.jsxs("label", { className: "row cursor-pointer items-start gap-3 rounded-lg border p-3 transition-colors has-[[data-state=checked]]:border-foreground/40 has-[[data-state=checked]]:bg-def-100", htmlFor: id, children: [
    /* @__PURE__ */ jsxRuntimeExports.jsx(RadioGroupItem, { className: "mt-0.5", id, value }),
    /* @__PURE__ */ jsxRuntimeExports.jsxs("span", { className: "col gap-0.5", children: [
      /* @__PURE__ */ jsxRuntimeExports.jsx("span", { className: "font-medium", children: title }),
      /* @__PURE__ */ jsxRuntimeExports.jsx("span", { className: "text-muted-foreground text-sm", children: description })
    ] })
  ] });
}
function Loading() {
  return /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "row justify-center py-12", children: /* @__PURE__ */ jsxRuntimeExports.jsx(Spinner, {}) });
}
function Problem({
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
  ConsentPage as component
};
//# sourceMappingURL=_public.oauth.consent-nZ-D82Yh.js.map
