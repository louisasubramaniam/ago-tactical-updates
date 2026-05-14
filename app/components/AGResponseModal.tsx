'use client';

import { useState, useEffect } from 'react';
import FocusTrap from './FocusTrap';
import type { BriefingUpdate, AGResponseType } from '../types';

const RESPONSE_OPTIONS: { value: AGResponseType; label: string }[] = [
  { value: 'agree', label: 'Agree with recommendation(s)' },
  { value: 'noted', label: 'Noted' },
  { value: 'to_discuss', label: 'To discuss' },
  { value: 'other', label: 'Other' },
];

interface AGResponseModalProps {
  item: BriefingUpdate;
  initialResponse?: AGResponseType | null;
  initialComment?: string;
  onClose: () => void;
  onSave: (data: { response: AGResponseType; comment: string }) => void;
}

export default function AGResponseModal({
  item,
  initialResponse = null,
  initialComment = '',
  onClose,
  onSave,
}: AGResponseModalProps) {
  const [response, setResponse] = useState<AGResponseType | null>(initialResponse);
  const [comment, setComment] = useState(initialComment);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    document.addEventListener('keydown', onKeyDown);
    return () => document.removeEventListener('keydown', onKeyDown);
  }, [onClose]);

  const handleSubmit = () => {
    if (response) {
      onSave({ response, comment: comment.trim() });
    }
  };

  return (
    <FocusTrap>
      <div
        className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4 overflow-y-auto"
        role="dialog"
        aria-modal="true"
      >
        <div className="w-full max-w-lg rounded-2xl p-6 shadow-xl my-8 max-h-[90vh] overflow-y-auto bg-white dark:bg-gray-800">
          <h2 className="text-xl font-semibold mb-4 text-gray-900 dark:text-gray-100">
            Attorney General Response
          </h2>

          <div className="mb-5 p-3 rounded-lg bg-gray-50 dark:bg-gray-700">
            <p className="text-sm font-medium text-gray-600 dark:text-gray-300">
              Item: <span className="text-gray-900 dark:text-gray-100">{item.title}</span>
            </p>
          </div>

          <fieldset className="mb-5">
            <legend className="block text-sm font-medium mb-3 text-gray-700 dark:text-gray-200">
              Your Response
            </legend>
            <div className="flex flex-col gap-2">
              {RESPONSE_OPTIONS.map((opt) => (
                <label
                  key={opt.value}
                  className={`flex items-center gap-3 px-3 py-2 rounded-lg cursor-pointer border-2 transition-all ${
                    response === opt.value
                      ? 'border-[var(--ago-navy)] dark:border-[var(--ago-gold)] bg-[var(--ago-navy)]/5 dark:bg-[var(--ago-gold)]/10'
                      : 'border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800/50 hover:border-[var(--ago-navy)]/40 dark:hover:border-[var(--ago-gold)]/40'
                  }`}
                >
                  <input
                    type="checkbox"
                    checked={response === opt.value}
                    onChange={(e) => setResponse(e.target.checked ? opt.value : null)}
                    className="w-4 h-4"
                    style={{ accentColor: 'var(--ago-navy)' }}
                  />
                  <span className="text-sm font-medium">{opt.label}</span>
                </label>
              ))}
            </div>
          </fieldset>

          <div className="mb-5">
            <label
              htmlFor="ag-modal-comment"
              className="block text-sm font-medium mb-2 text-gray-700 dark:text-gray-200"
            >
              Comment <span className="font-normal text-gray-500 dark:text-gray-400">(optional)</span>
            </label>
            <textarea
              id="ag-modal-comment"
              value={comment}
              onChange={(e) => setComment(e.target.value)}
              rows={4}
              className="w-full px-3 py-2 border rounded-lg resize-none bg-white dark:bg-gray-900 border-gray-300 dark:border-gray-600 text-gray-900 dark:text-gray-100 placeholder-gray-400 dark:placeholder-gray-500"
              placeholder="Add any additional comments..."
            />
          </div>

          <div className="flex justify-end gap-2">
            <button
              onClick={onClose}
              className="px-4 py-2 border rounded-lg text-sm font-medium transition-colors border-gray-300 dark:border-gray-600 hover:bg-gray-50 dark:hover:bg-gray-700 text-gray-900 dark:text-gray-100"
            >
              Cancel
            </button>
            <button
              onClick={handleSubmit}
              disabled={!response}
              className="px-4 py-2 rounded-lg text-sm font-medium text-white transition-colors disabled:opacity-40 disabled:cursor-not-allowed"
              style={{ background: 'var(--ago-navy)' }}
            >
              Save response
            </button>
          </div>
        </div>
      </div>
    </FocusTrap>
  );
}
