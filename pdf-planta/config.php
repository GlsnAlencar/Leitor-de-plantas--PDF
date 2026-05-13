<?php
declare(strict_types=1);

const PDF_PLANTA_UPLOAD_DIR = __DIR__ . '/uploads/plantas';
const PDF_PLANTA_UPLOAD_URL = 'uploads/plantas';
const PDF_PLANTA_MAX_UPLOAD_BYTES = 209715200;
const PDF_PLANTA_MAX_UPLOAD_LABEL = '200 MB';

function db(): PDO
{
    static $pdo = null;

    if ($pdo instanceof PDO) {
        return $pdo;
    }

    $host = getenv('PDF_PLANTA_DB_HOST') ?: 'localhost';
    $name = getenv('PDF_PLANTA_DB_NAME') ?: 'pdf_planta';
    $user = getenv('PDF_PLANTA_DB_USER') ?: 'root';
    $pass = getenv('PDF_PLANTA_DB_PASS') ?: '';
    $charset = 'utf8mb4';

    $pdo = new PDO(
        "mysql:host={$host};dbname={$name};charset={$charset}",
        $user,
        $pass,
        [
            PDO::ATTR_ERRMODE => PDO::ERRMODE_EXCEPTION,
            PDO::ATTR_DEFAULT_FETCH_MODE => PDO::FETCH_ASSOC,
            PDO::ATTR_EMULATE_PREPARES => false,
        ]
    );

    return $pdo;
}

function json_response(array $data, int $status = 200): void
{
    http_response_code($status);
    header('Content-Type: application/json; charset=utf-8');
    echo json_encode($data, JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES);
    exit;
}

function ensure_upload_dir(): void
{
    if (!is_dir(PDF_PLANTA_UPLOAD_DIR)) {
        mkdir(PDF_PLANTA_UPLOAD_DIR, 0775, true);
    }
}

function sanitize_pdf_name(string $name): string
{
    $name = preg_replace('/[^a-zA-Z0-9._-]+/', '-', $name);
    $name = trim((string) $name, '.-');

    return $name !== '' ? $name : 'planta.pdf';
}
