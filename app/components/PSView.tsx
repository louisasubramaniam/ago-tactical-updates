'use client';

import { useState, useMemo, useCallback } from 'react';
import type { BriefingUpdate } from '../types';
import UpdateCard from './UpdateCard';
import AddUpdateModal, { type UpdateFormData } from './AddUpdateModal';
import { printBriefingGrid } from '../utils/printBriefingGrid';
import { MOJ_COAT_OF_ARMS_BASE64 } from '../utils/mojCoatOfArmsBase64';

type PSTab = 'build' | 'completed' | 'archive';

type CommentType = 'ps' | 'spad';

interface PSViewProps {
  updates: BriefingUpdate[];
  onAddUpdate: (data: UpdateFormData) => void;
  onEditUpdate: (id: string, data: UpdateFormData) => void;
  onDeleteUpdate: (id: string) => void;
  onIncludeInBriefing: (id: string, psComment?: string) => void;
  onRemoveFromBriefing: (id: string) => void;
  onReorder: (ids: string[]) => void;
  onAddComment: (id: string, type: CommentType, text: string) => void;
  onRemoveComment: (id: string, type: CommentType, index: number) => void;
  onArchive: (id: string) => void;
  onRestoreFromArchive: (id: string) => void;
  onApproveForPolicy: (id: string, editedComment?: string) => void;
  onApproveAllForPolicy: (ids: string[]) => void;
  selectedDate: string;
  onDateChange: (date: string) => void;
}

function toFormData(u: BriefingUpdate): UpdateFormData {
  return {
    title: u.title,
    body: u.body,
    submittedBy: u.submittedBy,
    team: u.team,
    leadPS: u.leadPS ?? '',
    questionToAG: u.questionToAG ?? '',
    deadline: u.deadline ?? '',
  };
}

