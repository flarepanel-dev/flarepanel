import type { Metadata } from 'next';
import { IpLookup } from '@/components/tools/ip-lookup';
import { ToolFaq, ToolPage } from '@/components/tools/tool-page';
import { pageMetadata } from '@/lib/seo';

export const metadata: Metadata = pageMetadata({
  title: 'IP address lookup: find the location of any IP',
  description:
    'Free IP lookup: see the country, region and city of any IPv4 or IPv6 address, or of your own connection. No sign-up, nothing stored.',
  path: '/tools/ip-lookup',
});

const FAQ = [
  {
    q: 'How accurate is IP geolocation?',
    a: 'The country is right for the large majority of addresses. The region and especially the city are estimates: an address often maps to where its network provider routes traffic, which can be a nearby city or the provider’s main hub rather than where the person is.',
  },
  {
    q: 'Why does my own IP show a different city?',
    a: 'Mobile networks, VPNs, corporate networks and privacy relays send traffic out through shared gateways. The lookup sees the gateway’s address, so it shows where that gateway is.',
  },
  {
    q: 'Can I look up IPv6 addresses?',
    a: 'Yes. Enter an IPv4 address such as 203.0.113.7 or an IPv6 address such as 2001:db8::1. Private and local addresses, such as 192.168.x.x or ::1, have no public location and are shown as private.',
  },
  {
    q: 'How does FlarePanel use IP addresses in analytics?',
    a: 'FlarePanel looks up the country, region and city of a visit when it arrives and does not store the IP address. To count a visitor without a cookie, it uses a daily salted hash, so the address cannot be recovered from your analytics.',
  },
];

export default function IpLookupPage() {
  return (
    <ToolPage
      lede="See roughly where an IP address is: country, region and city. Leave the field empty to look up your own connection. We don't keep what you look up."
      path="/tools/ip-lookup"
      title="IP address lookup"
    >
      <IpLookup />
      <ToolFaq faq={FAQ} />
    </ToolPage>
  );
}
