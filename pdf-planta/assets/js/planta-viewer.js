import * as pdfjsLib from 'https://cdnjs.cloudflare.com/ajax/libs/pdf.js/4.10.38/pdf.min.mjs';

pdfjsLib.GlobalWorkerOptions.workerSrc =
    'https://cdnjs.cloudflare.com/ajax/libs/pdf.js/4.10.38/pdf.worker.min.mjs';

const state = {
    pdf: null,
    planta: null,
    plantas: [],
    medicoes: [],
    fluxos: [],
    page: 1,
    zoom: 1,
    mode: 'pan',
    points: [],
    savedScalePoints: [],
    viewportBase: null,
    isPanning: false,
    panStart: null,
};

const els = {
    pdfInput: document.querySelector('#pdfInput'),
    plantaSelect: document.querySelector('#plantaSelect'),
    pageSelect: document.querySelector('#pageSelect'),
    zoomInBtn: document.querySelector('#zoomInBtn'),
    zoomOutBtn: document.querySelector('#zoomOutBtn'),
    panBtn: document.querySelector('#panBtn'),
    scaleBtn: document.querySelector('#scaleBtn'),
    measureBtn: document.querySelector('#measureBtn'),
    flowBtn: document.querySelector('#flowBtn'),
    saveBtn: document.querySelector('#saveBtn'),
    viewerWrap: document.querySelector('#viewerWrap'),
    canvasStage: document.querySelector('#canvasStage'),
    pdfCanvas: document.querySelector('#pdfCanvas'),
    overlaySvg: document.querySelector('#overlaySvg'),
    emptyState: document.querySelector('#emptyState'),
    scaleInfo: document.querySelector('#scaleInfo'),
    pageSizeInfo: document.querySelector('#pageSizeInfo'),
    currentDistance: document.querySelector('#currentDistance'),
    currentFlowDistance: document.querySelector('#currentFlowDistance'),
    modeHint: document.querySelector('#modeHint'),
    flowName: document.querySelector('#flowName'),
    flowType: document.querySelector('#flowType'),
    measurementsList: document.querySelector('#measurementsList'),
    flowsList: document.querySelector('#flowsList'),
};

const flowTypes = {
    'Matéria-prima': '#c2410c',
    'Produto acabado': '#047857',
    'Funcionários': '#1d4ed8',
    'Resíduos': '#7c2d12',
    'Equipamentos': '#6d28d9',
    Outro: '#334155',
};

const maxPdfBytes = 200 * 1024 * 1024;

const fmt = new Intl.NumberFormat('pt-BR', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
});

function selectedFlowColor() {
    return flowTypes[els.flowType.value] || flowTypes.Outro;
}

function setMode(mode) {
    state.mode = mode;
    state.points = [];
    state.savedScalePoints = [];
    document.querySelectorAll('.toolbar .btn').forEach((btn) => btn.classList.remove('active'));

    if (mode === 'pan') els.panBtn.classList.add('active');
    if (mode === 'scale') els.scaleBtn.classList.add('active');
    if (mode === 'measure') els.measureBtn.classList.add('active');
    if (mode === 'flow') els.flowBtn.classList.add('active');

    const labels = {
        pan: 'Modo atual: mover.',
        scale: 'Clique em dois pontos conhecidos para definir a escala.',
        measure: 'Clique em dois ou mais pontos para medir a distância.',
        flow: 'Clique nos pontos do percurso para desenhar o fluxo.',
    };

    els.modeHint.textContent = labels[mode];
    drawOverlay();
}

function originalToScreen(point) {
    return {
        x: point.x * state.zoom,
        y: point.y * state.zoom,
    };
}

function screenToOriginal(x, y) {
    return {
        x: x / state.zoom,
        y: y / state.zoom,
    };
}

function distancePixels(points) {
    return points.slice(1).reduce((total, point, index) => {
        const prev = points[index];
        return total + Math.hypot(point.x - prev.x, point.y - prev.y);
    }, 0);
}

