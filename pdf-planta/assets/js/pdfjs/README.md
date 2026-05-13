O MVP carrega o PDF.js pelo CDN oficial do cdnjs em `index.php` e `planta-viewer.js`.

Se este módulo for usado em ambiente sem internet, copie para esta pasta os arquivos:

- `pdf.min.mjs`
- `pdf.worker.min.mjs`

Depois altere os caminhos em `index.php` e `assets/js/planta-viewer.js` para usar os arquivos locais.
