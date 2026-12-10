# ti3062-03 · Sistema de gestión del Proyecto Integrador Cloud

Aplicación web propia que **reemplaza al informe tradicional** del Proyecto Integrador de Seguridad en Infraestructura Cloud y Redes. Permite registrar la planificación, la problemática, el análisis cloud, los controles NIST SP 800-53 Rev. 5, la bitácora de implementación en AWS, las evidencias, las pruebas y la evaluación final, y **genera automáticamente el documento técnico en PDF** a partir de esos datos.

Caso: *Plataforma segura de registro de clientes y mascotas — Clínica Veterinaria Huellitas del Elqui*.

| | |
|---|---|
| **Autor** | Cristóbal Estay Pozo · N° de lista 03 |
| **Asignatura** | TI3062 Gestión de Seguridad de la Información · Ingeniería en Informática · INACAP Sede La Serena |
| **Docente** | Rodrigo Alejandro Ledezma Jaime |
| **URL publicada (Cloudflare Pages)** | https://ti3062-03-cpp.pages.dev |
| **Repositorio** | https://github.com/cristobal-estay/ti3062-03 |
| **Aplicación del caso (AWS, web-03)** | http://44.195.226.182/ |

> El subdominio `ti3062-03.pages.dev` ya estaba registrado por otra cuenta de Cloudflare ajena a este proyecto, por lo que el sistema se publicó en `ti3062-03-cpp.pages.dev` (situación informada al docente). La desviación está documentada como hallazgo **HZ-01**.

## Módulos

- **Panel de resumen:** indicadores calculados desde los datos (avance, tareas por estado, controles implementados, pruebas aprobadas o fallidas, riesgos residuales, trazabilidad y cobertura).
- **Datos del proyecto:** portada, introducción, alcance, conclusiones y referencias.
- **Gestión y planificación:** hitos, tareas por rol (administración, desarrollo, auditoría) y cronograma.
- **Problemática y requerimientos:** contexto, actores, procesos, necesidades, características clave, RF/RNF, dependencias y limitaciones.
- **Análisis cloud y multicloud:** proveedores, tabla comparativa con costos y fuente, y justificación de la selección.
- **Controles NIST:** componentes con control de acceso, controles con riesgo, punto de aplicación, capa y requerimiento.
- **Implementación y bitácora:** topología y Security Groups leídos en vivo desde la API de AWS, disponibilidad y registro por fecha de cada configuración.
- **AWS en vivo:** registros de la base de datos de bd-03 e inventario de la infraestructura (instancias, Security Groups, VPC, subredes, rutas, volúmenes, snapshots y configuración de web-03), actualizados automáticamente cada 20 segundos mediante las funciones `functions/api/clinica.js` y `functions/api/aws.js` de Cloudflare Pages.
- **Evidencias:** capturas con título, descripción, referencia y análisis.
- **Validación y cierre:** pruebas P1–P12 (P12: sincronización en tiempo real con AWS), hallazgos, análisis CIA, riesgos residuales, Gobierno TI y acciones de mejora.
- **Documento y datos:** generación del PDF, exportación e importación JSON y verificación de los mínimos de la pauta.

## Instrucciones de uso

1. Abre https://ti3062-03-cpp.pages.dev. La primera vez el sistema carga automáticamente `data/proyecto-03.json` desde este repositorio.
2. Recorre los módulos desde el menú lateral. Usa **Editar** o **Agregar** para modificar datos. Los cambios se guardan solos en el navegador (IndexedDB) y se mantienen al recargar la página.
3. Presiona **Generar PDF** (arriba a la derecha o en *Documento y datos*). El documento se construye en ese momento con los datos actuales. Si modificas un dato y lo vuelves a generar, el PDF refleja el cambio.
   - Formato: Arial 11 pt, interlineado sencillo, evidencias como figuras numeradas dentro del texto.
   - Si el navegador (Chrome o Edge) pide permiso para **usar las fuentes del equipo**, acéptalo para incrustar la Arial instalada. Si no, se usa Liberation Sans, que tiene las mismas métricas que Arial.
   - Nombre del archivo: `TI3062_U4_ES07_Informe_Estay_Pozo.pdf`.
4. En *Documento y datos*:
   - **Exportar JSON** descarga el proyecto completo, imágenes incluidas.
   - **Importar JSON** restaura un proyecto exportado.
   - **Cargar desde el repositorio** vuelve a la versión publicada en `data/proyecto-03.json`.
5. Para actualizar el repositorio, exporta el JSON y reemplaza `data/proyecto-03.json` con un nuevo commit.

### Ejecución local

El sistema no requiere compilación. Por la carga del JSON con `fetch`, debe servirse por HTTP:

```bash
python -m http.server 8000
```

Luego abre http://localhost:8000.

## Estructura del repositorio

```
index.html              Interfaz del sistema
css/styles.css          Estilos
js/app.js               Módulos, persistencia, importación/exportación e indicadores
js/pdf.js               Generación del documento técnico en PDF (pdfmake)
data/proyecto-03.json   Datos completos del proyecto, con las evidencias
fonts/                  Liberation Sans (SIL OFL 1.1), respaldo de Arial para el PDF
app-caso/               Código de la aplicación desplegada en web-03 y formato del archivo de credenciales
```

## Tecnologías

- HTML, CSS y JavaScript, sin frameworks.
- [pdfmake 0.2.12](https://pdfmake.github.io/docs/) desde jsDelivr.
- IndexedDB, con respaldo en localStorage.
- Google Fonts (Inter y Plus Jakarta Sans) para la interfaz.
- Liberation Sans (SIL Open Font License 1.1, ver `fonts/LICENSE-LiberationSans.txt`) para el PDF.

## Seguridad de la información publicada

- Las evidencias no incluyen llaves privadas, secretos MFA, códigos QR ni códigos de emergencia.
- La IP pública de administración, los correos y la clave del usuario de base de datos aparecen ocultos en las capturas.
- La aplicación del caso lee sus credenciales desde `/etc/app-03/db.ini` en web-03 (root:www-data, 640). Ese archivo no está en el repositorio; `app-caso/db.ini.ejemplo` solo muestra su formato.

## Estado para la defensa

- Documento técnico entregado: TI3062_U4_ES07_Informe_Estay_Pozo.pdf, generado por el sistema el 09-12-2026.
- Infraestructura AWS (web-03 y bd-03) encendida para la demostración en vivo.
- Antes de la defensa se actualiza la regla SSH de sg-web-03 con la IP de administración del lugar.
