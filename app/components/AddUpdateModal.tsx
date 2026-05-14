'use client';

import { useState, useEffect } from 'react';
import { TEAMS } from '../types';
import { isHtmlEmpty, countWords } from '../utils/richTextUtils';
import RichTextEditor from './RichTextEditor';

export interface UpdateFormData {
  title: string;
  body: string;
  submittedBy: string;
  team: string;
  leadPS: string;
  questionToAG: string;
  deadline: string;
}

interface AddUpdateModalProps {
  open: boolean;
  onClose: () => void;
  onSubmit: (data: UpdateFormData) => void;
  initialData?: UpdateFormData;
}

export default function AddUpdateModal({ open, onClose, onSubmit, initialData }: AddUpdateModalProps) {
  const [title, setTitle] = useState('');
  const [body, setBody] = useState('');
  const [submittedBy, setSubmittedBy] = useState('');
  const [team, setTeam] = useState<string>(TEAMS[0]);
  const [leadPS, setLeadPS] = useState('');
  const [questionToAG, setQuestionToAG] = useState('');
  const [deadline, setDeadline] = useState('');

  const isEditing = !!initialData;

  useEffect(() => {
    if (open && initialData) {
      setTitle(initialData.title);
      setBody(initialData.body);
      setSubmittedBy(initialData.submittedBy);
      setTeam(initialData.team);
      setLeadPS(initialData.leadPS);
      setQuestionToAG(initialData.questionToAG);
      setDeadline(initialData.deadline);
    } else if (open && !initialData) {
      setTitle('');
      setBody('');
      setSubmittedBy('');
      setTeam(TEAMS[0]);
      setLeadPS('');
      setQuestionToAG('');
      setDeadline('');
    }
  }, [open, initialData]);

  if (!open) return null;

  const wordCount = countWords(body);
  const canSubmit = title.trim() && !isHtmlEmpty(body) && submittedBy.trim();

  const handleSubmit = () => {
    if (!canSubmit) return;
    onSubmit({
      title: title.trim(),
      body: body.trim(),
      submittedBy: submittedBy.trim(),
      team,
      leadPS: leadPS.trim(),
      questionToAG: questionToAG.trim(),
      deadline,
    });
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4 overflow-y-auto"
      role="dialog"
      aria-modal="true"
      onClick={(e) => { if (e.target === e.currentTarget) onClose(); }}
    >
      <div className="w-full max-w-lg rounded-xl p-6 shadow-xl my-8 max-h-[90vh] overflow-y-auto bg-white dark:bg-gray-800">
        <h2 className="text-lg font-semibold text-gray-900 dark:text-white mb-4">{isEditing ? 'Edit Update' : 'Add Update'}</h2>

        <div className="space-y-4">
          <div>
            <label htmlFor="update-title" className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
              Title
            </label>
            <input
              id="update-title"
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Brief title for this update"
              className="w-full px-3 py-2 text-sm border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-900 text-gray-900 dark:text-white placeholder-gray-400"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
              Update <span className="font-normal text-gray-400">(max 250 words)</span>
            </label>
            <RichTextEditor
              value={body}
              onChange={setBody}
              placeholder="Full text of the tactical update..."
              rows={5}
            />
            <p className={`text-xs mt-1 text-right ${
              wordCount > 250 ? 'text-red-600 font-semibold' : wordCount > 200 ? 'text-slate-600 dark:text-slate-300 font-medium' : 'text-gray-400'
            }`}>
              {wordCount} / 250 words
            </p>
          </div>

          <div>
            <label htmlFor="update-question" className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
              Question to AG
            </label>
            <input
              id="update-question"
              type="text"
              value={questionToAG}
              onChange={(e) => setQuestionToAG(e.target.value)}
              placeholder="e.g., Are you content to note this update?"
              className="w-full px-3 py-2 text-sm border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-900 text-gray-900 dark:text-white placeholder-gray-400"
            />
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label htmlFor="update-author" className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                Lead Official
              </label>
              <input
                id="update-author"
                type="text"
                value={submittedBy}
                onChange={(e) => setSubmittedBy(e.target.value)}
                placeholder="Name of lead official"
                className="w-full px-3 py-2 text-sm border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-900 text-gray-900 dark:text-white placeholder-gray-400"
              />
            </div>
            <div>
              <label htmlFor="update-lead-ps" className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                Lead Private Secretary
              </label>
              <input
                id="update-lead-ps"
                type="text"
                value={leadPS}
                onChange={(e) => setLeadPS(e.target.value)}
                placeholder="Name of lead Private Secretary"
                className="w-full px-3 py-2 text-sm border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-900 text-gray-900 dark:text-white placeholder-gray-400"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label htmlFor="update-team" className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                Team
              </label>
              <select
                id="update-team"
                value={team}
                onChange={(e) => setTeam(e.target.value)}
                className="w-full px-3 py-2 text-sm border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-900 text-gray-900 dark:text-white"
              >
                {TEAMS.map((t) => (
                  <option key={t} value={t}>{t}</option>
                ))}
              </select>
            </div>
            <div>
              <label htmlFor="update-deadline" className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                Deadline
              </label>
              <input
                id="update-deadline"
                type="date"
                value={deadline}
                onChange={(e) => setDeadline(e.target.value)}
                className="w-full px-3 py-2 text-sm border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-900 text-gray-900 dark:text-white"
              />
            </div>
          </div>
        </div>

        <div className="flex justify-end gap-2 mt-6">
          <button
            onClick={onClose}
            className="px-4 py-2 text-sm font-medium border border-gray-300 dark:border-gray-600 rounded-lg text-gray-700 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-gray-700"
          >
            Cancel
          </button>
          <button
            onClick={handleSubmit}
            disabled={!canSubmit}
            className="px-4 py-2 text-sm font-medium rounded-lg text-white disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
            style={{ background: 'var(--ago-navy)' }}
            onMouseEnter={(e) => { if (canSubmit) (e.target as HTMLElement).style.background = 'var(--ago-navy-light)'; }}
            onMouseLeave={(e) => (e.target as HTMLElement).style.background = 'var(--ago-navy)'}
          >
            {isEditing ? 'Save Changes' : 'Submit Update'}
          </button>
        </div>
      </div>
    </div>
  );
}
