(function () {
  "use strict";

  var chipGroup = document.querySelector(".chips");
  if (!chipGroup) {
    return;
  }
  var chips = chipGroup.querySelectorAll(".chip");
  var items = document.querySelectorAll(".templates > li");

  function select(cat) {
    chips.forEach(function (chip) {
      chip.setAttribute("aria-pressed", String(chip.dataset.cat === cat));
    });
    items.forEach(function (item) {
      var itemCat = item.dataset.cat;
      var show =
        itemCat === "*" ||
        (cat === "recomendacoes" ? item.hasAttribute("data-recommended") : itemCat === cat);
      item.hidden = !show;
    });
  }

  chips.forEach(function (chip) {
    chip.addEventListener("click", function () {
      select(chip.dataset.cat);
    });
  });

  chipGroup.hidden = false;
  select("recomendacoes");
})();
