import React, { useState, useMemo, useEffect } from 'react';
import { useSiteData } from '../../context/SiteDataContext';

const STATUS_OPTIONS = ['New', 'Under Review', 'Shortlisted', 'Accepted', 'Rejected'];
const TYPE_OPTIONS = ['All', 'Incubation / Cohort', 'FabLab Booking', 'Mentor / Investor'];

function escapeCsvCell(val) {
  const str = String(val ?? '');
  return `"${str.replace(/"/g, '""')}"`;
}

function downloadApplicationsCsv(rows) {
  const headers = [
    'Tracking ID',
    'Submitted At',
    'Application Type',
    'Status',
    'Candidate Name',
    'Startup / Topic',
    'Program / Track',
    'Sector / Domain',
    'Stage / Date',
    'Funding / Slot',
    'IP / Patent',
    'Affiliation',
    'Email',
    'Phone',
    'Pitch / Notes',
    'Deck / LinkedIn URL',
  ];

  const lines = [headers.map(escapeCsvCell).join(',')];
  for (const r of rows) {
    lines.push(
      [
        r.trackingId,
        r.submittedAt ? new Date(r.submittedAt).toLocaleString('en-IN') : '',
        r.applicationType,
        r.status || 'New',
        r.candidateName,
        r.startupOrTopic,
        r.programOrTrack,
        r.sector,
        r.stage,
        r.fundingNeeded,
        r.hasPatent,
        r.affiliation,
        r.email,
        r.phone,
        r.pitchOrNotes,
        r.deckOrLinkedin,
      ]
        .map(escapeCsvCell)
        .join(',')
    );
  }

  const csvContent = '\uFEFF' + lines.join('\r\n');
  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = `pierc-candidate-applications-${new Date().toISOString().slice(0, 10)}.csv`;
  link.click();
  URL.revokeObjectURL(url);
}

const STATUS_BADGE_STYLES = {
  New: 'bg-blue-50 text-blue-700 border-blue-200',
  'Under Review': 'bg-amber-50 text-amber-800 border-amber-200',
  Shortlisted: 'bg-purple-50 text-purple-700 border-purple-200',
  Accepted: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  Rejected: 'bg-rose-50 text-rose-700 border-rose-200',
};

