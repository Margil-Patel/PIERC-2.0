import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';
import {
  ecosystemMetrics,
  fourPillars,
  flagshipPrograms,
  fabLabBays,
  fabLabInventory,
  flagshipPlatforms,
  regionalStudios,
  boardOfGovernors,
  operatingLeadership,
  incubatedStartups,
} from '../data/ecosystemData';

const STORAGE_KEY = 'pierc_site_content_v1';
const APPLICATIONS_KEY = 'pierc_applications_v1';
const TOKEN_KEY = 'pierc_admin_token_v1';
const EMAIL_KEY = 'pierc_admin_email_v1';

export const DEFAULT_ABOUT_DATA = {
  eyebrow: 'About Us',
  heading: 'Ideation – Innovation – Incubation',
  description:
    'Established in 2013, Entrepreneurship Development Cell (EDC) is one of the creative hubs of Parul University formed to support students and aspiring entrepreneurs in their entrepreneurial endeavors. EDC was established with an aim to foster the culture of Research, Innovation and Entrepreneurship in students and faculty members of the university. In 2015, the university registered a Section 8 company, Parul Innovation and Entrepreneurship Research Center (PIERC) as an incubator to formally extend its services and support to start-ups; from Idea Stage to Growth Stage. PIERC comprises a dedicated team of Incubation Managers and staff members that work towards developing the start-up and entrepreneurship ecosystem of the university and region. With the support from PIERC, a large number of entrepreneurs have successfully taken their startups to new heights.',
  videoUrl: 'https://www.youtube.com/embed/7egGSvYXBP8',
  vision:
    'To create a Startup Support System that enables 5% of our students to follow an entrepreneurial career and join the ranks of job creators, thereby contributing to the social and economic development of India.',
  missionPoints: [
    'Fostering an innovation culture and an entrepreneurial spirit on campus through a variety of initiatives and campaigns with the goal of inspiring our students to pursue entrepreneurial endeavors.',
    'Creating a strong Innovation Ecosystem to act as catalyst for entrepreneurship at Parul University by supporting innovative Startup ideas to build real value for the society.',
    'Developing synergy with all the stakeholders of Startup Ecosystem to set-up end-to-end Startup support system for better execution of ideas and innovations.',
  ],
};

export function createDefaultSiteData() {
  return {
    updatedAt: null,
    ecosystemMetrics: structuredClone(ecosystemMetrics),
    fourPillars: structuredClone(fourPillars),
    flagshipPrograms: structuredClone(flagshipPrograms),
    fabLabBays: structuredClone(fabLabBays),
    fabLabInventory: structuredClone(fabLabInventory),
    flagshipPlatforms: structuredClone(flagshipPlatforms),
    regionalStudios: structuredClone(regionalStudios),
    boardOfGovernors: structuredClone(boardOfGovernors),
    operatingLeadership: structuredClone(operatingLeadership),
    incubatedStartups: structuredClone(incubatedStartups),
    about: structuredClone(DEFAULT_ABOUT_DATA),
    linkedinFeedUrl: '',
    customAnnouncements: [],
    instagramFeedUrl: '',
    customInstagramPosts: [],
  };
}

function mergeWithDefaults(candidate) {
  const defaults = createDefaultSiteData();
  if (!candidate || typeof candidate !== 'object') return defaults;
  return {
    ...defaults,
    ...candidate,
    about: {
      ...defaults.about,
      ...(candidate.about || {}),
    },
    linkedinFeedUrl:
      candidate.linkedinFeedUrl &&
      String(candidate.linkedinFeedUrl).trim() &&
      !String(candidate.linkedinFeedUrl).includes('rss.app/feeds/UYQv91nbGEVzf6Q9.xml')
        ? String(candidate.linkedinFeedUrl).trim()
        : defaults.linkedinFeedUrl,
    customAnnouncements: Array.isArray(candidate.customAnnouncements)
      ? candidate.customAnnouncements
      : defaults.customAnnouncements,
    instagramFeedUrl:
      candidate.instagramFeedUrl && String(candidate.instagramFeedUrl).trim()
        ? String(candidate.instagramFeedUrl).trim()
        : defaults.instagramFeedUrl,
    customInstagramPosts: Array.isArray(candidate.customInstagramPosts)
      ? candidate.customInstagramPosts
      : defaults.customInstagramPosts,
  };
}

function readLocalJson(key, fallback = null) {
  try {
    const raw = localStorage.getItem(key);
    return raw ? JSON.parse(raw) : fallback;
  } catch {
    return fallback;
  }
}

function writeLocalJson(key, value) {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // Ignore storage quota issues
  }
}

