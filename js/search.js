(function () {
  'use strict';

  var input = document.getElementById('search-input');
  if (!input) {
    return;
  }

  var hint = document.getElementById('search-hint');
  var results = document.getElementById('search-results');
  var cache = null;
  var timer = null;

  function escapeHtml(value) {
    return String(value)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  function stripHtml(html) {
    var container = document.createElement('div');
    container.innerHTML = html;
    return (container.textContent || '').replace(/\s+/g, ' ').trim();
  }

  function loadIndex() {
    if (cache) {
      return Promise.resolve(cache);
    }

    return fetch('/search.xml')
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
          var contentNode = node.querySelector('content');
          var title = titleNode ? titleNode.textContent : '';
          var url = urlNode ? urlNode.textContent : '';
          var content = contentNode ? stripHtml(contentNode.textContent) : '';

          if (!url) {
            return;
          }

          entries.push({
            title: title,
            url: url.charAt(0) === '/' ? url : '/' + url.replace(/^\/+/, ''),
            content: content
          });
        });

        cache = entries;
        return entries;
      });
  }

  function makeSnippet(text, keyword) {
    var lower = text.toLowerCase();
    var index = lower.indexOf(keyword);

    if (index < 0) {
      return text.slice(0, 90) + (text.length > 90 ? '…' : '');
    }

    var start = Math.max(0, index - 40);
    var end = Math.min(text.length, index + keyword.length + 60);
    return (start > 0 ? '…' : '') + text.slice(start, end) + (end < text.length ? '…' : '');
  }

  function render(list, keyword) {
    results.innerHTML = '';

    if (!keyword) {
      hint.style.display = 'block';
      hint.textContent = '输入关键词开始搜索。';
      return;
    }

    hint.style.display = 'none';

    if (!list.length) {
      results.innerHTML = '<p class="search-empty">没有找到相关文章。</p>';
      return;
    }

    results.innerHTML = list.slice(0, 20).map(function (item) {
      return '<a class="search-result" href="' + item.url + '">' +
        '<div class="search-result-title">' + escapeHtml(item.title) + '</div>' +
        '<p>' + escapeHtml(makeSnippet(item.content, keyword)) + '</p>' +
        '</a>';
    }).join('');
  }

  function search() {
    var keyword = input.value.trim().toLowerCase();

    if (!keyword) {
      render([], '');
      return;
    }

    loadIndex()
      .then(function (entries) {
        var list = entries.filter(function (item) {
          return item.title.toLowerCase().indexOf(keyword) >= 0 ||
            item.content.toLowerCase().indexOf(keyword) >= 0;
        });
        render(list, keyword);
      })
      .catch(function () {
        hint.style.display = 'block';
        hint.textContent = '搜索索引加载失败，请刷新页面重试。';
      });
  }

  input.addEventListener('input', function () {
    clearTimeout(timer);
    timer = setTimeout(search, 180);
  });
})();
