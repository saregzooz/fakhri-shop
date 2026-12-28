// cart.js - Reads cart, handles checkout, generates order message
(function () {
    'use strict';

    const STORAGE_KEY = 'fakhri_cart';
    const STORE_PHONE = '09966774724';
    const EITAA_LINK = 'https://eitaa.com';

    // DOM Elements
    const cartItemsEl = document.getElementById('cartItems');
    const cartTotalEl = document.getElementById('cartTotal');
    const checkoutContainer = document.getElementById('checkoutFormContainer');
    const checkoutForm = document.getElementById('checkoutForm');
    const successPanel = document.getElementById('orderSuccessPanel');
    const messageBox = document.getElementById('finalOrderMessage');
    const copyBtn = document.getElementById('copyBtn');
    const finishBtn = document.getElementById('finishOrderBtn');

    // --- Helpers ---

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

    function formatPrice(price) {
        return price.toLocaleString('fa-IR');
    }

    function escapeHtml(text) {
        if (!text) return '';
        return String(text)
            .replace(/&/g, "&amp;")
            .replace(/</g, "&lt;")
            .replace(/>/g, "&gt;")
            .replace(/"/g, "&quot;")
            .replace(/'/g, "&#039;");
    }

    function generateRef() {
        return 'F' + Date.now().toString().slice(-6);
    }

    // --- Rendering ---

    function render() {
        const cart = loadCart();
        const keys = Object.keys(cart);

        // Clear existing content
        cartItemsEl.innerHTML = '';
        cartTotalEl.textContent = '';
        
        // Reset UI state
        successPanel.style.display = 'none';
        checkoutContainer.style.display = 'none';
        checkoutForm.reset();

        if (keys.length === 0) {
            cartItemsEl.innerHTML = '<p class="cart-empty">سبد خرید شما خالی است.</p>';
            return;
        }

        let total = 0;
        let html = '';

        keys.forEach(function (id) {
            const item = cart[id];
            // Safety check for item structure
            if (!item || !item.name || !item.price) return;

            const lineTotal = item.price * item.qty;
            total += lineTotal;

            // Escape dynamic content to prevent XSS
            const safeName = escapeHtml(item.name);
            const safeImage = escapeHtml(item.image);
            
            html += `
                <div class="cart-item">
                    <img src="${safeImage}" alt="${safeName}" onerror="this.src='placeholder.png'">
                    <div class="cart-item-info">
                        <h3>${safeName}</h3>
                        <p>${formatPrice(item.price)} تومان</p>
                        <p style="font-size: 12px; margin-top: 5px;">تعداد: ${item.qty} | جمع جزء: ${formatPrice(lineTotal)}</p>
                    </div>
                    <button class="cart-item-remove" data-id="${id}">حذف</button>
                </div>
            `;
        });

        cartItemsEl.innerHTML = html;
        cartTotalEl.textContent = 'مجموع کل: ' + formatPrice(total) + ' تومان';

        // Show Checkout Form
        checkoutContainer.style.display = 'block';

        // Attach Remove Listeners
        cartItemsEl.querySelectorAll('.cart-item-remove').forEach(function (btn) {
            btn.addEventListener('click', function () {
                const id = this.getAttribute('data-id');
                removeFromCart(id);
            });
        });
    }

    function removeFromCart(id) {
        const cart = loadCart();
        delete cart[id];
        saveCart(cart);
        render(); // Re-render to update total and form visibility
    }

    // --- Checkout Logic ---

    async function handleSubmit(e) {
        e.preventDefault();

        const cart = loadCart();
        const keys = Object.keys(cart);
        if (keys.length === 0) return;

        // Gather Data
        const name = document.getElementById('fullName').value.trim();
        const phone = document.getElementById('phone').value.trim();
        const address = document.getElementById('address').value.trim();
        const note = document.getElementById('note').value.trim();

        // Validation (Simple)
        if (!name || !phone || !address) {
            alert('لطفاً تمام فیلدهای الزامی (نام، موبایل، آدرس) را پر کنید.');
            return;
        }
        if (!/^09[0-9]{9}$/.test(phone)) {
            alert('شماره موبایل باید با 09 شروع شده و شامل 11 رقم باشد.');
            return;
        }

        // ارسال سفارش به سرور تا ذخیره شود و کد پیگیری واقعی بگیرد
        let orderRef;
        try {
            const res = await fetch('/api/orders', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    customer: { name: name, phone: phone },
                    address: address + (note ? ' | توضیح: ' + note : ''),
                    items: keys.map(function (id) {
                        const it = cart[id];
                        return { id: id, name: it.name, price: it.price, qty: it.qty };
                    })
                })
            });
            const data = await res.json();
            if (!res.ok) {
                alert('خطا در ثبت سفارش: ' + (data.error || 'خطای سرور'));
                return;
            }
            orderRef = data.id;
        } catch (err) {
            alert('اتصال به سرور برقرار نشد. سرور روشن است؟');
            return;
        }

        // Generate Order Details
        const now = new Date();
        const dateStr = new Intl.DateTimeFormat('fa-IR').format(now);
        const timeStr = now.toLocaleTimeString('fa-IR');

        // Construct Message
        let itemsText = '';
        let grandTotal = 0;

        keys.forEach(id => {
            const item = cart[id];
            const lineTotal = item.price * item.qty;
            grandTotal += lineTotal;
            // Format: Name - Qty x Price = Total
            itemsText += `- ${item.name}: ${item.qty} عدد (${formatPrice(lineTotal)} تومان)\n`;
        });

        const message = `
سلام. سفارش جدید از فروشگاه سرگزوز فخری.
کد پیگیری: ${orderRef}
تاریخ: ${dateStr} - ساعت: ${timeStr}

مشخصات مشتری:
نام: ${name}
موبایل: ${phone}
آدرس: ${address}
${note ? 'توضیحات: ' + note : ''}

لیست اقلام:
${itemsText}
------------------------
مجموع کل: ${formatPrice(grandTotal)} تومان
        `.trim();

        // Update UI
        messageBox.value = message;
        checkoutContainer.style.display = 'none';
        successPanel.style.display = 'block';
    }

    function handleCopy() {
        messageBox.select();
        document.execCommand('copy');
        alert('متن پیام کپی شد. لطفاً آن را در ایتا پیست کنید.');
    }

    function handleFinish() {
        localStorage.removeItem(STORAGE_KEY);
        alert('سفارش با موفقیت ثبت شد. با تشکر از اعتماد شما.');
        window.location.href = 'index.html';
    }

    // --- Init ---

    document.addEventListener('DOMContentLoaded', function() {
        render();
        
        if (checkoutForm) {
            checkoutForm.addEventListener('submit', handleSubmit);
        }
        if (copyBtn) {
            copyBtn.addEventListener('click', handleCopy);
        }
        if (finishBtn) {
            finishBtn.addEventListener('click', handleFinish);
        }
    });

    window.addEventListener('storage', render);
})();
