import React, { useState, useEffect } from 'react';
import { useSiteData } from '../../context/SiteDataContext';

export default function InstagramSyncPanel({ onNotify }) {
  const { siteData, updateSection, tokenStorageKey } = useSiteData();
  const [feedUrl, setFeedUrl] = useState(siteData.instagramFeedUrl || '');
  const [statusInfo, setStatusInfo] = useState({
    source: '',
    syncedAt: '',
    count: 6,
    live: false,
    posts: [],
  });
  const [busy, setBusy] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  useEffect(() => {
    setFeedUrl(siteData.instagramFeedUrl || '');
  }, [siteData.instagramFeedUrl]);

  useEffect(() => {
    let active = true;
    async function loadStatus() {
      try {
        const res = await fetch('/api/instagram-posts?limit=6', { cache: 'no-store' });
        const ct = res.headers.get('content-type') || '';
        if (res.ok && ct.includes('application/json')) {
          const json = await res.json();
          if (active) {
            setStatusInfo({
              source: json.source || 'instagram-synced',
              syncedAt: json.syncedAt || '',
              count: Array.isArray(json.posts) ? json.posts.length : 0,
              live: Boolean(json.live),
              posts: Array.isArray(json.posts) ? json.posts : [],
            });
          }
        }
      } catch {
        // Ignore
      }
    }
    loadStatus();
    return () => {
      active = false;
    };
  }, []);

  const getToken = () => sessionStorage.getItem(tokenStorageKey) || '';

  const handleSaveAndSyncFeed = async (e) => {
    e.preventDefault();
    setErrorMsg('');

    const trimmedFeed = feedUrl.trim();
    if (trimmedFeed && /^https?:\/\/(?:www\.)?instagram\.com\//i.test(trimmedFeed)) {
      setErrorMsg(
        'Instagram profile/post URLs cannot act as an Automated Feed URL directly. Provide an RSS/JSON feed URL or configure INSTAGRAM_ACCESS_TOKEN + INSTAGRAM_IG_USER_ID.'
      );
      return;
    }

    setBusy(true);
    try {
      await updateSection('instagramFeedUrl', trimmedFeed);
      const res = await fetch('/api/instagram-posts', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${getToken()}`,
        },
        body: JSON.stringify({ action: 'sync', feedUrl: trimmedFeed }),
      });
      const ct = res.headers.get('content-type') || '';
      if (ct.includes('application/json')) {
        const json = await res.json();
        if (!res.ok) throw new Error(json.error || 'Instagram sync failed.');
        setStatusInfo({
          source: json.source || statusInfo.source,
          syncedAt: json.syncedAt || statusInfo.syncedAt,
          count: Array.isArray(json.posts) ? json.posts.length : statusInfo.count,
          live: Boolean(json.live),
          posts: Array.isArray(json.posts) ? json.posts : statusInfo.posts,
        });
        if (json.live) {
          onNotify?.(`Synced ${json.posts?.length || 6} live posts from ${json.source}!`);
        } else {
          onNotify?.(json.message || 'Instagram Feed URL saved.');
        }
      } else {
        onNotify?.('Instagram Feed URL saved.');
      }
    } catch (err) {
      setErrorMsg(err.message || 'Unable to sync Instagram feed.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="p-6 rounded-2xl bg-white border border-slate-200 shadow-xs space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-100 pb-4">
        <div>
          <h3 className="text-base font-extrabold text-slate-900">Instagram Sync Pipeline (@pierc_pu)</h3>
          <p className="text-xs text-slate-500 mt-0.5">
            Source: <span className="font-mono font-semibold text-slate-700">{statusInfo.source || 'synced'}</span> •{' '}
            {statusInfo.count} posts active
            {statusInfo.syncedAt ? ` • Last synced ${new Date(statusInfo.syncedAt).toLocaleString('en-IN')}` : ''}
          </p>
        </div>
        <span
          className={`px-3 py-1 rounded-full text-[10px] font-bold uppercase tracking-wider border self-start sm:self-auto ${
            statusInfo.live
              ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
              : 'bg-amber-50 text-amber-800 border-amber-200'
          }`}
        >
          {statusInfo.live ? 'Live API / Feed Connected' : 'Chrome Synced Store / Manual Pin'}
        </span>
      </div>

      {errorMsg && (
        <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs font-semibold">
          {errorMsg}
        </div>
      )}

      <form onSubmit={handleSaveAndSyncFeed} className="space-y-2">
        <label className="block text-xs font-bold uppercase tracking-wider text-slate-700">
          Automated Instagram Feed URL (RSS/JSON) or Graph API via Env
        </label>
        <div className="flex flex-col sm:flex-row gap-2.5">
          <input
            type="url"
            value={feedUrl}
            onChange={(e) => setFeedUrl(e.target.value)}
            placeholder="https://your-instagram-rss-or-json-feed.xml"
            className="flex-1 px-3.5 py-2.5 rounded-xl bg-slate-50 border border-slate-300 text-xs sm:text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-rose-500 focus:bg-white"
          />
          <button
            type="submit"
            disabled={busy}
            className="px-5 py-2.5 rounded-xl bg-slate-900 hover:bg-slate-800 disabled:opacity-60 text-white text-xs font-bold uppercase tracking-wider shrink-0 transition-colors"
          >
            {busy ? 'Syncing...' : 'Save & Sync Feed'}
          </button>
        </div>
        {!statusInfo.live && (
          <p className="text-[11px] text-amber-700">
            Currently serving cached local media &amp; synced posts (images &amp; Reels stored locally so Instagram CDN links never expire). Set{' '}
            <code className="font-mono">INSTAGRAM_ACCESS_TOKEN</code> + <code className="font-mono">INSTAGRAM_IG_USER_ID</code> or run the{' '}
            <strong>Daily PIERC Instagram Sync</strong> Chrome automation.
          </p>
        )}
      </form>

      {statusInfo.posts.length > 0 && (
        <div className="pt-3 border-t border-slate-100 space-y-2">
          <div className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
            Currently Active Top 6 Non-Pinned Posts (Newest First)
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
            {statusInfo.posts.slice(0, 6).map((post, idx) => (
              <div
                key={post.id || idx}
                className="p-2.5 rounded-xl bg-slate-50 border border-slate-200 flex items-start justify-between gap-2 text-xs"
              >
                <div className="min-w-0">
                  <div className="font-bold text-slate-800">
                    #{idx + 1} • {post.mediaType || 'post'} •{' '}
                    {post.publishedAt ? new Date(post.publishedAt).toLocaleDateString('en-IN') : 'Recent'}
                  </div>
                  <div className="text-slate-600 truncate">{post.text}</div>
                </div>
                {post.postUrl && (
                  <a
                    href={post.postUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="text-[10px] font-bold text-rose-600 hover:underline shrink-0"
                  >
                    Open
                  </a>
                )}
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
