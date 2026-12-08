/**
 * Logique du menu, sans Vue ni réseau : facile à tester.
 *
 * Les dates sont comparées en heure de Paris, quel que soit le fuseau du
 * navigateur qui affiche la page (un écran peut être mal configuré).
 */

const FUSEAU = 'Europe/Paris'

/** « AAAA-MM-JJ » de l'instant donné, en heure de Paris. */
export function cleJour(date) {
  return new Intl.DateTimeFormat('sv-SE', { timeZone: FUSEAU }).format(date)
}

/** Heure (0-23) de l'instant donné, en heure de Paris. */
export function heureParis(date) {
  return Number(new Intl.DateTimeFormat('en-GB', { timeZone: FUSEAU, hour: '2-digit', hourCycle: 'h23' }).format(date))
}

/**
 * Instant de référence. `?refDate=AAAAMMJJ` (jour) et `?refHeure=H` (heure) servent
 * à tester un autre jour ou une autre heure ; sans paramètre, maintenant.
 */
export function instantDeReference(search = '', maintenant = new Date()) {
  const p = new URLSearchParams(search)
  const refDate = p.get('refDate')
  const refHeure = p.get('refHeure')
  if (!(refDate && /^\d{8}$/.test(refDate)) && !(refHeure && /^\d{1,2}$/.test(refHeure))) return maintenant
  let [a, m, j] = cleJour(maintenant).split('-').map(Number)
  if (refDate && /^\d{8}$/.test(refDate)) {
    a = Number(refDate.slice(0, 4))
    m = Number(refDate.slice(4, 6))
    j = Number(refDate.slice(6, 8))
  }
  const h = refHeure && /^\d{1,2}$/.test(refHeure) ? Number(refHeure) : heureParis(maintenant)
  // Midi UTC du jour voulu, ramené à l'heure demandée : sans ambiguïté de fuseau.
  const base = new Date(Date.UTC(a, m - 1, j, 12))
  return new Date(base.getTime() + (h - 12) * 3600 * 1000 - decalageParis(base) * 60 * 1000)
}

/** Décalage de Paris par rapport à UTC, en minutes, à cet instant. */
function decalageParis(date) {
  const parties = Object.fromEntries(
    new Intl.DateTimeFormat('en-GB', {
      timeZone: FUSEAU, year: 'numeric', month: '2-digit', day: '2-digit',
      hour: '2-digit', minute: '2-digit', second: '2-digit', hourCycle: 'h23',
    }).formatToParts(date).map((x) => [x.type, x.value]),
  )
  const local = Date.UTC(parties.year, parties.month - 1, parties.day, parties.hour, parties.minute, parties.second)
  return Math.round((local - date.getTime()) / 60000)
}

/**
 * Quel menu afficher ? Jusqu'à `heureBascule` : celui du jour, avec celui de demain
 * en rappel. Ensuite : celui de demain. Aucun menu : `courant` vaut null.
 */
export function choisirMenu(menu, maintenant, heureBascule = 14) {
  const liste = Array.isArray(menu) ? menu : []
  const aujourdhui = cleJour(maintenant)
  const demain = cleJour(new Date(maintenant.getTime() + 24 * 3600 * 1000))
  const duJour = (cle) => liste.find((r) => cleJour(new Date(r.time * 1000)) === cle) || null

  if (heureParis(maintenant) < heureBascule) {
    const courant = duJour(aujourdhui)
    if (courant) return { quand: 'aujourdhui', courant, suivant: duJour(demain) }
  }
  const courant = duJour(demain)
  return courant ? { quand: 'demain', courant, suivant: null } : { quand: null, courant: null, suivant: null }
}

/** « Mafé de légumes (pommes de terre, carotte) » → { titre, detail }. */
export function decouperPlat(texte) {
  const t = (texte || '').replace(/\s+/g, ' ').trim()
  const m = /^(.*?)\s*\((.+)\)\s*$/.exec(t)
  return m && m[1] ? { titre: m[1], detail: m[2] } : { titre: t, detail: '' }
}

const nettoyer = (v) => (typeof v === 'string' ? v.replace(/\s+/g, ' ').trim() : '')

/**
 * Plats d'un repas, d'après l'objet `details` de l'API (plus fiable que de lire le
 * HTML de `description`). Un seul bloc si viande et végé portent le même nom (buffet).
 */
export function platsDuRepas(repas) {
  const d = repas?.details && typeof repas.details === 'object' ? repas.details : {}
  const viande = nettoyer(d.plat_viande)
  const vege = nettoyer(d.plat_vege)
  const accViande = nettoyer(d.accompagnement_viande)
  const accVege = nettoyer(d.accompagnement_vege)
  const specialite = [nettoyer(d.specialite_viande), nettoyer(d.specialite_vege)].filter(Boolean).join(' — ')

  const blocs = []
  if (viande && vege && viande.toLowerCase() === vege.toLowerCase()) {
    const { titre, detail } = decouperPlat(viande)
    blocs.push({
      type: 'commun', etiquette: 'Viande & végé', titre, detail,
      lignes: [accViande && `Viande : ${accViande}`, accVege && `Végé : ${accVege}`].filter(Boolean),
    })
  } else {
    if (viande) {
      const { titre, detail } = decouperPlat(viande)
      blocs.push({ type: 'viande', etiquette: 'Viande', titre, detail, lignes: [accViande].filter(Boolean) })
    }
    if (vege) {
      const { titre, detail } = decouperPlat(vege)
      blocs.push({ type: 'vege', etiquette: 'Végé', titre, detail, lignes: [accVege].filter(Boolean) })
    }
  }
  // Un seul plat, sans étiquette utile (« pas de service », menu unique).
  if (blocs.length === 1 && blocs[0].type === 'viande' && !vege) blocs[0].etiquette = ''
  return { blocs, dessert: nettoyer(d.desserts), specialite }
}

/** « mardi 9 décembre », en heure de Paris, d'après un horodatage Unix (secondes). */
export function libelleJour(timestamp) {
  return new Intl.DateTimeFormat('fr-FR', { timeZone: FUSEAU, weekday: 'long', day: 'numeric', month: 'long' }).format(
    new Date(timestamp * 1000),
  )
}