export default function PSView({
  updates,
  onAddUpdate,
  onEditUpdate,
  onDeleteUpdate,
  onIncludeInBriefing,
  onRemoveFromBriefing,
  onReorder,
  onAddComment,
  onRemoveComment,
  onArchive,
  onRestoreFromArchive,
  onApproveForPolicy,
  onApproveAllForPolicy,
  selectedDate,
  onDateChange,
}: PSViewProps) {
  const [tab, setTab] = useState<PSTab>('build');
  const [archiveSearch, setArchiveSearch] = useState('');
  const [showAdd, setShowAdd] = useState(false);
  const [draggedId, setDraggedId] = useState<string | null>(null);
  const [dragOverId, setDragOverId] = useState<string | null>(null);
  const [commentOpenId, setCommentOpenId] = useState<string | null>(null);
  const [commentType, setCommentType] = useState<CommentType>('ps');
  const [commentText, setCommentText] = useState('');
  const [editingUpdate, setEditingUpdate] = useState<BriefingUpdate | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  const incoming = useMemo(
    () => updates.filter((u) => u.status === 'submitted'),
    [updates],
  );

  const briefingItems = useMemo(
    () => updates
      .filter((u) => u.status === 'with_ps' && u.briefingDate === selectedDate)
      .sort((a, b) => (a.briefingOrder ?? 0) - (b.briefingOrder ?? 0)),
    [updates, selectedDate],
  );

  const pendingReview = useMemo(
    () => updates.filter((u) => u.status === 'ag_responded' && !u.archivedAt),
    [updates],
  );

  const sentToPolicy = useMemo(
    () => updates.filter((u) => u.status === 'ps_approved' && !u.archivedAt),
    [updates],
  );

  const [editingCommentId, setEditingCommentId] = useState<string | null>(null);
  const [editedCommentText, setEditedCommentText] = useState('');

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

  const handleDragStart = useCallback((id: string) => (e: React.DragEvent) => {
    setDraggedId(id);
    e.dataTransfer.effectAllowed = 'move';
  }, []);

  const handleDragOver = useCallback((id: string) => (e: React.DragEvent) => {
    e.preventDefault();
    e.dataTransfer.dropEffect = 'move';
    setDragOverId(id);
  }, []);

  const handleDragLeave = useCallback(() => {
    setDragOverId(null);
  }, []);

  const handleDrop = useCallback((targetId: string) => (_e: React.DragEvent) => {
    if (!draggedId || draggedId === targetId) {
      setDraggedId(null);
      setDragOverId(null);
      return;
    }

    const currentOrder = briefingItems.map((item) => item.id);
    const fromIndex = currentOrder.indexOf(draggedId);
    const toIndex = currentOrder.indexOf(targetId);

    if (fromIndex === -1 || toIndex === -1) {
      setDraggedId(null);
      setDragOverId(null);
      return;
    }

    const newOrder = [...currentOrder];
    newOrder.splice(fromIndex, 1);
    newOrder.splice(toIndex, 0, draggedId);
    onReorder(newOrder);

    setDraggedId(null);
    setDragOverId(null);
  }, [draggedId, briefingItems, onReorder]);

  const handleDragEnd = useCallback(() => {
    setDraggedId(null);
    setDragOverId(null);
  }, []);

  return (
    <div>
      <div className="flex items-center gap-3 mb-5">
        <button
          onClick={() => setTab('build')}
          className={`px-4 py-2 text-sm font-medium rounded-lg transition-colors ${
            tab === 'build'
              ? 'text-white'
              : 'text-gray-600 dark:text-gray-300 bg-gray-100 dark:bg-gray-800 hover:bg-gray-200 dark:hover:bg-gray-700'
          }`}
          style={tab === 'build' ? { background: 'var(--ago-navy)' } : undefined}
        >
          Build Briefing
        </button>
        <button
          onClick={() => setTab('completed')}
          className={`px-4 py-2 text-sm font-medium rounded-lg transition-colors ${
            tab === 'completed'
              ? 'text-white'
              : 'text-gray-600 dark:text-gray-300 bg-gray-100 dark:bg-gray-800 hover:bg-gray-200 dark:hover:bg-gray-700'
          }`}
          style={tab === 'completed' ? { background: 'var(--ago-navy)' } : undefined}
        >
          Completed {pendingReview.length > 0 ? `(${pendingReview.length} pending)` : sentToPolicy.length > 0 ? `(${sentToPolicy.length})` : ''}
        </button>
        <button
          onClick={() => setTab('archive')}
          className={`px-4 py-2 text-sm font-medium rounded-lg transition-colors ${
            tab === 'archive'
              ? 'text-white'
              : 'text-gray-600 dark:text-gray-300 bg-gray-100 dark:bg-gray-800 hover:bg-gray-200 dark:hover:bg-gray-700'
          }`}
          style={tab === 'archive' ? { background: 'var(--ago-navy)' } : undefined}
        >
          Archive {archivedItems.length > 0 ? `(${archivedItems.length})` : ''}
        </button>

        {tab === 'build' && (
          <>
            <div className="ml-auto flex items-center gap-2">
              <label htmlFor="briefing-date" className="text-sm text-gray-500 dark:text-gray-400">
                Briefing for:
              </label>
              <input
                id="briefing-date"
                type="date"
                value={selectedDate}
                onChange={(e) => onDateChange(e.target.value)}
                className="text-sm px-2 py-1.5 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-800 text-gray-900 dark:text-white"
              />
              {briefingItems.length > 0 && (
                <button
                  onClick={() => printBriefingGrid(briefingItems, selectedDate, MOJ_COAT_OF_ARMS_BASE64)}
                  className="flex items-center gap-1.5 text-sm px-3 py-1.5 font-medium rounded-lg transition-colors border border-gray-300 dark:border-gray-600 text-gray-600 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-gray-700"
                >
                  <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" d="M3 16.5v2.25A2.25 2.25 0 005.25 21h13.5A2.25 2.25 0 0021 18.75V16.5M16.5 12L12 16.5m0 0L7.5 12m4.5 4.5V3" />
                  </svg>
                  Download Word
                </button>
              )}
            </div>
          </>
        )}
      </div>

      {tab === 'build' && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Incoming column */}
          <div className="min-w-0">
            <div className="flex items-center justify-between mb-3 min-h-[2rem]">
              <h3 className="text-sm font-semibold text-gray-500 dark:text-gray-400 uppercase tracking-wider">
                Incoming Updates
              </h3>
              <button
                onClick={() => setShowAdd(true)}
                className="ago-add-btn"
              >
                + Add
              </button>
            </div>
            <div className="space-y-3">
              {incoming.length === 0 ? (
                <p className="text-sm text-gray-400 dark:text-gray-500 py-8 text-center">
                  No incoming updates
                </p>
              ) : (
                incoming.map((u) => (
                  <div key={u.id}>
                    <UpdateCard
                      update={u}
                      showStatus={false}
                      onRemoveComment={(type, index) => onRemoveComment(u.id, type, index)}
                      actions={
                        <div className="flex items-center gap-1">
                          <button
                            onClick={() => setEditingUpdate(u)}
                            className="text-xs px-2 py-1 rounded-lg text-gray-400 hover:text-blue-600 hover:bg-blue-50 dark:hover:text-blue-400 dark:hover:bg-blue-900/20 transition-colors"
                            title="Edit update"
                          >
                            <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor">
                              <path strokeLinecap="round" strokeLinejoin="round" d="M16.862 4.487l1.687-1.688a1.875 1.875 0 112.652 2.652L10.582 16.07a4.5 4.5 0 01-1.897 1.13L6 18l.8-2.685a4.5 4.5 0 011.13-1.897l8.932-8.931zm0 0L19.5 7.125M18 14v4.75A2.25 2.25 0 0115.75 21H5.25A2.25 2.25 0 013 18.75V8.25A2.25 2.25 0 015.25 6H10" />
                            </svg>
                          </button>
                          {confirmDeleteId === u.id ? (
                            <div className="flex items-center gap-1">
                              <button
                                onClick={() => { onDeleteUpdate(u.id); setConfirmDeleteId(null); }}
                                className="text-xs px-2 py-1 rounded-lg font-medium text-red-600 bg-red-50 hover:bg-red-100 dark:text-red-400 dark:bg-red-900/20 dark:hover:bg-red-900/40 transition-colors"
                              >
                                Confirm
                              </button>
                              <button
                                onClick={() => setConfirmDeleteId(null)}
                                className="text-xs px-2 py-1 rounded-lg text-gray-400 hover:bg-gray-100 dark:hover:bg-gray-700 transition-colors"
                              >
                                Cancel
                              </button>
                            </div>
                          ) : (
                            <button
                              onClick={() => setConfirmDeleteId(u.id)}
                              className="text-xs px-2 py-1 rounded-lg text-gray-400 hover:text-red-500 hover:bg-red-50 dark:hover:bg-red-900/20 transition-colors"
                              title="Delete update"
                            >
                              <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor">
                                <path strokeLinecap="round" strokeLinejoin="round" d="M14.74 9l-.346 9m-4.788 0L9.26 9m9.968-3.21c.342.052.682.107 1.022.166m-1.022-.165L18.16 19.673a2.25 2.25 0 01-2.244 2.077H8.084a2.25 2.25 0 01-2.244-2.077L4.772 5.79m14.456 0a48.108 48.108 0 00-3.478-.397m-12 .562c.34-.059.68-.114 1.022-.165m0 0a48.11 48.11 0 013.478-.397m7.5 0v-.916c0-1.18-.91-2.164-2.09-2.201a51.964 51.964 0 00-3.32 0c-1.18.037-2.09 1.022-2.09 2.201v.916m7.5 0a48.667 48.667 0 00-7.5 0" />
                              </svg>
                            </button>
                          )}
                          <button
                            onClick={() => onIncludeInBriefing(u.id)}
                            className="text-xs px-3 py-1.5 font-medium rounded-lg transition-colors text-white"
                            style={{ background: 'var(--ago-navy)' }}
                            title="Include in briefing"
                          >
                            Include &rarr;
                          </button>
                        </div>
                      }
                    />
                    <div className="flex gap-2 mt-1.5 ml-2">
                      <button
                        onClick={() => {
                          setCommentOpenId(commentOpenId === u.id && commentType === 'ps' ? null : u.id);
                          setCommentType('ps');
                          setCommentText('');
                        }}
                        className="ago-add-btn"
                        style={{ fontSize: '0.7rem', padding: '3px 10px' }}
                      >
                        + PS comment
                      </button>
                      <button
                        onClick={() => {
                          setCommentOpenId(commentOpenId === u.id && commentType === 'spad' ? null : u.id);
                          setCommentType('spad');
                          setCommentText('');
                        }}
                        className="ago-add-btn"
                        style={{ fontSize: '0.7rem', padding: '3px 10px', borderColor: 'var(--ago-gold)' }}
                      >
                        + SpAd comment
                      </button>
                    </div>
                    {commentOpenId === u.id && (
                      <div className="mt-1.5 ml-2 flex gap-2 items-center">
                        <input
                          type="text"
                          value={commentText}
                          onChange={(e) => setCommentText(e.target.value)}
                          placeholder={commentType === 'ps' ? 'Private Secretary comment...' : 'SpAd comment...'}
                          className="flex-1 px-2.5 py-1.5 text-xs border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-900 text-gray-900 dark:text-white placeholder-gray-400"
                          autoFocus
                          onKeyDown={(e) => {
                            if (e.key === 'Enter' && commentText.trim()) {
                              onAddComment(u.id, commentType, commentText.trim());
                              setCommentText('');
                            }
                            if (e.key === 'Escape') {
                              setCommentOpenId(null);
                              setCommentText('');
                            }
                          }}
                        />
                        <button
                          onClick={() => {
                            if (commentText.trim()) {
                              onAddComment(u.id, commentType, commentText.trim());
                              setCommentText('');
                            }
                          }}
                          disabled={!commentText.trim()}
                          className="text-xs px-3 py-1.5 font-medium rounded-lg text-white disabled:opacity-40 flex-shrink-0"
                          style={{ background: commentType === 'ps' ? 'var(--ago-navy)' : 'var(--ago-gold)', color: commentType === 'spad' ? 'var(--ago-navy)' : undefined }}
                        >
                          Add
                        </button>
                      </div>
                    )}
                  </div>
                ))
              )}
            </div>
          </div>

          {/* Briefing column */}
          <div className="min-w-0">
            <div className="flex items-center justify-between mb-3 min-h-[2rem]">
              <h3 className="text-sm font-semibold uppercase tracking-wider" style={{ color: 'var(--ago-navy)' }}>
                Today&apos;s Briefing
                {briefingItems.length > 0 && ` (${briefingItems.length})`}
              </h3>
            </div>
            <div
              className="space-y-3 min-h-[200px] p-3 rounded-xl border-2 border-dashed border-gray-200 dark:border-gray-700"
              style={briefingItems.length > 0 ? { borderColor: 'var(--ago-navy)', borderStyle: 'solid', background: 'rgba(27,42,74,0.02)' } : undefined}
            >
              {briefingItems.length === 0 ? (
                <p className="text-sm text-gray-400 dark:text-gray-500 py-8 text-center">
                  Include updates from the left to build the briefing
                </p>
              ) : (
                briefingItems.map((u, i) => (
                  <div key={u.id}>
                    <UpdateCard
                      update={u}
                      showStatus={false}
                      orderNumber={i + 1}
                      draggable
                      isDragging={draggedId === u.id}
                      isDragOver={dragOverId === u.id}
                      onDragStart={handleDragStart(u.id)}
                      onDragOver={handleDragOver(u.id)}
                      onDragLeave={handleDragLeave}
                      onDrop={handleDrop(u.id)}
                      onDragEnd={handleDragEnd}
                      onRemoveComment={(type, index) => onRemoveComment(u.id, type, index)}
                      actions={
                        <button
                          onClick={() => onRemoveFromBriefing(u.id)}
                          className="text-xs px-2 py-1 rounded-lg text-gray-400 hover:text-red-500 hover:bg-red-50 dark:hover:bg-red-900/20 transition-colors"
                          title="Remove from briefing"
                        >
                          <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor">
                            <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
                          </svg>
                        </button>
                      }
                    />
                    <div className="flex gap-2 mt-1.5 ml-2">
                      <button
                        onClick={() => {
                          setCommentOpenId(commentOpenId === u.id && commentType === 'ps' ? null : u.id);
                          setCommentType('ps');
                          setCommentText('');
                        }}
                        className="ago-add-btn"
                        style={{ fontSize: '0.7rem', padding: '3px 10px' }}
                      >
                        + PS comment
                      </button>
                      <button
                        onClick={() => {
                          setCommentOpenId(commentOpenId === u.id && commentType === 'spad' ? null : u.id);
                          setCommentType('spad');
                          setCommentText('');
                        }}
                        className="ago-add-btn"
                        style={{ fontSize: '0.7rem', padding: '3px 10px', borderColor: 'var(--ago-gold)' }}
                      >
                        + SpAd comment
                      </button>
                    </div>
                    {commentOpenId === u.id && (
                      <div className="mt-1.5 ml-2 flex gap-2 items-center">
                        <input
                          type="text"
                          value={commentText}
                          onChange={(e) => setCommentText(e.target.value)}
                          placeholder={commentType === 'ps' ? 'Private Secretary comment...' : 'SpAd comment...'}
                          className="flex-1 px-2.5 py-1.5 text-xs border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-900 text-gray-900 dark:text-white placeholder-gray-400"
                          autoFocus
                          onKeyDown={(e) => {
                            if (e.key === 'Enter' && commentText.trim()) {
                              onAddComment(u.id, commentType, commentText.trim());
                              setCommentText('');
                            }
                            if (e.key === 'Escape') {
                              setCommentOpenId(null);
                              setCommentText('');
                            }
                          }}
                        />
                        <button
                          onClick={() => {
                            if (commentText.trim()) {
                              onAddComment(u.id, commentType, commentText.trim());
                              setCommentText('');
                            }
                          }}
                          disabled={!commentText.trim()}
                          className="text-xs px-3 py-1.5 font-medium rounded-lg text-white disabled:opacity-40 flex-shrink-0"
                          style={{ background: commentType === 'ps' ? 'var(--ago-navy)' : 'var(--ago-gold)', color: commentType === 'spad' ? 'var(--ago-navy)' : undefined }}
                        >
                          Add
                        </button>
                      </div>
                    )}
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      )}

      {tab === 'completed' && (
        <div>
          {pendingReview.length === 0 && sentToPolicy.length === 0 && (
            <div className="py-12 text-center">
              <p className="text-gray-500 dark:text-gray-400 font-medium">No completed updates yet</p>
              <p className="text-sm text-gray-400 dark:text-gray-500 mt-1">
                Updates will appear here after the AG has responded
              </p>
            </div>
          )}

          {pendingReview.length > 0 && (
            <div className="mb-8">
              <div className="flex items-center justify-between mb-3">
                <div className="flex items-center gap-2">
                  <h3 className="text-sm font-semibold uppercase tracking-wider" style={{ color: 'var(--ago-navy)' }}>
                    AG Readout &mdash; Pending Review
                  </h3>
                  <span className="text-xs font-medium px-2 py-0.5 rounded-full text-white" style={{ background: 'var(--ago-navy)' }}>
                    {pendingReview.length}
                  </span>
                </div>
                {pendingReview.length > 1 && (
                  <button
                    onClick={() => onApproveAllForPolicy(pendingReview.map((u) => u.id))}
                    className="text-xs px-4 py-1.5 font-medium rounded-lg text-white transition-colors"
                    style={{ background: 'var(--ago-navy)' }}
                  >
                    Send All to Policy
                  </button>
                )}
              </div>
              <div className="space-y-3">
                {pendingReview.map((u) => (
                  <div key={u.id}>
                    <UpdateCard
                      update={u}
                      showResponse
                      actions={
                        <div className="flex items-center gap-1">
                          <button
                            onClick={() => {
                              if (editingCommentId === u.id) {
                                setEditingCommentId(null);
                                setEditedCommentText('');
                              } else {
                                setEditingCommentId(u.id);
                                setEditedCommentText(u.agComment ?? '');
                              }
                            }}
                            className="text-xs px-3 py-1.5 font-medium rounded-lg transition-colors border border-gray-300 dark:border-gray-600 text-gray-600 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-gray-700"
                          >
                            {editingCommentId === u.id ? 'Cancel' : 'Edit & Send'}
                          </button>
                          {editingCommentId !== u.id && (
                            <button
                              onClick={() => onApproveForPolicy(u.id)}
                              className="text-xs px-3 py-1.5 font-medium rounded-lg text-white transition-colors"
                              style={{ background: 'var(--ago-navy)' }}
                            >
                              Send to Policy
                            </button>
                          )}
                        </div>
                      }
                    />
                    {editingCommentId === u.id && (
                      <div className="mt-2 ml-2 p-3 rounded-lg border border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-800/50">
                        <label className="block text-xs font-medium text-gray-500 dark:text-gray-400 mb-1">
                          Edit AG comment before sending to policy
                        </label>
                        <textarea
                          value={editedCommentText}
                          onChange={(e) => setEditedCommentText(e.target.value)}
                          rows={3}
                          className="w-full px-3 py-2 text-sm border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-900 text-gray-900 dark:text-white placeholder-gray-400 resize-none"
                          autoFocus
                        />
                        <div className="flex justify-end mt-2">
                          <button
                            onClick={() => {
                              onApproveForPolicy(u.id, editedCommentText.trim());
                              setEditingCommentId(null);
                              setEditedCommentText('');
                            }}
                            className="text-xs px-4 py-1.5 font-medium rounded-lg text-white transition-colors"
                            style={{ background: 'var(--ago-navy)' }}
                          >
                            Save & Send to Policy
                          </button>
                        </div>
                      </div>
                    )}
                  </div>
                ))}
              </div>
            </div>
          )}

          {sentToPolicy.length > 0 && (
            <div>
              <h3 className="text-sm font-semibold uppercase tracking-wider mb-3 text-gray-400 dark:text-gray-500">
                Sent to Policy
                <span className="ml-2 text-xs font-medium px-2 py-0.5 rounded-full bg-gray-200 dark:bg-gray-700 text-gray-600 dark:text-gray-300">
                  {sentToPolicy.length}
                </span>
              </h3>
              <div className="space-y-3">
                {sentToPolicy.map((u) => (
                  <UpdateCard
                    key={u.id}
                    update={u}
                    showResponse
                    actions={
                      <button
                        onClick={() => onArchive(u.id)}
                        className="text-xs px-3 py-1.5 font-medium rounded-lg transition-colors border border-gray-300 dark:border-gray-600 text-gray-600 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-gray-700"
                      >
                        Archive
                      </button>
                    }
                  />
                ))}
              </div>
            </div>
          )}
        </div>
      )}

      {tab === 'archive' && (
        <div>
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

          <div className="space-y-3">
            {archivedItems.length === 0 ? (
              <div className="py-12 text-center">
                <p className="text-gray-500 dark:text-gray-400 font-medium">No archived updates yet</p>
                <p className="text-sm text-gray-400 dark:text-gray-500 mt-1">
                  Actioned updates can be archived from the Completed tab
                </p>
              </div>
            ) : filteredArchive.length === 0 ? (
              <div className="py-12 text-center">
                <p className="text-gray-500 dark:text-gray-400 font-medium">No results matching your search</p>
              </div>
            ) : (
              filteredArchive.map((u) => (
                <UpdateCard
                  key={u.id}
                  update={u}
                  showResponse
                  actions={
                    <button
                      onClick={() => onRestoreFromArchive(u.id)}
                      className="text-xs px-3 py-1.5 font-medium rounded-lg transition-colors border border-gray-300 dark:border-gray-600 text-gray-600 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-gray-700"
                    >
                      Restore
                    </button>
                  }
                />
              ))
            )}
          </div>
        </div>
      )}

      <AddUpdateModal
        open={showAdd}
        onClose={() => setShowAdd(false)}
        onSubmit={onAddUpdate}
      />

      <AddUpdateModal
        open={!!editingUpdate}
        onClose={() => setEditingUpdate(null)}
        onSubmit={(data) => {
          if (editingUpdate) onEditUpdate(editingUpdate.id, data);
          setEditingUpdate(null);
        }}
        initialData={editingUpdate ? toFormData(editingUpdate) : undefined}
      />
    </div>
  );
}
