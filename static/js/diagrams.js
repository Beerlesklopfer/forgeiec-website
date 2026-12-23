/* Renders ```mermaid blocks with the self-hosted Mermaid build.
   Re-renders when the theme changes so text stays legible. */
(function () {
  'use strict';
  if (!window.mermaid) return;
  var blocks = Array.prototype.slice.call(document.querySelectorAll('pre.mermaid'));
  blocks.forEach(function (b) { b.setAttribute('data-src', b.textContent); });

  function isDark() {
    var t = document.documentElement.getAttribute('data-theme');
    if (t) return t === 'dark';
    return window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches;
  }

  function render() {
    var dark = isDark();
    window.mermaid.initialize({
      startOnLoad: false,
      deterministicIds: true,
      suppressErrorRendering: true,
      securityLevel: 'strict',
      theme: 'base',
      fontFamily: 'system-ui, -apple-system, "Segoe UI", Roboto, sans-serif',
      themeVariables: dark ? {
        background: '#151b23', primaryColor: '#1b232d', primaryTextColor: '#e5e9ee',
        primaryBorderColor: '#7d8896', lineColor: '#9aa4b1', secondaryColor: '#3a2a0c',
        tertiaryColor: '#151b23', textColor: '#e5e9ee', mainBkg: '#1b232d', clusterBkg: '#121820',
        clusterBorder: '#3a4552', edgeLabelBackground: '#151b23', nodeTextColor: '#e5e9ee', titleColor: '#e5e9ee',
        signalColor: '#9aa4b1', noteBkgColor: '#3a2a0c', noteTextColor: '#e5e9ee', noteBorderColor: '#fbbf24',
        sequenceNumberColor: '#0d1117'
      } : {
        background: '#ffffff', primaryColor: '#f3f5f8', primaryTextColor: '#1e2633',
        primaryBorderColor: '#64748b', lineColor: '#64748b', secondaryColor: '#fdf1d6',
        tertiaryColor: '#ffffff', textColor: '#1e2633', mainBkg: '#f3f5f8', clusterBkg: '#fafbfc',
        clusterBorder: '#c9d0d8', edgeLabelBackground: '#ffffff', nodeTextColor: '#1e2633', titleColor: '#1e2633',
        signalColor: '#475569', noteBkgColor: '#fdf1d6', noteTextColor: '#1e2633', noteBorderColor: '#d97706',
        sequenceNumberColor: '#ffffff'
      },
      flowchart: { curve: 'basis', useMaxWidth: true, wrappingWidth: 320 },
      sequence: { useMaxWidth: true }
    });
    blocks.forEach(function (b) {
      b.removeAttribute('data-processed');
      b.removeAttribute('data-failed');
      b.textContent = b.getAttribute('data-src');
    });
    window.mermaid.run({ nodes: blocks, suppressErrors: true })
      .catch(function () { /* handled below: the source becomes visible */ })
      .then(function () { blocks.forEach(fit); });
  }

  /* Keeps the text legible: a diagram never shrinks below 88 % of its natural
     size (16 px text, 14 px notes). If the text column is too narrow for that,
     the block may use the page width; beyond that the block scrolls. */
  function fit(b) {
    var svg = b.querySelector('svg');
    if (!svg || svg.getAttribute('aria-roledescription') === 'error') {
      /* Syntax error: show the source, not Mermaid's error graphic. */
      b.textContent = b.getAttribute('data-src');
      b.setAttribute('data-failed', '');
      return;
    }
    var box = svg.viewBox && svg.viewBox.baseVal;
    if (!box || !box.width) return;
    var min = Math.ceil(box.width * 0.88);
    svg.style.minWidth = min + 'px';
    b.classList.remove('mermaid--wide');
    var cs = getComputedStyle(b);
    var pad = parseFloat(cs.paddingLeft) + parseFloat(cs.paddingRight);
    if (min > b.clientWidth - pad) {
      b.style.setProperty('--mermaid-w', Math.ceil(box.width + pad + 2) + 'px');
      b.classList.add('mermaid--wide');
    }
  }

  render();
  document.addEventListener('forgeiec:theme', render);
  if (window.matchMedia) {
    var mq = window.matchMedia('(prefers-color-scheme: dark)');
    if (mq.addEventListener) mq.addEventListener('change', function () {
      if (!document.documentElement.getAttribute('data-theme')) render();
    });
  }
})();
