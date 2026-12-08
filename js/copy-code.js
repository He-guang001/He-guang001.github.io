(function () {
  'use strict';

  function addCopyButtons() {
    var blocks = document.querySelectorAll('figure.highlight');

    Array.prototype.forEach.call(blocks, function (block) {
      if (block.querySelector('.copy-code-btn')) {
        return;
      }

      var button = document.createElement('button');
      button.className = 'copy-code-btn';
      button.type = 'button';
      button.setAttribute('aria-label', '复制代码');
      button.textContent = '复制';

      button.addEventListener('click', function () {
        var lines = block.querySelectorAll('.code .line');
        var code = Array.prototype.map.call(lines, function (line) {
          return line.textContent;
        }).join('\n');

        function success() {
          button.textContent = '已复制';
          setTimeout(function () {
            button.textContent = '复制';
          }, 1500);
        }

        if (navigator.clipboard && window.isSecureContext) {
          navigator.clipboard.writeText(code).then(success);
        } else {
          var textarea = document.createElement('textarea');
          textarea.value = code;
          textarea.style.position = 'fixed';
          textarea.style.opacity = '0';
          document.body.appendChild(textarea);
          textarea.select();
          try {
            document.execCommand('copy');
            success();
          } catch (error) {
            button.textContent = '复制失败';
          }
          document.body.removeChild(textarea);
        }
      });

      block.appendChild(button);
    });
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', addCopyButtons);
  } else {
    addCopyButtons();
  }
})();
