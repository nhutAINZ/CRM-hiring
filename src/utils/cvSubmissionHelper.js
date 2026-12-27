import { isSafeUrl, sanitizeUrl } from './dataNormalizer.js';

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
 * @param {Object} params
 * @returns {{ valid: boolean, error: string, normalizedCvUrl: string }}
 */
export function validateCvSubmission({ ctvCode, candidateName, phone, cvUrl }) {
  const effectiveCtvCode = String(ctvCode || '').trim();
  if (!effectiveCtvCode) {
    return {
      valid: false,
      error: 'Vui lòng nhập hoặc chọn Mã CTV để ghi nhận hoa hồng',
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
  if (!normalizedCvUrl) {
    return {
      valid: false,
      error: 'Vui lòng nhập Link CV của ứng viên (Google Drive, Dropbox, TopCV...)',
      normalizedCvUrl: ''
    };
  }

  if (!isSafeUrl(normalizedCvUrl) || !/^https?:\/\//i.test(normalizedCvUrl)) {
    return {
      valid: false,
      error: 'Link CV không an toàn hoặc không hợp lệ. Vui lòng nhập link bắt đầu bằng https:// hoặc http://',
      normalizedCvUrl: ''
    };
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
  cvUrl,
  notes = '',
  selectedJob = null
}) {
  const effectiveCtvCode = String(ctvCode || '').trim().toUpperCase();
  const now = new Date();
  const formattedTimestamp = `${String(now.getDate()).padStart(2, '0')}/${String(now.getMonth() + 1).padStart(2, '0')}/${now.getFullYear()} ${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`;

  return {
    id: `uv_ctv_${Date.now()}`,
    name: String(candidateName || '').trim(),
    phone: String(phone || '').trim(),
    ctvCode: effectiveCtvCode,
    ctvName: ctvName || `CTV ${effectiveCtvCode}`,
    positionCompany: selectedJob ? `${selectedJob.title} - ${selectedJob.company}` : 'Vị trí chung',
    position: selectedJob?.title || 'Chưa chọn vị trí',
    company: selectedJob?.company || 'FastHunt Partner',
    desiredSalary: String(desiredSalary || '').trim() || selectedJob?.salary || 'Thỏa thuận',
    startTime: String(startTime || '').trim() || 'Sẵn sàng ngay',
    cvUrl: sanitizeUrl(normalizeCvUrlInput(cvUrl)),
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
