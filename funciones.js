// NER GAMES STORE - catálogo, filtros, moneda y carrito de pedidos por WhatsApp
const numeroWhatsapp = "5353959676";
const tasaCambio = 980;

const botonGeneral = document.getElementById("whatsapp-general");
if (botonGeneral) {
  const mensajeGeneral = "Hola, quiero información sobre los productos de NER GAMES STORE.";
  botonGeneral.href = `https://wa.me/${numeroWhatsapp}?text=${encodeURIComponent(mensajeGeneral)}`;
}

// Búsqueda y filtros
const buscador = document.getElementById("busqueda");
const botonesFiltro = document.querySelectorAll(".filtro");
const productosDOM = [...document.querySelectorAll(".producto")];
const mensajeSinResultados = document.getElementById("sin-resultados");
let categoriaActiva = "todos";

function actualizarCatalogo() {
  const termino = (buscador?.value || "").trim().toLocaleLowerCase("es");
  let visibles = 0;
  productosDOM.forEach((producto) => {
    const coincideCategoria = categoriaActiva === "todos" || producto.dataset.categoria === categoriaActiva;
    const coincideTexto = producto.textContent.toLocaleLowerCase("es").includes(termino);
    const mostrar = coincideCategoria && coincideTexto;
    producto.hidden = !mostrar;
    if (mostrar) visibles++;
  });
  if (mensajeSinResultados) mensajeSinResultados.hidden = visibles !== 0;
}

botonesFiltro.forEach((boton) => {
  boton.addEventListener("click", () => {
    categoriaActiva = boton.dataset.categoria || "todos";
    botonesFiltro.forEach((otro) => otro.classList.toggle("activo", otro === boton));
    actualizarCatalogo();
  });
});
buscador?.addEventListener("input", actualizarCatalogo);
document.querySelectorAll("[data-ir-categoria]").forEach((enlace) => {
  enlace.addEventListener("click", () => {
    categoriaActiva = enlace.dataset.irCategoria;
    botonesFiltro.forEach((boton) => boton.classList.toggle("activo", boton.dataset.categoria === categoriaActiva));
    actualizarCatalogo();
  });
});

// Precios originales en USD: no se alteran los precios definidos en el catálogo.
productosDOM.forEach((producto, indice) => {
  const precioDOM = producto.querySelector(".precio");
  const valor = Number((precioDOM?.textContent || "").replace(/[^0-9.,]/g, "").replace(",", "."));
  producto.dataset.productId = String(indice);
  producto.dataset.precioUsd = Number.isFinite(valor) ? String(valor) : "0";
  const boton = producto.querySelector(".comprar");
  if (boton) {
    if (producto.dataset.stock === "available") {
      boton.textContent = "Añadir al carrito";
      boton.setAttribute("href", "#carrito");
      boton.addEventListener("click", (evento) => {
        evento.preventDefault();
        agregarAlCarrito(producto.dataset.productId);
      });
    } else {
      boton.textContent = "SOLD OUT";
      boton.removeAttribute("href");
      boton.classList.add("boton-agotado");
      boton.setAttribute("aria-label", "Producto agotado");
      boton.setAttribute("aria-disabled", "true");
    }

    // Opción de consulta por WhatsApp disponible en todos los productos.
    const nombreProducto = producto.querySelector("h3")?.textContent.trim() || "este producto";
    const consulta = document.createElement("a");
    consulta.className = "btn boton-consultar";
    consulta.textContent = "Consultar";
    consulta.href = `https://wa.me/${numeroWhatsapp}?text=${encodeURIComponent(`Hola, quisiera consultar sobre: ${nombreProducto}.`)}`;
    consulta.target = "_blank";
    consulta.rel = "noopener";
    boton.insertAdjacentElement("afterend", consulta);
  }
  if (producto.dataset.stock !== "available") {
    const etiqueta = document.createElement("span");
    etiqueta.className = "estado-stock";
    etiqueta.textContent = "SOLD OUT";
    producto.querySelector(".producto-info")?.insertBefore(etiqueta, producto.querySelector(".precio"));
  }
});

// Carrito persistente en el navegador
const CLAVE_CARRITO = "nerGamesCarritoV1";
let carrito = cargarCarrito();
let monedaActual = "USD";

