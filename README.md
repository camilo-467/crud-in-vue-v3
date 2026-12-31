# CRUD de clientes en Vue 3

Aplicación solo de frontend para **crear, listar, buscar, editar y eliminar clientes**. Hecha con
Vue 3 (Composition API y `<script setup>`), TypeScript estricto y Vite, con un estilo visual
tipo **Liquid Glass**. Los datos se guardan en el `localStorage` del navegador: no hay servidor
ni base de datos.

Creado por [Juan Camilo Corrales Ortiz](https://github.com/camilo-467).

## Qué hace

- **Registrar:** formulario con nombre, documento, correo, teléfono y ciudad (opcional), con
  validación y mensajes de error por campo.
- **Listar:** cada cliente aparece en una tarjeta con icono de usuario y su nombre.
- **Buscar:** filtra por nombre, documento, correo o ciudad, sin importar tildes ni mayúsculas.
- **Editar:** el botón Editar de cada tarjeta carga sus datos en el formulario; al guardar se
  conserva el id y la fecha de registro, y se anota la fecha de edición.
- **Eliminar:** pide confirmación con un diálogo: “¿Estás seguro de eliminar a …?”, y al
  terminar muestra un aviso: “Se eliminó correctamente a …”. El aviso se cierra solo a los 6 s
  (se pausa con el mouse encima o con el foco) o con su botón Cerrar.
- **¿Qué es un CRUD?:** una sección de la página explica las cuatro operaciones, cómo está hecha
  la app (TypeScript, pruebas unitarias, validaciones) y las reglas de cada campo.

## Requisitos

Node.js `^22.18.0` o `>=24.12.0` (lo exigen Vite 8 y las herramientas del proyecto).
`.node-version` fija Node 24, que es también el que usa Cloudflare Workers Builds por defecto.

## Comandos

```bash
npm ci               # instala las dependencias exactas de package-lock.json
npm run dev          # servidor de desarrollo en http://localhost:5173
npm run test         # pruebas con Vitest (lógica, almacenamiento y componentes)
npm run lint         # ESLint (reglas recomendadas de Vue y TypeScript con tipos)
npm run type-check   # vue-tsc en modo estricto
npm run format       # Prettier
npm run check        # formato + lint + tipos + pruebas, ideal para CI
npm run build        # genera dist/ listo para publicar
npm run preview      # sirve dist/ en local
```

## Estructura

```
src/
  types/client.ts            tipos de dominio (Client, ClientDraft, errores)
  domain/clientRules.ts      normalización y validación (funciones puras)
  domain/search.ts           búsqueda sin tildes (función pura)
  storage/clientStorage.ts   lectura y escritura validada en localStorage
  composables/useClients.ts  estado reactivo y operaciones del CRUD
  components/                ClientForm, SearchBar, ClientList, ClientCard, ConfirmDialog,
                             AboutCrud, AppFooter, UserIcon, GitHubIcon
  App.vue                    composición de la página y anuncios para lectores de pantalla
  styles/                    estilos en SCSS
    main.scss                punto de entrada: importa los parciales en orden
    _variables.scss          puntos de quiebre, área táctil, radios
    _mixins.scss             up(), down(), motion-ok, glass-surface, backdrop-blur
    _tokens.scss             colores como propiedades CSS (modo claro y oscuro)
    _glass.scss              superficies de vidrio generadas desde una lista de selectores
    _transitions.scss        clases de <Transition>/<TransitionGroup> (sin "reducir movimiento")
    _layout, _form, _buttons, _search, _cards, _about, _footer, _toast, _dialog,
    _accessibility           un parcial por parte de la interfaz
public/
  _headers                   cabeceras de seguridad (CSP estricta) para Cloudflare
  404.html, favicon.svg, robots.txt
```

## Decisiones de diseño

- **Lógica pura separada de la interfaz:** validación, búsqueda y almacenamiento no dependen de
  Vue, así se prueban sin montar componentes.
- **Nunca se confía en `localStorage`:** cada registro leído pasa las mismas reglas que el
  formulario; los inválidos o duplicados se descartan y se avisa en pantalla. Si el navegador
  bloquea el almacenamiento o se llena la cuota, la app sigue funcionando y lo indica.
- **Sin `v-html`:** todo se pinta con interpolación, que Vue escapa. ESLint lo prohíbe.
- **Ids con `crypto.randomUUID()`** (aleatorio criptográfico).
- **Accesibilidad (WCAG 2.2 AA):** etiquetas visibles, `aria-invalid` y `aria-describedby` en los
  errores, foco al primer campo inválido, diálogo con `role="alertdialog"`, foco inicial en
  “Cancelar”, foco atrapado con Tab, cierre con Escape, fondo `inert` y devolución del foco.
  Contraste AA en modo claro y oscuro, objetivos táctiles de 44 px y respeto a
  `prefers-reduced-motion`.
- **SCSS con Sass:** los estilos están en parciales (`src/styles/`) que usan variables,
  mapas, mixins, una función y anidación. Vite los compila con `sass` (Dart Sass 1.109.0,
  MIT), única dependencia de desarrollo añadida para esto. Los colores siguen siendo
  propiedades personalizadas de CSS porque cambian en tiempo de ejecución entre modo claro y
  oscuro, algo que las variables de Sass (que se resuelven al compilar) no pueden hacer.
- **Estilo Liquid Glass sin librerías:** superficies translúcidas con `backdrop-filter`, brillo
  en los bordes y un fondo de degradados en CSS puro. Se comprobó que el texto mantiene un
  contraste de al menos 4.5:1 incluso sobre el color más claro del fondo. Si el navegador no
  admite el desenfoque, o la persona activa “reducir transparencia”, las superficies pasan a ser
  sólidas; en modo de alto contraste se dibujan bordes.
- **Transiciones:** `<TransitionGroup>` anima la entrada, la salida y el reacomodo de las
  tarjetas (FLIP); `<Transition>` anima el diálogo, el aviso de éxito, los errores de cada campo
  y los estados vacíos. Las clases viven en `_transitions.scss` dentro de
  `prefers-reduced-motion: no-preference`: si la persona pide reducir el movimiento, no hay
  animaciones.
- **Responsive (mobile first en lo que importa):** debajo de 520 px se reducen márgenes, radios
  y desenfoque, los botones de las tarjetas se reparten el ancho, los del formulario y el
  diálogo ocupan todo el ancho, y se respetan las zonas seguras (`env(safe-area-inset-*)`). Las
  rejillas usan `minmax(min(…, 100%), 1fr)` para no desbordarse en pantallas de 320 px.
- **Icono de GitHub:** es la marca oficial de Octicons (`@primer/octicons` 19.44.0, MIT),
  copiada como SVG en `GitHubIcon.vue`, sin instalar el paquete.
- **Sin dependencias de ejecución salvo Vue.** El resto son herramientas de desarrollo.
  `package.json` fija con `overrides` versiones parcheadas de `glob`, `minimatch` y
  `editorconfig`, que llegan de forma transitiva por `@vue/test-utils` (`npm audit` queda en 0).

## Publicar como sitio estático en Cloudflare

Igual que la calculadora: es un sitio estático, sin código de servidor. Está desplegada en
Cloudflare Workers, conectada a este repositorio: cada push a `main` se construye y se publica
solo.

### Opción A: Workers con recursos estáticos (la que recomienda Cloudflare)

`wrangler.jsonc` sirve la carpeta `dist/` y aplica `public/_headers` (que Vite copia a `dist/`).

- Desde Git: en **Workers & Pages → Create application**, conectar el repositorio de GitHub, elegir el
  repositorio, comando de build `npm run build` y comando de despliegue `npx wrangler deploy`.
- Desde la terminal: `npm run build` y luego `npx wrangler deploy`.

La dirección queda como `crud-in-vue-v3.<tu-subdominio>.workers.dev`. Con el repositorio conectado,
cada push a `main` vuelve a construir y desplegar el sitio.

### Opción B: Pages subiendo archivos

`npm run build` y en **Workers & Pages → Create application**, en la opción de Pages para subir archivos, arrastrar el
contenido de `dist/`.

## Privacidad

Los datos de los clientes se quedan en el navegador de quien usa la app. Es una demostración:
si se usara con datos reales de personas en Colombia, aplicaría la Ley 1581 de 2012 (aviso de
privacidad, autorización del titular y finalidad del tratamiento), y conviene revisarlo con un
abogado antes de usarla así.
