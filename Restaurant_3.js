// Product catalog
const products = {
    1: { id: 1, name: "Rajas Tacos", price: 16.99, category: "tacos" },
    2: { id: 2, name: "Grilled Chicken Tostada", price: 15.99, category: "tacos" },
    3: { id: 3, name: "Casa Sabor Bowl", price: 17.99, category: "tacos" },
    4: { id: 4, name: "Carne Asada Premium", price: 32.99, category: "entrees" },
    5: { id: 5, name: "Chile Relleno Elegante", price: 22.99, category: "entrees" },
    6: { id: 6, name: "Arroz con Pollo Moderno", price: 19.99, category: "entrees" },
    7: { id: 7, name: "Guacamole en Molcajete", price: 14.99, category: "appetizers" },
    8: { id: 8, name: "Trio de Salsas", price: 11.99, category: "appetizers" },
    9: { id: 9, name: "Queso Fundido al Tequila", price: 13.99, category: "appetizers" },
    10: { id: 10, name: "Casa Sabor Margarita", price: 12.99, category: "drinks" },
    11: { id: 11, name: "Aguas Frescas", price: 4.99, category: "drinks" },
    12: { id: 12, name: "Oaxaca Old Fashioned", price: 14.99, category: "drinks" }
};

// Discount codes
const discountCodes = {
    'SAVE10': { type: 'percent', value: 10 },
    'SAVE5': { type: 'dollar', value: 5 },
    'FREESHIP': { type: 'freedelivery', value: 0 }
};

// Cart state
let cart = [];
let discount = { code: null, amount: 0, type: null };
let tipPercent = 20;
let customTipAmount = 0;

// Initialize
document.addEventListener('DOMContentLoaded', function() {
    loadCart();
    updateCartCount();
    
    // Menu page category filtering
    const categoryBtns = document.querySelectorAll('.category-btn');
    categoryBtns.forEach(btn => {
        btn.addEventListener('click', function() {
            const category = this.getAttribute('data-category');
            filterMenu(category);
            categoryBtns.forEach(b => b.classList.remove('active'));
            this.classList.add('active');
        });
    });
    
    // Mobile menu toggle
    const menuToggle = document.getElementById('menuToggle');
    const navLinks = document.getElementById('navLinks');
    if (menuToggle) {
        menuToggle.addEventListener('click', function() {
            navLinks.classList.toggle('active');
            this.classList.toggle('active');
        });
    }
    
    // Navbar scroll effect
    window.addEventListener('scroll', function() {
        const navbar = document.getElementById('navbar');
        if (navbar) {
            if (window.scrollY > 50) {
                navbar.classList.add('scrolled');
            } else {
                navbar.classList.remove('scrolled');
            }
        }
    });
    
    // Page-specific initialization
    if (window.location.pathname.includes('cart.html')) {
        displayCart();
    } else if (window.location.pathname.includes('checkout.html')) {
        displayCheckoutSummary();
        calculateCheckoutTip();
    } else if (window.location.pathname.includes('confirmation.html')) {
        displayConfirmation();
    }
});

// Add to cart
function addToCart(productId) {
    const product = products[productId];
    if (!product) return;
    
    const existingItem = cart.find(item => item.id === productId);
    if (existingItem) {
        existingItem.quantity += 1;
    } else {
        cart.push({
            id: product.id,
            name: product.name,
            price: product.price,
            quantity: 1
        });
    }
    
    saveCart();
    updateCartCount();
    showAddedNotification(product.name);
}

// Remove from cart
function removeFromCart(productId) {
    cart = cart.filter(item => item.id !== productId);
    saveCart();
    updateCartCount();
    displayCart();
}

// Update quantity
function updateQuantity(productId, change) {
    const item = cart.find(item => item.id === productId);
    if (!item) return;
    
    item.quantity += change;
    if (item.quantity <= 0) {
        removeFromCart(productId);
    } else {
        saveCart();
        displayCart();
    }
}

// Save cart to localStorage
function saveCart() {
    localStorage.setItem('cart', JSON.stringify(cart));
    localStorage.setItem('discount', JSON.stringify(discount));
}

// Load cart from localStorage
function loadCart() {
    const savedCart = localStorage.getItem('cart');
    const savedDiscount = localStorage.getItem('discount');
    if (savedCart) {
        cart = JSON.parse(savedCart);
    }
    if (savedDiscount) {
        discount = JSON.parse(savedDiscount);
    }
}

// Update cart count
function updateCartCount() {
    const totalItems = cart.reduce((sum, item) => sum + item.quantity, 0);
    const cartCounts = document.querySelectorAll('.cart-count');
    cartCounts.forEach(el => {
        el.textContent = totalItems;
        el.style.display = totalItems > 0 ? 'flex' : 'none';
    });
}

