(function () {
  'use strict';

  var navs = document.querySelectorAll('.series-nav[data-series]');
  if (!navs.length) {
    return;
  }

  var indexPromise = null;

  function escapeHtml(value) {
    return String(value)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  function normalizeUrl(value) {
    var url = String(value || '');
    try {
      url = decodeURIComponent(url);
    } catch (error) {
      // 保留原始值
    }
    return url
      .replace(/^https?:\/\/[^/]+/, '')
      .replace(/^\/+/, '')
      .replace(/index\.html$/, '')
      .replace(/\/?$/, '/');
  }

  function loadIndex() {
    if (indexPromise) {
      return indexPromise;
    }

    indexPromise = fetch('/search.xml')
      .then(function (response) {
        if (!response.ok) {
          throw new Error('search index not found');
        }
        return response.text();
      })
      .then(function (xml) {
        var doc = new DOMParser().parseFromString(xml, 'text/xml');
        var nodes = doc.querySelectorAll('entry');
        var entries = [];

        Array.prototype.forEach.call(nodes, function (node) {
          var titleNode = node.querySelector('title');
          var urlNode = node.querySelector('url');
          if (!titleNode || !urlNode) {
            return;
          }
          entries.push({
            title: titleNode.textContent,
            url: urlNode.textContent
          });
        });

        return entries;
      });

    return indexPromise;
  }

  function render(nav, entries) {
    var seriesName = nav.getAttribute('data-series');
    var posts = entries
      .filter(function (entry) {
        return entry.title.indexOf(seriesName) === 0;
      })
      .sort(function (a, b) {
        return normalizeUrl(a.url).localeCompare(normalizeUrl(b.url));
      });

    if (posts.length < 2) {
      nav.parentNode.removeChild(nav);
      return;
    }

    var currentUrl = normalizeUrl(window.location.pathname);
    var currentIndex = -1;

    var items = posts.map(function (post, index) {
      if (normalizeUrl(post.url) === currentUrl) {
        currentIndex = index;
      }

      var number = String(index + 1).padStart(2, '0');
      var inner = '<span class="series-index">' + number + '</span>' +
        '<span class="series-title">' + escapeHtml(post.title) + '</span>';

      if (normalizeUrl(post.url) === currentUrl) {
        return '<li class="is-current">' + inner + '</li>';
      }

      return '<li><a href="/' + post.url.replace(/^\/+/, '') + '">' + inner + '</a></li>';
    }).join('');

    var pager = '';
    if (currentIndex > -1) {
      var previous = posts[currentIndex - 1];
      var next = posts[currentIndex + 1];
      pager = '<div class="series-pager">' +
        (previous
          ? '<a class="series-prev" href="/' + previous.url.replace(/^\/+/, '') + '">← ' + escapeHtml(previous.title) + '</a>'
          : '<span></span>') +
        (next
          ? '<a class="series-next" href="/' + next.url.replace(/^\/+/, '') + '">' + escapeHtml(next.title) + ' →</a>'
          : '<span></span>') +
        '</div>';
    }

    nav.innerHTML = '<div class="series-head"><span class="series-label">本系列</span>' +
      '<strong>' + escapeHtml(seriesName) + '</strong>' +
      '<span class="series-count">' + posts.length + ' 篇</span></div>' +
      '<ol class="series-list">' + items + '</ol>' +
      pager;
  }

  loadIndex()
    .then(function (entries) {
      Array.prototype.forEach.call(navs, function (nav) {
        render(nav, entries);
      });
    })
    .catch(function () {
      Array.prototype.forEach.call(navs, function (nav) {
        nav.parentNode.removeChild(nav);
      });
    });
})();
