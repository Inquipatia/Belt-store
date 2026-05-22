/* Declara las variables asignándolas a las variables locales correspondientes */
document.addEventListener('DOMContentLoaded', () => {
	const cartButtons = document.querySelectorAll('.add-cart');
	const cartCounter = document.querySelector('.content-shopping-cart .number');
	const cartIcon = document.querySelector('.container-user .fa-basket-shopping');
	const searchForm = document.querySelector('.search-form');
	const searchInput = document.querySelector('.search-form input');
	const optionButtons = document.querySelectorAll('.container-options span');
	const categoryCards = document.querySelectorAll('.card-category');

	let cart = JSON.parse(localStorage.getItem('baristasCart')) || [];

	/* ********************************** */
	/*          LOGIN / USERS LOGIC       */
	/* ********************************** */

	const demoUsers = [
		{
			name: 'Cliente Baristas',
			email: 'cliente@baristas.cl',
			password: '1234',
			role: 'cliente',
		},
		{
			name: 'Vendedor Baristas',
			email: 'vendedor@baristas.cl',
			password: '1234',
			role: 'vendedor',
		},
	];

	const getCurrentUser = () => {
		return JSON.parse(localStorage.getItem('baristasCurrentUser')) || null;
	};

	const saveCurrentUser = user => {
		localStorage.setItem('baristasCurrentUser', JSON.stringify(user));
	};

	const logoutUser = () => {
		localStorage.removeItem('baristasCurrentUser');
		window.location.href = 'login.html';
	};

	const isCustomerPage = () => {
		return document.body.dataset.page === 'customer';
	};

	const isSellerPage = () => {
		return document.body.dataset.page === 'seller';
	};

	const protectPage = () => {
		const currentUser = getCurrentUser();

		if (isCustomerPage() && (!currentUser || currentUser.role !== 'cliente')) {
			window.location.href = 'login.html';
			return false;
		}

		if (isSellerPage() && (!currentUser || currentUser.role !== 'vendedor')) {
			window.location.href = 'login.html';
			return false;
		}

		return true;
	};

	const initLoginPage = () => {
		const loginForm = document.getElementById('loginForm');
		if (!loginForm) return;

		const loginEmail = document.getElementById('loginEmail');
		const loginPassword = document.getElementById('loginPassword');
		const loginError = document.getElementById('loginError');

		loginForm.addEventListener('submit', event => {
			event.preventDefault();

			const email = loginEmail.value.trim().toLowerCase();
			const password = loginPassword.value.trim();

			const user = demoUsers.find(
				item => item.email === email && item.password === password
			);

			if (!user) {
				loginError.textContent = 'Correo o contraseña incorrectos.';
				return;
			}

			const userSession = {
				name: user.name,
				email: user.email,
				role: user.role,
			};

			saveCurrentUser(userSession);

			if (user.role === 'vendedor') {
				window.location.href = 'vendedor.html';
				return;
			}

			window.location.href = 'mi-cuenta.html';
		});
	};

	const updateHeaderByRole = () => {
		const currentUser = getCurrentUser();
		const cartButton = document.querySelector('.container-user .fa-basket-shopping');
		const cartText = document.querySelector('.content-shopping-cart');
		const userLink = document.querySelector('.user-link');

		if (isSellerPage() || currentUser?.role === 'vendedor') {
			if (cartButton) cartButton.style.display = 'none';
			if (cartText) cartText.style.display = 'none';

			if (userLink) {
				userLink.href = 'vendedor.html';
				userLink.title = 'Panel vendedor';
			}
		}
	};

	/* ********************************** */
	/*             HELPERS                */
	/* ********************************** */

	const normalizeText = text => {
		return text
			.toLowerCase()
			.normalize('NFD')
			.replace(/[\u0300-\u036f]/g, '')
			.trim();
	};

	const normalizeImagePath = img => {
		if (!img) return '';

		if (img.startsWith('img/')) {
			return `../${img}`;
		}

		return img;
	};

	const getProductInfo = productCard => {
		const name = productCard.querySelector('h3')?.textContent.trim() || 'Producto';
		let img = productCard.querySelector('img')?.getAttribute('src') || '';

		const priceText =
			productCard.querySelector('.price')?.childNodes[0]?.textContent.trim() || '$0';

		const price = Number(priceText.replace('$', '').replace(',', '.')) || 0;
		const oldPrice = productCard.querySelector('.price span')?.textContent.trim() || '';
		const discount = productCard.querySelector('.discount')?.textContent.trim() || '';

		img = normalizeImagePath(img);

		return {
			id: normalizeText(name).replace(/\s+/g, '-'),
			name,
			img,
			price,
			oldPrice,
			discount,
			quantity: 1,
		};
	};

	/* ********************************** */
	/*             CART LOGIC             */
	/* ********************************** */

	const saveCart = () => {
		localStorage.setItem('baristasCart', JSON.stringify(cart));
	};

	const getCartTotalItems = () => {
		return cart.reduce((total, item) => total + item.quantity, 0);
	};

	const getCartTotalPrice = () => {
		return cart.reduce((total, item) => total + item.price * item.quantity, 0);
	};

	const updateCartCounter = () => {
		if (cartCounter) {
			cartCounter.textContent = `(${getCartTotalItems()})`;
		}
	};

	const showToast = message => {
		const oldToast = document.querySelector('.cart-toast');
		if (oldToast) oldToast.remove();

		const toast = document.createElement('div');
		toast.className = 'cart-toast';
		toast.textContent = message;

		document.body.appendChild(toast);

		setTimeout(() => {
			toast.classList.add('show');
		}, 50);

		setTimeout(() => {
			toast.classList.remove('show');
			setTimeout(() => toast.remove(), 300);
		}, 2200);
	};

	const addToCart = product => {
		const currentUser = getCurrentUser();

		if (isSellerPage() || currentUser?.role === 'vendedor') {
			showToast('El vendedor no puede agregar productos al carrito');
			return;
		}

		const existingProduct = cart.find(item => item.id === product.id);

		if (existingProduct) {
			existingProduct.quantity += 1;
		} else {
			cart.push(product);
		}

		saveCart();
		updateCartCounter();
		renderCartModal();
		showToast(`${product.name} agregado al carrito`);
	};

	const increaseQuantity = productId => {
		const product = cart.find(item => item.id === productId);
		if (!product) return;

		product.quantity += 1;
		saveCart();
		updateCartCounter();
		renderCartModal();
	};

	const decreaseQuantity = productId => {
		const product = cart.find(item => item.id === productId);
		if (!product) return;

		if (product.quantity > 1) {
			product.quantity -= 1;
		} else {
			cart = cart.filter(item => item.id !== productId);
		}

		saveCart();
		updateCartCounter();
		renderCartModal();
	};

	const removeFromCart = productId => {
		cart = cart.filter(item => item.id !== productId);
		saveCart();
		updateCartCounter();
		renderCartModal();
		showToast('Producto eliminado del carrito');
	};

	const clearCart = () => {
		cart = [];
		saveCart();
		updateCartCounter();
		renderCartModal();
		showToast('Carrito vaciado');
	};

	/* ********************************** */
	/*             ORDERS LOGIC           */
	/* ********************************** */

	const getOrders = () => {
		return JSON.parse(localStorage.getItem('baristasOrders')) || [];
	};

	const saveOrders = orders => {
		localStorage.setItem('baristasOrders', JSON.stringify(orders));
	};

	const createOrderFromCart = () => {
		if (cart.length === 0) {
			showToast('Tu carrito está vacío');
			return;
		}

		const currentUser = getCurrentUser();

		if (!currentUser || currentUser.role !== 'cliente') {
			showToast('Debes iniciar sesión como cliente para comprar');

			setTimeout(() => {
				window.location.href = 'login.html';
			}, 900);

			return;
		}

		const orders = getOrders();

		const newOrder = {
			id: `ORD-${Date.now()}`,
			date: new Date().toLocaleString('es-CL'),
			status: 'Pendiente',
			customerName: currentUser.name,
			customerEmail: currentUser.email,
			favorite: false,
			items: cart.map(item => ({
				id: item.id,
				name: item.name,
				img: normalizeImagePath(item.img),
				price: item.price,
				quantity: item.quantity,
			})),
			total: getCartTotalPrice(),
		};

		orders.unshift(newOrder);
		saveOrders(orders);

		cart = [];
		saveCart();
		updateCartCounter();
		renderCartModal();
		closeCartModal();

		showToast('Pedido creado correctamente');

		setTimeout(() => {
			window.location.href = 'mi-cuenta.html';
		}, 900);
	};

	/* ********************************** */
	/*              CART MODAL            */
	/* ********************************** */

	const createCartModal = () => {
		if (isSellerPage()) return;

		const currentUser = getCurrentUser();

		if (currentUser?.role === 'vendedor') return;

		const existingModal = document.querySelector('.cart-modal');
		if (existingModal) return;

		const modal = document.createElement('div');
		modal.className = 'cart-modal';

		modal.innerHTML = `
			<div class="cart-overlay"></div>

			<aside class="cart-panel">
				<div class="cart-header">
					<h2>Tu carrito</h2>

					<button class="cart-close" type="button">
						<i class="fa-solid fa-xmark"></i>
					</button>
				</div>

				<div class="cart-items"></div>

				<div class="cart-footer">
					<div class="cart-total">
						<span>Total:</span>
						<strong class="cart-total-price">$0.00</strong>
					</div>

					<button class="cart-checkout" type="button">Finalizar compra</button>
					<button class="cart-clear" type="button">Vaciar carrito</button>
				</div>
			</aside>
		`;

		document.body.appendChild(modal);

		modal.querySelector('.cart-overlay').addEventListener('click', closeCartModal);
		modal.querySelector('.cart-close').addEventListener('click', closeCartModal);
		modal.querySelector('.cart-clear').addEventListener('click', clearCart);
		modal.querySelector('.cart-checkout').addEventListener('click', createOrderFromCart);
	};

	const openCartModal = () => {
		if (isSellerPage()) return;

		const currentUser = getCurrentUser();

		if (currentUser?.role === 'vendedor') {
			showToast('El vendedor no puede realizar compras desde esta vista');
			return;
		}

		const modal = document.querySelector('.cart-modal');
		if (!modal) return;

		renderCartModal();
		modal.classList.add('active');
		document.body.classList.add('cart-open');
	};

	const closeCartModal = () => {
		const modal = document.querySelector('.cart-modal');
		if (!modal) return;

		modal.classList.remove('active');
		document.body.classList.remove('cart-open');
	};

	const renderCartModal = () => {
		if (isSellerPage()) return;

		const currentUser = getCurrentUser();

		if (currentUser?.role === 'vendedor') return;

		const cartItemsContainer = document.querySelector('.cart-items');
		const cartTotalPrice = document.querySelector('.cart-total-price');

		if (!cartItemsContainer || !cartTotalPrice) return;

		if (cart.length === 0) {
			cartItemsContainer.innerHTML = `
				<div class="empty-cart">
					<i class="fa-solid fa-mug-hot"></i>
					<p>Tu carrito está vacío</p>
				</div>
			`;
		} else {
			cartItemsContainer.innerHTML = cart
				.map(item => {
					return `
						<div class="cart-item">
							<img src="${normalizeImagePath(item.img)}" alt="${item.name}">

							<div class="cart-item-info">
								<h3>${item.name}</h3>
								<p>$${item.price.toFixed(2)}</p>

								<div class="cart-quantity">
									<button class="decrease-quantity" data-id="${item.id}" type="button">-</button>
									<span>${item.quantity}</span>
									<button class="increase-quantity" data-id="${item.id}" type="button">+</button>
								</div>
							</div>

							<button class="remove-cart-item" data-id="${item.id}" type="button">
								<i class="fa-solid fa-trash"></i>
							</button>
						</div>
					`;
				})
				.join('');
		}

		cartTotalPrice.textContent = `$${getCartTotalPrice().toFixed(2)}`;

		document.querySelectorAll('.increase-quantity').forEach(button => {
			button.addEventListener('click', () => increaseQuantity(button.dataset.id));
		});

		document.querySelectorAll('.decrease-quantity').forEach(button => {
			button.addEventListener('click', () => decreaseQuantity(button.dataset.id));
		});

		document.querySelectorAll('.remove-cart-item').forEach(button => {
			button.addEventListener('click', () => removeFromCart(button.dataset.id));
		});
	};

	/* ********************************** */
	/*        PRODUCT DETAIL MODAL        */
	/* ********************************** */

	const productDescriptions = {
		'cafe-irish': {
			title: 'Cafe Irish',
			description:
				'Café intenso y cremoso con notas dulces, ideal para quienes buscan una bebida con carácter, aroma profundo y una textura suave al paladar.',
			category: 'Especial',
		},
		'cafe-ingles': {
			title: 'Cafe Inglés',
			description:
				'Bebida fría y cremosa con base de café, leche y toppings dulces. Perfecta para una experiencia refrescante y equilibrada.',
			category: 'Bebida fría',
		},
		'cafe-australiano': {
			title: 'Cafe Australiano',
			description:
				'Café suave con crema y notas dulces, pensado para quienes prefieren una preparación ligera, aromática y fácil de disfrutar.',
			category: 'Café caliente',
		},
		'cafe-helado': {
			title: 'Cafe Helado',
			description:
				'Café frío de textura ligera y sabor marcado, ideal para días cálidos o para quienes prefieren una bebida refrescante con energía.',
			category: 'Bebida fría',
		},
		'cafe-viena': {
			title: 'Cafe Viena',
			description:
				'Café elegante con crema, aroma suave y terminación dulce. Una opción clásica para disfrutar una preparación más delicada.',
			category: 'Especial',
		},
		'cafe-liqueurs': {
			title: 'Cafe Liqueurs',
			description:
				'Café especial con perfil dulce y cremoso, pensado para quienes buscan una bebida distinta, suave y con presentación atractiva.',
			category: 'Especial',
		},
	};

	const createProductDetailModal = () => {
		const existingModal = document.querySelector('.product-detail-modal');
		if (existingModal) return;

		const modal = document.createElement('div');
		modal.className = 'product-detail-modal';

		modal.innerHTML = `
			<div class="product-detail-overlay"></div>

			<article class="product-detail-card">
				<button class="product-detail-close" type="button">
					<i class="fa-solid fa-xmark"></i>
				</button>

				<div class="product-detail-image">
					<img src="" alt="">
				</div>

				<div class="product-detail-content">
					<span class="product-detail-category"></span>
					<h2></h2>
					<p class="product-detail-description"></p>

					<div class="product-detail-price-row">
						<strong class="product-detail-price"></strong>
						<span class="product-detail-old-price"></span>
					</div>

					<div class="product-detail-actions">
						<button class="product-detail-add-cart" type="button">
							<i class="fa-solid fa-basket-shopping"></i>
							Agregar al carrito
						</button>

						<button class="product-detail-secondary-close" type="button">
							Cerrar
						</button>
					</div>
				</div>
			</article>
		`;

		document.body.appendChild(modal);

		modal
			.querySelector('.product-detail-overlay')
			.addEventListener('click', closeProductDetailModal);

		modal
			.querySelector('.product-detail-close')
			.addEventListener('click', closeProductDetailModal);

		modal
			.querySelector('.product-detail-secondary-close')
			.addEventListener('click', closeProductDetailModal);
	};

	const openProductDetailModal = productCard => {
		const modal = document.querySelector('.product-detail-modal');
		if (!modal || !productCard) return;

		const product = getProductInfo(productCard);

		const productExtraInfo = productDescriptions[product.id] || {
			title: product.name,
			description:
				'Café preparado con ingredientes seleccionados, pensado para entregar una experiencia equilibrada entre sabor, aroma y presentación.',
			category: 'Producto',
		};

		const image = modal.querySelector('.product-detail-image img');
		const category = modal.querySelector('.product-detail-category');
		const title = modal.querySelector('.product-detail-content h2');
		const description = modal.querySelector('.product-detail-description');
		const price = modal.querySelector('.product-detail-price');
		const oldPrice = modal.querySelector('.product-detail-old-price');
		const addCartButton = modal.querySelector('.product-detail-add-cart');

		image.src = product.img;
		image.alt = product.name;
		category.textContent = productExtraInfo.category;
		title.textContent = productExtraInfo.title;
		description.textContent = productExtraInfo.description;
		price.textContent = `$${product.price.toFixed(2)}`;
		oldPrice.textContent = product.oldPrice || '';

		addCartButton.onclick = () => {
			addToCart(product);
			closeProductDetailModal();
		};

		modal.classList.add('active');
		document.body.classList.add('product-detail-open');
	};

	function closeProductDetailModal() {
		const modal = document.querySelector('.product-detail-modal');
		if (!modal) return;

		modal.classList.remove('active');
		document.body.classList.remove('product-detail-open');
	}

	const initProductDetailButtons = () => {
		const detailButtons = document.querySelectorAll('.button-group span:first-child');

		detailButtons.forEach(button => {
			button.addEventListener('click', event => {
				event.preventDefault();
				event.stopPropagation();

				const productCard = button.closest('.card-product');
				openProductDetailModal(productCard);
			});
		});
	};

	/* ********************************** */
	/*          ACCOUNT ORDERS PAGE       */
	/* ********************************** */

	const createEditOrderModal = () => {
		const existingModal = document.querySelector('.edit-order-modal');
		if (existingModal) return;

		const modal = document.createElement('div');
		modal.className = 'edit-order-modal';

		modal.innerHTML = `
			<div class="edit-order-overlay"></div>

			<article class="edit-order-card">
				<button class="edit-order-close" type="button">
					<i class="fa-solid fa-xmark"></i>
				</button>

				<div class="edit-order-header">
					<span>Editar pedido</span>
					<h2 id="editOrderTitle">Pedido</h2>
					<p>Modifica cantidades o elimina productos del pedido seleccionado.</p>
				</div>

				<div id="editOrderItems" class="edit-order-items"></div>

				<div class="edit-order-footer">
					<strong id="editOrderTotal">Total: $0.00</strong>

					<div class="edit-order-actions">
						<button id="saveEditOrder" type="button">Guardar cambios</button>
						<button id="cancelEditOrder" type="button">Cancelar</button>
					</div>
				</div>
			</article>
		`;

		document.body.appendChild(modal);

		modal.querySelector('.edit-order-overlay').addEventListener('click', closeEditOrderModal);
		modal.querySelector('.edit-order-close').addEventListener('click', closeEditOrderModal);
		modal.querySelector('#cancelEditOrder').addEventListener('click', closeEditOrderModal);
	};

	const closeEditOrderModal = () => {
		const modal = document.querySelector('.edit-order-modal');
		if (!modal) return;

		modal.classList.remove('active');
		document.body.classList.remove('edit-order-open');
	};

	const renderOrders = () => {
		const ordersContainer = document.getElementById('ordersContainer');
		const pendingOrdersCount = document.getElementById('pendingOrdersCount');
		const readyOrdersCount = document.getElementById('readyOrdersCount');
		const totalOrdersCount = document.getElementById('totalOrdersCount');
		const favoriteOrdersCount = document.getElementById('favoriteOrdersCount');

		if (!ordersContainer) return;

		const currentUser = getCurrentUser();
		const allOrders = getOrders();

		let orders = allOrders;

		if (isCustomerPage()) {
			orders = allOrders.filter(order => order.customerEmail === currentUser.email);
		}

		const pendingOrders = orders.filter(order => order.status === 'Pendiente');
		const readyOrders = orders.filter(order => order.status === 'Listo');
		const favoriteOrders = orders.filter(order => order.favorite);

		if (pendingOrdersCount) pendingOrdersCount.textContent = pendingOrders.length;
		if (readyOrdersCount) readyOrdersCount.textContent = readyOrders.length;
		if (totalOrdersCount) totalOrdersCount.textContent = orders.length;
		if (favoriteOrdersCount) favoriteOrdersCount.textContent = favoriteOrders.length;

		if (orders.length === 0) {
			ordersContainer.innerHTML = `
				<div class="empty-orders">
					<i class="fa-solid fa-mug-hot"></i>
					<h3>No tienes pedidos registrados</h3>
					<p>Agrega productos al carrito y finaliza una compra para ver tus pedidos aquí.</p>
					<a href="index.html#productos">Ver productos</a>
				</div>
			`;
			return;
		}

		ordersContainer.innerHTML = orders
			.map(order => {
				const itemsHtml = order.items
					.map(item => {
						return `
							<div class="order-product">
								<img src="${normalizeImagePath(item.img)}" alt="${item.name}">
								<div>
									<h4>${item.name}</h4>
									<p>${item.quantity} x $${item.price.toFixed(2)}</p>
								</div>
							</div>
						`;
					})
					.join('');

				return `
					<article class="order-card">
						<div class="order-card-header">
							<div>
								<span class="order-id">${order.id}</span>
								<h3>Pedido ${order.status}</h3>
								<p>${order.date}</p>
								<p><strong>Cliente:</strong> ${order.customerName || 'Cliente no registrado'}</p>
								<p><strong>Correo:</strong> ${order.customerEmail || 'Sin correo'}</p>
							</div>

							<span class="order-status ${order.status === 'Listo' ? 'ready' : 'pending'}">
								${order.status}
							</span>
						</div>

						<div class="order-products">
							${itemsHtml}
						</div>

						<div class="order-card-footer">
							<strong>Total: $${order.total.toFixed(2)}</strong>

							<div class="order-actions">
								${
									isSellerPage()
										? `
											<button class="mark-ready-button" data-id="${order.id}" type="button">
												Marcar listo
											</button>

											<button class="edit-order-button" data-id="${order.id}" type="button">
												Editar
											</button>

											<button class="delete-order-button" data-id="${order.id}" type="button">
												Eliminar
											</button>
										`
										: `
											<button class="favorite-order-button" data-id="${order.id}" type="button">
												${order.favorite ? 'Quitar favorito' : 'Agregar favorito'}
											</button>

											<button class="receipt-order-button" data-id="${order.id}" type="button">
												Ver comprobante
											</button>
										`
								}
							</div>
						</div>
					</article>
				`;
			})
			.join('');

		document.querySelectorAll('.mark-ready-button').forEach(button => {
			button.addEventListener('click', () => {
				const orderId = button.dataset.id;

				const updatedOrders = getOrders().map(order => {
					if (order.id === orderId) {
						return {
							...order,
							status: 'Listo',
						};
					}

					return order;
				});

				saveOrders(updatedOrders);
				renderOrders();
				showToast('Pedido marcado como listo');
			});
		});

		document.querySelectorAll('.delete-order-button').forEach(button => {
			button.addEventListener('click', () => {
				const orderId = button.dataset.id;
				const updatedOrders = getOrders().filter(order => order.id !== orderId);

				saveOrders(updatedOrders);
				renderOrders();
				showToast('Pedido eliminado');
			});
		});

		document.querySelectorAll('.edit-order-button').forEach(button => {
			button.addEventListener('click', () => {
				openEditOrderModal(button.dataset.id);
			});
		});

		document.querySelectorAll('.favorite-order-button').forEach(button => {
			button.addEventListener('click', () => {
				const orderId = button.dataset.id;

				const updatedOrders = getOrders().map(order => {
					if (order.id === orderId) {
						return {
							...order,
							favorite: !order.favorite,
						};
					}

					return order;
				});

				saveOrders(updatedOrders);
				renderOrders();
				showToast('Favoritos actualizados');
			});
		});

		document.querySelectorAll('.receipt-order-button').forEach(button => {
			button.addEventListener('click', () => {
				const orderId = button.dataset.id;
				const order = getOrders().find(order => order.id === orderId);

				if (!order) return;

				const productsText = order.items
					.map(
						item =>
							`${item.quantity}x ${item.name} - $${(item.price * item.quantity).toFixed(2)}`
					)
					.join('\n');

				alert(
					`Comprobante Baristas\n\n` +
						`Pedido: ${order.id}\n` +
						`Cliente: ${order.customerName}\n` +
						`Correo: ${order.customerEmail}\n` +
						`Fecha: ${order.date}\n` +
						`Estado: ${order.status}\n\n` +
						`Productos:\n${productsText}\n\n` +
						`Total: $${order.total.toFixed(2)}`
				);
			});
		});
	};

	const openEditOrderModal = orderId => {
		const modal = document.querySelector('.edit-order-modal');
		if (!modal) return;

		const orders = getOrders();
		const order = orders.find(order => order.id === orderId);

		if (!order) return;

		let editableItems = order.items.map(item => ({ ...item }));

		const editOrderTitle = modal.querySelector('#editOrderTitle');
		const editOrderItems = modal.querySelector('#editOrderItems');
		const editOrderTotal = modal.querySelector('#editOrderTotal');
		const saveEditOrder = modal.querySelector('#saveEditOrder');

		editOrderTitle.textContent = order.id;

		const calculateEditableTotal = () => {
			return editableItems.reduce((total, item) => {
				return total + item.price * item.quantity;
			}, 0);
		};

		const renderEditableItems = () => {
			if (editableItems.length === 0) {
				editOrderItems.innerHTML = `
					<div class="edit-order-empty">
						<i class="fa-solid fa-trash"></i>
						<p>Este pedido quedó sin productos.</p>
					</div>
				`;
			} else {
				editOrderItems.innerHTML = editableItems
					.map(item => {
						return `
							<div class="edit-order-item">
								<img src="${normalizeImagePath(item.img)}" alt="${item.name}">

								<div class="edit-order-item-info">
									<h3>${item.name}</h3>
									<p>$${item.price.toFixed(2)}</p>
								</div>

								<div class="edit-order-quantity">
									<button class="edit-decrease" data-id="${item.id}" type="button">-</button>
									<span>${item.quantity}</span>
									<button class="edit-increase" data-id="${item.id}" type="button">+</button>
								</div>

								<button class="edit-remove-item" data-id="${item.id}" type="button">
									<i class="fa-solid fa-trash"></i>
								</button>
							</div>
						`;
					})
					.join('');
			}

			editOrderTotal.textContent = `Total: $${calculateEditableTotal().toFixed(2)}`;

			modal.querySelectorAll('.edit-increase').forEach(button => {
				button.addEventListener('click', () => {
					const item = editableItems.find(item => item.id === button.dataset.id);
					if (!item) return;

					item.quantity += 1;
					renderEditableItems();
				});
			});

			modal.querySelectorAll('.edit-decrease').forEach(button => {
				button.addEventListener('click', () => {
					const item = editableItems.find(item => item.id === button.dataset.id);
					if (!item) return;

					if (item.quantity > 1) {
						item.quantity -= 1;
					} else {
						editableItems = editableItems.filter(item => item.id !== button.dataset.id);
					}

					renderEditableItems();
				});
			});

			modal.querySelectorAll('.edit-remove-item').forEach(button => {
				button.addEventListener('click', () => {
					editableItems = editableItems.filter(item => item.id !== button.dataset.id);
					renderEditableItems();
				});
			});
		};

		saveEditOrder.onclick = () => {
			const updatedOrders = getOrders();

			if (editableItems.length === 0) {
				const filteredOrders = updatedOrders.filter(order => order.id !== orderId);
				saveOrders(filteredOrders);
				closeEditOrderModal();
				renderOrders();
				showToast('Pedido eliminado');
				return;
			}

			const finalOrders = updatedOrders.map(order => {
				if (order.id !== orderId) return order;

				return {
					...order,
					items: editableItems,
					total: calculateEditableTotal(),
					status: 'Pendiente',
				};
			});

			saveOrders(finalOrders);
			closeEditOrderModal();
			renderOrders();
			showToast('Pedido actualizado');
		};

		renderEditableItems();

		modal.classList.add('active');
		document.body.classList.add('edit-order-open');
	};

	const initAccountPage = () => {
		const ordersContainer = document.getElementById('ordersContainer');
		const clearOrdersButton = document.querySelector('.clear-orders-button');

		if (!ordersContainer) return;

		createEditOrderModal();
		renderOrders();

		if (clearOrdersButton) {
			clearOrdersButton.addEventListener('click', () => {
				localStorage.removeItem('baristasOrders');
				renderOrders();
				showToast('Historial de pedidos vaciado');
			});
		}
	};

	/* ********************************** */
	/*             SEARCH LOGIC           */
	/* ********************************** */

	const filterProductsBySearch = searchValue => {
		const products = document.querySelectorAll('.card-product');
		const value = normalizeText(searchValue);

		products.forEach(product => {
			const name = normalizeText(product.querySelector('h3')?.textContent || '');
			const shouldShow = name.includes(value);

			product.style.display = shouldShow ? '' : 'none';
		});
	};

	const filterProductsByCategory = category => {
		const products = document.querySelectorAll('.card-product');
		const value = normalizeText(category);

		products.forEach(product => {
			const name = normalizeText(product.querySelector('h3')?.textContent || '');

			if (value === 'todos') {
				product.style.display = '';
				return;
			}

			const shouldShow = name.includes(value);
			product.style.display = shouldShow ? '' : 'none';
		});
	};

	const handleOptionFilter = clickedOption => {
		optionButtons.forEach(button => button.classList.remove('active'));
		clickedOption.classList.add('active');

		const optionText = normalizeText(clickedOption.textContent);

		const topProducts = document.querySelector('.top-products .container-products');
		const specials = document.querySelector('.specials .container-products');

		if (!topProducts || !specials) return;

		if (optionText.includes('destacados')) {
			topProducts.style.display = 'grid';
			specials.style.display = 'grid';
		}

		if (optionText.includes('recientes')) {
			topProducts.style.display = 'none';
			specials.style.display = 'grid';
		}

		if (optionText.includes('vendidos')) {
			topProducts.style.display = 'grid';
			specials.style.display = 'none';
		}
	};

	const scrollToProducts = () => {
		const productsSection = document.querySelector('.top-products');
		if (!productsSection) return;

		productsSection.scrollIntoView({
			behavior: 'smooth',
			block: 'start',
		});
	};

	/* ********************************** */
	/*          FOOTER INFO MODALS        */
	/* ********************************** */

	const footerModalContent = {
		delivery: {
			title: 'Información Delivery',
			icon: 'fa-solid fa-truck-fast',
			content:
				'Realizamos entregas programadas según la disponibilidad de la cafetería y la zona de despacho. Los pedidos se preparan cuidando temperatura, presentación y calidad para que recibas tu café en las mejores condiciones posibles.',
			extra:
				'Para pedidos sobre $150, el despacho puede aplicar como gratuito según cobertura. Los tiempos de entrega pueden variar dependiendo de la demanda y ubicación.',
		},
		privacy: {
			title: 'Políticas de Privacidad',
			icon: 'fa-solid fa-shield-halved',
			content:
				'La información entregada por el cliente se utiliza únicamente para gestionar pedidos, contacto, atención y mejoras en la experiencia de compra.',
			extra:
				'Baristas no comparte datos personales con terceros para fines comerciales externos. Los datos se mantienen protegidos y se usan solo dentro del proceso de atención.',
		},
		terms: {
			title: 'Términos y condiciones',
			icon: 'fa-solid fa-file-contract',
			content:
				'Al realizar una compra, el cliente confirma que revisó los productos seleccionados, cantidades y valores antes de finalizar el pedido.',
			extra:
				'Los pedidos pueden estar sujetos a disponibilidad. En caso de cambios o inconvenientes, el equipo de Baristas podrá contactar al cliente para coordinar una solución.',
		},
		contact: {
			title: 'Contáctanos',
			icon: 'fa-solid fa-headset',
			content:
				'Puedes comunicarte con nuestro equipo para resolver dudas sobre productos, pedidos, entregas o información general de la cafetería.',
			extra:
				'Teléfono: 123-456-7890 | Email: baristas@support.com | Dirección: 71 Pennington Lane Vernon Rockville, CT 06066',
		},
	};

	const createFooterInfoModal = () => {
		const existingModal = document.querySelector('.footer-info-modal');
		if (existingModal) return;

		const modal = document.createElement('div');
		modal.className = 'footer-info-modal';

		modal.innerHTML = `
			<div class="footer-info-overlay"></div>

			<article class="footer-info-card">
				<button class="footer-info-close" type="button">
					<i class="fa-solid fa-xmark"></i>
				</button>

				<div class="footer-info-icon">
					<i></i>
				</div>

				<div class="footer-info-content">
					<h2></h2>
					<p class="footer-info-main-text"></p>
					<p class="footer-info-extra-text"></p>
				</div>
			</article>
		`;

		document.body.appendChild(modal);

		modal
			.querySelector('.footer-info-overlay')
			.addEventListener('click', closeFooterInfoModal);

		modal
			.querySelector('.footer-info-close')
			.addEventListener('click', closeFooterInfoModal);
	};

	const openFooterInfoModal = modalType => {
		const modal = document.querySelector('.footer-info-modal');
		const modalInfo = footerModalContent[modalType];

		if (!modal || !modalInfo) return;

		const icon = modal.querySelector('.footer-info-icon i');
		const title = modal.querySelector('.footer-info-content h2');
		const mainText = modal.querySelector('.footer-info-main-text');
		const extraText = modal.querySelector('.footer-info-extra-text');

		icon.className = modalInfo.icon;
		title.textContent = modalInfo.title;
		mainText.textContent = modalInfo.content;
		extraText.textContent = modalInfo.extra;

		modal.classList.add('active');
		document.body.classList.add('footer-info-open');
	};

	function closeFooterInfoModal() {
		const modal = document.querySelector('.footer-info-modal');
		if (!modal) return;

		modal.classList.remove('active');
		document.body.classList.remove('footer-info-open');
	}

	const initFooterInfoLinks = () => {
		const footerLinks = document.querySelectorAll('.footer-info-link');

		footerLinks.forEach(link => {
			link.addEventListener('click', event => {
				event.preventDefault();

				const modalType = link.dataset.footerModal;
				openFooterInfoModal(modalType);
			});
		});
	};

	/* ********************************** */
	/*             EVENTS                 */
	/* ********************************** */

	cartButtons.forEach(button => {
		button.addEventListener('click', event => {
			event.stopPropagation();

			const productCard = button.closest('.card-product');
			if (!productCard) return;

			const product = getProductInfo(productCard);
			addToCart(product);
		});
	});

	if (cartIcon) {
		cartIcon.addEventListener('click', openCartModal);
	}

	if (searchForm && searchInput) {
		searchForm.addEventListener('submit', event => {
			event.preventDefault();
			filterProductsBySearch(searchInput.value);
			scrollToProducts();
		});

		searchInput.addEventListener('input', () => {
			filterProductsBySearch(searchInput.value);
		});
	}

	optionButtons.forEach(button => {
		button.addEventListener('click', () => handleOptionFilter(button));
	});

	categoryCards.forEach(categoryCard => {
		categoryCard.addEventListener('click', event => {
			const isLink = categoryCard.tagName.toLowerCase() === 'a';

			if (isLink) {
				return;
			}

			event.preventDefault();

			const categoryText = categoryCard.querySelector('p')?.textContent || '';
			filterProductsByCategory(categoryText.replace('Café', '').replace('Cafe', ''));
			scrollToProducts();
		});
	});

	/* ********************************** */
	/*             INIT                   */
	/* ********************************** */

	initLoginPage();

	if (!protectPage()) return;

	document.querySelectorAll('.logout-button').forEach(button => {
		button.addEventListener('click', logoutUser);
	});

	updateHeaderByRole();

	if (!isSellerPage() && getCurrentUser()?.role !== 'vendedor') {
		createCartModal();
	}

	createProductDetailModal();
	createFooterInfoModal();

	initProductDetailButtons();
	initFooterInfoLinks();
	initAccountPage();

	updateCartCounter();

	if (!isSellerPage() && getCurrentUser()?.role !== 'vendedor') {
		renderCartModal();
	}
});