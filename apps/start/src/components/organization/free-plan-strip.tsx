import type { IServiceOrganization } from '@flarepanel/core';
import { freePlanUsage } from '@flarepanel/payments/subscription-state';
import { formatUtcDay } from '@flarepanel/payments/subscription-state-meta';
import { usedPercent } from './billing-plans';
import { Badge } from '@/components/ui/badge';
import { LinkButton } from '@/components/ui/button';
import { Progress } from '@/components/ui/progress';
import { useNumber } from '@/hooks/use-numer-formatter';

/** From here on the strip asks for attention. */
const NEARLY_USED_PERCENT = 80;

/**
 * The Free plan at a glance, on every workspace page: this month's events,
 * when the allowance resets, and the way to a plan. One quiet line; the
 * paused state has its own banner.
 */
export function FreePlanStrip({
  organization,
}: {
  organization: IServiceOrganization;
}) {
  const number = useNumber();
  const usage = freePlanUsage(organization);
  const percent = usedPercent(usage.used, usage.limit);
  const urgent = percent >= NEARLY_USED_PERCENT;

  return (
    <div className="row flex-wrap items-center gap-x-5 gap-y-2 border-b bg-card px-4 py-2.5 text-sm lg:px-8">
      <Badge variant={urgent ? 'warning' : 'secondary'}>Free plan</Badge>
      <div className="row min-w-0 flex-1 items-center gap-3">
        <Progress className="w-28 shrink-0" size="sm" value={percent} />
        <span className="truncate text-muted-foreground tabular-nums">
          {number.format(usage.used)} of {number.format(usage.limit)} events
          this month · resets {formatUtcDay(usage.resetsAt)}
        </span>
      </div>
      <LinkButton
        className="ml-auto"
        params={{ organizationId: organization.id }}
        size="sm"
        to="/$organizationId/billing"
        variant={urgent ? 'default' : 'outline'}
      >
        Upgrade
      </LinkButton>
    </div>
  );
}
