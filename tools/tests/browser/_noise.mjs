/* Console messages that are not the app's.

   Chrome reports a permissions-policy violation for an unload handler
   that none of our code registers — it is not in app.jsx, not in the
   built bundle, not in Tailwind. It surfaces only when a page is being
   torn down, which is why it struck one suite at a time and passed
   whenever that suite was run alone.

   Keep this list short and specific. A blanket filter would have
   hidden the real console errors these suites exist to catch. */
const NOT_OURS = [
  /unload is not allowed in this document/i,
];
export const isBrowserNoise = (text) => NOT_OURS.some((re) => re.test(String(text || "")));