// Display cart on cart page
function displayCart() {
    const cartItemsDiv = document.getElementById('cartItems');
    const emptyCart = document.getElementById('emptyCart');
    
    if (!cartItemsDiv) return;
    
    if (cart.length === 0) {
        cartItemsDiv.style.display = 'none';
        emptyCart.style.display = 'block';
        document.getElementById('checkoutBtn').disabled = true;
        return;
    }
    
    cartItemsDiv.style.display = 'block';
    emptyCart.style.display = 'none';
    document.getElementById('checkoutBtn').disabled = false;
    
    let html = '';
    cart.forEach(item => {
        html += `
            <div class="cart-item">
                <div class="cart-item-info">
                    <h3>${item.name}</h3>
                    <p class="cart-item-price">$${item.price.toFixed(2)} each</p>
                </div>
                <div class="cart-item-controls">
                    <div class="quantity-control">
                        <button onclick="updateQuantity(${item.id}, -1)" class="qty-btn">−</button>
                        <span class="quantity">${item.quantity}</span>
                        <button onclick="updateQuantity(${item.id}, 1)" class="qty-btn">+</button>
                    </div>
                    <p class="cart-item-total">$${(item.price * item.quantity).toFixed(2)}</p>
                    <button onclick="removeFromCart(${item.id})" class="remove-btn">Remove</button>
                </div>
            </div>
        `;
    });
    
    cartItemsDiv.innerHTML = html;
    calculateCartTotals();
}

// Calculate cart totals
function calculateCartTotals() {
    const subtotal = cart.reduce((sum, item) => sum + (item.price * item.quantity), 0);
    
    let discountAmount = 0;
    if (discount.code) {
        if (discount.type === 'percent') {
            discountAmount = subtotal * (discount.amount / 100);
        } else if (discount.type === 'dollar') {
            discountAmount = discount.amount;
        }
    }
    
    const subtotalAfterDiscount = subtotal - discountAmount;
    const tax = subtotalAfterDiscount * 0.086; // 8.6% tax
    
    let deliveryFee = 6.99;
    if (subtotalAfterDiscount >= 75) {
        deliveryFee = 0;
    } else if (subtotalAfterDiscount >= 40) {
        deliveryFee = 3.99;
    }
    
    if (discount.type === 'freedelivery') {
        deliveryFee = 0;
    }
    
    const total = subtotalAfterDiscount + tax + deliveryFee;
    
    document.getElementById('subtotal').textContent = `$${subtotal.toFixed(2)}`;
    document.getElementById('tax').textContent = `$${tax.toFixed(2)}`;
    document.getElementById('deliveryFee').textContent = deliveryFee === 0 ? 'FREE' : `$${deliveryFee.toFixed(2)}`;
    document.getElementById('total').textContent = `$${total.toFixed(2)}`;
    
    if (discount.code) {
        document.getElementById('discountLine').style.display = 'flex';
        document.getElementById('discount').textContent = `-$${discountAmount.toFixed(2)}`;
    } else {
        document.getElementById('discountLine').style.display = 'none';
    }
}

// Apply discount code
function applyDiscount() {
    const code = document.getElementById('discountCode').value.trim().toUpperCase();
    const message = document.getElementById('discountMessage');
    
    if (!code) {
        message.textContent = 'Please enter a discount code';
        message.className = 'discount-message error';
        return;
    }
    
    if (discountCodes[code]) {
        const discountInfo = discountCodes[code];
        discount = {
            code: code,
            amount: discountInfo.value,
            type: discountInfo.type
        };
        saveCart();
        calculateCartTotals();
        
        let successMsg = '';
        if (discountInfo.type === 'percent') {
            successMsg = `${discountInfo.value}% discount applied!`;
        } else if (discountInfo.type === 'dollar') {
            successMsg = `$${discountInfo.value} discount applied!`;
        } else if (discountInfo.type === 'freedelivery') {
            successMsg = 'Free delivery applied!';
        }
        
        message.textContent = successMsg;
        message.className = 'discount-message success';
    } else {
        message.textContent = 'Invalid discount code';
        message.className = 'discount-message error';
    }
}

// Proceed to checkout
function proceedToCheckout() {
    if (cart.length === 0) {
        alert('Your cart is empty');
        return;
    }
    window.location.href = 'checkout.html';
}

// Display checkout summary
function displayCheckoutSummary() {
    const itemsDiv = document.getElementById('checkoutItems');
    if (!itemsDiv) return;
    
    let html = '';
    cart.forEach(item => {
        html += `
            <div class="checkout-item">
                <span class="checkout-item-name">${item.name} × ${item.quantity}</span>
                <span class="checkout-item-price">$${(item.price * item.quantity).toFixed(2)}</span>
            </div>
        `;
    });
    
    itemsDiv.innerHTML = html;
    calculateCheckoutTotals();
}

