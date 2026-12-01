let culinaryPlaces = [];

const culinaryGrid = document.getElementById("culinary-grid");
const culinarySearch = document.getElementById("culinary-search");
const culinaryCount = document.getElementById("culinary-count");
const culinaryEmpty = document.getElementById("culinary-empty");
const culinaryFilters = document.querySelectorAll(".culinary-filter");
const mobileFilterToggle = document.getElementById("mobile-filter-toggle");
const mobileFilterMenu = document.getElementById("mobile-filter-menu");
const activeCulinaryCategories = new Set();

const setMobileFilterMenuOpen = (open) => {
  mobileFilterMenu.classList.toggle("hidden", !open);
  mobileFilterToggle.setAttribute("aria-expanded", String(open));
};

const renderCulinaryCard = (place, index) => {
  const category = escapeHtml(place.sub_category || "Kuliner");
  const name = escapeHtml(place.name);
  const address = escapeHtml(place.address);
  const description = escapeHtml(place.description);
  const ticketPrice = escapeHtml(place.ticket_price || "");
  const hours = escapeHtml(hoursSummary(place));

  return `
  <article class="group flex flex-col overflow-hidden rounded-2xl border bg-white shadow-md transition duration-300 hover:-translate-y-1 hover:shadow-xl" data-category="${category}">
    <div class="relative aspect-[16/10] overflow-hidden bg-green-950 sm:aspect-[4/3]">
      ${imgTag(place, "size-full object-cover transition-transform duration-500 group-hover:scale-105", "Hidangan " + place.name)}
      <span class="absolute top-3 left-3 bg-amber-50 px-3 py-1 text-xs font-bold tracking-wide text-green-950">${category}</span>
    </div>
    <div class="flex flex-1 flex-col p-4 sm:p-5">
      <p class="text-xs font-bold tracking-widest text-red-900 uppercase">${String(index + 1).padStart(2, "0")} / Kuliner Medan</p>
      <h3 class="mt-2 font-display text-xl font-bold leading-tight text-green-950 sm:text-2xl">${name}</h3>
      <p class="mt-2 text-sm text-stone-600">${address}</p>
      <p class="mt-4 flex-1 text-sm leading-relaxed text-stone-700">${description}</p>
      <div class="mt-5 flex flex-wrap justify-between gap-x-4 gap-y-2 text-xs font-semibold text-stone-600">
        <span>${ticketPrice}</span><span>${hours}</span>
      </div>
      <div class="mt-5 flex flex-wrap items-center gap-x-5 gap-y-3">
        <button type="button" data-detail-id="${escapeHtml(place.id)}" class="min-h-11 cursor-pointer rounded-lg bg-[#1b3e2b] px-4 py-2 text-sm font-medium text-white transition hover:bg-[#122b1e]">Lihat Detail</button>
        <a href="https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(place.name + " " + place.address)}" target="_blank" rel="noopener noreferrer" class="inline-flex min-h-11 w-fit items-center gap-2 border-b border-green-950 pb-1 text-sm font-bold text-green-950 transition-colors hover:text-red-900">Lihat di Google Maps <span aria-hidden="true">↗</span></a>
      </div>
    </div>
  </article>`;
};

const updateCulinaryList = () => {
  const query = culinarySearch.value.trim().toLocaleLowerCase("id");
  const matches = culinaryPlaces.filter((place) => {
    const matchesCategory =
      activeCulinaryCategories.size === 0 ||
      activeCulinaryCategories.has(place.sub_category);
    const searchableText =
      `${place.name} ${place.address} ${place.description}`.toLocaleLowerCase(
        "id",
      );
    return matchesCategory && searchableText.includes(query);
  });

  culinaryGrid.innerHTML = matches
    .map((place) => renderCulinaryCard(place, culinaryPlaces.indexOf(place)))
    .join("");
  culinaryCount.textContent = `${matches.length} dari ${culinaryPlaces.length} kuliner`;
  culinaryEmpty.classList.toggle("hidden", matches.length > 0);
  culinaryGrid.classList.toggle("hidden", matches.length === 0);
};

culinaryFilters.forEach((button) => {
  button.addEventListener("click", () => {
    const category = button.dataset.category;
    if (category === "Semua") {
      activeCulinaryCategories.clear();
    } else if (activeCulinaryCategories.has(category)) {
      activeCulinaryCategories.delete(category);
    } else {
      activeCulinaryCategories.add(category);
    }

    const allCategoriesSelected = activeCulinaryCategories.size === 0;
    culinaryFilters.forEach((filter) => {
      const active =
        filter.dataset.category === "Semua"
          ? allCategoriesSelected
          : activeCulinaryCategories.has(filter.dataset.category);
      filter.setAttribute("aria-pressed", String(active));
      filter.classList.toggle("active", active);
      filter.classList.toggle("bg-[#1b3e2b]", active);
      filter.classList.toggle("text-white", active);
      filter.classList.toggle("bg-gray-100", !active);
      filter.classList.toggle("text-gray-700", !active);
      filter.classList.toggle("hover:bg-gray-200", !active);
    });
    const activeLabel = allCategoriesSelected
      ? "Semua"
      : [...activeCulinaryCategories].join(", ");
    mobileFilterToggle.setAttribute(
      "aria-label",
      `Filter kategori, aktif: ${activeLabel}`,
    );
    if (
      category === "Semua" ||
      !mobileFilterMenu.contains(button)
    ) {
      setMobileFilterMenuOpen(false);
    }
    updateCulinaryList();
  });
});

mobileFilterToggle.addEventListener("click", () => {
  const isOpen = mobileFilterToggle.getAttribute("aria-expanded") === "true";
  setMobileFilterMenuOpen(!isOpen);
});

document.addEventListener("click", (event) => {
  if (
    !mobileFilterMenu.contains(event.target) &&
    !mobileFilterToggle.contains(event.target)
  ) {
    setMobileFilterMenuOpen(false);
  }
});

document.addEventListener("keydown", (event) => {
  if (
    event.key === "Escape" &&
    mobileFilterToggle.getAttribute("aria-expanded") === "true"
  ) {
    setMobileFilterMenuOpen(false);
    mobileFilterToggle.focus();
  }
});

culinarySearch.addEventListener("input", updateCulinaryList);

apiGet("/destinations?category_id=4")
  .then((rows) => {
    culinaryPlaces = rows;
    updateCulinaryList();
  })
  .catch((err) => {
    console.error(err);
    culinaryCount.textContent = "Data kuliner gagal dimuat.";
  });
