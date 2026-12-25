import { o as jsxRuntimeExports } from "./worker-entry-QBlaIpi2.js";
import { a as useTRPC, b as useMutation, ar as Ut, au as useForm, av as a, cl as zSignInShare, aQ as Input, B as Button, I as useAppContext } from "./router-CDLxJGio.js";
import { P as PublicPageCard } from "./public-page-card-D845zv4J.js";
import { i as isDemoShare } from "./demo-share-DJyr_-8h.js";
function ShareEnterPassword({
  shareId,
  shareType = "overview"
}) {
  const trpc = useTRPC();
  const mutation = useMutation(
    trpc.auth.signInShare.mutationOptions({
      onSuccess() {
        window.location.reload();
      },
      onError() {
        Ut.error("Incorrect password");
      }
    })
  );
  const form = useForm({
    resolver: a(zSignInShare),
    defaultValues: {
      password: "",
      shareId,
      shareType
    }
  });
  const onSubmit = form.handleSubmit((data) => {
    mutation.mutate({
      password: data.password,
      shareId,
      shareType
    });
  });
  const typeLabel = shareType === "dashboard" ? "Dashboard" : shareType === "report" ? "Report" : "Overview";
  return /* @__PURE__ */ jsxRuntimeExports.jsx(
    PublicPageCard,
    {
      description: `Please enter correct password to access this ${typeLabel.toLowerCase()}`,
      title: `${typeLabel} is locked`,
      children: /* @__PURE__ */ jsxRuntimeExports.jsxs("form", { className: "col gap-4", method: "post", onSubmit, children: [
        /* @__PURE__ */ jsxRuntimeExports.jsx(
          Input,
          {
            ...form.register("password"),
            placeholder: "Enter your password",
            size: "large",
            type: "password"
          }
        ),
        /* @__PURE__ */ jsxRuntimeExports.jsx(Button, { type: "submit", children: "Get access" })
      ] })
    }
  );
}
function DemoShareBanner({ shareId }) {
  const { demoShareIds } = useAppContext();
  if (!isDemoShare(shareId, demoShareIds)) {
    return null;
  }
  return /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "border-b bg-muted/50", children: /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "row mx-auto max-w-7xl flex-wrap items-center justify-center gap-x-2 gap-y-1 px-4 py-2 text-center text-sm", children: [
    /* @__PURE__ */ jsxRuntimeExports.jsx("span", { className: "text-muted-foreground", children: "Demo with sample data from a made-up company" }),
    /* @__PURE__ */ jsxRuntimeExports.jsx("span", { "aria-hidden": true, className: "text-muted-foreground", children: "·" }),
    /* @__PURE__ */ jsxRuntimeExports.jsx(
      "a",
      {
        className: "font-medium text-foreground underline underline-offset-4 hover:no-underline",
        href: "/onboarding",
        children: "Start free"
      }
    )
  ] }) });
}
export {
  DemoShareBanner as D,
  ShareEnterPassword as S
};
//# sourceMappingURL=demo-share-banner-CUkoh5KB.js.map