function distanceMeters(points) {
    const ppm = Number(state.planta?.pixels_por_metro || 0);
    if (!ppm) return 0;
    return distancePixels(points) / ppm;
}

function pathFromPoints(points) {
    return points.map(originalToScreen).map((point, index) => {
        const prefix = index === 0 ? 'M' : 'L';
        return `${prefix} ${point.x} ${point.y}`;
    }).join(' ');
}

function clearSvg() {
    while (els.overlaySvg.firstChild) {
        els.overlaySvg.removeChild(els.overlaySvg.firstChild);
    }
}

function appendSvgMarker(id, color) {
    if (els.overlaySvg.querySelector(`#${id}`)) return;

    let defs = els.overlaySvg.querySelector('defs');
    if (!defs) {
        defs = document.createElementNS('http://www.w3.org/2000/svg', 'defs');
        els.overlaySvg.appendChild(defs);
    }

    const marker = document.createElementNS('http://www.w3.org/2000/svg', 'marker');
    marker.setAttribute('id', id);
    marker.setAttribute('markerWidth', '10');
    marker.setAttribute('markerHeight', '10');
    marker.setAttribute('refX', '8');
    marker.setAttribute('refY', '3');
    marker.setAttribute('orient', 'auto');
    marker.setAttribute('markerUnits', 'strokeWidth');

    const arrow = document.createElementNS('http://www.w3.org/2000/svg', 'path');
    arrow.setAttribute('d', 'M 0 0 L 8 3 L 0 6 z');
    arrow.setAttribute('fill', color);
    marker.appendChild(arrow);
    defs.appendChild(marker);
}

function appendPath(points, className, options = {}) {
    if (points.length < 2) return;

    const path = document.createElementNS('http://www.w3.org/2000/svg', 'path');
    path.setAttribute('d', pathFromPoints(points));
    path.setAttribute('class', className);

    if (options.color) {
        path.setAttribute('stroke', options.color);
    }

    if (options.arrow) {
        const markerId = `arrow-${options.color.replace(/[^a-zA-Z0-9]/g, '')}`;
        appendSvgMarker(markerId, options.color);
        path.setAttribute('marker-end', `url(#${markerId})`);
    }

    els.overlaySvg.appendChild(path);
}

function appendPoints(points) {
    points.map(originalToScreen).forEach((point) => {
        const circle = document.createElementNS('http://www.w3.org/2000/svg', 'circle');
        circle.setAttribute('cx', point.x);
        circle.setAttribute('cy', point.y);
        circle.setAttribute('r', 4);
        circle.setAttribute('class', 'point');
        els.overlaySvg.appendChild(circle);
    });
}

function drawOverlay() {
    clearSvg();

    state.medicoes
        .filter((item) => Number(item.pagina) === state.page)
        .forEach((item) => {
            const points = JSON.parse(item.pontos_json || '[]');
            appendPath(points, 'saved-line');
        });

    state.fluxos
        .filter((item) => Number(item.pagina) === state.page)
        .forEach((item) => {
            const points = JSON.parse(item.pontos_json || '[]');
            appendPath(points, 'saved-flow-line', {
                color: item.cor || flowTypes.Outro,
                arrow: true,
            });
        });

    if (state.mode === 'flow') {
        appendPath(state.points, 'flow-line', {
            color: selectedFlowColor(),
            arrow: true,
        });
    } else {
        appendPath(state.points, 'measurement-line');
    }

    appendPoints(state.points);

    const meters = distanceMeters(state.points);
    els.currentDistance.textContent = `Medição: ${fmt.format(state.mode === 'measure' ? meters : 0)} m`;
    els.currentFlowDistance.textContent = `Fluxo: ${fmt.format(state.mode === 'flow' ? meters : 0)} m`;
}

