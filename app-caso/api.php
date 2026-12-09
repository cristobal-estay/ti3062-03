<?php
declare(strict_types=1);
/*
 * API de solo lectura de la aplicación del caso (web-03).
 * Entrega en JSON los clientes y mascotas guardados en bd-03 (MariaDB, base ti3062_03)
 * para que el sistema de gestión (Cloudflare Pages) los muestre y los incluya en el informe.
 * Usa el mismo usuario app_03 (solo SELECT/INSERT) y las credenciales de /etc/app-03/db.ini.
 * Si db.ini define api_token, exige la cabecera X-Api-Token con ese valor.
 */
header('Content-Type: application/json; charset=utf-8');
header('Cache-Control: no-store');
header('X-Content-Type-Options: nosniff');
header('Access-Control-Allow-Origin: https://ti3062-03-cpp.pages.dev');

function salir(int $codigo, string $mensaje): void {
    http_response_code($codigo);
    echo json_encode(['error' => $mensaje], JSON_UNESCAPED_UNICODE);
    exit;
}
if ($_SERVER['REQUEST_METHOD'] !== 'GET') salir(405, 'Solo lectura (GET).');

$cfg = parse_ini_file('/etc/app-03/db.ini');
if ($cfg === false) salir(500, 'Error de configuración.');
if (!empty($cfg['api_token']) && !hash_equals((string)$cfg['api_token'], (string)($_SERVER['HTTP_X_API_TOKEN'] ?? ''))) {
    salir(401, 'No autorizado.');
}
try {
    $pdo = new PDO("mysql:host={$cfg['host']};dbname={$cfg['dbname']};charset=utf8mb4", $cfg['user'], $cfg['pass'], [
        PDO::ATTR_ERRMODE => PDO::ERRMODE_EXCEPTION,
        PDO::ATTR_DEFAULT_FETCH_MODE => PDO::FETCH_ASSOC,
        PDO::ATTR_EMULATE_PREPARES => false,
    ]);
    $clientes = $pdo->query('SELECT id, nombre, rut, telefono, correo FROM clientes ORDER BY id')->fetchAll();
    $mascotas = $pdo->query('SELECT m.id, m.nombre, m.especie, m.raza, m.fecha_nacimiento, m.cliente_id, c.nombre AS dueno, c.rut
                             FROM mascotas m JOIN clientes c ON c.id = m.cliente_id ORDER BY m.id')->fetchAll();
} catch (PDOException $e) {
    error_log($e->getMessage());
    salir(503, 'Base de datos no disponible.');
}
echo json_encode([
    'origen'    => 'bd-03 · MariaDB · base ' . $cfg['dbname'] . ' (consultada desde ' . gethostname() . ')',
    'generado'  => gmdate('c'),
    'clientes'  => $clientes,
    'mascotas'  => $mascotas,
], JSON_UNESCAPED_UNICODE | JSON_PRETTY_PRINT);
