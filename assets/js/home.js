/* Wish Lantern Sky — Home page interactions */
(function () {
  'use strict';

  var hoursEl = document.getElementById('cd-hours');
  var minutesEl = document.getElementById('cd-minutes');
  var secondsEl = document.getElementById('cd-seconds');
  var labelEl = document.getElementById('countdown-label');
  var gridEl = document.getElementById('countdown-grid');
  var doneEl = document.getElementById('countdown-done');

  function updateCountdown() {
    var target = new Date(2027, 0, 1, 0, 0, 0).getTime();
    var diff = Math.floor((target - Date.now()) / 1000);

    if (diff <= 0) {
      gridEl.hidden = true;
      labelEl.hidden = true;
      doneEl.hidden = false;
      return;
    }

    gridEl.hidden = false;
    labelEl.hidden = false;
    doneEl.hidden = true;
    var hrs = Math.floor(diff / 3600);
    var mins = Math.floor((diff % 3600) / 60);
    var secs = diff % 60;
    hoursEl.textContent = String(hrs).padStart(2, '0');
    minutesEl.textContent = String(mins).padStart(2, '0');
    secondsEl.textContent = String(secs).padStart(2, '0');
  }
  updateCountdown();
  setInterval(updateCountdown, 1000);

  WishSky.init().then(function () {
    var sky = document.getElementById('lantern-sky');
    var lanterns = WishSky.renderSky(sky);
    var previewEl = document.getElementById('wish-preview');
    var previewAuthor = document.getElementById('wish-preview-author');
    var previewCategory = document.getElementById('wish-preview-category');
    var previewText = document.getElementById('wish-preview-text');
    var previewLink = document.getElementById('wish-preview-link');
    var previewLove = document.getElementById('wish-preview-love');
    var previewLoves = document.getElementById('wish-preview-loves');
    var activeBtn = null;

    function showWish(btn) {
      if (!btn) return;
      activeBtn = btn;
      lanterns.forEach(function (el) { el.classList.remove('is-selected'); });
      btn.classList.add('is-selected');

      var id = btn.getAttribute('data-lantern-id');
      var loved = WishSky.isLoved(id);
      var loves = (parseInt(btn.getAttribute('data-loves'), 10) || 0) + (loved ? 1 : 0);

      previewCategory.textContent = btn.getAttribute('data-category');
      previewAuthor.textContent = btn.getAttribute('data-author');
      previewText.textContent = '"' + btn.getAttribute('data-wish') + '"';
      previewLink.href = 'explore.html?lantern=' + encodeURIComponent(id);
      previewLoves.textContent = String(loves);
      previewLove.setAttribute('aria-pressed', String(loved));
      previewEl.hidden = false;
    }

    function closePreview() {
      previewEl.hidden = true;
      activeBtn = null;
      lanterns.forEach(function (el) { el.classList.remove('is-selected'); });
    }

    function bindLanterns() {
      lanterns.forEach(function (btn) {
        btn.addEventListener('click', function () { showWish(btn); });
      });
    }
    bindLanterns();

    document.getElementById('wish-preview-close').addEventListener('click', closePreview);
    previewLove.addEventListener('click', function () {
      if (!activeBtn) return;
      var id = activeBtn.getAttribute('data-lantern-id');
      var loved = WishSky.toggleLove(id);
      var loves = (parseInt(activeBtn.getAttribute('data-loves'), 10) || 0) + (loved ? 1 : 0);
      previewLoves.textContent = String(loves);
      previewLove.setAttribute('aria-pressed', String(loved));
    });

    var modal = document.getElementById('release-modal');
    var wishInput = document.getElementById('wish-input');
    var authorInput = document.getElementById('author-input');
    var form = document.getElementById('wish-form');
    var countEl = document.getElementById('wishes-count');

    function openModal() {
      modal.hidden = false;
      wishInput.focus();
    }
    function closeModal() {
      modal.hidden = true;
    }

    document.getElementById('release-cta').addEventListener('click', openModal);
    document.getElementById('modal-close').addEventListener('click', closeModal);
    document.getElementById('modal-cancel').addEventListener('click', closeModal);
    modal.addEventListener('click', function (e) {
      if (e.target === modal) closeModal();
    });
    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape') {
        closeModal();
        closePreview();
      }
    });

    countEl.textContent = WishSky.getWishCount().toLocaleString('en-US');

    form.addEventListener('submit', function (e) {
      e.preventDefault();
      var text = wishInput.value.trim();
      if (!text) return;

      var author = authorInput.value.trim() || 'Anonymous';
      var wish = WishSky.addWish({
        wish: text,
        author: author,
        category: 'Peace',
        color: 'amber',
        shape: 'classic'
      });

      countEl.textContent = WishSky.getWishCount().toLocaleString('en-US');
      WishSky.spawnRisingLantern(document.querySelector('.sky-shell'), wish.color, wish.shape);
      form.reset();
      closeModal();

      /* Show the newly released lantern in the sky and its preview */
      lanterns = WishSky.renderSky(sky);
      bindLanterns();
      var fresh = lanterns.find(function (b) { return b.getAttribute('data-lantern-id') === wish.id; });
      showWish(fresh);
    });
  });
})();
