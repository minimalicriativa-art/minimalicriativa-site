(async () => {
  "use strict";
  const products = await (window.MINIMALI_PRODUCTS_READY ??
    Promise.resolve(window.MINIMALI_PRODUCTS));
  const $ = (selector, root = document) => root.querySelector(selector);
  const $$ = (selector, root = document) => [
    ...root.querySelectorAll(selector),
  ];
  const money = (value) =>
    new Intl.NumberFormat("pt-BR", {
      style: "currency",
      currency: "BRL",
    }).format(value);
  const escape = (value) =>
    String(value).replace(
      /[&<>"']/g,
      (char) =>
        ({
          "&": "&amp;",
          "<": "&lt;",
          ">": "&gt;",
          '"': "&quot;",
          "'": "&#39;",
        })[char],
    );
  const icon = (name) =>
    `<svg aria-hidden="true"><use href="#i-${name}"/></svg>`;
  const findProduct = (id) => products.find((product) => product.id === id);
  const read = (key, fallback) => {
    try {
      return JSON.parse(localStorage.getItem(key)) ?? fallback;
    } catch {
      return fallback;
    }
  };
  const savedCart = read("minimali.cart.v1", []);
  const savedFavorites = read("minimali.favorites.v1", []);
  const cart = Array.isArray(savedCart)
    ? savedCart
        .filter(
          (item) =>
            item &&
            findProduct(item.id) &&
            Number.isInteger(item.quantity) &&
            item.quantity > 0 &&
            item.quantity <= 99 &&
            typeof item.note === "string",
        )
        .slice(0, 100)
        .map((item) => ({
          id: item.id,
          quantity: item.quantity,
          note: item.note.slice(0, 300),
        }))
    : [];
  const favorites = new Set(
    Array.isArray(savedFavorites)
      ? savedFavorites.filter((id) => findProduct(id))
      : [],
  );
  const categoryNames = {
    all: "Todos os produtos",
    topos: "Topos de bolo",
    canecas: "Canecas",
    papelaria: "Papelaria",
    impressos: "Impressos",
    lembrancinhas: "Lembrancinhas",
  };
  // Categorias com página própria no menu; as demais abrem o catálogo filtrado.
  const categoryPages = new Set(["lembrancinhas", "canecas", "impressos"]);
  const categoryUrl = (category) =>
    categoryPages.has(category)
      ? category
      : `produtos?categoria=${encodeURIComponent(category)}`;
  const productUrl = (product) =>
    `produto?id=${encodeURIComponent(product.id)}`;
  const WHATSAPP_NUMBER = "5585996853848";
  const whatsappUrl = (message) =>
    `https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent(message)}`;

  const main = $("#conteudo");
  const page = main?.dataset.page || "";
  const fixedCategory = main?.dataset.fixedCategory || "";
  const params = new URLSearchParams(location.search);
  const hasCatalog = !!$("#product-grid");
  const state = {
    category:
      fixedCategory ||
      (categoryNames[params.get("categoria")] ? params.get("categoria") : "all"),
    selection: params.get("favoritos") === "1" ? "favorites" : "all",
    formats: new Set(["physical", "digital"]),
    maxPrice: null,
    query: (params.get("busca") || "").slice(0, 100),
    sort: "default",
  };
  // Teto do filtro de preço: o maior preço do catálogo, arredondado para cima.
  const priceCeiling = Math.max(
    10,
    Math.ceil(Math.max(0, ...products.map((p) => p.price)) / 5) * 5,
  );
  const formatOf = (product) => (product.digital ? "digital" : "physical");
  let activeProduct = null;
  let detailQuantity = 1;
  let toastTimer;
  let storageWarningShown = false;
  let lastDialogTrigger = null;
  let searchTimer;
  const mobileMenu = $(".mobile-menu");
  const mainNav = $("#main-nav");
  const normalize = (text) =>
    text
      .normalize("NFD")
      .replace(/[̀-ͯ]/g, "")
      .toLowerCase();
  const placeholderStyle = (product) =>
    `--placeholder-color:${product.placeholderColor}`;
  const reducedMotion = () =>
    window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
  // Mídias na ordem da pasta (01 é a capa). Fotos em .webp; vídeos em .mp4,
  // com .webm (mais leve) e o pôster -poster.webp ao lado.
  const mediaList = (product) =>
    (product.media || []).map((src) => {
      if (!/\.mp4$/i.test(src)) return { type: "image", src, still: src };
      const base = src.replace(/\.mp4$/i, "");
      return { type: "video", src, webm: `${base}.webm`, still: `${base}-poster.webp` };
    });
  const thumbnailOf = (product) => mediaList(product)[0]?.still || "";
  const videoHtml = (item, className, alt = "", autoplay = true) =>
    `<video class="${className}" muted loop playsinline preload="none" poster="${escape(item.still)}" ${autoplay ? "data-autoplay" : ""} aria-label="${escape(alt)}"><source src="${escape(item.webm)}" type="video/webm"><source src="${escape(item.src)}" type="video/mp4"></video>`;
  const mediaHtml = (item, className, alt = "", eager = false) =>
    item.type === "video"
      ? videoHtml(item, className, alt)
      : `<img class="${className}" src="${escape(item.src)}" alt="${escape(alt)}" ${eager ? 'fetchpriority="high"' : 'loading="lazy"'} decoding="async">`;
  const stillHtml = (item, className) =>
    `<img class="${className}" src="${escape(item.still)}" alt="" loading="lazy" decoding="async">`;
  const digitalTag = (product, className = "digital-tag") =>
    product.digital
      ? `<span class="${className}">${icon("download")} Arquivo digital</span>`
      : "";
  const placeholderHtml = (product, className, attrs = "") =>
    `<span class="${className} image-placeholder" style="${placeholderStyle(product)}" ${attrs}><span class="placeholder-label">PLACEHOLDER</span></span>`;
  // Vídeos só tocam enquanto aparecem na tela, como um GIF leve.
  const videoObserver =
    "IntersectionObserver" in window
      ? new IntersectionObserver((entries) => {
          entries.forEach(({ target, isIntersecting }) => {
            if (isIntersecting && !reducedMotion())
              target.play().catch(() => {});
            else target.pause();
          });
        })
      : null;
  function watchVideos(root) {
    root.querySelectorAll("video[data-autoplay]").forEach((video) => {
      if (videoObserver) videoObserver.observe(video);
      else if (!reducedMotion()) video.play().catch(() => {});
    });
  }

  function setMobileMenu(open) {
    if (!mobileMenu || !mainNav) return;
    mainNav.classList.toggle("is-open", open);
    mobileMenu.setAttribute("aria-expanded", String(open));
    mobileMenu.setAttribute("aria-label", open ? "Fechar menu" : "Abrir menu");
  }

  function toast(message) {
    $("#toast").textContent = message;
    $("#toast").classList.add("visible");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(
      () => $("#toast").classList.remove("visible"),
      3200,
    );
  }

  function persist() {
    try {
      localStorage.setItem("minimali.cart.v1", JSON.stringify(cart));
      localStorage.setItem(
        "minimali.favorites.v1",
        JSON.stringify([...favorites]),
      );
    } catch {
      if (!storageWarningShown) {
        storageWarningShown = true;
        toast(
          "Seu navegador não permitiu salvar. A seleção fica disponível nesta visita.",
        );
      }
    }
  }

  const favoriteButton = (product, className = "favorite-toggle") =>
    `<button class="${className}" data-favorite="${product.id}" aria-label="${favorites.has(product.id) ? "Remover" : "Adicionar"} ${escape(product.name)} ${favorites.has(product.id) ? "dos" : "aos"} favoritos" aria-pressed="${favorites.has(product.id)}">${icon("heart")}</button>`;

  function cardHtml(product) {
    const media = mediaList(product);
    const url = productUrl(product);
    // Capa: sempre a 01. Ao passar o mouse: o vídeo (se houver) ou a 02.
    const hover = media.find((item) => item.type === "video") || media[1];
    return `<article class="product-card">
      <a class="product-picture" href="${url}" aria-label="Ver ${escape(product.name)}"${hover ? ` data-hover-index="${media.indexOf(hover)}" data-product-id="${escape(product.id)}"` : ""}>${media.length ? stillHtml(media[0], "product-media") : placeholderHtml(product, "")}${digitalTag(product)}</a>
      ${product.badge ? `<span class="product-badge ${product.isNew ? "new" : ""}">${escape(product.badge)}</span>` : ""}
      ${favoriteButton(product)}
      <div class="product-info"><p class="product-label">${escape(product.label)}</p><h3 class="product-title"><a href="${url}">${escape(product.name)}</a></h3><div class="product-price-row"><span class="product-price"><small>A PARTIR DE</small>${money(product.price)}</span><a class="quick-add" href="${url}" aria-label="Personalizar ${escape(product.name)}">${icon("plus")}</a></div></div>
    </article>`;
  }

  // Prévia no card ao passar o mouse: alguns segundos do vídeo (ou a foto 02)
  // e depois volta para a capa. Só baixa a mídia quando o mouse chega.
  const HOVER_VIDEO_MS = 5000;
  function startHover(picture) {
    const product = findProduct(picture.dataset.productId);
    const item = product && mediaList(product)[Number(picture.dataset.hoverIndex)];
    if (!item) return;
    let layer = picture.querySelector(".product-hover");
    if (!layer) {
      picture.firstElementChild.insertAdjacentHTML(
        "afterend",
        item.type === "video"
          ? videoHtml(item, "product-hover", "", false)
          : `<img class="product-hover" src="${escape(item.src)}" alt="" decoding="async">`,
      );
      layer = picture.querySelector(".product-hover");
    }
    picture.classList.add("is-hovering");
    clearTimeout(picture.hoverTimer);
    if (layer.tagName !== "VIDEO") return;
    layer.loop = false;
    layer.currentTime = 0;
    if (!reducedMotion()) layer.play().catch(() => {});
    picture.hoverTimer = setTimeout(() => stopHover(picture), HOVER_VIDEO_MS);
  }
  function stopHover(picture) {
    clearTimeout(picture.hoverTimer);
    picture.classList.remove("is-hovering");
    const video = picture.querySelector("video.product-hover");
    if (video) setTimeout(() => video.pause(), 350);
  }
  document.addEventListener("pointerover", (event) => {
    if (event.pointerType !== "mouse") return;
    const picture = event.target.closest?.(".product-picture[data-hover-index]");
    if (picture && !picture.contains(event.relatedTarget)) startHover(picture);
  });
  document.addEventListener("pointerout", (event) => {
    const picture = event.target.closest?.(".product-picture[data-hover-index]");
    if (picture && !picture.contains(event.relatedTarget)) stopHover(picture);
  });

  function fillGrid(grid, list) {
    grid.innerHTML = list.map(cardHtml).join("");
    watchVideos(grid);
  }

  function updateFavoritesCount() {
    $$("[data-favorites-count]").forEach(
      (element) =>
        (element.textContent = favorites.size ? `(${favorites.size})` : ""),
    );
  }

  // Filtros que não dependem da categoria (a contagem dos atalhos usa estes).
  const matchesFilters = (product) =>
    (state.selection !== "new" || product.isNew) &&
    (state.selection !== "featured" || product.featured) &&
    (state.selection !== "favorites" || favorites.has(product.id)) &&
    state.formats.has(formatOf(product)) &&
    (state.maxPrice === null || product.price <= state.maxPrice) &&
    (!state.query ||
      normalize(
        `${product.name} ${product.label} ${product.description} ${categoryNames[product.category]}`,
      ).includes(normalize(state.query)));

  function renderChips() {
    const chips = $("#category-chips");
    if (!chips) return;
    if (fixedCategory) {
      chips.hidden = true;
      return;
    }
    const base = products.filter(matchesFilters);
    chips.innerHTML = Object.entries(categoryNames)
      .map(([key, name]) => {
        const count =
          key === "all" ? base.length : base.filter((p) => p.category === key).length;
        const label = key === "all" ? "Todos" : name;
        return `<button type="button" data-chip-category="${key}" aria-pressed="${state.category === key}">${escape(label)} <span>${count}</span></button>`;
      })
      .join("");
  }

  function renderCatalog() {
    if (!hasCatalog) return;
    const visible = products.filter(
      (product) =>
        (state.category === "all" || product.category === state.category) &&
        matchesFilters(product),
    );
    if (state.sort === "price-asc") visible.sort((a, b) => a.price - b.price);
    if (state.sort === "price-desc") visible.sort((a, b) => b.price - a.price);
    if (state.sort === "name")
      visible.sort((a, b) => a.name.localeCompare(b.name, "pt-BR"));
    fillGrid($("#product-grid"), visible);
    renderChips();
    $("#empty-state").hidden = visible.length !== 0;
    $("#catalog-title").textContent =
      state.selection === "favorites"
        ? "Seus favoritos"
        : state.category === "all"
          ? "Todos os produtos"
          : categoryNames[state.category];
    $("#results-count").textContent =
      `${visible.length} ${visible.length === 1 ? "produto encontrado" : "produtos encontrados"}`;
    $$('input[name="selection"]').forEach(
      (input) => (input.checked = input.value === state.selection),
    );
    $$('input[name="format"]').forEach(
      (input) => (input.checked = state.formats.has(input.value)),
    );
    const scoped = products.filter(
      (p) => state.category === "all" || p.category === state.category,
    );
    $$("[data-format-count]").forEach((element) => {
      element.textContent = scoped.filter(
        (p) => formatOf(p) === element.dataset.formatCount,
      ).length;
    });
    const range = $("#price-range");
    if (range) {
      range.max = priceCeiling;
      range.value = state.maxPrice ?? priceCeiling;
      $("#price-max").textContent = `até ${money(Number(range.value)).replace(",00", "")}`;
    }
    const parts = [];
    if (state.selection === "favorites") parts.push("Seus favoritos");
    if (state.selection === "featured") parts.push("Queridinhos");
    if (state.selection === "new") parts.push("Novidades");
    if (state.formats.size === 1)
      parts.push(state.formats.has("digital") ? "Arquivo digital" : "Produto físico");
    if (state.maxPrice !== null) parts.push(`Até ${money(state.maxPrice)}`);
    if (state.query) parts.push(`Busca: “${state.query}”`);
    $(".filter-status").hidden = parts.length === 0;
    $("#filter-label").textContent =
      `${parts.join(" · ")} — ${visible.length} ${visible.length === 1 ? "produto" : "produtos"}`;
    const favoritesEmpty = state.selection === "favorites" && favorites.size === 0;
    $("#empty-title").textContent = favoritesEmpty
      ? "Seus favoritos estão esperando por você."
      : "Nenhum mimo encontrado.";
    $("#empty-description").textContent = favoritesEmpty
      ? "Toque no coração de um produto para guardar suas ideias preferidas."
      : fixedCategory && parts.length === 0
        ? "Em breve teremos novidades nesta categoria. Explore os outros produtos."
        : "Tente outro termo ou limpe os filtros para ver todo o catálogo.";
  }

  // Vitrines: destaques (home, personalizados) e relacionados (página do produto).
  function renderShowcases() {
    $$("[data-showcase]").forEach((grid) => {
      const limit = Number(grid.dataset.limit) || 4;
      let list;
      if (grid.dataset.showcase === "relacionados" && activeProduct) {
        const others = products.filter((p) => p.id !== activeProduct.id);
        list = [
          ...others.filter((p) => p.category === activeProduct.category),
          ...others.filter((p) => p.category !== activeProduct.category),
        ];
      } else {
        list = [
          ...products.filter((p) => p.featured),
          ...products.filter((p) => !p.featured && p.isNew),
          ...products.filter((p) => !p.featured && !p.isNew),
        ];
      }
      fillGrid(grid, list.slice(0, limit));
    });
  }

  function renderAll() {
    renderCatalog();
    renderShowcases();
    updateFavoritesCount();
    $$("[data-favorite]").forEach((button) => {
      if (button.closest(".product-card")) return;
      const on = favorites.has(button.dataset.favorite);
      button.setAttribute("aria-pressed", String(on));
      button.setAttribute(
        "aria-label",
        on ? "Remover dos favoritos" : "Adicionar aos favoritos",
      );
    });
  }

  function resetFilters() {
    Object.assign(state, {
      category: fixedCategory || "all",
      query: "",
      selection: "all",
      formats: new Set(["physical", "digital"]),
      maxPrice: null,
      sort: "default",
    });
    $("#search").value = "";
    if ($("#sort")) $("#sort").value = "default";
    renderCatalog();
  }

  function showDialog(dialog, trigger = document.activeElement) {
    $$("dialog[open]").forEach((open) => open.close());
    lastDialogTrigger = trigger instanceof HTMLElement ? trigger : null;
    dialog.showModal();
    document.body.classList.add("modal-open");
  }

  // ---------- Página do produto ----------
  function galleryHtml(product) {
    const media = mediaList(product);
    if (!media.length)
      return `<div class="pdp-gallery"><div class="pdp-main">${placeholderHtml(product, "pdp-placeholder", `role="img" aria-label="Placeholder de ${escape(product.name)}"`)}</div></div>`;
    const offset = media[0].type === "video" ? 0 : 1;
    const thumbs =
      media.length > 1
        ? `<div class="pdp-thumbs">${media
            .map(
              (item, index) =>
                `<button type="button" data-media-index="${index}" aria-label="Ver ${item.type === "video" ? "vídeo" : `foto ${index + offset}`}" aria-pressed="${index === 0}"><img src="${escape(item.still)}" alt="" loading="lazy" decoding="async">${item.type === "video" ? `<span class="thumb-play" aria-hidden="true">▶</span>` : ""}</button>`,
            )
            .join("")}</div>`
        : "";
    const arrows =
      media.length > 1
        ? `<button class="gallery-arrow prev" type="button" data-media-step="-1" aria-label="Mídia anterior"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="m15 5-7 7 7 7"/></svg></button><button class="gallery-arrow next" type="button" data-media-step="1" aria-label="Próxima mídia"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="m9 5 7 7-7 7"/></svg></button>`
        : "";
    return `<div class="pdp-gallery">${thumbs}<div class="pdp-main"><div class="pdp-stage" data-media-current="0">${mediaHtml(media[0], "pdp-media", product.name, true)}</div>${product.badge ? `<span class="product-badge ${product.isNew ? "new" : ""}">${escape(product.badge)}</span>` : ""}${arrows}</div></div>`;
  }

  function showMedia(index) {
    const media = mediaList(activeProduct);
    const item = media[(index + media.length) % media.length];
    const stage = $(".pdp-stage");
    if (!item || !stage) return;
    const current = media.indexOf(item);
    stage.querySelector("video")?.pause();
    stage.dataset.mediaCurrent = current;
    stage.innerHTML = mediaHtml(item, "pdp-media", activeProduct.name, true);
    watchVideos(stage);
    $$("[data-media-index]").forEach((button) =>
      button.setAttribute(
        "aria-pressed",
        String(Number(button.dataset.mediaIndex) === current),
      ),
    );
  }

  function orderMessage(product) {
    const note = $("#personalization")?.value.trim();
    return [
      `Olá, Minimali! Vim pelo site e quero encomendar: ${product.name} (${money(product.price)}).`,
      `Quantidade: ${detailQuantity}.`,
      note ? `Personalização: ${note}` : "",
      location.href,
    ]
      .filter(Boolean)
      .join("\n");
  }

  function renderProductPage() {
    if (page !== "produto") return;
    const id = params.get("id") || params.get("produto");
    const product = id && findProduct(id);
    const holder = $("#pdp");
    $("#product-page").removeAttribute("aria-busy");
    if (!product) {
      document.title = "Produto não encontrado | Minimali Criativa";
      holder.outerHTML = `<div class="empty-state pdp-missing"><h1>Não encontramos este produto.</h1><p>Ele pode ter saído do catálogo. Que tal explorar os outros mimos?</p><a class="button" href="produtos">Ver todos os produtos ${icon("arrow")}</a></div>`;
      return;
    }
    activeProduct = product;
    detailQuantity = 1;
    const categoryName = categoryNames[product.category] || "Produtos";
    document.title = `${product.name} | Minimali Criativa`;
    $('meta[name="description"]')?.setAttribute(
      "content",
      `${product.name}: ${product.description}`.slice(0, 160),
    );
    $("#product-breadcrumb").innerHTML =
      `<a href="./">Início</a><span aria-hidden="true">/</span><a href="produtos">Produtos</a><span aria-hidden="true">/</span><a href="${categoryUrl(product.category)}">${escape(categoryName)}</a><span aria-hidden="true">/</span><span aria-current="page">${escape(product.name)}</span>`;
    holder.innerHTML = `${galleryHtml(product)}
      <div class="pdp-info">
        <div class="pdp-tags"><a class="pdp-tag" href="${categoryUrl(product.category)}">${escape(categoryName)}</a>${digitalTag(product, "pdp-tag pdp-tag-digital")}</div>
        <h1>${escape(product.name)}</h1>
        <p class="pdp-label">${escape(product.label)}</p>
        <p class="pdp-price"><small>A PARTIR DE</small>${money(product.price)}</p>
        <div class="pdp-body">
          <p class="pdp-description">${escape(product.description)}</p>
          ${product.digital ? `<p class="pdp-digital-note">${icon("download")}<span><strong>Este produto é um arquivo digital.</strong> Você recebe o arquivo, sem envio de produto físico.</span></p>` : ""}
        </div>
        <label class="personalize-label" for="personalization">Como você imagina seu mimo? <span>(opcional)</span></label>
        <textarea id="personalization" maxlength="300" placeholder="Nome, tema, cores… conte sua ideia."></textarea>
        <p class="field-note">Até 300 caracteres. Você pode combinar os detalhes depois.</p>
        <div class="pdp-actions">
          <a class="button button-whatsapp pdp-whatsapp" id="order-whatsapp" href="${whatsappUrl(orderMessage(product))}" target="_blank" rel="noopener">${icon("whatsapp")} Encomendar pelo WhatsApp</a>
          <div class="detail-add-row">
            <div class="quantity-control" aria-label="Quantidade"><button data-detail-quantity="-1" aria-label="Diminuir quantidade" disabled>${icon("minus")}</button><output id="detail-quantity" aria-live="polite">1</output><button data-detail-quantity="1" aria-label="Aumentar quantidade">${icon("plus")}</button></div>
            <button class="button button-light" id="add-to-cart">${icon("bag")} Adicionar à sacola</button>
            ${favoriteButton(product, "pdp-like")}
          </div>
          <p class="pdp-note">Arte, prazo e retirada você combina com a gente direto no WhatsApp.</p>
        </div>
        <ul class="pdp-perks">
          <li>${icon("sparkles")}<span><strong>Do seu jeitinho</strong>Nome, tema e cores</span></li>
          <li>${icon("whatsapp")}<span><strong>Atendimento humano</strong>Detalhes pelo WhatsApp</span></li>
          <li>${product.digital ? `${icon("download")}<span><strong>Arquivo digital</strong>Sem envio físico</span>` : `${icon("pin")}<span><strong>Retirada em Fortaleza</strong>Prazo combinado no atendimento</span>`}</li>
        </ul>
      </div>`;
    // As abas ficam fora da grade: assim o bloco fixo (sticky) só acompanha a galeria.
    holder.insertAdjacentHTML(
      "afterend",
      `<div class="pdp-details">
        <div class="pdp-tab-list" role="tablist" aria-label="Informações do produto">
          <button role="tab" id="tab-sobre" aria-controls="panel-sobre" aria-selected="true" data-pdp-tab="sobre">Sobre o produto</button>
          <button role="tab" id="tab-encomendar" aria-controls="panel-encomendar" aria-selected="false" tabindex="-1" data-pdp-tab="encomendar">Como encomendar</button>
          <button role="tab" id="tab-entrega" aria-controls="panel-entrega" aria-selected="false" tabindex="-1" data-pdp-tab="entrega">Produção e retirada</button>
        </div>
        <div class="pdp-tab-panel" role="tabpanel" id="panel-sobre" aria-labelledby="tab-sobre">
          <p>${escape(product.description)}</p>
          <ul class="spec-list"><li><span>Categoria</span><strong>${escape(categoryName)}</strong></li><li><span>Formato</span><strong>${product.digital ? "Arquivo digital" : "Produto físico"}</strong></li>${product.badge ? `<li><span>Coleção</span><strong>${escape(product.badge)}</strong></li>` : ""}<li><span>Personalização</span><strong>Nome, tema, cores e mensagem</strong></li></ul>
        </div>
        <div class="pdp-tab-panel" role="tabpanel" id="panel-encomendar" aria-labelledby="tab-encomendar" hidden>
          <ol class="steps-mini"><li><b>1</b><span>Conte como você imagina o seu mimo e escolha a quantidade.</span></li><li><b>2</b><span>Toque em <strong>Encomendar pelo WhatsApp</strong>: a mensagem já vai pronta com o produto.</span></li><li><b>3</b><span>A gente confirma a arte, o prazo e a retirada com você.</span></li></ol>
        </div>
        <div class="pdp-tab-panel" role="tabpanel" id="panel-entrega" aria-labelledby="tab-entrega" hidden>
          <p>Cada personalizado começa com uma ideia sua. Os prazos de produção e os valores de entrega são combinados no atendimento, conforme o produto e a quantidade.</p>
          <p><strong>Retirada:</strong> Rua Angela Diniz, Conj. Palmeiras, Jangurussu — Fortaleza – CE, 60870-230.</p>
        </div>
      </div>`,
    );
    watchVideos(holder);
    $("#related").hidden = false;
  }

  function refreshOrderLink() {
    if (activeProduct && $("#order-whatsapp"))
      $("#order-whatsapp").href = whatsappUrl(orderMessage(activeProduct));
  }

  function selectTab(button) {
    $$("[data-pdp-tab]").forEach((tab) => {
      const on = tab === button;
      tab.setAttribute("aria-selected", String(on));
      tab.tabIndex = on ? 0 : -1;
      $(`#panel-${tab.dataset.pdpTab}`).hidden = !on;
    });
  }

  function updateCart() {
    const count = cart.reduce((sum, item) => sum + item.quantity, 0);
    const subtotal = cart.reduce(
      (sum, item) => sum + findProduct(item.id).price * item.quantity,
      0,
    );
    $$("[data-cart-count]").forEach((element) => (element.textContent = count));
    $$("[data-cart-total]").forEach(
      (element) => (element.textContent = money(subtotal)),
    );
    $("[data-open-cart]").setAttribute(
      "aria-label",
      `Abrir sacola, ${count} ${count === 1 ? "item" : "itens"}`,
    );
    $("#cart-bottom").hidden = cart.length === 0;
    $("#cart-items").innerHTML = cart.length
      ? cart
          .map((item, index) => {
            const product = findProduct(item.id);
            const photo = thumbnailOf(product)
              ? `<img class="cart-item-photo" src="${escape(thumbnailOf(product))}" alt="" loading="lazy" decoding="async">`
              : `<div class="cart-item-photo image-placeholder" style="${placeholderStyle(product)}" role="img" aria-label="Placeholder de ${escape(product.name)}"><span class="placeholder-label">PLACEHOLDER</span></div>`;
            return `<article class="cart-item"><a href="${productUrl(product)}" aria-label="Ver ${escape(product.name)}">${photo}</a><div><h3><a href="${productUrl(product)}">${escape(product.name)}</a></h3>${digitalTag(product, "cart-digital")}<span class="cart-item-price">${money(product.price * item.quantity)}</span>${item.note ? `<p class="cart-item-note">${escape(item.note)}</p>` : ""}<div class="quantity-control"><button data-cart-change="${index}" data-delta="-1" aria-label="Diminuir quantidade de ${escape(product.name)}" ${item.quantity === 1 ? "disabled" : ""}>${icon("minus")}</button><output aria-label="Quantidade">${item.quantity}</output><button data-cart-change="${index}" data-delta="1" aria-label="Aumentar quantidade de ${escape(product.name)}" ${item.quantity === 99 ? "disabled" : ""}>${icon("plus")}</button></div></div><button class="icon-button remove-item" data-remove="${index}" aria-label="Remover ${escape(product.name)} da sacola">${icon("trash")}</button></article>`;
          })
          .join("")
      : `<div class="empty-cart">${icon("bag")}<h3>Uma sacola de possibilidades.</h3><p>Escolha seu primeiro mimo e comece<br>a imaginar algo especial.</p><button class="button button-light" data-continue-shopping>Explorar os produtos ${icon("arrow")}</button></div>`;
  }

  function addToCart() {
    if (!activeProduct) return;
    const note = $("#personalization").value.trim().slice(0, 300);
    const existing = cart.find(
      (item) => item.id === activeProduct.id && item.note === note,
    );
    if (existing && existing.quantity + detailQuantity > 99) {
      toast("O limite é de 99 unidades por personalização.");
      return;
    }
    if (existing) existing.quantity += detailQuantity;
    else cart.push({ id: activeProduct.id, quantity: detailQuantity, note });
    persist();
    updateCart();
    showDialog($("#cart-dialog"), $("#add-to-cart"));
  }

  function showInfo(title, content) {
    $("#info-title").textContent = title;
    $("#info-content").innerHTML = content;
    $("#back-to-cart").hidden = true;
    $("#info-dismiss").hidden = false;
    showDialog($("#info-dialog"));
  }

  const info = {
    terms: [
      "Termos de uso",
      "<p>Os termos comerciais serão publicados antes do início das vendas, junto com as regras de personalização, produção, entrega e atendimento.</p>",
    ],
    account: [
      "Minha conta",
      "<p>A área do cliente chega em breve, junto com o início dos pedidos.</p><p>Por enquanto, sua sacola e seus favoritos ficam salvos somente neste navegador.</p>",
    ],
    delivery: [
      "Produção e entrega",
      `<p>Cada personalizado começa com uma ideia sua. Os prazos de produção e os valores de entrega são combinados no atendimento, conforme o produto e a quantidade.</p><p><strong>Retirada:</strong> Rua Angela Diniz, Conj. Palmeiras, Jangurussu — Fortaleza – CE, 60870-230.</p><p>Para encomendar, fale com a gente pelo <a class="text-link" href="${whatsappUrl("Olá, Minimali! Vim pelo site e gostaria de fazer uma encomenda.")}" target="_blank" rel="noopener">WhatsApp (85) 99685-3848</a>.</p>`,
    ],
    privacy: [
      "Suas escolhas ficam com você",
      '<p>Esta versão demonstrativa guarda sua sacola, suas notas de personalização e seus favoritos somente neste navegador, usando armazenamento local.</p><p>Não há cadastro nem pagamento, e esses dados não são enviados para nenhum servidor. Você pode apagar a seleção pelo botão abaixo ou limpar os dados do site nas configurações do navegador.</p><button class="text-link" id="clear-local-data">Apagar minha sacola e favoritos</button>',
    ],
  };

  document.addEventListener("click", (event) => {
    const target = event.target.closest("button, a");
    if (!target) return;
    if (target.dataset.favorite) {
      const id = target.dataset.favorite;
      if (favorites.has(id)) favorites.delete(id);
      else favorites.add(id);
      persist();
      const wasCard = !!target.closest(".product-card");
      renderAll();
      if (wasCard)
        $(`.product-card [data-favorite="${id}"]`)?.focus({ preventScroll: true });
      toast(
        favorites.has(id)
          ? "Um favorito guardado com carinho ♡"
          : "Produto removido dos favoritos.",
      );
    }
    if (target.dataset.chipCategory) {
      state.category = target.dataset.chipCategory;
      renderCatalog();
    }
    if (target.classList.contains("filters-toggle")) {
      const open = target.getAttribute("aria-expanded") !== "true";
      target.setAttribute("aria-expanded", String(open));
      $("#catalog-filters").classList.toggle("is-open", open);
    }
    if (target.hasAttribute("data-show-favorites")) {
      if (page === "produtos") {
        resetFilters();
        state.selection = "favorites";
        renderCatalog();
        $("#produtos").scrollIntoView({ behavior: "smooth" });
      } else location.href = "produtos?favoritos=1";
    }
    if (target.id === "clear-filters" || target.hasAttribute("data-reset"))
      resetFilters();
    if (target.hasAttribute("data-open-cart")) {
      updateCart();
      showDialog($("#cart-dialog"));
    }
    if (target.hasAttribute("data-close-cart")) $("#cart-dialog").close();
    if (target.hasAttribute("data-close-info")) $("#info-dialog").close();
    if (target.hasAttribute("data-continue-shopping")) {
      $("#cart-dialog").close();
      if (hasCatalog) $("#produtos").scrollIntoView({ behavior: "smooth" });
      else if (page !== "produto") location.href = "produtos";
    }
    if (target.hasAttribute("data-media-index"))
      showMedia(Number(target.dataset.mediaIndex));
    if (target.hasAttribute("data-media-step"))
      showMedia(
        Number($(".pdp-stage").dataset.mediaCurrent) +
          Number(target.dataset.mediaStep),
      );
    if (target.hasAttribute("data-pdp-tab")) selectTab(target);
    if (target.hasAttribute("data-detail-quantity")) {
      detailQuantity = Math.max(
        1,
        Math.min(99, detailQuantity + Number(target.dataset.detailQuantity)),
      );
      $("#detail-quantity").value = detailQuantity;
      $('[data-detail-quantity="-1"]').disabled = detailQuantity === 1;
      $('[data-detail-quantity="1"]').disabled = detailQuantity === 99;
      refreshOrderLink();
    }
    if (target.id === "add-to-cart") addToCart();
    if (target.hasAttribute("data-cart-change")) {
      const index = Number(target.dataset.cartChange),
        delta = Number(target.dataset.delta);
      cart[index].quantity = Math.max(
        1,
        Math.min(99, cart[index].quantity + delta),
      );
      persist();
      updateCart();
      const next = $(`[data-cart-change="${index}"][data-delta="${delta}"]`);
      if (next && !next.disabled) next.focus();
      else $(`[data-cart-change="${index}"][data-delta="${-delta}"]`)?.focus();
    }
    if (target.hasAttribute("data-remove")) {
      const index = Number(target.dataset.remove);
      cart.splice(index, 1);
      persist();
      updateCart();
      (
        $(`[data-remove="${Math.min(index, cart.length - 1)}"]`) ||
        $("[data-continue-shopping]")
      )?.focus();
    }
    if (target.dataset.info) showInfo(...info[target.dataset.info]);
    if (target.id === "clear-local-data") {
      cart.length = 0;
      favorites.clear();
      persist();
      updateCart();
      renderAll();
      $("#info-dialog").close();
      toast("Sacola e favoritos apagados deste navegador.");
    }
    if (target.id === "review-order") {
      const list = cart
        .map(
          (item) =>
            `<li><strong>${item.quantity} × ${escape(findProduct(item.id).name)}</strong> — ${money(findProduct(item.id).price * item.quantity)}${item.note ? `<small>${escape(item.note)}</small>` : ""}</li>`,
        )
        .join("");
      const total = cart.reduce(
        (sum, item) => sum + findProduct(item.id).price * item.quantity,
        0,
      );
      const message = [
        "Olá, Minimali! Vim pelo site e quero encomendar:",
        ...cart.map(
          (item) =>
            `• ${item.quantity} × ${findProduct(item.id).name}${item.note ? ` (${item.note})` : ""}`,
        ),
        `Subtotal: ${money(total)}`,
      ].join("\n");
      showInfo(
        "Sua ideia está tomando forma.",
        `<p>Esta é sua seleção de mimos:</p><ul class="order-list">${list}</ul><p><strong>Subtotal: ${money(total)}</strong></p><p>Para encomendar, envie sua seleção pelo WhatsApp. A gente confirma a arte, o prazo e a retirada com você. Nenhum pagamento é feito pelo site.</p><a class="button button-whatsapp" href="${whatsappUrl(message)}" target="_blank" rel="noopener">${icon("whatsapp")} Enviar pelo WhatsApp</a>`,
      );
      $("#back-to-cart").hidden = false;
      $("#info-dismiss").hidden = true;
    }
    if (target.id === "back-to-cart") {
      $("#info-dialog").close();
      updateCart();
      showDialog($("#cart-dialog"), $("#review-order"));
    }
  });

  // Setas do teclado entre as abas do produto.
  document.addEventListener("keydown", (event) => {
    const tab = event.target.closest?.("[data-pdp-tab]");
    if (!tab || !["ArrowLeft", "ArrowRight"].includes(event.key)) return;
    const tabs = $$("[data-pdp-tab]");
    const next =
      tabs[
        (tabs.indexOf(tab) + (event.key === "ArrowRight" ? 1 : -1) + tabs.length) %
          tabs.length
      ];
    selectTab(next);
    next.focus();
  });
  document.addEventListener("input", (event) => {
    if (event.target.id === "personalization") refreshOrderLink();
  });

  // Busca: no catálogo filtra na hora; nas outras páginas leva ao catálogo.
  $(".search-form").addEventListener("submit", (event) => {
    event.preventDefault();
    const query = $("#search").value.trim();
    if (page !== "produtos") {
      location.href = `produtos${query ? `?busca=${encodeURIComponent(query)}` : ""}`;
      return;
    }
    Object.assign(state, { category: "all", selection: "all", query });
    renderCatalog();
    $("#produtos").scrollIntoView({ behavior: "smooth" });
  });
  $("#search").addEventListener("input", (event) => {
    if (page !== "produtos") return;
    clearTimeout(searchTimer);
    searchTimer = setTimeout(() => {
      Object.assign(state, {
        query: event.target.value.trim(),
        category: "all",
        selection: "all",
      });
      renderCatalog();
    }, 220);
  });
  mobileMenu?.addEventListener("click", () => {
    setMobileMenu(mobileMenu.getAttribute("aria-expanded") !== "true");
  });
  mainNav?.addEventListener("click", (event) => {
    if (event.target.closest("a")) setMobileMenu(false);
  });
  // O menu recolhível vale até 50rem (mesmo ponto de quebra do CSS).
  window.matchMedia("(min-width: 50.0625rem)").addEventListener("change", (event) => {
    if (event.matches) setMobileMenu(false);
  });
  $("#catalog-filters")?.addEventListener("change", (event) => {
    const input = event.target;
    if (input.name === "selection") state.selection = input.value;
    if (input.name === "format") {
      if (input.checked) state.formats.add(input.value);
      else state.formats.delete(input.value);
    }
    renderCatalog();
  });
  $("#price-range")?.addEventListener("input", (event) => {
    const value = Number(event.target.value);
    state.maxPrice = value >= priceCeiling ? null : value;
    renderCatalog();
  });
  $("#sort")?.addEventListener("change", (event) => {
    state.sort = event.target.value;
    renderCatalog();
  });
  $$(".newsletter-form").forEach((form) =>
    form.addEventListener("submit", (event) => {
      event.preventDefault();
      if (!event.currentTarget.reportValidity()) return;
      showInfo(
        "Newsletter em preparação",
        "<p>O cadastro de e-mails será ativado quando a integração da newsletter estiver pronta. Nenhum endereço foi enviado ou armazenado.</p>",
      );
    }),
  );
  $$("dialog").forEach((dialog) => {
    dialog.addEventListener("close", () => {
      document.body.classList.toggle("modal-open", !!$("dialog[open]"));
      if (!$("dialog[open]") && lastDialogTrigger?.isConnected) {
        lastDialogTrigger.focus({ preventScroll: true });
        lastDialogTrigger = null;
      }
    });
    dialog.addEventListener("click", (event) => {
      if (event.target !== dialog) return;
      const rect = dialog.getBoundingClientRect();
      if (
        event.clientX < rect.left ||
        event.clientX > rect.right ||
        event.clientY < rect.top ||
        event.clientY > rect.bottom
      )
        dialog.close();
    });
  });

  // Links antigos (?produto=id) levam à página do produto.
  if (page !== "produto" && params.get("produto") && findProduct(params.get("produto")))
    location.replace(productUrl(findProduct(params.get("produto"))));
  if (state.query) $("#search").value = state.query;
  $("#year").textContent = new Date().getFullYear();
  renderProductPage();
  renderAll();
  updateCart();
})();
