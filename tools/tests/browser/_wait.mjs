/* Click a thing once it is actually there and willing.

   Several suites clicked a locator the moment they asked for it. Alone
   that is almost always fine; with ten suites sharing two cores, a
   panel can still be rendering, or render its controls disabled for a
   moment while it works out what is reachable. The failures moved
   around the suite from run to run, which is the shape of a race and
   not of a bug. */
export const clickWhenReady = async (p, locator, what = "it", tries = 60) => {
  for (let i = 0; i < tries; i++) {
    if ((await locator.count()) && !(await locator.isDisabled().catch(() => false))) {
      await locator.click();
      return true;
    }
    await p.waitForTimeout(250);
  }
  throw new Error(`gave up waiting for ${what}`);
};
