import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import {
  CUSTOM_JOB_OPTION_VALUE,
  formatFileSize,
  validateCvFile,
  normalizeCvUrlInput,
  validateCvSubmission,
  buildSubmittedCandidatePayload
} from '../../utils/cvSubmissionHelper.js';
import { isActiveJob, filterActiveJobs } from '../../utils/dataNormalizer.js';

describe('Unit Tests: Active Job Filtering (Hide Paused & Closed Jobs)', () => {
  it('isActiveJob should keep active jobs and hide paused/stopped/closed jobs', () => {
    assert.equal(isActiveJob({ title: 'Dev', status: 'Đang tuyển' }), true);
    assert.equal(isActiveJob({ title: 'Sales', status: 'Tuyển gấp' }), true);
    assert.equal(isActiveJob({ title: 'HR', status: 'Mở lại' }), true);
    assert.equal(isActiveJob({ title: 'QA', status: '' }), true);

    assert.equal(isActiveJob({ title: 'A', status: 'Tạm ngưng' }), false);
    assert.equal(isActiveJob({ title: 'B', status: 'Ngừng tuyển' }), false);
    assert.equal(isActiveJob({ title: 'C', status: 'Tạm dừng' }), false);
    assert.equal(isActiveJob({ title: 'D', status: 'Đã đóng' }), false);
    assert.equal(isActiveJob({ title: 'E', status: 'Hết hạn' }), false);
    assert.equal(isActiveJob({ title: 'F', status: 'Paused' }), false);
    assert.equal(isActiveJob({ title: 'G', status: 'Closed' }), false);
    assert.equal(isActiveJob({ title: 'H', status: 'Đủ người' }), false);
  });

  it('filterActiveJobs should return only active jobs from mixed list', () => {
    const jobs = [
      { id: 1, title: 'Frontend', status: 'Đang tuyển' },
      { id: 2, title: 'Backend', status: 'Tạm ngưng' },
      { id: 3, title: 'Sales', status: 'Ngừng tuyển' },
      { id: 4, title: 'Marketing', status: 'Tuyển gấp' },
      { id: 5, title: 'Accountant', status: 'Đã đóng' }
    ];
    const active = filterActiveJobs(jobs);
    assert.equal(active.length, 2);
    assert.deepEqual(
      active.map((j) => j.id),
      [1, 4]
    );
  });
});

