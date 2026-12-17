/* Wambui EK Law Advocates – behaviour for index.html and publications.html */
(function () {
  'use strict';

  var reduceMotion = !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);
  // Phones and touch screens get quicker, lighter motion so swipes respond instantly
  var liteMotion = !!(window.matchMedia && window.matchMedia('(max-width: 760px), (hover: none)').matches);

  function each(list, fn) {
    Array.prototype.forEach.call(list, fn);
  }

  /* ---------- Liquid motion helpers ---------- */
  // A gentle spring (slight overshoot, then settles) where the browser supports it
  var springEasing = (window.CSS && CSS.supports && CSS.supports('transition-timing-function', 'linear(0, 1)'))
    ? 'linear(0, 0.052, 0.173, 0.325, 0.482, 0.625, 0.748, 0.846, 0.92, 0.972, 1.006, 1.026, 1.036, 1.038, 1.036, 1.031, 1.026, 1.02, 1.014, 1.009, 1.006, 1.003, 1.001, 1)'
    : 'cubic-bezier(.3, 1.25, .5, 1)';

  // Slide a highlight (active tab, active carousel dot) to a new box. The edge
  // in the direction of travel leads and the other catches up, so it stretches
  // like a drop of liquid, then settles.
  function liquidMove(el, to, animate, duration) {
    var props = Object.keys(to);
    var computed = window.getComputedStyle(el);
    var from = {};
    props.forEach(function (p) { from[p] = parseFloat(computed[p]); });
    if (el.liquidAnimation) el.liquidAnimation.cancel();
    props.forEach(function (p) { el.style[p] = to[p] + 'px'; });

    var known = props.every(function (p) { return !isNaN(from[p]); });
    if (!animate || reduceMotion || !el.animate || !known) return;

    var first = {}, mid = {}, last = {};
    props.forEach(function (p) {
      first[p] = from[p] + 'px';
      last[p] = to[p] + 'px';
    });
    [['left', 'width'], ['top', 'height']].forEach(function (axis) {
      var start = axis[0], size = axis[1];
      if (!(start in to)) return;
      var forward = to[start] > from[start];
      var a1 = from[start], a2 = from[start] + from[size];
      var b1 = to[start], b2 = to[start] + to[size];
      var m1 = a1 + (b1 - a1) * (forward ? 0.2 : 0.7);
      var m2 = a2 + (b2 - a2) * (forward ? 0.7 : 0.2);
      mid[start] = m1 + 'px';
      mid[size] = (m2 - m1) + 'px';
    });
    mid.offset = 0.4;
    el.liquidAnimation = el.animate([first, mid, last], { duration: duration || 650, easing: springEasing });
  }

  /* ---------- Footer year ---------- */
  each(document.querySelectorAll('[data-year]'), function (el) {
    el.textContent = String(new Date().getFullYear());
  });

  /* ---------- Mobile menu ---------- */
  var toggle = document.getElementById('menu-toggle');
  var navLinks = document.getElementById('nav-links');

  if (toggle && navLinks) {
    var isOpen = function () {
      return toggle.getAttribute('aria-expanded') === 'true';
    };
    var setMenu = function (open) {
      toggle.setAttribute('aria-expanded', String(open));
      toggle.setAttribute('aria-label', open ? 'Close menu' : 'Open menu');
      navLinks.classList.toggle('is-open', open);
      var bar = toggle.closest('.site-header');
      if (bar) bar.classList.toggle('menu-open', open);
    };

    toggle.addEventListener('click', function () {
      setMenu(!isOpen());
    });
    navLinks.addEventListener('click', function (e) {
      if (e.target.closest('a')) setMenu(false);
    });
    document.addEventListener('click', function (e) {
      if (isOpen() && !toggle.contains(e.target) && !navLinks.contains(e.target)) setMenu(false);
    });
    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape' && isOpen()) {
        setMenu(false);
        toggle.focus();
      }
    });

    // Close it if the screen becomes wide enough for the full menu (e.g. phone turned sideways)
    var wideScreen = window.matchMedia && window.matchMedia('(min-width: 821px)');
    if (wideScreen) {
      var closeOnWide = function (e) {
        if (e.matches) setMenu(false);
      };
      if (wideScreen.addEventListener) wideScreen.addEventListener('change', closeOnWide);
      else if (wideScreen.addListener) wideScreen.addListener(closeOnWide);
    }
  }

  /* ---------- Header see-through over the hero; back-to-top button ---------- */
  var siteHeader = document.querySelector('.site-header');
  var backToTop = document.querySelector('.back-to-top');
  if (siteHeader && document.querySelector('.hero')) siteHeader.classList.add('header-overlay');

  var onScroll = function () {
    var y = window.pageYOffset || document.documentElement.scrollTop;
    if (siteHeader) siteHeader.classList.toggle('is-scrolled', y > 24);
    if (backToTop) backToTop.classList.toggle('is-visible', y > 700);
  };
  window.addEventListener('scroll', onScroll, { passive: true });
  onScroll();

  /* ---------- Wide screens: a glass pill glides to the current menu link ---------- */
  var moveNavPill = function () {};
  var siteNav = navLinks && navLinks.parentNode;
  var wideNav = window.matchMedia && window.matchMedia('(min-width: 821px)');

  if (siteNav && wideNav) {
    var navPill = document.createElement('span');
    navPill.className = 'nav-pill';
    navPill.setAttribute('aria-hidden', 'true');
    siteNav.insertBefore(navPill, siteNav.firstChild);

    moveNavPill = function (animate) {
      var target = navLinks.querySelector('a.is-active') ||
        (navLinks.classList.contains('has-active') ? null : navLinks.querySelector('a[aria-current="page"]'));
      var wasShown = navPill.classList.contains('is-shown');
      var show = !!target && wideNav.matches;
      navPill.classList.toggle('is-shown', show);
      if (!show) return;
      var box = siteNav.getBoundingClientRect();
      var r = target.getBoundingClientRect();
      liquidMove(navPill, {
        left: r.left - box.left,
        top: r.top - box.top,
        width: r.width,
        height: r.height
      }, animate && wasShown);
    };
    moveNavPill(false);
    window.addEventListener('resize', function () { moveNavPill(false); });
  }

  /* ---------- Highlight the menu link for the section on screen ---------- */
  var sectionLinks = navLinks ? navLinks.querySelectorAll('a[href^="#"]') : [];
  if (sectionLinks.length && 'IntersectionObserver' in window) {
    var linkFor = {};
    each(sectionLinks, function (a) {
      linkFor[a.getAttribute('href').slice(1)] = a;
    });
    var spy = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (!entry.isIntersecting) return;
        var active = linkFor[entry.target.id] ||
          (entry.target.matches('.values, #team') ? linkFor.about : null) || null;
        each(sectionLinks, function (a) {
          a.classList.toggle('is-active', a === active);
        });
        navLinks.classList.toggle('has-active', !!active);
        moveNavPill(true);
      });
    }, { rootMargin: '-45% 0px -50% 0px' });
    Object.keys(linkFor).forEach(function (id) {
      var section = document.getElementById(id);
      if (section) spy.observe(section);
    });
    var heroSection = document.querySelector('.hero');
    if (heroSection) spy.observe(heroSection);
    // vision/values and the team are part of "About"
    each(document.querySelectorAll('.values, #team'), function (section) {
      spy.observe(section);
    });
  }

  /* ---------- Phones: quick contact bar ----------
     Slides up once the visitor has scrolled past the hero's button (or the page
     title), and gets out of the way again at the contact section / footer. */
  var quickBar = document.getElementById('quick-contact');

  if (quickBar) {
    var header = document.querySelector('.site-header');
    var showAfter = document.querySelector('.hero .btn') || document.querySelector('.page-hero');
    var hideFrom = document.getElementById('contact') || document.querySelector('.site-footer');
    var queued = false;

    var updateQuickBar = function () {
      queued = false;
      var headerBottom = header ? header.getBoundingClientRect().bottom : 0;
      var pastStart = !showAfter || showAfter.getBoundingClientRect().bottom < headerBottom;
      var beforeEnd = !hideFrom || hideFrom.getBoundingClientRect().top > window.innerHeight - 40;
      quickBar.classList.toggle('is-visible', pastStart && beforeEnd);
    };
    var queueUpdate = function () {
      if (queued) return;
      queued = true;
      window.requestAnimationFrame(updateQuickBar);
    };

    window.addEventListener('scroll', queueUpdate, { passive: true });
    window.addEventListener('resize', queueUpdate);
    updateQuickBar();
  }

  /* ---------- Phones: the About text opens with "Read more" (CSS only folds it on small screens) ---------- */
  var aboutText = document.querySelector('.about-text');
  var readMore = aboutText && aboutText.querySelector('.read-more');

  if (readMore) {
    var readMoreLabel = readMore.querySelector('.read-more-label');
    aboutText.classList.add('has-more', 'is-collapsed');
    readMore.addEventListener('click', function () {
      var open = aboutText.classList.toggle('is-collapsed') === false;
      readMore.setAttribute('aria-expanded', String(open));
      readMoreLabel.textContent = open ? 'Read less' : 'Read more';
    });
  }

  /* ---------- Practice areas carousel ---------- */
  var carousel = document.querySelector('.practice-carousel');
  var swiperEl = carousel && carousel.querySelector('.practice-swiper');

  if (swiperEl && typeof window.Swiper === 'function') {
    var dots = carousel.querySelector('.carousel-dots');
    var dotBlob = document.createElement('span');
    dotBlob.className = 'dots-blob';
    dotBlob.setAttribute('aria-hidden', 'true');

    var moveDotBlob = function (animate) {
      var active = dots.querySelector('.swiper-pagination-bullet-active');
      if (!active) return;
      if (dotBlob.parentNode !== dots) dots.appendChild(dotBlob);
      liquidMove(dotBlob, {
        left: active.offsetLeft + 2,
        width: active.offsetWidth - 4,
        top: active.offsetTop + active.offsetHeight / 2 - 4,
        height: 8
      }, animate, liteMotion ? 420 : 900);
    };

    // While a card is dragged, the thumb on the bar follows the cards exactly;
    // on release it glides on to its stop from wherever it was left.
    var dragFrom = 0;
    var dragMoved = false;
    var followDrag = function (swiper) {
      var bullets = dots.querySelectorAll('.swiper-pagination-bullet');
      var n = bullets.length;
      if (!n || dotBlob.parentNode !== dots) return;
      var lead = null; // the card sliding out at the left edge
      each(swiper.slides, function (slide) {
        var p = slide.progress || 0;
        if (p >= 0 && p < 1 && (!lead || p < lead.progress)) lead = slide;
      });
      if (!lead) return;
      var pos = (parseInt(lead.getAttribute('data-swiper-slide-index'), 10) || 0) + lead.progress;
      var d = ((pos - dragFrom) % n + n) % n;
      if (d > n / 2) d -= n;
      var first = bullets[0].offsetLeft + 2;
      var last = bullets[n - 1].offsetLeft + 2;
      var left = bullets[dragFrom].offsetLeft + 2 + d * bullets[0].offsetWidth;
      if (dotBlob.liquidAnimation) dotBlob.liquidAnimation.cancel();
      dotBlob.style.left = Math.max(first, Math.min(last, left)).toFixed(1) + 'px';
      dragMoved = true;
    };

    // Arrows, dots and keys: a gentle ease in and out. Swipes: carry on from the finger.
    carousel.querySelector('.carousel-controls').addEventListener('click', function () {
      carousel.classList.add('is-gliding');
    }, true);

    // Cards ease back and fade a little as they slide out at either edge, and
    // each photo drifts gently inside its frame, so the row feels fluid.
    var setDepth = function (swiper) {
      if (liteMotion) return;
      var perView = typeof swiper.params.slidesPerView === 'number' ? swiper.params.slidesPerView : 1;
      var lastVisible = perView - 1;
      each(swiper.slides, function (slide) {
        var p = slide.progress || 0; // 0 = first card in view, -1 = the next one to its right
        var out = p > 0 ? p : (p < -lastVisible ? -(p + lastVisible) : 0);
        var drift = Math.max(-1.4, Math.min(1.4, p + lastVisible / 2));
        slide.style.setProperty('--out', Math.min(out, 1).toFixed(3));
        slide.style.setProperty('--drift', drift.toFixed(3));
        slide.style.setProperty('--origin', p > 0 ? '100%' : '0%');
      });
    };

    new window.Swiper(swiperEl, {
      loop: true,
      speed: reduceMotion ? 0 : (liteMotion ? 420 : 1050),
      spaceBetween: 24,
      grabCursor: true,
      watchSlidesProgress: true,
      longSwipesRatio: 0.25,
      keyboard: { enabled: true, onlyInViewport: true },
      mousewheel: { forceToAxis: true, thresholdDelta: 12 },
      a11y: {
        prevSlideMessage: 'Previous practice area',
        nextSlideMessage: 'Next practice area',
        slideRole: 'listitem'
      },
      pagination: { el: dots, clickable: true },
      navigation: {
        prevEl: carousel.querySelector('.carousel-prev'),
        nextEl: carousel.querySelector('.carousel-next')
      },
      breakpoints: {
        // phones: one card plus a sliver of the next, so it's clear the row swipes
        0: { slidesPerView: 1.12, spaceBetween: 14 },
        640: { slidesPerView: 2, spaceBetween: 24 },
        1000: { slidesPerView: 3, spaceBetween: 24 }
      },
      on: {
        setTranslate: function (swiper) {
          setDepth(swiper);
          if (carousel.classList.contains('is-dragging')) followDrag(swiper);
        },
        resize: setDepth,
        breakpoint: function (swiper) { window.requestAnimationFrame(function () { setDepth(swiper); }); },
        setTransition: function (swiper, duration) {
          each(swiper.slides, function (slide) {
            slide.style.setProperty('--speed', duration + 'ms');
          });
        },
        // the dots are redrawn on every move: keep the pill, it then glides on from where it was
        paginationRender: function () {
          if (dotBlob.parentNode !== dots) dots.appendChild(dotBlob);
        },
        paginationUpdate: function () {
          if (carousel.classList.contains('is-dragging')) return; // the drag is steering the thumb
          dragMoved = false;
          moveDotBlob(true);
        },
        keyPress: function () { carousel.classList.add('is-gliding'); },
        touchStart: function (swiper) {
          carousel.classList.remove('is-gliding');
          dragFrom = swiper.realIndex;
        },
        sliderMove: function () { carousel.classList.add('is-dragging'); },
        touchEnd: function () {
          carousel.classList.remove('is-dragging');
          // a drag that snaps back to the same card: return the thumb too
          setTimeout(function () {
            if (!dragMoved) return;
            dragMoved = false;
            moveDotBlob(true);
          }, 0);
        }
      }
    });
    carousel.classList.add('is-ready');
    window.addEventListener('resize', function () { moveDotBlob(false); });
  }

  // Slides hidden to the side would only load once swiped into view; load them
  // all as the visitor scrolls near the carousel instead.
  if (carousel && 'IntersectionObserver' in window) {
    var carouselImages = carousel.querySelectorAll('img[loading="lazy"]');
    var nearCarousel = new IntersectionObserver(function (entries) {
      if (!entries.some(function (entry) { return entry.isIntersecting; })) return;
      nearCarousel.disconnect();
      each(carouselImages, function (img) {
        img.loading = 'eager';
      });
    }, { rootMargin: '600px 0px' });
    nearCarousel.observe(carousel);
  }

  /* ---------- Vision / mission / values tabs ---------- */
  var tabList = document.querySelector('[role="tablist"]');

  if (tabList) {
    var tabs = Array.prototype.slice.call(tabList.querySelectorAll('[role="tab"]'));
    var tabsBox = tabList.parentNode.querySelector('.tab-panels') || tabList.parentNode;
    var panelFor = function (tab) {
      return document.getElementById(tab.getAttribute('aria-controls'));
    };
    var currentTab = tabs.filter(function (t) {
      return t.getAttribute('aria-selected') === 'true';
    })[0] || tabs[0];

    // Number each list item so they can flow in one after another
    tabs.forEach(function (t) {
      var panel = panelFor(t);
      if (panel) {
        each(panel.querySelectorAll('li'), function (li, n) {
          li.style.setProperty('--i', n);
        });
      }
    });

    // One white highlight that glides between the tabs
    var indicator = document.createElement('span');
    indicator.className = 'tab-indicator';
    indicator.setAttribute('aria-hidden', 'true');
    tabList.insertBefore(indicator, tabList.firstChild);
    tabList.classList.add('has-indicator');

    var placeIndicator = function (animate) {
      liquidMove(indicator, {
        top: currentTab.offsetTop,
        left: currentTab.offsetLeft,
        width: currentTab.offsetWidth,
        height: currentTab.offsetHeight
      }, animate, liteMotion ? 360 : 650);
    };
    placeIndicator(false);
    window.addEventListener('resize', function () { placeIndicator(false); });

    var heightTimer;
    var selectTab = function (tab, moveFocus) {
      if (moveFocus) tab.focus();
      if (tab === currentTab) return;

      var forward = tabs.indexOf(tab) > tabs.indexOf(currentTab);
      var startHeight = tabsBox.offsetHeight;

      tabs.forEach(function (t) {
        var selected = t === tab;
        t.setAttribute('aria-selected', String(selected));
        t.tabIndex = selected ? 0 : -1;
        var panel = panelFor(t);
        if (panel) panel.hidden = !selected;
      });
      currentTab = tab;
      placeIndicator(true);
      if (tabList.scrollWidth > tabList.clientWidth + 1) {
        tabList.scrollTo({
          left: tab.offsetLeft - (tabList.clientWidth - tab.offsetWidth) / 2,
          behavior: reduceMotion ? 'auto' : 'smooth'
        });
      }

      var panel = panelFor(tab);
      if (reduceMotion || !panel) return;

      // New text flows in from the side you're moving towards
      panel.classList.remove('is-entering', 'from-start');
      void panel.offsetWidth;
      panel.classList.add('is-entering');
      if (!forward) panel.classList.add('from-start');

      // The box glides to its new height instead of jumping
      tabsBox.style.height = '';
      var endHeight = tabsBox.offsetHeight;
      if (Math.abs(endHeight - startHeight) > 1) {
        tabsBox.style.height = startHeight + 'px';
        void tabsBox.offsetHeight;
        tabsBox.classList.add('is-resizing');
        tabsBox.style.height = endHeight + 'px';
        clearTimeout(heightTimer);
        heightTimer = setTimeout(function () {
          tabsBox.style.height = '';
          tabsBox.classList.remove('is-resizing');
        }, liteMotion ? 380 : 750);
      }
    };

    tabs.forEach(function (tab, i) {
      tab.addEventListener('click', function () {
        selectTab(tab);
      });
      tab.addEventListener('keydown', function (e) {
        var next = null;
        if (e.key === 'ArrowRight' || e.key === 'ArrowDown') next = tabs[(i + 1) % tabs.length];
        else if (e.key === 'ArrowLeft' || e.key === 'ArrowUp') next = tabs[(i - 1 + tabs.length) % tabs.length];
        else if (e.key === 'Home') next = tabs[0];
        else if (e.key === 'End') next = tabs[tabs.length - 1];
        if (next) {
          e.preventDefault();
          selectTab(next, true);
        }
      });
    });

    // Phones: swipe the text sideways to move to the next or previous tab
    var swipeX = null, swipeY = 0;
    tabsBox.addEventListener('touchstart', function (e) {
      swipeX = (e.touches.length === 1 && !tabList.contains(e.target)) ? e.touches[0].clientX : null;
      if (swipeX !== null) swipeY = e.touches[0].clientY;
    }, { passive: true });
    tabsBox.addEventListener('touchend', function (e) {
      if (swipeX === null) return;
      var dx = e.changedTouches[0].clientX - swipeX;
      var dy = e.changedTouches[0].clientY - swipeY;
      swipeX = null;
      if (Math.abs(dx) < 50 || Math.abs(dx) < Math.abs(dy) * 1.5) return;
      var target = tabs[tabs.indexOf(currentTab) + (dx < 0 ? 1 : -1)];
      if (target) selectTab(target);
    }, { passive: true });
  }

  /* ---------- Reveal sections as they scroll into view ----------
     Only elements that start below the fold are hidden, so nothing flashes
     and everything stays visible if this script doesn't run. */
  if (!reduceMotion && 'IntersectionObserver' in window) {
    var revealObserver = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (!entry.isIntersecting) return;
        var el = entry.target;
        revealObserver.unobserve(el);
        el.classList.add('is-revealed');
        window.setTimeout(function () {
          el.classList.remove('reveal-pending', 'is-revealed');
          el.style.removeProperty('--reveal-delay');
        }, 1300);
      });
    }, { rootMargin: '0px 0px -8% 0px', threshold: 0.05 });

    var viewportHeight = window.innerHeight || document.documentElement.clientHeight;

    each(document.querySelectorAll('[data-reveal]'), function (el) {
      if (el.getBoundingClientRect().top < viewportHeight * 0.92) return;
      var group = Array.prototype.filter.call(el.parentElement.children, function (child) {
        return child.hasAttribute('data-reveal');
      });
      var index = group.indexOf(el);
      if (index > 0) el.style.setProperty('--reveal-delay', Math.min(index, 4) * 0.09 + 's');
      el.classList.add('reveal-pending');
      revealObserver.observe(el);
    });
  }

  /* ---------- Enquiry form: area of law picked from the hero or a practice card ---------- */
  var areaSelect = document.getElementById('cf-area');

  var prefillArea = function (value) {
    if (!areaSelect || !value) return;
    for (var i = 0; i < areaSelect.options.length; i++) {
      if (areaSelect.options[i].text === value) {
        areaSelect.selectedIndex = i;
        areaSelect.classList.remove('is-prefilled');
        void areaSelect.offsetWidth; // restart the highlight
        areaSelect.classList.add('is-prefilled');
        return;
      }
    }
  };

  each(document.querySelectorAll('.practice-card'), function (card) {
    card.addEventListener('click', function () {
      var title = card.querySelector('.practice-title');
      prefillArea(title && title.textContent.trim());
    });
  });

  var finder = document.getElementById('hero-finder');
  if (finder) {
    finder.addEventListener('submit', function (e) {
      e.preventDefault();
      prefillArea(document.getElementById('hf-area').value);
      var contact = document.getElementById('contact');
      if (contact) contact.scrollIntoView({ behavior: reduceMotion ? 'auto' : 'smooth' });
      window.setTimeout(function () {
        var nameField = document.getElementById('cf-name');
        if (nameField) nameField.focus({ preventScroll: true });
      }, reduceMotion ? 0 : 800);
    });
  }

  /* ---------- Enquiry form: send without leaving the page ---------- */
  var contactForm = document.querySelector('.contact-form');
  if (contactForm && window.fetch && window.FormData) {
    var statusEl = contactForm.querySelector('.form-status');
    var submitBtn = contactForm.querySelector('button[type="submit"]');
    var submitLabel = submitBtn.querySelector('.btn-label') || submitBtn;

    var showStatus = function (kind, text) {
      statusEl.hidden = false;
      statusEl.className = 'form-status is-' + kind;
      statusEl.textContent = text;
    };

    contactForm.addEventListener('submit', function (e) {
      e.preventDefault();
      if (submitBtn.getAttribute('aria-busy') === 'true') return;
      var data = new FormData(contactForm);
      if (data.get('botcheck')) return; // spam bot filled the hidden box

      var payload = {};
      data.forEach(function (value, key) {
        payload[key] = value;
      });

      submitBtn.setAttribute('aria-busy', 'true');
      submitBtn.disabled = true;
      submitLabel.textContent = 'Sending…';
      statusEl.hidden = true;

      fetch(contactForm.action, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
        body: JSON.stringify(payload)
      })
        .then(function (response) {
          return response.json().catch(function () {
            return { success: response.ok };
          });
        })
        .then(function (result) {
          if (!result || !result.success) throw new Error('not sent');
          contactForm.reset();
          showStatus('success', 'Thank you, your enquiry has been sent. We will be in touch soon.');
        })
        .catch(function () {
          showStatus('error', 'Sorry, your message could not be sent. Please try again, or email info@wambuieklaw.com.');
        })
        .then(function () {
          submitBtn.removeAttribute('aria-busy');
          submitBtn.disabled = false;
          submitLabel.textContent = 'Send enquiry';
        });
    });
  }
})();
