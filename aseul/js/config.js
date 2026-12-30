// The address of the rank server, e.g. 'https://ganbal-rank.yourname.workers.dev' (no slash at the end).
// How to put the server online is written at the top of server/wrangler.jsonc.
// Left empty, the game does not talk to any server: the daily board shows the AI rivals only.
export const RANK_API = 'https://ganbal-rank.yhc7213.workers.dev';

// Ads (js/ads.js). With `client` empty the game shows no ads and no ad buttons at all.
// To see how the ad flows look without an ad account, open the game with ?ads=test.
export const ADS = {
  // The AdSense publisher id, e.g. 'ca-pub-1234567890123456'. The account has to be approved
  // for H5 Games Ads first (applied for separately from AdSense itself).
  client: '',
  test: false,      // true: Google's own mock ads instead of real ones, for a first try on the real site
  // The full-screen ad between two runs is kept rare on purpose:
  everyRuns: 6,     // at most once every this many finished runs
  gapSeconds: 300,  // never sooner than this after any other ad
  firstRuns: 10,    // and not at all until the player has played this many runs
};
