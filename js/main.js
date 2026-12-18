/*
  SS Creative storefront interactions.
  Edit these contact values before publishing. Use digits only for WhatsApp,
  including India's country code (91); do not add spaces or a plus sign.
*/
window.STORE_CONFIG = window.STORE_CONFIG || {
  whatsappNumber: "", // Example: "919876543210"
  phone: "",          // Example: "+91 98765 43210"
  email: "",          // Example: "hello@sscreative.in"
  upiId: ""            // Example: "sscreative@bank"
};

(function () {
  "use strict";

  var products = window.SSCreativeProducts || [];
  var config = window.STORE_CONFIG;
  var CART_KEY = "sscreative-cart-v1";

  function escapeHTML(value) {
    return String(value == null ? "" : value).replace(/[&<>"']/g, function (character) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[character];
    });
  }

  function formatINR(amount) {
    return new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR", maximumFractionDigits: 0 }).format(amount || 0);
  }

  function getProduct(id) {
    return products.find(function (product) { return String(product.id) === String(id); });
  }

  function getCart() {
    try {
      var saved = JSON.parse(window.localStorage.getItem(CART_KEY) || "{}");
      if (!saved || typeof saved !== "object" || Array.isArray(saved)) return {};
      var clean = {};
      Object.keys(saved).forEach(function (id) {
        var quantity = parseInt(saved[id], 10);
        if (getProduct(id) && quantity > 0) clean[id] = Math.min(quantity, 99);
      });
      return clean;
    } catch (error) {
      return {};
    }
  }

  function saveCart(cart) {
    try { window.localStorage.setItem(CART_KEY, JSON.stringify(cart)); } catch (error) { /* Local files or private browsing may block storage. */ }
    updateCartBadge();
    renderCart();
    renderCheckoutSummary();
  }

  function cartItems() {
    var cart = getCart();
    return Object.keys(cart).map(function (id) {
      var product = getProduct(id);
      return product ? { product: product, quantity: cart[id] } : null;
    }).filter(Boolean);
  }

  function cartTotal(items) {
    return items.reduce(function (total, item) { return total + item.product.price * item.quantity; }, 0);
  }

  function updateCartBadge() {
    var count = Object.keys(getCart()).reduce(function (total, id) { return total + getCart()[id]; }, 0);
    document.querySelectorAll(".cart-count").forEach(function (badge) {
      badge.textContent = String(count);
      badge.setAttribute("aria-label", count + (count === 1 ? " item in cart" : " items in cart"));
    });
  }

  function announce(message) {
    var live = document.getElementById("cart-live-message");
    if (!live) {
      live = document.createElement("div");
      live.id = "cart-live-message";
      live.className = "sr-only";
      live.setAttribute("aria-live", "polite");
      document.body.appendChild(live);
    }
    live.textContent = message;
  }

  function addToCart(id, quantity, button) {
    var product = getProduct(id);
    if (!product) return;
    var cart = getCart();
    var amount = Math.max(1, Math.min(99, parseInt(quantity, 10) || 1));
    cart[id] = Math.min(99, (cart[id] || 0) + amount);
    saveCart(cart);
    announce(product.name + " added to your cart.");
    if (button) {
      var originalText = button.getAttribute("data-original-label") || button.textContent;
      button.setAttribute("data-original-label", originalText);
      button.classList.add("added");
      if (button.classList.contains("add-small")) button.textContent = "Added ✓";
      window.setTimeout(function () {
        button.classList.remove("added");
        if (button.classList.contains("add-small")) button.textContent = originalText;
      }, 1400);
    }
    var detailMessage = document.getElementById("detail-message");
    if (detailMessage && button && button.id === "detail-add-button") detailMessage.textContent = "Added to your cart — lovely choice!";
  }

  function productCard(product) {
    var badge = product.badge ? '<span class="product-ribbon">' + escapeHTML(product.badge) + '</span>' : "";
    return '<article class="product-card">' +
      '<a class="product-card-media" href="product.html?id=' + encodeURIComponent(product.id) + '" aria-label="View ' + escapeHTML(product.name) + '">' + badge +
        '<img src="' + escapeHTML(product.image) + '" alt="' + escapeHTML(product.imageAlt) + '" loading="lazy">' +
      '</a><div class="product-card-body"><span class="product-category">' + escapeHTML(product.category) + '</span>' +
      '<h3><a href="product.html?id=' + encodeURIComponent(product.id) + '">' + escapeHTML(product.name) + '</a></h3>' +
      '<div class="product-card-bottom"><span class="product-price">' + formatINR(product.price) + '</span>' +
      '<button class="add-small" type="button" data-add-to-cart="' + escapeHTML(product.id) + '" aria-label="Add ' + escapeHTML(product.name) + ' to cart">Add</button></div></div></article>';
  }

  function setupFeaturedProducts() {
    var grid = document.getElementById("featured-products");
    if (!grid) return;
    var featured = products.filter(function (product) { return product.featured; }).slice(0, 4);
    grid.innerHTML = featured.map(productCard).join("");
  }

  function setupShop() {
    var grid = document.getElementById("shop-grid");
    if (!grid) return;
    var filters = document.getElementById("category-filters");
    var search = document.getElementById("product-search");
    var sort = document.getElementById("product-sort");
    var resultCount = document.getElementById("shop-results");
    var empty = document.getElementById("shop-empty");
    var categories = ["All gifts"].concat(Array.from(new Set(products.map(function (product) { return product.category; }))));
    var requestedCategory = new URLSearchParams(window.location.search).get("category");
    var activeCategory = categories.indexOf(requestedCategory) > -1 ? requestedCategory : "All gifts";

    function renderFilters() {
      filters.innerHTML = categories.map(function (category) {
        var chosen = category === activeCategory;
        return '<button type="button" class="filter-chip' + (chosen ? " active" : "") + '" data-category="' + escapeHTML(category) + '" aria-pressed="' + String(chosen) + '">' + escapeHTML(category) + '</button>';
      }).join("");
    }

    function renderGrid() {
      var term = (search.value || "").trim().toLowerCase();
      var visible = products.filter(function (product) {
        var categoryMatch = activeCategory === "All gifts" || product.category === activeCategory;
        var textMatch = !term || [product.name, product.category, product.description].join(" ").toLowerCase().indexOf(term) > -1;
        return categoryMatch && textMatch;
      });
      var sortValue = sort.value;
      if (sortValue === "price-low") visible.sort(function (a, b) { return a.price - b.price; });
      if (sortValue === "price-high") visible.sort(function (a, b) { return b.price - a.price; });
      if (sortValue === "name") visible.sort(function (a, b) { return a.name.localeCompare(b.name); });
      if (sortValue === "featured") visible.sort(function (a, b) { return Number(Boolean(b.featured)) - Number(Boolean(a.featured)) || Number(b.id) - Number(a.id); });
      grid.innerHTML = visible.map(productCard).join("");
      resultCount.textContent = "Showing " + visible.length + (visible.length === 1 ? " handmade gift" : " handmade gifts");
      empty.hidden = visible.length > 0;
      grid.hidden = visible.length === 0;
    }

    filters.addEventListener("click", function (event) {
      var button = event.target.closest("[data-category]");
      if (!button) return;
      activeCategory = button.getAttribute("data-category");
      renderFilters();
      renderGrid();
    });
    search.addEventListener("input", renderGrid);
    sort.addEventListener("change", renderGrid);
    document.getElementById("clear-filters").addEventListener("click", function () {
      activeCategory = "All gifts";
      search.value = "";
      sort.value = "featured";
      renderFilters();
      renderGrid();
      search.focus();
    });
    renderFilters();
    renderGrid();
  }

  function setupProductDetail() {
    var root = document.getElementById("product-detail");
    if (!root) return;
    var id = new URLSearchParams(window.location.search).get("id");
    var product = getProduct(id);
    if (!product) {
      root.innerHTML = '<div class="product-not-found"><p class="eyebrow">A little detour</p><h1>We couldn’t find that gift.</h1><p>It may have moved, but there are plenty more little favorites waiting.</p><a class="button button-primary" href="shop.html">Browse all gifts <span aria-hidden="true">→</span></a></div>';
      var crumbs = document.getElementById("product-breadcrumb");
      if (crumbs) crumbs.textContent = "Gift not found";
      return;
    }
    var badge = product.badge ? '<span class="product-ribbon">' + escapeHTML(product.badge) + '</span>' : "";
    var tagMarkup = (product.tags || []).map(function (tag) { return '<span>' + escapeHTML(tag) + '</span>'; }).join("");
    root.innerHTML = '<div class="product-detail-image">' + badge + '<img src="' + escapeHTML(product.image) + '" alt="' + escapeHTML(product.imageAlt) + '"></div>' +
      '<div class="product-detail-copy"><span class="product-category">' + escapeHTML(product.category) + '</span><h1>' + escapeHTML(product.name) + '</h1><p class="detail-price">' + formatINR(product.price) + '</p>' +
      '<p class="product-description">' + escapeHTML(product.description) + '</p><div class="product-detail-tags">' + tagMarkup + '</div>' +
      '<div class="add-to-cart-row"><div class="quantity-control" aria-label="Choose quantity"><button type="button" data-detail-quantity="minus" aria-label="Decrease quantity">−</button><input id="detail-qty" type="number" inputmode="numeric" min="1" max="99" value="1" aria-label="Quantity"><button type="button" data-detail-quantity="plus" aria-label="Increase quantity">+</button></div>' +
      '<button id="detail-add-button" class="button button-primary" type="button" data-add-to-cart="' + escapeHTML(product.id) + '" data-qty-input="detail-qty">Add to cart <span aria-hidden="true">♡</span></button></div><p id="detail-message" class="detail-message" role="status" aria-live="polite"></p>' +
      '<div class="product-detail-note"><span aria-hidden="true">✦</span><span>Handmade with care. We’ll confirm shipping options with you before your order is finalized.</span></div></div>';
    var crumbs = document.getElementById("product-breadcrumb");
    if (crumbs) crumbs.textContent = product.name;
    document.title = product.name + " | SS Creative Handmade Gifts";
    updateMeta("description", product.description + " Handmade with love at SS Creative.");
    updateMeta("og:title", product.name + " | SS Creative");
    updateMeta("og:description", product.description);
    updateMeta("og:image", absolutePlaceholderURL(product.image));
    updateMeta("og:url", "https://your-domain.com/product.html?id=" + encodeURIComponent(product.id));
    var related = document.getElementById("related-products");
    if (related) related.innerHTML = products.filter(function (item) { return item.id !== product.id && (item.category === product.category || item.featured); }).slice(0, 4).map(productCard).join("");
  }

  function updateMeta(property, value) {
    var node = document.querySelector('meta[property="' + property + '"]') || document.querySelector('meta[name="' + property + '"]');
    if (node) node.setAttribute("content", value);
  }

  function absolutePlaceholderURL(path) {
    return "https://your-domain.com/" + String(path).replace(/^\//, "");
  }

  function renderCart() {
    var root = document.getElementById("cart-content");
    if (!root) return;
    var items = cartItems();
    if (!items.length) {
      root.innerHTML = '<div class="empty-cart"><span aria-hidden="true">♡</span><h2>Your cart is waiting for a little happy.</h2><p>Pick a flower, a fuzzy friend or a tiny gift to get started.</p><a class="button button-primary" href="shop.html">Browse handmade gifts <span aria-hidden="true">→</span></a></div>';
      return;
    }
    var itemMarkup = items.map(function (item) {
      var product = item.product;
      return '<article class="cart-line"><a class="cart-line-image" href="product.html?id=' + encodeURIComponent(product.id) + '" aria-label="View ' + escapeHTML(product.name) + '"><img src="' + escapeHTML(product.image) + '" alt="' + escapeHTML(product.imageAlt) + '"></a><div class="cart-line-main"><div class="cart-line-title-row"><div><h3><a href="product.html?id=' + encodeURIComponent(product.id) + '">' + escapeHTML(product.name) + '</a></h3><span class="cart-line-category">' + escapeHTML(product.category) + ' · ' + formatINR(product.price) + ' each</span></div><span class="line-price">' + formatINR(product.price * item.quantity) + '</span></div><div class="cart-line-actions"><div class="quantity-control" aria-label="Quantity for ' + escapeHTML(product.name) + '"><button type="button" data-cart-action="decrease" data-item-id="' + escapeHTML(product.id) + '" aria-label="Decrease ' + escapeHTML(product.name) + ' quantity">−</button><input type="number" min="1" max="99" value="' + item.quantity + '" readonly aria-label="Quantity: ' + item.quantity + '"><button type="button" data-cart-action="increase" data-item-id="' + escapeHTML(product.id) + '" aria-label="Increase ' + escapeHTML(product.name) + ' quantity">+</button></div><button class="remove-item" type="button" data-cart-action="remove" data-item-id="' + escapeHTML(product.id) + '">Remove</button></div></div></article>';
    }).join("");
    var total = cartTotal(items);
    root.innerHTML = '<div class="cart-layout"><div class="cart-items">' + itemMarkup + '<a class="text-link cart-continue" href="shop.html"><span aria-hidden="true">←</span> Keep browsing</a></div><aside class="cart-summary"><h2>Your little bundle</h2><div class="summary-row"><span>Items (' + items.reduce(function (n, item) { return n + item.quantity; }, 0) + ')</span><strong>' + formatINR(total) + '</strong></div><div class="summary-row total"><span>Items total</span><strong>' + formatINR(total) + '</strong></div><p class="summary-note">Shipping details and charges are confirmed with you before the order is finalized.</p><a class="button button-primary" href="checkout.html">Continue to checkout <span aria-hidden="true">→</span></a><a class="text-link cart-continue" href="shop.html">Keep browsing <span aria-hidden="true">↗</span></a></aside></div>';
  }

  function renderCheckoutSummary() {
    var root = document.getElementById("checkout-summary");
    if (!root) return;
    var items = cartItems();
    if (!items.length) {
      root.innerHTML = '<p class="summary-note">Your cart is empty. <a class="text-link" href="shop.html">Browse handmade gifts <span aria-hidden="true">→</span></a></p>';
      return;
    }
    var detailLines = items.map(function (item) {
      return '<div class="summary-item"><span>' + escapeHTML(item.product.name) + ' × ' + item.quantity + '</span><span>' + formatINR(item.product.price * item.quantity) + '</span></div>';
    }).join("");
    root.innerHTML = '<div class="summary-items">' + detailLines + '</div><div class="summary-row total"><span>Items total</span><strong>' + formatINR(cartTotal(items)) + '</strong></div>';
  }

  function updateDetailQuantity(button) {
    var input = document.getElementById("detail-qty");
    if (!input) return;
    var current = parseInt(input.value, 10) || 1;
    input.value = String(Math.max(1, Math.min(99, current + (button.getAttribute("data-detail-quantity") === "plus" ? 1 : -1))));
  }

  function setupCartActions() {
    document.addEventListener("click", function (event) {
      var addButton = event.target.closest("[data-add-to-cart]");
      if (addButton) {
        var quantity = 1;
        var quantityInputId = addButton.getAttribute("data-qty-input");
        if (quantityInputId) {
          var quantityInput = document.getElementById(quantityInputId);
          if (quantityInput) quantity = quantityInput.value;
        }
        addToCart(addButton.getAttribute("data-add-to-cart"), quantity, addButton);
        return;
      }
      var detailButton = event.target.closest("[data-detail-quantity]");
      if (detailButton) {
        updateDetailQuantity(detailButton);
        return;
      }
      var cartButton = event.target.closest("[data-cart-action]");
      if (!cartButton) return;
      var cart = getCart();
      var id = cartButton.getAttribute("data-item-id");
      var action = cartButton.getAttribute("data-cart-action");
      if (action === "remove") delete cart[id];
      if (action === "increase") cart[id] = Math.min(99, (cart[id] || 0) + 1);
      if (action === "decrease") cart[id] = Math.max(1, (cart[id] || 1) - 1);
      saveCart(cart);
      announce(action === "remove" ? "Item removed from your cart." : "Cart quantity updated.");
    });
    document.addEventListener("change", function (event) {
      if (event.target.id === "detail-qty") event.target.value = String(Math.max(1, Math.min(99, parseInt(event.target.value, 10) || 1)));
    });
  }

  function whatsappURL(message) {
    var digits = String(config.whatsappNumber || "").replace(/\D/g, "");
    var numberPath = digits.length >= 10 ? digits : "";
    return "https://wa.me/" + numberPath + "?text=" + encodeURIComponent(message);
  }

  function setupWhatsAppLinks() {
    var greeting = "Hello SS Creative! I have a question about your handmade gifts.";
    document.querySelectorAll(".whatsapp-float").forEach(function (link) { link.href = whatsappURL(greeting); });
    var contactLink = document.getElementById("contact-whatsapp");
    if (contactLink) {
      contactLink.href = whatsappURL(greeting);
      var label = document.getElementById("contact-whatsapp-label");
      if (label && config.whatsappNumber) label.textContent = "Chat or send us a message";
    }
  }

  function setupContactDetails() {
    var phone = String(config.phone || "").trim();
    var phoneLink = document.getElementById("contact-phone");
    var phoneLabel = document.getElementById("contact-phone-label");
    if (phoneLink && phone) {
      phoneLink.href = "tel:" + phone.replace(/[^+\d]/g, "");
      if (phoneLabel) phoneLabel.textContent = phone;
    } else if (phoneLink) {
      phoneLink.href = "#contact-form";
      phoneLink.setAttribute("aria-label", "Phone contact will be available soon");
      if (phoneLabel) phoneLabel.textContent = "Phone support will be available soon";
    }
    var email = String(config.email || "").trim();
    var emailLink = document.getElementById("contact-email");
    var emailLabel = document.getElementById("contact-email-label");
    if (emailLink && email) {
      emailLink.href = "mailto:" + email;
      if (emailLabel) emailLabel.textContent = email;
    } else if (emailLink) {
      emailLink.href = "#contact-form";
      emailLink.setAttribute("aria-label", "Email contact will be available soon");
      if (emailLabel) emailLabel.textContent = "Email support will be available soon";
    }
  }

  function setupCheckout() {
    var form = document.getElementById("checkout-form");
    if (!form) return;
    var upiLabel = document.getElementById("upi-id-display");
    var upiLink = document.getElementById("upi-app-link");
    if (config.upiId) {
      upiLabel.textContent = config.upiId;
      var total = cartTotal(cartItems());
      upiLink.href = "upi://pay?pa=" + encodeURIComponent(config.upiId) + "&pn=SS%20Creative&am=" + total + "&cu=INR&tn=SS%20Creative%20order";
      upiLink.hidden = false;
    }
    form.addEventListener("submit", function (event) {
      event.preventDefault();
      var status = document.getElementById("checkout-status");
      var items = cartItems();
      status.classList.remove("is-error");
      if (!items.length) {
        status.classList.add("is-error");
        status.textContent = "Your cart is empty. Add a little gift before checkout.";
        return;
      }
      var formData = new FormData(form);
      var lines = ["Hello SS Creative! I’d like to place this order:", ""];
      items.forEach(function (item) { lines.push("• " + item.product.name + " × " + item.quantity + " — " + formatINR(item.product.price * item.quantity)); });
      lines.push("", "Items total: " + formatINR(cartTotal(items)), "Name: " + formData.get("name"), "Phone: " + formData.get("phone"), "Delivery address: " + formData.get("address"), "Payment: " + formData.get("payment"));
      if (formData.get("payment") === "Online payment (UPI)") lines.push("UPI ID: " + (config.upiId || "Please share UPI payment details"));
      lines.push("", "Please confirm availability, shipping charges and delivery timing.");
      var url = whatsappURL(lines.join("\n"));
      window.open(url, "_blank", "noopener,noreferrer");
      if (config.whatsappNumber) {
        status.innerHTML = "Your order message is ready in WhatsApp. Send it there to request confirmation. <a href=\"" + escapeHTML(url) + "\" target=\"_blank\" rel=\"noopener noreferrer\">Open WhatsApp again</a>";
      } else {
        status.innerHTML = "WhatsApp is open with your order message ready. Choose SS Creative as the recipient to share your order. <a href=\"" + escapeHTML(url) + "\" target=\"_blank\" rel=\"noopener noreferrer\">Open WhatsApp again</a>";
      }
    });
  }

  function setupContactForm() {
    var form = document.getElementById("contact-form");
    if (!form) return;
    form.addEventListener("submit", function (event) {
      event.preventDefault();
      var data = new FormData(form);
      var message = ["Hello SS Creative!", "", "Name: " + data.get("name"), data.get("phone") ? "Phone: " + data.get("phone") : "", "Message: " + data.get("message")].filter(Boolean).join("\n");
      var url = whatsappURL(message);
      window.open(url, "_blank", "noopener,noreferrer");
      var status = document.getElementById("contact-status");
      status.classList.remove("is-error");
      status.innerHTML = "Your message is ready in WhatsApp. " + (!config.whatsappNumber ? "Choose SS Creative as the recipient to share it. " : "") + '<a href="' + escapeHTML(url) + '" target="_blank" rel="noopener noreferrer">Open WhatsApp again</a>';
    });
  }

  function setupReviewForm() {
    var form = document.getElementById("review-form");
    if (!form) return;
    form.addEventListener("submit", function (event) {
      event.preventDefault();
      var data = new FormData(form);
      var message = ["Hello SS Creative! I’d like to share a customer review.", "", "Name: " + data.get("name"), "Rating: " + data.get("rating"), "Review: " + data.get("message")].join("\n");
      var url = whatsappURL(message);
      window.open(url, "_blank", "noopener,noreferrer");
      var status = document.getElementById("review-status");
      status.classList.remove("is-error");
      status.innerHTML = "Your review is ready in WhatsApp. " + (!config.whatsappNumber ? "Choose SS Creative as the recipient to share it. " : "") + '<a href="' + escapeHTML(url) + '" target="_blank" rel="noopener noreferrer">Open WhatsApp again</a>';
    });
  }

  function setupMobileMenu() {
    var toggle = document.querySelector(".menu-toggle");
    var nav = document.getElementById("primary-nav");
    if (!toggle || !nav) return;
    function closeMenu() {
      toggle.setAttribute("aria-expanded", "false");
      toggle.setAttribute("aria-label", "Open navigation menu");
      nav.classList.remove("is-open");
    }
    toggle.addEventListener("click", function () {
      var isOpen = toggle.getAttribute("aria-expanded") === "true";
      toggle.setAttribute("aria-expanded", String(!isOpen));
      toggle.setAttribute("aria-label", isOpen ? "Open navigation menu" : "Close navigation menu");
      nav.classList.toggle("is-open", !isOpen);
    });
    nav.addEventListener("click", function (event) { if (event.target.closest("a")) closeMenu(); });
    document.addEventListener("click", function (event) {
      if (!nav.contains(event.target) && !toggle.contains(event.target)) closeMenu();
    });
    document.addEventListener("keydown", function (event) { if (event.key === "Escape") closeMenu(); });
  }

  function setupFooterYear() {
    document.querySelectorAll(".current-year").forEach(function (node) { node.textContent = String(new Date().getFullYear()); });
  }

  function init() {
    setupMobileMenu();
    setupCartActions();
    setupFeaturedProducts();
    setupShop();
    setupProductDetail();
    renderCart();
    renderCheckoutSummary();
    setupCheckout();
    setupContactForm();
    setupReviewForm();
    setupWhatsAppLinks();
    setupContactDetails();
    setupFooterYear();
    updateCartBadge();
  }

  window.addEventListener("storage", function () {
    updateCartBadge();
    renderCart();
    renderCheckoutSummary();
  });

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init);
  else init();
}());
