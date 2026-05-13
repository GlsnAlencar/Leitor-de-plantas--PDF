<?php
declare(strict_types=1);

require __DIR__ . '/config.php';

try {
    $plantaId = isset($_GET['planta_id']) ? (int) $_GET['planta_id'] : 0;

    if ($plantaId > 0) {
        $stmt = db()->prepare('SELECT * FROM plantas WHERE id = :id');
        $stmt->execute([':id' => $plantaId]);
        $planta = $stmt->fetch();

        if (!$planta) {
            json_response(['ok' => false, 'erro' => 'Planta não encontrada.'], 404);
        }

        $medicoes = db()->prepare('SELECT * FROM medicoes WHERE planta_id = :id ORDER BY criado_em DESC, id DESC');
        $medicoes->execute([':id' => $plantaId]);

        $fluxos = db()->prepare('SELECT * FROM fluxos WHERE planta_id = :id ORDER BY criado_em DESC, id DESC');
        $fluxos->execute([':id' => $plantaId]);

        json_response([
            'ok' => true,
            'planta' => $planta,
            'medicoes' => $medicoes->fetchAll(),
            'fluxos' => $fluxos->fetchAll(),
        ]);
    }

    $stmt = db()->query('SELECT * FROM plantas ORDER BY criado_em DESC, id DESC');
    json_response(['ok' => true, 'plantas' => $stmt->fetchAll()]);
} catch (Throwable $e) {
    json_response(['ok' => false, 'erro' => $e->getMessage()], 500);
}
