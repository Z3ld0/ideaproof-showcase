import { channelNames } from './channelCopy'
import { calculateChannel, type Channel, type ChannelLab } from './channels'
import { formatMoney } from './engine'
import type { Lang } from './model'

export type ChannelDraft = { lab: ChannelLab; channel: Channel }

// The goal is an editable hypothesis. Only the later review can add evidence.
export function channelExperiment(
  { lab, channel }: ChannelDraft,
  lang: Lang,
  currency: string,
) {
  const a = lab[channel],
    label = channelNames(lang)[channel]
  const { contribution } = calculateChannel(a)
  if (
    a.price === null ||
    a.volume === null ||
    !a.hours ||
    contribution === null
  )
    throw new TypeError('Incomplete channel')
  const price = formatMoney(a.price, lang, currency),
    margin = formatMoney(contribution, lang, currency)
  const volume = a.volume.toLocaleString(lang),
    hours = lang === 'fr-CA' ? a.hours.replace('.', ',') : a.hours
  const measurable = a.volume > 0 && a.price > 0n
  if (lang === 'es-MX')
    return {
      action: `${label} · Probar un precio de ${price} por venta y verificar si la contribución alcanza ${margin}.`,
      signal: measurable
        ? `Ventas pagadas a ${price} ≥ ${volume}. Tiempo total ≤ ${hours} h.`
        : '',
    }
  if (lang === 'fr-CA')
    return {
      action: `${label} · Tester un prix de ${price} et vérifier si la marge sur coûts variables atteint ${margin} par vente.`,
      signal: measurable
        ? `Ventes payées à ${price} ≥ ${volume}. Temps total ≤ ${hours} h.`
        : '',
    }
  return {
    action: `${label} · Test a price of ${price} per sale and check whether the contribution reaches ${margin}.`,
    signal: measurable
      ? `Paid sales at ${price} ≥ ${volume}. Total time ≤ ${hours} h.`
      : '',
  }
}
