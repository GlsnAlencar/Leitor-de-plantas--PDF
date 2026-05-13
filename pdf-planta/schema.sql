CREATE TABLE IF NOT EXISTS plantas (
    id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    nome VARCHAR(180) NOT NULL,
    arquivo_pdf VARCHAR(255) NOT NULL,
    pagina_padrao INT UNSIGNED NOT NULL DEFAULT 1,
    escala_pixels DECIMAL(14,4) NULL,
    escala_metros DECIMAL(14,4) NULL,
    pixels_por_metro DECIMAL(14,6) NULL,
    criado_em TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS medicoes (
    id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    planta_id INT UNSIGNED NOT NULL,
    pagina INT UNSIGNED NOT NULL,
    tipo VARCHAR(40) NOT NULL DEFAULT 'distancia',
    pontos_json JSON NOT NULL,
    distancia_metros DECIMAL(14,4) NOT NULL,
    criado_em TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    INDEX idx_medicoes_planta_pagina (planta_id, pagina),
    CONSTRAINT fk_medicoes_plantas
        FOREIGN KEY (planta_id) REFERENCES plantas (id)
        ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS fluxos (
    id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    planta_id INT UNSIGNED NOT NULL,
    pagina INT UNSIGNED NOT NULL,
    nome VARCHAR(160) NOT NULL,
    tipo_fluxo VARCHAR(80) NOT NULL,
    cor VARCHAR(20) NOT NULL,
    pontos_json JSON NOT NULL,
    distancia_total_metros DECIMAL(14,4) NOT NULL,
    criado_em TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    INDEX idx_fluxos_planta_pagina (planta_id, pagina),
    CONSTRAINT fk_fluxos_plantas
        FOREIGN KEY (planta_id) REFERENCES plantas (id)
        ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
