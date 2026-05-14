'use client';

import type { Role } from '../types';
import { ROLE_LABELS } from '../types';

interface SidebarProps {
  role: Role;
  onRoleChange: (role: Role) => void;
  isDarkMode: boolean;
  onToggleDarkMode: () => void;
}

export default function Sidebar({
  role,
  onRoleChange,
  isDarkMode,
  onToggleDarkMode,
}: SidebarProps) {
  return (
    <aside className="ago-sidebar">
      <div className="mb-6">
        <h1
          className="text-lg font-bold tracking-wide"
          style={{ color: isDarkMode ? '#C5A55A' : '#1B2A4A' }}
        >
          AGO Updates
        </h1>
        <p className="text-xs text-gray-500 dark:text-gray-400 mt-0.5">
          Tactical Briefing Tool
        </p>
      </div>

      <div className="flex-1">
        <label className="block text-xs font-semibold uppercase tracking-wider text-gray-400 dark:text-gray-500 mb-2">
          View as
        </label>
        <div className="flex flex-col gap-1">
          {(Object.entries(ROLE_LABELS) as [Role, string][]).map(([value, label]) => (
            <button
              key={value}
              onClick={() => onRoleChange(value)}
              className={`ago-nav-item ${role === value ? 'is-active' : ''}`}
            >
              {label}
            </button>
          ))}
        </div>
      </div>

      <div className="mt-auto pt-4 border-t border-gray-200 dark:border-gray-700">
        <button
          onClick={onToggleDarkMode}
          className="w-full text-xs px-2 py-1.5 rounded-lg border border-gray-200 dark:border-gray-700 text-gray-600 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-gray-800 transition-colors"
        >
          {isDarkMode ? 'Light mode' : 'Dark mode'}
        </button>
      </div>
    </aside>
  );
}
