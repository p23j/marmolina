# Marmolina Web: catálogo, pedidos, administrador y Excel

Catálogo interactivo con dos ambientes (Playa y Atardecer), panel de administrador con PIN y exportación real a Excel (.xlsx).
Stack: Vite + React + TypeScript + Tailwind CSS v4 + exceljs.

## Arrancar

```powershell
cd "C:\Users\pedro\Desktop\marmolina web\app"
npm install      # solo la primera vez
npm run dev -- --host 127.0.0.1 --port 5180
```

Abre http://127.0.0.1:5180. Para publicar: `npm run build` genera `dist/` (hosting estático: Netlify, Vercel, Cloudflare Pages).

## Dos ambientes

| Ambiente | Para | Cómo se ve |
| --- | --- | --- |
| Playa | Vestidos de baño, accesorios de playa | Claro y fresco, agua turquesa, tinta azul profunda |
| Atardecer | Zapatos (balerinas, cuñas, sandalias) y espadriles | Última luz ámbar, fondo profundo, texto claro |

Se cambia con el selector "Playa · Atardecer" (portada y barra de categorías). Cada categoría tiene un ambiente por defecto y cada producto puede forzar el suyo desde el panel.
Los colores de cada ambiente están en `src/index.css` (bloques `:root[data-ambiente=…]`).

## Administrador (taller)

- Ruta: `#/admin` (enlace discreto "Taller" en el pie de página). PIN: `VITE_ADMIN_PIN` en `.env.local` (por defecto `2580`).
- **Productos y stock** (`#/admin`): precios en la misma lista, publicar/ocultar, pausar venta, crear/editar productos (categoría, colección, ambiente, tallas, variantes, fotos reales), stock por talla con − / + / número exacto y "Sumar fabricación".
- **Pedidos** (`#/admin/pedidos`): pedidos entrantes y descarga del Excel recopilatorio o de un pedido. Borrar un pedido devuelve sus unidades al stock.
- **Portada y categorías** (`#/admin/portada`): producto de portada por ambiente; crear, renombrar, reordenar y eliminar categorías y colecciones; asignar piezas a una colección.
- El cliente nunca ve botones de Excel: solo su confirmación (número, estado y resumen).

⚠ En una web estática el PIN protege la entrada al panel, pero no es seguridad de servidor. Cuando haya backend, valida el PIN allí.

## Stock

- `stock` por talla en cada producto (`{ "36": 4, "37": 0 }`). Sin `stock` = venta sin límite.
- Tienda: tallas sin existencias tachadas ("agotada"), "última"/"quedan N" cuando hay pocas; la cantidad no puede superar lo disponible; la bolsa avisa y no deja confirmar si algo se agotó.
- Al confirmar un pedido se descuenta automáticamente; al borrarlo desde el taller se devuelve.

## Persistencia (arquitectura)

| Qué | Dónde se guarda | Archivo |
| --- | --- | --- |
| Catálogo base, categorías y portada de fábrica | Código | `src/data/products.ts` |
| Productos, stock, categorías, colecciones y portada editados | localStorage del navegador | `src/lib/catalog/repository.ts` |
| Fotos subidas en el panel (originales, sin recomprimir) | IndexedDB del navegador (`idb:<id>`) | `src/lib/catalog/photos.ts` |
| Pedidos | localStorage | `src/lib/orders/repository.ts` |
| Excel (solo admin) | Generado en el navegador | `src/lib/excel/exportOrders.ts` |

Para conectar un backend (Supabase, API propia…) se reemplazan `catalogRepository`, `photos.ts` y `orderRepository`; el resto de la app no cambia.

Importante: hoy todo vive en el navegador. Los pedidos de clientes en sus propios teléfonos no llegan al panel del dueño hasta conectar un backend (o el webhook de `store-config.ts`).

## Fotos

- Solo fotos reales. Las de la carpeta del proyecto están copiadas en `public/images/catalog/` (originales intactos; mapa en `FOTOS.md`). Sus recortes sin fondo están en `public/images/cutouts/` (`scripts/recortar-fotos.py`).
- Las fotos subidas desde el panel se muestran completas, sin marco, con bordes difuminados.

## Pedidos y Excel

- Cliente: bolsa → datos de entrega → "Confirmar pedido" → confirmación con número `MAR-AAAA-0001`. Sin descargas.
- Taller → Pedidos: "Descargar pedidos (.xlsx)" con hojas **Pedidos** (una fila por producto: ID, fecha/hora, estado, cliente, teléfono, correo, ciudad, dirección, producto, categoría, colección, ambiente, variante, talla, cantidad, precio unitario, subtotal, total del pedido, notas), **Resumen por pedido** y **Por producto**.
- Si cambias un precio, la bolsa se recalcula al instante; los pedidos ya registrados conservan su precio.
- WhatsApp y webhook opcionales en `src/data/store-config.ts`.
