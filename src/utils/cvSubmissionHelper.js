import { isSafeUrl, sanitizeUrl } from './dataNormalizer.js';

export const CUSTOM_JOB_OPTION_VALUE = '__OTHER__';
export const MAX_CV_FILE_SIZE_BYTES = 5 * 1024 * 1024; // 5 MB
export const ALLOWED_CV_EXTENSIONS = ['.pdf', '.doc', '.docx', '.png', '.jpg', '.jpeg'];

/**
 * Formats byte size into human-readable KB / MB string.
 * @param {number} bytes
 * @returns {string}
 */
export function formatFileSize(bytes) {
  const num = Number(bytes || 0);
  if (num < 1024) return `${num} B`;
  if (num < 1024 * 1024) return `${(num / 1024).toFixed(1)} KB`;
  return `${(num / (1024 * 1024)).toFixed(2)} MB`;
}

/**
 * Validates an uploaded CV file for extension and size limits.
 * @param {{ name?: string, size?: number }} file
 * @returns {{ valid: boolean, error: string }}
 */
export function validateCvFile(file) {
  if (!file || !file.name) {
    return { valid: false, error: 'Tệp CV không hợp lệ.' };
  }
  const lowerName = String(file.name).toLowerCase();
  const hasValidExt = ALLOWED_CV_EXTENSIONS.some((ext) => lowerName.endsWith(ext));
  if (!hasValidExt) {
    return {
      valid: false,
      error: 'Định dạng tệp chưa hỗ trợ. Vui lòng chọn PDF, DOC, DOCX, PNG hoặc JPG.'
    };
  }
  if (typeof file.size === 'number' && file.size > MAX_CV_FILE_SIZE_BYTES) {
    return {
      valid: false,
      error: `Dung lượng tệp vượt quá 5MB (${formatFileSize(file.size)}). Vui lòng nén nhỏ hoặc gửi qua Link Google Drive.`
    };
  }
  return { valid: true, error: '' };
}

/**
 * Normalizes a CV URL input by prepending https:// for bare domain URLs
 * while preserving dangerous protocols so isSafeUrl() can reject them.
 * @param {string} rawUrl
 * @returns {string}
 */
export function normalizeCvUrlInput(rawUrl) {
  const trimmed = String(rawUrl || '').trim();
  if (!trimmed) return '';
  if (/^(javascript|data|vbscript):/i.test(trimmed)) {
    return trimmed;
  }
  if (!/^https?:\/\//i.test(trimmed) && /^[a-z0-9.-]+\.[a-z]{2,}(\/|$)/i.test(trimmed)) {
    return `https://${trimmed}`;
  }
  return trimmed;
}

/**
 * Validates all required fields for submitting a candidate CV.
 * Supports both existing jobs and custom "Khác" job entry,
 * plus either an uploaded CV file or a Google Drive / web CV link.
 * @param {Object} params
 * @returns {{ valid: boolean, error: string, normalizedCvUrl: string }}
 */
