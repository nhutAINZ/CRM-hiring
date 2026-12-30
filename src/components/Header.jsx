// ====================================================================
// FASTHUNT / RECRUITCRM PRO - RESPONSIVE HEADER
// Compact Mobile-First Header + Desktop Tab Navigation Bar
// ====================================================================

import React, { memo } from 'react';
import {
  RefreshCw,
  Settings,
  FileText,
  Moon,
  Sun,
  Database,
  LayoutDashboard,
  Users,
  Kanban,
  BarChart3,
  AlertTriangle,
  Download,
  Sparkles,
  Menu,
  Bell,
  Layers,
  Bot,
  Briefcase,
  Zap,
  Share2,
  Lock,
  Unlock,
  ShieldCheck,
  LogOut,
  UserCheck,
  Scale
} from 'lucide-react';

function Header({
  lastUpdated,
  isRefreshing,
  onRefresh,
  onOpenSettings,
  onOpenTemplates,
  onExportCsv,
  onOpenUpdates,
  darkMode,
  setDarkMode,
  candidateCount,
  activeView,
  setActiveView,
  urgentCount,
  onOpenMobileMenu,
  isAdmin = false,
  onOpenAdminAuth = () => {},
  onAdminLogout = () => {},
  currentCtv = null,
  onOpenCtvAuth = () => {},
  onLogoutCtv = () => {}
}) {
  const formatTime = (date) => {
    if (!date) return 'Chưa cập nhật';
    return date.toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit' });
  };

  const viewTitles = {
    'ctv-dashboard': 'Cổng Thông Tin CTV',
    'cv-builder': 'Tạo CV Ứng Viên',
    'content-gen': 'Tạo Bài Tuyển Dụng',
    'group-finder': 'Tìm Group Đăng Tin',
    'vn-law': 'Cố Vấn Luật Lao Động',
    dashboard: 'Dashboard CRM',
    table: 'Quản Lý Ứng Viên',
    multiagent: 'Multi-Agent Swarm',
    kanban: 'Kanban Pipeline',
    analytics: 'Báo Cáo & Phân Tích',
    urgent: 'Hồ Sơ Cần Gấp',
    jobs: 'Việc Làm Đang Tuyển',
    clients: 'Khách Hàng & CRM',
    ctv: 'Quản Lý CTV',
    zalo: 'Trợ Lý Zalo & Bot',
    archify: 'Kiến Trúc Archify'
  };

  const currentTitle = viewTitles[activeView] || 'FastHunt CRM';
  const greetingText = isAdmin
    ? 'Xin chào Quản Trị Viên'
    : currentCtv
      ? `Xin chào, ${currentCtv.name}`
      : 'Chào mừng Cộng Tác Viên';

  return (
    <header className="no-print sticky top-0 z-40 transition-all bg-white/95 dark:bg-[#0b1120]/95 backdrop-blur-md border-b border-slate-200/80 dark:border-slate-800 shadow-2xs">
      <div className="max-w-[1600px] mx-auto px-3 sm:px-6">
        {/* ── Single Clean Header Row: Greeting + CTV Auth + Notifications ── */}
        <div className="py-2.5 flex items-center justify-between gap-2">

          {/* ── Left: Mobile Menu Trigger + Logo + Greeting & Title ── */}
          <div className="flex items-center gap-2.5 min-w-0">
            {onOpenMobileMenu && (
              <button
                onClick={onOpenMobileMenu}
                className="p-2 -ml-1 text-slate-600 hover:text-slate-900 dark:text-slate-300 dark:hover:text-white md:hidden rounded-xl hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
                title="Mở menu"
              >
                <Menu className="w-5 h-5" />
              </button>
            )}

            <div className="w-8 h-8 rounded-xl bg-blue-600 flex items-center justify-center text-white font-black text-sm shadow-xs shrink-0">
              <Sparkles className="w-4 h-4" />
            </div>

            <div className="min-w-0">
              <div className="flex items-center gap-2">
                <span className="font-bold text-sm sm:text-base tracking-tight text-slate-900 dark:text-white truncate">
                  {currentTitle}
                </span>
                {isAdmin && (
                  <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold bg-blue-50 dark:bg-blue-950/60 text-blue-700 dark:text-blue-300 border border-blue-200 dark:border-blue-800">
                    <ShieldCheck className="w-3 h-3 text-blue-600 dark:text-blue-400" />
                    <span>Quản Trị</span>
                  </span>
                )}
              </div>
              <p className="text-[11px] text-slate-500 dark:text-slate-400 font-medium truncate">
                {greetingText}
              </p>
            </div>
          </div>

          {/* ── Right: CTV Auth + Notifications ── */}
          <div className="flex items-center gap-2 flex-shrink-0">
            {!isAdmin && (
              currentCtv ? (
                <button
                  onClick={onOpenCtvAuth}
                  className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-blue-50 hover:bg-blue-100 dark:bg-blue-950/60 dark:hover:bg-blue-900/60 border border-blue-200 dark:border-blue-800 text-blue-700 dark:text-blue-300 font-bold text-xs transition-all cursor-pointer min-h-[38px]"
                  title="Tài khoản Cộng Tác Viên"
                >
                  <UserCheck className="w-3.5 h-3.5 text-blue-600 dark:text-blue-400 shrink-0" />
                  <span className="hidden sm:inline truncate max-w-[120px]">{currentCtv.name}</span>
                  <span className="px-1.5 py-0.5 rounded-md bg-blue-200/70 dark:bg-blue-900 text-[10px] font-mono font-extrabold">
                    {currentCtv.ctvCode}
                  </span>
                </button>
              ) : (
                <button
                  onClick={onOpenCtvAuth}
                  className="flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-semibold text-xs shadow-xs transition-all cursor-pointer min-h-[38px]"
                  title="Đăng nhập tài khoản Cộng Tác Viên"
                >
                  <Users className="w-3.5 h-3.5 shrink-0" />
                  <span>Đăng nhập CTV</span>
                </button>
              )
            )}

            {isAdmin && (
              <button
                onClick={onAdminLogout}
                className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 font-semibold text-xs border border-slate-200 dark:border-slate-700 transition-all cursor-pointer min-h-[38px]"
                title="Thoát quyền Quản trị"
              >
                <LogOut className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">Thoát Quản Trị</span>
              </button>
            )}

            {onOpenUpdates && (
              <button
                onClick={onOpenUpdates}
                className="relative p-2 rounded-xl text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 border border-slate-200/80 dark:border-slate-700 transition-colors cursor-pointer min-h-[38px] min-w-[38px] flex items-center justify-center"
                title="Thông báo & Cập nhật"
              >
                <Bell className="w-4 h-4" />
                {urgentCount > 0 && (
                  <span className="absolute top-1.5 right-1.5 w-2 h-2 rounded-full bg-rose-500 animate-pulse" />
                )}
              </button>
            )}
          </div>
        </div>
      </div>
    </header>
  );
}

export default memo(Header);
