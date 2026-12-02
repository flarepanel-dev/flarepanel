import {
  INVITE_HEADER,
  zSignUpEmail,
} from '@flarepanel/core/modules/auth/auth.constants';
import { zodResolver } from '@hookform/resolvers/zod';
import { useMutation } from '@tanstack/react-query';
import { useState } from 'react';
import {
  type SubmitErrorHandler,
  type SubmitHandler,
  useForm,
} from 'react-hook-form';
import { toast } from 'sonner';
import type { z } from 'zod';
import { InputWithLabel, WithLabel } from '../forms/input-with-label';
import { Button } from '../ui/button';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '../ui/select';
import { PasswordInput } from './password-input';
import { unwrap, useAuthClient } from '@/integrations/auth/client';
import { failureReason, trackFunnel } from '@/utils/funnel-tracking';

const validator = zSignUpEmail;

/**
 * Optional "how did you hear about us" answer. Fixed choices so the answers
 * group in reports; it goes out only as a property on the sign-up event and
 * is not stored with the account.
 */
export const HEARD_FROM_OPTIONS = [
  { value: 'search', label: 'Google or another search engine' },
  { value: 'ai_assistant', label: 'ChatGPT, Claude or another AI' },
  { value: 'github', label: 'GitHub' },
  { value: 'reddit', label: 'Reddit' },
  { value: 'hacker_news', label: 'Hacker News' },
  { value: 'x', label: 'X (Twitter)' },
  { value: 'youtube', label: 'YouTube' },
  { value: 'plugin_marketplace', label: 'WordPress, Framer or Webflow' },
  { value: 'cloudflare', label: 'Cloudflare community or docs' },
  { value: 'friend', label: 'A friend or colleague' },
  { value: 'other', label: 'Somewhere else' },
] as const;
type IForm = z.infer<typeof validator>;

export function SignUpEmailForm({
  inviteId,
  onVerificationSent,
}: {
  inviteId: string | undefined;
  /** No session yet: the address must be verified through the emailed link. */
  onVerificationSent: (email: string) => void;
}) {
  const authClient = useAuthClient();
  const [heardFrom, setHeardFrom] = useState<string>();
  const mutation = useMutation({
    mutationFn: ({ firstName, lastName, email, password }: IForm) =>
      unwrap(
        authClient.signUp.email(
          {
            email,
            password,
            name: `${firstName} ${lastName}`,
            firstName,
            lastName,
          },
          { headers: inviteId ? { [INVITE_HEADER]: inviteId } : undefined }
        )
      ),
    onSuccess(data, variables) {
      // No token: this install verifies email first. (An address that is
      // already registered gets the same answer, so it reveals no account.)
      const verificationRequired = !data.token;
      trackFunnel('auth_signup_succeeded', {
        provider: 'email',
        hasInvite: Boolean(inviteId),
        verificationRequired,
        heardFrom,
      });
      if (verificationRequired) {
        onVerificationSent(variables.email);
        return;
      }
      toast.success('Successfully signed up');
      window.location.href = '/';
    },
    onError(error) {
      trackFunnel('auth_signup_failed', {
        provider: 'email',
        reason: failureReason(error),
      });
      toast.error(error.message);
    },
  });
  const form = useForm<IForm>({
    resolver: zodResolver(validator),
  });
  const onSubmit: SubmitHandler<IForm> = (values) => {
    trackFunnel('auth_provider_clicked', { page: 'signup', provider: 'email' });
    mutation.mutate(values);
  };
  const onInvalid: SubmitErrorHandler<IForm> = (errors) => {
    trackFunnel('auth_form_invalid', {
      page: 'signup',
      fields: Object.keys(errors),
    });
  };
  return (
    <form
      className="col gap-5"
      method="post"
      onSubmit={form.handleSubmit(onSubmit, onInvalid)}
    >
      <div className="grid gap-4 sm:grid-cols-2">
        <InputWithLabel
          autoComplete="given-name"
          label="First name"
          placeholder="Ada"
          size="xl"
          type="text"
          {...form.register('firstName')}
          error={form.formState.errors.firstName?.message}
        />
        <InputWithLabel
          autoComplete="family-name"
          label="Last name"
          placeholder="Lovelace"
          size="xl"
          type="text"
          {...form.register('lastName')}
          error={form.formState.errors.lastName?.message}
        />
      </div>
      <InputWithLabel
        autoComplete="email"
        inputMode="email"
        label="Email"
        placeholder="you@company.com"
        size="xl"
        type="email"
        {...form.register('email')}
        error={form.formState.errors.email?.message}
      />
      <PasswordInput
        autoComplete="new-password"
        hint="At least 8 characters"
        label="Password"
        placeholder="Pick a strong password"
        size="xl"
        {...form.register('password')}
        error={form.formState.errors.password?.message}
      />
      <WithLabel
        id="heard-from"
        label="How did you hear about FlarePanel? (optional)"
      >
        <Select onValueChange={setHeardFrom} value={heardFrom}>
          <SelectTrigger
            className="w-full text-base data-[size=default]:h-11"
            id="heard-from"
          >
            <SelectValue placeholder="Choose one" />
          </SelectTrigger>
          <SelectContent>
            {HEARD_FROM_OPTIONS.map((option) => (
              <SelectItem key={option.value} value={option.value}>
                {option.label}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </WithLabel>
      <Button
        className="mt-1 w-full"
        loading={mutation.isPending}
        size="xl"
        type="submit"
      >
        Create account
      </Button>
    </form>
  );
}
