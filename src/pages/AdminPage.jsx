import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { useSiteData } from '../context/SiteDataContext';
import ApplicationsPanel from '../components/admin/ApplicationsPanel';
import LinkedInSyncPanel from '../components/admin/LinkedInSyncPanel';
import InstagramSyncPanel from '../components/admin/InstagramSyncPanel';

const SECTION_CONFIGS = [
  {
    key: 'flagshipPrograms',
    label: 'Cohorts & Programs',
    icon: 'rocket_launch',
    kind: 'list',
    singular: 'Cohort / Program',
    description: 'Add new startup cohorts or edit/remove existing accelerators shown on Home, Programs, and Apply pages.',
    getTitle: (item) => item.title || 'Untitled Program',
    getSubtitle: (item) => `${item.badge || 'Program'} • ${item.status || 'Active'}${item.featured ? ' • Featured' : ''}`,
    defaults: () => ({
      id: `cohort-${Date.now()}`,
      featured: false,
      badge: 'New Cohort',
      status: 'Applications Open',
      statusColor: 'error',
      title: '',
      subtitle: '',
      icon: 'rocket_launch',
      description: '',
      features: ['Dedicated mentorship', 'Prototyping & lab support'],
      metrics: [],
      timeline: 'Applications Open',
      cta: 'Apply Now',
    }),
    fields: [
      { name: 'id', label: 'Slug / ID', type: 'text', placeholder: 'e.g. ai-cohort-2026' },
      { name: 'title', label: 'Cohort / Program Title *', type: 'text', required: true, placeholder: 'e.g. AI DeepTech Cohort 2026' },
      { name: 'subtitle', label: 'Subtitle', type: 'text', placeholder: 'e.g. Seed-to-Series A Acceleration' },
      { name: 'badge', label: 'Badge Label', type: 'text', placeholder: 'e.g. Featured Cohort / Specialized Track' },
      { name: 'status', label: 'Status Pill', type: 'text', placeholder: 'e.g. Applications Open' },
      { name: 'timeline', label: 'Timeline / Dates', type: 'text', placeholder: 'e.g. Cohort Starts: Q1 2027' },
      { name: 'cta', label: 'Button CTA Label', type: 'text', placeholder: 'e.g. Apply for Cohort' },
      { name: 'featured', label: 'Spotlight as Featured Hero Cohort', type: 'checkbox' },
      { name: 'description', label: 'Description *', type: 'textarea', required: true },
      { name: 'features', label: 'Key Features / Highlights (one per line)', type: 'lines' },
      { name: 'metrics', label: 'Spotlight Metrics (optional, up to 3)', type: 'metrics' },
    ],
  },
  {
    key: 'ecosystemMetrics',
    label: 'Impact Metrics',
    icon: 'analytics',
    kind: 'list',
    singular: 'Metric',
    description: 'Update audited impact numbers displayed in the Metrics Ribbon.',
    getTitle: (item) => `${item.value}${item.suffix || ''} — ${item.title}`,
    getSubtitle: (item) => item.category || 'Metric',
    defaults: () => ({
      category: 'Impact',
      value: '100+',
      suffix: '',
      title: '',
      description: '',
    }),
    fields: [
      { name: 'category', label: 'Category Tag', type: 'text', placeholder: 'e.g. Ventures' },
      { name: 'value', label: 'Display Value *', type: 'text', required: true, placeholder: 'e.g. 300+ or ₹15+' },
      { name: 'suffix', label: 'Unit Suffix', type: 'text', placeholder: 'e.g. Cr (optional)' },
      { name: 'title', label: 'Metric Title *', type: 'text', required: true, placeholder: 'e.g. Startups Incubated' },
      { name: 'description', label: 'Supporting Description', type: 'textarea' },
    ],
  },
  {
    key: 'flagshipPlatforms',
    label: 'Flagships & Events',
    icon: 'festival',
    kind: 'list',
    singular: 'Flagship Event',
    description: 'Manage flagship events and platforms (Vadodara Startup Festival, Hackathon, etc.).',
    getTitle: (item) => item.title || 'Untitled Event',
    getSubtitle: (item) => `${item.category || 'Event'} • ${item.tagline || ''}`,
    defaults: () => ({
      id: `event-${Date.now()}`,
      category: 'Annual Flagship',
      icon: 'festival',
      title: '',
      tagline: '',
      description: '',
      highlights: ['National Participation', 'Demo Booths'],
      badgeText: 'Explore Event →',
    }),
    fields: [
      { name: 'id', label: 'Slug / ID', type: 'text' },
      { name: 'title', label: 'Event Title *', type: 'text', required: true },
      { name: 'category', label: 'Category *', type: 'text', required: true, placeholder: 'e.g. Annual Flagship, Build Challenge' },
      { name: 'tagline', label: 'Tagline', type: 'text' },
      { name: 'icon', label: 'Material Icon Name', type: 'text', placeholder: 'e.g. festival, code, smart_toy' },
      { name: 'badgeText', label: 'Action Label', type: 'text', placeholder: 'e.g. Register Team →' },
      { name: 'description', label: 'Description *', type: 'textarea', required: true },
      { name: 'highlights', label: 'Highlight Tags (one per line)', type: 'lines' },
    ],
  },
  {
    key: 'regionalStudios',
    label: 'Regional Studios',
    icon: 'apartment',
    kind: 'list',
    singular: 'Startup Studio',
    description: 'Add or update regional startup studio hubs across Gujarat.',
    getTitle: (item) => item.name || 'Untitled Studio',
    getSubtitle: (item) => `${item.tag || ''} • ${item.lead || ''}`,
    defaults: () => ({
      id: `studio-${Date.now()}`,
      name: '',
      tag: 'Regional Hub',
      icon: 'apartment',
      location: '',
      description: '',
      lead: '',
      role: 'Centre Head',
      contact: 'pierc@paruluniversity.ac.in',
      stats: 'Startup Studio',
    }),
    fields: [
      { name: 'id', label: 'Slug / ID', type: 'text' },
      { name: 'name', label: 'Studio Name *', type: 'text', required: true },
      { name: 'tag', label: 'Tagline', type: 'text' },
      { name: 'location', label: 'Location Address *', type: 'text', required: true },
      { name: 'lead', label: 'Centre Lead', type: 'text' },
      { name: 'role', label: 'Lead Role', type: 'text' },
      { name: 'contact', label: 'Contact Email', type: 'text' },
      { name: 'stats', label: 'Badge Stats', type: 'text' },
      { name: 'icon', label: 'Material Icon Name', type: 'text' },
      { name: 'description', label: 'Description', type: 'textarea' },
    ],
  },
  {
    key: 'fabLabBays',
    label: 'FabLab Bays',
    icon: 'precision_manufacturing',
    kind: 'list',
    singular: 'FabLab Bay',
    description: 'Manage the prototyping bays shown in the FabLab section.',
    getTitle: (item) => `${item.name}: ${item.title}`,
    getSubtitle: (item) => item.category || 'FabLab Bay',
    defaults: () => ({
      id: `bay-${Date.now()}`,
      name: 'Prototyping Bay',
      title: '',
      description: '',
      category: 'Hardware Prototyping',
      icon: 'precision_manufacturing',
      image: '/images/fablab/3d-fabrication-suite.jpg',
      specs: ['Industrial grade tooling'],
    }),
    fields: [
      { name: 'id', label: 'ID', type: 'text' },
      { name: 'name', label: 'Bay Name *', type: 'text', required: true, placeholder: 'e.g. Prototyping Bay E' },
      { name: 'title', label: 'Suite Title *', type: 'text', required: true },
      { name: 'category', label: 'Category', type: 'text' },
      { name: 'image', label: 'Image Path / URL', type: 'text', placeholder: '/images/fablab/...' },
      { name: 'icon', label: 'Material Icon Name', type: 'text' },
      { name: 'description', label: 'Description', type: 'textarea' },
      { name: 'specs', label: 'Specifications (one per line)', type: 'lines' },
    ],
  },
  {
    key: 'fabLabInventory',
    label: 'FabLab Equipment',
    icon: 'build',
    kind: 'list',
    singular: 'Equipment Item',
    description: 'Manage individual machines shown on the /fablab equipment inventory grid.',
    getTitle: (item) => item.title || 'Untitled Equipment',
    getSubtitle: (item) => item.category || 'Hardware',
    defaults: () => ({
      key: `equip-${Date.now()}`,
      title: '',
      category: 'Hardware Prototyping',
      image: '/images/fablab/cnc-router.jpg',
    }),
    fields: [
      { name: 'key', label: 'Key', type: 'text' },
      { name: 'title', label: 'Equipment Title *', type: 'text', required: true },
      { name: 'category', label: 'Category *', type: 'text', required: true },
      { name: 'image', label: 'Image Path / URL', type: 'text' },
    ],
  },
  {
    key: 'boardOfGovernors',
    label: 'Board of Governors',
    icon: 'account_balance',
    kind: 'list',
    singular: 'Governor',
    description: 'Add, update, or remove Board of Governors members.',
    getTitle: (item) => item.name || 'Unnamed Governor',
    getSubtitle: (item) => item.role || '',
    defaults: () => ({
      id: String(Date.now()),
      name: '',
      role: '',
      bio: '',
      image: '',
      initials: 'PU',
    }),
    fields: [
      { name: 'name', label: 'Full Name *', type: 'text', required: true },
      { name: 'role', label: 'Designation / Role *', type: 'text', required: true },
      { name: 'initials', label: 'Fallback Initials', type: 'text', placeholder: 'e.g. DJ' },
      { name: 'image', label: 'Photo Path / URL', type: 'text', placeholder: '/images/governors/...' },
      { name: 'bio', label: 'Biography', type: 'textarea' },
    ],
  },
  {
    key: 'operatingLeadership',
    label: 'Operating Team',
    icon: 'groups',
    kind: 'list',
    singular: 'Team Member',
    description: 'Add, update, or remove PIERC operating leadership & staff members.',
    getTitle: (item) => item.name || 'Unnamed Member',
    getSubtitle: (item) => item.role || '',
    defaults: () => ({
      id: String(Date.now()),
      name: '',
      role: '',
      domain: '',
      image: '',
      linkedIn: '',
      facebook: '',
      initials: 'TM',
    }),
    fields: [
      { name: 'name', label: 'Full Name *', type: 'text', required: true },
      { name: 'role', label: 'Role / Position *', type: 'text', required: true },
      { name: 'initials', label: 'Fallback Initials', type: 'text' },
      { name: 'image', label: 'Photo URL', type: 'text' },
      { name: 'linkedIn', label: 'LinkedIn Profile URL', type: 'text' },
      { name: 'facebook', label: 'Facebook URL (optional)', type: 'text' },
    ],
  },
  {
    key: 'fourPillars',
    label: 'Ecosystem Pillars',
    icon: 'view_column',
    kind: 'list',
    singular: 'Pillar',
    description: 'Edit the strategic pillars (Ideation, Innovation, Incubation, Growth).',
    getTitle: (item) => `${item.number || ''} ${item.name || ''}`.trim(),
    getSubtitle: (item) => item.tagline || '',
    defaults: () => ({
      number: '05',
      name: '',
      icon: 'lightbulb',
      tagline: '',
      description: '',
      details: ['Key deliverable'],
    }),
    fields: [
      { name: 'number', label: 'Number', type: 'text', placeholder: '01' },
      { name: 'name', label: 'Pillar Name *', type: 'text', required: true },
      { name: 'tagline', label: 'Button Tagline', type: 'text' },
      { name: 'icon', label: 'Material Icon Name', type: 'text' },
      { name: 'description', label: 'Description', type: 'textarea' },
      { name: 'details', label: 'Details (one per line)', type: 'lines' },
    ],
  },
  {
    key: 'incubatedStartups',
    label: 'Incubated Startups',
    icon: 'storefront',
    kind: 'list',
    singular: 'Startup',
    description: 'Manage the portfolio of PIERC-incubated startups shown in the Startups Showcase.',
    getTitle: (item) => item.name || 'Unnamed Startup',
    getSubtitle: (item) => `${item.sector || ''} • ${item.highlight || item.founder || ''}`,
    defaults: () => ({
      id: `startup-${Date.now()}`,
      sector: 'DeepTech',
      name: '',
      founder: '',
      highlight: '',
      description: '',
    }),
    fields: [
      { name: 'name', label: 'Company Name *', type: 'text', required: true },
      { name: 'sector', label: 'Sector *', type: 'text', required: true },
      { name: 'founder', label: 'Founder(s)', type: 'text' },
      { name: 'highlight', label: 'Revenue / Grant / Deal Highlight', type: 'text' },
      { name: 'description', label: 'Description *', type: 'textarea', required: true },
    ],
  },
  {
    key: 'customAnnouncements',
    label: 'LinkedIn / Updates',
    icon: 'campaign',
    kind: 'list',
    singular: 'Pinned Post',
    description: 'Pin custom LinkedIn posts or announcements ahead of the synced 6-post feed.',
    getTitle: (item) => (item.text || '').slice(0, 68) + ((item.text || '').length > 68 ? '…' : ''),
    getSubtitle: (item) => `${item.authorName || 'PIERC'} • ${item.publishedAt || 'Just now'}`,
    defaults: () => ({
      id: `custom-post-${Date.now()}`,
      authorName: 'PIERC',
      authorAvatar: '/images/pierc-logo.jpg',
      text: '',
      imageUrl: '',
      videoUrl: '',
      publishedAt: new Date().toISOString(),
      postUrl: 'https://www.linkedin.com/company/pierc-parul-university/',
      likes: 0,
      comments: 0,
    }),
    fields: [
      { name: 'authorName', label: 'Author Name', type: 'text' },
      { name: 'text', label: 'Post Content *', type: 'textarea', required: true },
      { name: 'imageUrl', label: 'Post Image URL (optional)', type: 'text' },
      { name: 'videoUrl', label: 'Post Video URL (MP4, optional)', type: 'text' },
      { name: 'postUrl', label: 'LinkedIn Post Link', type: 'text' },
      { name: 'publishedAt', label: 'Publish Date (ISO or readable)', type: 'text' },
    ],
  },
  {
    key: 'customInstagramPosts',
    label: 'Instagram / Reels',
    icon: 'photo_camera',
    kind: 'list',
    singular: 'Pinned Instagram Post',
    description: 'Pin custom @pierc_pu Instagram posts or Reels ahead of the synced 6-post feed.',
    getTitle: (item) => (item.text || '').slice(0, 68) + ((item.text || '').length > 68 ? '…' : ''),
    getSubtitle: (item) => `${item.authorName || '@pierc_pu'} • ${item.publishedAt || 'Just now'}`,
    defaults: () => ({
      id: `ig-custom-${Date.now()}`,
      authorName: '@pierc_pu',
      authorAvatar: '/images/pierc-logo.jpg',
      text: '',
      imageUrl: '',
      videoUrl: '',
      publishedAt: new Date().toISOString(),
      postUrl: 'https://www.instagram.com/pierc_pu/',
      likes: 0,
      comments: 0,
    }),
    fields: [
      { name: 'authorName', label: 'Handle', type: 'text' },
      { name: 'text', label: 'Caption *', type: 'textarea', required: true },
      { name: 'imageUrl', label: 'Image / Poster URL (optional)', type: 'text' },
      { name: 'videoUrl', label: 'Reel Video URL (MP4, optional)', type: 'text' },
      { name: 'postUrl', label: 'Instagram Post Link', type: 'text' },
      { name: 'publishedAt', label: 'Publish Date (ISO or readable)', type: 'text' },
    ],
  },
  {
    key: 'about',
    label: 'About, Vision & Mission',
    icon: 'info',
    kind: 'singleton',
    description: 'Edit the About Us story, overview video URL, Vision statement, and Mission points.',
    fields: [
      { name: 'eyebrow', label: 'Eyebrow Label', type: 'text' },
      { name: 'heading', label: 'Heading *', type: 'text', required: true },
      { name: 'description', label: 'About Paragraph *', type: 'textarea', required: true },
      { name: 'videoUrl', label: 'YouTube Embed URL', type: 'text' },
      { name: 'vision', label: 'Our Vision *', type: 'textarea', required: true },
      { name: 'missionPoints', label: 'Our Mission Points (one per line)', type: 'lines' },
    ],
  },
];

