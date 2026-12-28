// Category and text filtering for card grids. The markup comes from
// CatalogFilter in src/components/ui.mjs.
document.querySelectorAll('[data-catalog-filter]').forEach(function (filter) {
  var cards = Array.from(document.getElementById(filter.dataset.catalogFilter).children);
  var chips = Array.from(filter.querySelectorAll('.chip'));
  var search = filter.querySelector('input[type=search]');
  var count = filter.querySelector('.catalog-count');
  var category = '';

  function update() {
    var words = search ? search.value.toLowerCase().split(/\s+/).filter(Boolean) : [];
    var shown = 0;
    cards.forEach(function (card) {
      var match = (!category || card.dataset.category === category) &&
        words.every(function (word) { return card.dataset.search.includes(word); });
      card.hidden = !match;
      if (match) shown++;
    });
    chips.forEach(function (chip) { chip.setAttribute('aria-pressed', String(chip.dataset.category === category)); });
    count.textContent = shown ? 'Showing ' + shown + ' of ' + cards.length + ' ' + count.dataset.noun : 'No ' + count.dataset.noun + ' match. Try another search or category.';
  }

  chips.forEach(function (chip) {
    chip.addEventListener('click', function () { category = chip.dataset.category; update(); });
  });
  if (search) search.addEventListener('input', update);
  filter.hidden = false;
  update();
});
