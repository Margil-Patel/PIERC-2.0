import React, { useState, useEffect } from 'react';
import { useSiteData } from '../../context/SiteDataContext';

export default function LinkedInSyncPanel({ onNotify }) {
  const { siteData, updateSection, tokenStorageKey } = useSiteData();
  const [feedUrl, setFeedUrl] = useState(siteData.linkedinFeedUrl || '');
  const [postUrlInput, setPostUrlInput] = useState('');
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
    setFeedUrl(siteData.linkedinFeedUrl || '');
  }, [siteData.linkedinFeedUrl]);

  useEffect(() => {
    let active = true;
    async function loadStatus() {
      try {
        const res = await fetch('/api/linkedin-posts?limit=6', { cache: 'no-store' });
        const ct = res.headers.get('content-type') || '';
        if (res.ok && ct.includes('application/json')) {
          const json = await res.json();
          if (active) {
            setStatusInfo({
              source: json.source || 'linkedin-synced',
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

  const handleImportPostUrl = async (e) => {
    e.preventDefault();
    if (!postUrlInput.trim()) return;
    setErrorMsg('');
    setBusy(true);

    try {
      const res = await fetch('/api/linkedin-posts', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${getToken()}`,
        },
        body: JSON.stringify({ action: 'import-url', postUrl: postUrlInput.trim() }),
      });

      const ct = res.headers.get('content-type') || '';
      if (!ct.includes('application/json')) {
        throw new Error('Server API unavailable on static hosting. Use "+ Add Pinned Post" below to add it directly.');
      }
      const json = await res.json();
      if (!res.ok) {
        throw new Error(json.error || 'Failed to import post from LinkedIn URL.');
      }

      if (json.persisted === 'client-only' && Array.isArray(json.posts)) {
        const existingPinned = Array.isArray(siteData.customAnnouncements) ? siteData.customAnnouncements : [];
        const newPosts = json.posts.slice(0, json.importedCount || 1);
        const deduped = [
          ...newPosts,
          ...existingPinned.filter(
            (p) => !newPosts.some((n) => n.id === p.id || n.postUrl === p.postUrl)
          ),
        ];
        await updateSection('customAnnouncements', deduped);
      }

      setStatusInfo({
        source: json.source || 'linkedin-post-import',
        syncedAt: json.syncedAt || new Date().toISOString(),
        count: Array.isArray(json.posts) ? json.posts.length : 6,
        live: true,
        posts: Array.isArray(json.posts) ? json.posts : statusInfo.posts,
      });
      setPostUrlInput('');
      const count = json.importedCount || 1;
      onNotify?.(
        `Fetched ${count} post${count > 1 ? 's' : ''} from LinkedIn and updated Latest 6!${
          json.failedCount ? ` (${json.failedCount} skipped)` : ''
        }`
      );
    } catch (err) {
      setErrorMsg(err.message || 'Unable to import LinkedIn post.');
    } finally {
      setBusy(false);
    }
  };

  const handleSaveAndSyncFeed = async (e) => {
    e.preventDefault();
    setErrorMsg('');

    const trimmedFeed = feedUrl.trim();
    if (trimmedFeed && /^https?:\/\/(?:www\.)?linkedin\.com\//i.test(trimmedFeed)) {
      setErrorMsg(
        'LinkedIn URLs cannot act as an RSS/JSON Feed directly because LinkedIn blocks unauthenticated page fetches (HTTP 403). Paste an RSS.app, SociableKIT, Juicer, or Curator URL here — or paste single post URLs above.'
      );
      return;
    }

    setBusy(true);

    try {
      await updateSection('linkedinFeedUrl', trimmedFeed);
      const res = await fetch('/api/linkedin-posts', {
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
        if (!res.ok) throw new Error(json.error || 'Feed sync failed.');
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
          onNotify?.(json.message || 'Feed URL saved. No new live posts returned yet.');
        }
      } else {
        onNotify?.('Feed URL saved.');
      }
    } catch (err) {
      setErrorMsg(err.message || 'Unable to sync feed.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="p-6 rounded-2xl bg-white border border-slate-200 shadow-xs space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-100 pb-4">
        <div>
          <h3 className="text-base font-extrabold text-slate-900">LinkedIn Sync Pipeline</h3>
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
          {statusInfo.live ? 'Live Feed Connected' : 'Synced Store / Manual Import'}
        </span>
      </div>

      {errorMsg && (
        <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs font-semibold">
          {errorMsg}
        </div>
      )}

      {/* Import 1–6 Posts from LinkedIn URLs */}
      <form onSubmit={handleImportPostUrl} className="space-y-2">
        <label className="block text-xs font-bold uppercase tracking-wider text-slate-700">
          Import Latest 1–6 Posts by LinkedIn Post URLs (One per line, No API Key Needed)
        </label>
        <div className="flex flex-col sm:flex-row gap-2.5 items-stretch sm:items-end">
          <textarea
            rows={2}
            required
            value={postUrlInput}
            onChange={(e) => setPostUrlInput(e.target.value)}
            placeholder="Paste 1 to 6 LinkedIn post URLs (one per line):&#10;https://www.linkedin.com/posts/pierc-parul-university_..."
            className="flex-1 px-3.5 py-2 rounded-xl bg-slate-50 border border-slate-300 text-xs sm:text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-rose-500 focus:bg-white"
          />
          <button
            type="submit"
            disabled={busy}
            className="px-5 py-2.5 rounded-xl bg-rose-600 hover:bg-rose-700 disabled:opacity-60 text-white text-xs font-bold uppercase tracking-wider shrink-0 transition-colors"
          >
            {busy ? 'Fetching...' : 'Fetch & Update Posts'}
          </button>
        </div>
      </form>

      {/* Auto-Sync External Feed URL */}
      <form onSubmit={handleSaveAndSyncFeed} className="space-y-2 pt-2 border-t border-slate-100">
        <label className="block text-xs font-bold uppercase tracking-wider text-slate-700">
          Automated Feed URL (RSS.app XML/JSON, SociableKIT, Juicer, Curator)
        </label>
        <div className="flex flex-col sm:flex-row gap-2.5">
          <input
            type="url"
            value={feedUrl}
            onChange={(e) => setFeedUrl(e.target.value)}
            placeholder="https://rss.app/feeds/your-pierc-feed.xml or https://api.sociablekit.com/..."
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
            Automatic background polling is paused because neither an external RSS/JSON Feed URL nor{' '}
            <code className="font-mono">LINKEDIN_ACCESS_TOKEN</code> is configured yet (LinkedIn returns HTTP 403 to direct unauthenticated company-page requests).
          </p>
        )}
      </form>

      {/* Current Top 6 Preview */}
      {statusInfo.posts.length > 0 && (
        <div className="pt-3 border-t border-slate-100 space-y-2">
          <div className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
            Currently Active Synced Posts (Newest First)
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
            {statusInfo.posts.slice(0, 6).map((post, idx) => (
              <div
                key={post.id || idx}
                className="p-2.5 rounded-xl bg-slate-50 border border-slate-200 flex items-start justify-between gap-2 text-xs"
              >
                <div className="min-w-0">
                  <div className="font-bold text-slate-800">
                    #{idx + 1} • {post.publishedAt ? new Date(post.publishedAt).toLocaleDateString('en-IN') : 'Recent'}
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
