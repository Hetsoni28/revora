/**
 * Tells Bing and the other IndexNow search engines which pages to re-read (Google doesn't take part).
 * Run after a deploy that changes content:  npm run indexnow
 * The key is public by design: search engines check it against /a51990a5b3858590e0bae53a9543b7cc.txt on the site.
 */
const SITE = 'https://www.revorahealthcare.com';
const KEY = 'a51990a5b3858590e0bae53a9543b7cc';

const sitemap = await (await fetch(`${SITE}/sitemap.xml`)).text();
const urlList = [...sitemap.matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => m[1]);
const keyLocation = `${SITE}/${KEY}.txt`;
const live = await fetch(keyLocation);
if (!live.ok || (await live.text()).trim() !== KEY) throw new Error(`Key file isn't live yet: ${keyLocation}`);

const res = await fetch('https://api.indexnow.org/indexnow', {
  method: 'POST',
  headers: { 'Content-Type': 'application/json; charset=utf-8' },
  body: JSON.stringify({ host: new URL(SITE).host, key: KEY, keyLocation, urlList }),
});
console.log(`IndexNow: ${urlList.length} pages sent, answer ${res.status} ${res.statusText} (200 or 202 means accepted)`);
if (!res.ok) process.exit(1);