function ItemEditorForm({ fields, initialValue, onSave, onCancel, title }) {
  const [draft, setDraft] = useState(() => structuredClone(initialValue));

  const setField = (name, val) => {
    setDraft((prev) => ({ ...prev, [name]: val }));
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    onSave(draft);
  };

  const metricsList = Array.isArray(draft.metrics) ? draft.metrics : [];

  return (
    <form
      onSubmit={handleSubmit}
      className="p-6 rounded-2xl bg-white border border-rose-200 shadow-lg space-y-5"
    >
      <div className="flex items-center justify-between border-b border-slate-200 pb-3">
        <h3 className="text-lg font-bold text-slate-900">{title}</h3>
        {onCancel && (
          <button
            type="button"
            onClick={onCancel}
            className="text-xs font-semibold text-slate-500 hover:text-slate-800 px-3 py-1.5 rounded-lg bg-slate-100"
          >
            Cancel
          </button>
        )}
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {fields.map((field) => {
          if (field.type === 'checkbox') {
            return (
              <label
                key={field.name}
                className="md:col-span-2 flex items-center gap-3 p-3 rounded-xl bg-slate-50 border border-slate-200 cursor-pointer"
              >
                <input
                  type="checkbox"
                  checked={Boolean(draft[field.name])}
                  onChange={(e) => setField(field.name, e.target.checked)}
                  className="w-4 h-4 accent-rose-600"
                />
                <span className="text-xs font-bold text-slate-800">{field.label}</span>
              </label>
            );
          }

          if (field.type === 'metrics') {
            return (
              <div key={field.name} className="md:col-span-2 space-y-2 p-4 rounded-xl bg-slate-50 border border-slate-200">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold uppercase tracking-wider text-slate-700">
                    {field.label}
                  </span>
                  {metricsList.length < 3 && (
                    <button
                      type="button"
                      onClick={() =>
                        setField('metrics', [...metricsList, { label: '', value: '', subtext: '' }])
                      }
                      className="text-xs font-semibold text-rose-600 hover:underline"
                    >
                      + Add Metric Box
                    </button>
                  )}
                </div>
                {metricsList.map((m, mIdx) => (
                  <div key={mIdx} className="grid grid-cols-1 sm:grid-cols-4 gap-2 items-center">
                    <input
                      type="text"
                      placeholder="Label (e.g. Fund Access)"
                      value={m.label || ''}
                      onChange={(e) => {
                        const next = [...metricsList];
                        next[mIdx] = { ...next[mIdx], label: e.target.value };
                        setField('metrics', next);
                      }}
                      className="px-3 py-2 rounded-lg bg-white border border-slate-300 text-xs"
                    />
                    <input
                      type="text"
                      placeholder="Value (e.g. Up to ₹5 Cr)"
                      value={m.value || ''}
                      onChange={(e) => {
                        const next = [...metricsList];
                        next[mIdx] = { ...next[mIdx], value: e.target.value };
                        setField('metrics', next);
                      }}
                      className="px-3 py-2 rounded-lg bg-white border border-slate-300 text-xs"
                    />
                    <input
                      type="text"
                      placeholder="Subtext"
                      value={m.subtext || ''}
                      onChange={(e) => {
                        const next = [...metricsList];
                        next[mIdx] = { ...next[mIdx], subtext: e.target.value };
                        setField('metrics', next);
                      }}
                      className="px-3 py-2 rounded-lg bg-white border border-slate-300 text-xs"
                    />
                    <button
                      type="button"
                      onClick={() =>
                        setField(
                          'metrics',
                          metricsList.filter((_, i) => i !== mIdx)
                        )
                      }
                      className="text-xs text-rose-600 font-semibold hover:underline text-left sm:text-center"
                    >
                      Remove
                    </button>
                  </div>
                ))}
              </div>
            );
          }

          const isWide = field.type === 'textarea' || field.type === 'lines';
          return (
            <div key={field.name} className={`space-y-1.5 ${isWide ? 'md:col-span-2' : ''}`}>
              <label className="block text-xs font-bold uppercase tracking-wider text-slate-700">
                {field.label}
              </label>
              {field.type === 'textarea' ? (
                <textarea
                  rows={4}
                  required={field.required}
                  value={draft[field.name] || ''}
                  onChange={(e) => setField(field.name, e.target.value)}
                  placeholder={field.placeholder || ''}
                  className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 border border-slate-300 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-rose-500 focus:bg-white"
                />
              ) : field.type === 'lines' ? (
                <textarea
                  rows={4}
                  value={Array.isArray(draft[field.name]) ? draft[field.name].join('\n') : ''}
                  onChange={(e) =>
                    setField(
                      field.name,
                      e.target.value
                        .split('\n')
                        .map((s) => s.trim())
                        .filter(Boolean)
                    )
                  }
                  placeholder="Enter one item per line"
                  className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 border border-slate-300 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-rose-500 focus:bg-white"
                />
              ) : (
                <input
                  type="text"
                  required={field.required}
                  value={draft[field.name] || ''}
                  onChange={(e) => setField(field.name, e.target.value)}
                  placeholder={field.placeholder || ''}
                  className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 border border-slate-300 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-rose-500 focus:bg-white"
                />
              )}
            </div>
          );
        })}
      </div>

      <div className="flex items-center justify-end gap-3 pt-2 border-t border-slate-200">
        {onCancel && (
          <button
            type="button"
            onClick={onCancel}
            className="px-4 py-2 rounded-xl border border-slate-300 text-slate-700 text-xs font-bold hover:bg-slate-50"
          >
            Cancel
          </button>
        )}
        <button
          type="submit"
          className="px-5 py-2.5 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-xs font-bold uppercase tracking-wider shadow-sm transition-colors"
        >
          Save Changes
        </button>
      </div>
    </form>
  );
}

