import { useQuery } from '@tanstack/react-query';
import { createFileRoute } from '@tanstack/react-router';
import { PolarConnectCard } from '@/components/payments/polar-connect';
import { Skeleton } from '@/components/skeleton';
import { useAppParams } from '@/hooks/use-app-params';
import { useTRPC } from '@/integrations/trpc/react';

export const Route = createFileRoute(
  '/_app/$organizationId/$projectId/settings/_tabs/payments'
)({
  component: PaymentsSettings,
});

function PaymentsSettings() {
  const { projectId } = useAppParams();
  const trpc = useTRPC();
  const { data: setup, isError } = useQuery(
    trpc.paymentConnections.getSetup.queryOptions({ projectId })
  );

  if (isError) {
    return (
      <p className="text-muted-foreground text-sm">
        Payment settings could not be loaded. Reload the page to try again.
      </p>
    );
  }
  if (!setup) {
    return <Skeleton className="h-56 max-w-screen-md" />;
  }
  if (!setup.available) {
    return (
      <p className="text-muted-foreground text-sm">
        Payment connections need the Cloudflare Workers deployment of
        FlarePanel.
      </p>
    );
  }
  return (
    <PolarConnectCard
      connection={
        setup.connections.find((item) => item.provider === 'polar') ?? null
      }
      projectId={projectId}
    />
  );
}
