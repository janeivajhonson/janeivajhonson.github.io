(function () {
  'use strict';

  console.log('[evgenia-site] сборка 2026-12-09 19:15 · Shocks: единый формат карточки');

  var prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var animOn = !prefersReduced;
  var root = document.documentElement;

  /* ── 1. Переключатель анимации ─────────────────────────────── */

  var animToggle = document.querySelector('[data-anim-toggle]');

  function applyAnimState() {
    root.classList.toggle('anim-off', !animOn);
    if (animToggle) {
      animToggle.textContent = animOn ? 'Анимация: вкл' : 'Анимация: выкл';
      animToggle.setAttribute('aria-pressed', String(animOn));
    }
    if (!animOn) {
      document.querySelectorAll('.panel-tab.is-pulsing').forEach(function (b) {
        b.classList.remove('is-pulsing');
      });
    }
  }

  if (animToggle) {
    animToggle.addEventListener('click', function () {
      animOn = !animOn;
      applyAnimState();
    });
  }
  applyAnimState();

  /* ── 2. Счётчики цифр ──────────────────────────────────────── */

  function fixed1(value) {
    return value.toFixed(1).replace('.', ',');
  }

  var formatters = {
    guests: function (v) { return Math.round(v).toLocaleString('ru-RU') + '+'; },
    million: function (v) { return fixed1(v) + ' млн ₽'; },
    percent: function (v) { return Math.round(v) + '%'; },
    investment: function (v) { return Math.round(v) + '+ млн ₽'; },
    plusPercent: function (v) { return '+' + Math.round(v) + '%'; },
    decimalPercent: function (v) { return '+' + fixed1(v) + '%'; },
    decimalPlus: function (v) { return '+' + fixed1(v); },
    millionImpressions: function (v) { return fixed1(v) + ' млн'; },
    pairPercent: function (v, s) { return '+' + Math.round(v) + '% / +' + Math.round(s) + '%'; },
    rangePercent: function (v, s) { return 'от +' + Math.round(v) + '% до +' + Math.round(s) + '%'; },
    pairUpTo: function (v, s) { return 'до +' + Math.round(v) + '% / +' + Math.round(s) + '%'; },
    upToPercent: function (v) { return 'до +' + Math.round(v) + '%'; },
    upToPlainPercent: function (v) { return 'до ' + Math.round(v) + '%'; }
  };

  var counters = Array.prototype.slice.call(document.querySelectorAll('strong[data-count]'));

  function runCounter(el) {
    var target = parseFloat(el.getAttribute('data-count'));
    var secondary = el.hasAttribute('data-count-secondary')
      ? parseFloat(el.getAttribute('data-count-secondary'))
      : null;
    var format = formatters[el.getAttribute('data-format')] || function (v) { return Math.round(v); };

    if (!animOn) {
      el.textContent = format(target, secondary);
      return;
    }

    var duration = 1400;
    var start = null;

    function step(timestamp) {
      if (start === null) start = timestamp;
      var progress = Math.min((timestamp - start) / duration, 1);
      var eased = 1 - Math.pow(1 - progress, 3);
      el.textContent = format(target * eased, secondary === null ? null : secondary * eased);
      if (progress < 1) requestAnimationFrame(step);
    }
    requestAnimationFrame(step);
  }

  if ('IntersectionObserver' in window) {
    var observer = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (!entry.isIntersecting) return;
        runCounter(entry.target);
        observer.unobserve(entry.target);
      });
    }, { threshold: 0.4 });
    counters.forEach(function (el) { observer.observe(el); });
  } else {
    counters.forEach(runCounter);
  }

  /* ── 3. Карусели ───────────────────────────────────────────── */

  Array.prototype.slice.call(document.querySelectorAll('[data-gallery]')).forEach(function (gallery) {
    var slides = Array.prototype.slice.call(gallery.querySelectorAll('[data-slide]'));
    if (!slides.length) return;

    var track = gallery.querySelector('.gallery-track');
    var index = gallery.querySelector('[data-gallery-index]');
    var current = 0;

    function pad(n) { return (n < 10 ? '0' : '') + n; }

    function handleVideo() {
      Array.prototype.slice.call(gallery.querySelectorAll('video')).forEach(function (video) {
        var slide = video.closest('[data-slide]');
        var active = slide && slide.classList.contains('is-active');
        if (active) {
          video.play().catch(function () {});
        } else {
          video.pause();
        }
      });
    }

    function show(n) {
      current = (n + slides.length) % slides.length;
      slides.forEach(function (slide, i) {
        slide.classList.toggle('is-active', i === current);
      });
      if (index) index.textContent = pad(current + 1) + ' / ' + pad(slides.length);
      handleVideo();
    }

    var prev = gallery.querySelector('[data-gallery-prev]');
    var next = gallery.querySelector('[data-gallery-next]');
    if (prev) prev.addEventListener('click', function () { show(current - 1); });
    if (next) next.addEventListener('click', function () { show(current + 1); });

    show(0);
  });

  /* ── 4. Лайтбокс ───────────────────────────────────────────── */

  var lightbox = document.querySelector('.lightbox');
  var lightboxGallery = null;
  var lightboxIndex = 0;

  function lightboxMedia() {
    if (!lightboxGallery) return [];
    return Array.prototype.slice.call(lightboxGallery.querySelectorAll('[data-slide]')).map(function (slide) {
      var vid = slide.querySelector('video');
      if (vid) {
        var source = vid.querySelector('source');
        return { type: 'video', src: source ? source.src : vid.src };
      }
      var img = slide.querySelector('img');
      if (img) return { type: 'image', src: img.src, alt: img.alt };
      return null;
    }).filter(Boolean);
  }

  function lightboxStep(delta) {
    var images = lightboxMedia();
    if (!images.length) return;
    lightboxIndex = (lightboxIndex + delta + images.length) % images.length;
    lightboxShow();
  }

  function lightboxShow() {
    var media = lightboxMedia();
    var image = lightbox.querySelector('.lightbox-image');
    var video = lightbox.querySelector('.lightbox-video');
    if (!media.length) return;
    lightboxIndex = Math.max(0, Math.min(lightboxIndex, media.length - 1));
    var item = media[lightboxIndex];
    if (item.type === 'video' && video) {
      if (image) image.hidden = true;
      video.hidden = false;
      video.src = item.src;
      video.play().catch(function () {});
    } else {
      if (video) { video.pause(); video.hidden = true; video.removeAttribute('src'); }
      if (image) { image.hidden = false; image.src = item.src; image.alt = item.alt || ''; }
    }
  }

  function lightboxOpen(gallery, index) {
    lightboxGallery = gallery;
    lightboxIndex = index;
    lightbox.hidden = false;
    lightbox.classList.add('is-open');
    document.body.classList.add('lightbox-open');
    lightboxShow();
    var close = lightbox.querySelector('.lightbox-close');
    if (close) close.focus();
  }

  function lightboxClose() {
    if (lightbox.hidden) return;
    lightbox.classList.remove('is-open');
    document.body.classList.remove('lightbox-open');
    lightbox.hidden = true;
    var image = lightbox.querySelector('.lightbox-image');
    if (image) { image.removeAttribute('src'); image.hidden = false; }
    var video = lightbox.querySelector('.lightbox-video');
    if (video) { video.pause(); video.removeAttribute('src'); video.hidden = true; }
    lightboxGallery = null;
  }

  function openGalleryLightbox(gallery, index) {
    lightboxOpen(gallery, index < 0 ? 0 : index);
  }

  Array.prototype.slice.call(document.querySelectorAll('[data-open-image]')).forEach(function (button) {
    button.addEventListener('click', function () {
      var gallery = button.closest('[data-gallery]');
      if (!gallery) return;
      var slides = Array.prototype.slice.call(gallery.querySelectorAll('[data-slide]'));
      openGalleryLightbox(gallery, slides.findIndex(function (slide) { return slide.classList.contains('is-active'); }));
    });
  });

  /* Лупа по клику: вешаем на каждую картинку в галерее, даже без
     атрибута data-lightbox — будущие кадры подхватятся сами. */
  var zoomBound = new WeakSet();

  function bindImageZoom(image) {
    if (zoomBound.has(image)) return;
    zoomBound.add(image);
    image.addEventListener('click', function () {
      var gallery = image.closest('[data-gallery]');
      if (!gallery) return;
      var slides = Array.prototype.slice.call(gallery.querySelectorAll('[data-slide]'));
      openGalleryLightbox(gallery, slides.findIndex(function (slide) { return slide.classList.contains('is-active'); }));
    });
  }

  Array.prototype.slice.call(
    document.querySelectorAll('[data-gallery] .gallery-slide img, [data-gallery] [data-lightbox]')
  ).forEach(bindImageZoom);

  if (lightbox) {
    var lbClose = lightbox.querySelector('.lightbox-close');
    var lbPrev = lightbox.querySelector('[data-lightbox-prev]');
    var lbNext = lightbox.querySelector('[data-lightbox-next]');
    if (lbClose) lbClose.addEventListener('click', lightboxClose);
    if (lbPrev) lbPrev.addEventListener('click', function () { lightboxStep(-1); });
    if (lbNext) lbNext.addEventListener('click', function () { lightboxStep(1); });
    lightbox.addEventListener('click', function (event) {
      if (event.target === lightbox) lightboxClose();
    });
    var lastWheelAt = 0;
    lightbox.addEventListener('wheel', function (event) {
      if (lightbox.hidden) return;
      event.preventDefault();
      var now = Date.now();
      if (now - lastWheelAt < 420 || Math.abs(event.deltaY) < 8) return;
      lastWheelAt = now;
      lightboxStep(event.deltaY > 0 ? 1 : -1);
    }, { passive: false });
  }

  /* ── 5. Выезжающие панели ──────────────────────────────────── */

  var panels = Array.prototype.slice.call(document.querySelectorAll('.slide-panel'));
  var lastTrigger = null;
  var closeTimer = null;

  function closeAllPanels(instant) {
    if (closeTimer) { clearTimeout(closeTimer); closeTimer = null; }
    panels.forEach(function (panel) {
      if (panel.hidden) return;
      panel.classList.remove('is-open');
      panel.setAttribute('aria-hidden', 'true');
      var tab = document.querySelector('[data-panel-open="' + panel.id + '"]');
      if (tab) tab.setAttribute('aria-expanded', 'false');
      if (instant || !animOn) {
        panel.hidden = true;
      } else {
        (function (p) {
          closeTimer = setTimeout(function () {
            if (!p.classList.contains('is-open')) p.hidden = true;
          }, 1200);
        })(panel);
      }
    });
    document.body.classList.remove('panel-open');
  }

  function openPanel(id, trigger) {
    var panel = document.getElementById(id);
    if (!panel || !panel.hidden) return;
    if (closeTimer) { clearTimeout(closeTimer); closeTimer = null; }
    closeAllPanels(true);
    lastTrigger = trigger || null;
    panel.hidden = false;
    panel.setAttribute('aria-hidden', 'false');
    requestAnimationFrame(function () {
      panel.classList.add('is-open');
    });
    if (trigger) trigger.setAttribute('aria-expanded', 'true');
    document.body.classList.add('panel-open');
    var close = panel.querySelector('.panel-close');
    if (close) close.focus();
  }

  Array.prototype.slice.call(document.querySelectorAll('[data-panel-open]')).forEach(function (button) {
    button.addEventListener('click', function () {
      openPanel(button.getAttribute('data-panel-open'), button);
      document.querySelectorAll('.panel-tab.is-pulsing').forEach(function (b) {
        b.classList.remove('is-pulsing');
      });
    });
  });

  Array.prototype.slice.call(document.querySelectorAll('[data-panel-close]')).forEach(function (element) {
    element.addEventListener('click', function () {
      closeAllPanels();
      if (lastTrigger) { lastTrigger.focus(); lastTrigger = null; }
    });
  });

  /* ── 6. Клавиатура: Esc закрывает лайтбокс, затем панели ───── */

  document.addEventListener('keydown', function (event) {
    if (event.key === 'Escape') {
      if (lightbox && !lightbox.hidden) { lightboxClose(); return; }
      if (panels.some(function (p) { return !p.hidden; })) {
        closeAllPanels();
        if (lastTrigger) { lastTrigger.focus(); lastTrigger = null; }
      }
    }
    if (lightbox && !lightbox.hidden && (event.key === 'ArrowLeft' || event.key === 'ArrowRight')) {
      event.preventDefault();
      lightboxStep(event.key === 'ArrowRight' ? 1 : -1);
    }
  });

  /* ── 7. Пульсация кнопок после 7 секунд ───────────────────── */

  var pulseTimers = new WeakMap();

  var pulseObserver = new IntersectionObserver(function (entries) {
    entries.forEach(function (entry) {
      var screen = entry.target;
      var tab = screen.querySelector('.panel-tab');
      if (!tab) return;
      if (entry.isIntersecting) {
        pulseTimers.set(screen, setTimeout(function () {
          if (animOn) tab.classList.add('is-pulsing');
        }, 7000));
      } else {
        clearTimeout(pulseTimers.get(screen));
        pulseTimers.delete(screen);
      }
    });
  }, { threshold: 0.4 });

  Array.prototype.slice.call(document.querySelectorAll('.case-detail')).forEach(function (screen) {
    pulseObserver.observe(screen);
  });

  Array.prototype.slice.call(document.querySelectorAll('.panel-tab')).forEach(function (button) {
    button.addEventListener('click', function () {
      button.classList.remove('is-pulsing');
    });
  });

  /* ── 8. Копирование email ──────────────────────────────────── */

  Array.prototype.slice.call(document.querySelectorAll('[data-copy-email]')).forEach(function (button) {
    button.addEventListener('click', function () {
      var email = button.getAttribute('data-copy-email');
      var hint = button.querySelector('.copy-hint');

      function done() {
        if (!hint) return;
        var original = hint.textContent;
        hint.textContent = 'скопировано ✓';
        button.classList.add('is-copied');
        setTimeout(function () {
          hint.textContent = original;
          button.classList.remove('is-copied');
        }, 1600);
      }

      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(email).then(done, function () { fallbackCopy(email); done(); });
      } else {
        fallbackCopy(email);
        done();
      }

      function fallbackCopy(text) {
        var area = document.createElement('textarea');
        area.value = text;
        area.style.position = 'fixed';
        area.style.opacity = '0';
        document.body.appendChild(area);
        area.select();
        try { document.execCommand('copy'); } catch (error) {}
        document.body.removeChild(area);
      }
    });
  });

  /* ── 9. Облако логотипов вокруг фигуры на главной ──────────── */
  /* Логотипы только для красоты: не кликабельны. Появляются из-за фигуры,
     потом плавно дрейфуют и каждые ~5 с перетекают по кругу на соседнее место.
     Во время перелёта карточка проходит «за» фигурой и слегка размывается. */

  var heroCloud = document.querySelector('[data-hero-cloud]');

  if (heroCloud) {
    var cloudCards = Array.prototype.slice.call(heroCloud.querySelectorAll('.cloud-card'));
    var cloudGirl = heroCloud.querySelector('.hero-girl');
    var heroSection = heroCloud.closest('.hero') || heroCloud;
    var mobileMq = window.matchMedia('(max-width: 760px)');

    /* Места по кругу: [x %, y %, поворот °, масштаб, глубина]. Центр фигуры: 65% / 53%. */
    var SLOTS_DESKTOP = [
      [45, 24, -6, 1.00, 'back'],
      [88, 20,  5, 1.05, 'back'],
      [91, 58, -4, 0.95, 'front'],
      [80, 82, -5, 1.00, 'front'],
      [52, 84,  3, 1.10, 'back'],
      [42, 62,  4, 0.90, 'front']
    ];
    var SLOTS_MOBILE = [
      [17, 40, -5, 0.90, 'back'],
      [84, 38,  5, 1.00, 'back'],
      [89, 66, -4, 0.90, 'front'],
      [82, 86, -5, 0.95, 'front'],
      [30, 84,  3, 1.00, 'back'],
      [11, 68,  4, 0.85, 'front']
    ];
    var CLOUD_HOLD = 4600;   /* пауза между перетеканиями, мс */
    var cloudStep = 0;
    var cloudStarted = false;
    var cloudVisible = true;
    var cloudTimer = null;
    var cloudTimeouts = [];

    function cloudSlot(i) {
      var list = mobileMq.matches ? SLOTS_MOBILE : SLOTS_DESKTOP;
      return list[(i + cloudStep) % list.length];
    }

    function cloudTransform(slot) {
      var w = heroCloud.clientWidth;
      var h = heroCloud.clientHeight;
      return 'translate3d(' + (w * slot[0] / 100).toFixed(1) + 'px,' + (h * slot[1] / 100).toFixed(1) +
        'px,0) translate(-50%,-50%) rotate(' + slot[2] + 'deg) scale(' + slot[3] + ')';
    }

    function cloudLater(fn, ms) {
      cloudTimeouts.push(setTimeout(fn, ms));
    }

    /* Мгновенная расстановка без перелёта: старт, ресайз, выключенная анимация. */
    function cloudPlaceNow() {
      cloudCards.forEach(function (card, i) {
        var slot = cloudSlot(i);
        card.classList.remove('is-moving');
        card.style.transition = 'none';
        card.style.transform = cloudTransform(slot);
        card.setAttribute('data-depth', slot[4]);
        void card.offsetWidth;
        card.style.transition = '';
      });
    }

    /* Перелёт на следующее место; first = появление из-за фигуры. */
    function cloudMove(first) {
      cloudCards.forEach(function (card, i) {
        var slot = cloudSlot(i);
        var delay = first ? 380 + i * 110 : i * 80;
        card.style.transitionDelay = delay + 'ms';
        cloudLater(function () { card.classList.add('is-moving'); }, first ? 0 : delay);
        card.style.transform = cloudTransform(slot);
        cloudLater(function () { card.setAttribute('data-depth', slot[4]); }, delay + 650);
        cloudLater(function () { card.classList.remove('is-moving'); }, delay + 950);
        cloudLater(function () { card.style.transitionDelay = ''; }, delay + 1900);
      });
    }

    function cloudShuffle() {
      if (!animOn || !cloudVisible || document.hidden) return;
      cloudStep = (cloudStep + 1) % SLOTS_DESKTOP.length;
      cloudMove(false);
    }

    function cloudStart() {
      if (cloudStarted) return;
      cloudStarted = true;
      heroCloud.classList.add('is-ready');
      if (animOn) {
        requestAnimationFrame(function () { cloudMove(true); });
      } else {
        cloudPlaceNow();
      }
      cloudTimer = setInterval(cloudShuffle, CLOUD_HOLD + 1600);
    }

    /* До старта все карточки спрятаны за центром фигуры, чтобы вылететь оттуда. */
    cloudCards.forEach(function (card) {
      card.classList.add('is-moving');
      card.style.transition = 'none';
      card.style.transform = 'translate3d(' + (heroCloud.clientWidth * 0.65).toFixed(1) + 'px,' +
        (heroCloud.clientHeight * 0.5).toFixed(1) + 'px,0) translate(-50%,-50%) scale(.4)';
      card.setAttribute('data-depth', 'back');
      void card.offsetWidth;
      card.style.transition = '';
    });

    if (cloudGirl && cloudGirl.decode) {
      cloudGirl.decode().then(cloudStart, cloudStart);
    } else if (cloudGirl && !cloudGirl.complete) {
      cloudGirl.addEventListener('load', cloudStart);
      cloudGirl.addEventListener('error', cloudStart);
    } else {
      cloudStart();
    }
    setTimeout(cloudStart, 1500);

    /* Ресайз: перестраиваем места без анимации. */
    var cloudResizeFrame = 0;
    window.addEventListener('resize', function () {
      if (cloudResizeFrame || !cloudStarted) return;
      cloudResizeFrame = requestAnimationFrame(function () {
        cloudResizeFrame = 0;
        cloudTimeouts.forEach(clearTimeout);
        cloudTimeouts = [];
        cloudCards.forEach(function (card) { card.classList.remove('is-moving'); card.style.transitionDelay = ''; });
        cloudPlaceNow();
      });
    });

    /* Пауза, когда экран не виден или вкладка скрыта. */
    function cloudSyncPause() {
      heroCloud.classList.toggle('is-paused', !cloudVisible || document.hidden);
    }
    if ('IntersectionObserver' in window) {
      new IntersectionObserver(function (entries) {
        cloudVisible = entries[0].isIntersecting;
        cloudSyncPause();
      }, { threshold: 0.05 }).observe(heroSection);
    }
    document.addEventListener('visibilitychange', cloudSyncPause);

    /* Выключили анимацию кнопкой: фиксируем первую расстановку. */
    if (animToggle) {
      animToggle.addEventListener('click', function () {
        if (!cloudStarted) return;
        cloudTimeouts.forEach(clearTimeout);
        cloudTimeouts = [];
        cloudCards.forEach(function (card) { card.classList.remove('is-moving'); card.style.transitionDelay = ''; });
        if (!animOn) { cloudStep = 0; }
        cloudPlaceNow();
      });
    }

    /* Лёгкий параллакс от курсора: ближние карточки сдвигаются сильнее. */
    if (animOn && window.matchMedia('(hover: hover) and (pointer: fine)').matches) {
      var parallaxFrame = 0;
      var parallaxX = 0;
      var parallaxY = 0;
      heroSection.addEventListener('pointermove', function (event) {
        var rect = heroSection.getBoundingClientRect();
        parallaxX = ((event.clientX - rect.left) / rect.width - 0.5) * 2;
        parallaxY = ((event.clientY - rect.top) / rect.height - 0.5) * 2;
        if (parallaxFrame) return;
        parallaxFrame = requestAnimationFrame(function () {
          parallaxFrame = 0;
          if (!animOn) return;
          heroCloud.style.setProperty('--mx', parallaxX.toFixed(3));
          heroCloud.style.setProperty('--my', parallaxY.toFixed(3));
        });
      });
      heroSection.addEventListener('pointerleave', function () {
        heroCloud.style.setProperty('--mx', '0');
        heroCloud.style.setProperty('--my', '0');
      });
    }
  }

  /* ── 10. Лупа на всём полотне схемы Ozon ────────────────────── */
  /* Клик в любую точку схемы открывает увеличенный вид, кнопка ⊕
     в углу остаётся и работает как раньше. */

  var ozonScheme = document.getElementById('ozon-crm-scheme');
  var ozonSchemeZoom = document.querySelector('.crm-flow-zoom');

  if (ozonScheme && ozonSchemeZoom && !ozonScheme.dataset.schemeZoomBound) {
    ozonScheme.dataset.schemeZoomBound = '1';
    ozonScheme.addEventListener('click', function (event) {
      if (event.target.closest('.crm-flow-zoom')) return;
      ozonSchemeZoom.click();
    });
  }

  /* ── 11. Плашки каналов CRM в панели Fitness ────────────────── */
  /* Три блока (Email-рассылки, Push-уведомления, Личный кабинет)
     встают между заголовком «CRM-коммуникации» и таблицей:
     таблица оборачивается вместе с плашками в один контейнер,
     поэтому сетка панели и положение изображения справа не меняются. */

  var fitnessPanel = document.getElementById('panel-fitness');

  if (fitnessPanel && !fitnessPanel.querySelector('.fitness-crm-chips-wrap')) {
    var fitnessTable = fitnessPanel.querySelector('.fitness-table');

    if (fitnessTable) {
      var chipsWrap = document.createElement('div');
      chipsWrap.className = 'fitness-crm-chips-wrap';

      var chipsBlock = document.createElement('div');
      chipsBlock.className = 'fitness-crm-chips';

      [
        { emoji: '\u2709\uFE0F', title: 'Email-рассылки' },
        { emoji: '\uD83D\uDCF2', title: 'Push-уведомления' },
        { emoji: '\uD83D\uDC64', title: 'Личный кабинет' }
      ].forEach(function (chip) {
        var card = document.createElement('div');
        card.className = 'fitness-crm-chip';

        var icon = document.createElement('span');
        icon.className = 'chip-emoji';
        icon.textContent = chip.emoji;
        icon.setAttribute('aria-hidden', 'true');

        var label = document.createElement('span');
        label.className = 'chip-title';
        label.textContent = chip.title;

        card.appendChild(icon);
        card.appendChild(label);
        chipsBlock.appendChild(card);
      });

      chipsWrap.appendChild(chipsBlock);
      fitnessTable.parentNode.insertBefore(chipsWrap, fitnessTable);
      chipsWrap.appendChild(fitnessTable);
    }
  }

  /* ── 12. Экраны кейсов (Burger King, Ozon, Fitness): появление сверху вниз ─ */
  /* Экран «взводится» (прячется шторкой) и проигрывает анимацию, когда он виден
     больше чем наполовину; когда полностью ушёл — сбрасывается и при следующем
     входе играет снова. Положение читаем через getBoundingClientRect:
     IntersectionObserver не видит элемент, спрятанный clip-path.
     Стили — в блоках BK-DETAIL-ANIM, OZON-DETAIL-ANIM, FITNESS-DETAIL-ANIM. */

  function armDetailScreen(screen) {
    var ticking = false;
    var ready = true;

    /* Главная картинка галереи расшифровывается заранее: пока экран спрятан шторкой,
       браузер не рисует её, и без этого она «доезжала» бы с задержкой.
       (Если первый слайд — видео, как у Fitness, ждать нечего.) */
    var image = screen.querySelector('.gallery-slide.is-active img');
    if (image) {
      ready = false;
      var done = function () { if (!ready) { ready = true; check(); } };
      image.loading = 'eager';
      if (image.decode) { image.decode().then(done, done); } else { done(); }
      setTimeout(done, 1500);
    }

    function check() {
      ticking = false;
      var rect = screen.getBoundingClientRect();
      var vh = window.innerHeight || document.documentElement.clientHeight;
      var shown = Math.min(vh, rect.bottom) - Math.max(0, rect.top);
      /* Запускаем, когда экран виден больше чем наполовину. */
      if (shown >= Math.min(vh, rect.height) * 0.55 && ready) {
        screen.classList.add('is-revealed');
      } else if (shown <= 0) {
        screen.classList.remove('is-revealed');
      }
    }

    function schedule() {
      if (ticking) return;
      ticking = true;
      requestAnimationFrame(check);
    }

    screen.classList.add('is-armed');
    if (screen.parentElement) screen.parentElement.classList.add('has-armed-detail');
    window.addEventListener('scroll', schedule, { passive: true });
    window.addEventListener('resize', schedule);
    check();
  }

  if (!prefersReduced) {
    ['.bk-detail', '.ozon-detail', '.fitness-detail'].forEach(function (selector) {
      var screen = document.querySelector(selector);
      if (screen) armDetailScreen(screen);
    });
  }

})();