// Calculate checkout totals
function calculateCheckoutTotals() {
    const subtotal = cart.reduce((sum, item) => sum + (item.price * item.quantity), 0);
    
    let discountAmount = 0;
    if (discount.code) {
        if (discount.type === 'percent') {
            discountAmount = subtotal * (discount.amount / 100);
        } else if (discount.type === 'dollar') {
            discountAmount = discount.amount;
        }
    }
    
    const subtotalAfterDiscount = subtotal - discountAmount;
    const tax = subtotalAfterDiscount * 0.086;
    
    let deliveryFee = 6.99;
    if (subtotalAfterDiscount >= 75) {
        deliveryFee = 0;
    } else if (subtotalAfterDiscount >= 40) {
        deliveryFee = 3.99;
    }
    
    if (discount.type === 'freedelivery') {
        deliveryFee = 0;
    }
    
    let tipAmount = 0;
    if (tipPercent > 0) {
        tipAmount = subtotalAfterDiscount * (tipPercent / 100);
    } else if (customTipAmount > 0) {
        tipAmount = customTipAmount;
    }
    
    const total = subtotalAfterDiscount + tax + deliveryFee + tipAmount;
    
    document.getElementById('checkoutSubtotal').textContent = `$${subtotal.toFixed(2)}`;
    document.getElementById('checkoutTax').textContent = `$${tax.toFixed(2)}`;
    document.getElementById('checkoutDeliveryFee').textContent = deliveryFee === 0 ? 'FREE' : `$${deliveryFee.toFixed(2)}`;
    document.getElementById('checkoutTip').textContent = `$${tipAmount.toFixed(2)}`;
    document.getElementById('checkoutTotal').textContent = `$${total.toFixed(2)}`;
    
    if (discount.code) {
        document.getElementById('checkoutDiscountLine').style.display = 'flex';
        document.getElementById('checkoutDiscount').textContent = `-$${discountAmount.toFixed(2)}`;
    }
}

// Select tip
function selectTip(percent) {
    const tipBtns = document.querySelectorAll('.tip-btn');
    tipBtns.forEach(btn => btn.classList.remove('active'));
    
    const customTipField = document.getElementById('customTipField');
    
    if (percent === 'custom') {
        customTipField.style.display = 'block';
        tipPercent = 0;
        event.target.classList.add('active');
    } else {
        customTipField.style.display = 'none';
        tipPercent = percent;
        customTipAmount = 0;
        event.target.classList.add('active');
    }
    
    calculateCheckoutTip();
}

// Calculate checkout tip
function calculateCheckoutTip() {
    const subtotal = cart.reduce((sum, item) => sum + (item.price * item.quantity), 0);
    let discountAmount = 0;
    if (discount.code) {
        if (discount.type === 'percent') {
            discountAmount = subtotal * (discount.amount / 100);
        } else if (discount.type === 'dollar') {
            discountAmount = discount.amount;
        }
    }
    const subtotalAfterDiscount = subtotal - discountAmount;
    
    let tipAmount = 0;
    const customTipInput = document.getElementById('customTip');
    if (customTipInput && customTipInput.value) {
        tipAmount = parseFloat(customTipInput.value);
        customTipAmount = tipAmount;
    } else if (tipPercent > 0) {
        tipAmount = subtotalAfterDiscount * (tipPercent / 100);
    }
    
    const tipAmountEl = document.getElementById('tipAmount');
    if (tipAmountEl) {
        tipAmountEl.textContent = `$${tipAmount.toFixed(2)}`;
    }
    
    calculateCheckoutTotals();
}

// Toggle billing address
function toggleBillingAddress() {
    const checked = document.getElementById('sameAsDelivery').checked;
    const billingFields = document.getElementById('billingAddressFields');
    billingFields.style.display = checked ? 'none' : 'block';
    
    const billingInputs = billingFields.querySelectorAll('input');
    billingInputs.forEach(input => {
        input.required = !checked;
    });
}

// Submit order
function submitOrder(event) {
    event.preventDefault();
    
    const orderData = {
        items: cart,
        discount: discount,
        tipPercent: tipPercent,
        customTipAmount: customTipAmount,
        deliveryAddress: {
            firstName: document.getElementById('firstName').value,
            lastName: document.getElementById('lastName').value,
            email: document.getElementById('email').value,
            phone: document.getElementById('phone').value,
            address: document.getElementById('deliveryAddress').value,
            city: document.getElementById('deliveryCity').value,
            state: document.getElementById('deliveryState').value,
            zip: document.getElementById('deliveryZip').value,
            instructions: document.getElementById('deliveryInstructions').value
        }
    };
    
    localStorage.setItem('lastOrder', JSON.stringify(orderData));
    
    // Clear cart
    cart = [];
    discount = { code: null, amount: 0, type: null };
    saveCart();
    
    window.location.href = 'confirmation.html';
}

