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
    $pontos = $input['pontos'] ?? [];
    $distancia = (float) ($input['distancia_metros'] ?? 0);

    if ($plantaId <= 0 || !is_array($pontos) || count($pontos) < 2 || $distancia <= 0) {
        json_response(['ok' => false, 'erro' => 'Dados de medição incompletos.'], 400);
    }

    $stmt = db()->prepare(
        'INSERT INTO medicoes (planta_id, pagina, tipo, pontos_json, distancia_metros)
         VALUES (:planta_id, :pagina, :tipo, :pontos_json, :distancia_metros)'
    );
    $stmt->execute([
        ':planta_id' => $plantaId,
        ':pagina' => $pagina,
        ':tipo' => 'distancia',
        ':pontos_json' => json_encode(array_values($pontos), JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES),
        ':distancia_metros' => $distancia,
    ]);

    json_response([
        'ok' => true,
        'medicao' => [
            'id' => (int) db()->lastInsertId(),
            'planta_id' => $plantaId,
            'pagina' => $pagina,
            'tipo' => 'distancia',
            'pontos_json' => json_encode(array_values($pontos), JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES),
            'distancia_metros' => $distancia,
        ],
    ]);
} catch (Throwable $e) {
    json_response(['ok' => false, 'erro' => $e->getMessage()], 500);
}