async function renderPage() {
    if (!state.pdf) return;

    const page = await state.pdf.getPage(state.page);
    const dpr = window.devicePixelRatio || 1;
    const viewport = page.getViewport({ scale: state.zoom });
    state.viewportBase = page.getViewport({ scale: 1 });

    const canvas = els.pdfCanvas;
    const ctx = canvas.getContext('2d');

    canvas.width = Math.floor(viewport.width * dpr);
    canvas.height = Math.floor(viewport.height * dpr);
    canvas.style.width = `${viewport.width}px`;
    canvas.style.height = `${viewport.height}px`;

    els.canvasStage.style.width = `${viewport.width}px`;
    els.canvasStage.style.height = `${viewport.height}px`;
    els.overlaySvg.setAttribute('width', String(viewport.width));
    els.overlaySvg.setAttribute('height', String(viewport.height));
    els.overlaySvg.setAttribute('viewBox', `0 0 ${viewport.width} ${viewport.height}`);

    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    await page.render({ canvasContext: ctx, viewport }).promise;

    els.emptyState.style.display = 'none';
    updatePageSizeInfo();
    drawOverlay();
}

async function loadPdf(planta) {
    state.planta = planta;
    state.page = Number(planta.pagina_padrao || 1);
    state.zoom = 1;
    state.points = [];

    const detail = await fetchJson(`listar_plantas.php?planta_id=${planta.id}`);
    state.planta = detail.planta;
    state.medicoes = detail.medicoes || [];
    state.fluxos = detail.fluxos || [];

    state.pdf = await pdfjsLib.getDocument(state.planta.arquivo_pdf).promise;
    fillPages();
    updateScaleInfo();
    renderLists();
    await renderPage();
}

function fillPages() {
    els.pageSelect.innerHTML = '';
    const count = state.pdf?.numPages || 0;

    for (let i = 1; i <= count; i += 1) {
        const option = document.createElement('option');
        option.value = String(i);
        option.textContent = String(i);
        option.selected = i === state.page;
        els.pageSelect.appendChild(option);
    }
}

function updateScaleInfo() {
    const ppm = Number(state.planta?.pixels_por_metro || 0);
    if (!ppm) {
        els.scaleInfo.textContent = 'Nenhuma escala definida.';
        return;
    }

    els.scaleInfo.textContent =
        `${fmt.format(Number(state.planta.escala_pixels))} px = ` +
        `${fmt.format(Number(state.planta.escala_metros))} m | ` +
        `${fmt.format(ppm)} px/m`;
}

function updatePageSizeInfo() {
    if (!state.viewportBase) {
        els.pageSizeInfo.textContent = 'Folha: aguardando PDF.';
        return;
    }

    const widthMm = state.viewportBase.width * 25.4 / 72;
    const heightMm = state.viewportBase.height * 25.4 / 72;
    const shortSide = Math.min(widthMm, heightMm);
    const longSide = Math.max(widthMm, heightMm);
    const isA1 = Math.abs(shortSide - 594) <= 20 && Math.abs(longSide - 841) <= 20;
    const suffix = isA1 ? ' - padrão A1' : '';

    els.pageSizeInfo.textContent = `Folha: ${fmt.format(widthMm)} x ${fmt.format(heightMm)} mm${suffix}`;
}

function renderLists() {
    els.measurementsList.innerHTML = '';
    els.flowsList.innerHTML = '';

    const measurements = state.medicoes.filter((item) => Number(item.pagina) === state.page);
    const flows = state.fluxos.filter((item) => Number(item.pagina) === state.page);

    if (!measurements.length) {
        const li = document.createElement('li');
        li.textContent = 'Nenhuma medição salva nesta página.';
        els.measurementsList.appendChild(li);
    } else {
        measurements.forEach((item) => {
            const li = document.createElement('li');
            li.textContent = `Página ${item.pagina}: ${fmt.format(Number(item.distancia_metros))} m`;
            els.measurementsList.appendChild(li);
        });
    }

    if (!flows.length) {
        const li = document.createElement('li');
        li.textContent = 'Nenhum fluxo salvo nesta página.';
        els.flowsList.appendChild(li);
        return;
    }

    flows.forEach((item) => {
        const li = document.createElement('li');
        const color = item.cor || flowTypes.Outro;
        const swatch = document.createElement('span');
        swatch.className = 'swatch';
        swatch.style.background = color;
        li.appendChild(swatch);
        li.append(
            `${item.nome} - ${item.tipo_fluxo}: ${fmt.format(Number(item.distancia_total_metros))} m`
        );
        els.flowsList.appendChild(li);
    });
}

