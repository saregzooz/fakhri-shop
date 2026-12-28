// script.js - generic shopping cart logic
(function () {
    'use strict';

    // LocalStorage key
    const STORAGE_KEY = 'fakhri_cart';

    // Cart state helpers
    function loadCart() {
        try {
            return JSON.parse(localStorage.getItem(STORAGE_KEY)) || {};
        } catch (e) {
            return {};
        }
    }

    function saveCart(cart) {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(cart));
    }

    function getCartCount(cart) {
        return Object.values(cart).reduce(function (sum, item) {
            return sum + (item.qty || 0);
        }, 0);
    }

    // Derive product info from existing DOM
    function getProductsFromDOM() {
        const cards = document.querySelectorAll('.product-card');
        const products = [];

        cards.forEach(function (card, index) {
            const img = card.querySelector('img');
            const priceEl = card.querySelector('.product-price');
            const btn = card.querySelector('.add-to-cart');

            if (!img || !priceEl || !btn) return;

            // Derive a stable unique id from the image src
            const src = img.getAttribute('src') || '';
            // Use a sanitized basename as id
            const id = src
                .replace(/^.*\//, '')   // keep basename
                .replace(/\.[^.]+$/, '') // remove extension
                .replace(/[^a-zA-Z0-9_-]/g, '_'); // sanitize

            const name = (img.getAttribute('alt') || '').trim() || ('محصول ' + (index + 1));
            const priceText = (priceEl.textContent || '').trim();
            const price = parseFloat(priceText.replace(/,/g, '')) || 0;

            products.push({
                id: id,
                name: name,
                price: price,
                image: src,
                btn: btn
            });
        });

        return products;
    }

    // Render cart badge count
    function updateCartBadge() {
        const cart = loadCart();
        const count = getCartCount(cart);
        let badge = document.getElementById('cartBadge');
        if (!badge) {
            badge = document.createElement('span');
            badge.id = 'cartBadge';
            badge.style.cssText = 'position:fixed;top:10px;left:10px;background:#af3d43;color:#fff;border-radius:50%;width:28px;height:28px;display:flex;align-items:center;justify-content:center;font-weight:bold;font-size:14px;z-index:9999;';
            document.body.appendChild(badge);
        }
        badge.textContent = count;
        badge.style.display = count > 0 ? 'flex' : 'none';
    }

    // Add to cart
    function addToCart(product) {
        const cart = loadCart();
        if (cart[product.id]) {
            cart[product.id].qty += 1;
        } else {
            cart[product.id] = {
                name: product.name,
                price: product.price,
                image: product.image,
                qty: 1
            };
        }
        saveCart(cart);
        updateCartBadge();
        showFeedback(product.name);
    }

    // Feedback toast
    function showFeedback(name) {
        let toast = document.getElementById('cartToast');
        if (!toast) {
            toast = document.createElement('div');
            toast.id = 'cartToast';
            toast.style.cssText = 'position:fixed;bottom:20px;left:50%;transform:translateX(-50%);background:#2b2f36;color:#fff;padding:10px 24px;border-radius:8px;font-size:15px;z-index:9999;opacity:0;transition:opacity .3s;';
            document.body.appendChild(toast);
        }
        toast.textContent = '«' + name + '» به سبد خرید اضافه شد';
        toast.style.opacity = '1';
        clearTimeout(toast._timer);
        toast._timer = setTimeout(function () {
            toast.style.opacity = '0';
        }, 1800);
    }

    // Initialise event listeners on all product cards
    function init() {
        const products = getProductsFromDOM();
        products.forEach(function (p) {
            p.btn.addEventListener('click', function () {
                addToCart(p);
            });
        });
        updateCartBadge();
    }

    // Expose cart to cart.html via storage events (same-origin)
    window.addEventListener('storage', updateCartBadge);

    document.addEventListener('DOMContentLoaded', init);
})();
