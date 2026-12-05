/* ---------------------------------------------------------------------
   WHERE THE SHARED CAMPAIGN LIVES

   Only the database URL is needed. Firebase asks for an apiKey when you
   use Auth, Storage or Analytics; this campaign uses the Realtime
   Database alone, so there is no web app to register and no key to
   paste. That is why the setup is three lines rather than eight.

   Neither value is a secret — they identify the database, they do not
   open it. What decides who may read and write is the database rules.

   To point at a different database: Firebase console → your project →
   Build → Realtime Database, and copy the URL shown above the data.
--------------------------------------------------------------------- */

export const FIREBASE = {
  databaseURL: "https://oldworld-d81c1-default-rtdb.europe-west1.firebasedatabase.app",
  projectId: "oldworld-d81c1",
};

/* Everyone who types this code is in the same campaign. Change it and
   you start a fresh one, leaving the old campaign untouched.
   A code can also be put in the link: index.html#agincourt */
export const DEFAULT_CAMPAIGN_CODE = "oldworld";
