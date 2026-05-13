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
    $nome = trim((string) ($input['nome'] ?? 'Fluxo'));
    $tipoFluxo = trim((string) ($input['tipo_fluxo'] ?? 'Outro'));
    $cor = trim((string) ($input['cor'] ?? '#2563eb'));
    $pontos = $input['pontos'] ?? [];
    $distancia = (float) ($input['distancia_total_metros'] ?? 0);

    if ($plantaId <= 0 || !is_array($pontos) || count($pontos) < 2 || $distancia <= 0) {
        json_response(['ok' => false, 'erro' => 'Dados de fluxo incompletos.'], 400);
    }

    $stmt = db()->prepare(
        'INSERT INTO fluxos (planta_id, pagina, nome, tipo_fluxo, cor, pontos_json, distancia_total_metros)
         VALUES (:planta_id, :pagina, :nome, :tipo_fluxo, :cor, :pontos_json, :distancia_total_metros)'
    );
    $stmt->execute([
        ':planta_id' => $plantaId,
        ':pagina' => $pagina,
        ':nome' => $nome !== '' ? $nome : 'Fluxo',
        ':tipo_fluxo' => $tipoFluxo !== '' ? $tipoFluxo : 'Outro',
        ':cor' => $cor,
        ':pontos_json' => json_encode(array_values($pontos), JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES),
        ':distancia_total_metros' => $distancia,
    ]);

    json_response(['ok' => true, 'id' => (int) db()->lastInsertId()]);
} catch (Throwable $e) {
    json_response(['ok' => false, 'erro' => $e->getMessage()], 500);
}
