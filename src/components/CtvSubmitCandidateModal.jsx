import React, { useState, useEffect, useMemo, useRef } from 'react';
import {
  FileUp,
  X,
  User,
  Phone,
  Mail,
  Briefcase,
  DollarSign,
  Calendar,
  Link2,
  FileText,
  ExternalLink,
  Sparkles,
  ShieldCheck,
  CheckCircle2,
  AlertCircle,
  Upload,
  Building,
  Trash2,
  FolderUp
} from 'lucide-react';
import confetti from 'canvas-confetti';
import { CTV_SUBMIT_CV_FORM_URL } from '../services/sheetsService';
import { filterActiveJobs } from '../utils/dataNormalizer';
import {
  CUSTOM_JOB_OPTION_VALUE,
  validateCvSubmission,
  validateCvFile,
  formatFileSize,
  buildSubmittedCandidatePayload
} from '../utils/cvSubmissionHelper';

export default function CtvSubmitCandidateModal({
  isOpen,
  onClose,
  jobItems = [],
  initialJob = null,
  currentCtv = null,
  onSubmitCandidate = () => { },
  onOpenCtvAuth = () => { },
  onNavigateToCvBuilder = null
}) {
  const activeJobs = useMemo(() => filterActiveJobs(jobItems), [jobItems]);
  const [selectedJobId, setSelectedJobId] = useState('');
  const [customJobTitle, setCustomJobTitle] = useState('');
  const [customCompany, setCustomCompany] = useState('');
  const [ctvCodeInput, setCtvCodeInput] = useState(() => {
    if (currentCtv?.ctvCode) return currentCtv.ctvCode;
    if (typeof window !== 'undefined') {
      return localStorage.getItem('fasthunt_referred_ctv') || '';
    }
    return '';
  });
  const [candidateName, setCandidateName] = useState('');
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [desiredSalary, setDesiredSalary] = useState('');
  const [startTime, setStartTime] = useState('');
  const [cvMode, setCvMode] = useState('file'); // 'file' | 'link'
  const [cvUrl, setCvUrl] = useState('');
  const [cvFile, setCvFile] = useState(null);
  const [isDraggingFile, setIsDraggingFile] = useState(false);
  const fileInputRef = useRef(null);
  const [notes, setNotes] = useState('');
  const [errorMsg, setErrorMsg] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submittedCandidate, setSubmittedCandidate] = useState(null);

  const resetFormFields = () => {
    setCandidateName('');
    setPhone('');
    setEmail('');
    setDesiredSalary('');
    setStartTime('');
    setCvUrl('');
    setCvFile(null);
    setCustomJobTitle('');
    setCustomCompany('');
    setErrorMsg('');
    setIsSubmitting(false);
    setSubmittedCandidate(null);
  };

  // Reset form and sync initial job when modal opens
  useEffect(() => {
    if (isOpen) {
      resetFormFields();
      if (initialJob) {
        setSelectedJobId(String(initialJob.id));
      } else if (activeJobs.length > 0) {
        setSelectedJobId((prev) =>
          prev && (prev === CUSTOM_JOB_OPTION_VALUE || activeJobs.some((j) => String(j.id) === String(prev)))
            ? prev
            : String(activeJobs[0].id)
        );
      } else {
        setSelectedJobId(CUSTOM_JOB_OPTION_VALUE);
      }
    }
  }, [isOpen, initialJob, activeJobs]);

  useEffect(() => {
    if (currentCtv?.ctvCode) {
      setCtvCodeInput(currentCtv.ctvCode);
    }
  }, [currentCtv]);

  if (!isOpen) return null;

  const isCustomJob = selectedJobId === CUSTOM_JOB_OPTION_VALUE;
  const selectedJob = isCustomJob ? null : activeJobs.find((j) => String(j.id) === String(selectedJobId));

  const driveUploadUrl =
    (typeof window !== 'undefined' && localStorage.getItem('fasthunt_drive_upload_url')) ||
    CTV_SUBMIT_CV_FORM_URL;

  const handleFileSelect = (file) => {
    if (!file) return;
    setErrorMsg('');
    const check = validateCvFile(file);
    if (!check.valid) {
      setErrorMsg(check.error);
      return;
    }

    // Store lightweight Data URL if <= 1.5MB so localStorage stays fast and within quota
    if (file.size <= 1.5 * 1024 * 1024 && typeof FileReader !== 'undefined') {
      const reader = new FileReader();
      reader.onload = (ev) => {
        setCvFile({
          name: file.name,
          size: file.size,
          type: file.type,
          dataUrl: typeof ev.target?.result === 'string' ? ev.target.result : ''
        });
      };
      reader.onerror = () => {
        setCvFile({ name: file.name, size: file.size, type: file.type, dataUrl: '' });
      };
      reader.readAsDataURL(file);
    } else {
      setCvFile({ name: file.name, size: file.size, type: file.type, dataUrl: '' });
    }
  };

  const handleSubmit = (e) => {
    if (e) e.preventDefault();
    if (isSubmitting) return;
    setErrorMsg('');

    const effectiveCtvCode = (currentCtv?.ctvCode || ctvCodeInput || '').trim();
    const validation = validateCvSubmission({
      ctvCode: effectiveCtvCode,
      candidateName,
      phone,
      cvUrl,
      cvFile,
      isCustomJob,
      customJobTitle
    });

    if (!validation.valid) {
      setErrorMsg(validation.error);
      return;
    }

    setIsSubmitting(true);

    const newCandidate = buildSubmittedCandidatePayload({
      ctvCode: effectiveCtvCode,
      ctvName: currentCtv?.name,
      candidateName,
      phone,
      email,
      desiredSalary,
      startTime,
      cvUrl: validation.normalizedCvUrl,
      cvFile,
      notes,
      selectedJob,
      isCustomJob,
      customJobTitle,
      customCompany
    });

    try {
      confetti({
        particleCount: 60,
        spread: 80,
        origin: { y: 0.6 }
      });
    } catch (err) { }

    setTimeout(() => {
      onSubmitCandidate(newCandidate);
      setIsSubmitting(false);
      setSubmittedCandidate(newCandidate);
    }, 350);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-slate-950/70 backdrop-blur-xs animate-fade-in">
      <div className="relative w-full max-w-2xl bg-white dark:bg-slate-900 rounded-3xl border border-slate-200 dark:border-slate-800 shadow-2xl overflow-hidden flex flex-col max-h-[92vh]">
        {/* Modal Header */}
        <div className="p-5 bg-gradient-to-r from-blue-700 via-blue-800 to-slate-900 text-white flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="p-2 rounded-2xl bg-white/10 backdrop-blur-md border border-white/20 text-white">
              <FileUp className="w-5 h-5 text-amber-300" />
            </div>
            <div>
              <h2 className="font-extrabold text-base sm:text-lg tracking-tight">
                Nộp Hồ Sơ Ứng Viên Về Doanh Nghiệp
              </h2>
              <p className="text-xs text-blue-100/90">
                Ghi nhận mã CTV tức thì • Cập nhật tiến độ & bảo lưu hoa hồng 100%
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-2 rounded-xl bg-white/10 hover:bg-white/20 text-white transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* CTV Identity Badge */}
        <div className="px-5 py-3 bg-slate-50 dark:bg-slate-950/60 border-b border-slate-200 dark:border-slate-800 flex flex-wrap items-center justify-between gap-2 text-xs">
          {currentCtv ? (
            <div className="flex items-center gap-2">
              <span className="text-slate-500 dark:text-slate-400">Ghi nhận cho CTV:</span>
              <span className="font-bold text-slate-800 dark:text-slate-100">{currentCtv.name}</span>
              <span className="px-2 py-0.5 rounded-full bg-blue-100 dark:bg-blue-900/60 text-blue-700 dark:text-blue-300 font-extrabold text-[11px]">
                Mã: {currentCtv.ctvCode}
              </span>
            </div>
          ) : (
            <div className="flex items-center gap-2 text-amber-700 dark:text-amber-400">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>Bạn chưa đăng nhập CTV. Vui lòng nhập mã CTV bên dưới để tính hoa hồng:</span>
            </div>
          )}

          {!currentCtv && (
            <button
              type="button"
              onClick={onOpenCtvAuth}
              className="text-blue-600 dark:text-blue-400 hover:underline font-bold text-xs cursor-pointer"
            >
              Đăng nhập CTV ngay →
            </button>
          )}
        </div>

        {/* Step 1: Choose Submission Method */}
        {!submittedCandidate && onNavigateToCvBuilder && (
          <div className="px-5 pt-3 flex items-center gap-2 text-xs">
            <span className="px-3 py-1.5 rounded-lg bg-blue-600 text-white font-bold">
              1. Nộp tệp / Link CV có sẵn
            </span>
            <button
              type="button"
              onClick={onNavigateToCvBuilder}
              className="px-3 py-1.5 rounded-lg border border-blue-200 dark:border-blue-800 text-blue-600 dark:text-blue-400 hover:bg-blue-50 dark:hover:bg-blue-950/50 font-semibold cursor-pointer transition-colors"
            >
              2. Tạo CV mới bằng Studio →
            </button>
          </div>
        )}

        {/* Error message */}
        {errorMsg && !submittedCandidate && (
          <div className="mx-5 mt-4 p-3 rounded-xl bg-rose-50 dark:bg-rose-950/50 border border-rose-200 dark:border-rose-800 text-rose-700 dark:text-rose-300 text-xs flex items-center gap-2">
            <AlertCircle className="w-4 h-4 shrink-0" />
            <span>{errorMsg}</span>
          </div>
        )}

        {/* Success Confirmation View */}
        {submittedCandidate ? (
          <div className="p-6 overflow-y-auto text-center space-y-4">
            <div className="w-14 h-14 mx-auto rounded-full bg-emerald-100 dark:bg-emerald-950/70 text-emerald-600 dark:text-emerald-400 flex items-center justify-center">
              <CheckCircle2 className="w-8 h-8" />
            </div>
            <div className="space-y-1">
              <h3 className="text-lg font-black text-slate-900 dark:text-white">
                Gửi CV Ứng Viên Thành Công!
              </h3>
              <p className="text-xs text-slate-600 dark:text-slate-400">
                Hồ sơ đã được ghi nhận vào hệ thống CRM FastHunt và bảo lưu hoa hồng cho mã{' '}
                <strong className="text-blue-600 dark:text-blue-400">{submittedCandidate.ctvCode}</strong>.
              </p>
            </div>

            <div className="p-4 rounded-2xl bg-slate-50 dark:bg-slate-800/70 border border-slate-200 dark:border-slate-700 text-left text-xs space-y-1.5">
              <div className="flex justify-between gap-2">
                <span className="text-slate-500">Ứng viên:</span>
                <strong className="text-slate-900 dark:text-white">{submittedCandidate.name}</strong>
              </div>
              <div className="flex justify-between gap-2">
                <span className="text-slate-500">Số điện thoại:</span>
                <strong className="text-slate-900 dark:text-white">{submittedCandidate.phone}</strong>
              </div>
              <div className="flex justify-between gap-2">
                <span className="text-slate-500">Vị trí ứng tuyển:</span>
                <strong className="text-slate-900 dark:text-white text-right">{submittedCandidate.positionCompany}</strong>
              </div>
              {submittedCandidate.cvFileName && (
                <div className="flex justify-between gap-2">
                  <span className="text-slate-500">Tệp CV đính kèm:</span>
                  <strong className="text-emerald-700 dark:text-emerald-400 truncate max-w-[220px]">
                    {submittedCandidate.cvFileName}
                  </strong>
                </div>
              )}
              <div className="flex justify-between gap-2">
                <span className="text-slate-500">Trạng thái:</span>
                <span className="px-2 py-0.5 rounded-full bg-emerald-100 dark:bg-emerald-950 text-emerald-700 dark:text-emerald-300 font-bold text-[11px]">
                  {submittedCandidate.cvResultRaw}
                </span>
              </div>
            </div>

            <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-center gap-2.5 pt-2">
              <button
                type="button"
                onClick={resetFormFields}
                className="px-5 py-2.5 rounded-xl border border-blue-600 text-blue-600 dark:text-blue-400 hover:bg-blue-50 dark:hover:bg-blue-950/40 font-bold text-xs cursor-pointer transition-colors"
              >
                + Nộp Thêm Ứng Viên Khác
              </button>
              <button
                type="button"
                onClick={onClose}
                className="px-6 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-extrabold text-xs cursor-pointer transition-colors shadow-md shadow-blue-500/20"
              >
                Hoàn Tất & Đóng
              </button>
            </div>
          </div>
        ) : (
          /* Form Body */
          <form onSubmit={handleSubmit} className="p-5 overflow-y-auto space-y-4">
            {/* CTV Code (if not logged in) */}
            {!currentCtv && (
              <div>
                <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                  Mã CTV Nhận Hoa Hồng <span className="text-rose-500">*</span>
                </label>
                <input
                  type="text"
                  value={ctvCodeInput}
                  onChange={(e) => setCtvCodeInput(e.target.value.toUpperCase())}
                  placeholder="Ví dụ: CTV01, CTV_HN02, THAO_HR..."
                  required
                  className="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white text-xs font-bold font-mono uppercase focus:ring-2 focus:ring-blue-500"
                />
              </div>
            )}

            {/* Job Selection */}
            <div>
              <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                Vị Trí Công Việc Tuyển Dụng <span className="text-rose-500">*</span>
              </label>
              <div className="relative">
                <select
                  value={selectedJobId}
                  onChange={(e) => setSelectedJobId(e.target.value)}
                  className="w-full pl-9 pr-3 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white text-xs font-semibold focus:ring-2 focus:ring-blue-500"
                >
                  {activeJobs.map((j) => (
                    <option key={j.id} value={j.id}>
                      {j.title} • {j.company || 'Doanh nghiệp'} ({j.salary || 'Lương thỏa thuận'} | Thưởng: {j.bonus || '30%'})
                    </option>
                  ))}
                  <option value={CUSTOM_JOB_OPTION_VALUE}>
                    ✨ Khác (Tự nhập vị trí &amp; doanh nghiệp khác)
                  </option>
                </select>
                <Briefcase className="w-4 h-4 text-blue-600 absolute left-3 top-3 pointer-events-none" />
              </div>

              {isCustomJob ? (
                <div className="mt-2.5 p-3 rounded-xl bg-amber-50/70 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-800/50 grid grid-cols-1 sm:grid-cols-2 gap-2.5 animate-fade-in">
                  <div>
                    <label className="block text-[11px] font-bold text-slate-700 dark:text-slate-300 mb-1">
                      Tên Vị Trí Khác <span className="text-rose-500">*</span>
                    </label>
                    <div className="relative">
                      <input
                        type="text"
                        value={customJobTitle}
                        onChange={(e) => setCustomJobTitle(e.target.value)}
                        placeholder="VD: Kế toán tổng hợp, Nhân viên Sale..."
                        required
                        className="w-full pl-8 pr-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white text-xs font-medium focus:ring-2 focus:ring-blue-500"
                      />
                      <Briefcase className="w-3.5 h-3.5 text-amber-600 absolute left-2.5 top-2.5" />
                    </div>
                  </div>
                  <div>
                    <label className="block text-[11px] font-bold text-slate-700 dark:text-slate-300 mb-1">
                      Tên Doanh Nghiệp / Khách Hàng
                    </label>
                    <div className="relative">
                      <input
                        type="text"
                        value={customCompany}
                        onChange={(e) => setCustomCompany(e.target.value)}
                        placeholder="VD: Công ty ABC (nếu có)"
                        className="w-full pl-8 pr-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white text-xs font-medium focus:ring-2 focus:ring-blue-500"
                      />
                      <Building className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-2.5" />
                    </div>
                  </div>
                </div>
              ) : (
                selectedJob && (
                  <div className="mt-2 p-2.5 rounded-xl bg-blue-50/70 dark:bg-blue-950/40 border border-blue-200/60 dark:border-blue-900/40 flex items-center justify-between text-xs">
                    <div>
                      <span className="text-slate-500 dark:text-slate-400">Doanh nghiệp: </span>
                      <strong className="text-slate-800 dark:text-slate-200">{selectedJob.company}</strong>
                      <span className="mx-2 text-slate-300">•</span>
                      <span className="text-slate-500 dark:text-slate-400">Lương: </span>
                      <strong className="text-slate-800 dark:text-slate-200">{selectedJob.salary || 'Thỏa thuận'}</strong>
                    </div>
                    <div className="text-emerald-700 dark:text-emerald-400 font-extrabold">
                      Hoa hồng: {selectedJob.bonus || 'Tới 30%'}
                    </div>
                  </div>
                )
              )}
            </div>

            {/* Candidate Info Grid */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                  Họ và Tên Ứng Viên <span className="text-rose-500">*</span>
                </label>
                <div className="relative">
                  <input
                    type="text"
                    value={candidateName}
                    onChange={(e) => setCandidateName(e.target.value)}
                    placeholder="Ví dụ: Trần Văn Nam"
                    required
                    className="w-full pl-8 pr-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white text-xs font-medium focus:ring-2 focus:ring-blue-500"
                  />
                  <User className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-2.5" />
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                  Số Điện Thoại Ứng Viên <span className="text-rose-500">*</span>
                </label>
                <div className="relative">
                  <input
                    type="tel"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    placeholder="09xx xxx xxx"
                    required
                    className="w-full pl-8 pr-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white text-xs font-medium focus:ring-2 focus:ring-blue-500"
                  />
                  <Phone className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-2.5" />
                </div>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div>
                <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                  Email Ứng Viên
                </label>
                <div className="relative">
                  <input
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="ungvien@gmail.com"
                    className="w-full pl-8 pr-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white text-xs font-medium focus:ring-2 focus:ring-blue-500"
                  />
                  <Mail className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-2.5" />
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                  Mức Lương Mong Muốn
                </label>
                <div className="relative">
                  <input
                    type="text"
                    value={desiredSalary}
                    onChange={(e) => setDesiredSalary(e.target.value)}
                    placeholder="Ví dụ: 15 - 20 triệu"
                    className="w-full pl-8 pr-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white text-xs font-medium"
                  />
                  <DollarSign className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-2.5" />
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                  Thời Gian Nhận Việc
                </label>
                <div className="relative">
                  <input
                    type="text"
                    value={startTime}
                    onChange={(e) => setStartTime(e.target.value)}
                    placeholder="Ví dụ: Sẵn sàng ngay"
                    className="w-full pl-8 pr-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white text-xs font-medium"
                  />
                  <Calendar className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-2.5" />
                </div>
              </div>
            </div>

            {/* CV Attachment: File Upload OR Drive/Web Link */}
            <div className="space-y-2.5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <label className="block text-xs font-bold text-slate-700 dark:text-slate-300">
                  Hồ Sơ CV Ứng Viên (Gửi Tệp Hoặc Link Drive) <span className="text-rose-500">*</span>
                </label>
                <div className="inline-flex rounded-xl bg-slate-100 dark:bg-slate-800 p-0.5 text-[11px] font-bold">
                  <button
                    type="button"
                    onClick={() => setCvMode('file')}
                    className={`px-2.5 py-1 rounded-lg transition-all cursor-pointer flex items-center gap-1 ${cvMode === 'file'
                        ? 'bg-white dark:bg-slate-700 text-blue-600 dark:text-blue-300 shadow-2xs'
                        : 'text-slate-500 dark:text-slate-400 hover:text-slate-800'
                      }`}
                  >
                    <Upload className="w-3 h-3" />
                    <span>Gửi Tệp CV</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setCvMode('link')}
                    className={`px-2.5 py-1 rounded-lg transition-all cursor-pointer flex items-center gap-1 ${cvMode === 'link'
                        ? 'bg-white dark:bg-slate-700 text-blue-600 dark:text-blue-300 shadow-2xs'
                        : 'text-slate-500 dark:text-slate-400 hover:text-slate-800'
                      }`}
                  >
                    <Link2 className="w-3 h-3" />
                    <span>Dán Link Drive</span>
                  </button>
                </div>
              </div>

              {cvMode === 'file' && (
                <div className="space-y-2">
                  <input
                    ref={fileInputRef}
                    type="file"
                    accept=".pdf,.doc,.docx,.png,.jpg,.jpeg"
                    onChange={(e) => {
                      const f = e.target.files?.[0];
                      if (f) handleFileSelect(f);
                    }}
                    className="hidden"
                  />

                  {!cvFile ? (
                    <div
                      onDragOver={(e) => {
                        e.preventDefault();
                        setIsDraggingFile(true);
                      }}
                      onDragLeave={() => setIsDraggingFile(false)}
                      onDrop={(e) => {
                        e.preventDefault();
                        setIsDraggingFile(false);
                        const dropped = e.dataTransfer.files?.[0];
                        if (dropped) handleFileSelect(dropped);
                      }}
                      onClick={() => fileInputRef.current?.click()}
                      className={`border-2 border-dashed rounded-2xl p-4 text-center cursor-pointer transition-all ${isDraggingFile
                          ? 'border-blue-500 bg-blue-50/70 dark:bg-blue-950/40'
                          : 'border-slate-300 dark:border-slate-700 hover:border-blue-400 hover:bg-slate-50 dark:hover:bg-slate-800/50'
                        }`}
                    >
                      <div className="w-10 h-10 mx-auto rounded-xl bg-blue-50 dark:bg-blue-950/60 text-blue-600 dark:text-blue-400 flex items-center justify-center mb-2">
                        <FileUp className="w-5 h-5" />
                      </div>
                      <p className="text-xs font-bold text-slate-800 dark:text-slate-200">
                        Kéo thả tệp CV vào đây hoặc <span className="text-blue-600 dark:text-blue-400 underline">chọn từ máy</span>
                      </p>
                      <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
                        Hỗ trợ PDF, DOC, DOCX, PNG, JPG (tối đa 5MB)
                      </p>
                    </div>
                  ) : (
                    <div className="p-3 rounded-2xl bg-emerald-50/80 dark:bg-emerald-950/30 border border-emerald-200 dark:border-emerald-800/60 flex items-center justify-between gap-3">
                      <div className="flex items-center gap-2.5 min-w-0">
                        <div className="w-9 h-9 rounded-xl bg-emerald-100 dark:bg-emerald-900/60 text-emerald-700 dark:text-emerald-300 flex items-center justify-center shrink-0">
                          <FileText className="w-4 h-4" />
                        </div>
                        <div className="min-w-0">
                          <p className="text-xs font-bold text-slate-900 dark:text-white truncate">{cvFile.name}</p>
                          <p className="text-[11px] text-emerald-700 dark:text-emerald-400 font-medium">
                            {formatFileSize(cvFile.size)} • Đã đính kèm sẵn sàng gửi
                          </p>
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() => {
                          setCvFile(null);
                          if (fileInputRef.current) fileInputRef.current.value = '';
                        }}
                        className="p-1.5 rounded-lg text-rose-600 hover:bg-rose-100 dark:hover:bg-rose-950/60 transition-colors cursor-pointer"
                        title="Xóa tệp đã chọn"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  )}

                  <div className="flex flex-wrap items-center justify-between gap-2 px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200/80 dark:border-slate-700/80 text-[11px]">
                    <span className="text-slate-600 dark:text-slate-300">
                      📁 Cần đẩy file trực tiếp lên Drive lưu trữ của hệ thống?
                    </span>
                    <a
                      href={driveUploadUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 font-bold text-blue-600 dark:text-blue-400 hover:underline"
                    >
                      <FolderUp className="w-3.5 h-3.5" />
                      <span>Gửi vào Google Drive ngay</span>
                      <ExternalLink className="w-3 h-3" />
                    </a>
                  </div>
                </div>
              )}

              {cvMode === 'link' && (
                <div>
                  <div className="relative">
                    <input
                      type="text"
                      value={cvUrl}
                      onChange={(e) => setCvUrl(e.target.value)}
                      placeholder="https://drive.google.com/file/d/... hoặc link xem CV"
                      className="w-full pl-8 pr-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white text-xs font-medium focus:ring-2 focus:ring-blue-500"
                    />
                    <Link2 className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-2.5" />
                  </div>
                  <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-1">
                    🔒 Hãy đảm bảo link Drive được mở quyền xem (Anyone with the link can view).
                  </p>
                </div>
              )}
            </div>

            {/* Notes & Pre-screening */}
            <div>
              <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                Đánh Giá Sơ Bộ / Ghi Chú Của CTV Về Ứng Viên
              </label>
              <textarea
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="Điểm mạnh, số năm kinh nghiệm, kỹ năng nổi bật hoặc lý do giới thiệu ứng viên..."
                rows={2}
                className="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white text-xs font-medium focus:ring-2 focus:ring-blue-500"
              />
            </div>

            {/* Action Buttons */}
            <div className="pt-2 flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3">
              <a
                href={CTV_SUBMIT_CV_FORM_URL}
                target="_blank"
                rel="noopener noreferrer"
                className="px-4 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 font-semibold text-xs flex items-center justify-center gap-1.5 transition-colors"
              >
                <span>Mở Google Form gốc</span>
                <ExternalLink className="w-3.5 h-3.5" />
              </a>

              <button
                type="submit"
                disabled={isSubmitting}
                className="px-6 py-2.5 rounded-xl bg-gradient-to-r from-blue-600 via-blue-700 to-blue-800 hover:from-blue-700 hover:to-blue-900 text-white font-extrabold text-xs shadow-lg shadow-blue-500/25 transition-all flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50"
              >
                <Sparkles className="w-4 h-4 text-amber-300" />
                <span>{isSubmitting ? 'Đang Gửi Hồ Sơ...' : 'Gửi Hồ Sơ Ứng Viên Về CRM'}</span>
              </button>
            </div>
          </form>
        )}

        {/* Footer */}
        <div className="p-3 bg-slate-50 dark:bg-slate-950 border-t border-slate-200 dark:border-slate-800 text-center text-[11px] text-slate-500">
          FastHunt CRM cam kết bảo mật hồ sơ và gửi thông báo lịch phỏng vấn cho CTV sớm nhất.
        </div>
      </div>
    </div>
  );
}
