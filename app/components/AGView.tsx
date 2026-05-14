'use client';

import { useState, useMemo, useCallback } from 'react';
import type { BriefingUpdate, AGResponseType } from '../types';
import AGResponseModal from './AGResponseModal';
import UpdateCard from './UpdateCard';
import { isHtmlContent, sanitizeHtml } from '../utils/richTextUtils';
import { printBriefingGrid } from '../utils/printBriefingGrid';
import { MOJ_COAT_OF_ARMS_BASE64 } from '../utils/mojCoatOfArmsBase64';

const RESPONSE_OPTIONS: { value: AGResponseType; label: string }[] = [
  { value: 'agree', label: 'Agree' },
  { value: 'noted', label: 'Noted' },
  { value: 'to_discuss', label: 'To discuss' },
  { value: 'other', label: 'Other' },
];

const RESPONSE_DISPLAY: Record<AGResponseType, string> = {
  agree: 'Agree with recommendation(s)',
  noted: 'Noted',
  to_discuss: 'To discuss',
  other: 'Other',
};

interface AGViewProps {
  updates: BriefingUpdate[];
  onRespond: (id: string, response: AGResponseType, comment: string) => void;
  onRespondAll: (responses: Map<string, { response: AGResponseType; comment: string }>) => void;
  selectedDate: string;
  onDateChange: (date: string) => void;
}