export function validateCvSubmission({
  ctvCode,
  candidateName,
  phone,
  cvUrl = '',
  cvFile = null,
  isCustomJob = false,
  customJobTitle = ''
}) {
  const effectiveCtvCode = String(ctvCode || '').trim();
  if (!effectiveCtvCode) {
    return {
      valid: false,
      error: 'Vui lòng nhập hoặc chọn Mã CTV để ghi nhận hoa hồng',
      normalizedCvUrl: ''
    };
  }

  if (isCustomJob && !String(customJobTitle || '').trim()) {
    return {
      valid: false,
      error: 'Vui lòng nhập Tên vị trí công việc khi chọn mục Khác',
      normalizedCvUrl: ''
    };
  }

  const cleanName = String(candidateName || '').trim();
  if (!cleanName) {
    return {
      valid: false,
      error: 'Vui lòng nhập Họ và tên ứng viên',
      normalizedCvUrl: ''
    };
  }

  const cleanPhone = String(phone || '').trim();
  const digitsOnly = cleanPhone.replace(/\D/g, '');
  if (!cleanPhone || digitsOnly.length < 8) {
    return {
      valid: false,
      error: 'Vui lòng nhập Số điện thoại ứng viên hợp lệ (ít nhất 8 chữ số)',
      normalizedCvUrl: ''
    };
  }

  const normalizedCvUrl = normalizeCvUrlInput(cvUrl);
  const hasFile = Boolean(cvFile && cvFile.name);

  if (!normalizedCvUrl && !hasFile) {
    return {
      valid: false,
      error: 'Vui lòng tải lên Tệp CV hoặc nhập Link CV (Google Drive, Dropbox, TopCV...)',
      normalizedCvUrl: ''
    };
  }

  if (normalizedCvUrl && (!isSafeUrl(normalizedCvUrl) || !/^https?:\/\//i.test(normalizedCvUrl))) {
    return {
      valid: false,
      error: 'Link CV không an toàn hoặc không hợp lệ. Vui lòng nhập link bắt đầu bằng https:// hoặc http://',
      normalizedCvUrl: ''
    };
  }

  if (hasFile) {
    const fileCheck = validateCvFile(cvFile);
    if (!fileCheck.valid) {
      return {
        valid: false,
        error: fileCheck.error,
        normalizedCvUrl: ''
      };
    }
  }

  return { valid: true, error: '', normalizedCvUrl };
}

/**
 * Builds a complete, CRM-compatible candidate payload from CV submission form data.
 * @param {Object} params
 * @returns {Object}
 */
export function buildSubmittedCandidatePayload({
  ctvCode,
  ctvName = '',
  candidateName,
  phone,
  email = '',
  desiredSalary = '',
  startTime = '',
  cvUrl = '',
  cvFile = null,
  notes = '',
  selectedJob = null,
  isCustomJob = false,
  customJobTitle = '',
  customCompany = ''
}) {
  const effectiveCtvCode = String(ctvCode || '').trim().toUpperCase();
  const now = new Date();
  const formattedTimestamp = `${String(now.getDate()).padStart(2, '0')}/${String(now.getMonth() + 1).padStart(2, '0')}/${now.getFullYear()} ${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`;

  const resolvedPosition = isCustomJob
    ? String(customJobTitle || '').trim() || 'Vị trí khác'
    : selectedJob?.title || 'Chưa chọn vị trí';

  const resolvedCompany = isCustomJob
    ? String(customCompany || '').trim() || 'Doanh nghiệp đối tác'
    : selectedJob?.company || 'FastHunt Partner';

  const resolvedPositionCompany = isCustomJob
    ? `${resolvedPosition} - ${resolvedCompany}`
    : selectedJob
      ? `${selectedJob.title} - ${selectedJob.company}`
      : 'Vị trí chung';

  const cleanCvUrl = cvUrl ? sanitizeUrl(normalizeCvUrlInput(cvUrl)) : '';
  const hasFile = Boolean(cvFile && cvFile.name);

  return {
    id: `uv_ctv_${Date.now()}`,
    name: String(candidateName || '').trim(),
    phone: String(phone || '').trim(),
    ctvCode: effectiveCtvCode,
    ctvName: ctvName || `CTV ${effectiveCtvCode}`,
    positionCompany: resolvedPositionCompany,
    position: resolvedPosition,
    company: resolvedCompany,
    isCustomJob: Boolean(isCustomJob),
    desiredSalary: String(desiredSalary || '').trim() || selectedJob?.salary || 'Thỏa thuận',
    startTime: String(startTime || '').trim() || 'Sẵn sàng ngay',
    cvUrl: cleanCvUrl || (hasFile ? cvFile.dataUrl || '' : ''),
    cvFileName: hasFile ? cvFile.name : '',
    cvFileSize: hasFile ? cvFile.size || 0 : 0,
    cvFileType: hasFile ? cvFile.type || '' : '',
    email: String(email || '').trim(),
    notes: String(notes || '').trim(),
    cvResultRaw: 'Mới tiếp nhận',
    pvResultRaw: 'Chờ duyệt CV',
    statusCandidate: 'Mới gửi',
    interviewDate: '',
    interviewTime: '',
    interviewLocation: '',
    onboardingDate: '',
    onboardingSalary: '',
    bonusDate: selectedJob?.bonus || 'Theo chính sách',
    timestamp: formattedTimestamp,
    isLocalSubmitted: true
  };
}
