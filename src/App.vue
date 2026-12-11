<script setup>
import { computed, nextTick, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import { choisirMenu, instantDeReference, libelleJour, platsDuRepas } from './lib/menu.js'
import logoLigne from './assets/lamourfood/logos/logo-condense-ligne.svg?raw'
import logoCondense from './assets/lamourfood/logos/logo-condense.svg?raw'

/* Un légume tiré au hasard à chaque chargement, affiché à côté du logo. */
const tousLesLegumes = Object.values(import.meta.glob('./assets/lamourfood/legumes/*.svg', { query: '?raw', import: 'default', eager: true }))
const indexLegume = Math.floor(Math.random() * tousLesLegumes.length)
const legumeDuJour = tousLesLegumes[indexLegume]
/* Sans plat : UN seul légume, en bas à droite. Distinct de celui du logo quand les deux sont visibles. */
const legumeDuCoin = tousLesLegumes[(indexLegume + 1 + Math.floor(Math.random() * Math.max(tousLesLegumes.length - 1, 1))) % tousLesLegumes.length]

const API = 'https://lamourfood.fr/wp-json/custom/v1/menu'
const CARTE_EN_LIGNE = 'https://lamourfood.fr/a-la-carte/'
const RAFRAICHIR_MS = 10 * 60 * 1000 // un écran tourne des jours : on relit le menu
const RECALCULER_MS = 60 * 1000 // et on bascule à 14 h sans recharger la page

/* Thème de couleurs : tiré une seule fois au chargement ; ?theme=1|2|3 le force (test). */
const forcer = Number(new URLSearchParams(location.search).get('theme'))
const theme = [1, 2, 3].includes(forcer) ? forcer : 1 + Math.floor(Math.random() * 3)

const menu = ref(null) // null = pas encore chargé
const erreur = ref(false)
const maintenant = ref(instantDeReference(location.search))
const indisponible = ref(location.hash.includes('indisponible'))
const ferme = ref(location.hash.includes('closed'))

const choix = computed(() => (ferme.value || !menu.value ? { quand: null, courant: null, suivant: null } : choisirMenu(menu.value, maintenant.value)))
const courant = computed(() => choix.value.courant)
const plats = computed(() => (courant.value ? platsDuRepas(courant.value) : { blocs: [], dessert: '', specialite: '' }))
const suivant = computed(() => (choix.value.suivant ? platsDuRepas(choix.value.suivant) : null))

const titre = computed(() => (choix.value.quand === 'aujourdhui' ? 'Menu du jour' : 'Menu de demain'))
const jour = computed(() => (courant.value ? libelleJour(courant.value.time) : ''))
const reservable = computed(() => !!courant.value && courant.value.disponible && !indisponible.value)
const termine = computed(() => !!courant.value && !reservable.value)
const lienQr = computed(() => (reservable.value && courant.value.permalink) || CARTE_EN_LIGNE)
const urlQr = computed(() => `https://tools.coworking-metz.fr/qr/?logo=&url=${encodeURIComponent(lienQr.value)}`)
const photo = computed(() => courant.value?.illustration || '')

async function charger() {
  try {
    const rep = await fetch(API)
    if (!rep.ok) throw new Error(`HTTP ${rep.status}`)
    menu.value = await rep.json()
    erreur.value = false
  } catch (e) {
    console.warn('[menu] lecture impossible', e)
    // On garde le dernier menu connu s'il y en a un : mieux vaut un menu d'hier qu'un écran vide.
    if (!menu.value) erreur.value = true
  }
}

/* Anciens navigateurs (avant Chrome 79) : min() n'existe pas dans une variable CSS, on calcule --u ici.
   Même formule que style.css : 1 % de la largeur, ramené à la hauteur si l'écran est plus carré que du 16:9. */
const sansMin = !(window.CSS && CSS.supports && CSS.supports('width', 'min(1px, 2px)'))
const uPx = ref(0)
function calculerU() {
  if (!sansMin) return
  const l = window.innerWidth, h = window.innerHeight
  uPx.value = Math.min(l / 100, h / (l >= h ? 56.25 : 177.78))
}

const minuteries = []
onMounted(() => {
  calculerU()
  window.addEventListener('resize', calculerU)
  charger()
  minuteries.push(setInterval(charger, RAFRAICHIR_MS))
  minuteries.push(setInterval(() => (maintenant.value = instantDeReference(location.search)), RECALCULER_MS))
  window.addEventListener('hashchange', surHash)
  window.addEventListener('resize', ajuster)
})
onBeforeUnmount(() => {
  minuteries.forEach(clearInterval)
  window.removeEventListener('hashchange', surHash)
  window.removeEventListener('resize', ajuster)
  window.removeEventListener('resize', calculerU)
})
function surHash() {
  indisponible.value = location.hash.includes('indisponible')
  ferme.value = location.hash.includes('closed')
}

/* Ajustement : si les plats dépassent de leur colonne, on réduit le texte par petits pas. */
const zone = ref(null)
const echelle = ref(1) // réduit le texte des plats (étiquettes, noms, détails)
const globale = ref(1) // réduit toute la colonne de gauche (--g) : dernier recours
let enCours = false
let relancer = false
let derniereTaille = ''
const trop = (el) => el.scrollHeight > el.clientHeight + 4 // tolérance de 4 px : blanc de ligne seulement
async function ajuster() {
  if (enCours) { relancer = true; return } // données changées pendant un ajustement : on recommence ensuite
  enCours = true
  try {
    echelle.value = 1
    globale.value = 1
    await nextTick()
    const el = zone.value
    if (!el) return
    // On réduit d'abord le texte des plats ; si même au plus petit (0,4) ça déborde, on réduit toute la colonne
    // (en-tête et bas compris) puis on réessaie : mieux vaut du petit texte qu'une ligne coupée, sur n'importe quel écran.
    for (let g = 1; g >= 0.5; g = Math.round((g - 0.05) * 100) / 100) {
      globale.value = g
      let e = 1
      echelle.value = e
      await nextTick()
      while (trop(el) && e > 0.4) {
        e = Math.round((e - 0.05) * 100) / 100
        echelle.value = e
        await nextTick()
      }
      if (!trop(el)) break
    }
    derniereTaille = el.clientWidth + 'x' + el.clientHeight
  } finally {
    enCours = false
    if (relancer) { relancer = false; ajuster() }
  }
}
watch([courant, plats], ajuster, { flush: 'post' })
/* La taille de la zone change quand la police ou la photo arrivent : on réajuste alors. */
let observateur = null
watch(zone, (el) => {
  observateur?.disconnect()
  if (!el || typeof ResizeObserver === 'undefined') return
  // On ignore les variations causées par ajuster() lui-même (taille identique à celle de la fin du dernier ajustement).
  observateur = new ResizeObserver(() => {
    if (enCours || el.clientWidth + 'x' + el.clientHeight === derniereTaille) return
    ajuster()
  })
  observateur.observe(el)
})
onMounted(() => document.fonts?.ready.then(ajuster))
onBeforeUnmount(() => observateur?.disconnect())
</script>

<template>
  <div class="cadre" :class="'theme-' + theme" :style="uPx ? { '--u0': uPx + 'px' } : null">
    <!-- Chargement : le logo, jamais un écran blanc. -->
    <div v-if="menu === null && !erreur" class="plein plein-vert">
      <div class="logo-condense" v-html="logoCondense"></div>
    </div>

    <!-- Lecture impossible au démarrage : on réessaie tout seul. -->
    <div v-else-if="menu === null && erreur" class="plein plein-vert">
      <div class="logo-condense" v-html="logoCondense"></div>
      <p class="plein-texte">Le menu arrive dans un instant…</p>
    </div>

    <!-- Pas de menu à montrer. -->
    <div v-else-if="!courant" class="plein plein-rose">
      <div class="legume-coin" v-html="legumeDuCoin"></div>
      <div class="plein-bloc">
        <div class="logo-empile" v-html="logoCondense"></div>
        <p class="plein-sous">Cantinier &amp; traiteur</p>
        <p class="plein-titre">À bientôt dans la cantina…</p>
      </div>
    </div>

    <!-- Le menu. -->
    <main v-else class="ecran" :style="{ '--echelle': echelle, '--g': globale }">
      <figure class="photo" v-if="photo">
        <img :src="photo" alt="" />
      </figure>

      <section class="carte">
        <header class="entete">
          <div class="marque">
            <div class="logo-ligne" v-html="logoLigne"></div>
            <div class="legume-tete" v-html="legumeDuJour"></div>
          </div>
          <span class="puce">{{ titre }}</span>
          <h1 class="jour">{{ jour }}</h1>
        </header>

        <div ref="zone" class="plats">
          <article v-for="b in plats.blocs" :key="b.type" class="plat" :class="'plat-' + b.type">
            <p v-if="b.etiquette" class="etiquette">{{ b.etiquette }}</p>
            <h2 class="nom">{{ b.titre }}</h2>
            <p v-if="b.detail" class="detail">{{ b.detail }}</p>
            <p v-for="l in b.lignes" :key="l" class="accompagnement">{{ l }}</p>
          </article>
          <p v-if="!plats.blocs.length" class="plat nom">À bientôt dans la cantina…</p>
        </div>

        <footer class="bas">
          <p v-if="plats.specialite" class="specialite"><span>Spécialité</span>{{ plats.specialite }}</p>
          <p v-if="plats.dessert" class="dessert"><span>Dessert</span>{{ plats.dessert }}</p>
          <p v-if="suivant && suivant.blocs.length" class="demain">
            <b>Demain</b> {{ suivant.blocs[0].titre }}
          </p>
        </footer>
      </section>

      <aside class="resa">
        <div class="resa-carte" :class="{ termine }">
          <img class="qr" :src="urlQr" alt="QR code" />
          <p v-if="termine" class="resa-texte"><b>Réservation terminée</b><br />Plus d'infos sur lamourfood.fr</p>
          <p v-else-if="reservable && choix.quand === 'aujourdhui'" class="resa-texte">
            <b>Réservez à la cantina ou en ligne</b><br />au plus tard avant 11h30
          </p>
          <p v-else-if="reservable" class="resa-texte"><b>Réservez à la cantina ou en ligne</b><br />lamourfood.fr</p>
          <p v-else class="resa-texte"><b>Plus d'infos sur</b><br />lamourfood.fr</p>
        </div>
      </aside>

      <!-- Service fermé : le légume se pose juste au-dessus du bandeau de réservation. -->
      <div v-if="!plats.blocs.length" class="legume-coin au-dessus-du-bandeau" v-html="legumeDuCoin"></div>
    </main>
  </div>
</template>
