import { storeConfig } from '../data/store-config'

const money = new Intl.NumberFormat(storeConfig.locale, {
  style: 'currency',
  currency: storeConfig.currency,
  maximumFractionDigits: 0,
})

export const formatMoney = (value: number) => money.format(value)

export const formatDate = (iso: string) =>
  new Date(iso).toLocaleDateString(storeConfig.locale, { day: '2-digit', month: 'long', year: 'numeric' })

export const formatTime = (iso: string) =>
  new Date(iso).toLocaleTimeString(storeConfig.locale, { hour: '2-digit', minute: '2-digit' })

export const formatDateTime = (iso: string) => `${formatDate(iso)} · ${formatTime(iso)}`

export const pluralize = (n: number, one: string, many: string) => `${n} ${n === 1 ? one : many}`

export const formatShortDate = (iso: string) =>
  new Date(iso).toLocaleDateString(storeConfig.locale, { day: '2-digit', month: 'short', year: 'numeric' })
