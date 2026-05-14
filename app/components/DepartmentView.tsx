'use client';

import { useState } from 'react';
import type { BriefingUpdate } from '../types';
import UpdateCard from './UpdateCard';
import AddUpdateModal, { type UpdateFormData } from './AddUpdateModal';

interface DepartmentViewProps {
  updates: BriefingUpdate[];
  onAddUpdate: (data: UpdateFormData) => void;
  onEditUpdate: (id: string, data: UpdateFormData) => void;
  onDeleteUpdate: (id: string) => void;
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

export default function DepartmentView({ updates, onAddUpdate, onEditUpdate, onDeleteUpdate }: DepartmentViewProps) {
  const [showAdd, setShowAdd] = useState(false);
  const [editingUpdate, setEditingUpdate] = useState<BriefingUpdate | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  const visibleUpdates = updates.filter((u) => !u.archivedAt);
  const canModify = (u: BriefingUpdate) => u.status === 'submitted' || u.status === 'with_ps';

  return (
    <div>
      <div className="flex items-center justify-between mb-4">
        <h3 className="text-sm font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider">
          Submitted Updates
        </h3>
        <button
          onClick={() => setShowAdd(true)}
          className="ago-add-btn"
        >
          + Add Update
        </button>
      </div>

      <div className="space-y-3">
        {visibleUpdates.length === 0 ? (
          <div className="py-12 text-center">
            <p className="text-gray-500 dark:text-gray-400 font-medium">No updates yet</p>
            <p className="text-sm text-gray-400 dark:text-gray-500 mt-1">
              Click &quot;Add Update&quot; to submit a tactical update for the AG&apos;s briefing
            </p>
          </div>
        ) : (
          [...visibleUpdates].reverse().map((u) => (
            <UpdateCard
              key={u.id}
              update={u}
              showResponse={u.status === 'ps_approved'}
              actions={
                canModify(u) ? (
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
                  </div>
                ) : undefined
              }
            />
          ))
        )}
      </div>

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
