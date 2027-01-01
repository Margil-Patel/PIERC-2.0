/**
 * PIERC Instagram Posts Sync Script
 * Fetches up to the latest 6 non-pinned posts/Reels from PIERC's Instagram pipeline,
 * caches media locally to avoid CDN token expiry, and updates both JSON stores.
 */

import {
  DEFAULT_POST_LIMIT,
  cacheInstagramMediaLocally,
  fetchLiveInstagramPosts,
  writeSyncedInstagramFiles,
} from '../lib/instagramFeed.js';

async function main() {
  const strict = process.argv.includes('--strict');
  console.log('[sync-instagram] Checking for latest @pierc_pu Instagram posts...');

  const result = await fetchLiveInstagramPosts({ limit: DEFAULT_POST_LIMIT });

  if (!result.live) {
    const msg =
      '[sync-instagram] No live Instagram source configured (set INSTAGRAM_ACCESS_TOKEN + INSTAGRAM_IG_USER_ID or INSTAGRAM_FEED_URL). Kept existing synced posts.';
    if (strict) {
      console.error(msg);
      process.exit(1);
    }
    console.log(msg);
    console.log(`[sync-instagram] Verified ${result.posts.length} synced posts in store.`);
    return;
  }

  const cached = await cacheInstagramMediaLocally(result.posts);
  const { payload, changed } = writeSyncedInstagramFiles(cached, result.source);
  console.log(
    `[sync-instagram] Synced ${payload.posts.length} posts from ${result.source} (${changed ? 'updated' : 'no new posts'}).`
  );
}

main().catch((err) => {
  console.error('[sync-instagram] Sync failed:', err);
  process.exit(1);
});
