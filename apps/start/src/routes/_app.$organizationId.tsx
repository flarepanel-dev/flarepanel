import {
  freePlanUsage,
  hasFreeAllowance,
  subscriptionBlocksDashboard,
} from '@flarepanel/payments/subscription-state';
import {
  formatUtcDay,
  getSubscriptionStateMeta,
} from '@flarepanel/payments/subscription-state-meta';
import { useSuspenseQuery } from '@tanstack/react-query';
import {
  createFileRoute,
  notFound,
  Outlet,
  useLocation,
  useMatches,
} from '@tanstack/react-router';
import { format } from 'date-fns';
import { Building2Icon } from 'lucide-react';
import { EmptyState } from '@/components/empty-state';
import FullPageLoadingState from '@/components/full-page-loading-state';
import FeedbackPrompt from '@/components/organization/feedback-prompt';
import { FreePlanStrip } from '@/components/organization/free-plan-strip';
import { TrialStrip } from '@/components/organization/trial-strip';
import YearlySwitchPrompt from '@/components/organization/yearly-switch-prompt';
import { LinkButton } from '@/components/ui/button';
import { useTRPC } from '@/integrations/trpc/react';
import { cn } from '@/utils/cn';

const IGNORE_ORGANIZATION_IDS = ['.well-known', 'onboarding', 'assets'];

const FILE_EXTENSIONS = [
  'jpg',
  'jpeg',
  'png',
  'gif',
  'bmp',
  'tiff',
  'ico',
  'js',
  'xml',
  'txt',
  'json',
  'webmanifest',
];

const isStaticFile = (path: string) => {
  return FILE_EXTENSIONS.some((extension) => path.endsWith(`.${extension}`));
};

export const Route = createFileRoute('/_app/$organizationId')({
  component: Component,
  beforeLoad: async ({ context, params }) => {
    if (IGNORE_ORGANIZATION_IDS.includes(params.organizationId)) {
      throw notFound();
    }
    if (isStaticFile(params.organizationId)) {
      throw notFound();
    }
    // Single source of truth for "can this user see this org?". myAccess is
    // membership-exempt and returns null for non-members (and non-existent
    // orgs), which we surface as a not-found page. Real errors (network/500)
    // reject and fall through to the errorComponent. Runs before child routes,
    // so it short-circuits settings/index/billing/members/project.
    const access = await context.queryClient.fetchQuery(
      context.trpc.organization.myAccess.queryOptions({
        organizationId: params.organizationId,
      })
    );
    if (access === null) {
      throw notFound();
    }
  },
  loader: async ({ context, params }) => {
    // myAccess is already warmed in beforeLoad; only organization.get remains.
    await context.queryClient.prefetchQuery(
      context.trpc.organization.get.queryOptions({
        organizationId: params.organizationId,
      })
    );
  },
  pendingComponent: FullPageLoadingState,
  notFoundComponent: () => (
    <EmptyState
      description="This workspace doesn't exist or you don't have access to it."
      icon={Building2Icon}
      title="Workspace not found"
      variant="page"
    >
      <LinkButton href="/">Go to home</LinkButton>
    </EmptyState>
  ),
});

function Alert({
  title,
  description,
  children,
  className,
}: {
  title: string;
  description: string;
  children: React.ReactNode;
  className?: string;
}) {
  const location = useLocation();

  // Hide on billing page
  if (location.pathname.match(/\/.+\/billing/)) {
    return null;
  }

  return (
    <div className={cn('col gap-1 border-b bg-card p-4 lg:p-8', className)}>
      <div className="font-medium text-lg">{title}</div>
      <div className="mb-1">{description}</div>
      <div className="row gap-2">{children}</div>
    </div>
  );
}

