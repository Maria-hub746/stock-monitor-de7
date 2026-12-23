/**
 * Stock Monitor — app.js
 * Loads products from Northwind OData v4 and renders an interactive stock table.
 * Uses: Product class (needsReorder(), stockValue), async/await fetch, vanilla JS.
 */

(() => {
  "use strict";

  // ------------------------------------------------------------
  // Config
  // ------------------------------------------------------------
  const SERVICE_BASE = "https://services.odata.org/V4/Northwind/Northwind.svc";
  // $expand pulls Category/Supplier names in one request; $count gives total.
  const PRODUCTS_URL =
    SERVICE_BASE +
    "/Products?$format=json&$expand=Category($select=CategoryName),Supplier($select=CompanyName)";

  // ------------------------------------------------------------
  // Model
  // ------------------------------------------------------------
  class Product {
    constructor(data) {
      this.id = data.ProductID;
      this.name = String(data.ProductName || "").trim();
      this.category = (data.Category && data.Category.CategoryName) || "Uncategorized";
      this.supplier = (data.Supplier && data.Supplier.CompanyName) || "Unknown supplier";
      // Price/stock come as numbers; coerce defensively.
      this.unitPrice = Number(data.UnitPrice) || 0;
      this.unitsInStock = Number(data.UnitsInStock) || 0;
      this.unitsOnOrder = Number(data.UnitsOnOrder) || 0;
      this.reorderLevel = Number(data.ReorderLevel) || 0;
      this.discontinued = Boolean(data.Discontinued);
    }

    /**
     * Needs reorder when the product is still on sale and stock is at or below reorder level.
     * @returns {boolean}
     */
    needsReorder() {
      return this.discontinued === false && this.unitsInStock <= this.reorderLevel;
    }

    /**
     * Total value of current stock for this product.
     * @returns {number}
     */
    get stockValue() {
      return this.unitPrice * this.unitsInStock;
    }
  }

  // ------------------------------------------------------------
  // State
  // ------------------------------------------------------------
  const state = {
    products: [],
    search: "",
    category: "all",
    sortBy: null, // "price" | "stock" | null
  };

  // ------------------------------------------------------------
  // DOM
  // ------------------------------------------------------------
  const els = {
    status: document.getElementById("status"),
    tableBody: document.getElementById("table-body"),
    tableWrap: document.getElementById("table-wrap"),
    searchInput: document.getElementById("search-input"),
    categoryFilter: document.getElementById("category-filter"),
    sortPrice: document.getElementById("sort-price"),
    sortStock: document.getElementById("sort-stock"),
    statTotal: document.getElementById("stat-total"),
    statReorder: document.getElementById("stat-reorder"),
    statValue: document.getElementById("stat-value"),
    panelSub: document.getElementById("panel-sub"),
  };

  // ------------------------------------------------------------
  // Formatting helpers
  // ------------------------------------------------------------
  const moneyFmt = new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
  });

  function formatPrice(value) {
    return moneyFmt.format(value);
  }

  function formatStockValue(value) {
    // Requirement: two digits after the decimal point.
    return moneyFmt.format(Number(value));
  }

  function escapeHtml(str) {
    return String(str)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;");
  }

  // ------------------------------------------------------------
  // Data loading
  // ------------------------------------------------------------
  function resolveNextLink(nextLink) {
    if (!nextLink) return null;
    // The service may return a relative nextLink; resolve it against the service base.
    try {
      return new URL(nextLink, SERVICE_BASE + "/").toString();
    } catch (_e) {
      return null;
    }
  }

  async function loadProducts() {
    let url = PRODUCTS_URL;
    const items = [];

    // Follow @odata.nextLink just in case the service paginates.
    while (url) {
      const response = await fetch(url, {
        headers: { Accept: "application/json" },
      });

      if (!response.ok) {
        throw new Error(
          "The data service returned an error (HTTP " + response.status + ")."
        );
      }

      const data = await response.json();
      const page = Array.isArray(data.value) ? data.value : [];
      items.push(...page);
      url = resolveNextLink(data["@odata.nextLink"]);
    }

    if (items.length === 0) {
      throw new Error("The data service returned no products.");
    }

    return items.map((item) => new Product(item));
  }

  // ------------------------------------------------------------
  // Derived view (filter + sort)
  // ------------------------------------------------------------
  function getVisibleProducts() {
    const query = state.search.trim().toLowerCase();
    let list = state.products.filter((p) => {
      const matchesCategory =
        state.category === "all" || p.category === state.category;
      const matchesSearch =
        query === "" || p.name.toLowerCase().includes(query);
      return matchesCategory && matchesSearch;
    });

    if (state.sortBy === "price") {
      // Ascending, stable-ish tie-break by name.
      list = list.slice().sort((a, b) => a.unitPrice - b.unitPrice || a.name.localeCompare(b.name));
    } else if (state.sortBy === "stock") {
      list = list.slice().sort((a, b) => a.unitsInStock - b.unitsInStock || a.name.localeCompare(b.name));
    }

    return list;
  }

  // ------------------------------------------------------------
  // Rendering
  // ------------------------------------------------------------
  function renderSummary(visible) {
    const total = visible.length;
    // Uses Product.needsReorder() as required.
    const reorderCount = visible.filter((p) => p.needsReorder()).length;
    // Uses Product.stockValue as required.
    const totalValue = visible.reduce((sum, p) => sum + p.stockValue, 0);

    els.statTotal.textContent = String(total);
    els.statReorder.textContent = String(reorderCount);
    els.statValue.textContent = formatStockValue(totalValue);
  }

  function renderTable(visible) {
    if (visible.length === 0) {
      els.tableBody.innerHTML =
        '<tr class="empty-row"><td colspan="6">' +
        "No products match the current filters." +
        "</td></tr>";
      return;
    }

    const rows = visible
      .map((p) => {
        const reorder = p.needsReorder(); // required usage
        const statusLabel = reorder ? "Needs reorder" : "OK";
        const statusClass = reorder ? "reorder" : "ok";
        const rowClass = reorder ? ' class="row-reorder"' : "";

        return (
          "<tr" + rowClass + ">" +
          '<td class="td-name">' + escapeHtml(p.name) + "</td>" +
          '<td class="td-muted">' + escapeHtml(p.category) + "</td>" +
          '<td class="td-muted">' + escapeHtml(p.supplier) + "</td>" +
          '<td class="num">' + formatPrice(p.unitPrice) + "</td>" +
          '<td class="num">' + p.unitsInStock + "</td>" +
          "<td>" +
            '<span class="status-pill ' + statusClass + '">' + statusLabel + "</span>" +
          "</td>" +
          "</tr>"
        );
      })
      .join("");

    els.tableBody.innerHTML = rows;
  }

  function renderPanelSub(visible) {
    const total = state.products.length;
    const shown = visible.length;
    const parts = [shown + " of " + total + " products"];
    if (state.category !== "all") parts.push('category: "' + state.category + '"');
    if (state.search.trim()) parts.push('search: "' + state.search.trim() + '"');
    if (state.sortBy === "price") parts.push("sorted by price (low to high)");
    if (state.sortBy === "stock") parts.push("sorted by stock (low to high)");
    els.panelSub.textContent = parts.join(" · ");
  }

  function render() {
    const visible = getVisibleProducts();
    renderSummary(visible);
    renderTable(visible);
    renderPanelSub(visible);
  }

  // ------------------------------------------------------------
  // Status UI
  // ------------------------------------------------------------
  function showLoading() {
    els.status.className = "status is-loading";
    els.status.innerHTML =
      '<span class="spinner" aria-hidden="true"></span>' +
      "<span>Loading products from the Northwind catalog…</span>";
    els.tableWrap.setAttribute("aria-busy", "true");
  }

  function clearStatus() {
    els.status.className = "status";
    els.status.innerHTML = "";
    els.tableWrap.removeAttribute("aria-busy");
  }

  function showError(message) {
    els.status.className = "status is-error";
    els.status.innerHTML =
      '<span class="status-icon status-icon-error" aria-hidden="true">' +
        '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><circle cx="12" cy="12" r="10"/><path d="M12 8v4"/><path d="M12 16h.01"/></svg>' +
      "</span>" +
      '<div class="status-body">' +
        '<p class="status-title">Could not load products</p>' +
        '<p class="status-text">' + escapeHtml(message) + " Check your connection and try again.</p>" +
        '<button type="button" class="error-retry" id="retry-btn">Try again</button>' +
      "</div>";

    const retryBtn = document.getElementById("retry-btn");
    if (retryBtn) {
      retryBtn.addEventListener("click", () => {
        init();
      });
    }
  }

  // ------------------------------------------------------------
  // Controls
  // ------------------------------------------------------------
  function populateCategoryFilter(products) {
    const categories = Array.from(new Set(products.map((p) => p.category)))
      .sort((a, b) => a.localeCompare(b));

    // Keep the first "All categories" option, rebuild the rest.
    els.categoryFilter.innerHTML =
      '<option value="all">All categories</option>' +
      categories
        .map((c) => '<option value="' + escapeHtml(c) + '">' + escapeHtml(c) + "</option>")
        .join("");
  }

  function syncSortButtons() {
    const priceActive = state.sortBy === "price";
    const stockActive = state.sortBy === "stock";
    els.sortPrice.setAttribute("aria-pressed", priceActive ? "true" : "false");
    els.sortStock.setAttribute("aria-pressed", stockActive ? "true" : "false");
  }

  function bindEvents() {
    els.searchInput.addEventListener("input", (e) => {
      state.search = e.target.value;
      render();
    });

    els.categoryFilter.addEventListener("change", (e) => {
      state.category = e.target.value;
      render();
    });

    els.sortPrice.addEventListener("click", () => {
      // Single-direction sort (asc) as per spec; toggle off to return to default order.
      state.sortBy = state.sortBy === "price" ? null : "price";
      syncSortButtons();
      render();
    });

    els.sortStock.addEventListener("click", () => {
      state.sortBy = state.sortBy === "stock" ? null : "stock";
      syncSortButtons();
      render();
    });
  }

  // ------------------------------------------------------------
  // Init
  // ------------------------------------------------------------
  let eventsBound = false;

  async function init() {
    showLoading();
    // Reset view state on (re)load but keep control wiring once.
    state.search = "";
    state.category = "all";
    state.sortBy = null;
    els.searchInput.value = "";
    els.categoryFilter.innerHTML = '<option value="all">All categories</option>';
    syncSortButtons();
    renderSummary([]);
    els.tableBody.innerHTML = "";
    els.panelSub.textContent = "Loading catalog…";

    try {
      const products = await loadProducts();
      state.products = products;
      populateCategoryFilter(products);
      clearStatus();
      render();
    } catch (err) {
      console.error("Stock Monitor: failed to load products.", err);
      const message =
        err && err.message
          ? err.message
          : "An unexpected error occurred while loading the catalog.";
      showError(message);
      els.panelSub.textContent = "Could not load catalog.";
      renderSummary([]);
      els.tableBody.innerHTML = "";
    }
  }

  // Bind once, then load.
  bindEvents();
  eventsBound = true;
  init();
})();
