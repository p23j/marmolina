/**
 * Exportación a Excel (.xlsx) con exceljs.
 * - exportOrderXlsx(order): un pedido con cabecera de cliente y detalle.
 * - exportOrdersXlsx(orders): historial para el administrador con hojas "Pedidos"
 *   (una fila por producto), "Resumen por pedido" y "Por producto".
 *
 * exceljs se carga bajo demanda para que la tienda abra rápido.
 * Los .xlsx guardan texto en UTF-8, así que tildes y ñ se ven bien en Excel.
 */
import type { Borders, Cell, Workbook, Worksheet } from 'exceljs'
import { storeConfig } from '../../data/store-config'
import type { Order } from '../orders/types'

const C = {
  palm: 'FF1E3A34',
  ivory: 'FFF3EDE4',
  sand: 'FFFAF8F5',
  band: 'FFF1ECE4',
  gold: 'FFD4AF6A',
  ink: 'FF1E2622',
  muted: 'FF6B645B',
}
const MONEY = '"$" #,##0'
const FONT = 'Calibri'

const hair: Partial<Borders> = {
  bottom: { style: 'hair', color: { argb: C.gold } },
}

async function newWorkbook(): Promise<Workbook> {
  const { default: ExcelJS } = await import('exceljs')
  const wb = new ExcelJS.Workbook()
  wb.creator = storeConfig.brand
  wb.created = new Date()
  return wb
}

function styleHeaderRow(ws: Worksheet, rowNumber: number, from: number, to: number) {
  const row = ws.getRow(rowNumber)
  row.height = 26
  for (let c = from; c <= to; c++) {
    const cell = row.getCell(c)
    cell.font = { name: FONT, bold: true, size: 11, color: { argb: C.ivory } }
    cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: C.palm } }
    cell.alignment = { vertical: 'middle', horizontal: 'left', wrapText: true }
    cell.border = { bottom: { style: 'thin', color: { argb: C.gold } } }
  }
}

function styleBodyCell(cell: Cell, zebra: boolean) {
  cell.font = { name: FONT, size: 11, color: { argb: C.ink } }
  cell.alignment = { vertical: 'top', wrapText: true }
  cell.border = hair
  if (zebra) cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: C.sand } }
}

function title(ws: Worksheet, text: string, subtitle: string, lastCol: number) {
  ws.mergeCells(1, 1, 1, lastCol)
  const t = ws.getCell(1, 1)
  t.value = text
  t.font = { name: 'Georgia', size: 18, color: { argb: C.palm } }
  t.alignment = { vertical: 'middle' }
  ws.getRow(1).height = 32
  ws.mergeCells(2, 1, 2, lastCol)
  const s = ws.getCell(2, 1)
  s.value = subtitle
  s.font = { name: FONT, size: 10, italic: true, color: { argb: C.muted } }
  s.border = { bottom: { style: 'thin', color: { argb: C.gold } } }
}

/** exceljs escribe las fechas en UTC; las corrimos para que Excel muestre la hora local. */
function alignHeader(ws: Worksheet, row: number, cols: { money?: boolean; center?: boolean }[]) {
  cols.forEach((c, i) => {
    if (c.money) ws.getRow(row).getCell(i + 1).alignment = { vertical: 'middle', horizontal: 'right' }
    if (c.center) ws.getRow(row).getCell(i + 1).alignment = { vertical: 'middle', horizontal: 'center' }
  })
}

const toDate = (iso: string) => {
  const d = new Date(iso)
  return new Date(d.getTime() - d.getTimezoneOffset() * 60000)
}

const lineCategory = (l: Order['lines'][number]) => [l.category, l.ambiente].filter(Boolean).join(' · ') || '—'

function itemsSummary(order: Order) {
  return order.lines
    .map((l) => `${l.quantity} × ${l.name} (${l.colorName}, talla ${l.size})`)
    .join('\n')
}

/** Archivo generado: si el navegador no lo descargó solo, la interfaz ofrece un enlace para tocar. */
export interface ExcelFile {
  url: string
  filename: string
}

/** Precarga la librería de Excel para que el clic no espere la descarga del código. */
export const preloadExcel = () => import('exceljs').catch(() => {})

const isAppleMobile = () => /iP(hone|ad|od)/.test(navigator.userAgent) || (/Macintosh/.test(navigator.userAgent) && navigator.maxTouchPoints > 1)