function mergeApplicationsList(remoteList = [], localList = []) {
  const byKey = new Map();
  for (const item of [...remoteList, ...localList]) {
    if (!item) continue;
    const key = item.id || item.trackingId;
    if (!key) continue;
    if (!byKey.has(key)) {
      byKey.set(key, item);
    }
  }
  return Array.from(byKey.values()).sort((a, b) => {
    const ta = Date.parse(a.submittedAt || '') || 0;
    const tb = Date.parse(b.submittedAt || '') || 0;
    return tb - ta;
  });
}

const SiteDataContext = createContext(null);

export function SiteDataProvider({ children }) {
  const [siteData, setSiteData] = useState(() => mergeWithDefaults(readLocalJson(STORAGE_KEY)));
  const [applications, setApplications] = useState(() => readLocalJson(APPLICATIONS_KEY, []) || []);
  const [persistStatus, setPersistStatus] = useState('idle');

  useEffect(() => {
    let active = true;

    async function hydrateFromRemote() {
      const local = readLocalJson(STORAGE_KEY);
      const localTime = local?.updatedAt ? Date.parse(local.updatedAt) : 0;

      for (const endpoint of ['/api/admin-content', '/data/site-content.json']) {
        try {
          const res = await fetch(endpoint, { cache: 'no-store' });
          const ct = res.headers.get('content-type') || '';
          if (!res.ok || !ct.includes('application/json')) continue;
          const json = await res.json();
          const remote = endpoint.includes('/api/') ? json?.data : json;
          if (!remote || typeof remote !== 'object') continue;

          const remoteTime = remote.updatedAt ? Date.parse(remote.updatedAt) : 0;
          if (active && (!local || remoteTime >= localTime)) {
            const merged = mergeWithDefaults(remote);
            setSiteData(merged);
            writeLocalJson(STORAGE_KEY, merged);
          }
          break;
        } catch {
          // Try next source
        }
      }
    }

    hydrateFromRemote();
    return () => {
      active = false;
    };
  }, []);

  const persistSiteData = useCallback(async (nextData, tokenOverride) => {
    const stamped = mergeWithDefaults({
      ...nextData,
      updatedAt: new Date().toISOString(),
    });

    setSiteData(stamped);
    writeLocalJson(STORAGE_KEY, stamped);

    const token = tokenOverride || sessionStorage.getItem(TOKEN_KEY) || '';
    if (!token) {
      setPersistStatus('saved-local');
      return { ok: true, persisted: 'local' };
    }

    try {
      const res = await fetch('/api/admin-content', {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify(stamped),
      });

      const ct = res.headers.get('content-type') || '';
      if (res.ok && ct.includes('application/json')) {
        const result = await res.json();
        setPersistStatus(result.persisted === 'server' ? 'saved-server' : 'saved-local');
        return result;
      }
    } catch {
      // Fall back to local persistence
    }

    setPersistStatus('saved-local');
    return { ok: true, persisted: 'local' };
  }, []);

  const updateSection = useCallback(
    async (sectionKey, value, tokenOverride) => {
      const nextData = {
        ...siteData,
        [sectionKey]: value,
      };
      return persistSiteData(nextData, tokenOverride);
    },
    [siteData, persistSiteData]
  );

  const resetToDefaults = useCallback(
    async (tokenOverride) => {
      try {
        localStorage.removeItem(STORAGE_KEY);
      } catch {
        // Ignore
      }
      const defaults = createDefaultSiteData();
      return persistSiteData(defaults, tokenOverride);
    },
    [persistSiteData]
  );

  const importSiteData = useCallback(
    async (imported, tokenOverride) => {
      const merged = mergeWithDefaults(imported);
      return persistSiteData(merged, tokenOverride);
    },
    [persistSiteData]
  );

  const refreshApplications = useCallback(async (tokenOverride) => {
    const token = tokenOverride || sessionStorage.getItem(TOKEN_KEY) || '';
    const localApps = readLocalJson(APPLICATIONS_KEY, []) || [];

    if (!token || token.startsWith('local-')) {
      setApplications(localApps);
      return localApps;
    }

    try {
      const res = await fetch('/api/applications', {
        headers: { Authorization: `Bearer ${token}` },
        cache: 'no-store',
      });
      const ct = res.headers.get('content-type') || '';
      if (res.ok && ct.includes('application/json')) {
        const json = await res.json();
        const merged = mergeApplicationsList(json.applications || [], localApps);
        setApplications(merged);
        writeLocalJson(APPLICATIONS_KEY, merged);
        return merged;
      }
    } catch {
      // Fallback to local
    }

    setApplications(localApps);
    return localApps;
  }, []);

  const submitApplication = useCallback(async (payload) => {
    const localRecord = {
      id: payload.id || `app-${Date.now()}-${Math.floor(Math.random() * 10000)}`,
      trackingId: payload.trackingId || `PIERC-2026-${Math.floor(100000 + Math.random() * 900000)}`,
      submittedAt: payload.submittedAt || new Date().toISOString(),
      applicationType: payload.applicationType || 'Incubation / Cohort',
      status: 'New',
      candidateName: String(payload.candidateName || payload.founderName || payload.name || '').trim(),
      startupOrTopic: String(payload.startupOrTopic || payload.startupName || payload.projectTitle || payload.expertise || '').trim(),
      programOrTrack: String(payload.programOrTrack || payload.program || payload.role || payload.bay || '').trim(),
      sector: String(payload.sector || payload.expertise || payload.bay || '').trim(),
      stage: String(payload.stage || payload.dateSlot || payload.experienceYears || '').trim(),
      fundingNeeded: String(payload.fundingNeeded || payload.timeSlot || payload.investmentInterest || '').trim(),
      hasPatent: String(payload.hasPatent || '').trim(),
      affiliation: String(payload.affiliation || '').trim(),
      email: String(payload.email || '').trim(),
      phone: String(payload.phone || '').trim(),
      pitchOrNotes: String(payload.pitchOrNotes || payload.pitchSummary || payload.notes || '').trim(),
      deckOrLinkedin: String(payload.deckOrLinkedin || payload.deckLink || payload.linkedin || '').trim(),
    };

    let savedRecord = localRecord;
    try {
      const res = await fetch('/api/applications', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(localRecord),
      });
      const ct = res.headers.get('content-type') || '';
      if (res.ok && ct.includes('application/json')) {
        const json = await res.json();
        if (json?.application) savedRecord = json.application;
      }
    } catch {
      // Saved locally
    }

    const existing = readLocalJson(APPLICATIONS_KEY, []) || [];
    const next = mergeApplicationsList([savedRecord], existing);
    setApplications(next);
    writeLocalJson(APPLICATIONS_KEY, next);
    return savedRecord;
  }, []);

  const updateApplicationStatus = useCallback(async (id, status, tokenOverride) => {
    const next = (readLocalJson(APPLICATIONS_KEY, []) || []).map((item) =>
      item.id === id ? { ...item, status } : item
    );
    setApplications(next);
    writeLocalJson(APPLICATIONS_KEY, next);

    const token = tokenOverride || sessionStorage.getItem(TOKEN_KEY) || '';
    if (token && !token.startsWith('local-')) {
      try {
        await fetch('/api/applications', {
          method: 'PATCH',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify({ id, status }),
        });
      } catch {
        // Already updated locally
      }
    }
  }, []);

  const deleteApplication = useCallback(async (id, tokenOverride) => {
    const next = (readLocalJson(APPLICATIONS_KEY, []) || []).filter((item) => item.id !== id);
    setApplications(next);
    writeLocalJson(APPLICATIONS_KEY, next);

    const token = tokenOverride || sessionStorage.getItem(TOKEN_KEY) || '';
    if (token && !token.startsWith('local-')) {
      try {
        await fetch('/api/applications', {
          method: 'DELETE',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify({ id }),
        });
      } catch {
        // Already removed locally
      }
    }
  }, []);

  return (
    <SiteDataContext.Provider
      value={{
        siteData,
        applications,
        persistStatus,
        updateSection,
        persistSiteData,
        resetToDefaults,
        importSiteData,
        refreshApplications,
        submitApplication,
        updateApplicationStatus,
        deleteApplication,
        tokenStorageKey: TOKEN_KEY,
        emailStorageKey: EMAIL_KEY,
      }}
    >
      {children}
    </SiteDataContext.Provider>
  );
}

export function useSiteData() {
  const ctx = useContext(SiteDataContext);
  if (!ctx) {
    return {
      siteData: createDefaultSiteData(),
      applications: [],
      persistStatus: 'idle',
      updateSection: async () => ({ ok: false }),
      persistSiteData: async () => ({ ok: false }),
      resetToDefaults: async () => ({ ok: false }),
      importSiteData: async () => ({ ok: false }),
      refreshApplications: async () => [],
      submitApplication: async (p) => p,
      updateApplicationStatus: async () => {},
      deleteApplication: async () => {},
      tokenStorageKey: TOKEN_KEY,
      emailStorageKey: EMAIL_KEY,
    };
  }
  return ctx;
}
