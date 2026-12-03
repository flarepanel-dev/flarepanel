import { ArrowUpRight } from 'lucide-react';
import { HeroStage } from './product/hero-stage';
import { Container, EarlyAccessButton, GitHubButton } from './ui';
import { site } from '@/lib/site';

export function Hero() {
  return (
    <section aria-labelledby="hero-title" className="relative">
      <Container className="pt-10 sm:pt-12 lg:pt-11">
        <div className="grid gap-7 lg:grid-cols-[minmax(0,1fr)_380px] lg:items-end lg:gap-12 xl:grid-cols-[minmax(0,1fr)_400px]">
          <h1
            className="display max-w-[15ch] text-[44px] sm:text-[60px] lg:text-[74px] lg:leading-[0.97] xl:max-w-none"
            id="hero-title"
          >
            Your users, your traffic, <br className="hidden xl:block" />
            your&nbsp;Cloudflare.
          </h1>
          <div className="lg:pb-2">
            <p className="max-w-[52ch] text-[16px] text-muted leading-[1.6] sm:text-[17px]">
              Open-source web and product analytics that runs entirely on
              Cloudflare. Realtime dashboards, session replay, funnels and an AI
              analyst, with no servers or databases to run.
            </p>
            <div className="mt-5 flex flex-wrap gap-3">
              <GitHubButton />
              <EarlyAccessButton />
            </div>
            <a
              className="group mt-4 inline-flex items-center gap-2 text-[14px] text-soft transition-colors hover:text-paper"
              href={site.demo}
              rel="noopener"
            >
              <span aria-hidden className="relative flex size-2">
                <span className="absolute inline-flex size-full animate-ping rounded-full bg-[#ffb547] opacity-60 motion-reduce:animate-none" />
                <span className="relative inline-flex size-2 rounded-full bg-[#ffb547]" />
              </span>
              See our own dashboard, live, no sign-up
              <ArrowUpRight
                aria-hidden
                className="size-3.5 transition-transform duration-200 group-hover:translate-x-px group-hover:-translate-y-px"
              />
            </a>
          </div>
        </div>
      </Container>
      <Container className="relative mt-10 sm:mt-14 lg:mt-[60px]">
        <HeroStage />
      </Container>
    </section>
  );
}
