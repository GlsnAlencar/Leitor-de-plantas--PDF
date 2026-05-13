<?php
declare(strict_types=1);

require __DIR__ . '/config.php';

function upload_error_message(int $code): string
{
    $limit = ini_get('upload_max_filesize');
    $postLimit = ini_get('post_max_size');

    return match ($code) {
        UPLOAD_ERR_INI_SIZE, UPLOAD_ERR_FORM_SIZE =>
            "O PDF excede o limite de upload do PHP. Limite atual: upload_max_filesize={$limit}, post_max_size={$postLimit}. Reinicie o servidor PHP com limite de 200 MB ou mais.",
        UPLOAD_ERR_PARTIAL => 'O upload foi interrompido antes de terminar.',
        UPLOAD_ERR_NO_FILE => 'Nenhum arquivo PDF foi recebido pelo servidor.',
        UPLOAD_ERR_NO_TMP_DIR => 'O PHP não encontrou a pasta temporária de upload.',
        UPLOAD_ERR_CANT_WRITE => 'O PHP não conseguiu gravar o arquivo temporário.',
        UPLOAD_ERR_EXTENSION => 'Uma extensão do PHP bloqueou o upload.',
        default => 'Envie um arquivo PDF válido.',
    };
}

function uploaded_file_is_pdf(string $tmpName): bool
{
    $handle = fopen($tmpName, 'rb');
    if (!$handle) {
        return false;
    }

    $header = fread($handle, 5);
    fclose($handle);

    return $header === '%PDF-';
}

try {
    if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
        json_response(['ok' => false, 'erro' => 'Método inválido.'], 405);
    }

    if (!isset($_FILES['pdf'])) {
        json_response(['ok' => false, 'erro' => 'Nenhum arquivo PDF foi recebido pelo servidor.'], 400);
    }

    if ($_FILES['pdf']['error'] !== UPLOAD_ERR_OK) {
        json_response(['ok' => false, 'erro' => upload_error_message((int) $_FILES['pdf']['error'])], 400);
    }

    $file = $_FILES['pdf'];
    $fileSize = (int) ($file['size'] ?? 0);

    if ($fileSize <= 0) {
        json_response(['ok' => false, 'erro' => 'O arquivo enviado está vazio.'], 400);
    }

    if ($fileSize > PDF_PLANTA_MAX_UPLOAD_BYTES) {
        json_response(['ok' => false, 'erro' => 'O PDF excede o limite permitido pelo módulo: ' . PDF_PLANTA_MAX_UPLOAD_LABEL . '.'], 400);
    }

    $originalName = sanitize_pdf_name((string) $file['name']);
    $extension = strtolower(pathinfo($originalName, PATHINFO_EXTENSION));

    if ($extension !== 'pdf') {
        json_response(['ok' => false, 'erro' => 'Apenas arquivos PDF são permitidos.'], 400);
    }

    if (!uploaded_file_is_pdf((string) $file['tmp_name'])) {
        json_response(['ok' => false, 'erro' => 'O arquivo enviado não parece ser um PDF válido.'], 400);
    }

    ensure_upload_dir();

    $safeName = date('Ymd_His') . '_' . bin2hex(random_bytes(4)) . '_' . $originalName;
    $target = PDF_PLANTA_UPLOAD_DIR . DIRECTORY_SEPARATOR . $safeName;

    if (!move_uploaded_file((string) $file['tmp_name'], $target)) {
        json_response(['ok' => false, 'erro' => 'Não foi possível gravar o PDF.'], 500);
    }

    $nome = trim((string) ($_POST['nome'] ?? pathinfo($originalName, PATHINFO_FILENAME)));
    if ($nome === '') {
        $nome = pathinfo($originalName, PATHINFO_FILENAME);
    }

    $stmt = db()->prepare(
        'INSERT INTO plantas (nome, arquivo_pdf, pagina_padrao) VALUES (:nome, :arquivo_pdf, 1)'
    );
    $stmt->execute([
        ':nome' => $nome,
        ':arquivo_pdf' => PDF_PLANTA_UPLOAD_URL . '/' . $safeName,
    ]);

    json_response([
        'ok' => true,
        'planta' => [
            'id' => (int) db()->lastInsertId(),
            'nome' => $nome,
            'arquivo_pdf' => PDF_PLANTA_UPLOAD_URL . '/' . $safeName,
            'pagina_padrao' => 1,
            'escala_pixels' => null,
            'escala_metros' => null,
            'pixels_por_metro' => null,
        ],
    ]);
} catch (Throwable $e) {
    json_response(['ok' => false, 'erro' => $e->getMessage()], 500);
}