describe('Unit Tests: CV Submission Validation, Custom Job & File Upload', () => {
  it('normalizeCvUrlInput should prepend https:// to bare domain URLs', () => {
    assert.equal(
      normalizeCvUrlInput('drive.google.com/file/d/abc123/view'),
      'https://drive.google.com/file/d/abc123/view'
    );
    assert.equal(
      normalizeCvUrlInput('https://topcv.vn/xem-cv/123'),
      'https://topcv.vn/xem-cv/123'
    );
    assert.equal(
      normalizeCvUrlInput('http://example.com/cv.pdf'),
      'http://example.com/cv.pdf'
    );
    assert.equal(normalizeCvUrlInput('   '), '');
  });

  it('normalizeCvUrlInput should preserve dangerous protocols so validation rejects them', () => {
    assert.equal(normalizeCvUrlInput('javascript:alert(1)'), 'javascript:alert(1)');
    assert.equal(normalizeCvUrlInput('data:text/html,<script>'), 'data:text/html,<script>');
  });

  it('validateCvFile should accept PDF/Word/Image <= 5MB and reject invalid files', () => {
    assert.equal(validateCvFile({ name: 'cv_ungvien.pdf', size: 1024 * 500 }).valid, true);
    assert.equal(validateCvFile({ name: 'cv.docx', size: 2048 }).valid, true);
    assert.equal(validateCvFile({ name: 'cv.png', size: 1024 }).valid, true);

    assert.equal(validateCvFile({ name: 'virus.exe', size: 1024 }).valid, false);
    assert.equal(validateCvFile({ name: 'huge.pdf', size: 6 * 1024 * 1024 }).valid, false);
    assert.equal(formatFileSize(2048), '2.0 KB');
  });

  it('validateCvSubmission should reject missing CTV code, name, invalid phone, missing custom job title, and unsafe URLs', () => {
    assert.equal(
      validateCvSubmission({
        ctvCode: '',
        candidateName: 'Nguyen Van A',
        phone: '0901234567',
        cvUrl: 'https://drive.google.com/file/d/123/view'
      }).valid,
      false
    );

    assert.equal(
      validateCvSubmission({
        ctvCode: 'CTV01',
        candidateName: 'Nguyen Van A',
        phone: '0901234567',
        cvUrl: 'https://drive.google.com/file/d/123/view',
        isCustomJob: true,
        customJobTitle: '   '
      }).valid,
      false
    );

    assert.equal(
      validateCvSubmission({
        ctvCode: 'CTV01',
        candidateName: 'Nguyen Van A',
        phone: '123',
        cvUrl: 'https://drive.google.com/file/d/123/view'
      }).valid,
      false
    );

    assert.equal(
      validateCvSubmission({
        ctvCode: 'CTV01',
        candidateName: 'Nguyen Van A',
        phone: '0901234567',
        cvUrl: 'javascript:alert(document.cookie)'
      }).valid,
      false
    );

    assert.equal(
      validateCvSubmission({
        ctvCode: 'CTV01',
        candidateName: 'Nguyen Van A',
        phone: '0901234567',
        cvUrl: '',
        cvFile: null
      }).valid,
      false
    );
  });

  it('validateCvSubmission should pass with uploaded CV file alone or bare domain CV URL', () => {
    const fileOnly = validateCvSubmission({
      ctvCode: 'CTV01',
      candidateName: 'Trần Văn Nam',
      phone: '0987654321',
      cvUrl: '',
      cvFile: { name: 'TranVanNam_CV.pdf', size: 250000, type: 'application/pdf' }
    });
    assert.equal(fileOnly.valid, true);

    const urlRes = validateCvSubmission({
      ctvCode: 'ctv_vip',
      candidateName: 'Trần Văn Nam',
      phone: '0987 654 321',
      cvUrl: 'drive.google.com/file/d/sample/view'
    });
    assert.equal(urlRes.valid, true);
    assert.equal(urlRes.normalizedCvUrl, 'https://drive.google.com/file/d/sample/view');
  });

  it('buildSubmittedCandidatePayload should support custom "Khác" job and attached CV file metadata', () => {
    assert.equal(CUSTOM_JOB_OPTION_VALUE, '__OTHER__');
    const payload = buildSubmittedCandidatePayload({
      ctvCode: 'ctv_hn01',
      ctvName: 'Minh HR',
      candidateName: 'Lê Thị Hoa',
      phone: '0912345678',
      email: 'hoa.le@example.com',
      desiredSalary: '18 triệu',
      startTime: 'Nhận việc ngay',
      cvUrl: '',
      cvFile: {
        name: 'LeThiHoa_CV.pdf',
        size: 120000,
        type: 'application/pdf',
        dataUrl: 'data:application/pdf;base64,JVBERi0='
      },
      notes: '3 năm kinh nghiệm',
      isCustomJob: true,
      customJobTitle: 'Kế toán trưởng',
      customCompany: 'Công ty ABC'
    });

    assert.ok(payload.id.startsWith('uv_ctv_'));
    assert.equal(payload.name, 'Lê Thị Hoa');
    assert.equal(payload.phone, '0912345678');
    assert.equal(payload.ctvCode, 'CTV_HN01');
    assert.equal(payload.position, 'Kế toán trưởng');
    assert.equal(payload.company, 'Công ty ABC');
    assert.equal(payload.positionCompany, 'Kế toán trưởng - Công ty ABC');
    assert.equal(payload.isCustomJob, true);
    assert.equal(payload.cvFileName, 'LeThiHoa_CV.pdf');
    assert.equal(payload.cvFileSize, 120000);
    assert.equal(payload.isLocalSubmitted, true);
    assert.match(payload.timestamp, /^\d{2}\/\d{2}\/\d{4} \d{2}:\d{2}$/);
  });
});
