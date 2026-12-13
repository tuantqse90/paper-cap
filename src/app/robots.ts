import type { MetadataRoute } from 'next';

// The bots that draw a link preview when a page is shared: they read one page, for a person.
const PREVIEWS = ['Twitterbot', 'facebookexternalhit', 'TelegramBot', 'Discordbot', 'Slackbot', 'LinkedInBot', 'WhatsApp'];

/**
 * Crawlers may read the boards. A token page reads up to 200 pools and a wallet page hundreds more,
 * so a crawler walking every link would spend the day's CoinGecko calls: those pages are for people.
 */
export default function robots(): MetadataRoute.Robots {
  return {
    rules: [
      { userAgent: PREVIEWS, allow: '/', disallow: ['/api/', '/go', '/widget/'] },
      { userAgent: '*', allow: '/', disallow: ['/token/', '/wallet/', '/embed?', '/api/', '/go', '/widget/'] },
    ],
  };
}