function cargarCarrito() {
  try {
    const guardado = JSON.parse(localStorage.getItem(CLAVE_CARRITO) || "{}");
    if (!guardado || typeof guardado !== "object" || Array.isArray(guardado)) return {};
    const limpio = {};
    Object.entries(guardado).forEach(([id, cantidad]) => {
      if (productosDOM[Number(id)] && Number.isInteger(cantidad) && cantidad > 0 && cantidad <= 99) limpio[id] = cantidad;
    });
    return limpio;
  } catch (_) { return {}; }
}
function guardarCarrito() {
  try { localStorage.setItem(CLAVE_CARRITO, JSON.stringify(carrito)); } catch (_) { /* El carrito sigue funcionando durante esta visita. */ }
}
function datosProducto(id) {
  const producto = productosDOM[Number(id)];
  if (!producto) return null;
  return {
    id,
    nombre: producto.querySelector("h3")?.textContent.trim() || "Producto",
    precio: Number(producto.dataset.precioUsd) || 0
  };
}
function formatoDinero(usd) {
  if (monedaActual === "CUP") return `${Math.round(usd * tasaCambio).toLocaleString("es-ES")} CUP`;
  return `${usd.toLocaleString("es-ES", {maximumFractionDigits: 2})} USD`;
}
function agregarAlCarrito(id) {
  carrito[id] = Math.min(99, (carrito[id] || 0) + 1);
  guardarCarrito();
  actualizarCarrito();
  const boton = productosDOM[Number(id)]?.querySelector(".comprar");
  if (boton) {
    const textoOriginal = "Añadir al carrito";
    boton.textContent = "Añadido ✓";
    window.setTimeout(() => { boton.textContent = textoOriginal; }, 1200);
  }
}
function cambiarCantidad(id, cambio) {
  const nueva = (carrito[id] || 0) + cambio;
  if (nueva <= 0) delete carrito[id];
  else carrito[id] = Math.min(99, nueva);
  guardarCarrito();
  actualizarCarrito();
}
function eliminarProducto(id) {
  delete carrito[id];
  guardarCarrito();
  actualizarCarrito();
}

// Controles del carrito
const botonCarrito = document.createElement("button");
botonCarrito.type = "button";
botonCarrito.className = "boton-carrito";
botonCarrito.setAttribute("aria-label", "Abrir carrito de compras");
botonCarrito.innerHTML = '🛒 Carrito <span id="contador-carrito">0</span>';
document.querySelector(".header")?.appendChild(botonCarrito);

const capaCarrito = document.createElement("div");
capaCarrito.className = "capa-carrito";
capaCarrito.id = "carrito";
capaCarrito.hidden = true;
capaCarrito.innerHTML = `
  <section class="panel-carrito" role="dialog" aria-modal="true" aria-labelledby="titulo-carrito">
    <div class="cabecera-carrito"><h2 id="titulo-carrito">Tu carrito</h2><button type="button" class="cerrar-carrito" aria-label="Cerrar carrito">×</button></div>
    <div id="articulos-carrito" class="articulos-carrito" aria-live="polite"></div>
    <div class="resumen-carrito"><span>Total del pedido</span><strong id="total-carrito">0 USD</strong></div>
    <form id="formulario-pedido" class="formulario-pedido">
      <h3>Información del comprador</h3>
      <label>Nombre y apellidos<input name="nombre" type="text" autocomplete="name" maxlength="80" required placeholder="Tu nombre"></label>
      <label>Número de teléfono<input name="telefono" type="tel" autocomplete="tel" inputmode="tel" maxlength="25" required placeholder="Tu número de contacto"></label>
      <label>Dirección de entrega <span>(opcional)</span><textarea name="direccion" rows="2" maxlength="180" placeholder="Localidad, calle o punto de entrega"></textarea></label>
      <p class="nota-pedido">Al pulsar el botón se abrirá WhatsApp con el pedido y los datos que escribiste. Tendrás que pulsar Enviar.</p>
      <button type="submit" class="btn enviar-pedido">Comprar por WhatsApp</button>
      <button type="button" id="vaciar-carrito" class="vaciar-carrito">Vaciar carrito</button>
    </form>
  </section>`;
document.body.appendChild(capaCarrito);

function abrirCarrito() {
  capaCarrito.hidden = false;
  document.body.classList.add("carrito-abierto");
  capaCarrito.querySelector(".cerrar-carrito")?.focus();
}
function cerrarCarrito() {
  capaCarrito.hidden = true;
  document.body.classList.remove("carrito-abierto");
  botonCarrito.focus();
}
botonCarrito.addEventListener("click", abrirCarrito);
capaCarrito.querySelector(".cerrar-carrito").addEventListener("click", cerrarCarrito);
capaCarrito.addEventListener("click", (evento) => { if (evento.target === capaCarrito) cerrarCarrito(); });
document.addEventListener("keydown", (evento) => { if (evento.key === "Escape" && !capaCarrito.hidden) cerrarCarrito(); });

