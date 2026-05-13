<?php
declare(strict_types=1);
?>
<!doctype html>
<html lang="pt-BR">
<head>
    <meta charset="utf-8">
    <meta name="viewport" content="width=device-width, initial-scale=1">
    <title>Leitor técnico de plantas</title>
    <link rel="stylesheet" href="assets/css/planta-viewer.css">
</head>
<body>
    <main class="planta-app">
        <header class="toolbar">
            <form id="uploadForm" class="upload-form" enctype="multipart/form-data">
                <label class="btn primary">
                    Carregar PDF
                    <input type="hidden" name="MAX_FILE_SIZE" value="209715200">
                    <input id="pdfInput" name="pdf" type="file" accept="application/pdf" hidden>
                </label>
            </form>

            <label class="field-inline">
                Planta
                <select id="plantaSelect"></select>
            </label>

            <label class="field-inline">
                Página
                <select id="pageSelect"></select>
            </label>

            <button id="zoomInBtn" class="btn" type="button">Zoom +</button>
            <button id="zoomOutBtn" class="btn" type="button">Zoom -</button>
            <button id="panBtn" class="btn active" type="button">Mover</button>
            <button id="scaleBtn" class="btn" type="button">Definir escala</button>
            <button id="measureBtn" class="btn" type="button">Medir distância</button>
            <button id="flowBtn" class="btn" type="button">Desenhar fluxo</button>
            <button id="saveBtn" class="btn success" type="button">Salvar</button>
        </header>

        <section class="workspace">
            <div id="viewerWrap" class="viewer-wrap">
                <div id="canvasStage" class="canvas-stage">
                    <canvas id="pdfCanvas"></canvas>
                    <svg id="overlaySvg" xmlns="http://www.w3.org/2000/svg"></svg>
                </div>
                <div id="emptyState" class="empty-state">Carregue uma planta em PDF para iniciar.</div>
            </div>

            <aside class="side-panel">
                <section>
                    <h2>Escala</h2>
                    <p id="scaleInfo">Nenhuma escala definida.</p>
                    <p id="pageSizeInfo">Folha: aguardando PDF.</p>
                    <p class="small-note">Upload permitido pelo módulo: PDF até 200 MB.</p>
                </section>

                <section>
                    <h2>Desenho atual</h2>
                    <p id="currentDistance">Medição: 0,00 m</p>
                    <p id="currentFlowDistance">Fluxo: 0,00 m</p>
                    <p id="modeHint">Modo atual: mover.</p>
                </section>

                <section>
                    <h2>Fluxo</h2>
                    <label class="stack-field">
                        Nome
                        <input id="flowName" type="text" value="Fluxo da planta">
                    </label>
                    <label class="stack-field">
                        Tipo
                        <select id="flowType"></select>
                    </label>
                </section>

                <section>
                    <h2>Medições salvas</h2>
                    <ul id="measurementsList" class="data-list"></ul>
                </section>

                <section>
                    <h2>Fluxos salvos</h2>
                    <ul id="flowsList" class="data-list"></ul>
                </section>
            </aside>
        </section>
    </main>

    <script src="assets/js/planta-viewer.js" type="module"></script>
</body>
</html>
