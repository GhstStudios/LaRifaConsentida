const STORAGE_KEY = "larifaconsentida_rifas";

let rifas = [];
let rifaActivaId = null;
let participanteEditandoId = null;

const $ = (sel) => document.querySelector(sel);
const $$ = (sel) => document.querySelectorAll(sel);

function loadRifas() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    rifas = raw ? JSON.parse(raw) : [];
  } catch {
    rifas = [];
  }
}

function saveRifas() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(rifas));
}

function getRifaActiva() {
  return rifas.find((r) => r.id === rifaActivaId) ?? null;
}

function cartasOcupadas(rifa, excluirParticipanteId = null) {
  const ids = new Set();
  (rifa?.participantes ?? []).forEach((p) => {
    if (p.id === excluirParticipanteId) return;
    (p.cartas ?? []).forEach((id) => ids.add(id));
  });
  return ids;
}

function normalizarBusqueda(texto) {
  return texto
    .trim()
    .toLowerCase()
    .normalize("NFD")
    .replace(/\p{M}/gu, "");
}

function cartaCoincideBusqueda(carta, query) {
  if (!query) return true;
  const q = normalizarBusqueda(query);
  const idStr = String(carta.id);
  const nombre = normalizarBusqueda(carta.nombre);
  return idStr.includes(q) || nombre.includes(q);
}

function aplicarFiltroSelector() {
  const query = $("#buscar-cartas")?.value ?? "";
  const cont = $("#selector-cartas");
  if (!cont) return;
  let visibles = 0;
  cont.querySelectorAll(".chip-carta").forEach((chip) => {
    const match = cartaCoincideBusqueda(
      { id: parseInt(chip.dataset.id, 10), nombre: chip.dataset.nombre ?? "" },
      query
    );
    chip.classList.toggle("chip-carta--oculta", !match);
    if (match) visibles++;
  });
  const vacio = $("#filtro-cartas-vacio");
  if (vacio) vacio.classList.toggle("hidden", visibles > 0 || !query);
}

function aplicarFiltroTablero() {
  const query = $("#buscar-tablero")?.value ?? "";
  const grid = $("#grid-loteria");
  if (!grid) return;
  grid.querySelectorAll(".carta-loteria").forEach((el) => {
    const id = parseInt(el.dataset.id, 10);
    const carta = getCartaById(id);
    const match = carta ? cartaCoincideBusqueda(carta, query) : true;
    el.classList.toggle("carta-loteria--oculta", !match);
  });
}

function uid() {
  return `${Date.now()}-${Math.random().toString(36).slice(2, 9)}`;
}

// ——— Panel de rifas ———

function renderListaRifas() {
  const lista = $("#lista-rifas");
  const sinRifas = $("#sin-rifas");
  lista.innerHTML = "";

  if (rifas.length === 0) {
    sinRifas.classList.remove("hidden");
    return;
  }
  sinRifas.classList.add("hidden");

  rifas.forEach((rifa) => {
    const li = document.createElement("li");
    const ocupadas = cartasOcupadas(rifa).size;
    li.innerHTML = `
      <div class="rifa-item-info">
        <strong>${escapeHtml(rifa.nombre)}</strong>
        <span>${rifa.participantes?.length ?? 0} participantes · ${ocupadas}/54 cartas</span>
      </div>
      <div class="rifa-item-actions">
        <button type="button" class="btn btn-primary btn-sm" data-abrir="${rifa.id}">Abrir</button>
        <button type="button" class="btn btn-danger btn-sm" data-eliminar="${rifa.id}" title="Eliminar rifa">✕</button>
      </div>
    `;
    lista.appendChild(li);
  });

  lista.querySelectorAll("[data-abrir]").forEach((btn) => {
    btn.addEventListener("click", () => abrirRifa(btn.dataset.abrir));
  });
  lista.querySelectorAll("[data-eliminar]").forEach((btn) => {
    btn.addEventListener("click", () => {
      if (confirm("¿Eliminar esta rifa y todos sus registros?")) {
        eliminarRifa(btn.dataset.eliminar);
      }
    });
  });
}

