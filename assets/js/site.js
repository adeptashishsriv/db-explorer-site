// Header behaviour: mobile menu and dropdowns.
(function () {
  var nav = document.getElementById('site-nav');
  var menuToggle = document.querySelector('.menu-toggle');

  function setOpen(button, panel, open) {
    button.setAttribute('aria-expanded', String(open));
    panel.classList.toggle('open', open);
  }

  menuToggle.addEventListener('click', function () {
    setOpen(menuToggle, nav, menuToggle.getAttribute('aria-expanded') !== 'true');
  });

  document.querySelectorAll('.has-submenu').forEach(function (item) {
    var button = item.querySelector('.submenu-toggle');
    var panel = item.querySelector('.submenu');
    var hover = window.matchMedia('(hover: hover) and (min-width: 1100px)');
    button.addEventListener('click', function (event) {
      // A mouse has already opened the menu by hovering, so its click keeps it
      // open. Keyboard clicks (detail 0) and touch toggle it.
      var hovering = hover.matches && event.detail > 0;
      setOpen(button, panel, hovering || button.getAttribute('aria-expanded') !== 'true');
    });
    item.addEventListener('mouseenter', function () { if (hover.matches) setOpen(button, panel, true); });
    item.addEventListener('mouseleave', function () { if (hover.matches) setOpen(button, panel, false); });
    item.addEventListener('focusout', function (event) {
      if (!item.contains(event.relatedTarget)) setOpen(button, panel, false);
    });
    item.addEventListener('keydown', function (event) {
      if (event.key === 'Escape' && button.getAttribute('aria-expanded') === 'true') {
        setOpen(button, panel, false);
        button.focus();
        event.stopPropagation();
      }
    });
  });

  document.addEventListener('keydown', function (event) {
    if (event.key === 'Escape' && nav.classList.contains('open')) {
      setOpen(menuToggle, nav, false);
      menuToggle.focus();
    }
  });
})();
