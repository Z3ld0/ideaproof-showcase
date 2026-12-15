# IdeaProof

Validador gratuito de ideas de negocio de Yediel Cojuc. Compara hasta cinco alternativas y propone un experimento de bajo costo para los próximos 30 días.

Vista de escritorio · Plan · Android emulado · iPhone emulado · Actualización · Firma en escritorio · Firma en móvil

| Recorrido interactivo | Escritorio, 1440 px | Móvil, 390 px |
| --- | --- | --- |
| Calificar la demanda | Paso 1 | Étape 1 |
| Registrar una entrevista | Paso 2 | Étape 2 |
| Interpretar la cobertura | Paso 3 | Étape 3 |
| Probar la oferta | Paso 4 | Étape 4 |

## Integración estática

El contenido de `dist/` corresponde a `/herramientas/ideaproof/`. El archivo [catalog-entry.json](catalog-entry.json) contiene la ficha propuesta en los tres idiomas. El proyecto no modifica el catálogo del portafolio.

La compilación acepta `BASE_PATH` con barras inicial y final. El valor configura Vite, los enlaces, el alcance del service worker y los campos `id`, `start_url` y `scope` de cada manifiesto. La ruta debe resolver a su propio `index.html` por HTTPS. Los archivos `.webmanifest` se sirven como `application/manifest+json` y `sw.js` como JavaScript con revalidación. Las fuentes, los iconos y los tres idiomas se sirven desde la misma ruta.

## Sesión y decisiones

