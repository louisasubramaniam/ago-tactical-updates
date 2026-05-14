'use client';

import type { BriefingUpdate, AGResponseType } from '../types';
import { isHtmlContent, sanitizeHtml } from '../utils/richTextUtils';

const STATUS_COLOURS: Record<string, { bg: string; text: string; darkBg: string; darkText: string }> = {
  submitted: { bg: 'bg-slate-100', text: 'text-slate-600', darkBg: 'dark:bg-slate-800/40', darkText: 'dark:text-slate-300' },
  with_ps: { bg: 'bg-slate-100', text: 'text-slate-700', darkBg: 'dark:bg-slate-800/40', darkText: 'dark:text-slate-300' },
  ag_responded: { bg: 'bg-slate-200', text: 'text-slate-700', darkBg: 'dark:bg-slate-700/40', darkText: 'dark:text-slate-200' },
  ps_approved: { bg: 'bg-green-100', text: 'text-green-700', darkBg: 'dark:bg-green-900/30', darkText: 'dark:text-green-300' },
};

const STATUS_LABELS: Record<string, string> = {
  submitted: 'Submitted',
  with_ps: 'With Private Secretary',
  ag_responded: 'AG Responded',
  ps_approved: 'Sent to Policy',
};

const RESPONSE_LABELS: Record<AGResponseType, string> = {
  agree: 'Agree with recommendation(s)',
  noted: 'Noted',
  to_discuss: 'To discuss',
  other: 'Other',
};

function formatTime(iso: string): string {
  const d = new Date(iso);
  const now = new Date();
  const diffMs = now.getTime() - d.getTime();
  const diffMins = Math.floor(diffMs / 60000);

  if (diffMins < 1) return 'Just now';
  if (diffMins < 60) return `${diffMins}m ago`;

  const diffHours = Math.floor(diffMins / 60);
  if (diffHours < 24) return `${diffHours}h ago`;

  return d.toLocaleDateString('en-GB', { day: 'numeric', month: 'short' }) +
    ' ' + d.toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' });
}

interface UpdateCardProps {
  update: BriefingUpdate;
  showStatus?: boolean;
  showResponse?: boolean;
  draggable?: boolean;
  onDragStart?: (e: React.DragEvent) => void;
  onDragOver?: (e: React.DragEvent) => void;
  onDragLeave?: (e: React.DragEvent) => void;
  onDrop?: (e: React.DragEvent) => void;
  onDragEnd?: () => void;
  isDragging?: boolean;
  isDragOver?: boolean;
  actions?: React.ReactNode;
  orderNumber?: number;
  onRemoveComment?: (type: 'ps' | 'spad', index: number) => void;
}

