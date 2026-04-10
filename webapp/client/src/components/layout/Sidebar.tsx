import { NavLink } from 'react-router-dom';
import {
  LayoutDashboard,
  ListChecks,
  FormInput,
  Play,
  Shield,
  History,
  Bot,
} from 'lucide-react';
import { clsx } from 'clsx';

const navItems = [
  { to: '/', icon: LayoutDashboard, label: 'Dashboard' },
  { to: '/catalog', icon: ListChecks, label: 'Test Catalog' },
  { to: '/fields', icon: FormInput, label: 'Field Editor' },
  { to: '/runner', icon: Play, label: 'Test Runner' },
  { to: '/coverage', icon: Shield, label: 'Coverage Map' },
  { to: '/runs/latest', icon: History, label: 'Run Details' },
  { to: '/agents', icon: Bot, label: 'AI Agents' },
];

export function Sidebar() {
  return (
    <aside className="fixed inset-y-0 left-0 z-30 flex w-64 flex-col border-r border-gray-200 bg-white">
      <div className="flex h-16 items-center gap-3 border-b border-gray-200 px-6">
        <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-brand-600 text-white font-bold text-sm">
          ST
        </div>
        <div>
          <h1 className="text-sm font-semibold text-gray-900">Subdoc Test Manager</h1>
          <p className="text-xs text-gray-500">QA Dashboard</p>
        </div>
      </div>

      <nav className="flex-1 space-y-1 px-3 py-4">
        {navItems.map(({ to, icon: Icon, label }) => (
          <NavLink
            key={to}
            to={to}
            end={to === '/'}
            className={({ isActive }) =>
              clsx(
                'flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition-colors',
                isActive
                  ? 'bg-brand-50 text-brand-700'
                  : 'text-gray-600 hover:bg-gray-50 hover:text-gray-900'
              )
            }
          >
            <Icon className="h-5 w-5 flex-shrink-0" />
            {label}
          </NavLink>
        ))}
      </nav>

      <div className="border-t border-gray-200 px-6 py-4">
        <p className="text-xs text-gray-400">GBX Subscription Document</p>
        <p className="text-xs text-gray-400">Playwright Automation</p>
      </div>
    </aside>
  );
}