- El idioma sigue las preferencias del navegador, con respaldo `en-CA`. Se recuerda el idioma elegido. Por defecto, los datos se pierden al recargar o cerrar la pestaña. La exportación a texto o JSON incluye los experimentos y sus resultados.
- El botón **Ver cómo funciona** abre un ejemplo aislado de fotografías para menús. Solo recibe el idioma y el código de moneda. Sus cambios se descartan al salir. Ayuda permite volver a verlo.
- Un 5 es favorable en cada criterio. El puntaje es la media ponderada de las calificaciones conocidas multiplicada por 20. Los signos de interrogación se excluyen y las observaciones no alteran la nota. La cobertura cuenta cuántas de las cuatro categorías tienen registros.
- Se sugiere una prioridad cuando hay ventas registradas, las mismas categorías cubiertas, calificaciones completas para todos los criterios con peso, costos fijos y horas dentro de los recursos, y un primer puesto sin empate. El resultado orienta una prueba y no predice ventas futuras.
- Los cálculos monetarios usan unidades menores con `bigint`. La contribución por venta equivale a precio menos costo variable. Si es positiva, el punto de equilibrio redondea hacia arriba el cociente entre costos fijos y contribución. Se necesitan los tres importes.
- El cambio de moneda exige un escenario nuevo o una tasa con fecha y fuente. La conversión redondea a la unidad menor más cercana, con las mitades hacia arriba. Las cotizaciones conservan su código y se excluyen de los costos. Los importes exportados tienen punto decimal y código ISO.
- El catálogo local deriva de la [lista vigente de SIX](https://www.six-group.com/en/products-services/financial-information/market-reference-data/data-standards.html) publicada el 17 de septiembre de 2026. Contiene 155 códigos con unidad menor numérica y sin marca de fondo. `node scripts/catalog.mjs` regenera el archivo desde el XML oficial. El build y la app utilizan la copia versionada.

## Precio y canales

Comparación en escritorio · Edición en iPhone emulado

Selecciona una idea y abre **Precio y canales**. El laboratorio copia el precio y los costos de esa idea como punto de partida para venta directa, marketplace y mayoreo. Los tres escenarios son independientes. Un campo vacío significa que falta un dato. Escribe cero si un costo no aplica.

- La comisión por venta suma la cuota fija y el porcentaje del precio. El porcentaje se redondea a la unidad menor de la moneda en cada venta.
- La contribución por venta resta del precio el costo variable, la comisión y el envío que cubre el vendedor.
- Con contribución positiva, el punto de equilibrio redondea hacia arriba los costos fijos totales divididos entre la contribución. Con contribución nula o negativa, el equilibrio no es alcanzable.
- El resultado por hora divide la contribución del volumen estimado, menos los costos fijos, entre las horas totales de ese volumen. Los empates de redondeo se alejan de cero.

Guardar la comparación conserva los supuestos de esa idea. **Preparar experimento** abre una propuesta editable con el canal, el precio, la contribución, el volumen y el tiempo cuando proceda. El experimento se incorpora al plan al confirmar el formulario. Estas dos acciones dejan intactas la matriz y las ventas registradas.

## Respaldo y restauración sin conexión

Selección en escritorio · Confirmación en Android emulado

En **Exportar** o **Más opciones**, elige **Crear respaldo**. Selecciona las ideas, la matriz con su evidencia, los supuestos por canal, los planes y los experimentos que quieras conservar. Los archivos TXT y JSON son informes sin cifrar y no se importan como respaldo.

**Restaurar respaldo** permite abrir el archivo `.ideaproof` desde la sesión o la pantalla vacía. Revisa la moneda, las ideas y el alcance antes de reemplazar la sesión completa. El archivo conserva los importes en unidades menores y sus monedas originales. La restauración no activa el guardado local. Si ya estaba activo, el aviso indica que la confirmación también reemplazará la copia del navegador.

El formato binario v1 empieza con `IDEAPROOF` en ASCII, un byte de versión, 16 bytes de sal aleatoria y un vector de inicialización aleatorio de 12 bytes. [Web Crypto](https://developer.mozilla.org/en-US/docs/Web/API/AesGcmParams) autentica esa cabecera con AES-256-GCM y una etiqueta de 128 bits. La clave se deriva con PBKDF2-HMAC-SHA-256 y [600 000 iteraciones](https://cheatsheetseries.owasp.org/cheatsheets/Password_Storage_Cheat_Sheet.html#pbkdf2). La contraseña se usa en memoria. No hay recuperación de contraseña. El cifrado cubre el archivo descargado y no se extiende al guardado opcional del navegador.

## Próximo experimento

| Prueba sin conexión | Capturas |
| --- | --- |
| Escritorio en español | Guardar · Revisar evidencia · Comparar resultados |
| Pixel 7 emulado en inglés | Calendario · Resultado |
| WebKit con perfil de iPhone a 390 px en francés | Plan · Calendario · Resultado |

Desde el plan de 30 días, elige **Guardar próximo experimento**. Define la acción, la fecha, el tope y una señal observable. Elige qué hacer si la señal se cumple, si no se cumple y si el resultado queda inconcluso. Un tope superior al presupuesto se rechaza. Para subir el tope del plan dentro del presupuesto se pide confirmación.

Al registrar el resultado, describe lo ocurrido sin datos de contacto. Cuenta solo observaciones nuevas y señala qué criterios respaldan. La comparación usa la misma matriz y los mismos pesos inmediatamente antes y después del registro. La confianza muestra cuántos tipos de evidencia hay, de cuatro posibles. Un resultado inconcluso conserva la nota y aplica tu regla sin cambiar la matriz. Los topes del historial conservan la moneda en que se registraron.

El guardado en este dispositivo es opcional. Al activarlo se conserva la sesión completa en `ideaproof.session.v1` en el perfil del navegador. En **Más opciones**, **Borrar registros de experimentos** conserva las ideas y los cambios que aplicaste a la matriz. **Borrar copia del dispositivo** desactiva el guardado y mantiene el trabajo abierto en memoria.

**Llevar al calendario** genera un archivo `.ics` con título neutro y enlace fijo a la app. La hora usa la zona del dispositivo y se exporta en UTC. Abre el archivo y añade el evento al calendario para usar su alarma opcional. Editar o borrar el experimento no modifica las copias importadas.

El servidor de vista previa sirve los archivos de la app desde el mismo origen. En Chromium, una cabecera `Vary: Origin` para los recursos estáticos impidió recuperar el JavaScript y el CSS sin red. La vista previa local desactiva CORS para evitar esa diferencia.

## Instalación y actualizaciones

En Android se usa el aviso nativo cuando Chrome lo ofrece. En iPhone, Safari permite usar Compartir y Agregar a pantalla de inicio. La app indica cuándo se completó la preparación sin conexión.

Cada compilación calcula una huella del contenido. El service worker precarga los archivos de la nueva versión y espera. La app busca cambios al abrir, volver al primer plano, recuperar la conexión o cambiar de vista. Para una pestaña siempre visible se usa como respaldo el intervalo de registro obsoleto de la [especificación de service workers](https://www.w3.org/TR/service-workers/#service-worker-registration-concept). El aviso permite exportar, posponer o recargar. Al aceptar, se activa la nueva versión y se recarga esa pestaña. Solo se retiran las cachés anteriores de la misma ruta.

## Verificación local

Entorno utilizado con Node.js 22.21.1 y npm 11.7.0.

```sh
npm ci
npm run typecheck
npm run lint
npm test
npm run build
npx playwright install chromium webkit
npm run qa
npm run qa:experiments
npm run qa:lab
npm run preview
```

La verificación de navegador sirve la compilación en bucle local. Chromium usa HTTPS con un certificado efímero limitado a la prueba. WebKit usa el origen local seguro. La prueba cambia el contenido servido para comprobar el ciclo de actualización y abre `start_url` sin red. También verifica la conservación de datos, los controles traducidos, la guía y el cambio de año sin conexión. Las pruebas de accesibilidad automatizadas no sustituyen una revisión con lector de pantalla. Los perfiles móviles y el evento de instalación de Android se simulan. La instalación nativa y el arranque desde un icono en teléfonos físicos no se han comprobado.