export default function AGView({ updates, onRespond, onRespondAll, selectedDate, onDateChange }: AGViewProps) {
  const [responses, setResponses] = useState<Map<string, { response: AGResponseType | null; comment: string }>>(new Map());
  const [modalItemId, setModalItemId] = useState<string | null>(null);
  const [archiveSearch, setArchiveSearch] = useState('');

  const briefingItems = useMemo(
    () => updates
      .filter((u) => u.status === 'with_ps' && u.briefingDate === selectedDate)
      .sort((a, b) => (a.briefingOrder ?? 0) - (b.briefingOrder ?? 0)),
    [updates, selectedDate],
  );

  const respondedByDay = useMemo(() => {
    const items = updates
      .filter((u) => (u.status === 'ag_responded' || u.status === 'ps_approved') && !u.archivedAt)
      .sort((a, b) => (a.briefingOrder ?? 0) - (b.briefingOrder ?? 0));

    const grouped = new Map<string, BriefingUpdate[]>();
    for (const item of items) {
      const day = item.briefingDate ?? 'Unknown';
      const list = grouped.get(day) ?? [];
      list.push(item);
      grouped.set(day, list);
    }

    return [...grouped.entries()]
      .sort(([a], [b]) => b.localeCompare(a));
  }, [updates]);

  const hasRespondedItems = respondedByDay.length > 0;

  const archivedItems = useMemo(
    () => updates
      .filter((u) => !!u.archivedAt)
      .sort((a, b) => (b.archivedAt ?? '').localeCompare(a.archivedAt ?? '')),
    [updates],
  );

  const filteredArchive = useMemo(() => {
    if (!archiveSearch.trim()) return archivedItems;
    const q = archiveSearch.toLowerCase();
    return archivedItems.filter((u) =>
      u.title.toLowerCase().includes(q) ||
      u.body.replace(/<[^>]*>/g, '').toLowerCase().includes(q) ||
      u.team.toLowerCase().includes(q) ||
      u.submittedBy.toLowerCase().includes(q) ||
      (u.leadPS ?? '').toLowerCase().includes(q) ||
      (u.agComment ?? '').toLowerCase().includes(q) ||
      (u.questionToAG ?? '').toLowerCase().includes(q)
    );
  }, [archivedItems, archiveSearch]);

  const getResponse = useCallback((id: string) => {
    return responses.get(id) ?? { response: null, comment: '' };
  }, [responses]);

  const setItemResponse = useCallback((id: string, response: AGResponseType | null) => {
    setResponses((prev) => {
      const next = new Map(prev);
      const existing = next.get(id) ?? { response: null, comment: '' };
      next.set(id, { ...existing, response });
      return next;
    });
  }, []);

  const setItemComment = useCallback((id: string, comment: string) => {
    setResponses((prev) => {
      const next = new Map(prev);
      const existing = next.get(id) ?? { response: null, comment: '' };
      next.set(id, { ...existing, comment });
      return next;
    });
  }, []);

  const allAnswered = briefingItems.length > 0 && briefingItems.every((u) => {
    const r = getResponse(u.id);
    return r.response !== null;
  });

  const handleSubmitAll = useCallback(() => {
    const validResponses = new Map<string, { response: AGResponseType; comment: string }>();
    for (const item of briefingItems) {
      const r = getResponse(item.id);
      if (r.response) {
        validResponses.set(item.id, { response: r.response, comment: r.comment });
      }
    }
    onRespondAll(validResponses);
    setResponses(new Map());
  }, [briefingItems, getResponse, onRespondAll]);

  const handleSubmitSingle = useCallback((id: string) => {
    const r = getResponse(id);
    if (r.response) {
      onRespond(id, r.response, r.comment);
      setResponses((prev) => {
        const next = new Map(prev);
        next.delete(id);
        return next;
      });
    }
  }, [getResponse, onRespond]);

  const handleModalSave = useCallback((id: string, data: { response: AGResponseType; comment: string }) => {
    onRespond(id, data.response, data.comment);
    setResponses((prev) => {
      const next = new Map(prev);
      next.delete(id);
      return next;
    });
    setModalItemId(null);
  }, [onRespond]);

  const modalItem = modalItemId ? briefingItems.find((u) => u.id === modalItemId) : null;

  return (
    <div>
      <div className="flex items-center gap-3 mb-5">
        <label htmlFor="ag-date" className="text-sm text-gray-500 dark:text-gray-400">
          Briefing for:
        </label>
        <input
          id="ag-date"
          type="date"
          value={selectedDate}
          onChange={(e) => onDateChange(e.target.value)}
          className="text-sm px-2 py-1.5 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-800 text-gray-900 dark:text-white"
        />
        {briefingItems.length > 0 && (
          <button
            onClick={() => printBriefingGrid(briefingItems, selectedDate, MOJ_COAT_OF_ARMS_BASE64)}
            className="ml-auto flex items-center gap-1.5 text-sm px-3 py-1.5 font-medium rounded-lg transition-colors border border-gray-300 dark:border-gray-600 text-gray-600 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-gray-700"
          >
            <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" d="M3 16.5v2.25A2.25 2.25 0 005.25 21h13.5A2.25 2.25 0 0021 18.75V16.5M16.5 12L12 16.5m0 0L7.5 12m4.5 4.5V3" />
            </svg>
            Download Word
          </button>
        )}
      </div>

      {briefingItems.length === 0 && !hasRespondedItems && (
        <div className="py-16 text-center">
          <p className="text-gray-500 dark:text-gray-400 font-medium">No briefing for this date</p>
          <p className="text-sm text-gray-400 dark:text-gray-500 mt-1">
            No briefing items from the Private Secretary yet
          </p>
        </div>
      )}

      {briefingItems.length > 0 && (
        <>
          <h3 className="text-sm font-semibold uppercase tracking-wider mb-4"
            style={{ color: 'var(--ago-navy)' }}>
            Today&apos;s Briefing
          </h3>
          <div className="space-y-4">
            {briefingItems.map((u, i) => {
              const r = getResponse(u.id);
              return (
                <div key={u.id} className="update-card">
                  <div className="flex items-start gap-3">
                    <span className="flex-shrink-0 w-7 h-7 rounded-full flex items-center justify-center text-xs font-bold"
                      style={{ background: 'var(--ago-navy)', color: '#fff' }}>
                      {i + 1}
                    </span>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-start justify-between gap-2">
                        <h3 className="text-sm font-semibold text-gray-900 dark:text-white">{u.title}</h3>
                        <button
                          onClick={() => setModalItemId(u.id)}
                          className="flex-shrink-0 p-1.5 rounded-lg text-gray-400 dark:text-gray-500 hover:text-gray-600 dark:hover:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-700 transition-colors"
                          aria-label="Open full response form"
                          title="Expand"
                        >
                          <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor">
                            <path strokeLinecap="round" strokeLinejoin="round" d="M3.75 3.75v4.5m0-4.5h4.5m-4.5 0L9 9m11.25-5.25v4.5m0-4.5h-4.5m4.5 0L15 9m-11.25 11.25v-4.5m0 4.5h4.5m-4.5 0L9 15m11.25 5.25v-4.5m0 4.5h-4.5m4.5 0L15 15" />
                          </svg>
                        </button>
                      </div>
                      {isHtmlContent(u.body) ? (
                        <div
                          className="text-sm text-gray-600 dark:text-gray-300 mt-1.5 rich-text-display"
                          dangerouslySetInnerHTML={{ __html: sanitizeHtml(u.body) }}
                        />
                      ) : (
                        <p className="text-sm text-gray-600 dark:text-gray-300 mt-1.5 whitespace-pre-wrap">{u.body}</p>
                      )}

                      {u.questionToAG && (
                        <p className="text-sm font-semibold mt-2" style={{ color: '#dc2626' }}>
                          {u.questionToAG}
                        </p>
                      )}

                      <div className="flex items-center gap-3 mt-2 text-xs text-gray-400 dark:text-gray-500 flex-wrap">
                        <span>Lead Official: {u.submittedBy}</span>
                        {u.leadPS && (
                          <>
                            <span className="w-1 h-1 rounded-full bg-gray-300 dark:bg-gray-600" />
                            <span>Lead Private Secretary: {u.leadPS}</span>
                          </>
                        )}
                        <span className="w-1 h-1 rounded-full bg-gray-300 dark:bg-gray-600" />
                        <span>{u.team}</span>
                        {u.deadline && (
                          <>
                            <span className="w-1 h-1 rounded-full bg-gray-300 dark:bg-gray-600" />
                            <span className="font-semibold text-slate-700 dark:text-slate-300">Deadline: {u.deadline}</span>
                          </>
                        )}
                      </div>

                      {u.psComments && u.psComments.length > 0 && (
                        <div className="mt-2 space-y-1">
                          {u.psComments.map((c, ci) => (
                            <div key={ci} className="px-3 py-1.5 rounded-lg bg-blue-50 dark:bg-blue-900/20 border-l-4 border-blue-400">
                              <span className="text-xs font-semibold text-blue-700 dark:text-blue-300">PS: </span>
                              <span className="text-xs text-blue-600 dark:text-blue-300">{c}</span>
                            </div>
                          ))}
                        </div>
                      )}

                      {u.spadComments && u.spadComments.length > 0 && (
                        <div className="mt-2 space-y-1">
                          {u.spadComments.map((c, ci) => (
                            <div key={ci} className="px-3 py-1.5 rounded-lg bg-amber-50 dark:bg-amber-900/10 border-l-4 border-amber-300 dark:border-amber-600">
                              <span className="text-xs font-semibold text-amber-700 dark:text-amber-300">SpAd: </span>
                              <span className="text-xs text-amber-600 dark:text-amber-400">{c}</span>
                            </div>
                          ))}
                        </div>
                      )}

                      <div className="mt-4 pt-3 border-t border-gray-100 dark:border-gray-700">
                        <div className="flex flex-col gap-2 mb-3">
                          {RESPONSE_OPTIONS.map((opt) => (
                            <label
                              key={opt.value}
                              className={`flex items-center gap-3 px-3 py-2 rounded-lg cursor-pointer border-2 transition-all ${
                                r.response === opt.value
                                  ? 'border-[var(--ago-navy)] dark:border-[var(--ago-gold)] bg-[var(--ago-navy)]/5 dark:bg-[var(--ago-gold)]/10'
                                  : 'border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800/50 hover:border-[var(--ago-navy)]/40 dark:hover:border-[var(--ago-gold)]/40'
                              }`}
                            >
                              <input
                                type="checkbox"
                                checked={r.response === opt.value}
                                onChange={(e) => setItemResponse(u.id, e.target.checked ? opt.value : null)}
                                className="w-4 h-4"
                                style={{ accentColor: 'var(--ago-navy)' }}
                              />
                              <span className={`text-sm font-medium ${
                                r.response === opt.value
                                  ? 'text-[var(--ago-navy)] dark:text-[var(--ago-gold)]'
                                  : 'text-gray-600 dark:text-gray-300'
                              }`}>
                                {opt.label}
                              </span>
                            </label>
                          ))}
                        </div>

                        <div className="mb-3">
                          <label
                            htmlFor={`comment-${u.id}`}
                            className="block text-xs font-medium mb-1 text-gray-500 dark:text-gray-400"
                          >
                            Comment <span className="font-normal">(optional)</span>
                          </label>
                          <textarea
                            id={`comment-${u.id}`}
                            value={r.comment}
                            onChange={(e) => setItemComment(u.id, e.target.value)}
                            placeholder="Add any additional comments..."
                            rows={2}
                            className="w-full px-3 py-2 text-sm border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-900 text-gray-900 dark:text-white placeholder-gray-400 resize-none"
                          />
                        </div>

                        {r.response && (
                          <button
                            onClick={() => handleSubmitSingle(u.id)}
                            className="text-xs px-3 py-1.5 rounded-lg font-medium text-white transition-colors"
                            style={{ background: 'var(--ago-navy)' }}
                          >
                            Submit response
                          </button>
                        )}
                      </div>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>

          {allAnswered && (
            <div className="mt-6 flex justify-end">
              <button
                onClick={handleSubmitAll}
                className="px-6 py-2.5 text-sm font-semibold rounded-lg text-white transition-colors"
                style={{ background: 'var(--ago-navy)' }}
              >
                Submit All Responses
              </button>
            </div>
          )}
        </>
      )}

      {hasRespondedItems && (
        <>
          <h3 className="text-sm font-semibold uppercase tracking-wider mt-8 mb-4 text-gray-400 dark:text-gray-500">
            Completed
          </h3>
          <div className="space-y-6 opacity-75">
            {respondedByDay.map(([day, items]) => (
              <div key={day}>
                <div className="flex items-center gap-2 mb-3">
                  <h4 className="text-xs font-semibold text-gray-500 dark:text-gray-400">
                    {day === 'Unknown' ? 'Unknown date' : new Date(day + 'T12:00:00').toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })}
                  </h4>
                  <span className="text-xs font-medium px-2 py-0.5 rounded-full bg-gray-200 dark:bg-gray-700 text-gray-600 dark:text-gray-300">
                    {items.length}
                  </span>
                </div>
                <div className="space-y-3">
                  {items.map((u, i) => (
                    <div key={u.id} className="update-card">
                      <div className="flex items-start gap-3">
                        <span className="flex-shrink-0 w-7 h-7 rounded-full flex items-center justify-center text-xs font-bold bg-gray-200 dark:bg-gray-700 text-gray-500 dark:text-gray-400">
                          {i + 1}
                        </span>
                        <div className="flex-1 min-w-0">
                          <h3 className="text-sm font-semibold text-gray-900 dark:text-white">{u.title}</h3>
                          {isHtmlContent(u.body) ? (
                            <div
                              className="text-sm text-gray-500 dark:text-gray-400 mt-1 line-clamp-2 rich-text-display"
                              dangerouslySetInnerHTML={{ __html: sanitizeHtml(u.body) }}
                            />
                          ) : (
                            <p className="text-sm text-gray-500 dark:text-gray-400 mt-1 line-clamp-2">{u.body}</p>
                          )}
                          {u.agResponse && (
                            <div className="mt-2 flex items-center gap-2">
                              <span className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                                {RESPONSE_DISPLAY[u.agResponse]}
                              </span>
                              {u.agComment && (
                                <span className="text-xs text-gray-500 dark:text-gray-400">&mdash; {u.agComment}</span>
                              )}
                            </div>
                          )}
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            ))}
          </div>
        </>
      )}

      {archivedItems.length > 0 && (
        <>
          <h3 className="text-sm font-semibold uppercase tracking-wider mt-8 mb-4 text-gray-400 dark:text-gray-500">
            Archive
          </h3>
          <div className="max-w-sm relative mb-4">
            <input
              type="text"
              value={archiveSearch}
              onChange={(e) => setArchiveSearch(e.target.value)}
              placeholder="Search archived updates..."
              className="w-full px-3 py-2 pr-8 text-sm border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-800 text-gray-900 dark:text-white placeholder-gray-400"
              aria-label="Search archived updates"
            />
            {archiveSearch && (
              <button
                onClick={() => setArchiveSearch('')}
                className="absolute right-2 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600 dark:hover:text-gray-300"
                aria-label="Clear search"
              >
                <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
                </svg>
              </button>
            )}
          </div>
          {archiveSearch && (
            <p className="text-xs text-gray-400 dark:text-gray-500 mb-3">
              Showing {filteredArchive.length} of {archivedItems.length} archived updates
            </p>
          )}
          <div className="space-y-3 opacity-75">
            {filteredArchive.length === 0 ? (
              <div className="py-8 text-center">
                <p className="text-gray-500 dark:text-gray-400 font-medium">No results matching your search</p>
              </div>
            ) : (
              filteredArchive.map((u) => (
                <UpdateCard
                  key={u.id}
                  update={u}
                  showResponse
                />
              ))
            )}
          </div>
        </>
      )}

      {modalItem && (
        <AGResponseModal
          item={modalItem}
          initialResponse={getResponse(modalItem.id).response}
          initialComment={getResponse(modalItem.id).comment}
          onClose={() => setModalItemId(null)}
          onSave={(data) => handleModalSave(modalItem.id, data)}
        />
      )}
    </div>
  );
}