function crearRifa(nombre) {
  const rifa = {
    id: uid(),
    nombre: nombre.trim(),
    creada: new Date().toISOString(),
    participantes: [],
  };
  rifas.unshift(rifa);
  saveRifas();
  renderListaRifas();
  abrirRifa(rifa.id);
}

function eliminarRifa(id) {
  rifas = rifas.filter((r) => r.id !== id);
  if (rifaActivaId === id) rifaActivaId = null;
  saveRifas();
  renderListaRifas();
  if (rifaActivaId) renderVistaRifa();
  else mostrarPanelRifas();
}

function abrirRifa(id) {
  rifaActivaId = id;
  $("#panel-rifas").classList.add("hidden");
  $("#vista-rifa").classList.remove("hidden");
  renderVistaRifa();
}

function mostrarPanelRifas() {
  rifaActivaId = null;
  $("#vista-rifa").classList.add("hidden");
  $("#panel-rifas").classList.remove("hidden");
  renderListaRifas();
}

// ——— Grid lotería ———

function renderGridLoteria() {
  const rifa = getRifaActiva();
  if (!rifa) return;

  const ocupadas = cartasOcupadas(rifa);
  const grid = $("#grid-loteria");
  grid.innerHTML = "";

  LOTERIA_MEXICANA.forEach((carta) => {
    const tomada = ocupadas.has(carta.id);
    const el = document.createElement("article");
    el.className = `carta-loteria${tomada ? " carta-loteria--tachada" : ""}`;
    el.setAttribute("role", "listitem");
    el.dataset.id = carta.id;
    el.title = `${carta.id}. ${carta.nombre}`;
    const imgUrl = getCartaImagenUrl(carta.id);
    el.innerHTML = `
      <img
        class="carta-img"
        src="${imgUrl}"
        alt="${escapeHtml(carta.nombre)}"
        loading="lazy"
        decoding="async"
        width="120"
        height="168"
      />
      <span class="carta-overlay">
        <span class="carta-badge">${carta.id}</span>
      </span>
      ${
        tomada
          ? `<span class="carta-x" aria-hidden="true">
        <span class="carta-x-bar"></span>
        <span class="carta-x-bar"></span>
      </span>`
          : ""
      }
    `;
    grid.appendChild(el);
  });

  const total = LOTERIA_MEXICANA.length;
  const n = ocupadas.size;
  $("#stat-disponibles").textContent = `${total - n} disponibles`;
  $("#stat-ocupadas").textContent = `${n} asignadas`;
  aplicarFiltroTablero();
}

// ——— Selector de cartas en formulario ———

function getNumCartasSolicitadas() {
  const n = parseInt($("#num-cartas").value, 10);
  return Number.isFinite(n) && n > 0 ? Math.min(n, 10) : 1;
}

function renderSelectorCartas() {
  const rifa = getRifaActiva();
  if (!rifa) return;

  const ocupadas = cartasOcupadas(rifa, participanteEditandoId);
  const maxSel = getNumCartasSolicitadas();
  const cont = $("#selector-cartas");
  const seleccionadas = new Set(
    [...cont.querySelectorAll("input:checked")].map((i) => parseInt(i.value, 10))
  );

  cont.innerHTML = "";
  const modo = participanteEditandoId ? "edición" : "registro";
  $("#hint-cartas").textContent = `Elige hasta ${maxSel} carta(s) disponible(s) (${modo}).`;

  LOTERIA_MEXICANA.forEach((carta) => {
    const disabled = ocupadas.has(carta.id);
    const checked = seleccionadas.has(carta.id) && !disabled;
    const label = document.createElement("label");
    label.className = `chip-carta${disabled ? " chip-carta--disabled" : ""}${checked ? " chip-carta--selected" : ""}`;
    label.dataset.id = carta.id;
    label.dataset.nombre = carta.nombre;
    label.innerHTML = `
      <input type="checkbox" value="${carta.id}" ${disabled ? "disabled" : ""} ${checked ? "checked" : ""} />
      <img class="chip-img" src="${getCartaImagenUrl(carta.id)}" alt="" width="28" height="40" loading="lazy" />
      <span class="chip-label">${carta.id}. ${escapeHtml(carta.nombre)}</span>
    `;
    if (!disabled) {
      label.querySelector("input").addEventListener("change", onChipCartaChange);
    }
    cont.appendChild(label);
  });

  aplicarFiltroSelector();
}

