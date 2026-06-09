document.addEventListener("DOMContentLoaded", () => {
  // === КОНСТАНТЫ И СОСТОЯНИЕ ===
  const ORDER_DATA_KEY = "patriot_order_data";
  let appData = null;
  let currentPromoIndex = 0;
  let focusTrapElements = [];
  let lastFocusedElement = null;

  // === КЛАСС ВАЛИДАЦИИ ФОРМ ===
  class FormValidator {
    constructor(formId, successCallback) {
      this.form = document.getElementById(formId);
      this.successCallback = successCallback;
      if (!this.form) return;
      this.init();
    }

    init() {
      const inputs = this.form.querySelectorAll("input, textarea, select");

      inputs.forEach((input) => {
        input.addEventListener("focus", () => {
          this.clearError(input);
        });

        input.addEventListener("blur", () => {
          this.validateField(input);
        });

        let timeout;
        input.addEventListener("input", () => {
          clearTimeout(timeout);
          timeout = setTimeout(() => {
            if (input.classList.contains("touched")) {
              this.validateField(input);
            }
          }, 300);
        });
      });

      this.form.addEventListener("submit", (e) => {
        e.preventDefault();
        inputs.forEach((i) => {
          i.classList.add("touched");
          this.validateField(i);
        });

        const hasErrors = this.form.querySelector(".input-error");

        if (!hasErrors) {
          if (this.successCallback) this.successCallback();
        } else {
          const firstError = this.form.querySelector(".input-error");
          if (firstError)
            firstError.scrollIntoView({ behavior: "smooth", block: "center" });
        }
      });
    }

    validateField(field) {
      const value = field.value.trim();
      let isValid = true;

      if (field.required && !value) {
        isValid = false;
      }

      if (isValid && value) {
        const isNameField =
          field.placeholder.toLowerCase().includes("фио") ||
          field.placeholder.toLowerCase().includes("фамилия") ||
          field.id.toLowerCase().includes("name") ||
          field.id.toLowerCase().includes("имя");

        if (isNameField) {
          const cyrillicRegex = /^[а-яА-ЯёЁ\s]{4,}$/;
          if (!cyrillicRegex.test(value)) {
            isValid = false;
          }
        }
      }

      if (isValid && value) {
        const isPhoneField =
          field.placeholder.toLowerCase().includes("телефон") ||
          field.type === "tel" ||
          field.id.toLowerCase().includes("phone");

        if (isPhoneField) {
          let digitsOnly = value.replace(/\D/g, "");
          if (digitsOnly.length === 11 && /^[78]/.test(digitsOnly)) {
            digitsOnly = digitsOnly.slice(1);
          }
          if (digitsOnly.length < 10) {
            isValid = false;
          }
        }
      }

      if (isValid && field.type === "email" && value) {
        const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
        if (!emailRegex.test(value)) isValid = false;
      }

      if (!isValid) {
        this.showError(field);
      } else {
        this.clearError(field);
      }
      return isValid;
    }

    showError(field) {
      field.classList.add("input-error");
      field.setAttribute("aria-invalid", "true");
      let err = field.nextElementSibling;
      if (!err || !err.classList.contains("error-message")) {
        err = document.createElement("span");
        err.className = "error-message";
        err.setAttribute("role", "alert");
        field.parentNode.insertBefore(err, field.nextSibling);
      }

      if (!field.value.trim())
        err.textContent = "Поле обязательно для заполнения";
      else if (field.placeholder.toLowerCase().includes("фио"))
        err.textContent = "Минимум 4 буквы русского алфавита";
      else if (field.type === "email")
        err.textContent = "Некорректный формат Email";
      else if (
        field.placeholder.toLowerCase().includes("телефон") ||
        field.type === "tel"
      )
        err.textContent = "Формат: +7 (000) 000-00-00";
      else err.textContent = "Некорректное значение";
    }

    clearError(field) {
      field.classList.remove("input-error");
      field.removeAttribute("aria-invalid");
      const err = field.nextElementSibling;
      if (err && err.classList.contains("error-message")) {
        err.remove();
      }
    }
  }

  // === ПЕРЕНОС ДАННЫХ (ГЛАВНАЯ -> ИНФО) ===
  function transferOrderDataToInfoPage() {
    const stored = sessionStorage.getItem(ORDER_DATA_KEY);
    if (!stored) return;
    try {
      const data = JSON.parse(stored);
      const infoForm = document.getElementById("infoOrderForm");
      if (infoForm) {
        const nameInput =
          document.getElementById("infoName") ||
          infoForm.querySelector('input[placeholder*="ФИО"]');
        const phoneInput =
          document.getElementById("infoPhone") ||
          infoForm.querySelector('input[placeholder*="телефон"]');
        if (nameInput && data.name) {
          nameInput.value = data.name;
          nameInput.classList.add("touched");
          nameInput.dispatchEvent(new Event("blur"));
        }
        if (phoneInput && data.phone) {
          phoneInput.value = data.phone;
          phoneInput.classList.add("touched");
          phoneInput.dispatchEvent(new Event("blur"));
        }
        sessionStorage.removeItem(ORDER_DATA_KEY);
      }
    } catch (e) {
      console.error("Ошибка переноса данных: ", e);
    }
  }

  // === МОДАЛЬНЫЕ ОКНА (ARIA + FOCUS TRAP) ===
  function openModal(id) {
    const m = document.getElementById(id);
    if (!m) return;
    lastFocusedElement = document.activeElement;
    m.classList.add("open");
    m.setAttribute("aria-hidden", "false");
    m.setAttribute("aria-modal", "true");
    document.body.style.overflow = "hidden";
    focusTrapElements = Array.from(
      m.querySelectorAll(
        "button, [href], input, select, textarea, [tabindex]:not([tabindex='-1'])",
      ),
    );
    if (focusTrapElements.length > 0) {
      setTimeout(() => focusTrapElements[0].focus(), 50);
    }
    if (id === "modal-promo") {
      updatePromoModalContent();
    }
  }

  function closeModal(id) {
    const m = document.getElementById(id);
    if (!m) return;
    m.classList.remove("open");
    m.setAttribute("aria-hidden", "true");
    document.body.style.overflow = "";
    if (lastFocusedElement) lastFocusedElement.focus();
  }

  window.openModal = openModal;
  window.closeModal = closeModal;

  document.querySelectorAll(".modal").forEach((m) => {
    m.addEventListener("click", (e) => {
      if (e.target === m) closeModal(m.id);
    });
    const closeBtn = m.querySelector(".modal__close");
    if (closeBtn) {
      closeBtn.addEventListener("click", () => closeModal(m.id));
    }
  });

  document.querySelectorAll("[data-modal-target]").forEach((btn) => {
    btn.addEventListener("click", () => {
      openModal(btn.dataset.modalTarget);
    });
  });

  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape") {
      document.querySelectorAll(".modal.open").forEach((m) => closeModal(m.id));
    }
  });

  // === ОКНО УСПЕХА ===
  function showSuccessModal() {
    document
      .querySelectorAll(".modal.open")
      .forEach((m) => m.classList.remove("open"));
    const successModal = document.getElementById("modal-success");
    if (successModal) {
      successModal.classList.add("open");
      document.body.style.overflow = "hidden";
      setTimeout(() => {
        closeModal("modal-success");
      }, 3000);
    }
  }

  // === ОБНОВЛЕНИЕ СОДЕРЖИМОГО МОДАЛЬНОГО ОКНА АКЦИЙ ===
  function updatePromoModalContent() {
    if (!appData || !appData.promotions || appData.promotions.length === 0)
      return;
    const promo = appData.promotions[currentPromoIndex];
    if (!promo) return;
    const titleEl = document.querySelector(".promo-modal__title");
    const imageWrapper = document.querySelector(".promo-modal__image-wrapper");
    const detailsEl = document.querySelector(".promo-modal__details");

    if (titleEl) titleEl.textContent = promo.title || "Акция";

    if (imageWrapper) {
      let img = imageWrapper.querySelector("img");
      if (!img) {
        img = document.createElement("img");
        img.className = "promo-modal__image";
        img.alt = promo.title || "Акция";
        imageWrapper.appendChild(img);
      }
      img.src =
        promo.image || "https://placehold.co/800x320?text=Изображение+акции";
    }

    if (detailsEl) {
      detailsEl.innerHTML = promo.description || "Описание отсутствует";
    }
  }

  // === НАВИГАЦИЯ В МОДАЛЬНОМ ОКНЕ АКЦИЙ ===
  function setupPromoModalNav() {
    const prevBtn = document.querySelector(".promo-modal__btn--prev");
    const nextBtn = document.querySelector(".promo-modal__btn--next");
    if (prevBtn) {
      prevBtn.addEventListener("click", () => {
        if (!appData || !appData.promotions) return;
        currentPromoIndex =
          (currentPromoIndex - 1 + appData.promotions.length) %
          appData.promotions.length;
        updatePromoModalContent();
      });
    }
    if (nextBtn) {
      nextBtn.addEventListener("click", () => {
        if (!appData || !appData.promotions) return;
        currentPromoIndex = (currentPromoIndex + 1) % appData.promotions.length;
        updatePromoModalContent();
      });
    }
  }

  // === ДАННЫЕ ===
  function loadAppData() {
    return new Promise((resolve) => {
      fetch("products.json")
        .then((res) => res.json())
        .then((data) => {
          appData = fixDataKeys(data);
          resolve();
        })
        .catch((err) => {
          console.error("Ошибка загрузки products.json:", err);
          resolve();
        });
    });
  }

  function fixDataKeys(obj) {
    if (typeof obj !== "object" || obj === null) return obj;
    if (Array.isArray(obj)) return obj.map((item) => fixDataKeys(item));
    const newObj = {};
    for (let key in obj) {
      newObj[key.trim()] = fixDataKeys(obj[key]);
    }
    return newObj;
  }

  // === РЕНДЕРИНГ ===
  function renderAll() {
    if (!appData) return;
    renderCategories();
    renderSlider();
    renderTicker();
  }

  function renderCategories() {
    const grid = document.getElementById("categoriesGrid");
    if (!grid) return;

    grid.innerHTML = appData.categories
      .map((cat, index) => {
        const isLast = index === appData.categories.length - 1;
        return `<div class="category-card ${isLast ? "category-card--wide" : ""}" data-id="${cat.id}">
                <img src="${cat.image || "https://placehold.co/400x300?text=Нет+фото"}" class="category-card__image" alt="${cat.name}">
                <div class="category-card__overlay">
                  <span class="category-card__name">${cat.name}</span>
                </div>
              </div>`;
      })
      .join("");

    grid.querySelectorAll(".category-card").forEach((card) => {
      card.addEventListener("click", () => {
        openCategoryModal(card.dataset.id);
      });
    });

    // Изначально показываем только 3 карточки
    grid.classList.add("categories__grid--collapsed");

    const toggleBtn = document.getElementById("toggleCategories");
    if (toggleBtn) {
      toggleBtn.addEventListener("click", () => {
        const isCollapsed = grid.classList.contains(
          "categories__grid--collapsed",
        );

        if (isCollapsed) {
          // Раскрываем — показываем все
          grid.classList.remove("categories__grid--collapsed");
        } else {
          // Сворачиваем — оставляем 3
          grid.classList.add("categories__grid--collapsed");

          // При сворачивании плавный скролл к секции
          const categoriesSection = document.querySelector(
            ".categories-section",
          );
          if (categoriesSection) {
            setTimeout(() => {
              categoriesSection.scrollIntoView({
                behavior: "smooth",
                block: "start",
              });
            }, 100);
          }
        }
        toggleBtn.classList.toggle("active");
      });
    }
  }

  function renderSlider() {
    const track = document.getElementById("promoTrack");
    const dotsContainer = document.getElementById("sliderDots");
    const modalTrack = document.getElementById("promoModalTrack");
    if (!track) return;
    const promos = (appData.promotions || []).map((p) => ({
      id: p.id.trim(),
      title: p.title.trim(),
      image:
        p.image.trim() || "https://placehold.co/800x320?text=Изображение+акции",
    }));
    track.innerHTML = promos
      .map(
        (p, i) => `
        <div class="slider__slide ${i === currentPromoIndex ? "active" : ""}" data-id="${p.id}">
          <img src="${p.image}" alt="${p.title}" style="width: 100%; height: 100%; object-fit: cover;">
        </div>`,
      )
      .join("");

    if (modalTrack) {
      modalTrack.innerHTML = promos
        .map(
          (p, i) => `
          <div class="promo__modal-slide ${i === currentPromoIndex ? "active" : ""}" data-id="${p.id}">
            <img src="${p.image}" alt="${p.title}" style="width: 100%; display: block;">
          </div>`,
        )
        .join("");
    }

    if (dotsContainer) {
      dotsContainer.innerHTML = promos
        .map(
          (_, i) =>
            `<div class="slider__dot ${i === currentPromoIndex ? "active" : ""}" data-index="${i}"></div>`,
        )
        .join("");
    }

    const slides = Array.from(track.children);
    const dots = dotsContainer ? Array.from(dotsContainer.children) : [];
    const modalSlides = modalTrack ? Array.from(modalTrack.children) : [];

    const update = () => {
      slides.forEach((s, i) =>
        s.classList.toggle("active", i === currentPromoIndex),
      );
      dots.forEach((d, i) =>
        d.classList.toggle("active", i === currentPromoIndex),
      );
      modalSlides.forEach((s, i) =>
        s.classList.toggle("active", i === currentPromoIndex),
      );
    };

    const next = () => {
      currentPromoIndex = (currentPromoIndex + 1) % slides.length;
      update();
    };
    const prev = () => {
      currentPromoIndex =
        (currentPromoIndex - 1 + slides.length) % slides.length;
      update();
    };

    const btnNext = document.querySelector(".slider__btn--next");
    const btnPrev = document.querySelector(".slider__btn--prev");

    if (btnNext) {
      const newNext = btnNext.cloneNode(true);
      btnNext.replaceWith(newNext);
      newNext.addEventListener("click", next);
    }
    if (btnPrev) {
      const newPrev = btnPrev.cloneNode(true);
      btnPrev.replaceWith(newPrev);
      newPrev.addEventListener("click", prev);
    }

    dots.forEach((d) =>
      d.addEventListener("click", () => {
        currentPromoIndex = parseInt(d.dataset.index);
        update();
      }),
    );

    track.querySelectorAll(".slider__slide").forEach((slide) => {
      slide.addEventListener("click", () => {
        currentPromoIndex = slides.indexOf(slide);
        update();
        openModal("modal-promo");
      });
    });
  }

  let tickerResizeObserver = null;
  function updateTickerAnimationSpeed() {
    const track = document.getElementById("tickerTrack");
    if (!track) return;
    const halfWidth = track.scrollWidth / 2;
    if (halfWidth <= 0) return;

    const pxPerSecond =
      window.innerWidth <= 400
        ? 35
        : window.innerWidth <= 600
          ? 45
          : window.innerWidth <= 937
            ? 55
            : 65;
    track.style.animationDuration = `${halfWidth / pxPerSecond}s`;
  }

  function initTickerAnimation() {
    const track = document.getElementById("tickerTrack");
    if (!track) return;
    updateTickerAnimationSpeed();

    track.querySelectorAll("img").forEach((img) => {
      if (!img.complete) {
        img.addEventListener("load", updateTickerAnimationSpeed, {
          once: true,
        });
      }
    });

    if (tickerResizeObserver) {
      tickerResizeObserver.disconnect();
    } else if (typeof ResizeObserver !== "undefined") {
      tickerResizeObserver = new ResizeObserver(updateTickerAnimationSpeed);
    }

    if (tickerResizeObserver) {
      tickerResizeObserver.observe(track);
    }

    if (!track.dataset.tickerResizeBound) {
      track.dataset.tickerResizeBound = "1";
      window.addEventListener("resize", updateTickerAnimationSpeed);
    }
  }

  let paymentIconsMediaQuery = null;
  let paymentIconsResizeObserver = null;
  function updatePaymentIconsAnimationSpeed() {
    const track = document.getElementById("paymentIconsTrack");
    if (!track || !track.dataset.duplicated) return;
    const halfWidth = track.scrollWidth / 2;
    if (halfWidth <= 0) return;

    const pxPerSecond =
      window.innerWidth <= 400
        ? 40
        : window.innerWidth <= 600
          ? 48
          : window.innerWidth <= 937
            ? 55
            : 65;
    track.style.animationDuration = `${halfWidth / pxPerSecond}s`;
  }

  function initPaymentIcons() {
    const track = document.getElementById("paymentIconsTrack");
    const wrapper = track?.closest(".payment-icons-wrapper");
    if (!track || !wrapper) return;
    if (!track.dataset.originalHtml) {
      track.dataset.originalHtml = track.innerHTML.trim();
    }

    const MARQUEE_BP = "(max-width: 937px)";

    const applyMode = () => {
      const marquee = window.matchMedia(MARQUEE_BP).matches;
      if (marquee) {
        if (!track.dataset.duplicated) {
          track.innerHTML =
            track.dataset.originalHtml + track.dataset.originalHtml;
          track.dataset.duplicated = "1";
        }
        wrapper.classList.add("payment-icons-wrapper--marquee");
        track.querySelectorAll("img").forEach((img) => {
          if (!img.complete) {
            img.addEventListener("load", updatePaymentIconsAnimationSpeed, {
              once: true,
            });
          }
        });
        requestAnimationFrame(updatePaymentIconsAnimationSpeed);
      } else {
        track.innerHTML = track.dataset.originalHtml;
        delete track.dataset.duplicated;
        track.style.animationDuration = "";
        wrapper.classList.remove("payment-icons-wrapper--marquee");
      }
    };

    applyMode();

    if (!wrapper.dataset.paymentIconsBound) {
      wrapper.dataset.paymentIconsBound = "1";
      paymentIconsMediaQuery = window.matchMedia(MARQUEE_BP);
      paymentIconsMediaQuery.addEventListener("change", applyMode);
      window.addEventListener("resize", updatePaymentIconsAnimationSpeed);

      if (typeof ResizeObserver !== "undefined") {
        paymentIconsResizeObserver = new ResizeObserver(
          updatePaymentIconsAnimationSpeed,
        );
        paymentIconsResizeObserver.observe(track);
      }
    }
  }

  function renderTicker() {
    const track = document.getElementById("tickerTrack");
    if (!track) return;
    const popular = appData.categories.flatMap((c) =>
      c.products.filter((p) => p.isPopular === true),
    );
    const items =
      popular.length > 0
        ? popular
        : appData.categories.flatMap((c) => c.products).slice(0, 5);
    const cardsHTML = items
      .map(
        (p) =>
          `<div class="card">
            <div class="card__image-wrapper">
              ${p.image ? `<img src="${p.image}" alt="${p.name}" onerror="this.parentElement.innerHTML='Изображение недоступно';">` : "<span>Нет фото</span>"}
            </div>
            <div class="card__body">
              <h3 class="card__title">${p.name}</h3>
              ${p.price ? `<div class="card__price-block">от ${p.price.toLocaleString("ru-RU")} ₽</div>` : ""}
            </div>
          </div>`,
      )
      .join("");
    track.innerHTML = cardsHTML + cardsHTML;
    requestAnimationFrame(initTickerAnimation);
  }

  // === КАТАЛОГ (МОДАЛКА) ===
  function openCategoryModal(activeId) {
    const modal = document.getElementById("modal-category");
    const nav = document.getElementById("catalogTabsNav");
    const grid = document.getElementById("catalogGrid");
    if (!modal || !nav || !grid) return;

    // Табы и сетка уже находятся в правильных местах в HTML
    // Просто добавляем фильтры, если их ещё нет
    let filtersDiv = document.getElementById("catalogFiltersWrapper");
    if (!filtersDiv) {
      filtersDiv = document.createElement("div");
      filtersDiv.id = "catalogFiltersWrapper";
      filtersDiv.className = "catalog__filters";
      filtersDiv.innerHTML = `
        <select id="filterStock" class="filter-select">
          <option value="all" selected>Наличие не выбрано</option>
          <option value="true">В наличии</option>
          <option value="false">Нет в наличии</option>
        </select>
        <select id="filterService" class="filter-select">
          <option value="all" selected>Обслуживание не выбрано</option>
          <option value="true">Есть</option>
          <option value="false">Нет</option>
        </select>`;
      nav.parentNode.insertBefore(filtersDiv, nav.nextSibling);
    }

    const filterStock = document.getElementById("filterStock");
    const filterService = document.getElementById("filterService");
    if (filterStock) filterStock.value = "all";
    if (filterService) filterService.value = "all";

    // Рендерим табы
    nav.innerHTML = appData.categories
      .map(
        (cat) =>
          `<button class="catalog__tab ${cat.id === activeId ? "active" : ""}" data-id="${cat.id}">${cat.name}</button>`,
      )
      .join("");

    // Кнопка заказа
    let orderBtnWrapper = document.getElementById("catalogOrderBtnWrapper");
    if (!orderBtnWrapper) {
      orderBtnWrapper = document.createElement("div");
      orderBtnWrapper.id = "catalogOrderBtnWrapper";
      orderBtnWrapper.className = "order-detail-btn-wrapper";
      orderBtnWrapper.innerHTML = `<a href="info.html#delivery" class="btn--order-detail">Заказать деталь</a>`;
      grid.parentNode.insertBefore(orderBtnWrapper, grid.nextSibling);
    }

    const renderGrid = (categoryId) => {
      const cat = appData.categories.find((c) => c.id === categoryId);
      if (!cat) return;
      let products = [...cat.products];
      if (filterStock && filterStock.value !== "all")
        products = products.filter(
          (p) => p.inStock.toString() === filterStock.value,
        );
      if (filterService && filterService.value !== "all")
        products = products.filter(
          (p) => p.isService.toString() === filterService.value,
        );

      grid.innerHTML = products.length
        ? products
            .map(
              (p) => `
              <div class="card">
                <div class="card__image-wrapper">
                  ${p.image ? `<img src="${p.image}" alt="${p.name}" onerror="this.parentElement.innerHTML='Изображение недоступно';">` : "<span>Нет фото</span>"}
                </div>
                <div class="card__body">
                  <div class="card__title">${p.name}</div>
                  ${p.description ? `<div class="card__description">${p.description}</div>` : ""}
                  ${p.price ? `<div class="card__price-block">от ${p.price} ₽</div>` : ""}
                </div>
              </div>`,
            )
            .join(" ")
        : '<div style="grid-column: 1/-1; text-align:center; padding:60px 20px; color:#666; font-size:16px;">В данной категории нет товаров по выбранным фильтрам</div>';
    };

    const showEmptyState = () => {
      grid.innerHTML =
        '<div style="grid-column: 1/-1; text-align:center; padding:60px 20px; color:#1A232C; font-size:20px; font-weight: 500;">Выберите категорию</div>';
    };

    if (activeId) {
      renderGrid(activeId);
    } else {
      showEmptyState();
    }

    nav.querySelectorAll(".catalog__tab").forEach((btn) => {
      btn.addEventListener("click", () => {
        nav
          .querySelectorAll(".catalog__tab")
          .forEach((b) => b.classList.remove("active"));
        btn.classList.add("active");
        renderGrid(btn.dataset.id);
      });
    });

    const applyFilters = () => {
      const activeTab = nav.querySelector(".catalog__tab.active");
      if (activeTab) renderGrid(activeTab.dataset.id);
    };
    if (filterStock) filterStock.addEventListener("change", applyFilters);
    if (filterService) filterService.addEventListener("change", applyFilters);

    setupHorizontalScroll(nav);
    openModal("modal-category");
  }

  function setupHorizontalScroll(element) {
    element.addEventListener(
      "wheel",
      (e) => {
        if (e.deltaY !== 0) {
          e.preventDefault();
          element.scrollLeft += e.deltaY;
        }
      },
      { passive: false },
    );
    let isDown = false,
      startX,
      scrollLeft;
    element.addEventListener("mousedown", (e) => {
      isDown = true;
      element.style.cursor = "grabbing";
      startX = e.pageX - element.offsetLeft;
      scrollLeft = element.scrollLeft;
    });
    element.addEventListener("mouseleave", () => {
      isDown = false;
      element.style.cursor = "grab";
    });
    element.addEventListener("mouseup", () => {
      isDown = false;
      element.style.cursor = "grab";
    });
    element.addEventListener("mousemove", (e) => {
      if (!isDown) return;
      e.preventDefault();
      const x = e.pageX - element.offsetLeft;
      element.scrollLeft = scrollLeft - (x - startX) * 1.5;
    });
  }

  // === ПОИСК ДЕТАЛЕЙ В ФОРМЕ ЗАКАЗА (INFO.HTML) ===
  function setupProductSearch() {
    const searchInput = document.getElementById("infoSearch");
    const resultsList = document.getElementById("search-results");
    if (!searchInput || !resultsList) return;
    searchInput.addEventListener("input", function () {
      const query = this.value.trim().toLowerCase();
      resultsList.innerHTML = "";

      if (query.length < 2) {
        resultsList.classList.remove("active");
        return;
      }

      if (!appData || !appData.categories) return;

      const allProducts = appData.categories.flatMap((cat) => cat.products);
      const matches = allProducts.filter(
        (p) => p.name && p.name.toLowerCase().includes(query),
      );

      if (matches.length > 0) {
        const limitedMatches = matches.slice(0, 10);

        limitedMatches.forEach((product) => {
          const li = document.createElement("li");
          li.textContent = product.name;

          li.addEventListener("click", () => {
            searchInput.value = product.name;
            resultsList.classList.remove("active");
            resultsList.innerHTML = "";
          });

          resultsList.appendChild(li);
        });

        resultsList.classList.add("active");
      } else {
        const li = document.createElement("li");
        li.textContent = "Ничего не найдено";
        li.style.color = "#888";
        li.style.cursor = "default";
        resultsList.appendChild(li);
        resultsList.classList.add("active");
      }
    });

    document.addEventListener("click", (e) => {
      if (!searchInput.contains(e.target) && !resultsList.contains(e.target)) {
        resultsList.classList.remove("active");
      }
    });
  }

  // === ПАРАЛЛАКС ФОНА ===
  function initMouseParallax() {
    if (window.matchMedia("(pointer: coarse)").matches) return;
    let rafId = null;
    const sensitivity = 0.03;
    document.addEventListener("mousemove", (e) => {
      if (rafId) return;

      rafId = requestAnimationFrame(() => {
        const x = (e.clientX - window.innerWidth / 2) * sensitivity;
        const y = (e.clientY - window.innerHeight / 2) * sensitivity;

        document.body.style.setProperty("--bg-x", `${x}px`);
        document.body.style.setProperty("--bg-y", `${y}px`);

        rafId = null;
      });
    });
  }

  // === ОСНОВНОЙ НАСТРОЙЩИК СОБЫТИЙ ===
  function setupEventListeners() {
    // 1. Перенос данных с главной на info
    transferOrderDataToInfoPage();

    // 2. Бургер-меню
    const burger = document.querySelector(".burger");
    const nav = document.querySelector(".nav");
    if (burger && nav) {
      burger.addEventListener("click", () => {
        const expanded = burger.getAttribute("aria-expanded") === "true";
        burger.setAttribute("aria-expanded", !expanded);
        nav.classList.toggle("active");
      });
      nav.querySelectorAll("a").forEach((link) => {
        link.addEventListener("click", () => {
          if (nav.classList.contains("active")) {
            nav.classList.remove("active");
            burger.setAttribute("aria-expanded", "false");
          }
        });
      });
    }

    // 3. Кнопка наверх
    const scrollTopBtn = document.getElementById("scrollTopBtn");
    if (scrollTopBtn) {
      window.addEventListener("scroll", () => {
        if (window.scrollY > 300) scrollTopBtn.classList.add("visible");
        else scrollTopBtn.classList.remove("visible");
      });
      scrollTopBtn.addEventListener("click", () =>
        window.scrollTo({ top: 0, behavior: "smooth" }),
      );
    }

    // 4. Валидация и обработка формы заказа (Главная -> Info)
    const orderForm = document.getElementById("orderForm");
    if (orderForm) {
      new FormValidator("orderForm", () => {
        const nameInput = document.getElementById("orderName");
        const phoneInput = document.getElementById("orderPhone");
        if (!nameInput || !phoneInput) return;

        const name = nameInput.value.trim();
        const phone = phoneInput.value.trim();

        sessionStorage.setItem(ORDER_DATA_KEY, JSON.stringify({ name, phone }));
        window.location.href = "info.html#delivery";
      });
    }

    // 5. Валидация и обработка формы на Info
    const infoOrderForm = document.getElementById("infoOrderForm");
    if (infoOrderForm) {
      new FormValidator("infoOrderForm", () => {
        showSuccessModal();
        infoOrderForm.reset();
      });
    }

    // 6. Валидация и обработка формы в модальном окне СТО
    const stoForm =
      document.querySelector(".sto-form") || document.getElementById("stoForm");
    if (stoForm) {
      if (!stoForm.id) stoForm.id = "stoForm";

      new FormValidator("stoForm", () => {
        showSuccessModal();
        stoForm.reset();
        closeModal("modal-sto");
      });
    }

    // 7. Универсальные формы
    document.querySelectorAll("form").forEach((form) => {
      if (["orderForm", "infoOrderForm", "stoForm"].includes(form.id)) return;

      form.addEventListener("submit", (e) => {
        e.preventDefault();
        const btn = form.querySelector('button[type="submit"]');
        if (btn) {
          const originalText = btn.innerText;
          btn.innerText = "Отправка...";
          btn.disabled = true;
          setTimeout(() => {
            btn.innerText = originalText;
            btn.disabled = false;
            form.reset();
            showSuccessModal();
            const parentModal = form.closest(".modal");
            if (parentModal) parentModal.classList.remove("open");
          }, 600);
        }
      });
    });

    // 8. Табы на Info
    const infoTabsNav = document.querySelector(".info-tabs-section .tabs__nav");
    if (infoTabsNav) {
      infoTabsNav.addEventListener("click", (e) => {
        const btn = e.target.closest(".tab-btn");
        if (!btn) return;
        const tabId = btn.dataset.tab;
        infoTabsNav
          .querySelectorAll(".tab-btn")
          .forEach((b) => b.classList.remove("active"));
        btn.classList.add("active");
        document
          .querySelectorAll(".tab-pane")
          .forEach((p) => p.classList.remove("active"));
        const pane = document.getElementById(tabId);
        if (pane) pane.classList.add("active");
        history.pushState(null, "", `#${tabId}`);
      });

      const hash = window.location.hash.replace("#", "");
      if (hash) {
        const btn = infoTabsNav.querySelector(`[data-tab="${hash}"]`);
        if (btn) {
          btn.click();
          setTimeout(
            () =>
              document
                .getElementById(hash)
                ?.scrollIntoView({ behavior: "smooth", block: "start" }),
            100,
          );
        }
      }
    }

    // 9. Кнопка "Выбрать деталь" в Hero
    const btnSelectPart = document.querySelector(
      '.hero__actions .btn--white, a.btn--white[href="#categories"]',
    );
    if (btnSelectPart) {
      btnSelectPart.addEventListener("click", (e) => {
        e.preventDefault();
        openCategoryModal(null);
      });
    }

    // 10. Навигация в модальном окне акций
    setupPromoModalNav();
    initPaymentIcons();
  }

  // === ИНИЦИАЛИЗАЦИЯ ===
  function init() {
    const isInfoPage = window.location.pathname.includes("info.html");
    loadAppData().then(() => {
      setupEventListeners();
      setupProductSearch();
      initMouseParallax();
      if (!isInfoPage) renderAll();
    });
  }
  init();
});