async function fetchJson(url, options = {}) {
    const response = await fetch(url, options);
    const data = await response.json();

    if (!response.ok || !data.ok) {
        throw new Error(data.erro || 'Falha na operação.');
    }

    return data;
}

async function loadPlants() {
    const data = await fetchJson('listar_plantas.php');
    state.plantas = data.plantas || [];
    els.plantaSelect.innerHTML = '';

    if (!state.plantas.length) {
        const option = document.createElement('option');
        option.textContent = 'Nenhuma planta';
        option.value = '';
        els.plantaSelect.appendChild(option);
        return;
    }

    state.plantas.forEach((planta) => {
        const option = document.createElement('option');
        option.value = String(planta.id);
        option.textContent = planta.nome;
        els.plantaSelect.appendChild(option);
    });
}

function stagePointFromEvent(event) {
    const rect = els.overlaySvg.getBoundingClientRect();
    return screenToOriginal(event.clientX - rect.left, event.clientY - rect.top);
}

async function saveScale() {
    if (!state.planta || state.savedScalePoints.length !== 2) return;

    const pixels = distancePixels(state.savedScalePoints);
    const value = prompt('Informe a distância real em metros:', '');
    if (value === null) return;

    const meters = Number(value.replace(',', '.'));
    if (!Number.isFinite(meters) || meters <= 0) {
        alert('Informe uma distância válida.');
        return;
    }

    const data = await fetchJson('salvar_escala.php', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
            planta_id: state.planta.id,
            pagina: state.page,
            escala_pixels: pixels,
            escala_metros: meters,
        }),
    });

    Object.assign(state.planta, data);
    state.savedScalePoints = [];
    state.points = [];
    updateScaleInfo();
    setMode('pan');
    alert('Escala salva.');
}

async function saveMeasurement() {
    if (!state.planta) {
        alert('Carregue uma planta antes de salvar.');
        return;
    }

    if (!Number(state.planta.pixels_por_metro || 0)) {
        alert('Defina a escala antes de salvar medições.');
        return;
    }

    if (state.points.length < 2) {
        alert('Clique em pelo menos dois pontos para medir.');
        return;
    }

    const meters = distanceMeters(state.points);
    const data = await fetchJson('salvar_medicao.php', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
            planta_id: state.planta.id,
            pagina: state.page,
            pontos: state.points,
            distancia_metros: meters,
        }),
    });

    state.medicoes.unshift(data.medicao);
    state.points = [];
    renderLists();
    drawOverlay();
    alert('Medição salva.');
}

async function saveFlow() {
    if (!state.planta) {
        alert('Carregue uma planta antes de salvar.');
        return;
    }

    if (!Number(state.planta.pixels_por_metro || 0)) {
        alert('Defina a escala antes de salvar fluxos.');
        return;
    }

    if (state.points.length < 2) {
        alert('Clique em pelo menos dois pontos do fluxo.');
        return;
    }

    const meters = distanceMeters(state.points);
    await fetchJson('salvar_fluxo.php', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
            planta_id: state.planta.id,
            pagina: state.page,
            nome: els.flowName.value.trim() || 'Fluxo da planta',
            tipo_fluxo: els.flowType.value,
            cor: selectedFlowColor(),
            pontos: state.points,
            distancia_total_metros: meters,
        }),
    });

    const detail = await fetchJson(`listar_plantas.php?planta_id=${state.planta.id}`);
    state.fluxos = detail.fluxos || [];
    state.points = [];
    renderLists();
    drawOverlay();
    alert('Fluxo salvo.');
}