async function download(wb: Workbook, filename: string): Promise<ExcelFile> {
  const buffer = await wb.xlsx.writeBuffer()
  const type = 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'
  const blob = new Blob([buffer], { type })
  const url = URL.createObjectURL(blob)
  // iPhone/iPad: Safari bloquea la descarga automática tras generar el archivo; se usa "Compartir → Guardar en Archivos".
  const file = new File([blob], filename, { type })
  let shared = false
  if (isAppleMobile() && navigator.canShare?.({ files: [file] })) {
    try {
      await navigator.share({ files: [file] })
      shared = true
    } catch (err) {
      if ((err as DOMException)?.name === 'AbortError') shared = true // la persona cerró el menú
    }
  }
  if (!shared) {
    const a = document.createElement('a')
    a.href = url
    a.download = filename
    a.rel = 'noopener'
    document.body.appendChild(a)
    a.click()
    a.remove()
  }
  // Se conserva un rato para el enlace de respaldo.
  setTimeout(() => URL.revokeObjectURL(url), 120_000)
  return { url, filename }
}

/* ───────────────────────── Pedido individual ───────────────────────── */

export async function buildOrderWorkbook(order: Order) {
  const wb = await newWorkbook()
  const ws = wb.addWorksheet(order.id, {
    pageSetup: { paperSize: 9, orientation: 'portrait', fitToPage: true, fitToWidth: 1, fitToHeight: 0 },
    views: [{ showGridLines: false }],
  })
  ws.columns = [
    { width: 6 },  // #
    { width: 30 }, // Producto
    { width: 24 }, // Categoría · ambiente
    { width: 16 }, // Color / variante
    { width: 8 },  // Talla
    { width: 11 }, // Cantidad
    { width: 16 }, // Precio unitario
    { width: 16 }, // Subtotal
    { width: 30 }, // Nota
  ]
  const LAST = 9
  title(ws, `${storeConfig.brand} · Pedido ${order.id}`, `${storeConfig.motto} — generado el ${new Date().toLocaleString(storeConfig.locale)}`, LAST)

  const info: [string, string | Date][] = [
    ['ID de pedido', order.id],
    ['Fecha y hora', toDate(order.createdAt)],
    ['Estado', order.status],
    ['Cliente', order.customer.name],
    ['Teléfono / WhatsApp', order.customer.phone],
    ['Correo', order.customer.email || '—'],
    ['Ciudad', order.customer.city],
    ['Dirección de entrega', order.customer.address || '—'],
    ['Notas del pedido', order.customer.notes || '—'],
  ]
  let r = 4
  for (const [label, value] of info) {
    const l = ws.getCell(r, 1)
    ws.mergeCells(r, 1, r, 2)
    l.value = label
    l.font = { name: FONT, size: 10, bold: true, color: { argb: C.muted } }
    l.alignment = { vertical: 'top' }
    ws.mergeCells(r, 3, r, LAST)
    const v = ws.getCell(r, 3)
    v.value = value
    v.font = { name: FONT, size: 11, color: { argb: C.ink }, bold: label === 'ID de pedido' }
    v.alignment = { vertical: 'top', wrapText: true, horizontal: 'left' }
    if (value instanceof Date) v.numFmt = 'dd/mm/yyyy hh:mm'
    if (label === 'Dirección de entrega' || label === 'Notas del pedido') {
      const len = String(value).length
      ws.getRow(r).height = Math.min(90, 16 * Math.max(1, Math.ceil(len / 70)))
    }
    r++
  }

  r += 1
  const headerRow = r
  ws.getRow(headerRow).values = ['#', 'Producto', 'Categoría · ambiente', 'Color / variante', 'Talla', 'Cantidad', 'Precio unitario', 'Subtotal', 'Nota del ítem']
  styleHeaderRow(ws, headerRow, 1, LAST)
  for (const c of [1, 5, 6]) ws.getRow(headerRow).getCell(c).alignment = { vertical: 'middle', horizontal: 'center' }
  for (const c of [7, 8]) ws.getRow(headerRow).getCell(c).alignment = { vertical: 'middle', horizontal: 'right' }

  order.lines.forEach((line, i) => {
    const row = ws.getRow(headerRow + 1 + i)
    const rn = row.number
    row.values = [
      i + 1,
      line.name,
      lineCategory(line),
      line.colorName,
      line.size,
      line.quantity,
      line.unitPrice,
      { formula: `F${rn}*G${rn}`, result: line.quantity * line.unitPrice },
      line.note || '',
    ]
    for (let c = 1; c <= LAST; c++) styleBodyCell(row.getCell(c), i % 2 === 1)
    row.getCell(1).alignment = { horizontal: 'center', vertical: 'top' }
    row.getCell(5).alignment = { horizontal: 'center', vertical: 'top' }
    row.getCell(6).alignment = { horizontal: 'center', vertical: 'top' }
    row.getCell(7).numFmt = MONEY
    row.getCell(8).numFmt = MONEY
  })

  const first = headerRow + 1
  const last = headerRow + order.lines.length
  const totalRow = ws.getRow(last + 2)
  totalRow.height = 26
  ws.mergeCells(totalRow.number, 1, totalRow.number, 5)
  totalRow.getCell(1).value = 'TOTAL'
  totalRow.getCell(6).value = { formula: `SUM(F${first}:F${last})`, result: order.units }
  totalRow.getCell(8).value = { formula: `SUM(H${first}:H${last})`, result: order.total }
  for (const c of [1, 6, 7, 8, 9]) {
    const cell = totalRow.getCell(c)
    cell.font = { name: FONT, bold: true, size: 12, color: { argb: C.palm } }
    cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: C.band } }
    cell.border = { top: { style: 'thin', color: { argb: C.gold } }, bottom: { style: 'double', color: { argb: C.gold } } }
    cell.alignment = { vertical: 'middle', horizontal: c === 6 ? 'center' : 'left' }
  }
  totalRow.getCell(8).numFmt = MONEY
  totalRow.getCell(8).alignment = { vertical: 'middle', horizontal: 'right' }

  return wb
}

