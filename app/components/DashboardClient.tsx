'use client';

import { useState, useCallback, useEffect, useMemo } from 'react';
import type { BriefingUpdate, Role, AGResponseType } from '../types';
import { ROLE_LABELS } from '../types';
import DepartmentView from './DepartmentView';
import PSView from './PSView';
import AGView from './AGView';
import { MOJ_COAT_OF_ARMS_BASE64 } from '../utils/mojCoatOfArmsBase64';
import { SEED_UPDATES } from '../seedData';

const STORAGE_KEY = 'ago_updates';

function loadUpdates(): BriefingUpdate[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) return JSON.parse(raw);
    saveUpdates(SEED_UPDATES);
    return SEED_UPDATES;
  } catch {
    return [];
  }
}

function saveUpdates(updates: BriefingUpdate[]) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(updates));
}

function todayStr(): string {
  return new Date().toISOString().split('T')[0];
}

function useStats(updates: BriefingUpdate[], selectedDate: string) {
  return useMemo(() => {
    const today = todayStr();
    const todayUpdates = updates.filter((u) => u.createdAt.startsWith(today));
    return {
      submitted: todayUpdates.filter((u) => u.status === 'submitted').length,
      withPs: updates.filter((u) => u.status === 'with_ps' && u.briefingDate === selectedDate).length,
      toReview: updates.filter((u) => u.status === 'with_ps' && u.briefingDate === selectedDate).length,
      pendingReview: updates.filter((u) => u.status === 'ag_responded' && !u.archivedAt).length,
      responded: updates.filter((u) => u.status === 'ps_approved' && !u.archivedAt).length,
    };
  }, [updates, selectedDate]);
}

const STAT_BY_ROLE: Record<Role, (s: ReturnType<typeof useStats>) => [string, number][]> = {
  department: (s) => [['Submitted', s.submitted], ['With PS', s.withPs]],
  ps: (s) => [['Incoming', s.submitted], ['With PS', s.withPs], ['Pending Review', s.pendingReview], ['Sent to Policy', s.responded]],
  ag: (s) => [['To review', s.toReview], ['Responded', s.responded]],
};

