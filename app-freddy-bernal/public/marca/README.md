# public/marca — el espacio del logo

Aquí van los archivos del logo del cliente cuando lleguen (decisión 15 del 03/12/2026). Hoy la carpeta solo tiene
este archivo: la web muestra el nombre en letras y el panel su cuadrito «FB».

## Qué falta (docs/PENDIENTES.md)

Juan manda los PNG del logo y las páginas del manual de marca con el color, la letra y el logo. Ningún archivo
inventado entra aquí, y nada de esto es una foto ni un dato de una persona.

## Qué archivos van

Todos en PNG, con fondo transparente, a 1× y a 2× (el de 2× con `@2x` antes de `.png`). Nombres en minúsculas, con
guiones, sin espacios ni acentos:

| Archivo | Para qué |
|---|---|
| `logo-primario.png`, `logo-primario@2x.png` | El logo sobre fondo claro (la cabecera de la web). |
| `logo-blanco.png`, `logo-blanco@2x.png` | El logo sobre fondo oscuro (el pie de la web y un teléfono en modo oscuro). |
| `logo-negro.png`, `logo-oliva.png`, `logo-naranja.png` (y sus `@2x`) | Las otras versiones del manual, si las hay. |
| `marca-primaria.png`, `marca-blanca.png` (y sus `@2x`) | El símbolo cuadrado (el cuadrito del panel). |

Alto recomendado del logo a 1×: 40 px (80 px el de 2×).

## Cómo se enciende

En `config/clients/fb.json`, `brand.identity` pasa de `null` a algo así (los números son el ancho y el alto en píxeles
del archivo de 1×):

```json
"identity": {
  "logo": {
    "primary": { "src": "/marca/logo-primario.png", "src2x": "/marca/logo-primario@2x.png", "width": 160, "height": 40 },
    "white": { "src": "/marca/logo-blanco.png", "src2x": "/marca/logo-blanco@2x.png", "width": 160, "height": 40 }
  },
  "mark": {
    "primary": { "src": "/marca/marca-primaria.png", "src2x": "/marca/marca-primaria@2x.png", "width": 40, "height": 40 },
    "white": { "src": "/marca/marca-blanca.png", "src2x": "/marca/marca-blanca@2x.png", "width": 40, "height": 40 }
  },
  "slogan": null
}
```

Lo revisa `brandIdentitySchema` (`src/lib/web/site-settings.ts`): solo acepta archivos `.png` de `/marca/`; si algo no
tiene la forma, la web sigue con el nombre en letras. Lo dibujan `src/components/brand/brand-logo.tsx` (la web) y
`src/components/brand/brand-mark.tsx` (el símbolo), con lo que decide `src/lib/brand.ts`.
