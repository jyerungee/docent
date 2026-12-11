(() => {
  'use strict';

  // ---- 상수 ----
  const MAX_ORIGINAL = 15 * 1024 * 1024; // 원본 최대 15MB
  const MAX_UPLOAD = 4 * 1024 * 1024; // 줄인 뒤 최대 4MB
  const MAX_SIDE = 1600; // 긴 변 1600px
  const JPEG_QUALITY = 0.85;
  const TOAST_MS = 2500;
  const ALLOWED_TYPES = ['image/jpeg', 'image/png', 'image/webp'];
  const GRADE_LABEL = { '1-2': '1~2학년', '3-4': '3~4학년', '5-6': '5~6학년' };
  const STEPS = [
    ['describe', '묘사'],
    ['analyze', '분석'],
    ['interpret', '해석'],
    ['judge', '판단'],
  ];

  // ---- 요소 ----
  const $ = (id) => document.getElementById(id);
  const els = {
    fileInput: $('fileInput'),
    dropzone: $('dropzone'),
    previewWrap: $('previewWrap'),
    previewImg: $('previewImg'),
    fileName: $('fileName'),
    changeBtn: $('changeBtn'),
    gradeBtns: Array.from(document.querySelectorAll('.grade-btn')),
    titleInput: $('titleInput'),
    artistInput: $('artistInput'),
    codeWrap: $('codeWrap'),
    codeInput: $('codeInput'),
    submitBtn: $('submitBtn'),
    loading: $('loading'),
    errorBox: $('errorBox'),
    result: $('result'),
    metaLine: $('metaLine'),
    printImg: $('printImg'),
    docentText: $('docentText'),
    questionList: $('questionList'),
    missionList: $('missionList'),
    activityTitle: $('activityTitle'),
    activityMaterials: $('activityMaterials'),
    activitySteps: $('activitySteps'),
    copyAllBtn: $('copyAllBtn'),
    printBtn: $('printBtn'),
    toast: $('toast'),
  };

  // ---- 상태 ----
  let imageBlob = null;
  let previewUrl = null;
  let grade = '3-4';
  let busy = false;
  let lastResult = null;
  let lastMeta = '';
  let toastTimer = null;

  // ---- 작은 도구 ----
  const show = (el) => el.classList.remove('hidden');
  const hide = (el) => el.classList.add('hidden');

  const storage = {
    get(key) {
      try {
        return sessionStorage.getItem(key) || '';
      } catch (_) {
        return '';
      }
    },
    set(key, value) {
      try {
        sessionStorage.setItem(key, value);
      } catch (_) {
        /* 저장 못 해도 동작에는 문제 없음 */
      }
    },
    remove(key) {
      try {
        sessionStorage.removeItem(key);
      } catch (_) {
        /* 무시 */
      }
    },
  };

  function showToast(message) {
    els.toast.textContent = message;
    els.toast.classList.add('show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => els.toast.classList.remove('show'), TOAST_MS);
  }

  function showError(message) {
    els.errorBox.textContent = message;
    show(els.errorBox);
  }

  // ---- 그림 고르기 ----
  function resetFile() {
    imageBlob = null;
    els.fileInput.value = '';
    if (previewUrl) URL.revokeObjectURL(previewUrl);
    previewUrl = null;
    els.previewImg.removeAttribute('src');
    els.printImg.removeAttribute('src');
    els.fileName.textContent = '';
    hide(els.previewWrap);
    show(els.dropzone);
    els.submitBtn.disabled = true;
  }

  function rejectFile(message) {
    showToast(message);
    resetFile();
  }

  function loadImageElement(file) {
    return new Promise((resolve, reject) => {
      const url = URL.createObjectURL(file);
      const img = new Image();
      img.onload = () => {
        URL.revokeObjectURL(url);
        resolve(img);
      };
      img.onerror = () => {
        URL.revokeObjectURL(url);
        reject(new Error('이미지를 읽지 못함'));
      };
      img.src = url;
    });
  }

  // 긴 변 1600px로 줄이고, 흰 바탕 위에 그려 JPEG Blob으로 만든다
  async function toJpeg(file) {
    let source;
    let width;
    let height;
    if ('createImageBitmap' in window) {
      source = await createImageBitmap(file);
      width = source.width;
      height = source.height;
    } else {
      source = await loadImageElement(file);
      width = source.naturalWidth;
      height = source.naturalHeight;
    }
    if (!width || !height) throw new Error('크기가 0인 이미지');

    const scale = Math.min(1, MAX_SIDE / Math.max(width, height));
    const w = Math.max(1, Math.round(width * scale));
    const h = Math.max(1, Math.round(height * scale));

    const canvas = document.createElement('canvas');
    canvas.width = w;
    canvas.height = h;
    const ctx = canvas.getContext('2d');
    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(0, 0, w, h);
    ctx.imageSmoothingQuality = 'high';
    ctx.drawImage(source, 0, 0, w, h);
    if (typeof source.close === 'function') source.close();

    return new Promise((resolve, reject) => {
      canvas.toBlob(
        (blob) => (blob ? resolve(blob) : reject(new Error('JPEG 변환 실패'))),
        'image/jpeg',
        JPEG_QUALITY
      );
    });
  }

  async function handleFile(file) {
    if (!file) return;

    if (!ALLOWED_TYPES.includes(file.type)) {
      rejectFile('jpg, png, webp 그림 파일만 올릴 수 있어요.');
      return;
    }
    if (file.size > MAX_ORIGINAL) {
      rejectFile('15MB 이하의 그림만 올릴 수 있어요.');
      return;
    }

    let jpeg;
    try {
      jpeg = await toJpeg(file);
    } catch (err) {
      console.error(err);
      rejectFile('그림을 읽을 수 없어요. 다른 파일로 시도해 주세요.');
      return;
    }
    if (jpeg.size > MAX_UPLOAD) {
      rejectFile('그림을 줄여도 4MB가 넘어요. 다른 그림으로 시도해 주세요.');
      return;
    }

    imageBlob = jpeg;
    if (previewUrl) URL.revokeObjectURL(previewUrl);
    previewUrl = URL.createObjectURL(jpeg);
    els.previewImg.src = previewUrl;
    els.printImg.src = previewUrl;
    els.fileName.textContent = file.name;
    hide(els.dropzone);
    show(els.previewWrap);
    els.submitBtn.disabled = busy;
    showToast('그림이 준비되었어요.');
  }

  // ---- 학년군 ----
  function selectGrade(value) {
    if (!GRADE_LABEL[value]) return;
    grade = value;
    els.gradeBtns.forEach((btn) => {
      btn.setAttribute('aria-pressed', String(btn.dataset.grade === value));
    });
  }

  // ---- 결과 그리기 (AI 응답은 textContent로만) ----
  function makeRow(badgeText, text) {
    const li = document.createElement('li');
    const badge = document.createElement('span');
    badge.className = 'badge';
    badge.textContent = badgeText;
    const body = document.createElement('span');
    body.textContent = text;
    li.append(badge, body);
    return li;
  }

  function makeStep(text) {
    const li = document.createElement('li');
    li.textContent = text;
    return li;
  }

  function buildMeta(title, artist, gradeValue) {
    return [title, artist, GRADE_LABEL[gradeValue]].filter(Boolean).join(' · ');
  }

  function render(data) {
    const questions = data.questions || {};
    const missions = Array.isArray(data.missions) ? data.missions : [];
    const activity = data.activity || {};
    const steps = Array.isArray(activity.steps) ? activity.steps : [];

    els.metaLine.textContent = lastMeta;
    els.docentText.textContent = data.docent || '';
    els.questionList.replaceChildren(...STEPS.map(([key, label]) => makeRow(label, questions[key] || '')));
    els.missionList.replaceChildren(...missions.map((m) => makeRow(m.element || '요소', m.text || '')));
    els.activityTitle.textContent = activity.title || '';
    els.activityMaterials.textContent = activity.materials || '';
    els.activitySteps.replaceChildren(...steps.filter(Boolean).map(makeStep));
  }

  // ---- 복사 ----
  function missionLine(m, i) {
    const element = m.element ? `(${m.element}) ` : '';
    return `${i + 1}. ${element}${m.text || ''}`;
  }

  function sectionText(key) {
    const d = lastResult;
    if (!d) return '';
    const q = d.questions || {};
    const missions = Array.isArray(d.missions) ? d.missions : [];
    const a = d.activity || {};
    const steps = (Array.isArray(a.steps) ? a.steps : []).filter(Boolean);

    switch (key) {
      case 'docent':
        return d.docent || '';
      case 'questions':
        return STEPS.map(([k, label]) => `${label}: ${q[k] || ''}`).join('\n');
      case 'missions':
        return missions.map(missionLine).join('\n');
      case 'activity':
        return [`활동: ${a.title || ''}`, `준비물: ${a.materials || ''}`, ...steps.map((s, i) => `${i + 1}. ${s}`)].join('\n');
      default:
        return '';
    }
  }

  function allText() {
    const lines = ['[꼬마 도슨트 감상 카드]'];
    if (lastMeta) lines.push(lastMeta);
    lines.push(
      '',
      '[도슨트 해설]',
      sectionText('docent'),
      '',
      '[펠드만 감상 질문]',
      sectionText('questions'),
      '',
      '[조형 요소 찾기 미션]',
      sectionText('missions'),
      '',
      '[따라 해 볼 표현 활동]',
      sectionText('activity')
    );
    return lines.join('\n');
  }

  async function copyText(text, successMessage) {
    try {
      if (!navigator.clipboard) throw new Error('clipboard API 없음');
      await navigator.clipboard.writeText(text);
      showToast(successMessage);
    } catch (err) {
      console.error(err);
      showToast('복사에 실패했어요. 직접 선택해서 복사해 주세요.');
    }
  }

  // ---- 요청 ----
  async function submit() {
    if (busy) return;
    if (!imageBlob) {
      showToast('먼저 그림을 올려 주세요.');
      return;
    }

    busy = true;
    els.submitBtn.disabled = true;
    show(els.loading);
    hide(els.errorBox);
    hide(els.result);

    const title = els.titleInput.value.trim().slice(0, 60);
    const artist = els.artistInput.value.trim().slice(0, 60);
    const params = new URLSearchParams({ grade });
    if (title) params.set('title', title);
    if (artist) params.set('artist', artist);

    const code = els.codeInput.value.trim() || storage.get('accessCode');
    const headers = { 'Content-Type': 'application/octet-stream' };
    if (code) headers['x-access-code'] = encodeURIComponent(code);

    try {
      const response = await fetch(`/api/analyze?${params.toString()}`, {
        method: 'POST',
        headers,
        body: imageBlob,
      });

      let data = null;
      try {
        data = await response.json();
      } catch (_) {
        data = null;
      }

      if (!response.ok || !data) {
        if (data && data.code === 'ACCESS_CODE_REQUIRED') {
          storage.remove('accessCode');
          show(els.codeWrap);
          els.codeInput.focus();
        }
        showError((data && data.error) || `요청에 실패했어요. (${response.status})`);
        return;
      }

      if (code) storage.set('accessCode', code);
      lastResult = data;
      lastMeta = buildMeta(title, artist, grade);
      render(data);
      show(els.result);
      els.result.scrollIntoView({ behavior: 'smooth', block: 'start' });
    } catch (err) {
      console.error(err);
      showError('요청에 실패했어요. 인터넷 연결을 확인해 주세요.');
    } finally {
      busy = false;
      hide(els.loading);
      els.submitBtn.disabled = !imageBlob;
    }
  }

  // ---- 이벤트 ----
  els.dropzone.addEventListener('click', () => els.fileInput.click());
  els.dropzone.addEventListener('keydown', (e) => {
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      els.fileInput.click();
    }
  });
  els.dropzone.addEventListener('dragover', (e) => {
    e.preventDefault();
    els.dropzone.classList.add('is-over');
  });
  els.dropzone.addEventListener('dragleave', () => els.dropzone.classList.remove('is-over'));
  els.dropzone.addEventListener('drop', (e) => {
    e.preventDefault();
    els.dropzone.classList.remove('is-over');
    const file = e.dataTransfer && e.dataTransfer.files ? e.dataTransfer.files[0] : null;
    handleFile(file);
  });

  // 업로드 영역 밖에 떨어뜨려도 브라우저가 그림을 새 창으로 열지 않게
  window.addEventListener('dragover', (e) => e.preventDefault());
  window.addEventListener('drop', (e) => e.preventDefault());

  els.fileInput.addEventListener('change', () => {
    const file = els.fileInput.files ? els.fileInput.files[0] : null;
    handleFile(file);
  });
  els.changeBtn.addEventListener('click', () => els.fileInput.click());

  els.gradeBtns.forEach((btn) => {
    btn.addEventListener('click', () => selectGrade(btn.dataset.grade));
  });

  els.submitBtn.addEventListener('click', submit);

  els.copyAllBtn.addEventListener('click', () => copyText(allText(), '감상 카드 전체를 복사했어요!'));
  document.querySelectorAll('[data-copy]').forEach((btn) => {
    btn.addEventListener('click', () => copyText(sectionText(btn.dataset.copy), '복사했어요.'));
  });
  els.printBtn.addEventListener('click', () => window.print());
})();