export default function UpdateCard({
  update,
  showStatus = true,
  showResponse = false,
  draggable = false,
  onDragStart,
  onDragOver,
  onDragLeave,
  onDrop,
  onDragEnd,
  isDragging = false,
  isDragOver = false,
  actions,
  onRemoveComment,
  orderNumber,
}: UpdateCardProps) {
  const sc = STATUS_COLOURS[update.status] ?? STATUS_COLOURS.submitted;

  return (
    <div
      className={`update-card ${isDragging ? 'is-dragging' : ''} ${isDragOver ? 'drag-over' : ''}`}
      draggable={draggable}
      onDragStart={onDragStart}
      onDragOver={onDragOver}
      onDragLeave={onDragLeave}
      onDrop={onDrop}
      onDragEnd={onDragEnd}
    >
      <div className="flex items-start justify-between gap-3">
        <div className="flex items-start gap-3 flex-1 min-w-0">
          {draggable && (
            <div className="flex-shrink-0 pt-0.5 cursor-grab active:cursor-grabbing text-gray-400 dark:text-gray-500">
              <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" d="M3.75 9h16.5m-16.5 6.75h16.5" />
              </svg>
            </div>
          )}
          {orderNumber !== undefined && (
            <span className="flex-shrink-0 w-6 h-6 rounded-full flex items-center justify-center text-xs font-bold"
              style={{ background: 'var(--ago-navy)', color: '#fff' }}>
              {orderNumber}
            </span>
          )}
          <div className="flex-1 min-w-0">
            <div className="flex items-center gap-2 flex-wrap">
              <h3 className="text-sm font-semibold text-gray-900 dark:text-white">{update.title}</h3>
              {showStatus && (
                <span className={`status-badge ${sc.bg} ${sc.text} ${sc.darkBg} ${sc.darkText}`}>
                  {STATUS_LABELS[update.status]}
                </span>
              )}
            </div>
            {isHtmlContent(update.body) ? (
              <div
                className="text-sm text-gray-600 dark:text-gray-300 mt-1.5 rich-text-display"
                dangerouslySetInnerHTML={{ __html: sanitizeHtml(update.body) }}
              />
            ) : (
              <p className="text-sm text-gray-600 dark:text-gray-300 mt-1.5 whitespace-pre-wrap">
                {update.body}
              </p>
            )}
            {update.questionToAG && (
              <p className="text-sm font-semibold mt-2 text-slate-700 dark:text-slate-200">
                {update.questionToAG}
              </p>
            )}

            <div className="flex items-center gap-3 mt-2 text-xs text-gray-400 dark:text-gray-500 flex-wrap">
              <span>Lead Official: {update.submittedBy}</span>
              {update.leadPS && (
                <>
                  <span className="w-1 h-1 rounded-full bg-gray-300 dark:bg-gray-600" />
                  <span>Lead Private Secretary: {update.leadPS}</span>
                </>
              )}
              <span className="w-1 h-1 rounded-full bg-gray-300 dark:bg-gray-600" />
              <span>{update.team}</span>
              <span className="w-1 h-1 rounded-full bg-gray-300 dark:bg-gray-600" />
              <span>{formatTime(update.createdAt)}</span>
              {update.deadline && (
                <>
                  <span className="w-1 h-1 rounded-full bg-gray-300 dark:bg-gray-600" />
                  <span className="font-semibold text-slate-700 dark:text-slate-300">Deadline: {update.deadline}</span>
                </>
              )}
            </div>

            {update.psComments && update.psComments.length > 0 && (
              <div className="mt-2 space-y-1">
                {update.psComments.map((c, i) => (
                  <div key={i} className="flex items-start gap-1 group">
                    <div className="flex-1 px-3 py-1.5 rounded-lg bg-slate-50 dark:bg-slate-800/30 border-l-4 border-slate-300 dark:border-slate-600">
                      <span className="text-xs font-semibold text-slate-600 dark:text-slate-300">PS: </span>
                      <span className="text-xs text-slate-500 dark:text-slate-400">{c}</span>
                    </div>
                    {onRemoveComment && (
                      <button
                        onClick={() => onRemoveComment('ps', i)}
                        className="flex-shrink-0 mt-1 text-gray-300 hover:text-red-500 dark:text-gray-600 dark:hover:text-red-400 opacity-0 group-hover:opacity-100 transition-opacity"
                        title="Remove comment"
                      >
                        <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor">
                          <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
                        </svg>
                      </button>
                    )}
                  </div>
                ))}
              </div>
            )}

            {update.spadComments && update.spadComments.length > 0 && (
              <div className="mt-2 space-y-1">
                {update.spadComments.map((c, i) => (
                  <div key={i} className="flex items-start gap-1 group">
                    <div className="flex-1 px-3 py-1.5 rounded-lg bg-amber-50 dark:bg-amber-900/10 border-l-4 border-amber-300 dark:border-amber-600">
                      <span className="text-xs font-semibold text-amber-700 dark:text-amber-300">SpAd: </span>
                      <span className="text-xs text-amber-600 dark:text-amber-400">{c}</span>
                    </div>
                    {onRemoveComment && (
                      <button
                        onClick={() => onRemoveComment('spad', i)}
                        className="flex-shrink-0 mt-1 text-gray-300 hover:text-red-500 dark:text-gray-600 dark:hover:text-red-400 opacity-0 group-hover:opacity-100 transition-opacity"
                        title="Remove comment"
                      >
                        <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor">
                          <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
                        </svg>
                      </button>
                    )}
                  </div>
                ))}
              </div>
            )}

            {showResponse && update.agResponse && (
              <div className="mt-3 px-3 py-2 rounded-lg bg-slate-50 dark:bg-slate-800/30 border-l-4 border-[#800020] dark:border-[#a0334d]">
                <div className="flex items-center gap-2">
                  <span className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                    AG: {RESPONSE_LABELS[update.agResponse]}
                  </span>
                  {update.agRespondedAt && (
                    <span className="text-xs text-gray-400">{formatTime(update.agRespondedAt)}</span>
                  )}
                </div>
                {update.agComment && (
                  <p className="text-sm text-gray-700 dark:text-gray-300 mt-1">{update.agComment}</p>
                )}
              </div>
            )}
          </div>
        </div>
        {actions && <div className="flex-shrink-0">{actions}</div>}
      </div>
    </div>
  );
}
