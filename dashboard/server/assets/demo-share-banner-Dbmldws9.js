import { o as jsxRuntimeExports } from "./worker-entry-Cid0bYq6.js";
import { a as useTRPC, b as useMutation, ar as Ut, au as useForm, av as a, cl as zSignInShare, aQ as Input, B as Button, I as useAppContext } from "./router-BVwpBmB0.js";
import { P as PublicPageCard } from "./public-page-card-7Z4s2qpZ.js";
import { i as isDemoShare } from "./demo-share-DJyr_-8h.js";
import { t as trackFunnel } from "./funnel-tracking-BB43Enka.js";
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
function StartFree({ placement }) {
  return /* @__PURE__ */ jsxRuntimeExports.jsx(Button, { asChild: true, size: placement === "banner" ? "sm" : "lg", variant: "cta", children: /* @__PURE__ */ jsxRuntimeExports.jsx(
    "a",
    {
      href: "/onboarding",
      onClick: () => trackFunnel("demo_signup_clicked", { placement }),
      children: "Try it on your site"
    }
  ) });
}
function useIsDemo(shareId) {
  const { demoShareIds } = useAppContext();
  return isDemoShare(shareId, demoShareIds);
}
function DemoShareBanner({ shareId }) {
  if (!useIsDemo(shareId)) {
    return null;
  }
  return /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "border-b bg-muted/50", children: /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "row mx-auto max-w-7xl flex-wrap items-center justify-between gap-x-4 gap-y-2 px-4 py-2 text-sm", children: [
    /* @__PURE__ */ jsxRuntimeExports.jsx("span", { className: "text-muted-foreground", children: "Demo with sample data from a made-up company" }),
    /* @__PURE__ */ jsxRuntimeExports.jsx(StartFree, { placement: "banner" })
  ] }) });
}
function DemoShareEnd({ shareId }) {
  if (!useIsDemo(shareId)) {
    return null;
  }
  return /* @__PURE__ */ jsxRuntimeExports.jsxs(
    "section",
    {
      "aria-labelledby": "demo-end-title",
      className: "col mx-auto max-w-7xl items-center gap-4 px-4 pt-8 pb-16 text-center",
      children: [
        /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "col gap-1", children: [
          /* @__PURE__ */ jsxRuntimeExports.jsx("h2", { className: "font-semibold text-xl", id: "demo-end-title", children: "See your own numbers here" }),
          /* @__PURE__ */ jsxRuntimeExports.jsx("p", { className: "text-muted-foreground", children: "Add one script to your site. Free to start, no credit card." })
        ] }),
        /* @__PURE__ */ jsxRuntimeExports.jsx(StartFree, { placement: "end" })
      ]
    }
  );
}
export {
  DemoShareBanner as D,
  ShareEnterPassword as S,
  DemoShareEnd as a
};
//# sourceMappingURL=demo-share-banner-Dbmldws9.js.map
