import type { IPaymentConnection } from '@flarepanel/core/modules/payment-connections/payment-connections.constants';
import { PAYMENT_METADATA_KEYS } from '@flarepanel/core/modules/payment-connections/payment-connections.constants';
import { ChevronDownIcon } from 'lucide-react';
import { needsMatchGuide } from './payment-summary';
import Syntax from '@/components/syntax';

const CODE = `// In the browser: send this with your checkout request
const sessionId = op.getSessionId();

// On your server: pass it to Polar
await polar.checkouts.create({
  products: [productId],
  metadata: { ${PAYMENT_METADATA_KEYS.sessionId}: sessionId },
});`;

/**
 * How to tie payments to visits. Open while payments miss a source, folded
 * once most of them have one.
 */
export function PaymentMatchGuide({
  connection,
}: {
  connection: IPaymentConnection;
}) {
  return (
    <details
      className="card group overflow-hidden"
      open={needsMatchGuide(connection)}
    >
      <summary className="flex cursor-pointer list-none items-center justify-between gap-2 px-4 py-3 font-medium text-sm">
        Show the source of every payment
        <ChevronDownIcon className="size-4 text-muted-foreground transition-transform group-open:rotate-180 motion-reduce:transition-none" />
      </summary>
      <div className="space-y-3 border-t p-4 text-sm">
        <p className="text-muted-foreground">
          Pass the visitor’s session ID into the checkout. New payments then go
          to the source that brought the customer.
        </p>
        <Syntax code={CODE} wrapLines />
        <p className="text-muted-foreground text-xs">
          Payments made before this change keep their source. Without the ID,
          FlarePanel looks for a visitor you identified with the same customer
          ID or email.
        </p>
      </div>
    </details>
  );
}
