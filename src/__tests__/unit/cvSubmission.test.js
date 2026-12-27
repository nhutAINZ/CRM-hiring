import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import {
  normalizeCvUrlInput,
  validateCvSubmission,
  buildSubmittedCandidatePayload
} from '../../utils/cvSubmissionHelper.js';

describe('Unit Tests: CV Submission Validation & Payload Builder', () => {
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

  it('validateCvSubmission should reject missing CTV code, name, invalid phone, and unsafe URLs', () => {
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
        candidateName: '   ',
        phone: '0901234567',
        cvUrl: 'https://drive.google.com/file/d/123/view'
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
        cvUrl: ''
      }).valid,
      false
    );
  });

  it('validateCvSubmission should pass valid input and normalize bare domain CV URLs', () => {
    const res = validateCvSubmission({
      ctvCode: 'ctv_vip',
      candidateName: 'Trần Văn Nam',
      phone: '0987 654 321',
      cvUrl: 'drive.google.com/file/d/sample/view'
    });
    assert.equal(res.valid, true);
    assert.equal(res.error, '');
    assert.equal(res.normalizedCvUrl, 'https://drive.google.com/file/d/sample/view');
  });

  it('buildSubmittedCandidatePayload should preserve phone, normalize ctvCode, and set job metadata', () => {
    const payload = buildSubmittedCandidatePayload({
      ctvCode: 'ctv_hn01',
      ctvName: 'Minh HR',
      candidateName: 'Lê Thị Hoa',
      phone: '0912345678',
      email: 'hoa.le@example.com',
      desiredSalary: '18 triệu',
      startTime: 'Nhận việc ngay',
      cvUrl: 'drive.google.com/file/d/cv_hoa/view',
      notes: '3 năm kinh nghiệm React',
      selectedJob: {
        id: 'job_5',
        title: 'Frontend Developer',
        company: 'FastTech',
        salary: '15 - 25 triệu',
        bonus: '5.000.000đ'
      }
    });

    assert.ok(payload.id.startsWith('uv_ctv_'));
    assert.equal(payload.name, 'Lê Thị Hoa');
    assert.equal(payload.phone, '0912345678');
    assert.equal(payload.email, 'hoa.le@example.com');
    assert.equal(payload.ctvCode, 'CTV_HN01');
    assert.equal(payload.ctvName, 'Minh HR');
    assert.equal(payload.position, 'Frontend Developer');
    assert.equal(payload.company, 'FastTech');
    assert.equal(payload.positionCompany, 'Frontend Developer - FastTech');
    assert.equal(payload.desiredSalary, '18 triệu');
    assert.equal(payload.startTime, 'Nhận việc ngay');
    assert.equal(payload.cvUrl, 'https://drive.google.com/file/d/cv_hoa/view');
    assert.equal(payload.bonusDate, '5.000.000đ');
    assert.equal(payload.cvResultRaw, 'Mới tiếp nhận');
    assert.equal(payload.isLocalSubmitted, true);
    assert.match(payload.timestamp, /^\d{2}\/\d{2}\/\d{4} \d{2}:\d{2}$/);
  });

  it('buildSubmittedCandidatePayload should handle missing selectedJob with safe defaults', () => {
    const payload = buildSubmittedCandidatePayload({
      ctvCode: 'CTV02',
      candidateName: 'Phạm Văn An',
      phone: '0909888777',
      cvUrl: 'https://topcv.vn/cv-an',
      selectedJob: null
    });

    assert.equal(payload.positionCompany, 'Vị trí chung');
    assert.equal(payload.position, 'Chưa chọn vị trí');
    assert.equal(payload.company, 'FastHunt Partner');
    assert.equal(payload.desiredSalary, 'Thỏa thuận');
    assert.equal(payload.startTime, 'Sẵn sàng ngay');
    assert.equal(payload.phone, '0909888777');
  });
});
