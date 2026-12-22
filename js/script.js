const products = [
  { id: 1, name: "Блокнот Olive", category: "Бумага", price: 790, stock: 12, image: "notebook", alt: "Оливковый блокнот с резинкой" },
  { id: 2, name: "Планер недели", category: "Бумага", price: 590, stock: 15, image: "planner", alt: "Настольный планер на спирали" },
  { id: 3, name: "Пенал Terracotta", category: "Аксессуары", price: 890, stock: 9, image: "case", alt: "Терракотовый пенал на молнии" },
  { id: 4, name: "Перьевая ручка Noir", category: "Письмо", price: 1290, stock: 7, image: "pen", alt: "Чёрная перьевая ручка" },
  { id: 5, name: "Стакан для ручек", category: "Аксессуары", price: 690, stock: 10, image: "cup", alt: "Зелёный керамический стакан" },
  { id: 6, name: "Набор стикеров", category: "Бумага", price: 290, stock: 25, image: "notes", alt: "Три пастельных блока стикеров" },
  { id: 7, name: "Шоппер Linen", category: "Аксессуары", price: 990, stock: 8, image: "tote", alt: "Льняная сумка с ручками" },
  { id: 8, name: "Линеры Trio", category: "Письмо", price: 450, stock: 18, image: "liners", alt: "Три тонких ручки зелёного и бежевого цветов" },
  { id: 9, name: "Корректор", category: "Письмо", price: 150, stock: 10, image: "korrector", alt: "Фото корректора" }
];
const catalog = document.querySelector("#products");
const rows = document.querySelector("#price-rows");
const search = document.querySelector("#search");
const form = document.querySelector("#order-form");
const submit = document.querySelector("#submit-order");
const message = document.querySelector("#form-message");
const cartMessage = document.querySelector("#cart-message");
const cartItems = document.querySelector("#cart-items");
const theme = document.querySelector("#theme");
const cart = new Map();
let category = "all";
let ascending = true;
const money = value => new Intl.NumberFormat("ru-RU").format(value) + " ₽";

function make(tag, className, value) {
  const element = document.createElement(tag);
  if (className) { element.className = className; }
  if (value !== undefined) { element.textContent = value; }
  return element;
}

function addButton(product, label) {
  const button = make("button", "button button-primary", label);
  button.type = "button";
  button.addEventListener("click", () => addToCart(product));
  return button;
}

function makeCartControl(product, label = "В корзину +") {
  const control = make("div", "cart-control");
  control.dataset.product = product.id;
  const add = addButton(product, label);
  add.classList.add("card-add");
  const counter = make("div", "quantity-control");
  const minus = make("button", "button button-outline quantity-minus", "−");
  const count = make("span", "quantity-count", "0");
  const plus = make("button", "button button-outline quantity-plus", "+");
  minus.type = plus.type = "button";
  minus.setAttribute("aria-label", "Уменьшить количество: " + product.name);
  plus.setAttribute("aria-label", "Увеличить количество: " + product.name);
  count.setAttribute("aria-live", "polite");
  minus.addEventListener("click", () => removeFromCart(product));
  plus.addEventListener("click", () => addToCart(product));
  counter.append(minus, count, plus);
  control.append(add, counter);
  syncCartControl(control);
  return control;
}

function syncCartControl(control) {
  const item = cart.get(Number(control.dataset.product));
  const add = control.querySelector(".card-add");
  const counter = control.querySelector(".quantity-control");
  const minus = control.querySelector(".quantity-minus");
  const plus = control.querySelector(".quantity-plus");
  const count = control.querySelector(".quantity-count");
  const wasFocused = control.contains(document.activeElement);
  add.hidden = Boolean(item);
  counter.hidden = !item;
  if (item) {
    count.textContent = item.quantity;
    plus.disabled = item.quantity >= item.product.stock;
    if (wasFocused && document.activeElement === add) { minus.focus(); }
    if (wasFocused && document.activeElement === plus && plus.disabled) { minus.focus(); }
  } else if (wasFocused) {
    add.focus();
  }
}

function renderCatalog() {
  const query = search.value.trim().toLowerCase();
  const filtered = products.filter(product =>
    (category === "all" || product.category === category) &&
    product.name.toLowerCase().includes(query)
  );
  catalog.replaceChildren();
  document.querySelector("#results").textContent = "Найдено: " + filtered.length;
  if (filtered.length === 0) {
    catalog.append(make("p", "", "Товары не найдены. Измени запрос."));
  }
  filtered.forEach(product => {
    const card = make("article", "card");
    const image = make("img");
    image.src = "assets/images/" + product.image + ".webp";
    image.alt = product.alt;
    image.loading = "lazy";
    image.width = 437;
    image.height = 437;
    const content = make("div", "card-content");
    content.append(make("p", "", product.category), make("h3", "", product.name),
      make("strong", "", money(product.price)), makeCartControl(product));
    card.append(image, content);
    catalog.append(card);
  });
}