function actualizarCarrito() {
  const cantidadTotal = Object.values(carrito).reduce((suma, cantidad) => suma + cantidad, 0);
  const contador = document.getElementById("contador-carrito");
  if (contador) contador.textContent = String(cantidadTotal);
  const contenedor = document.getElementById("articulos-carrito");
  const totalDOM = document.getElementById("total-carrito");
  let totalUsd = 0;
  contenedor.innerHTML = "";
  const ids = Object.keys(carrito);
  if (!ids.length) {
    contenedor.innerHTML = '<p class="carrito-vacio">Tu carrito está vacío. Añade productos del catálogo para comenzar.</p>';
  }
  ids.forEach((id) => {
    const producto = datosProducto(id);
    if (!producto) return;
    const cantidad = carrito[id];
    totalUsd += producto.precio * cantidad;
    const fila = document.createElement("article");
    fila.className = "fila-carrito";
    const info = document.createElement("div");
    info.className = "info-fila-carrito";
    const nombre = document.createElement("strong");
    nombre.textContent = producto.nombre;
    const subtotal = document.createElement("span");
    subtotal.textContent = `Subtotal: ${formatoDinero(producto.precio * cantidad)}`;
    info.append(nombre, subtotal);
    const acciones = document.createElement("div");
    acciones.className = "acciones-cantidad";
    const menos = document.createElement("button");
    menos.type = "button"; menos.textContent = "−"; menos.setAttribute("aria-label", `Disminuir ${producto.nombre}`);
    menos.addEventListener("click", () => cambiarCantidad(id, -1));
    const numero = document.createElement("span"); numero.textContent = String(cantidad);
    const mas = document.createElement("button");
    mas.type = "button"; mas.textContent = "+"; mas.setAttribute("aria-label", `Aumentar ${producto.nombre}`);
    mas.addEventListener("click", () => cambiarCantidad(id, 1));
    const quitar = document.createElement("button");
    quitar.type = "button"; quitar.className = "quitar-producto"; quitar.textContent = "Quitar";
    quitar.addEventListener("click", () => eliminarProducto(id));
    acciones.append(menos, numero, mas, quitar);
    fila.append(info, acciones);
    contenedor.appendChild(fila);
  });
  totalDOM.textContent = formatoDinero(totalUsd);
  const enviar = capaCarrito.querySelector(".enviar-pedido");
  enviar.disabled = ids.length === 0;
  enviar.setAttribute("aria-disabled", String(ids.length === 0));
}

capaCarrito.querySelector("#vaciar-carrito").addEventListener("click", () => {
  carrito = {};
  guardarCarrito();
  actualizarCarrito();
});

capaCarrito.querySelector("#formulario-pedido").addEventListener("submit", (evento) => {
  evento.preventDefault();
  if (!Object.keys(carrito).length) return;
  const formulario = evento.currentTarget;
  if (!formulario.reportValidity()) return;
  const datos = new FormData(formulario);
  const nombre = String(datos.get("nombre") || "").trim();
  const telefono = String(datos.get("telefono") || "").trim();
  const direccion = String(datos.get("direccion") || "").trim();
  if (!nombre || !telefono) return;
  const lineas = [
    "🛒 NUEVO PEDIDO - NER GAMES",
    "",
    `👤 Cliente: ${nombre}`,
    `📞 Teléfono: ${telefono}`,
    direccion ? `📍 Dirección de entrega: ${direccion}` : "",
    "",
    "📦 PRODUCTOS:"
  ];
  let totalUsd = 0;
  Object.entries(carrito).forEach(([id, cantidad]) => {
    const producto = datosProducto(id);
    if (!producto) return;
    const subtotal = producto.precio * cantidad;
    totalUsd += subtotal;
    lineas.push(`• ${producto.nombre} x ${cantidad} — ${formatoDinero(subtotal)}`);
  });
  lineas.push("", `💰 TOTAL: ${formatoDinero(totalUsd)}`, "", "Pedido pendiente de confirmación.");
  const url = `https://wa.me/${numeroWhatsapp}?text=${encodeURIComponent(lineas.filter(Boolean).join("\n"))}`;
  window.location.href = url;
});

// Cambio de moneda USD / CUP
const botonMoneda = document.getElementById("cambiar-moneda");
const avisoMoneda = document.getElementById("aviso-moneda");
const precios = document.querySelectorAll(".producto .precio");
precios.forEach((precio) => {
  const valor = Number(precio.textContent.replace(/[^\d.,]/g, "").replace(",", "."));
  precio.dataset.usd = String(Number.isFinite(valor) ? valor : 0);
});
function actualizarMoneda() {
  precios.forEach((precio) => {
    const usd = Number(precio.dataset.usd);
    precio.textContent = monedaActual === "CUP"
      ? `${Math.round(usd * tasaCambio).toLocaleString("es-ES")} CUP`
      : `${usd.toLocaleString("es-ES")} USD`;
  });
  if (botonMoneda) botonMoneda.textContent = monedaActual === "USD" ? "Mostrar precios en CUP" : "Mostrar precios en USD";
  if (avisoMoneda) avisoMoneda.textContent = `Tasa: 1 USD = ${tasaCambio} CUP`;
  actualizarCarrito();
}
if (botonMoneda) {
  botonMoneda.addEventListener("click", () => {
    monedaActual = monedaActual === "USD" ? "CUP" : "USD";
    actualizarMoneda();
  });
}
actualizarCatalogo();
actualizarCarrito();
