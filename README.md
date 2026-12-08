# Pucón Creativo

Sitio de la Red de Gestión del Territorio Creativo de Pucón. La rama `main` alimenta GitHub Pages para [puconcreativo.cl](https://puconcreativo.cl/). Los cambios se revisan en ramas de trabajo antes de integrarse.

## Vista previa y validación

```sh
python3 -m http.server 8080
python3 scripts/validar.py
```

Abre `http://localhost:8080` para revisar la página y sus archivos JSON. GitHub Actions ejecuta la validación de la estructura y enlaces. GitHub Pages publica los archivos estáticos y aplica las exclusiones de `_config.yml`.

## Edición

- `content/sitio.json`: presentación y enlace al informe público del mapeo.
- `content/agenda.json` y `content/noticias.json`: la sección correspondiente aparece cuando contiene una entrada aprobada con `publicado: true`. Las imágenes de noticias pueden incluir `imagen_alt`.
- `assets/uploads/` y `documentos/`: solo imágenes y documentos autorizados para difusión pública. El repositorio es público. Mantén las bases de respuestas, información de contacto no autorizada y credenciales fuera de GitHub.
- `.pages.yml`: configuración editorial preparada para Pages CMS. Comprueba la instalación y los permisos antes de habilitar ese flujo.
- `content/analytics.json`: activa la medición solo con una propiedad GA4 autorizada y un identificador real. La etiqueta se carga después de aceptar estadísticas. Revisa medición mejorada, privacidad y eventos en GA4 antes de activar.
- `formulario_activo` en `content/sitio.json`: habilita el formulario junto con `formulario_url`, que contiene la URL publicada de Google Apps Script. Después de cambiar la implementación, comprueba la recepción y la dirección de respuesta en Gmail.

El mapeo publicado corresponde a un estudio exploratorio de participación voluntaria con 352 respuestas. Registra fuente, corte, denominadores y aprobación antes de reemplazar cifras o publicar un nuevo informe.

## Publicación y reversión

Abre un pull request a `main`, consulta los chequeos y revisa escritorio, móvil y navegación por teclado. Tras integrar, comprueba el despliegue de Pages, los canales de contacto, el sitemap y los recursos de marca. Si una versión falla, aplica una reversión mediante un nuevo commit y verifica el dominio tras el despliegue.