function renderTable() {
  rows.replaceChildren();
  const sorted = [...products].sort((a, b) => ascending ? a.price - b.price : b.price - a.price);
  sorted.forEach(product => {
    const row = make("tr");
    [product.id, product.name, product.category, product.price, product.stock + " шт."].forEach(value => row.append(make("td", "", value)));
    const action = make("td", "table-action");
    action.append(makeCartControl(product, "Добавить"));
    row.append(action);
    rows.append(row);
  });
}

function updateCart() {
  let total = 0;
  let quantity = 0;
  cart.forEach(item => {
    item.subtotal.textContent = money(item.product.price * item.quantity);
    total += item.product.price * item.quantity;
    quantity += item.quantity;
  });
  document.querySelector("#cart-count").textContent = quantity;
  document.querySelector("#cart-total").textContent = money(total);
  document.querySelector("#empty-cart").hidden = cart.size > 0;
  document.querySelectorAll(".cart-control").forEach(syncCartControl);
  validateForm(false);
}

function addToCart(product) {
  const existing = cart.get(product.id);
  if (existing) {
    if (existing.quantity >= product.stock) {
      cartMessage.textContent = "Достигнуто количество товара в наличии.";
      return;
    }
    existing.quantity += 1;
  } else {
    const row = make("li", "cart-item");
    const title = make("span", "item-name", product.name);
    const control = makeCartControl(product, "Добавить");
    const subtotal = make("strong", "", money(product.price));
    const removeButton = make("button", "button button-outline", "Удалить");
    removeButton.type = "button";
    removeButton.setAttribute("aria-label", "Удалить " + product.name);
    removeButton.addEventListener("click", () => removeFromCart(product, true));
    row.append(title, control, subtotal, removeButton);
    cartItems.append(row);
    cart.set(product.id, { product, quantity: 1, subtotal, row });
  }
  cartMessage.textContent = product.name + " добавлен в корзину.";
  updateCart();
}

function removeFromCart(product, all = false) {
  const item = cart.get(product.id);
  if (!item) { return; }
  if (all || item.quantity === 1) {
    item.row.remove();
    cart.delete(product.id);
    cartMessage.textContent = product.name + " удалён из корзины.";
  } else {
    item.quantity -= 1;
    cartMessage.textContent = "Количество товара уменьшено.";
  }
  updateCart();
}

function validateForm(showMessage) {
  const name = document.querySelector("#name").value.trim();
  const email = document.querySelector("#email");
  const day = document.querySelector("#day");
  const city = document.querySelector("#city");
  const consent = document.querySelector("#consent");
  const delivery = form.querySelector('input[name="delivery"]:checked');
  let error = "";
  if (cart.size === 0) { error = "Добавь хотя бы один товар в корзину."; }
  else if (name.length < 2) { error = "Введи имя (минимум 2 символа)."; }
  else if (!email.checkValidity() || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.value)) { error = "Введи корректный адрес электронной почты."; }
  else if (!day.checkValidity()) { error = "Укажи срок доставки от 1 до 14 дней."; }
  else if (!city.value || !delivery) { error = "Выбери город и способ получения."; }
  else if (!consent.checked) { error = "Подтверди оформление заказа."; }
  submit.disabled = Boolean(error);
  if (showMessage) {
    message.textContent = error || "Все поля заполнены. Можно оформить заказ.";
    message.classList.toggle("error", Boolean(error));
  }
  return !error;
}

document.querySelectorAll("[data-category]").forEach(button => {
  button.addEventListener("click", () => {
    category = button.dataset.category;
    document.querySelectorAll("[data-category]").forEach(chip => {
      const selected = chip === button;
      chip.classList.toggle("selected", selected);
      chip.setAttribute("aria-pressed", String(selected));
    });
    renderCatalog();
  });
});
search.addEventListener("input", renderCatalog);
document.querySelector("#sort-price").addEventListener("click", event => {
  ascending = !ascending;
  event.currentTarget.textContent = ascending ? "Цена ↑" : "Цена ↓";
  renderTable();
});
theme.addEventListener("click", () => {
  const dark = document.body.classList.toggle("dark");
  theme.textContent = dark ? "Светлая тема" : "Тёмная тема";
  theme.setAttribute("aria-pressed", String(dark));
});
form.addEventListener("input", () => validateForm(true));
form.addEventListener("change", () => validateForm(true));
form.addEventListener("submit", event => {
  event.preventDefault();
  if (!validateForm(true)) { return; }
  cart.forEach(item => item.row.remove());
  cart.clear();
  form.reset();
  cartMessage.textContent = "";
  updateCart();
  message.textContent = "Заказ успешно оформлен! Спасибо за покупку.";
  message.classList.remove("error");
});

renderCatalog();
renderTable();
updateCart();