function onChipCartaChange(e) {
  const maxSel = getNumCartasSolicitadas();
  const checked = [...$("#selector-cartas").querySelectorAll("input:checked")];
  if (checked.length > maxSel) {
    e.target.checked = false;
    alert(`Solo puedes elegir ${maxSel} carta(s) según el número indicado.`);
    return;
  }
  $$("#selector-cartas label").forEach((lbl) => {
    const inp = lbl.querySelector("input");
    lbl.classList.toggle("chip-carta--selected", inp?.checked);
  });
}

function getCartasSeleccionadasForm() {
  return [...$("#selector-cartas").querySelectorAll("input:checked")].map((i) =>
    parseInt(i.value, 10)
  );
}

// ——— Participantes ———

function renderTablaParticipantes() {
  const rifa = getRifaActiva();
  const tbody = $("#tbody-participantes");
  const sinP = $("#sin-participantes");
  tbody.innerHTML = "";

  const lista = rifa?.participantes ?? [];
  if (lista.length === 0) {
    sinP.classList.remove("hidden");
    return;
  }
  sinP.classList.add("hidden");

  lista.forEach((p) => {
    const nombresCartas = (p.cartas ?? [])
      .map((id) => {
        const c = getCartaById(id);
        return c ? `${c.id}. ${c.nombre}` : id;
      })
      .join(", ");

    const tr = document.createElement("tr");
    tr.innerHTML = `
      <td>${escapeHtml(p.nombre)}</td>
      <td>${escapeHtml(p.celular)}</td>
      <td class="td-cartas">${escapeHtml(nombresCartas)}</td>
      <td>${p.numCartas}</td>
      <td><span class="badge badge--${p.estado}">${p.estado === "pagado" ? "Pagado" : "No pagado"}</span></td>
      <td class="td-acciones">
        <button type="button" class="btn btn-primary btn-sm" data-editar="${p.id}" title="Editar participante">Editar</button>
        <button type="button" class="btn btn-ghost btn-sm" data-quitar="${p.id}" title="Quitar registro">Quitar</button>
      </td>
    `;
    tbody.appendChild(tr);
  });

  tbody.querySelectorAll("[data-quitar]").forEach((btn) => {
    btn.addEventListener("click", () => quitarParticipante(btn.dataset.quitar));
  });
  tbody.querySelectorAll("[data-editar]").forEach((btn) => {
    btn.addEventListener("click", () => iniciarEdicionParticipante(btn.dataset.editar));
  });
}

function setModoFormulario(edicion) {
  const titulo = $("#form-participante-titulo");
  const btnGuardar = $("#btn-guardar-participante");
  const btnCancelar = $("#btn-cancelar-edicion");
  const formSection = $(".form-section");

  if (edicion) {
    titulo.innerHTML = '<span class="title-dot"></span>Editar participante';
    btnGuardar.textContent = "Guardar cambios";
    btnCancelar.classList.remove("hidden");
    formSection?.classList.add("form-section--edicion");
  } else {
    titulo.innerHTML = '<span class="title-dot"></span>Registrar participante';
    btnGuardar.textContent = "Guardar registro";
    btnCancelar.classList.add("hidden");
    formSection?.classList.remove("form-section--edicion");
  }
}