export default function AdminPage() {
  const {
    siteData,
    applications,
    persistStatus,
    updateSection,
    resetToDefaults,
    importSiteData,
    tokenStorageKey,
    emailStorageKey,
  } = useSiteData();

  const [authChecking, setAuthChecking] = useState(true);
  const [authenticated, setAuthenticated] = useState(false);
  const [adminEmail, setAdminEmail] = useState(() => sessionStorage.getItem(emailStorageKey) || '');
  const [loginForm, setLoginForm] = useState({ email: 'admin@pierc.org', password: '' });
  const [showPassword, setShowPassword] = useState(false);
  const [loginError, setLoginError] = useState('');
  const [loginLoading, setLoginLoading] = useState(false);

  const [activeKey, setActiveKey] = useState('applications');
  const [editingIndex, setEditingIndex] = useState(null); // number | 'new' | null
  const [toast, setToast] = useState('');

  useEffect(() => {
    let active = true;
    async function verifyExistingSession() {
      const token = sessionStorage.getItem(tokenStorageKey);
      if (!token) {
        if (active) setAuthChecking(false);
        return;
      }

      if (token.startsWith('local-')) {
        if (active) {
          setAuthenticated(true);
          setAuthChecking(false);
        }
        return;
      }

      try {
        const res = await fetch('/api/admin-auth', {
          headers: { Authorization: `Bearer ${token}` },
        });
        const ct = res.headers.get('content-type') || '';
        if (res.ok && ct.includes('application/json')) {
          const json = await res.json();
          if (active && json.authenticated) {
            setAuthenticated(true);
            setAdminEmail(json.email || sessionStorage.getItem(emailStorageKey) || 'admin@pierc.org');
          }
        } else if (!ct.includes('application/json')) {
          // Static fallback session
          if (active) setAuthenticated(true);
        }
      } catch {
        // Ignore
      } finally {
        if (active) setAuthChecking(false);
      }
    }

    verifyExistingSession();
    return () => {
      active = false;
    };
  }, [tokenStorageKey, emailStorageKey]);

  const showToast = (msg) => {
    setToast(msg);
    setTimeout(() => setToast(''), 3500);
  };

  const handleLogin = async (e) => {
    e.preventDefault();
    setLoginError('');
    setLoginLoading(true);

    try {
      const res = await fetch('/api/admin-auth', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(loginForm),
      });

      const ct = res.headers.get('content-type') || '';
      if (ct.includes('application/json')) {
        const json = await res.json();
        if (!res.ok || !json.authenticated) {
          setLoginError(json.error || 'Invalid email or password.');
          return;
        }
        sessionStorage.setItem(tokenStorageKey, json.token);
        sessionStorage.setItem(emailStorageKey, json.email);
        setAdminEmail(json.email);
        setAuthenticated(true);
        return;
      }

      // Static-only hosting fallback if serverless /api/admin-auth is absent
      const envEmail = import.meta.env.VITE_ADMIN_EMAIL || '';
      const envPass = import.meta.env.VITE_ADMIN_PASSWORD || '';
      if (
        envPass &&
        loginForm.email.trim().toLowerCase() === envEmail.trim().toLowerCase() &&
        loginForm.password === envPass
      ) {
        const localToken = `local-${Date.now()}`;
        sessionStorage.setItem(tokenStorageKey, localToken);
        sessionStorage.setItem(emailStorageKey, loginForm.email.trim());
        setAdminEmail(loginForm.email.trim());
        setAuthenticated(true);
      } else {
        setLoginError('Invalid admin credentials or authentication server unavailable.');
      }
    } catch {
      setLoginError('Unable to verify credentials right now.');
    } finally {
      setLoginLoading(false);
    }
  };

  const handleLogout = () => {
    sessionStorage.removeItem(tokenStorageKey);
    sessionStorage.removeItem(emailStorageKey);
    setAuthenticated(false);
    setLoginForm((prev) => ({ ...prev, password: '' }));
  };

  const activeConfig = SECTION_CONFIGS.find((c) => c.key === activeKey) || SECTION_CONFIGS[0];
  const currentValue = siteData[activeConfig.key];

  const handleSaveListItem = async (itemDraft) => {
    const list = Array.isArray(currentValue) ? [...currentValue] : [];
    if (editingIndex === 'new') {
      list.unshift(itemDraft);
    } else if (typeof editingIndex === 'number') {
      list[editingIndex] = itemDraft;
    }
    await updateSection(activeConfig.key, list);
    setEditingIndex(null);
    showToast(`${activeConfig.singular} saved and published live.`);
  };

  const handleDeleteItem = async (idx) => {
    const list = Array.isArray(currentValue) ? [...currentValue] : [];
    list.splice(idx, 1);
    await updateSection(activeConfig.key, list);
    if (editingIndex === idx) setEditingIndex(null);
    showToast(`${activeConfig.singular} removed.`);
  };

  const handleMoveItem = async (idx, dir) => {
    const list = Array.isArray(currentValue) ? [...currentValue] : [];
    const target = idx + dir;
    if (target < 0 || target >= list.length) return;
    [list[idx], list[target]] = [list[target], list[idx]];
    await updateSection(activeConfig.key, list);
    showToast('Order updated.');
  };

  const handleExportJson = () => {
    const blob = new Blob([JSON.stringify(siteData, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `pierc-site-content-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleImportJson = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = async () => {
      try {
        const parsed = JSON.parse(String(reader.result || '{}'));
        await importSiteData(parsed);
        showToast('Site content imported successfully.');
      } catch {
        showToast('Invalid JSON file.');
      }
    };
    reader.readAsText(file);
    e.target.value = '';
  };

  if (authChecking) {
    return (
      <div className="min-h-[70vh] flex items-center justify-center bg-slate-50 px-4">
        <div className="text-sm font-semibold text-slate-600 animate-pulse">
          Verifying PIERC Admin Session...
        </div>
      </div>
    );
  }

  if (!authenticated) {
    return (
      <div className="min-h-[80vh] bg-gradient-to-br from-[#fff5f7] via-white to-slate-50 flex items-center justify-center px-4 py-16">
        <div className="w-full max-w-md bg-white rounded-3xl border border-slate-200 shadow-xl p-8 space-y-6">
          <div className="space-y-2 text-center">
            <div className="w-14 h-14 rounded-2xl bg-rose-50 border border-rose-200 mx-auto overflow-hidden flex items-center justify-center p-1">
              <img src="/images/pierc-logo.jpg" alt="PIERC" className="w-full h-full object-cover rounded-xl" />
            </div>
            <span className="inline-block px-3 py-1 rounded-full bg-rose-50 text-rose-700 text-[11px] font-bold uppercase tracking-wider border border-rose-200">
              PIERC CMS Portal
            </span>
            <h1 className="text-2xl font-extrabold text-slate-900">Admin Login</h1>
            <p className="text-xs text-slate-500">
              Sign in to add, edit, or remove cohorts, metrics, flagship events, FabLab bays, and leadership profiles.
            </p>
          </div>

          {loginError && (
            <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs font-semibold">
              {loginError}
            </div>
          )}

          <form onSubmit={handleLogin} className="space-y-4">
            <div className="space-y-1.5">
              <label className="block text-xs font-bold uppercase tracking-wider text-slate-700">
                Admin Email
              </label>
              <input
                required
                type="email"
                value={loginForm.email}
                onChange={(e) => setLoginForm((p) => ({ ...p, email: e.target.value }))}
                placeholder="admin@pierc.org"
                className="w-full px-4 py-3 rounded-xl bg-slate-50 border border-slate-300 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-rose-500 focus:bg-white"
              />
            </div>

            <div className="space-y-1.5">
              <label className="block text-xs font-bold uppercase tracking-wider text-slate-700">
                Password
              </label>
              <div className="relative">
                <input
                  required
                  type={showPassword ? 'text' : 'password'}
                  value={loginForm.password}
                  onChange={(e) => setLoginForm((p) => ({ ...p, password: e.target.value }))}
                  placeholder="Enter admin password"
                  className="w-full px-4 py-3 pr-16 rounded-xl bg-slate-50 border border-slate-300 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-rose-500 focus:bg-white"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((s) => !s)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-xs font-semibold text-slate-500 hover:text-slate-800"
                >
                  {showPassword ? 'Hide' : 'Show'}
                </button>
              </div>
            </div>

            <button
              type="submit"
              disabled={loginLoading}
              className="w-full py-3.5 rounded-xl bg-rose-600 hover:bg-rose-700 disabled:opacity-60 text-white font-bold text-sm shadow-lg shadow-rose-600/20 transition-all"
            >
              {loginLoading ? 'Signing in...' : 'Sign In to Admin Dashboard →'}
            </button>
          </form>

          <div className="pt-4 border-t border-slate-100 text-center">
            <Link to="/" className="text-xs font-semibold text-slate-500 hover:text-rose-600">
              ← Return to PIERC Website
            </Link>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-50 pb-20">
      {/* Top Admin Bar */}
      <div className="bg-white border-b border-slate-200 sticky top-[68px] z-30 shadow-2xs">
        <div className="max-w-[1400px] mx-auto px-4 sm:px-6 lg:px-8 py-4 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-rose-600 text-white flex items-center justify-center font-bold shadow-sm">
              <span className="material-symbols-outlined text-[20px]">admin_panel_settings</span>
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h1 className="text-lg font-extrabold text-slate-900">PIERC Content Manager</h1>
                <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider bg-emerald-50 text-emerald-700 border border-emerald-200">
                  {persistStatus === 'saved-server'
                    ? 'Synced to Server'
                    : persistStatus === 'saved-local'
                    ? 'Saved in Browser'
                    : 'Ready'}
                </span>
              </div>
              <p className="text-xs text-slate-500">Signed in as {adminEmail}</p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <Link
              to="/"
              className="px-3.5 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-800 text-xs font-bold transition-colors"
            >
              View Live Site ↗
            </Link>
            <button
              type="button"
              onClick={handleExportJson}
              className="px-3.5 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-800 text-xs font-bold transition-colors"
            >
              Export JSON
            </button>
            <label className="px-3.5 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-800 text-xs font-bold transition-colors cursor-pointer">
              Import JSON
              <input type="file" accept="application/json" onChange={handleImportJson} className="hidden" />
            </label>
            <button
              type="button"
              onClick={async () => {
                await resetToDefaults();
                setEditingIndex(null);
                showToast('Reset all sections to default values.');
              }}
              className="px-3.5 py-2 rounded-xl bg-amber-50 hover:bg-amber-100 text-amber-800 border border-amber-200 text-xs font-bold transition-colors"
            >
              Reset Defaults
            </button>
            <button
              type="button"
              onClick={handleLogout}
              className="px-3.5 py-2 rounded-xl bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-200 text-xs font-bold transition-colors"
            >
              Logout
            </button>
          </div>
        </div>
      </div>

      {toast && (
        <div className="fixed bottom-6 right-6 z-50 px-5 py-3 rounded-2xl bg-slate-900 text-white text-xs font-bold shadow-xl border border-slate-700">
          ✓ {toast}
        </div>
      )}

      <div className="max-w-[1400px] mx-auto px-4 sm:px-6 lg:px-8 pt-8 grid grid-cols-1 lg:grid-cols-12 gap-8">
        {/* Left Sidebar Tabs */}
        <aside className="lg:col-span-3 space-y-1.5">
          <button
            type="button"
            onClick={() => {
              setActiveKey('applications');
              setEditingIndex(null);
            }}
            className={`w-full flex items-center justify-between px-4 py-3 rounded-xl text-left transition-all ${
              activeKey === 'applications'
                ? 'bg-rose-600 text-white shadow-md shadow-rose-600/20'
                : 'bg-white border border-slate-200 text-slate-700 hover:border-rose-300'
            }`}
          >
            <div className="flex items-center gap-2.5 min-w-0">
              <span className="material-symbols-outlined text-[18px] shrink-0">assignment_ind</span>
              <span className="text-xs font-bold truncate">Candidate Applications</span>
            </div>
            <span
              className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                activeKey === 'applications' ? 'bg-white/20 text-white' : 'bg-emerald-50 text-emerald-700 border border-emerald-200'
              }`}
            >
              {applications.length}
            </span>
          </button>

          <div className="pt-2 pb-1 px-2 text-[10px] font-bold uppercase tracking-widest text-slate-400">
            Site Content Sections
          </div>

          {SECTION_CONFIGS.map((sec) => {
            const val = siteData[sec.key];
            const count = Array.isArray(val) ? val.length : null;
            const isActive = activeKey !== 'applications' && sec.key === activeConfig.key;
            return (
              <button
                key={sec.key}
                type="button"
                onClick={() => {
                  setActiveKey(sec.key);
                  setEditingIndex(null);
                }}
                className={`w-full flex items-center justify-between px-4 py-3 rounded-xl text-left transition-all ${
                  isActive
                    ? 'bg-rose-600 text-white shadow-md shadow-rose-600/20'
                    : 'bg-white border border-slate-200 text-slate-700 hover:border-rose-300'
                }`}
              >
                <div className="flex items-center gap-2.5 min-w-0">
                  <span className="material-symbols-outlined text-[18px] shrink-0">{sec.icon}</span>
                  <span className="text-xs font-bold truncate">{sec.label}</span>
                </div>
                {count !== null && (
                  <span
                    className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                      isActive ? 'bg-white/20 text-white' : 'bg-slate-100 text-slate-600'
                    }`}
                  >
                    {count}
                  </span>
                )}
              </button>
            );
          })}
        </aside>

        {/* Main Content Area */}
        <div className="lg:col-span-9 space-y-6">
          {activeKey === 'applications' ? (
            <ApplicationsPanel onNotify={showToast} />
          ) : (
            <>
          <div className="p-6 rounded-2xl bg-white border border-slate-200 shadow-xs flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <h2 className="text-xl font-extrabold text-slate-900">{activeConfig.label}</h2>
              <p className="text-xs text-slate-500 mt-1">{activeConfig.description}</p>
            </div>
            {activeConfig.kind === 'list' && editingIndex !== 'new' && (
              <button
                type="button"
                onClick={() => setEditingIndex('new')}
                className="px-5 py-2.5 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-xs font-bold uppercase tracking-wider shadow-sm shrink-0 transition-colors"
              >
                + Add {activeConfig.singular}
              </button>
            )}
          </div>

          {activeConfig.kind === 'singleton' ? (
            <ItemEditorForm
              key={activeConfig.key}
              title={`Edit ${activeConfig.label}`}
              fields={activeConfig.fields}
              initialValue={currentValue || {}}
              onSave={async (draft) => {
                await updateSection(activeConfig.key, draft);
                showToast(`${activeConfig.label} updated live.`);
              }}
            />
          ) : (
            <div className="space-y-4">
              {activeConfig.key === 'customAnnouncements' && (
                <LinkedInSyncPanel onNotify={showToast} />
              )}
              {activeConfig.key === 'customInstagramPosts' && (
                <InstagramSyncPanel onNotify={showToast} />
              )}

              {editingIndex === 'new' && (
                <ItemEditorForm
                  key={`${activeConfig.key}-new`}
                  title={`Add New ${activeConfig.singular}`}
                  fields={activeConfig.fields}
                  initialValue={activeConfig.defaults()}
                  onSave={handleSaveListItem}
                  onCancel={() => setEditingIndex(null)}
                />
              )}

              {(Array.isArray(currentValue) ? currentValue : []).length === 0 ? (
                <div className="p-10 rounded-2xl bg-white border border-dashed border-slate-300 text-center text-sm text-slate-500">
                  No items in {activeConfig.label}. Click &ldquo;+ Add {activeConfig.singular}&rdquo; above to add one.
                </div>
              ) : (
                (Array.isArray(currentValue) ? currentValue : []).map((item, idx) =>
                  editingIndex === idx ? (
                    <ItemEditorForm
                      key={`${activeConfig.key}-edit-${idx}`}
                      title={`Edit ${activeConfig.singular}`}
                      fields={activeConfig.fields}
                      initialValue={item}
                      onSave={handleSaveListItem}
                      onCancel={() => setEditingIndex(null)}
                    />
                  ) : (
                    <div
                      key={item.id || item.key || idx}
                      className="p-4 sm:p-5 rounded-2xl bg-white border border-slate-200 shadow-2xs flex flex-col sm:flex-row sm:items-center justify-between gap-4 hover:border-rose-200 transition-colors"
                    >
                      <div className="min-w-0 space-y-1">
                        <div className="text-sm font-bold text-slate-900 truncate">
                          {activeConfig.getTitle(item)}
                        </div>
                        <div className="text-xs text-slate-500 truncate">
                          {activeConfig.getSubtitle(item)}
                        </div>
                      </div>

                      <div className="flex items-center gap-1.5 shrink-0">
                        <button
                          type="button"
                          onClick={() => handleMoveItem(idx, -1)}
                          disabled={idx === 0}
                          title="Move Up"
                          className="p-2 rounded-lg bg-slate-100 hover:bg-slate-200 disabled:opacity-40 text-slate-700"
                        >
                          <span className="material-symbols-outlined text-[16px] block">arrow_upward</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => handleMoveItem(idx, 1)}
                          disabled={idx === currentValue.length - 1}
                          title="Move Down"
                          className="p-2 rounded-lg bg-slate-100 hover:bg-slate-200 disabled:opacity-40 text-slate-700"
                        >
                          <span className="material-symbols-outlined text-[16px] block">arrow_downward</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => setEditingIndex(idx)}
                          className="px-3 py-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-800 text-xs font-bold"
                        >
                          Edit
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDeleteItem(idx)}
                          className="px-3 py-1.5 rounded-lg bg-rose-50 hover:bg-rose-100 text-rose-700 text-xs font-bold"
                        >
                          Remove
                        </button>
                      </div>
                    </div>
                  )
                )
              )}
            </div>
          )}
            </>
          )}
        </div>
      </div>
    </div>
  );
}