export default function ApplicationsPanel({ onNotify }) {
  const {
    applications,
    refreshApplications,
    updateApplicationStatus,
    deleteApplication,
  } = useSiteData();

  const [search, setSearch] = useState('');
  const [typeFilter, setTypeFilter] = useState('All');
  const [statusFilter, setStatusFilter] = useState('All');
  const [selectedApp, setSelectedApp] = useState(null);
  const [refreshing, setRefreshing] = useState(false);

  useEffect(() => {
    refreshApplications();
  }, [refreshApplications]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return (applications || []).filter((item) => {
      if (typeFilter !== 'All' && item.applicationType !== typeFilter) return false;
      if (statusFilter !== 'All' && (item.status || 'New') !== statusFilter) return false;
      if (!q) return true;
      const haystack = [
        item.trackingId,
        item.candidateName,
        item.startupOrTopic,
        item.programOrTrack,
        item.sector,
        item.email,
        item.phone,
        item.pitchOrNotes,
      ]
        .join(' ')
        .toLowerCase();
      return haystack.includes(q);
    });
  }, [applications, search, typeFilter, statusFilter]);

  const handleRefresh = async () => {
    setRefreshing(true);
    await refreshApplications();
    setRefreshing(false);
    onNotify?.('Applications list refreshed.');
  };

  const handleDownloadCsv = () => {
    if (filtered.length === 0) {
      onNotify?.('No applications to export.');
      return;
    }
    downloadApplicationsCsv(filtered);
    onNotify?.(`Downloaded ${filtered.length} application(s) as CSV.`);
  };

  return (
    <div className="space-y-6">
      {/* Header Card */}
      <div className="p-6 rounded-2xl bg-white border border-slate-200 shadow-xs flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-extrabold text-slate-900">
            Candidate Applications ({applications.length})
          </h2>
          <p className="text-xs text-slate-500 mt-1">
            View all submitted incubation proposals, FabLab bookings, and mentor applications, update review status, or export to CSV.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 shrink-0">
          <button
            type="button"
            onClick={handleRefresh}
            disabled={refreshing}
            className="px-4 py-2.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-800 text-xs font-bold inline-flex items-center gap-1.5 transition-colors"
          >
            <span className={`material-symbols-outlined text-[16px] ${refreshing ? 'animate-spin' : ''}`}>
              refresh
            </span>
            <span>Refresh</span>
          </button>

          <button
            type="button"
            onClick={handleDownloadCsv}
            className="px-5 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold uppercase tracking-wider shadow-sm inline-flex items-center gap-2 transition-colors"
          >
            <span className="material-symbols-outlined text-[17px]">download</span>
            <span>Download CSV ({filtered.length})</span>
          </button>
        </div>
      </div>

      {/* Search & Filters */}
      <div className="p-4 sm:p-5 rounded-2xl bg-white border border-slate-200 shadow-2xs space-y-4">
        <div className="flex flex-col sm:flex-row gap-3">
          <div className="relative flex-1">
            <span className="material-symbols-outlined text-[18px] text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2">
              search
            </span>
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search by candidate name, startup/topic, track, email, or tracking ID..."
              className="w-full pl-10 pr-4 py-2.5 rounded-xl bg-slate-50 border border-slate-300 text-xs sm:text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-rose-500 focus:bg-white"
            />
          </div>

          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="px-3.5 py-2.5 rounded-xl bg-slate-50 border border-slate-300 text-xs font-bold text-slate-800 focus:outline-none focus:ring-2 focus:ring-rose-500"
          >
            <option value="All">All Statuses</option>
            {STATUS_OPTIONS.map((st) => (
              <option key={st} value={st}>
                {st}
              </option>
            ))}
          </select>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {TYPE_OPTIONS.map((type) => (
            <button
              key={type}
              type="button"
              onClick={() => setTypeFilter(type)}
              className={`px-3 py-1.5 rounded-full text-[11px] font-bold transition-all ${
                typeFilter === type
                  ? 'bg-rose-600 text-white shadow-xs'
                  : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
              }`}
            >
              {type}
            </button>
          ))}
        </div>
      </div>

      {/* Applications List / Table */}
      {filtered.length === 0 ? (
        <div className="p-12 rounded-2xl bg-white border border-dashed border-slate-300 text-center space-y-2">
          <span className="material-symbols-outlined text-[36px] text-slate-400">inbox</span>
          <h3 className="text-base font-bold text-slate-800">No applications found</h3>
          <p className="text-xs text-slate-500 max-w-md mx-auto">
            {applications.length === 0
              ? 'When candidates submit an application on /apply, book a FabLab slot, or join as a mentor, their full details will appear here.'
              : 'No applications match your current search or filter criteria.'}
          </p>
        </div>
      ) : (
        <div className="bg-white rounded-2xl border border-slate-200 shadow-xs overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-200 text-[11px] font-bold uppercase tracking-wider text-slate-600">
                  <th className="py-3.5 px-4">Candidate</th>
                  <th className="py-3.5 px-4">Startup / Topic</th>
                  <th className="py-3.5 px-4">Program &amp; Sector</th>
                  <th className="py-3.5 px-4">Submitted</th>
                  <th className="py-3.5 px-4">Status</th>
                  <th className="py-3.5 px-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-xs">
                {filtered.map((app) => {
                  const status = app.status || 'New';
                  return (
                    <tr key={app.id || app.trackingId} className="hover:bg-slate-50/70 transition-colors">
                      <td className="py-4 px-4 align-top">
                        <div className="font-bold text-slate-900 text-sm">{app.candidateName}</div>
                        <div className="text-slate-500">{app.email}</div>
                        {app.phone && <div className="text-slate-500 font-mono text-[11px]">{app.phone}</div>}
                        <span className="inline-block mt-1 font-mono text-[10px] px-2 py-0.5 rounded bg-slate-100 text-slate-600">
                          {app.trackingId}
                        </span>
                      </td>

                      <td className="py-4 px-4 align-top max-w-[240px]">
                        <div className="font-bold text-slate-900">{app.startupOrTopic || '—'}</div>
                        <span className="inline-block mt-1 px-2 py-0.5 rounded-full bg-rose-50 text-rose-700 border border-rose-100 text-[10px] font-semibold">
                          {app.applicationType}
                        </span>
                        {app.pitchOrNotes && (
                          <p className="text-slate-500 mt-1.5 line-clamp-2 leading-relaxed">
                            {app.pitchOrNotes}
                          </p>
                        )}
                      </td>

                      <td className="py-4 px-4 align-top">
                        <div className="font-semibold text-slate-800">{app.programOrTrack || '—'}</div>
                        <div className="text-slate-500">{app.sector || '—'}</div>
                        {app.stage && <div className="text-slate-400 text-[11px]">{app.stage}</div>}
                        {app.fundingNeeded && (
                          <div className="text-emerald-700 font-semibold text-[11px] mt-0.5">
                            {app.fundingNeeded}
                          </div>
                        )}
                      </td>

                      <td className="py-4 px-4 align-top whitespace-nowrap text-slate-500">
                        {app.submittedAt
                          ? new Date(app.submittedAt).toLocaleDateString('en-IN', {
                              day: '2-digit',
                              month: 'short',
                              year: 'numeric',
                            })
                          : '—'}
                      </td>

                      <td className="py-4 px-4 align-top">
                        <select
                          value={status}
                          onChange={async (e) => {
                            await updateApplicationStatus(app.id, e.target.value);
                            onNotify?.(`Updated ${app.candidateName} to ${e.target.value}`);
                          }}
                          className={`px-2.5 py-1 rounded-lg border text-[11px] font-bold cursor-pointer focus:outline-none ${
                            STATUS_BADGE_STYLES[status] || STATUS_BADGE_STYLES.New
                          }`}
                        >
                          {STATUS_OPTIONS.map((st) => (
                            <option key={st} value={st}>
                              {st}
                            </option>
                          ))}
                        </select>
                      </td>

                      <td className="py-4 px-4 align-top text-right whitespace-nowrap space-x-1.5">
                        <button
                          type="button"
                          onClick={() => setSelectedApp(app)}
                          className="px-3 py-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-800 font-bold"
                        >
                          View
                        </button>
                        <button
                          type="button"
                          onClick={async () => {
                            await deleteApplication(app.id);
                            if (selectedApp?.id === app.id) setSelectedApp(null);
                            onNotify?.('Application deleted.');
                          }}
                          className="px-3 py-1.5 rounded-lg bg-rose-50 hover:bg-rose-100 text-rose-700 font-bold"
                        >
                          Delete
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Detail Modal */}
      {selectedApp && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/70 backdrop-blur-xs"
          onClick={() => setSelectedApp(null)}
        >
          <div
            className="w-full max-w-2xl bg-white rounded-3xl border border-slate-200 shadow-2xl overflow-hidden max-h-[90vh] flex flex-col"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="px-6 py-4 bg-slate-900 text-white flex items-center justify-between">
              <div>
                <span className="text-[10px] font-mono uppercase tracking-wider text-rose-400">
                  {selectedApp.trackingId} • {selectedApp.applicationType}
                </span>
                <h3 className="text-lg font-extrabold">{selectedApp.candidateName}</h3>
              </div>
              <button
                type="button"
                onClick={() => setSelectedApp(null)}
                className="w-9 h-9 rounded-full bg-white/10 hover:bg-white/20 flex items-center justify-center"
              >
                <span className="material-symbols-outlined text-[18px]">close</span>
              </button>
            </div>

            <div className="p-6 overflow-y-auto space-y-5 text-xs sm:text-sm">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200">
                  <div className="text-[10px] font-bold uppercase text-slate-400">Startup / Topic</div>
                  <div className="font-bold text-slate-900 mt-0.5">{selectedApp.startupOrTopic || '—'}</div>
                </div>
                <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200">
                  <div className="text-[10px] font-bold uppercase text-slate-400">Program / Track</div>
                  <div className="font-bold text-slate-900 mt-0.5">{selectedApp.programOrTrack || '—'}</div>
                </div>
                <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200">
                  <div className="text-[10px] font-bold uppercase text-slate-400">Email &amp; Phone</div>
                  <div className="font-semibold text-slate-900 mt-0.5">{selectedApp.email}</div>
                  {selectedApp.phone && <div className="text-slate-600 font-mono text-xs">{selectedApp.phone}</div>}
                </div>
                <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200">
                  <div className="text-[10px] font-bold uppercase text-slate-400">Sector &amp; Stage</div>
                  <div className="font-semibold text-slate-900 mt-0.5">{selectedApp.sector || '—'}</div>
                  <div className="text-slate-600 text-xs">{selectedApp.stage || '—'}</div>
                </div>
                <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200">
                  <div className="text-[10px] font-bold uppercase text-slate-400">Funding / Time Slot</div>
                  <div className="font-semibold text-emerald-700 mt-0.5">{selectedApp.fundingNeeded || '—'}</div>
                </div>
                <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200">
                  <div className="text-[10px] font-bold uppercase text-slate-400">IP Status &amp; Affiliation</div>
                  <div className="font-semibold text-slate-900 mt-0.5">{selectedApp.hasPatent || '—'}</div>
                  <div className="text-slate-600 text-xs">{selectedApp.affiliation || '—'}</div>
                </div>
              </div>

              <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 space-y-1.5">
                <div className="text-[10px] font-bold uppercase text-slate-400">Elevator Pitch / Notes</div>
                <p className="text-slate-800 whitespace-pre-wrap leading-relaxed">
                  {selectedApp.pitchOrNotes || 'No notes provided.'}
                </p>
              </div>

              {selectedApp.deckOrLinkedin && (
                <div className="p-4 rounded-xl bg-blue-50 border border-blue-100 flex items-center justify-between gap-3">
                  <div className="truncate">
                    <div className="text-[10px] font-bold uppercase text-blue-600">Deck / LinkedIn Link</div>
                    <div className="text-xs text-blue-900 truncate">{selectedApp.deckOrLinkedin}</div>
                  </div>
                  <a
                    href={selectedApp.deckOrLinkedin}
                    target="_blank"
                    rel="noreferrer"
                    className="px-4 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold shrink-0"
                  >
                    Open ↗
                  </a>
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