function iniciarEdicionParticipante(participanteId) {
  const rifa = getRifaActiva();
  const p = rifa?.participantes?.find((x) => x.id === participanteId);
  if (!p) return;

  participanteEditandoId = participanteId;
  $("#nombre").value = p.nombre;
  $("#celular").value = p.celular;
  $("#num-cartas").value = p.numCartas;
  setEstadoValor(p.estado);

  renderSelectorCartas();
  const cont = $("#selector-cartas");
  (p.cartas ?? []).forEach((id) => {
    const input = cont.querySelector(`input[value="${id}"]`);
    if (input && !input.disabled) input.checked = true;
  });
  $$("#selector-cartas label").forEach((lbl) => {
    const inp = lbl.querySelector("input");
    lbl.classList.toggle("chip-carta--selected", inp?.checked);
  });

  setModoFormulario(true);
  $(".form-section")?.scrollIntoView({ behavior: "smooth", block: "start" });
}

function cancelarEdicionParticipante() {
  participanteEditandoId = null;
  $("#form-participante").reset();
  $("#num-cartas").value = "1";
  setEstadoValor("pagado");
  cerrarEstadoMenu();
  setModoFormulario(false);
  renderSelectorCartas();
}

function actualizarParticipante(participanteId, data) {
  const rifa = getRifaActiva();
  if (!rifa) return false;

  const p = rifa.participantes.find((x) => x.id === participanteId);
  if (!p) return false;

  const ocupadas = cartasOcupadas(rifa, participanteId);
  for (const id of data.cartas) {
    if (ocupadas.has(id)) {
      alert(`La carta ${id} ya está asignada a otra persona.`);
      return false;
    }
  }

  p.nombre = data.nombre;
  p.celular = data.celular;
  p.cartas = data.cartas;
  p.numCartas = data.numCartas;
  p.estado = data.estado;
  p.actualizado = new Date().toISOString();
  saveRifas();
  return true;
}

function quitarParticipante(participanteId) {
  const rifa = getRifaActiva();
  if (!rifa || !confirm("¿Quitar este participante y liberar sus cartas?")) return;
  if (participanteEditandoId === participanteId) cancelarEdicionParticipante();
  rifa.participantes = rifa.participantes.filter((p) => p.id !== participanteId);
  saveRifas();
  renderVistaRifa();
}

function agregarParticipante(data) {
  const rifa = getRifaActiva();
  if (!rifa) return false;

  const ocupadas = cartasOcupadas(rifa);
  for (const id of data.cartas) {
    if (ocupadas.has(id)) {
      alert(`La carta ${id} ya está asignada.`);
      return false;
    }
  }

  rifa.participantes.push({
    id: uid(),
    nombre: data.nombre,
    celular: data.celular,
    cartas: data.cartas,
    numCartas: data.numCartas,
    estado: data.estado,
    fecha: new Date().toISOString(),
  });
  saveRifas();
  return true;
}

function renderVistaRifa() {
  const rifa = getRifaActiva();
  if (!rifa) {
    mostrarPanelRifas();
    return;
  }
  $("#titulo-rifa-activa").textContent = rifa.nombre;
  renderGridLoteria();
  aplicarFiltroTablero();
  renderSelectorCartas();
  renderTablaParticipantes();
}

function escapeHtml(str) {
  const div = document.createElement("div");
  div.textContent = str;
  return div.innerHTML;
}

// ——— Eventos ———

$("#form-nueva-rifa").addEventListener("submit", (e) => {
  e.preventDefault();
  const nombre = $("#nombre-rifa").value;
  if (!nombre.trim()) return;
  crearRifa(nombre);
  $("#nombre-rifa").value = "";
});

$("#btn-cambiar-rifa").addEventListener("click", mostrarPanelRifas);

$("#num-cartas").addEventListener("change", () => {
  $$("#selector-cartas input:checked").forEach((i) => {
    i.checked = false;
  });
  renderSelectorCartas();
});

