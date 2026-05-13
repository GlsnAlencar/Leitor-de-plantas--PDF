<?php
declare(strict_types=1);

require __DIR__ . '/config.php';

try {
    if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
        json_response(['ok' => false, 'erro' => 'Método inválido.'], 405);
    }

    $input = json_decode((string) file_get_contents('php://input'), true);
    if (!is_array($input)) {
        json_response(['ok' => false, 'erro' => 'JSON inválido.'], 400);
    }

    $plantaId = (int) ($input['planta_id'] ?? 0);
    $pagina = max(1, (int) ($input['pagina'] ?? 1));
    $escalaPixels = (float) ($input['escala_pixels'] ?? 0);
    $escalaMetros = (float) ($input['escala_metros'] ?? 0);

    if ($plantaId <= 0 || $escalaPixels <= 0 || $escalaMetros <= 0) {
        json_response(['ok' => false, 'erro' => 'Dados de escala incompletos.'], 400);
    }

    $pixelsPorMetro = $escalaPixels / $escalaMetros;

    $stmt = db()->prepare(
        'UPDATE plantas
         SET pagina_padrao = :pagina,
             escala_pixels = :escala_pixels,
             escala_metros = :escala_metros,
             pixels_por_metro = :pixels_por_metro
         WHERE id = :id'
    );
    $stmt->execute([
        ':pagina' => $pagina,
        ':escala_pixels' => $escalaPixels,
        ':escala_metros' => $escalaMetros,
        ':pixels_por_metro' => $pixelsPorMetro,
        ':id' => $plantaId,
    ]);

    json_response([
        'ok' => true,
        'escala_pixels' => $escalaPixels,
        'escala_metros' => $escalaMetros,
        'pixels_por_metro' => $pixelsPorMetro,
    ]);
} catch (Throwable $e) {
    json_response(['ok' => false, 'erro' => $e->getMessage()], 500);
}