export async function exportOrderXlsx(order: Order) {
  const wb = await buildOrderWorkbook(order)
  return download(wb, `${storeConfig.brand}-Pedido-${order.id}.xlsx`)
}

/* ───────────────────────── Consolidado ───────────────────────── */

export async function buildOrdersWorkbook(orders: Order[]) {
  const wb = await newWorkbook()
  const sorted = [...orders].sort((a, b) => a.createdAt.localeCompare(b.createdAt))

  const H = 4

  // Hoja 1: historial de pedidos, una fila por producto pedido (columnas pedidas por el taller)
  const wd = wb.addWorksheet('Pedidos', { views: [{ state: 'frozen', ySplit: 4, xSplit: 1, showGridLines: false }] })
  const dcols: { header: string; width: number; money?: boolean; date?: boolean; center?: boolean }[] = [
    { header: 'ID pedido', width: 15 },
    { header: 'Fecha y hora', width: 17, date: true },
    { header: 'Estado', width: 11 },
    { header: 'Cliente', width: 22 },
    { header: 'Teléfono / WhatsApp', width: 18 },
    { header: 'Correo', width: 24 },
    { header: 'Ciudad', width: 14 },
    { header: 'Dirección de entrega', width: 28 },
    { header: 'Producto', width: 26 },
    { header: 'Categoría', width: 18 },
    { header: 'Colección', width: 16 },
    { header: 'Ambiente', width: 11 },
    { header: 'Color / variante', width: 15 },
    { header: 'Talla', width: 8, center: true },
    { header: 'Cantidad', width: 10, center: true },
    { header: 'Precio unitario', width: 15, money: true },
    { header: 'Subtotal', width: 15, money: true },
    { header: 'Total del pedido', width: 16, money: true },
    { header: 'Notas del pedido', width: 28 },
    { header: 'Nota del ítem', width: 24 },
  ]
  wd.columns = dcols.map((c) => ({ width: c.width }))
  title(
    wd,
    `${storeConfig.brand} · Historial de pedidos`,
    `${sorted.length} ${sorted.length === 1 ? 'pedido' : 'pedidos'} · una fila por producto · el total del pedido va en su primera fila — exportado el ${new Date().toLocaleString(storeConfig.locale)}`,
    dcols.length,
  )
  wd.getRow(H).values = dcols.map((c) => c.header)
  styleHeaderRow(wd, H, 1, dcols.length)
  alignHeader(wd, H, dcols)
  let r = H + 1
  sorted.forEach((o, oi) => {
    o.lines.forEach((l, li) => {
      const row = wd.getRow(r)
      row.values = [
        o.id,
        toDate(o.createdAt),
        o.status,
        o.customer.name,
        o.customer.phone,
        o.customer.email || '',
        o.customer.city,
        o.customer.address || '',
        l.name,
        l.category || '—',
        l.collection || '',
        l.ambiente || '—',
        l.colorName,
        l.size,
        l.quantity,
        l.unitPrice,
        { formula: `O${r}*P${r}`, result: l.quantity * l.unitPrice },
        li === 0 ? o.total : null,
        li === 0 ? o.customer.notes || '' : '',
        l.note || '',
      ]
      dcols.forEach((c, ci) => {
        const cell = row.getCell(ci + 1)
        styleBodyCell(cell, oi % 2 === 1)
        if (c.money) cell.numFmt = MONEY
        if (c.date) cell.numFmt = 'dd/mm/yyyy hh:mm'
        if (c.center) cell.alignment = { horizontal: 'center', vertical: 'top' }
      })
      if (li === 0) row.getCell(18).font = { name: FONT, size: 11, bold: true, color: { argb: C.palm } }
      r++
    })
  })
  if (r > H + 1) {
    const first = H + 1
    const last = r - 1
    wd.autoFilter = { from: { row: H, column: 1 }, to: { row: last, column: dcols.length } }
    const tr = wd.getRow(last + 2)
    tr.getCell(14).value = 'TOTAL'
    tr.getCell(15).value = { formula: `SUM(O${first}:O${last})`, result: sorted.reduce((s, o) => s + o.units, 0) }
    tr.getCell(17).value = { formula: `SUM(Q${first}:Q${last})`, result: sorted.reduce((s, o) => s + o.total, 0) }
    tr.getCell(18).value = { formula: `SUM(R${first}:R${last})`, result: sorted.reduce((s, o) => s + o.total, 0) }
    for (const c of [14, 15, 16, 17, 18]) {
      const cell = tr.getCell(c)
      cell.font = { name: FONT, bold: true, size: 12, color: { argb: C.palm } }
      cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: C.band } }
      cell.border = { top: { style: 'thin', color: { argb: C.gold } }, bottom: { style: 'double', color: { argb: C.gold } } }
    }
    tr.getCell(15).alignment = { horizontal: 'center' }
    for (const c of [17, 18]) tr.getCell(c).numFmt = MONEY
  }

  // Hoja 2: resumen, un pedido por fila
  const ws = wb.addWorksheet('Resumen por pedido', { views: [{ state: 'frozen', ySplit: 4, showGridLines: false }] })
  const cols: { header: string; width: number; money?: boolean; date?: boolean; center?: boolean }[] = [
    { header: 'ID pedido', width: 15 },
    { header: 'Fecha y hora', width: 18, date: true },
    { header: 'Estado', width: 12 },
    { header: 'Cliente', width: 24 },
    { header: 'Teléfono / WhatsApp', width: 22 },
    { header: 'Correo', width: 26 },
    { header: 'Ciudad', width: 16 },
    { header: 'Dirección de entrega', width: 30 },
    { header: 'Notas', width: 30 },
    { header: 'Productos', width: 44 },
    { header: 'Unidades', width: 10, center: true },
    { header: 'Total', width: 15, money: true },
  ]
  ws.columns = cols.map((c) => ({ width: c.width }))
  title(ws, `${storeConfig.brand} · Resumen por pedido`, 'Un pedido por fila', cols.length)
  ws.getRow(H).values = cols.map((c) => c.header)
  styleHeaderRow(ws, H, 1, cols.length)
  alignHeader(ws, H, cols)

  sorted.forEach((o, i) => {
    const row = ws.getRow(H + 1 + i)
    row.values = [
      o.id,
      toDate(o.createdAt),
      o.status,
      o.customer.name,
      o.customer.phone,
      o.customer.email || '',
      o.customer.city,
      o.customer.address || '',
      o.customer.notes || '',
      itemsSummary(o),
      o.units,
      o.total,
    ]
    cols.forEach((c, ci) => {
      const cell = row.getCell(ci + 1)
      styleBodyCell(cell, i % 2 === 1)
      if (c.money) cell.numFmt = MONEY
      if (c.date) cell.numFmt = 'dd/mm/yyyy hh:mm'
      if (c.center) cell.alignment = { horizontal: 'center', vertical: 'top' }
    })
  })

  if (sorted.length) {
    const first = H + 1
    const last = H + sorted.length
    ws.autoFilter = { from: { row: H, column: 1 }, to: { row: last, column: cols.length } }
    const tr = ws.getRow(last + 2)
    tr.getCell(10).value = 'TOTAL GENERAL'
    tr.getCell(11).value = { formula: `SUM(K${first}:K${last})`, result: sorted.reduce((s, o) => s + o.units, 0) }
    tr.getCell(12).value = { formula: `SUM(L${first}:L${last})`, result: sorted.reduce((s, o) => s + o.total, 0) }
    for (const c of [10, 11, 12]) {
      const cell = tr.getCell(c)
      cell.font = { name: FONT, bold: true, size: 12, color: { argb: C.palm } }
      cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: C.band } }
      cell.border = { top: { style: 'thin', color: { argb: C.gold } }, bottom: { style: 'double', color: { argb: C.gold } } }
    }
    tr.getCell(11).alignment = { horizontal: 'center' }
    tr.getCell(12).numFmt = MONEY
  }

  // Hoja 3: resumen por producto y variante (qué hay que preparar o reponer)
  const wr = wb.addWorksheet('Por producto', { views: [{ state: 'frozen', ySplit: 4, showGridLines: false }] })
  const rcols: { header: string; width: number; money?: boolean; center?: boolean }[] = [
    { header: 'Producto', width: 28 },
    { header: 'Categoría', width: 18 },
    { header: 'Color / variante', width: 16 },
    { header: 'Talla', width: 9, center: true },
    { header: 'Unidades', width: 11, center: true },
    { header: 'Pedidos', width: 10, center: true },
    { header: 'Ventas', width: 16, money: true },
  ]
  wr.columns = rcols.map((c) => ({ width: c.width }))
  title(wr, `${storeConfig.brand} · Resumen por producto`, 'Unidades por producto, variante y talla', rcols.length)
  wr.getRow(H).values = rcols.map((c) => c.header)
  styleHeaderRow(wr, H, 1, rcols.length)
  alignHeader(wr, H, rcols)
  const groups = new Map<string, { name: string; category: string; color: string; size: string; units: number; orders: Set<string>; sales: number }>()
  for (const o of sorted)
    for (const l of o.lines) {
      const k = [l.productId, l.colorId, l.size].join('|')
      const g = groups.get(k) ?? { name: l.name, category: l.category || '—', color: l.colorName, size: l.size, units: 0, orders: new Set<string>(), sales: 0 }
      g.units += l.quantity
      g.sales += l.quantity * l.unitPrice
      g.orders.add(o.id)
      groups.set(k, g)
    }
  const rows = [...groups.values()].sort((a, b) => a.name.localeCompare(b.name, 'es') || a.color.localeCompare(b.color, 'es') || a.size.localeCompare(b.size, 'es', { numeric: true }))
  rows.forEach((g, i) => {
    const row = wr.getRow(H + 1 + i)
    row.values = [g.name, g.category, g.color, g.size, g.units, g.orders.size, g.sales]
    rcols.forEach((c, ci) => {
      const cell = row.getCell(ci + 1)
      styleBodyCell(cell, i % 2 === 1)
      if (c.money) cell.numFmt = MONEY
      if (c.center) cell.alignment = { horizontal: 'center', vertical: 'top' }
    })
  })
  if (rows.length) {
    const first = H + 1
    const last = H + rows.length
    wr.autoFilter = { from: { row: H, column: 1 }, to: { row: last, column: rcols.length } }
    const tr = wr.getRow(last + 2)
    tr.getCell(4).value = 'TOTAL'
    tr.getCell(5).value = { formula: `SUM(E${first}:E${last})`, result: rows.reduce((s, g) => s + g.units, 0) }
    tr.getCell(7).value = { formula: `SUM(G${first}:G${last})`, result: rows.reduce((s, g) => s + g.sales, 0) }
    for (const c of [4, 5, 6, 7]) {
      const cell = tr.getCell(c)
      cell.font = { name: FONT, bold: true, size: 12, color: { argb: C.palm } }
      cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: C.band } }
      cell.border = { top: { style: 'thin', color: { argb: C.gold } }, bottom: { style: 'double', color: { argb: C.gold } } }
    }
    tr.getCell(5).alignment = { horizontal: 'center' }
    tr.getCell(7).numFmt = MONEY
  }

  return wb
}

export async function exportOrdersXlsx(orders: Order[]) {
  const wb = await buildOrdersWorkbook(orders)
  const stamp = new Date().toISOString().slice(0, 10)
  return download(wb, `${storeConfig.brand}-Pedidos-${stamp}.xlsx`)
}