$("#form-participante").addEventListener("submit", (e) => {
  e.preventDefault();
  const numCartas = getNumCartasSolicitadas();
  const cartas = getCartasSeleccionadasForm();

  if (cartas.length !== numCartas) {
    alert(`Debes elegir exactamente ${numCartas} carta(s).`);
    return;
  }

  const data = {
    nombre: $("#nombre").value.trim(),
    celular: $("#celular").value.trim(),
    cartas,
    numCartas,
    estado: $("#estado").value,
  };

  let ok = false;
  if (participanteEditandoId) {
    ok = actualizarParticipante(participanteEditandoId, data);
    if (ok) cancelarEdicionParticipante();
  } else {
    ok = agregarParticipante(data);
    if (ok) {
      e.target.reset();
      $("#num-cartas").value = "1";
      setEstadoValor("pagado");
      cerrarEstadoMenu();
    }
  }

  if (ok) renderVistaRifa();
});

$("#form-participante").addEventListener("reset", (e) => {
  if (participanteEditandoId) {
    e.preventDefault();
    cancelarEdicionParticipante();
    return;
  }
  setTimeout(() => {
    setEstadoValor("pagado");
    cerrarEstadoMenu();
    renderSelectorCartas();
  }, 0);
});

$("#btn-cancelar-edicion").addEventListener("click", cancelarEdicionParticipante);

$("#buscar-cartas")?.addEventListener("input", aplicarFiltroSelector);
$("#buscar-tablero")?.addEventListener("input", aplicarFiltroTablero);

// ——— Selector Estado (lista negra personalizada) ———

function setEstadoValor(valor) {
  const input = $("#estado");
  const label = $("#estado-label");
  const menu = $("#estado-menu");
  if (!input || !label || !menu) return;

  input.value = valor;
  const opcion = menu.querySelector(`[data-value="${valor}"]`);
  label.textContent = opcion?.textContent?.trim() ?? valor;

  menu.querySelectorAll("li").forEach((li) => {
    li.classList.toggle("is-selected", li.dataset.value === valor);
    li.setAttribute("aria-selected", li.dataset.value === valor ? "true" : "false");
  });
}

function cerrarEstadoMenu() {
  const wrap = $("#estado-select");
  const menu = $("#estado-menu");
  const trigger = $("#estado-trigger");
  menu?.classList.add("hidden");
  wrap?.classList.remove("custom-select--open");
  trigger?.setAttribute("aria-expanded", "false");
}

function toggleEstadoMenu() {
  const wrap = $("#estado-select");
  const menu = $("#estado-menu");
  const trigger = $("#estado-trigger");
  const abierto = wrap?.classList.contains("custom-select--open");
  if (abierto) {
    cerrarEstadoMenu();
    return;
  }
  menu?.classList.remove("hidden");
  wrap?.classList.add("custom-select--open");
  trigger?.setAttribute("aria-expanded", "true");
}

function initEstadoSelect() {
  const wrap = $("#estado-select");
  const trigger = $("#estado-trigger");
  const menu = $("#estado-menu");
  if (!wrap || !trigger || !menu) return;

  trigger.addEventListener("click", (e) => {
    e.preventDefault();
    toggleEstadoMenu();
  });

  menu.querySelectorAll("li").forEach((li) => {
    li.addEventListener("click", () => {
      setEstadoValor(li.dataset.value);
      cerrarEstadoMenu();
    });
  });

  document.addEventListener("click", (e) => {
    if (!wrap.contains(e.target)) cerrarEstadoMenu();
  });

  trigger.addEventListener("keydown", (e) => {
    if (e.key === "Enter" || e.key === " ") {
      e.preventDefault();
      toggleEstadoMenu();
    }
    if (e.key === "Escape") cerrarEstadoMenu();
  });
}

// ——— Inicio ———

initEstadoSelect();
loadRifas();
renderListaRifas();