// Display confirmation
function displayConfirmation() {
    const orderData = JSON.parse(localStorage.getItem('lastOrder'));
    if (!orderData) {
        window.location.href = 'index.html';
        return;
    }
    
    const orderNumber = Math.floor(Math.random() * 90000) + 10000;
    document.getElementById('orderNumber').textContent = `#${orderNumber}`;
    
    const address = orderData.deliveryAddress;
    document.getElementById('deliveryAddress').textContent = 
        `${address.address}, ${address.city}, ${address.state} ${address.zip}`;
    
    const itemsDiv = document.getElementById('confirmedItems');
    let html = '';
    orderData.items.forEach(item => {
        html += `
            <div class="confirmed-item">
                <span>${item.name} × ${item.quantity}</span>
                <span>$${(item.price * item.quantity).toFixed(2)}</span>
            </div>
        `;
    });
    itemsDiv.innerHTML = html;
    
    const subtotal = orderData.items.reduce((sum, item) => sum + (item.price * item.quantity), 0);
    
    let discountAmount = 0;
    if (orderData.discount.code) {
        if (orderData.discount.type === 'percent') {
            discountAmount = subtotal * (orderData.discount.amount / 100);
        } else if (orderData.discount.type === 'dollar') {
            discountAmount = orderData.discount.amount;
        }
    }
    
    const subtotalAfterDiscount = subtotal - discountAmount;
    const tax = subtotalAfterDiscount * 0.086;
    
    let deliveryFee = 6.99;
    if (subtotalAfterDiscount >= 75) {
        deliveryFee = 0;
    } else if (subtotalAfterDiscount >= 40) {
        deliveryFee = 3.99;
    }
    
    if (orderData.discount.type === 'freedelivery') {
        deliveryFee = 0;
    }
    
    let tipAmount = 0;
    if (orderData.customTipAmount > 0) {
        tipAmount = orderData.customTipAmount;
    } else if (orderData.tipPercent > 0) {
        tipAmount = subtotalAfterDiscount * (orderData.tipPercent / 100);
    }
    
    const total = subtotalAfterDiscount + tax + deliveryFee + tipAmount;
    
    document.getElementById('confirmSubtotal').textContent = `$${subtotal.toFixed(2)}`;
    document.getElementById('confirmTax').textContent = `$${tax.toFixed(2)}`;
    document.getElementById('confirmDeliveryFee').textContent = deliveryFee === 0 ? 'FREE' : `$${deliveryFee.toFixed(2)}`;
    document.getElementById('confirmTip').textContent = `$${tipAmount.toFixed(2)}`;
    document.getElementById('confirmTotal').textContent = `$${total.toFixed(2)}`;
    
    if (orderData.discount.code) {
        document.getElementById('confirmDiscountLine').style.display = 'flex';
        document.getElementById('confirmDiscount').textContent = `-$${discountAmount.toFixed(2)}`;
    }
}

// Filter menu
function filterMenu(category) {
    const menuItems = document.querySelectorAll('.menu-item');
    menuItems.forEach(item => {
        if (category === 'all' || item.getAttribute('data-category') === category) {
            item.style.display = 'block';
        } else {
            item.style.display = 'none';
        }
    });
}

// Show added notification
function showAddedNotification(productName) {
    // Simple alert for now - could be replaced with toast notification
    const notification = document.createElement('div');
    notification.className = 'add-notification';
    notification.textContent = `${productName} added to cart!`;
    document.body.appendChild(notification);
    
    setTimeout(() => {
        notification.remove();
    }, 2000);
}

// Format card number as user types
document.addEventListener('DOMContentLoaded', function() {
    const cardNumber = document.getElementById('cardNumber');
    if (cardNumber) {
        cardNumber.addEventListener('input', function(e) {
            let value = e.target.value.replace(/\s/g, '');
            let formattedValue = value.match(/.{1,4}/g)?.join(' ') || value;
            e.target.value = formattedValue;
        });
    }
    
    const cardExpiry = document.getElementById('cardExpiry');
    if (cardExpiry) {
        cardExpiry.addEventListener('input', function(e) {
            let value = e.target.value.replace(/\D/g, '');
            if (value.length >= 2) {
                value = value.slice(0, 2) + '/' + value.slice(2, 4);
            }
            e.target.value = value;
        });
    }
    
    const customTip = document.getElementById('customTip');
    if (customTip) {
        customTip.addEventListener('input', calculateCheckoutTip);
    }
});
