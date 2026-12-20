/**
 * PIERC LinkedIn Posts Sync Script
 * Fetches up to the latest 6 posts from PIERC's LinkedIn feed pipeline and
 * writes them to public/data/linkedin-posts.json and src/data/piercLinkedInPosts.json.
 *
 * Usage:
 *   npm run sync-linkedin
 *   LINKEDIN_FEED_URL="https://..." node scripts/syncLinkedInPosts.js
 */

import { DEFAULT_POST_LIMIT, fetchLiveLinkedInPosts, writeSyncedPostsFiles } from '../lib/linkedinFeed.js';

async function main() {
  const strict = process.argv.includes('--strict');
  console.log('[sync-linkedin] Checking for latest PIERC LinkedIn posts...');

  const result = await fetchLiveLinkedInPosts({ limit: DEFAULT_POST_LIMIT });

  if (!result.live) {
    const msg =
      '[sync-linkedin] No live LinkedIn source returned new posts (configure LINKEDIN_FEED_URL or LINKEDIN_ACCESS_TOKEN + LINKEDIN_ORG_ID for automated remote pulls). Kept existing synced 6 posts.';
    if (strict) {
      console.error(msg);
      process.exit(1);
    }
    console.log(msg);
    console.log(`[sync-linkedin] Verified ${result.posts.length} synced posts in store.`);
    return;
  }

  const { payload, changed } = writeSyncedPostsFiles(result.posts, result.source);
  console.log(
    `[sync-linkedin] Synced ${payload.posts.length} posts from ${result.source} (${changed ? 'updated' : 'no new posts'}).`
  );
}

main().catch((err) => {
  console.error('[sync-linkedin] Sync failed:', err);
  process.exit(1);
});
