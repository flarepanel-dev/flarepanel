import { Link, Text } from '@react-email/components';
import { z } from 'zod';
import { Button } from '../components/button';
import { Layout } from '../components/layout';
import { withUtm } from '../utm';

export const zOnboardingTrialEnding = z.object({
  firstName: z.string().optional(),
  billingUrl: z.string(),
  recommendedPlan: z.string().optional(),
  trialEndDate: z.string().optional(),
  hasData: z.boolean().default(true),
  eventsCount: z.number().optional(),
});

const formatEvents = (count: number) =>
  new Intl.NumberFormat('en-US').format(count);

export type Props = z.infer<typeof zOnboardingTrialEnding>;
export default OnboardingTrialEnding;
export function OnboardingTrialEnding({
  firstName,
  billingUrl = 'https://dashboard.flarepanel.dev',
  recommendedPlan,
  trialEndDate,
  hasData = true,
  eventsCount,
  unsubscribeUrl,
}: Props & { unsubscribeUrl?: string }) {
  const endsOn = trialEndDate ? `on ${trialEndDate}` : 'in a few days';

  if (!hasData) {
    return (
      <Layout unsubscribeUrl={unsubscribeUrl}>
        <Text>Hi{firstName ? ` ${firstName}` : ''},</Text>
        <Text>
          Your trial ends {endsOn}, and since your project never received any
          events, there's nothing here for you to lose.
        </Text>
        <Text>
          If the timing was just off, you can install now and use the last few
          days to see if it's useful:{' '}
          <Link
            href={withUtm(
              'https://docs.flarepanel.dev/getting-started/quickstart',
              'onboarding-trial-ending'
            )}
          >
            install guide
          </Link>
          .
        </Text>
        <Text>
          If you tried and something didn't work, reply and I'll help you sort
          it out before the trial runs out.
        </Text>
        <Text>The FlarePanel team</Text>
      </Layout>
    );
  }

  return (
    <Layout unsubscribeUrl={unsubscribeUrl}>
      <Text>Hi{firstName ? ` ${firstName}` : ''},</Text>
      <Text>
        Your trial ends {endsOn}.
        {eventsCount
          ? ` Here's where you stand: ${formatEvents(eventsCount)} events tracked during the trial.`
          : ''}
      </Text>
      <Text>
        {recommendedPlan
          ? `At that volume, the plan that fits is ${recommendedPlan}.`
          : 'You can pick a plan in your billing settings.'}{' '}
        If you upgrade, nothing changes: same dashboards, same data. If you
        don't, the workspace moves to the Free plan: 3,000 events a month with
        every feature, and recording pauses until the 1st of the next month once
        a month goes over.
      </Text>
      <Text>
        <Button href={withUtm(billingUrl, 'onboarding-trial-ending')}>
          Upgrade
        </Button>
      </Text>
      <Text>
        If something is holding you back, reply and tell me. I'd rather fix the
        reason than send you another reminder.
      </Text>
      <Text>The FlarePanel team</Text>
    </Layout>
  );
}

OnboardingTrialEnding.PreviewProps = {
  firstName: 'Alex',
  billingUrl: 'https://dashboard.flarepanel.dev/org-id/billing',
  recommendedPlan: '100K events per month for $20.00',
  trialEndDate: 'June 16',
  hasData: true,
  eventsCount: 84_211,
};
