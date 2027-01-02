import { defineAsyncComponent, h } from 'vue'

const symbols = { lock: '🔒', unlock: '🔓', disable: '⊘', enable: '✓', promote: '🕵️‍♂️' }

export default defineAsyncComponent(() =>
  import('./UserFontIcon.vue').catch(() => {
    // A failed icon dependency must not prevent the labelled controls from rendering.
    return ({ name }) => h('span', { 'aria-hidden': 'true' }, symbols[name])
  }),
)
