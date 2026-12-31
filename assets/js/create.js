/* Wish Lantern Sky — Create Your Lantern interactions */
(function () {
  'use strict';

  var wishInput = document.getElementById('wish-text');
  var charCounter = document.getElementById('char-counter');
  var authorInput = document.getElementById('author-name');
  var anonToggle = document.getElementById('anon-toggle');
  var previewWish = document.getElementById('preview-wish');
  var previewAuthor = document.getElementById('preview-author');
  var previewMeta = document.getElementById('preview-meta');
  var previewWrap = document.getElementById('preview-lantern-wrap');
  var auraInner = document.getElementById('aura-inner');
  var auraOuter = document.getElementById('aura-outer');
  var gradTop = document.getElementById('grad-top');
  var gradMid = document.getElementById('grad-mid');
  var gradBot = document.getElementById('grad-bot');
  var previewRim = document.getElementById('preview-rim');
  var previewRibs = document.getElementById('preview-ribs');
  var form = document.getElementById('create-lantern-form');
  var releaseSuccess = document.getElementById('release-success');
  var seeWishLink = document.getElementById('see-wish-link');
  var resetBtn = document.getElementById('reset-btn');

  var currentColor = 'amber';
  var currentColorLabel = 'Warm Amber';
  var currentShape = 'classic';
  var currentShapeLabel = 'Classic';
  var currentCategory = 'Peace';
  var isAnon = false;

  /* Map 64x86 shape rib paths onto the 144x190 preview (scale 2.25, offset x=0, y=0) */
  var previewRibPaths = {
    classic: 'M54 19.1C54 19.1 49.5 81 49.5 141.8M90 19.1C90 19.1 94.5 81 94.5 141.8',
    round: 'M49.5 27C36 58.5 36 112.5 49.5 139.5M94.5 27C108 58.5 108 112.5 94.5 139.5',
    lotus: 'M72 18L72 144M49.5 51.8L63 139.5M94.5 51.8L81 139.5'
  };

  function setupRadioGroup(selector, onSelect) {
    var buttons = Array.from(document.querySelectorAll(selector));
    buttons.forEach(function (btn) {
      btn.addEventListener('click', function () {
        buttons.forEach(function (b) { b.setAttribute('aria-checked', String(b === btn)); });
        onSelect(btn);
      });
    });
  }

  function updateMeta() {
    previewMeta.textContent = currentColorLabel + ' · ' + currentShapeLabel;
  }

  function updateSignature() {
    if (isAnon) {
      previewAuthor.textContent = '— Anonymous';
    } else {
      var val = authorInput.value.trim();
      previewAuthor.textContent = val ? '— ' + val : '— Waiting for your light';
    }
  }

  function applyColor(colorName) {
    var p = WishSky.palettes[colorName] || WishSky.palettes.amber;
    gradTop.setAttribute('stop-color', p.top);
    gradMid.setAttribute('stop-color', p.mid);
    gradBot.setAttribute('stop-color', p.bot);
    auraInner.setAttribute('stop-color', p.aura);
    auraOuter.setAttribute('stop-color', p.aura);
    previewRim.setAttribute('fill', p.rim);
  }

  function applyShape(shapeName) {
    document.getElementById('shape-classic').hidden = shapeName !== 'classic';
    document.getElementById('shape-round').hidden = shapeName !== 'round';
    document.getElementById('shape-lotus').hidden = shapeName !== 'lotus';
    previewRibs.setAttribute('d', previewRibPaths[shapeName] || previewRibPaths.classic);
  }

  wishInput.addEventListener('input', function () {
    charCounter.textContent = wishInput.value.length + ' / 120';
    var trimmed = wishInput.value.trim();
    previewWish.textContent = trimmed ? '"' + trimmed + '"' : '"Your 2027 wish will glow here..."';
  });

  authorInput.addEventListener('input', updateSignature);

  anonToggle.addEventListener('click', function () {
    isAnon = !isAnon;
    anonToggle.setAttribute('aria-checked', String(isAnon));
    authorInput.disabled = isAnon;
    updateSignature();
  });

  setupRadioGroup('[data-color-choice]', function (btn) {
    currentColor = btn.getAttribute('data-color-choice');
    currentColorLabel = btn.getAttribute('data-color-label');
    applyColor(currentColor);
    updateMeta();
  });

  setupRadioGroup('[data-shape-choice]', function (btn) {
    currentShape = btn.getAttribute('data-shape-choice');
    currentShapeLabel = WishSky.shapes[currentShape].label;
    applyShape(currentShape);
    updateMeta();
  });

  setupRadioGroup('[data-category-choice]', function (btn) {
    currentCategory = btn.getAttribute('data-category-choice');
  });

  form.addEventListener('submit', function (e) {
    e.preventDefault();
    var text = wishInput.value.trim();
    if (!text) return;

    var wish = WishSky.addWish({
      wish: text,
      author: isAnon ? 'Anonymous' : (authorInput.value.trim() || 'Anonymous'),
      category: currentCategory,
      color: currentColor,
      shape: currentShape
    });

    WishSky.spawnRisingLantern(document.querySelector('.sky-shell'), wish.color, wish.shape);
    previewWrap.classList.remove('lantern-preview-float');
    previewWrap.classList.add('is-releasing');
    seeWishLink.href = 'explore.html?lantern=' + encodeURIComponent(wish.id);
    releaseSuccess.hidden = false;
  });

  resetBtn.addEventListener('click', function () {
    previewWrap.classList.remove('is-releasing');
    previewWrap.classList.add('lantern-preview-float');
    releaseSuccess.hidden = true;
    form.reset();

    currentColor = 'amber';
    currentColorLabel = 'Warm Amber';
    currentShape = 'classic';
    currentShapeLabel = 'Classic';
    currentCategory = 'Peace';
    isAnon = false;
    anonToggle.setAttribute('aria-checked', 'false');
    authorInput.disabled = false;

    applyColor('amber');
    applyShape('classic');

    document.querySelectorAll('[data-color-choice]').forEach(function (b) {
      b.setAttribute('aria-checked', String(b.getAttribute('data-color-choice') === 'amber'));
    });
    document.querySelectorAll('[data-shape-choice]').forEach(function (b) {
      b.setAttribute('aria-checked', String(b.getAttribute('data-shape-choice') === 'classic'));
    });
    document.querySelectorAll('[data-category-choice]').forEach(function (b) {
      b.setAttribute('aria-checked', String(b.getAttribute('data-category-choice') === 'Peace'));
    });

    charCounter.textContent = '0 / 120';
    previewWish.textContent = '"Your 2027 wish will glow here..."';
    updateSignature();
    updateMeta();
    wishInput.focus();
  });

  WishSky.sound.init();
})();
