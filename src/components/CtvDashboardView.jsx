import React, { useState, useMemo, memo } from 'react';
import {
  Briefcase,
  Flame,
  Users,
  Sparkles,
  TrendingUp,
  ChevronRight,
  CheckCircle2,
  Search,
  FileText,
  Clock,
  Building,
  MapPin,
  FileUp,
  LogIn,
  Calendar,
  AlertCircle,
  X,
  RefreshCw,
  Check,
  ArrowRight
} from 'lucide-react';
import confetti from 'canvas-confetti';
import { filterActiveJobs, normalizeCvResult, normalizePvResult } from '../utils/dataNormalizer';
import CtvSubmitCandidateModal from './CtvSubmitCandidateModal';
import CtvEarningsCalculator from './CtvEarningsCalculator';
import CtvReferralKit from './CtvReferralKit';
import CtvLeaderboard from './CtvLeaderboard';
import CtvUpcomingInterviews from './CtvUpcomingInterviews';

function getCandidatePipelineStage(candidate) {
  const cvNorm = normalizeCvResult(candidate.cvResultRaw);
  const pvNorm = normalizePvResult(candidate.pvResultRaw, candidate.interviewDate);
  const pvText = String(candidate.pvResultRaw || '').toUpperCase();
  const statusText = String(candidate.statusCandidate || '').toUpperCase();

  if (
    candidate.onboardingDate ||
    pvText.includes('ONBOARD') ||
    pvText.includes('ĐI LÀM') ||
    pvText.includes('NHẬN VIỆC')
  ) {
    return 'di-lam';
  }
  if (pvNorm.key === 'PASS' || pvText.includes('OFFER') || statusText.includes('OFFER')) {
    return 'offer';
  }
  if (
    candidate.interviewDate ||
    pvNorm.key === 'PENDING' ||
    pvText.includes('PV') ||
    pvText.includes('PHỎNG VẤN') ||
    pvText.includes('LỊCH')
  ) {
    return 'phong-van';
  }
  if (cvNorm.key === 'PASS') {
    return 'sang-loc';
  }
  return 'da-gui';
}

