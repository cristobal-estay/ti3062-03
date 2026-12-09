<?php
declare(strict_types=1);
$cfg = parse_ini_file('/etc/app-03/db.ini');
if ($cfg === false) { http_response_code(500); exit('Error de configuración'); }
try {
    $pdo = new PDO("mysql:host={$cfg['host']};dbname={$cfg['dbname']};charset=utf8mb4", $cfg['user'], $cfg['pass'], [
        PDO::ATTR_ERRMODE => PDO::ERRMODE_EXCEPTION,
        PDO::ATTR_DEFAULT_FETCH_MODE => PDO::FETCH_ASSOC,
        PDO::ATTR_EMULATE_PREPARES => false,
    ]);
} catch (PDOException $e) {
    error_log($e->getMessage());
    http_response_code(503);
    exit('Base de datos no disponible');
}
function h($s): string { return htmlspecialchars((string)$s, ENT_QUOTES, 'UTF-8'); }
function rut_valido(string $rut): bool {
    if (!preg_match('/^(\d{7,8})-([\dK])$/', $rut, $m)) return false;
    $s = 0; $f = 2;
    for ($i = strlen($m[1]) - 1; $i >= 0; $i--) { $s += (int)$m[1][$i] * $f; $f = $f === 7 ? 2 : $f + 1; }
    $dv = 11 - ($s % 11);
    $dv = $dv === 11 ? '0' : ($dv === 10 ? 'K' : (string)$dv);
    return $dv === $m[2];
}
$especies = ['Perro', 'Gato', 'Ave', 'Conejo', 'Otro'];
$errores = []; $ok = '';
if ($_SERVER['REQUEST_METHOD'] === 'POST') {
    $tipo = $_POST['tipo'] ?? '';
    if ($tipo === 'cliente') {
        $nombre = trim($_POST['nombre'] ?? '');
        $rut = strtoupper(str_replace(['.', ' '], '', trim($_POST['rut'] ?? '')));
        $tel = str_replace(' ', '', trim($_POST['telefono'] ?? ''));
        $correo = trim($_POST['correo'] ?? '');
        if ($nombre === '' || strlen($nombre) > 100) $errores[] = 'Nombre obligatorio (máx. 100 caracteres).';
        if (!rut_valido($rut)) $errores[] = 'RUT inválido (formato 12345678-9 con dígito verificador correcto).';
        if (!preg_match('/^\+?\d{8,12}$/', $tel)) $errores[] = 'Teléfono inválido (8 a 12 dígitos).';
        if (!filter_var($correo, FILTER_VALIDATE_EMAIL) || strlen($correo) > 120) $errores[] = 'Correo inválido.';
        if (!$errores) {
            try {
                $pdo->prepare('INSERT INTO clientes (nombre, rut, telefono, correo) VALUES (?, ?, ?, ?)')
                    ->execute([$nombre, $rut, $tel, $correo]);
                $ok = 'Cliente registrado correctamente.';
            } catch (PDOException $e) {
                $errores[] = $e->getCode() === '23000' ? 'El RUT ya está registrado.' : 'No se pudo registrar el cliente.';
            }
        }
    } elseif ($tipo === 'mascota') {
        $cid = filter_var($_POST['cliente_id'] ?? '', FILTER_VALIDATE_INT);
        $nombre = trim($_POST['nombre'] ?? '');
        $especie = $_POST['especie'] ?? '';
        $raza = trim($_POST['raza'] ?? '');
        $fn = $_POST['fecha_nacimiento'] ?? '';
        if ($cid === false) $errores[] = 'Debe seleccionar un cliente.';
        if ($nombre === '' || strlen($nombre) > 60) $errores[] = 'Nombre de la mascota obligatorio (máx. 60).';
        if (!in_array($especie, $especies, true)) $errores[] = 'Especie inválida.';
        if ($raza === '' || strlen($raza) > 60) $errores[] = 'Raza obligatoria (máx. 60).';
        $d = DateTime::createFromFormat('!Y-m-d', $fn);
        if (!$d || $d->format('Y-m-d') !== $fn || $d > new DateTime()) $errores[] = 'Fecha de nacimiento inválida.';
        if (!$errores) {
            try {
                $pdo->prepare('INSERT INTO mascotas (cliente_id, nombre, especie, raza, fecha_nacimiento) VALUES (?, ?, ?, ?, ?)')
                    ->execute([$cid, $nombre, $especie, $raza, $fn]);
                $ok = 'Mascota registrada correctamente.';
            } catch (PDOException $e) {
                $errores[] = 'No se pudo registrar la mascota (cliente inexistente).';
            }
        }
    }
}
$clientes = $pdo->query('SELECT id, nombre, rut FROM clientes ORDER BY nombre')->fetchAll();
$t0 = microtime(true);
$lista = $pdo->query('SELECT m.nombre AS mascota, m.especie, m.raza, m.fecha_nacimiento, c.nombre AS dueno, c.rut, c.telefono, c.correo
                      FROM mascotas m JOIN clientes c ON c.id = m.cliente_id ORDER BY c.nombre, m.nombre')->fetchAll();
$ms = round((microtime(true) - $t0) * 1000, 1);
?>
<!DOCTYPE html>
<html lang="es">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>Clínica Veterinaria Huellitas del Elqui</title>
<style>
body{font-family:system-ui,Arial,sans-serif;margin:0;background:#f4f6f8;color:#1f2933}
header{background:#c8102e;color:#fff;padding:16px 24px}header h1{margin:0;font-size:22px}header p{margin:4px 0 0;opacity:.9}
main{max-width:1100px;margin:20px auto;padding:0 16px}.grid{display:grid;grid-template-columns:1fr 1fr;gap:16px}
.card{background:#fff;border-radius:8px;padding:16px 20px;box-shadow:0 1px 3px rgba(0,0,0,.1);margin-bottom:16px}
label{display:block;margin-top:8px;font-size:14px}input,select{width:100%;padding:7px;margin-top:3px;box-sizing:border-box;border:1px solid #cbd2d9;border-radius:4px}
button{margin-top:12px;background:#c8102e;color:#fff;border:0;padding:8px 16px;border-radius:4px;cursor:pointer}
table{width:100%;border-collapse:collapse;font-size:14px}th,td{border-bottom:1px solid #e4e7eb;padding:6px;text-align:left}th{background:#f0f2f5}
.ok{background:#e3f9e5;color:#1f6f2b;padding:8px 12px;border-radius:4px}.err{background:#fde8e8;color:#9b1c1c;padding:8px 12px;border-radius:4px}
small{color:#616e7c}@media(max-width:800px){.grid{grid-template-columns:1fr}}
</style>
</head>
<body>
<header><h1>Clínica Veterinaria Huellitas del Elqui</h1><p>Registro de clientes y mascotas · web-03 · TI3062</p></header>
<main>
<?php if ($ok): ?><p class="ok"><?= h($ok) ?></p><?php endif; ?>
<?php if ($errores): ?><div class="err"><?php foreach ($errores as $e): ?><div><?= h($e) ?></div><?php endforeach; ?></div><?php endif; ?>
<div class="grid">
<section class="card">
<h2>Registrar cliente</h2>
<form method="post">
<input type="hidden" name="tipo" value="cliente">
<label>Nombre completo<input name="nombre" maxlength="100" required></label>
<label>RUT<input name="rut" placeholder="12345678-9" maxlength="12" required></label>
<label>Teléfono<input name="telefono" placeholder="+56912345678" maxlength="13" required></label>
<label>Correo<input type="email" name="correo" maxlength="120" required></label>
<button type="submit">Guardar cliente</button>
</form>
</section>
<section class="card">
<h2>Registrar mascota</h2>
<form method="post">
<input type="hidden" name="tipo" value="mascota">
<label>Dueño<select name="cliente_id" required><option value="">Seleccione un cliente</option>
<?php foreach ($clientes as $c): ?><option value="<?= (int)$c['id'] ?>"><?= h($c['nombre']) ?> (<?= h($c['rut']) ?>)</option><?php endforeach; ?>
</select></label>
<label>Nombre<input name="nombre" maxlength="60" required></label>
<label>Especie<select name="especie" required><?php foreach ($especies as $e): ?><option><?= h($e) ?></option><?php endforeach; ?></select></label>
<label>Raza<input name="raza" maxlength="60" required></label>
<label>Fecha de nacimiento<input type="date" name="fecha_nacimiento" required></label>
<button type="submit">Guardar mascota</button>
</form>
</section>
</div>
<section class="card">
<h2>Mascotas registradas y contacto del dueño</h2>
<table>
<tr><th>Mascota</th><th>Especie</th><th>Raza</th><th>Nacimiento</th><th>Dueño</th><th>RUT</th><th>Teléfono</th><th>Correo</th></tr>
<?php foreach ($lista as $r): ?>
<tr><td><?= h($r['mascota']) ?></td><td><?= h($r['especie']) ?></td><td><?= h($r['raza']) ?></td><td><?= h($r['fecha_nacimiento']) ?></td><td><?= h($r['dueno']) ?></td><td><?= h($r['rut']) ?></td><td><?= h($r['telefono']) ?></td><td><?= h($r['correo']) ?></td></tr>
<?php endforeach; ?>
<?php if (!$lista): ?><tr><td colspan="8">Sin registros.</td></tr><?php endif; ?>
</table>
<p><small><?= count($lista) ?> registros · consulta en <?= h($ms) ?> ms</small></p>
</section>
</main>
</body>
</html>