function Component() {
  const { organizationId } = Route.useParams();
  const trpc = useTRPC();
  const { data: organization } = useSuspenseQuery(
    trpc.organization.get.queryOptions({
      organizationId,
    })
  );

  const stateMeta = getSubscriptionStateMeta(organization.subscriptionState, {
    endsAt: organization.subscriptionEndsAt,
    canceledAt: organization.subscriptionCanceledAt,
    resumesAt: organization.subscriptionResumesAt,
  });

  // Project routes show the full-screen BillingPrompt for blocking states;
  // don't stack the (sometimes contradicting) banner on top. Org-level pages
  // have no prompt, so the banner still shows there.
  const isProjectRoute = useMatches({
    select: (matches) =>
      matches.some(
        (match) => match.routeId === '/_app/$organizationId/$projectId'
      ),
  });
  const hideBannerForPrompt =
    isProjectRoute &&
    subscriptionBlocksDashboard(organization.subscriptionState);
  const isTrialOverLimit = Boolean(
    organization.subscriptionState === 'trialing' &&
      !organization.subscriptionProductId &&
      organization.subscriptionPeriodEventsCountExceededAt &&
      organization.subscriptionPeriodEventsLimit > 0 &&
      organization.subscriptionPeriodEventsCount >=
        organization.subscriptionPeriodEventsLimit
  );
  const isOverLimit = Boolean(
    organization.subscriptionPeriodEventsCountExceededAt &&
      organization.isActive &&
      organization.isExceeded &&
      organization.subscriptionPeriodEventsLimit > 0
  );

  const isTrialing = organization.subscriptionState === 'trialing';
  // The Free plan (after a trial or a paid plan) never blocks the dashboard:
  // a quiet strip, a banner while this month's allowance is used up, and for
  // an ended plan the "Your plan ended" note from the state meta.
  const free = hasFreeAllowance(organization.subscriptionState)
    ? freePlanUsage(organization)
    : null;
  const location = useLocation();
  const isBillingPage = /\/.+\/billing/.test(location.pathname);

  return (
    <>
      {!(stateMeta.banner || isBillingPage) && (
        <YearlySwitchPrompt organization={organization} />
      )}
      {isTrialing && !isBillingPage && !isTrialOverLimit && (
        <TrialStrip organization={organization} />
      )}
      {free && !free.paused && !isBillingPage && (
        <FreePlanStrip organization={organization} />
      )}
      {free?.paused && (
        <Alert
          description={`Collection paused until ${formatUtcDay(free.resetsAt)}. Upgrade to keep collecting. This month's ${free.limit.toLocaleString()} free events are used; everything collected so far stays.`}
          title="Free plan events used up"
        >
          <LinkButton
            params={{
              organizationId,
            }}
            to="/$organizationId/billing"
          >
            Upgrade
          </LinkButton>
        </Alert>
      )}
      {stateMeta.banner && !hideBannerForPrompt && !isTrialing && (
        <Alert
          description={stateMeta.banner.description}
          title={stateMeta.banner.title}
        >
          <LinkButton
            params={{
              organizationId,
            }}
            to="/$organizationId/billing"
          >
            {stateMeta.banner.cta}
          </LinkButton>
        </Alert>
      )}
      {organization.isActive &&
        !organization.isExceeded &&
        organization.subscriptionPeriodEventsLimit > 0 &&
        organization.subscriptionPeriodEventsCount >=
          organization.subscriptionPeriodEventsLimit * 0.8 && (
          <Alert
            description={`You've used ${Math.round((organization.subscriptionPeriodEventsCount / organization.subscriptionPeriodEventsLimit) * 100)}% of your ${organization.subscriptionPeriodEventsLimit.toLocaleString()} monthly events. If you go over, we keep collecting your events but analytics pause until you upgrade or your next billing period.`}
            title="Approaching your events limit"
          >
            <LinkButton
              params={{
                organizationId,
              }}
              to="/$organizationId/billing"
            >
              See plans
            </LinkButton>
          </Alert>
        )}
      {isTrialOverLimit && (
        <Alert
          description={`Your free trial has used all ${organization.subscriptionPeriodEventsLimit.toLocaleString()} of its events, so new events are no longer recorded. Everything collected so far is kept; choose a plan to start recording again.`}
          title="Free trial events used up"
        >
          <LinkButton
            params={{
              organizationId,
            }}
            to="/$organizationId/billing"
          >
            Choose a plan
          </LinkButton>
        </Alert>
      )}
      {isOverLimit &&
        !isProjectRoute &&
        organization.subscriptionPeriodEventsCountExceededAt && (
          <Alert
            description={`You hit your monthly events limit on ${format(organization.subscriptionPeriodEventsCountExceededAt, 'PPP')}. We're still collecting your events — nothing is lost — but analytics are paused until you upgrade or your next billing period starts.`}
            title="Analytics paused: events limit exceeded"
          >
            <LinkButton
              params={{
                organizationId,
              }}
              to="/$organizationId/billing"
            >
              Upgrade now
            </LinkButton>
          </Alert>
        )}
      <Outlet />
      <FeedbackPrompt />
    </>
  );
}