function CtvDashboardView({
  jobItems = [],
  candidates = [],
  ctvItems = [],
  currentCtv = null,
  onOpenCtvAuth = () => {},
  onSubmitCandidate = () => {},
  onNavigateToJobs,
  onNavigateToCvBuilder,
  onOpenJobDetail,
  onOpenCandidateDetail,
  onNavigateToCvBuilderModal,
  isLoading = false,
  errorMsg = '',
  onRetry = () => {}
}) {
  const [isSubmitModalOpen, setIsSubmitModalOpen] = useState(false);
  const [selectedJobForSubmit, setSelectedJobForSubmit] = useState(null);
  const [jobKeyword, setJobKeyword] = useState('');
  const [jobLocation, setJobLocation] = useState('');
  const [myCandidateSearch, setMyCandidateSearch] = useState('');
  const [myStageFilter, setMyStageFilter] = useState('all');

  // Filter active jobs (exclude paused, stopped, closed)
  const activeJobs = useMemo(() => filterActiveJobs(jobItems), [jobItems]);

  // Urgent or New jobs prioritized first
  const urgentJobs = useMemo(() => {
    const kw = jobKeyword.toLowerCase().trim();
    const loc = jobLocation.toLowerCase().trim();

    const filtered = activeJobs.filter((job) => {
      const okKw =
        !kw ||
        (job.title && job.title.toLowerCase().includes(kw)) ||
        (job.company && job.company.toLowerCase().includes(kw)) ||
        (job.requirements && job.requirements.toLowerCase().includes(kw));
      const okLoc = !loc || (job.location && job.location.toLowerCase().includes(loc));
      return okKw && okLoc;
    });

    return [...filtered]
      .sort((a, b) => {
        const aUrgent = (a.status || '').toLowerCase().includes('gấp') ? 2 : (a.status || '').toLowerCase().includes('mới') ? 1 : 0;
        const bUrgent = (b.status || '').toLowerCase().includes('gấp') ? 2 : (b.status || '').toLowerCase().includes('mới') ? 1 : 0;
        return bUrgent - aUrgent;
      })
      .slice(0, 8);
  }, [activeJobs, jobKeyword, jobLocation]);

  const urgentCount = useMemo(
    () => activeJobs.filter((j) => (j.status || '').toLowerCase().includes('gấp')).length,
    [activeJobs]
  );

  // Authenticated CTV code only (requires CTV login)
  const activeCtvCode = (currentCtv?.ctvCode || '').trim();

  // Candidates belonging to logged-in CTV
  const myCandidates = useMemo(() => {
    if (!activeCtvCode) return [];
    const cleanCode = activeCtvCode.toLowerCase();
    return candidates.filter((c) => (c.ctvCode || '').toLowerCase().trim() === cleanCode);
  }, [candidates, activeCtvCode]);

  // 5-stage pipeline counts: Đã gửi -> Sàng lọc -> Phỏng vấn -> Offer -> Đi làm
  const pipelineCounts = useMemo(() => {
    const counts = {
      'da-gui': 0,
      'sang-loc': 0,
      'phong-van': 0,
      offer: 0,
      'di-lam': 0
    };
    myCandidates.forEach((c) => {
      const stage = getCandidatePipelineStage(c);
      counts[stage] = (counts[stage] || 0) + 1;
    });
    return counts;
  }, [myCandidates]);

  const filteredMyCandidates = useMemo(() => {
    const q = myCandidateSearch.toLowerCase().trim();
    return myCandidates.filter((c) => {
      const matchSearch =
        !q ||
        (c.name && c.name.toLowerCase().includes(q)) ||
        (c.position && c.position.toLowerCase().includes(q)) ||
        (c.company && c.company.toLowerCase().includes(q));
      const stage = getCandidatePipelineStage(c);
      const matchStage = myStageFilter === 'all' || stage === myStageFilter;
      return matchSearch && matchStage;
    });
  }, [myCandidates, myCandidateSearch, myStageFilter]);

  const upcomingInterviews = useMemo(() => {
    return myCandidates.filter((c) => {
      const pv = (c.pvResultRaw || '').toUpperCase();
      return Boolean(c.interviewDate) || pv.includes('LỊCH') || pv.includes('PV') || pv.includes('PHỎNG VẤN');
    });
  }, [myCandidates]);

  const ctvLeaderboard = useMemo(() => {
    const ctvMap = new Map();
    candidates.forEach((c) => {
      const code = (c.ctvCode || '').trim();
      if (!code || code === 'N/A' || code === '-' || code.length < 2) return;
      const upperCode = code.toUpperCase();
      if (!ctvMap.has(upperCode)) {
        const matchedItem = ctvItems.find((item) => (item.ctvCode || '').toUpperCase().trim() === upperCode);
        ctvMap.set(upperCode, {
          ctvCode: upperCode,
          name: matchedItem?.name || `CTV ${upperCode}`,
          total: 0,
          passCv: 0,
          onboard: 0
        });
      }
      const entry = ctvMap.get(upperCode);
      entry.total++;
      const cvRes = (c.cvResultRaw || '').toUpperCase();
      const pvRes = (c.pvResultRaw || '').toUpperCase();
      if (cvRes.includes('PASS')) entry.passCv++;
      if (c.onboardingDate || pvRes.includes('PASS') || pvRes.includes('ONBOARD') || cvRes.includes('ONBOARD')) {
        entry.onboard++;
      }
    });
    return Array.from(ctvMap.values())
      .sort((a, b) => (b.onboard !== a.onboard ? b.onboard - a.onboard : b.passCv - a.passCv))
      .slice(0, 5);
  }, [candidates, ctvItems]);

  const handleOpenSubmitForJob = (job = null) => {
    setSelectedJobForSubmit(job);
    setIsSubmitModalOpen(true);
    try {
      confetti({ particleCount: 25, spread: 50, origin: { y: 0.7 } });
    } catch {}
  };

  const PIPELINE_STEPS = [
    { id: 'da-gui', label: 'Đã gửi' },
    { id: 'sang-loc', label: 'Sàng lọc' },
    { id: 'phong-van', label: 'Phỏng vấn' },
    { id: 'offer', label: 'Offer' },
    { id: 'di-lam', label: 'Đi làm' }
  ];

  const renderJobLabel = (status = '') => {
    const st = status.toLowerCase();
    if (st.includes('gấp')) {
      return (
        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-bold bg-rose-50 dark:bg-rose-950/60 text-rose-700 dark:text-rose-300 border border-rose-200 dark:border-rose-800/60">
          <Flame className="w-3 h-3 text-rose-500" />
          <span>Gấp</span>
        </span>
      );
    }
    if (st.includes('mới') || st.includes('lại')) {
      return (
        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-bold bg-blue-50 dark:bg-blue-950/60 text-blue-700 dark:text-blue-300 border border-blue-200 dark:border-blue-800/60">
          <Sparkles className="w-3 h-3 text-blue-500" />
          <span>Mới</span>
        </span>
      );
    }
    return null;
  };

  return (
    <div className="space-y-5 animate-fade-in pb-24 md:pb-12">
      {/* ── 1. COMPACT TOP HERO (Designed for 1366x768 above-the-fold visibility) ── */}
      <section className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-4 sm:p-5 shadow-2xs space-y-3.5">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
          <div>
            <h1 className="text-xl sm:text-2xl font-extrabold tracking-tight text-slate-900 dark:text-white">
              Giới thiệu ứng viên, nhận hoa hồng
            </h1>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              Đang tuyển: <strong className="text-slate-800 dark:text-slate-200">{activeJobs.length} job</strong>
              <span className="mx-2 text-slate-300 dark:text-slate-700">•</span>
              Cần gấp: <strong className="text-rose-600 dark:text-rose-400">{urgentCount} job</strong>
              <span className="mx-2 text-slate-300 dark:text-slate-700">•</span>
              Hoa hồng: <strong className="text-blue-600 dark:text-blue-400">Theo chính sách từng job trên Google Sheet</strong>
            </p>
          </div>

          <button
            type="button"
            onClick={() => handleOpenSubmitForJob(null)}
            className="w-full md:w-auto px-5 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-bold text-sm shadow-xs transition-colors flex items-center justify-center gap-2 cursor-pointer shrink-0"
          >
            <FileUp className="w-4 h-4" />
            <span>Nộp CV</span>
          </button>
        </div>

        {/* Single Job Search Bar (Position + Location) */}
        <div className="grid grid-cols-1 sm:grid-cols-12 gap-2">
          <div className="relative sm:col-span-7">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={jobKeyword}
              onChange={(e) => setJobKeyword(e.target.value)}
              placeholder="Tìm vị trí tuyển dụng, công ty..."
              className="w-full pl-9 pr-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs sm:text-sm text-slate-900 dark:text-white placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-500/30"
            />
          </div>
          <div className="relative sm:col-span-4">
            <MapPin className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={jobLocation}
              onChange={(e) => setJobLocation(e.target.value)}
              placeholder="Khu vực (VD: Hà Nội, HCM)"
              className="w-full pl-9 pr-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs sm:text-sm text-slate-900 dark:text-white placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-500/30"
            />
          </div>
          {(jobKeyword || jobLocation) ? (
            <button
              type="button"
              onClick={() => {
                setJobKeyword('');
                setJobLocation('');
              }}
              className="sm:col-span-1 py-2 px-3 rounded-xl border border-slate-200 dark:border-slate-700 text-xs font-semibold text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
            >
              Xóa
            </button>
          ) : (
            <button
              type="button"
              onClick={() => onNavigateToJobs && onNavigateToJobs()}
              className="sm:col-span-1 py-2 px-2 rounded-xl border border-slate-200 dark:border-slate-700 text-xs font-semibold text-blue-600 dark:text-blue-400 hover:bg-blue-50 dark:hover:bg-slate-800 cursor-pointer whitespace-nowrap"
              title="Xem tất cả việc làm"
            >
              Tất cả
            </button>
          )}
        </div>
      </section>

      {/* ── 2. URGENT JOBS LIST (Immediately visible above the fold on 1366x768) ── */}
      <section id="section-jobs" className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-2xs overflow-hidden">
        <div className="px-4 sm:px-5 py-3.5 border-b border-slate-100 dark:border-slate-800 flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Flame className="w-4 h-4 text-rose-500 shrink-0" />
            <h2 className="text-sm sm:text-base font-bold text-slate-900 dark:text-white">
              Việc làm cần gấp
            </h2>
          </div>
          {onNavigateToJobs && (
            <button
              type="button"
              onClick={onNavigateToJobs}
              className="text-xs font-semibold text-blue-600 dark:text-blue-400 hover:underline flex items-center gap-1 cursor-pointer"
            >
              <span>Xem tất cả ({activeJobs.length})</span>
              <ChevronRight className="w-3.5 h-3.5" />
            </button>
          )}
        </div>

        {/* Loading State */}
        {isLoading ? (
          <div className="p-4 sm:p-5 space-y-3" aria-label="Đang tải danh sách việc làm">
            {[1, 2, 3, 4].map((row) => (
              <div key={row} className="h-12 rounded-xl bg-slate-100 dark:bg-slate-800 animate-pulse" />
            ))}
          </div>
        ) : errorMsg && activeJobs.length === 0 ? (
          /* Error State */
          <div className="p-8 text-center space-y-3">
            <AlertCircle className="w-8 h-8 text-rose-500 mx-auto" />
            <p className="text-sm font-bold text-slate-900 dark:text-white">Không thể tải danh sách việc làm</p>
            <p className="text-xs text-slate-500 dark:text-slate-400 max-w-md mx-auto">{errorMsg}</p>
            <button
              type="button"
              onClick={onRetry}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold cursor-pointer"
            >
              <RefreshCw className="w-3.5 h-3.5" />
              <span>Thử lại</span>
            </button>
          </div>
        ) : urgentJobs.length === 0 ? (
          /* Empty State */
          <div className="p-8 text-center space-y-3">
            <Briefcase className="w-8 h-8 text-slate-400 mx-auto" />
            <p className="text-sm font-bold text-slate-900 dark:text-white">
              Không tìm thấy job phù hợp
            </p>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Thử đổi từ khóa tìm kiếm hoặc gửi CV tự do để hệ thống ghép vị trí phù hợp.
            </p>
            <div className="flex items-center justify-center gap-2">
              {(jobKeyword || jobLocation) && (
                <button
                  type="button"
                  onClick={() => {
                    setJobKeyword('');
                    setJobLocation('');
                  }}
                  className="px-4 py-2 rounded-xl border border-slate-200 dark:border-slate-700 text-xs font-semibold text-slate-700 dark:text-slate-300 cursor-pointer"
                >
                  Xóa bộ lọc
                </button>
              )}
              <button
                type="button"
                onClick={() => handleOpenSubmitForJob(null)}
                className="px-4 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold cursor-pointer"
              >
                Nộp CV
              </button>
            </div>
          </div>
        ) : (
          <>
            {/* Desktop Table (>= md) */}
            <div className="hidden md:block overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-slate-50 dark:bg-slate-800/70 text-slate-500 dark:text-slate-400 font-semibold border-b border-slate-200 dark:border-slate-800">
                  <tr>
                    <th className="py-2.5 px-4">Vị trí</th>
                    <th className="py-2.5 px-4">Lương</th>
                    <th className="py-2.5 px-4">Hoa hồng</th>
                    <th className="py-2.5 px-4">Hạn nộp</th>
                    <th className="py-2.5 px-4 text-right">Thao tác</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                  {urgentJobs.map((job) => (
                    <tr
                      key={job.id}
                      className="hover:bg-slate-50/80 dark:hover:bg-slate-800/40 transition-colors"
                    >
                      <td className="py-3 px-4">
                        <div className="flex items-center gap-2 flex-wrap">
                          <button
                            type="button"
                            onClick={() => onOpenJobDetail && onOpenJobDetail(job)}
                            className="font-bold text-sm text-slate-900 dark:text-white hover:text-blue-600 dark:hover:text-blue-400 text-left cursor-pointer"
                          >
                            {job.title}
                          </button>
                          {renderJobLabel(job.status)}
                        </div>
                        <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
                          {job.company || 'Doanh nghiệp đối tác'} • {job.location || 'Toàn quốc'}
                        </p>
                      </td>
                      <td className="py-3 px-4 font-semibold text-slate-800 dark:text-slate-200 whitespace-nowrap">
                        {job.salary || 'Thỏa thuận'}
                      </td>
                      <td className="py-3 px-4 font-bold text-blue-600 dark:text-blue-400 whitespace-nowrap">
                        {job.bonus || 'Theo chính sách'}
                      </td>
                      <td className="py-3 px-4 text-slate-600 dark:text-slate-300 whitespace-nowrap">
                        {job.deadline || 'Đang mở'}
                      </td>
                      <td className="py-3 px-4 text-right whitespace-nowrap">
                        <button
                          type="button"
                          onClick={() => handleOpenSubmitForJob(job)}
                          className="px-3.5 py-1.5 rounded-lg bg-blue-600 hover:bg-blue-700 text-white font-bold text-xs transition-colors cursor-pointer"
                        >
                          Nộp CV
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {/* Mobile Cards (375px / < md) */}
            <div className="md:hidden divide-y divide-slate-100 dark:divide-slate-800">
              {urgentJobs.map((job) => (
                <div key={job.id} className="p-4 space-y-2.5">
                  <div className="flex items-start justify-between gap-2">
                    <button
                      type="button"
                      onClick={() => onOpenJobDetail && onOpenJobDetail(job)}
                      className="font-bold text-sm text-slate-900 dark:text-white text-left"
                    >
                      {job.title}
                    </button>
                    {renderJobLabel(job.status)}
                  </div>
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    {job.company || 'Doanh nghiệp đối tác'} • {job.location || 'Toàn quốc'}
                  </p>
                  <div className="grid grid-cols-3 gap-2 pt-1 text-[11px]">
                    <div>
                      <span className="text-slate-400 block">Lương</span>
                      <strong className="text-slate-800 dark:text-slate-200">{job.salary || 'Thỏa thuận'}</strong>
                    </div>
                    <div>
                      <span className="text-slate-400 block">Hoa hồng</span>
                      <strong className="text-blue-600 dark:text-blue-400">{job.bonus || 'Theo chính sách'}</strong>
                    </div>
                    <div>
                      <span className="text-slate-400 block">Hạn nộp</span>
                      <strong className="text-slate-700 dark:text-slate-300">{job.deadline || 'Đang mở'}</strong>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => handleOpenSubmitForJob(job)}
                    className="w-full py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-bold text-xs cursor-pointer"
                  >
                    Nộp CV
                  </button>
                </div>
              ))}
            </div>
          </>
        )}
      </section>

      {/* ── 3. MY CANDIDATES PIPELINE ("Hồ sơ của tôi") ── */}
      <section id="section-my-candidates" className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-4 sm:p-5 shadow-2xs space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-3 border-b border-slate-100 dark:border-slate-800">
          <div>
            <div className="flex items-center gap-2">
              <h2 className="text-base font-bold text-slate-900 dark:text-white">
                Hồ sơ của tôi
              </h2>
              {currentCtv && (
                <span className="px-2 py-0.5 rounded-full bg-blue-50 dark:bg-blue-950/60 text-blue-700 dark:text-blue-300 text-[11px] font-mono font-bold border border-blue-200 dark:border-blue-800">
                  {currentCtv.ctvCode}
                </span>
              )}
            </div>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              Theo dõi tiến độ hồ sơ bạn đã gửi qua 5 bước tuyển dụng
            </p>
          </div>

          {currentCtv && (
            <button
              type="button"
              onClick={() => handleOpenSubmitForJob(null)}
              className="px-4 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-bold text-xs cursor-pointer flex items-center justify-center gap-1.5"
            >
              <FileUp className="w-3.5 h-3.5" />
              <span>Nộp CV</span>
            </button>
          )}
        </div>

        {currentCtv ? (
          <div className="space-y-4">
            {/* 5-Stage Pipeline: Đã gửi -> Sàng lọc -> Phỏng vấn -> Offer -> Đi làm */}
            <div className="grid grid-cols-2 sm:grid-cols-5 gap-2">
              {PIPELINE_STEPS.map((step, idx) => {
                const count = pipelineCounts[step.id] || 0;
                const isSelected = myStageFilter === step.id;
                return (
                  <button
                    key={step.id}
                    type="button"
                    onClick={() => setMyStageFilter(isSelected ? 'all' : step.id)}
                    className={`p-3 rounded-xl border text-left transition-all cursor-pointer ${
                      isSelected
                        ? 'bg-blue-600 text-white border-blue-600'
                        : 'bg-slate-50 dark:bg-slate-800/70 text-slate-800 dark:text-slate-200 border-slate-200 dark:border-slate-700 hover:border-blue-300'
                    }`}
                  >
                    <div className="flex items-center justify-between text-[11px] font-semibold">
                      <span>{idx + 1}. {step.label}</span>
                      {idx < PIPELINE_STEPS.length - 1 && (
                        <ArrowRight className={`w-3 h-3 hidden sm:inline ${isSelected ? 'text-blue-200' : 'text-slate-400'}`} />
                      )}
                    </div>
                    <p className={`text-lg font-extrabold mt-1 ${isSelected ? 'text-white' : 'text-slate-900 dark:text-white'}`}>
                      {count}
                    </p>
                  </button>
                );
              })}
            </div>

            {/* Search & Reset Filter */}
            <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-2">
              <div className="relative flex-1 max-w-sm">
                <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={myCandidateSearch}
                  onChange={(e) => setMyCandidateSearch(e.target.value)}
                  placeholder="Tìm tên ứng viên, vị trí..."
                  className="w-full pl-8 pr-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-500/30"
                />
              </div>
              {myStageFilter !== 'all' && (
                <button
                  type="button"
                  onClick={() => setMyStageFilter('all')}
                  className="text-xs font-semibold text-blue-600 dark:text-blue-400 hover:underline cursor-pointer"
                >
                  Xem tất cả ({myCandidates.length})
                </button>
              )}
            </div>

            {/* Candidates List */}
            {filteredMyCandidates.length === 0 ? (
              <div className="p-6 text-center rounded-xl bg-slate-50 dark:bg-slate-800/50 border border-dashed border-slate-300 dark:border-slate-700 space-y-2">
                <FileText className="w-7 h-7 text-slate-400 mx-auto" />
                <p className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                  {myCandidates.length === 0
                    ? 'Bạn chưa có hồ sơ ứng viên nào được ghi nhận.'
                    : 'Không có hồ sơ nào ở bước lọc hiện tại.'}
                </p>
              </div>
            ) : (
              <>
                <div className="hidden md:block overflow-x-auto rounded-xl border border-slate-200 dark:border-slate-800">
                  <table className="w-full text-left text-xs">
                    <thead className="bg-slate-50 dark:bg-slate-800/80 text-slate-500 dark:text-slate-400 font-semibold border-b border-slate-200 dark:border-slate-700">
                      <tr>
                        <th className="py-2.5 px-4">Ứng viên</th>
                        <th className="py-2.5 px-4">Vị trí</th>
                        <th className="py-2.5 px-4">Bước hiện tại</th>
                        <th className="py-2.5 px-4">Ngày gửi</th>
                        <th className="py-2.5 px-4 text-right">Hồ sơ</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                      {filteredMyCandidates.map((c) => {
                        const stage = getCandidatePipelineStage(c);
                        const stepLabel = PIPELINE_STEPS.find((s) => s.id === stage)?.label || 'Đã gửi';
                        return (
                          <tr key={c.id} className="hover:bg-slate-50/70 dark:hover:bg-slate-800/40">
                            <td className="py-3 px-4 font-bold text-slate-900 dark:text-white">{c.name}</td>
                            <td className="py-3 px-4 text-slate-700 dark:text-slate-300">
                              {c.position || c.positionCompany || 'N/A'}
                            </td>
                            <td className="py-3 px-4">
                              <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-blue-50 dark:bg-blue-950/60 text-blue-700 dark:text-blue-300 font-semibold text-[11px] border border-blue-200 dark:border-blue-800">
                                {stepLabel}
                              </span>
                            </td>
                            <td className="py-3 px-4 text-slate-500 dark:text-slate-400">{c.timestamp || '-'}</td>
                            <td className="py-3 px-4 text-right">
                              {c.cvUrl ? (
                                <a
                                  href={c.cvUrl}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  className="text-blue-600 dark:text-blue-400 font-semibold hover:underline"
                                >
                                  Xem CV
                                </a>
                              ) : (
                                <span className="text-slate-400">-</span>
                              )}
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>

                {/* Mobile Cards for My Candidates */}
                <div className="md:hidden space-y-2.5">
                  {filteredMyCandidates.map((c) => {
                    const stage = getCandidatePipelineStage(c);
                    const stepLabel = PIPELINE_STEPS.find((s) => s.id === stage)?.label || 'Đã gửi';
                    return (
                      <div
                        key={c.id}
                        className="p-3.5 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 space-y-1.5 text-xs"
                      >
                        <div className="flex items-center justify-between gap-2">
                          <strong className="text-slate-900 dark:text-white">{c.name}</strong>
                          <span className="px-2 py-0.5 rounded-full bg-blue-50 dark:bg-blue-950 text-blue-700 dark:text-blue-300 font-semibold text-[11px]">
                            {stepLabel}
                          </span>
                        </div>
                        <p className="text-slate-600 dark:text-slate-300">{c.position || c.positionCompany || 'N/A'}</p>
                        <p className="text-[11px] text-slate-400">Ngày gửi: {c.timestamp || '-'}</p>
                      </div>
                    );
                  })}
                </div>
              </>
            )}
          </div>
        ) : (
          /* Not logged in: Secure Login Invitation (no unauthenticated CTV lookup) */
          <div className="p-6 text-center rounded-xl bg-slate-50 dark:bg-slate-800/40 border border-slate-200 dark:border-slate-800 space-y-3">
            <div className="w-10 h-10 rounded-xl bg-blue-50 dark:bg-blue-950/60 text-blue-600 dark:text-blue-400 flex items-center justify-center mx-auto border border-blue-200 dark:border-blue-800">
              <Users className="w-5 h-5" />
            </div>
            <div className="space-y-1">
              <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                Đăng nhập CTV để xem hồ sơ của bạn
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400 max-w-md mx-auto">
                Để bảo mật thông tin ứng viên, vui lòng đăng nhập tài khoản CTV để theo dõi tiến độ 5 bước (Đã gửi → Sàng lọc → Phỏng vấn → Offer → Đi làm).
              </p>
            </div>
            <button
              type="button"
              onClick={onOpenCtvAuth}
              className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-bold text-xs cursor-pointer shadow-xs"
            >
              <LogIn className="w-4 h-4" />
              <span>Đăng nhập CTV</span>
            </button>
          </div>
        )}
      </section>

      {/* ── 4. SECONDARY CTV TOOLS (Below the fold) ── */}
      {currentCtv && upcomingInterviews.length > 0 && (
        <CtvUpcomingInterviews
          upcomingInterviews={upcomingInterviews}
          onOpenCandidateDetail={onOpenCandidateDetail}
        />
      )}

      <CtvEarningsCalculator onOpenSubmitCv={() => handleOpenSubmitForJob(null)} />

      <CtvReferralKit activeCtvCode={activeCtvCode} currentCtv={currentCtv} />

      <CtvLeaderboard leaderboard={ctvLeaderboard} activeCtvCode={activeCtvCode} />

      {/* ── 5. UNIFIED SUBMIT CV MODAL ── */}
      <CtvSubmitCandidateModal
        isOpen={isSubmitModalOpen}
        onClose={() => setIsSubmitModalOpen(false)}
        jobItems={activeJobs}
        initialJob={selectedJobForSubmit}
        currentCtv={currentCtv}
        onSubmitCandidate={onSubmitCandidate}
        onOpenCtvAuth={onOpenCtvAuth}
        onNavigateToCvBuilder={() => {
          setIsSubmitModalOpen(false);
          if (onNavigateToCvBuilder) onNavigateToCvBuilder();
        }}
      />
    </div>
  );
}

export default memo(CtvDashboardView);
