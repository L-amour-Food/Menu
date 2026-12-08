import test from 'node:test'
import assert from 'node:assert/strict'
import { choisirMenu, cleJour, decouperPlat, heureParis, instantDeReference, libelleJour, platsDuRepas } from '../src/lib/menu.js'

// Horodatages comme ceux de l'API : minuit UTC du jour, soit 1 h à Paris l'hiver.
const ts = (iso) => Date.parse(iso + 'T00:00:00Z') / 1000
const menu = [
  { id: 1, time: ts('2026-12-07') },
  { id: 2, time: ts('2026-12-08') },
  { id: 3, time: ts('2026-12-10') },
]
const paris = (iso) => new Date(iso) // instants donnés en UTC explicite

test('avant 14 h : menu du jour, avec celui de demain en rappel', () => {
  const r = choisirMenu(menu, paris('2026-12-07T10:00:00Z')) // 11 h à Paris
  assert.equal(r.quand, 'aujourdhui')
  assert.equal(r.courant.id, 1)
  assert.equal(r.suivant.id, 2)
})

test('à partir de 14 h : menu de demain, sans rappel', () => {
  const r = choisirMenu(menu, paris('2026-12-07T13:30:00Z')) // 14 h 30 à Paris
  assert.equal(r.quand, 'demain')
  assert.equal(r.courant.id, 2)
  assert.equal(r.suivant, null)
})

test('aucun menu pour demain : écran « à bientôt »', () => {
  const r = choisirMenu(menu, paris('2026-12-08T15:00:00Z')) // demain 9 : rien
  assert.equal(r.courant, null)
})

test('le fuseau du navigateur ne compte pas : tout est calculé à Paris', () => {
  assert.equal(heureParis(paris('2026-07-01T10:00:00Z')), 12) // heure d'été
  assert.equal(cleJour(paris('2026-12-07T23:30:00Z')), '2026-12-08') // déjà le lendemain à Paris
})

test('refDate et refHeure : jour et heure de test', () => {
  const t = instantDeReference('?refDate=20261207&refHeure=10', paris('2026-12-20T20:00:00Z'))
  assert.equal(cleJour(t), '2026-12-07')
  assert.equal(heureParis(t), 10)
  assert.equal(choisirMenu(menu, t).quand, 'aujourdhui')
  // Sans paramètre : l'instant tel quel ; paramètre invalide : ignoré.
  const now = paris('2026-12-20T20:00:00Z')
  assert.equal(instantDeReference('', now), now)
  assert.equal(instantDeReference('?refDate=abc', now), now)
})

test('découpe « plat (détail) »', () => {
  assert.deepEqual(decouperPlat('Mafé de légumes (pommes de terre, carotte)'), { titre: 'Mafé de légumes', detail: 'pommes de terre, carotte' })
  assert.deepEqual(decouperPlat('Poulet Mafé'), { titre: 'Poulet Mafé', detail: '' })
  assert.deepEqual(decouperPlat(' Lasagnes,  salade verte '), { titre: 'Lasagnes, salade verte', detail: '' })
})

test('plats : viande, végé et dessert', () => {
  const p = platsDuRepas({ details: { plat_viande: 'Poulet Mafé', accompagnement_viande: 'Riz', plat_vege: 'Mafé de légumes (carotte)', accompagnement_vege: 'Riz', desserts: 'Gâteau' } })
  assert.deepEqual(p.blocs.map((b) => b.type), ['viande', 'vege'])
  assert.equal(p.blocs[1].detail, 'carotte')
  assert.equal(p.dessert, 'Gâteau')
})

test('buffet : même plat pour viande et végé = un seul bloc', () => {
  const p = platsDuRepas({ details: { plat_viande: 'Buffet Beaujolais', accompagnement_viande: 'Charcuterie', plat_vege: 'buffet beaujolais', accompagnement_vege: 'Salades', specialite_viande: 'Ballon', specialite_vege: 'Maujard' } })
  assert.equal(p.blocs.length, 1)
  assert.equal(p.blocs[0].type, 'commun')
  assert.deepEqual(p.blocs[0].lignes, ['Viande : Charcuterie', 'Végé : Salades'])
  assert.equal(p.specialite, 'Ballon — Maujard')
})

test('« pas de service » : un seul message, sans étiquette ni dessert', () => {
  const p = platsDuRepas({ details: { plat_viande: "PAS DE SERVICE AUJOURD'HUI ", accompagnement_viande: 'De retour jeudi ! ', plat_vege: '', desserts: '' } })
  assert.equal(p.blocs.length, 1)
  assert.equal(p.blocs[0].etiquette, '')
  assert.equal(p.blocs[0].lignes[0], 'De retour jeudi !')
  assert.equal(p.dessert, '')
})

test('détails absents ou invalides : aucun plat, pas d’erreur', () => {
  assert.deepEqual(platsDuRepas({}).blocs, [])
  assert.deepEqual(platsDuRepas({ details: "{'plat_viande': 'x'}" }).blocs, [])
})

test('libellé du jour en français', () => {
  assert.equal(libelleJour(ts('2026-12-08')), 'mardi 8 décembre')
})
