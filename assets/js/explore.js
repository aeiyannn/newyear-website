/* Wish Lantern Sky — Explore Wishes interactions */
(function () {
  'use strict';

  WishSky.init().then(function () {
    var sky = document.getElementById('sky-lanterns');
    var filterPills = Array.from(document.querySelectorAll('.filter-pill[data-filter]'));
    var cardCategory = document.getElementById('card-category');
    var cardWish = document.getElementById('card-wish');
    var cardAuthor = document.getElementById('card-author');
    var sendLoveBtn = document.getElementById('send-love-btn');
    var loveCount = document.getElementById('love-count');
    var card = document.querySelector('.wish-card');

    var lanterns = WishSky.renderSky(sky);
    var activeId = null;
    var activeCategory = 'All';

    function selectLantern(btn) {
      if (!btn) return;
      activeId = btn.getAttribute('data-lantern-id');
      lanterns.forEach(function (el) { el.classList.remove('is-selected'); });
      btn.classList.add('is-selected');

      cardCategory.textContent = btn.getAttribute('data-category');
      cardWish.textContent = '"' + btn.getAttribute('data-wish') + '"';
      cardAuthor.textContent = '— ' + btn.getAttribute('data-author');

      var baseLoves = parseInt(btn.getAttribute('data-loves'), 10) || 0;
      var loved = WishSky.isLoved(activeId);
      loveCount.textContent = String(baseLoves + (loved ? 1 : 0));
      sendLoveBtn.setAttribute('aria-pressed', String(loved));

      card.style.animation = 'none';
      void card.offsetWidth;
      card.style.animation = '';
    }

    lanterns.forEach(function (btn) {
      btn.addEventListener('click', function () { selectLantern(btn); });
    });

    function stepLantern(direction) {
      var pool = lanterns.filter(function (l) {
        return !l.classList.contains('is-dimmed');
      });
      if (!pool.length) return;
      var index = pool.findIndex(function (l) {
        return l.getAttribute('data-lantern-id') === activeId;
      });
      if (index === -1) index = 0;
      else index = (index + direction + pool.length) % pool.length;
      selectLantern(pool[index]);
    }

    document.getElementById('prev-wish').addEventListener('click', function () { stepLantern(-1); });
    document.getElementById('next-wish').addEventListener('click', function () { stepLantern(1); });

    sendLoveBtn.addEventListener('click', function () {
      if (!activeId) return;
      WishSky.toggleLove(activeId);
      var current = lanterns.find(function (b) { return b.getAttribute('data-lantern-id') === activeId; });
      selectLantern(current);
    });

    filterPills.forEach(function (pill) {
      pill.addEventListener('click', function () {
        activeCategory = pill.getAttribute('data-filter');
        filterPills.forEach(function (p) {
          p.setAttribute('aria-selected', String(p === pill));
        });

        var firstMatch = null;
        lanterns.forEach(function (l) {
          var match = activeCategory === 'All' || l.getAttribute('data-category') === activeCategory;
          l.classList.toggle('is-dimmed', !match);
          if (match && !firstMatch) firstMatch = l;
        });
        if (firstMatch) selectLantern(firstMatch);
      });
    });

    var requestedId = new URLSearchParams(window.location.search).get('lantern');
    var initial = lanterns.find(function (b) {
      return b.getAttribute('data-lantern-id') === (requestedId || '0');
    }) || lanterns[0];
    if (requestedId && initial && initial.getAttribute('data-lantern-id') === requestedId) {
      var requestedCat = initial.getAttribute('data-category');
      var catPill = filterPills.find(function (p) { return p.getAttribute('data-filter') === requestedCat; });
      if (catPill) catPill.click();
    }
    selectLantern(initial);
  });
})();
