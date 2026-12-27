import { o as jsxRuntimeExports, b as useRouter, O as Outlet } from "./worker-entry-Cid0bYq6.js";
import { u as useSuspenseQuery } from "./useSuspenseQuery-lgRg8B-8.js";
import { P as PageContainer } from "./page-container-CgRvPzsS.js";
import { P as PageHeader } from "./page-header-CT28KKKx.js";
import { a as useTRPC, j as useQuery, bx as formatDateTime, aJ as Alert, aK as AlertTitle, aL as AlertDescription, B as Button, e0 as Trash, H as pushModal, iB as Route, S as SerieIcon, fg as ProfileAvatar, h as getProfileName } from "./router-BVwpBmB0.js";
import { u as useOrganizationAccess } from "./use-organization-access-D5f2AYwQ.js";
import { T as Tabs, a as TabsList, b as TabsTrigger } from "./tabs-H_7fywNh.js";
import { a as useEntityPageContext } from "./use-page-context-helpers-CMcxOEKS.js";
import { u as usePageTabs } from "./use-page-tabs-CcX-NM2c.js";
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
function getPersonLabel(profile, profileId) {
  const name = [profile?.firstName?.trim(), profile?.lastName?.trim()].filter(Boolean).join(" ");
  return name || profile?.email?.trim() || profileId;
}
function DeleteProfileButton({
  organizationId,
  projectId,
  profileId,
  profile
}) {
  const { isAdmin } = useOrganizationAccess(organizationId);
  if (!isAdmin) {
    return null;
  }
  return /* @__PURE__ */ jsxRuntimeExports.jsx(
    Button,
    {
      icon: Trash,
      onClick: () => pushModal("ConfirmDeleteProfile", {
        projectId,
        profileId,
        personLabel: getPersonLabel(profile, profileId)
      }),
      variant: "outline",
      children: "Delete profile"
    }
  );
}
function ProfileDeletionStatus({
  projectId,
  profileId
}) {
  const trpc = useTRPC();
  const { data: deletion } = useQuery(
    trpc.profile.openDeletion.queryOptions({ projectId, profileId })
  );
  if (!deletion) {
    return null;
  }
  const requestedAt = formatDateTime(new Date(deletion.requestedAt));
  if (deletion.status === "hidden") {
    return /* @__PURE__ */ jsxRuntimeExports.jsxs(Alert, { className: "mb-6", variant: "destructive", children: [
      /* @__PURE__ */ jsxRuntimeExports.jsx(AlertTitle, { children: "Profile deleted" }),
      /* @__PURE__ */ jsxRuntimeExports.jsxs(AlertDescription, { children: [
        "Deletion was requested on ",
        requestedAt,
        ". Everything up to then is hidden from every report. A second pass, about a day after the first, removes anything from before then that arrived late. Anything sent after the request may be kept."
      ] })
    ] });
  }
  return /* @__PURE__ */ jsxRuntimeExports.jsxs(Alert, { className: "mb-6", variant: "destructive", children: [
    /* @__PURE__ */ jsxRuntimeExports.jsx(AlertTitle, { children: "Profile deletion queued" }),
    /* @__PURE__ */ jsxRuntimeExports.jsxs(AlertDescription, { children: [
      "Deletion was requested on ",
      requestedAt,
      ". The profile, its events, sessions and session replays up to then will be hidden within about 6 hours, and fully removed by a second pass a day later. Anything sent after the request may be kept."
    ] })
  ] });
}
function Component() {
  const router = useRouter();
  const {
    organizationId,
    profileId,
    projectId
  } = Route.useParams();
  const trpc = useTRPC();
  const profile = useSuspenseQuery(trpc.profile.byId.queryOptions({
    profileId,
    projectId
  }));
  useEntityPageContext("profile", {
    profileId
  });
  const {
    activeTab,
    tabs
  } = usePageTabs([{
    id: "/$organizationId/$projectId/profiles/$profileId",
    label: "Overview"
  }, {
    id: "events",
    label: "Events"
  }, {
    id: "sessions",
    label: "Sessions"
  }]);
  const handleTabChange = (tabId) => {
    router.navigate({
      from: Route.fullPath,
      to: tabId
    });
  };
  return /* @__PURE__ */ jsxRuntimeExports.jsxs(PageContainer, { children: [
    /* @__PURE__ */ jsxRuntimeExports.jsx(ProfileDeletionStatus, { profileId, projectId }),
    /* @__PURE__ */ jsxRuntimeExports.jsx(PageHeader, { actions: /* @__PURE__ */ jsxRuntimeExports.jsx(DeleteProfileButton, { organizationId, profile: profile.data, profileId, projectId }), title: /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "row min-w-0 items-center gap-4", children: [
      /* @__PURE__ */ jsxRuntimeExports.jsx(ProfileAvatar, { ...profile.data }),
      /* @__PURE__ */ jsxRuntimeExports.jsx("span", { className: "truncate", children: profile.data ? getProfileName(profile.data, false) : "User not identified" })
    ] }), children: /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "row mb-6 flex-wrap gap-4", children: [
      profile.data?.properties.country && /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "row items-center gap-2", children: [
        /* @__PURE__ */ jsxRuntimeExports.jsx(SerieIcon, { name: profile.data.properties.country }),
        /* @__PURE__ */ jsxRuntimeExports.jsxs("span", { children: [
          profile.data.properties.country,
          profile.data.properties.city && ` / ${profile.data.properties.city}`
        ] })
      ] }),
      profile.data?.properties.device && /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "row items-center gap-2", children: [
        /* @__PURE__ */ jsxRuntimeExports.jsx(SerieIcon, { name: profile.data.properties.device }),
        /* @__PURE__ */ jsxRuntimeExports.jsx("span", { className: "capitalize", children: profile.data.properties.device })
      ] }),
      profile.data?.properties.os && /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "row items-center gap-2", children: [
        /* @__PURE__ */ jsxRuntimeExports.jsx(SerieIcon, { name: profile.data.properties.os }),
        /* @__PURE__ */ jsxRuntimeExports.jsx("span", { children: profile.data.properties.os })
      ] }),
      profile.data?.properties.model && /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "row items-center gap-2", children: [
        /* @__PURE__ */ jsxRuntimeExports.jsx(SerieIcon, { name: profile.data.properties.model }),
        /* @__PURE__ */ jsxRuntimeExports.jsx("span", { children: profile.data.properties.model })
      ] }),
      profile.data?.properties.browser && /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "row items-center gap-2", children: [
        /* @__PURE__ */ jsxRuntimeExports.jsx(SerieIcon, { name: profile.data.properties.browser }),
        /* @__PURE__ */ jsxRuntimeExports.jsx("span", { children: profile.data.properties.browser })
      ] })
    ] }) }),
    /* @__PURE__ */ jsxRuntimeExports.jsx(Tabs, { className: "mt-2 mb-8", onValueChange: handleTabChange, value: activeTab, children: /* @__PURE__ */ jsxRuntimeExports.jsx(TabsList, { children: tabs.map((tab) => /* @__PURE__ */ jsxRuntimeExports.jsx(TabsTrigger, { value: tab.id, children: tab.label }, tab.id)) }) }),
    /* @__PURE__ */ jsxRuntimeExports.jsx(Outlet, {})
  ] });
}
export {
  Component as component
};
//# sourceMappingURL=_app._organizationId._projectId.profiles._profileId._tabs-CxrmVDHZ.js.map