export default function DashboardClient() {
  const [updates, setUpdates] = useState<BriefingUpdate[]>([]);
  const [role, setRole] = useState<Role>('department');
  const [isDarkMode, setIsDarkMode] = useState(false);
  const [selectedDate, setSelectedDate] = useState(todayStr());
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
    setUpdates(loadUpdates());
    setIsDarkMode(document.documentElement.classList.contains('dark'));
  }, []);

  const persist = useCallback((next: BriefingUpdate[]) => {
    setUpdates(next);
    saveUpdates(next);
  }, []);

  const toggleDarkMode = useCallback(() => {
    const next = !isDarkMode;
    setIsDarkMode(next);
    document.documentElement.classList.toggle('dark', next);
    localStorage.setItem('ago_theme', next ? 'dark' : 'light');
  }, [isDarkMode]);

  const handleAddUpdate = useCallback((data: { title: string; body: string; submittedBy: string; team: string; leadPS: string; questionToAG: string; deadline: string }) => {
    const newUpdate: BriefingUpdate = {
      id: crypto.randomUUID(),
      title: data.title,
      body: data.body,
      submittedBy: data.submittedBy,
      team: data.team,
      leadPS: data.leadPS || undefined,
      questionToAG: data.questionToAG || undefined,
      deadline: data.deadline || undefined,
      status: 'submitted',
      createdAt: new Date().toISOString(),
    };
    persist([...updates, newUpdate]);
  }, [updates, persist]);

  const handleEditUpdate = useCallback((id: string, data: { title: string; body: string; submittedBy: string; team: string; leadPS: string; questionToAG: string; deadline: string }) => {
    persist(updates.map((u) =>
      u.id === id
        ? {
            ...u,
            title: data.title,
            body: data.body,
            submittedBy: data.submittedBy,
            team: data.team,
            leadPS: data.leadPS || undefined,
            questionToAG: data.questionToAG || undefined,
            deadline: data.deadline || undefined,
          }
        : u
    ));
  }, [updates, persist]);

  const handleDeleteUpdate = useCallback((id: string) => {
    persist(updates.filter((u) => u.id !== id));
  }, [updates, persist]);

  const handleIncludeInBriefing = useCallback((id: string, psComment?: string) => {
    const maxOrder = Math.max(0, ...updates
      .filter((u) => u.status === 'with_ps' && u.briefingDate === selectedDate)
      .map((u) => u.briefingOrder ?? 0));

    persist(updates.map((u) =>
      u.id === id
        ? { ...u, status: 'with_ps' as const, briefingDate: selectedDate, briefingOrder: maxOrder + 1, psComments: psComment ? [psComment] : undefined }
        : u
    ));
  }, [updates, selectedDate, persist]);

  const handleAddComment = useCallback((id: string, type: 'ps' | 'spad', text: string) => {
    persist(updates.map((u) => {
      if (u.id !== id) return u;
      if (type === 'ps') {
        return { ...u, psComments: [...(u.psComments ?? []), text] };
      }
      return { ...u, spadComments: [...(u.spadComments ?? []), text] };
    }));
  }, [updates, persist]);

  const handleRemoveComment = useCallback((id: string, type: 'ps' | 'spad', index: number) => {
    persist(updates.map((u) => {
      if (u.id !== id) return u;
      if (type === 'ps') {
        const next = [...(u.psComments ?? [])];
        next.splice(index, 1);
        return { ...u, psComments: next.length > 0 ? next : undefined };
      }
      const next = [...(u.spadComments ?? [])];
      next.splice(index, 1);
      return { ...u, spadComments: next.length > 0 ? next : undefined };
    }));
  }, [updates, persist]);

  const handleRemoveFromBriefing = useCallback((id: string) => {
    persist(updates.map((u) =>
      u.id === id
        ? { ...u, status: 'submitted' as const, briefingDate: undefined, briefingOrder: undefined }
        : u
    ));
  }, [updates, persist]);

  const handleReorder = useCallback((orderedIds: string[]) => {
    persist(updates.map((u) => {
      const idx = orderedIds.indexOf(u.id);
      if (idx === -1) return u;
      return { ...u, briefingOrder: idx + 1 };
    }));
  }, [updates, persist]);

  const handleRespond = useCallback((id: string, response: AGResponseType, comment: string) => {
    persist(updates.map((u) =>
      u.id === id
        ? { ...u, status: 'ag_responded' as const, agResponse: response, agComment: comment || undefined, agRespondedAt: new Date().toISOString() }
        : u
    ));
  }, [updates, persist]);

  const handleRespondAll = useCallback((responses: Map<string, { response: AGResponseType; comment: string }>) => {
    const now = new Date().toISOString();
    persist(updates.map((u) => {
      const r = responses.get(u.id);
      if (!r) return u;
      return { ...u, status: 'ag_responded' as const, agResponse: r.response, agComment: r.comment || undefined, agRespondedAt: now };
    }));
  }, [updates, persist]);

  const handleArchive = useCallback((id: string) => {
    persist(updates.map((u) =>
      u.id === id
        ? { ...u, archivedAt: new Date().toISOString() }
        : u
    ));
  }, [updates, persist]);

  const handleRestoreFromArchive = useCallback((id: string) => {
    persist(updates.map((u) =>
      u.id === id
        ? { ...u, archivedAt: undefined }
        : u
    ));
  }, [updates, persist]);

  const handleApproveForPolicy = useCallback((id: string, editedComment?: string) => {
    const now = new Date().toISOString();
    persist(updates.map((u) =>
      u.id === id
        ? { ...u, status: 'ps_approved' as const, psApprovedAt: now, agComment: editedComment !== undefined ? editedComment : u.agComment }
        : u
    ));
  }, [updates, persist]);

  const handleApproveAllForPolicy = useCallback((ids: string[]) => {
    const now = new Date().toISOString();
    persist(updates.map((u) =>
      ids.includes(u.id)
        ? { ...u, status: 'ps_approved' as const, psApprovedAt: now }
        : u
    ));
  }, [updates, persist]);

  const stats = useStats(updates, selectedDate);
  const roleStats = STAT_BY_ROLE[role](stats);

  if (!mounted) {
    return <div className="ago-shell" />;
  }

  return (
    <div className="ago-shell">
      <div className="ago-classification-banner">Official-Sensitive</div>
      <header className="ago-topbar">
        <div className="ago-container">
          <div className="flex items-center gap-4">
            <img
              src={`data:image/png;base64,${MOJ_COAT_OF_ARMS_BASE64}`}
              alt="Royal Coat of Arms"
              className="ago-crest"
            />
            <h1 className="ago-title">AGO Tactical Updates</h1>
            <nav className="ago-role-tabs">
              {(Object.entries(ROLE_LABELS) as [Role, string][]).map(([value, label]) => (
                <button
                  key={value}
                  onClick={() => setRole(value)}
                  className={`ago-role-tab ${role === value ? 'is-active' : ''}`}
                >
                  {label}
                </button>
              ))}
            </nav>
          </div>
          <div className="flex items-center gap-4">
            <div className="ago-stats">
              {roleStats.map(([label, count]) => (
                <span key={label} className="ago-stat">
                  <span className="ago-stat-value">{count}</span> {label}
                </span>
              ))}
            </div>
            <button
              onClick={toggleDarkMode}
              className="ago-theme-toggle"
              aria-label={isDarkMode ? 'Switch to light mode' : 'Switch to dark mode'}
            >
              {isDarkMode ? (
                <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" d="M12 3v2.25m6.364.386l-1.591 1.591M21 12h-2.25m-.386 6.364l-1.591-1.591M12 18.75V21m-4.773-4.227l-1.591 1.591M5.25 12H3m4.227-4.773L5.636 5.636M15.75 12a3.75 3.75 0 11-7.5 0 3.75 3.75 0 017.5 0z" />
                </svg>
              ) : (
                <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" d="M21.752 15.002A9.718 9.718 0 0118 15.75c-5.385 0-9.75-4.365-9.75-9.75 0-1.33.266-2.597.748-3.752A9.753 9.753 0 003 11.25C3 16.635 7.365 21 12.75 21a9.753 9.753 0 009.002-5.998z" />
                </svg>
              )}
            </button>
          </div>
        </div>
      </header>

      <main className="ago-main">
        <div className="ago-container">
          {role === 'department' && (
            <DepartmentView
              updates={updates}
              onAddUpdate={handleAddUpdate}
              onEditUpdate={handleEditUpdate}
              onDeleteUpdate={handleDeleteUpdate}
            />
          )}

          {role === 'ps' && (
            <PSView
              updates={updates}
              onAddUpdate={handleAddUpdate}
              onEditUpdate={handleEditUpdate}
              onDeleteUpdate={handleDeleteUpdate}
              onIncludeInBriefing={handleIncludeInBriefing}
              onRemoveFromBriefing={handleRemoveFromBriefing}
              onReorder={handleReorder}
              onAddComment={handleAddComment}
              onRemoveComment={handleRemoveComment}
              onArchive={handleArchive}
              onRestoreFromArchive={handleRestoreFromArchive}
              onApproveForPolicy={handleApproveForPolicy}
              onApproveAllForPolicy={handleApproveAllForPolicy}
              selectedDate={selectedDate}
              onDateChange={setSelectedDate}
            />
          )}

          {role === 'ag' && (
            <AGView
              updates={updates}
              onRespond={handleRespond}
              onRespondAll={handleRespondAll}
              selectedDate={selectedDate}
              onDateChange={setSelectedDate}
            />
          )}
        </div>
      </main>
    </div>
  );
}