function fillFlowTypes() {
    els.flowType.innerHTML = '';
    Object.keys(flowTypes).forEach((name) => {
        const option = document.createElement('option');
        option.value = name;
        option.textContent = name;
        els.flowType.appendChild(option);
    });
}

els.pdfInput.addEventListener('change', async () => {
    const file = els.pdfInput.files[0];
    if (!file) return;

    if (file.size > maxPdfBytes) {
        alert('O PDF excede o limite permitido pelo módulo: 200 MB.');
        els.pdfInput.value = '';
        return;
    }

    const form = new FormData();
    form.append('pdf', file);
    form.append('nome', file.name.replace(/\.pdf$/i, ''));

    try {
        const data = await fetchJson('upload_pdf.php', { method: 'POST', body: form });
        await loadPlants();
        els.plantaSelect.value = String(data.planta.id);
        await loadPdf(data.planta);
    } catch (error) {
        alert(error.message);
    } finally {
        els.pdfInput.value = '';
    }
});

els.plantaSelect.addEventListener('change', async () => {
    const id = Number(els.plantaSelect.value);
    const planta = state.plantas.find((item) => Number(item.id) === id);
    if (planta) await loadPdf(planta);
});

els.pageSelect.addEventListener('change', async () => {
    state.page = Number(els.pageSelect.value || 1);
    state.points = [];
    renderLists();
    await renderPage();
});

els.zoomInBtn.addEventListener('click', () => {
    state.zoom = Math.min(5, state.zoom + 0.25);
    renderPage();
});

els.zoomOutBtn.addEventListener('click', () => {
    state.zoom = Math.max(0.25, state.zoom - 0.25);
    renderPage();
});

els.panBtn.addEventListener('click', () => setMode('pan'));
els.scaleBtn.addEventListener('click', () => setMode('scale'));
els.measureBtn.addEventListener('click', () => setMode('measure'));
els.flowBtn.addEventListener('click', () => setMode('flow'));
els.flowType.addEventListener('change', drawOverlay);

els.saveBtn.addEventListener('click', async () => {
    try {
        if (state.mode === 'scale') {
            await saveScale();
            return;
        }

        if (state.mode === 'flow') {
            await saveFlow();
            return;
        }

        await saveMeasurement();
    } catch (error) {
        alert(error.message);
    }
});

els.overlaySvg.addEventListener('click', async (event) => {
    if (!state.pdf || state.mode === 'pan') return;

    const point = stagePointFromEvent(event);

    if (state.mode === 'scale') {
        state.savedScalePoints.push(point);
        state.points = [...state.savedScalePoints];
        drawOverlay();

        if (state.savedScalePoints.length === 2) {
            await saveScale();
        }
        return;
    }

    if (state.mode === 'measure' || state.mode === 'flow') {
        state.points.push(point);
        drawOverlay();
    }
});

els.viewerWrap.addEventListener('pointerdown', (event) => {
    if (state.mode !== 'pan') return;
    state.isPanning = true;
    state.panStart = {
        x: event.clientX,
        y: event.clientY,
        left: els.viewerWrap.scrollLeft,
        top: els.viewerWrap.scrollTop,
    };
    els.viewerWrap.setPointerCapture(event.pointerId);
});

els.viewerWrap.addEventListener('pointermove', (event) => {
    if (!state.isPanning || !state.panStart) return;
    els.viewerWrap.scrollLeft = state.panStart.left - (event.clientX - state.panStart.x);
    els.viewerWrap.scrollTop = state.panStart.top - (event.clientY - state.panStart.y);
});

els.viewerWrap.addEventListener('pointerup', () => {
    state.isPanning = false;
    state.panStart = null;
});

fillFlowTypes();
loadPlants().catch((error) => {
    els.emptyState.textContent = error.message;
});
