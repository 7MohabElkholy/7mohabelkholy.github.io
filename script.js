/* Portfolio interactions. Classic script (no module graph) so the built site
   also works when opened straight from the filesystem. */
(function () {
  'use strict';

  var reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)');

  /* ---- full-bleed width ------------------------------------------------- */
  /* 100vw already matches the viewport on touch screens; only override it
     when a classic scrollbar makes 100vw wider than the client area, which
     would otherwise cause horizontal overflow. */
  var setViewportWidth = function () {
    var root = document.documentElement;
    var width = root.clientWidth;
    if (width === window.innerWidth) {
      root.style.removeProperty('--viewport-w');
      return;
    }
    root.style.setProperty('--viewport-w', width + 'px');
  };
  setViewportWidth();
  window.addEventListener('resize', setViewportWidth, { passive: true });
  window.addEventListener('orientationchange', setViewportWidth);

  /* ---- header state ---------------------------------------------------- */
  var header = document.querySelector('[data-header]');
  if (header) {
    var ticking = false;
    var onScroll = function () {
      if (ticking) return;
      ticking = true;
      window.requestAnimationFrame(function () {
        header.classList.toggle('is-scrolled', window.scrollY > 8);
        ticking = false;
      });
    };
    window.addEventListener('scroll', onScroll, { passive: true });
    onScroll();
  }

  /* ---- mobile drawer ---------------------------------------------------- */
  var drawer = document.querySelector('[data-drawer]');
  if (drawer) {
    var menuOpen = document.querySelector('[data-menu-open]');
    var menuClose = document.querySelector('[data-menu-close]');
    var lastFocus = null;
    var setDrawer = function (open) {
      drawer.classList.toggle('is-open', open);
      drawer.setAttribute('aria-hidden', open ? 'false' : 'true');
      document.body.classList.toggle('has-drawer', open);
      if (menuOpen) menuOpen.setAttribute('aria-expanded', open ? 'true' : 'false');
      if (open) {
        lastFocus = document.activeElement;
        if (menuClose) menuClose.focus();
      } else if (lastFocus && lastFocus.focus) {
        lastFocus.focus();
      }
    };
    if (menuOpen) menuOpen.addEventListener('click', function () { setDrawer(true); });
    if (menuClose) menuClose.addEventListener('click', function () { setDrawer(false); });
    Array.prototype.slice.call(drawer.querySelectorAll('[data-drawer-link]')).forEach(function (link) {
      link.addEventListener('click', function () { setDrawer(false); });
    });
    window.addEventListener('keydown', function (event) {
      if (event.key === 'Escape' && drawer.classList.contains('is-open')) setDrawer(false);
    });
    window.matchMedia('(min-width: 681px)').addEventListener('change', function (event) {
      if (event.matches) setDrawer(false);
    });
  }

  var hero = document.querySelector('.about-hero');
  var heroScene = null;
  var homeEntrance = Promise.resolve();
  if (hero) {
    heroScene = document.createElement('div');
    heroScene.className = 'hero-scroll-scene';
    heroScene.id = hero.id;
    hero.removeAttribute('id');
    hero.before(heroScene);
    heroScene.appendChild(hero);
  }

  /* ---- scroll spy for the primary nav ---------------------------------- */
  var navLinks = Array.prototype.slice.call(document.querySelectorAll('[data-nav]'));
  var sections = navLinks
    .map(function (link) {
      return document.getElementById(link.getAttribute('data-nav'));
    })
    .filter(Boolean);

  if (sections.length) {
    var navFrame = null;
    var updateActiveNav = function () {
      navFrame = null;
      var activeSection = null;
      var activeTop = -Infinity;
      sections.forEach(function (section) {
        var top = section.getBoundingClientRect().top;
        if (top <= window.innerHeight * 0.5 && top > activeTop) {
          activeSection = section;
          activeTop = top;
        }
      });
      navLinks.forEach(function (link) {
        var active = Boolean(activeSection && link.getAttribute('data-nav') === activeSection.id);
        link.classList.toggle('is-active', active);
        if (active) link.setAttribute('aria-current', 'true');
        else link.removeAttribute('aria-current');
      });
    };
    var queueNavUpdate = function () {
      if (navFrame === null) navFrame = window.requestAnimationFrame(updateActiveNav);
    };
    window.addEventListener('scroll', queueNavUpdate, { passive: true });
    window.addEventListener('resize', queueNavUpdate);
    window.addEventListener('pageshow', queueNavUpdate);
    document.fonts.ready.then(queueNavUpdate);
  }

  var workHeading = hero && document.querySelector('.section--work .section-head-display');
  if (workHeading) {
    workHeading.removeAttribute('data-reveal');
    workHeading.classList.add('work-reveal');
    var workTitle = workHeading.querySelector('.display-title');
    var workTitleText = workTitle.textContent;
    var prepareWorkTitle = function () {
      workTitle.replaceChildren();
      var words = workTitleText.trim().split(/\s+/).map(function (word, index) {
        if (index) workTitle.appendChild(document.createTextNode(' '));
        var span = document.createElement('span');
        span.textContent = word;
        workTitle.appendChild(span);
        return span;
      });
      var lines = [];
      words.forEach(function (word) {
        var top = word.getBoundingClientRect().top;
        var line = lines[lines.length - 1];
        if (!line || Math.abs(line.top - top) > 1) {
          line = { top: top, words: [] };
          lines.push(line);
        }
        line.words.push(word.textContent);
      });
      workTitle.replaceChildren();
      lines.forEach(function (line, index) {
        var mask = document.createElement('span');
        var text = document.createElement('span');
        mask.className = 'work-reveal__mask';
        text.className = 'work-reveal__line';
        text.textContent = line.words.join(' ') + (index < lines.length - 1 ? ' ' : '');
        text.style.setProperty('--line-index', index);
        mask.appendChild(text);
        workTitle.appendChild(mask);
      });
      workHeading.classList.add('has-lines');
    };
    var revealWorkHeading = function () {
      workHeading.classList.add('is-in');
      workHeading.parentElement.classList.add('is-work-in');
    };
    document.fonts.ready.then(function () {
      if (reduceMotion.matches || !('IntersectionObserver' in window)) {
        prepareWorkTitle();
        revealWorkHeading();
        return;
      }
      var workObserver = new IntersectionObserver(function (entries) {
        if (!entries.some(function (entry) { return entry.isIntersecting; })) return;
        workObserver.disconnect();
        prepareWorkTitle();
        var revealObserver = new IntersectionObserver(function (entries) {
          if (!entries.some(function (entry) { return entry.isIntersecting; })) return;
          revealWorkHeading();
          revealObserver.disconnect();
        }, { rootMargin: '0px 0px -20% 0px', threshold: 0 });
        revealObserver.observe(workHeading);
      }, { rootMargin: '150% 0px 150% 0px', threshold: 0 });
      workObserver.observe(workHeading);
    });
    window.addEventListener('resize', function () {
      if (workHeading.classList.contains('has-lines')) prepareWorkTitle();
    });
    reduceMotion.addEventListener('change', function () {
      if (reduceMotion.matches) revealWorkHeading();
    });
  }

  /* ---- staged work cards ------------------------------------------------ */
  var workCards = hero
    ? Array.prototype.slice.call(document.querySelectorAll('.section--work .work-item[data-reveal]'))
    : [];
  if (workCards.length) {
    var revealWorkCard = function (item) {
      item.classList.add('is-media-in', 'is-fields-in');
    };
    workCards.forEach(function (item) {
      item.removeAttribute('data-reveal');
      item.classList.add('work-item--reveal');
    });
    if (!('IntersectionObserver' in window) || reduceMotion.matches) {
      workCards.forEach(revealWorkCard);
    } else {
      var mediaObserver = new IntersectionObserver(function (entries) {
        entries.forEach(function (entry) {
          if (!entry.isIntersecting) return;
          entry.target.closest('.work-item').classList.add('is-media-in');
          mediaObserver.unobserve(entry.target);
        });
      }, { threshold: 0.35, rootMargin: '0px 0px -8% 0px' });
      var fieldsObserver = new IntersectionObserver(function (entries) {
        entries.forEach(function (entry) {
          if (!entry.isIntersecting) return;
          entry.target.closest('.work-item').classList.add('is-fields-in');
          fieldsObserver.unobserve(entry.target);
        });
      }, { threshold: 0.25, rootMargin: '0px 0px -8% 0px' });
      workCards.forEach(function (item) {
        mediaObserver.observe(item.querySelector('.work-item__media'));
        fieldsObserver.observe(item.querySelector('.work-item__meta'));
      });
      reduceMotion.addEventListener('change', function () {
        if (reduceMotion.matches) workCards.forEach(revealWorkCard);
      });
    }
  }

  /* ---- masked copy reveals ---------------------------------------------- */
  var splitTargets = [];
  var stageSplit = function (el, mode) {
    if (!el) return;
    var revealHost = el.closest('[data-reveal]');
    if (revealHost) revealHost.removeAttribute('data-reveal');
    el.setAttribute('data-split', mode);
    var target = {
      el: el,
      mode: mode,
      text: el.textContent.replace(/\s+/g, ' ').trim(),
    };
    if (mode === 'blocks') {
      target.blocks = Array.prototype.map.call(el.children, function (child) {
        return { el: child, text: child.textContent.replace(/\s+/g, ' ').trim() };
      });
    }
    splitTargets.push(target);
  };

  var experienceSection = document.querySelector('.section--experience');
  if (experienceSection) {
    stageSplit(experienceSection.querySelector('.section-head-display .display-title'), 'words');
    stageSplit(experienceSection.querySelector('.xp__lead'), 'lines');
    stageSplit(experienceSection.querySelector('.xp__para'), 'lines');
    Array.prototype.slice.call(experienceSection.querySelectorAll('.xp__item')).forEach(function (item) {
      stageSplit(item.querySelector('.xp__period'), 'lines');
      stageSplit(item.querySelector('.xp__role'), 'lines');
      stageSplit(item.querySelector('.xp__org'), 'lines');
      stageSplit(item.querySelector('.xp__note'), 'lines');
    });
  }

  var serviceSection = document.querySelector('.section--service');
  if (serviceSection) {
    stageSplit(serviceSection.querySelector('.section-head-display .display-title'), 'words');
    stageSplit(serviceSection.querySelector('.caps__lead'), 'lines');
    Array.prototype.slice.call(serviceSection.querySelectorAll('.caps__group')).forEach(function (group) {
      stageSplit(group.querySelector('.caps__title'), 'lines');
      Array.prototype.slice.call(group.querySelectorAll('.caps__items li')).forEach(function (item, index) {
        stageSplit(item, 'lines');
        item.style.setProperty('--split-offset', index * 40 + 'ms');
      });
    });
  }

  var footerBlock = document.querySelector('.site-footer');
  if (footerBlock) {
    stageSplit(footerBlock.querySelector('.site-footer__eyebrow'), 'lines');
    stageSplit(footerBlock.querySelector('.site-footer__cta'), 'blocks');
  }

  if (splitTargets.length) {
    var splitPrepared = false;
    var splitWords = function (target) {
      var words = target.text.split(' ').filter(Boolean);
      target.el.replaceChildren();
      words.forEach(function (word, index) {
        if (index) target.el.appendChild(document.createTextNode(' '));
        var mask = document.createElement('span');
        mask.className = 'split-mask split-mask--word';
        var text = document.createElement('span');
        text.className = 'split-word';
        text.textContent = word;
        text.style.setProperty('--i', index);
        mask.appendChild(text);
        target.el.appendChild(mask);
      });
    };

    var splitBlocks = function (target) {
      target.blocks.forEach(function (block, index) {
        block.el.replaceChildren();
        var mask = document.createElement('span');
        mask.className = 'split-mask';
        var text = document.createElement('span');
        text.className = 'split-line';
        text.textContent = block.text;
        text.style.setProperty('--i', index);
        mask.appendChild(text);
        block.el.appendChild(mask);
      });
    };

    var splitLines = function (target) {
      var words = target.text.split(' ').filter(Boolean);
      target.el.replaceChildren();
      var probes = words.map(function (word, index) {
        if (index) target.el.appendChild(document.createTextNode(' '));
        var probe = document.createElement('span');
        probe.textContent = word;
        target.el.appendChild(probe);
        return probe;
      });
      var lines = [];
      probes.forEach(function (probe) {
        var top = probe.getBoundingClientRect().top;
        var line = lines[lines.length - 1];
        if (!line || Math.abs(line.top - top) > 1) {
          line = { top: top, words: [] };
          lines.push(line);
        }
        line.words.push(probe.textContent);
      });
      target.el.replaceChildren();
      lines.forEach(function (line, index) {
        var mask = document.createElement('span');
        mask.className = 'split-mask';
        var text = document.createElement('span');
        text.className = 'split-line';
        text.textContent = line.words.join(' ') + (index < lines.length - 1 ? ' ' : '');
        text.style.setProperty('--i', index);
        mask.appendChild(text);
        target.el.appendChild(mask);
      });
    };

    var splitTarget = function (target) {
      if (target.mode === 'words') splitWords(target);
      else if (target.mode === 'blocks') splitBlocks(target);
      else splitLines(target);
      target.prepared = true;
      target.el.classList.add('split-ready');
    };

    var prepareTarget = function (target) {
      if (target.prepared) return;
      splitTarget(target);
    };

    document.fonts.ready.then(function () {
      splitPrepared = true;
      if (reduceMotion.matches) {
        splitTargets.forEach(function (target) {
          target.el.removeAttribute('data-split');
        });
        return;
      }
      if (!('IntersectionObserver' in window)) {
        splitTargets.forEach(function (target) {
          prepareTarget(target);
          target.el.classList.add('is-in');
        });
        return;
      }
      var revealObserver = new IntersectionObserver(function (entries) {
        entries.forEach(function (entry) {
          if (!entry.isIntersecting) return;
          var target = entry.target.__splitTarget;
          prepareTarget(target);
          entry.target.classList.add('is-in');
          revealObserver.unobserve(entry.target);
        });
      }, { threshold: 0, rootMargin: '0px 0px -15% 0px' });
      var prepareObserver = new IntersectionObserver(function (entries) {
        entries.forEach(function (entry) {
          if (!entry.isIntersecting) return;
          prepareTarget(entry.target.__splitTarget);
          prepareObserver.unobserve(entry.target);
        });
      }, { threshold: 0, rootMargin: '150% 0px 150% 0px' });
      splitTargets.forEach(function (target) {
        target.el.__splitTarget = target;
        revealObserver.observe(target.el);
        prepareObserver.observe(target.el);
      });
      reduceMotion.addEventListener('change', function () {
        if (!reduceMotion.matches) return;
        splitTargets.forEach(function (target) {
          if (target.prepared) target.el.classList.add('is-in');
          else target.el.removeAttribute('data-split');
        });
      });
    });

    var splitResizeTimer = null;
    window.addEventListener('resize', function () {
      if (!splitPrepared) return;
      window.clearTimeout(splitResizeTimer);
      splitResizeTimer = window.setTimeout(function () {
        splitTargets.forEach(function (target) {
          if (target.prepared) splitTarget(target);
        });
      }, 160);
    });
  }

  /* ---- reveal on scroll ------------------------------------------------- */
  var revealables = Array.prototype.slice.call(document.querySelectorAll('[data-reveal]'));
  if (!('IntersectionObserver' in window) || reduceMotion.matches) {
    revealables.forEach(function (el) {
      el.classList.add('is-in');
    });
  } else {
    var revealer = new IntersectionObserver(
      function (entries) {
        entries.forEach(function (entry) {
          if (entry.isIntersecting) {
            entry.target.classList.add('is-in');
            revealer.unobserve(entry.target);
          }
        });
      },
      { threshold: 0, rootMargin: '0px' }
    );
    revealables.forEach(function (el) {
      revealer.observe(el);
    });
  }

  if (hero) {
    var heroPortrait = hero.querySelector('.about-hero__portrait');
    var heroTitle = hero.querySelector('.about-hero__mark');
    var heroScrollStart = 0;
    var heroScrollDistance = 1;
    var heroPhotoScale = 1;
    var heroTitleTravel = 0;
    var heroScrollFrame = null;
    var heroScrollEnabled = false;

    var renderHeroScroll = function () {
      heroScrollFrame = null;
      if (!heroScrollEnabled) return;
      var progress = Math.max(0, Math.min(1, (window.scrollY - heroScrollStart) / heroScrollDistance));
      var eased = progress * progress * (3 - 2 * progress);
      hero.style.setProperty('--hero-photo-scale', 1 + (heroPhotoScale - 1) * eased);
      hero.style.setProperty('--hero-title-x', -heroTitleTravel * eased + 'px');
      hero.style.setProperty('--hero-copy-opacity', Math.pow(1 - progress, 2));
    };

    var measureHeroScroll = function () {
      heroScrollEnabled = !reduceMotion.matches && window.innerWidth > 900;
      heroScene.classList.toggle('is-active', heroScrollEnabled);
      if (!heroScrollEnabled) return;
      var heroBounds = hero.getBoundingClientRect();
      var leadIn = Math.max(0, heroBounds.height - window.innerHeight);
      heroScrollDistance = Math.max(1, window.innerHeight * 0.65);
      heroScene.style.setProperty('--hero-stage-height', heroBounds.height + heroScrollDistance + window.innerHeight + 'px');
      heroScene.style.setProperty('--hero-pin-top', -leadIn + 'px');
      heroScene.style.setProperty('--hero-work-overlap', -window.innerHeight + 'px');
      heroScrollStart = heroScene.getBoundingClientRect().top + window.scrollY + leadIn;
      // The line box extends below the visible glyph baseline.
      var baselineMarker = document.createElement('span');
      baselineMarker.style.cssText = 'display:inline-block;width:0;height:0;vertical-align:baseline';
      heroTitle.querySelector('.about-hero__letters').appendChild(baselineMarker);
      var titleBaseline = baselineMarker.getBoundingClientRect().top;
      baselineMarker.remove();
      heroPhotoScale = Math.max(1, (titleBaseline - heroPortrait.getBoundingClientRect().top) / parseFloat(getComputedStyle(heroPortrait).height));
      heroTitleTravel = heroTitle.offsetLeft + heroTitle.offsetWidth;
      renderHeroScroll();
    };

    window.addEventListener('scroll', function () {
      if (heroScrollEnabled && heroScrollFrame === null) {
        heroScrollFrame = window.requestAnimationFrame(renderHeroScroll);
      }
    }, { passive: true });
    window.addEventListener('resize', measureHeroScroll);
    window.addEventListener('pageshow', measureHeroScroll);
    reduceMotion.addEventListener('change', measureHeroScroll);
    document.fonts.ready.then(measureHeroScroll);

    homeEntrance = new Promise(function (resolve) {
      var entryAnimations = [];
      var entryFinished = false;
      var heroImage = hero.querySelector('.about-hero__img');
      var finishEntry = function () {
        if (entryFinished) return;
        entryFinished = true;
        document.body.classList.add('is-entered');
        document.body.classList.remove('is-entering');
        entryAnimations.forEach(function (animation) { animation.cancel(); });
        hero.querySelectorAll('.hero-entry-glyph').forEach(function (glyph) {
          glyph.replaceWith(document.createTextNode(glyph.textContent));
        });
        window.removeEventListener('wheel', finishEntry);
        window.removeEventListener('pointerdown', finishEntry);
        window.removeEventListener('keydown', finishEntry);
        window.removeEventListener('resize', finishEntry);
        window.removeEventListener('scroll', skipScrolledEntry);
        window.removeEventListener('pagehide', finishEntry);
        reduceMotion.removeEventListener('change', skipReducedEntry);
        resolve();
      };
      var skipScrolledEntry = function () {
        if (window.scrollY > 8) finishEntry();
      };
      var skipReducedEntry = function () {
        if (reduceMotion.matches) finishEntry();
      };
      var navigation = performance.getEntriesByType('navigation')[0];
      if (reduceMotion.matches || window.scrollY > 8 ||
          (window.location.hash && !['#top', '#about'].includes(window.location.hash)) ||
          (navigation && navigation.type === 'back_forward')) {
        finishEntry();
        return;
      }
      window.addEventListener('wheel', finishEntry, { passive: true });
      window.addEventListener('pointerdown', finishEntry, { passive: true });
      window.addEventListener('keydown', finishEntry);
      window.addEventListener('resize', finishEntry);
      window.addEventListener('scroll', skipScrolledEntry, { passive: true });
      window.addEventListener('pagehide', finishEntry);
      reduceMotion.addEventListener('change', skipReducedEntry);
      window.setTimeout(finishEntry, 4000);
      heroImage.loading = 'eager';
      entryAnimations.push(heroImage.animate([
        { transform: 'scale(1.3)' },
        { transform: 'scale(1.14)' },
        { transform: 'scale(1)' }
      ], { duration: 2200, fill: 'both', easing: 'cubic-bezier(0.16, 1, 0.3, 1)' }));
      Promise.all([document.fonts.ready, heroImage.decode().catch(function () {})]).then(function () {
        if (entryFinished) return;
        var animateEntry = function (element, frames, options) {
          entryAnimations.push(element.animate(frames, Object.assign({ fill: 'both' }, options)));
        };
        document.body.classList.add('is-entering');
        heroTitle.querySelectorAll('.about-hero__letter').forEach(function (letter, index) {
          var glyph = document.createElement('span');
          glyph.className = 'hero-entry-glyph';
          glyph.textContent = letter.textContent;
          letter.replaceChildren(glyph);
          animateEntry(glyph, [{ transform: 'translateX(1em)' }, { transform: 'translateX(0)' }], {
            duration: 900, delay: 120 + index * 8, easing: 'cubic-bezier(0.76, 0, 0.24, 1)'
          });
        });
        animateEntry(hero.querySelector('.about-hero__subtitle'), [
          { opacity: 0, transform: 'translateY(1em)' },
          { opacity: 1, transform: 'translateY(0)' }
        ], { duration: 600, delay: 300, easing: 'cubic-bezier(0.22, 1, 0.36, 1)' });
        header.querySelectorAll('.wordmark, .site-nav__link').forEach(function (link, index) {
          animateEntry(link, [{ opacity: 0, transform: 'translateX(30px)' }, { opacity: 1, transform: 'translateX(0)' }], {
            duration: 450, delay: 520 + index * 70, easing: 'cubic-bezier(0.22, 1, 0.36, 1)'
          });
        });
        hero.querySelectorAll('.fact-strip__item').forEach(function (item, index) {
          animateEntry(item, [{ opacity: 0, transform: 'translateY(16px)' }, { opacity: 1, transform: 'translateY(0)' }], {
            duration: 500, delay: 650 + index * 60, easing: 'cubic-bezier(0.22, 1, 0.36, 1)'
          });
        });
        Promise.all(entryAnimations.map(function (animation) { return animation.finished; })).then(finishEntry, function () {});
      });
    });
  }

  var wireframe = document.querySelector('[data-wireframe]');
  if (wireframe) {
    var startWireframe = function () {
      document.fonts.ready.then(function () {
        var canvas = wireframe.querySelector('canvas');
      var context = canvas.getContext('2d');
      if (!context) return;
      var text = wireframe.querySelector('.site-footer__giant-text');
      var style = getComputedStyle(text);
      var raster = document.createElement('canvas');
      var rasterContext = raster.getContext('2d', { willReadFrequently: true });
      var font = style.fontWeight + ' 256px ' + style.fontFamily;
      rasterContext.font = font;
      raster.width = Math.ceil(rasterContext.measureText(text.textContent).width) + 16;
      raster.height = 320;
      rasterContext.font = font;
      rasterContext.fillText(text.textContent, 8, 256);
      var pixels = rasterContext.getImageData(0, 0, raster.width, raster.height).data;
      var stride = raster.width * 2 + 1;
      var edges = new Map();
      var cases = [[], [0, 3], [0, 1], [3, 1], [1, 2], [0, 3, 1, 2], [0, 2], [3, 2], [2, 3], [0, 2], [0, 1, 2, 3], [1, 2], [3, 1], [0, 1], [0, 3], []];

      function connect(a, b) {
        if (!edges.has(a)) edges.set(a, []);
        if (!edges.has(b)) edges.set(b, []);
        edges.get(a).push(b);
        edges.get(b).push(a);
      }

      // Trace the loaded font itself so the mesh follows editable brand text.
      for (var y = 0; y < raster.height - 1; y += 1) {
        for (var x = 0; x < raster.width - 1; x += 1) {
          var offset = (y * raster.width + x) * 4 + 3;
          var code = (pixels[offset] > 127 ? 1 : 0) |
            (pixels[offset + 4] > 127 ? 2 : 0) |
            (pixels[offset + raster.width * 4 + 4] > 127 ? 4 : 0) |
            (pixels[offset + raster.width * 4] > 127 ? 8 : 0);
          if (code === 0 || code === 15) continue;
          var corners = [
            y * 2 * stride + x * 2 + 1,
            (y * 2 + 1) * stride + x * 2 + 2,
            (y * 2 + 2) * stride + x * 2 + 1,
            (y * 2 + 1) * stride + x * 2,
          ];
          var pairs = cases[code];
          for (var e = 0; e < pairs.length; e += 2) connect(corners[pairs[e]], corners[pairs[e + 1]]);
        }
      }

      function simplify(points) {
        if (points.length < 3) return points;
        var first = points[0];
        var last = points[points.length - 1];
        var dx = last[0] - first[0];
        var dy = last[1] - first[1];
        var length = dx * dx + dy * dy;
        var farthest = 0.8;
        var split = 0;
        for (var i = 1; i < points.length - 1; i += 1) {
          var t = length ? Math.max(0, Math.min(1, ((points[i][0] - first[0]) * dx + (points[i][1] - first[1]) * dy) / length)) : 0;
          var distance = Math.hypot(points[i][0] - first[0] - t * dx, points[i][1] - first[1] - t * dy);
          if (distance > farthest) { farthest = distance; split = i; }
        }
        return split ? simplify(points.slice(0, split + 1)).slice(0, -1).concat(simplify(points.slice(split))) : [first, last];
      }

      var visited = new Set();
      var contours = [];
      edges.forEach(function (_, start) {
        if (visited.has(start)) return;
        var points = [];
        var current = start;
        var previous = -1;
        do {
          points.push([(current % stride) / 2, Math.floor(current / stride) / 2]);
          visited.add(current);
          var neighbours = edges.get(current);
          var next = neighbours[0] === previous ? neighbours[1] : neighbours[0];
          previous = current;
          current = next;
        } while (current !== start && !visited.has(current));
        if (points.length < 8) return;
        var middle = Math.floor(points.length / 2);
        contours.push(simplify(points.slice(0, middle + 1)).slice(0, -1).concat(simplify(points.slice(middle).concat([points[0]])).slice(0, -1)));
      });
      if (!contours.length) return;
      var minX = Infinity;
      var minY = Infinity;
      var maxX = -Infinity;
      var maxY = -Infinity;
      contours.forEach(function (contour) {
        contour.forEach(function (point) {
          minX = Math.min(minX, point[0]); maxX = Math.max(maxX, point[0]);
          minY = Math.min(minY, point[1]); maxY = Math.max(maxY, point[1]);
        });
      });
      var glyphHeight = maxY - minY;
      var meshWidth = (maxX - minX) / glyphHeight;
      contours = contours.map(function (contour) {
        return contour.map(function (point) {
          return [(point[0] - (minX + maxX) / 2) / glyphHeight, ((minY + maxY) / 2 - point[1]) / glyphHeight];
        });
      });
      edges.clear();
      visited.clear();
      raster.width = raster.height = 0;
      var width = 0;
      var height = 0;
      var frame = 0;
      var lastFrame = 0;
      var visible = false;
      var pointerX = 0;
      var pointerY = 0;
      var targetX = 0;
      var targetY = 0;
      var ink = getComputedStyle(wireframe).color;

      function draw(time) {
        var phase = reduceMotion.matches ? 0 : time / 1000;
        pointerX += (targetX - pointerX) * 0.1;
        pointerY += (targetY - pointerY) * 0.1;
        var pitch = -0.36 + Math.sin(phase * 0.55) * 0.1 + (reduceMotion.matches ? 0 : pointerY * 0.4);
        var yaw = 0.18 + Math.sin(phase * 0.38) * 0.12 + (reduceMotion.matches ? 0 : pointerX * 0.55);
        var sinX = Math.sin(pitch);
        var cosX = Math.cos(pitch);
        var sinY = Math.sin(yaw);
        var cosY = Math.cos(yaw);
        var camera = meshWidth * 1.5 + 4;
        var scale = Math.min(width / (meshWidth + 1.3), height / 2.2);

        function project(point, z) {
          var py = point[1] * cosX - z * sinX;
          var pz = point[1] * sinX + z * cosX;
          var px = point[0] * cosY + pz * sinY;
          var depth = -point[0] * sinY + pz * cosY;
          var perspective = camera / (camera - depth);
          return [width / 2 + px * perspective * scale, height / 2 - py * perspective * scale];
        }

        function outline(z, alpha, lineWidth) {
          context.globalAlpha = alpha;
          context.lineWidth = lineWidth;
          context.beginPath();
          contours.forEach(function (contour) {
            contour.forEach(function (point, i) {
              var p = project(point, z);
              if (i === 0) context.moveTo(p[0], p[1]);
              else context.lineTo(p[0], p[1]);
            });
            context.closePath();
          });
          context.stroke();
        }

        context.clearRect(0, 0, width, height);
        context.strokeStyle = ink;
        context.lineJoin = 'round';
        outline(-0.34, 0.42, 0.75);
        outline(-0.11, 0.13, 0.6);
        outline(0.11, 0.13, 0.6);
        context.globalAlpha = 0.34;
        context.lineWidth = 0.65;
        context.beginPath();
        contours.forEach(function (contour) {
          contour.forEach(function (point, i) {
            var before = contour[(i + contour.length - 1) % contour.length];
            var after = contour[(i + 1) % contour.length];
            var ax = point[0] - before[0];
            var ay = point[1] - before[1];
            var bx = after[0] - point[0];
            var by = after[1] - point[1];
            var dot = (ax * bx + ay * by) / (Math.hypot(ax, ay) * Math.hypot(bx, by));
            if (i % 3 !== 0 && dot > 0.92) return;
            var back = project(point, -0.34);
            var front = project(point, 0.34);
            context.moveTo(back[0], back[1]); context.lineTo(front[0], front[1]);
          });
        });
        context.stroke();
        outline(0.34, 0.95, 1.15);
        context.globalAlpha = 1;
        wireframe.classList.add('is-rendered');
      }

      function animate(time) {
        frame = requestAnimationFrame(animate);
        if (time - lastFrame < 32) return;
        lastFrame = time;
        draw(time);
      }

      function updateAnimation() {
        cancelAnimationFrame(frame);
        frame = 0;
        if (visible && !document.hidden && !reduceMotion.matches) frame = requestAnimationFrame(animate);
        else if (visible) draw(0);
      }

      new ResizeObserver(function () {
        width = wireframe.clientWidth;
        height = wireframe.clientHeight;
        var ratio = Math.min(window.devicePixelRatio || 1, 2);
        canvas.width = Math.round(width * ratio);
        canvas.height = Math.round(height * ratio);
        context.setTransform(ratio, 0, 0, ratio, 0, 0);
        draw(performance.now());
      }).observe(wireframe);
      new IntersectionObserver(function (entries) {
        visible = entries[0].isIntersecting;
        updateAnimation();
      }).observe(wireframe);
      wireframe.addEventListener('pointermove', function (event) {
        if (event.pointerType === 'touch' || reduceMotion.matches) return;
        var bounds = wireframe.getBoundingClientRect();
        targetX = (event.clientX - bounds.left) / bounds.width * 2 - 1;
        targetY = (event.clientY - bounds.top) / bounds.height * 2 - 1;
      });
      wireframe.addEventListener('pointerleave', function () { targetX = targetY = 0; });
      reduceMotion.addEventListener('change', updateAnimation);
      document.addEventListener('visibilitychange', updateAnimation);
    });
    };
    if (!('IntersectionObserver' in window) || reduceMotion.matches) {
      startWireframe();
    } else {
      var wireframeObserver = new IntersectionObserver(function (entries) {
        if (!entries.some(function (entry) { return entry.isIntersecting; })) return;
        wireframeObserver.disconnect();
        startWireframe();
      }, { rootMargin: '120% 0px 120% 0px', threshold: 0 });
      wireframeObserver.observe(wireframe);
    }
  }

  /* ---- studio clocks (analog, local time via Intl) ----------------------- */
  var clocks = Array.prototype.slice.call(document.querySelectorAll('[data-clock]'));
  if (clocks.length) {
    var formatters = {};
    var partsFor = function (tz) {
      if (!formatters[tz]) {
        formatters[tz] = new Intl.DateTimeFormat('en-GB', {
          timeZone: tz,
          hour12: false,
          hour: '2-digit',
          minute: '2-digit',
          second: '2-digit',
        });
      }
      return formatters[tz].formatToParts(new Date());
    };
    var valueOf = function (parts, type) {
      for (var i = 0; i < parts.length; i += 1) {
        if (parts[i].type === type) return parseInt(parts[i].value, 10);
      }
      return 0;
    };
    var tickClocks = function () {
      clocks.forEach(function (svg) {
        var parts = partsFor(svg.getAttribute('data-timezone'));
        var hh = valueOf(parts, 'hour');
        var mm = valueOf(parts, 'minute');
        var ss = valueOf(parts, 'second');
        var hour = svg.querySelector('.clock__hand--hour');
        var minute = svg.querySelector('.clock__hand--minute');
        var second = svg.querySelector('.clock__hand--second');
        if (hour) hour.setAttribute('transform', 'rotate(' + ((hh % 12) + mm / 60) * 30 + ' 32 32)');
        if (minute) minute.setAttribute('transform', 'rotate(' + (mm + ss / 60) * 6 + ' 32 32)');
        if (second) second.setAttribute('transform', 'rotate(' + ss * 6 + ' 32 32)');
        var text = svg.parentNode.querySelector('[data-clock-text]');
        if (text) {
          text.textContent =
            (svg.getAttribute('data-label') || 'Local time') +
            ' — ' +
            String(hh).padStart(2, '0') +
            ':' +
            String(mm).padStart(2, '0');
        }
      });
    };
    tickClocks();
    window.setInterval(tickClocks, reduceMotion.matches ? 30000 : 1000);
  }

  /* ---- verified email copy ---------------------------------------------- */
  function copyText(text) {
    if (navigator.clipboard && navigator.clipboard.writeText) {
      return navigator.clipboard.writeText(text).then(
        function () {
          return true;
        },
        function () {
          return legacyCopy(text);
        }
      );
    }
    return Promise.resolve(legacyCopy(text));
  }

  function legacyCopy(text) {
    var area = document.createElement('textarea');
    area.value = text;
    area.setAttribute('readonly', '');
    area.style.position = 'fixed';
    area.style.top = '-1000px';
    area.style.opacity = '0';
    document.body.appendChild(area);
    var ok = false;
    try {
      area.select();
      area.setSelectionRange(0, text.length);
      ok = document.execCommand('copy');
    } catch (err) {
      ok = false;
    }
    document.body.removeChild(area);
    return ok;
  }

  Array.prototype.slice.call(document.querySelectorAll('[data-copy-email]')).forEach(function (wrap) {
    var email = wrap.getAttribute('data-email') || '';
    var link = wrap.querySelector('[data-copy-link]');
    var status = wrap.querySelector('[data-copy-status]');
    var fallback = wrap.querySelector('[data-copy-fallback]');
    var input = wrap.querySelector('[data-copy-input]');
    if (!link) return;

    var defaultLabel = link.textContent;
    var doneLabel = wrap.getAttribute('data-label-done') || 'Email copied';
    var resetTimer = null;

    if (input) {
      input.addEventListener('focus', function () {
        input.select();
      });
      input.addEventListener('click', function () {
        input.select();
      });
    }

    link.addEventListener('click', function (event) {
      event.preventDefault();
      window.clearTimeout(resetTimer);
      copyText(email).then(function (ok) {
        if (ok) {
          link.textContent = doneLabel;
          if (status) status.textContent = wrap.getAttribute('data-announce-done') || 'Copied';
          if (fallback) fallback.hidden = true;
          resetTimer = window.setTimeout(function () {
            link.textContent = defaultLabel;
          }, 2400);
        } else {
          link.textContent = defaultLabel;
          if (status) status.textContent = wrap.getAttribute('data-announce-fail') || 'Copy failed';
          if (fallback) {
            fallback.hidden = false;
            if (input) input.focus();
          }
        }
      });
    });
  });

  var rotator = document.querySelector('[data-hero-rotator]');
  if (rotator) {
    var words = [];
    try {
      words = JSON.parse(rotator.getAttribute('data-words')) || [];
    } catch (e) {
      words = [];
    }
    if (words.length) {
      var lettersBox = rotator.querySelector('.about-hero__letters');
      var incomingBox = null;
      var wordIndex = 0;
      var nextWordIndex = 0;
      var HOLD_MS = 2200;
      var OUT_MS = 320;
      var IN_MS = 600;
      var IN_DELAY_MS = 130;
      var STAGGER_MS = 43;
      var rotatorTimer = null;
      var letterAnimations = [];
      var rotatorReady = false;

      var fitToWidth = function (line) {
        line.style.fontSize = '';
        // Archivo's U and M have wider left side bearings than V and A.
        line.style.left = { U: '-0.082em', M: '-0.087em' }[line.textContent.charAt(0)] || '0';
        var width = line.getBoundingClientRect().width;
        var available = rotator.clientWidth;
        if (width > available && width > 0) {
          var fontSize = parseFloat(getComputedStyle(rotator).fontSize);
          line.style.fontSize = Math.floor(fontSize * available / width * 100) / 100 + 'px';
        }
      };

      var spell = function (word) {
        var line = document.createElement('span');
        line.className = 'about-hero__letters';
        line.setAttribute('aria-hidden', 'true');
        Array.from(word).forEach(function (character) {
          var letter = document.createElement('span');
          letter.className = 'about-hero__letter';
          letter.textContent = character === ' ' ? '\u00a0' : character;
          line.appendChild(letter);
        });
        return line;
      };

      var settleWord = function () {
        if (incomingBox) {
          lettersBox.remove();
          lettersBox = incomingBox;
          incomingBox = null;
          wordIndex = nextWordIndex;
          rotator.setAttribute('aria-label', words[wordIndex]);
        }
        letterAnimations.forEach(function (animation) { animation.cancel(); });
        letterAnimations = [];
      };

      var scheduleWord = function (delay, index) {
        window.clearTimeout(rotatorTimer);
        if (!rotatorReady || reduceMotion.matches || document.hidden) return;
        rotatorTimer = window.setTimeout(function () { rollWord(index); }, delay);
      };

      var rollWord = function (index) {
        nextWordIndex = index;
        incomingBox = spell(words[index]);
        rotator.appendChild(incomingBox);
        fitToWidth(incomingBox);
        var nextLine = incomingBox;
        var travel = parseFloat(getComputedStyle(rotator).fontSize) * 1.2;
        [lettersBox, incomingBox].forEach(function (line, row) {
          var letters = Array.from(line.children);
          letters.forEach(function (letter, i) {
            letterAnimations.push(letter.animate([
              { transform: 'translateY(' + row * travel + 'px)' },
              { transform: 'translateY(' + (row - 1) * travel + 'px)' }
            ], {
              duration: row ? IN_MS : OUT_MS,
              delay: i * STAGGER_MS + row * IN_DELAY_MS,
              easing: row ? 'cubic-bezier(0.25, 1, 0.5, 1)' : 'cubic-bezier(0.55, 0.085, 0.68, 0.53)',
              fill: 'both'
            }));
          });
        });
        Promise.all(letterAnimations.map(function (animation) { return animation.finished; })).then(function () {
          if (incomingBox !== nextLine) return;
          settleWord();
          scheduleWord(HOLD_MS, (wordIndex + 1) % words.length);
        }, function () {});
      };

      var resetRotator = function () {
        settleWord();
        fitToWidth(lettersBox);
        if (heroScrollEnabled) measureHeroScroll();
        scheduleWord(HOLD_MS, (wordIndex + 1) % words.length);
      };

      document.fonts.ready.then(function () {
        fitToWidth(lettersBox);
        homeEntrance.then(function () {
          rotatorReady = true;
          scheduleWord(HOLD_MS, (wordIndex + 1) % words.length);
        });
      });
      window.addEventListener('resize', resetRotator);
      document.addEventListener('visibilitychange', resetRotator);
      reduceMotion.addEventListener('change', resetRotator);
      window.addEventListener('pagehide', function () {
        window.clearTimeout(rotatorTimer);
        settleWord();
      });
      window.addEventListener('pageshow', function (event) {
        if (event.persisted) resetRotator();
      });
    }
  }
})();
