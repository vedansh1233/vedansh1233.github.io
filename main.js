// Portfolio behaviour. Everything here is progressive enhancement:
// without JS, with reduced motion, or if the CDN scripts fail, the page is fully readable.
;(() => {
  document.getElementById('year').textContent = new Date().getFullYear()

  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches
  const finePointer = window.matchMedia('(hover: hover) and (pointer: fine)').matches
  const root = document.documentElement

  // --- Works with or without motion ---

  // Local time in Noida (IST), refreshed every 30 s
  const clock = document.getElementById('local-time')
  if (clock) {
    const format = new Intl.DateTimeFormat('en-IN', { hour: 'numeric', minute: '2-digit', timeZone: 'Asia/Kolkata' })
    const tick = () => (clock.textContent = `${format.format(new Date())} IST`)
    tick()
    setInterval(tick, 30_000)
  }

  // Accessible tabs: click, or arrow keys / Home / End on the tab list
  function setupTabs(tablist, onChange) {
    const tabs = [...tablist.querySelectorAll('[role="tab"]')]
    const select = (tab, focus) => {
      tabs.forEach((t) => {
        const selected = t === tab
        t.setAttribute('aria-selected', String(selected))
        t.tabIndex = selected ? 0 : -1
        const panel = document.getElementById(t.getAttribute('aria-controls'))
        if (panel) panel.hidden = !selected
      })
      if (focus) tab.focus()
      tab.scrollIntoView({ block: 'nearest', inline: 'nearest' })
      onChange?.(document.getElementById(tab.getAttribute('aria-controls')))
    }
    tabs.forEach((tab, i) => {
      tab.addEventListener('click', () => select(tab, false))
      tab.addEventListener('keydown', (e) => {
        const next = { ArrowRight: i + 1, ArrowLeft: i - 1, Home: 0, End: tabs.length - 1 }[e.key]
        if (next === undefined) return
        e.preventDefault()
        select(tabs[(next + tabs.length) % tabs.length], true)
      })
    })
  }

  document.querySelectorAll('[data-gallery] [role="tablist"]').forEach((list) =>
    setupTabs(list, (panel) => {
      if (reduceMotion || !panel) return
      panel.classList.remove('is-entering')
      void panel.offsetWidth
      panel.classList.add('is-entering')
    }),
  )
  document.querySelectorAll('[data-tabs] [role="tablist"]').forEach((list) => setupTabs(list))

  // Highlight the nav link of the section in view
  const links = new Map([...document.querySelectorAll('.nav-links a')].map((a) => [a.getAttribute('href').slice(1), a]))
  const observer = new IntersectionObserver(
    (entries) => {
      entries.forEach((entry) => {
        if (!entry.isIntersecting) return
        links.forEach((a, id) => a.classList.toggle('is-active', id === entry.target.id))
      })
    },
    { rootMargin: '-45% 0px -50% 0px' },
  )
  ;['top', 'work', 'projects', 'skills', 'experience', 'contact'].forEach((id) => {
    const el = document.getElementById(id)
    if (el) observer.observe(el)
  })

  // Marquee: duplicate the track so translateX(-50%) loops seamlessly
  document.querySelectorAll('.marquee-row').forEach((row) => {
    row.appendChild(row.querySelector('.marquee-track').cloneNode(true))
  })

  if (reduceMotion) return
  root.classList.add('motion')

  // Rotating word in the hero
  const word = document.querySelector('.frame-word')
  if (word) {
    const words = word.dataset.words.split('|')
    let i = 0
    setInterval(() => {
      i = (i + 1) % words.length
      word.animate([{ transform: 'translateY(0)', opacity: 1 }, { transform: 'translateY(-40%)', opacity: 0 }], {
        duration: 220,
        easing: 'ease-in',
      }).onfinish = () => {
        word.textContent = words[i]
        word.animate([{ transform: 'translateY(40%)', opacity: 0 }, { transform: 'translateY(0)', opacity: 1 }], {
          duration: 260,
          easing: 'cubic-bezier(.2,.7,.2,1)',
        })
      }
    }, 2200)
  }

  // Pointer spotlight on cards
  if (finePointer) {
    document.querySelectorAll('.tile, .project, .feature, .skill').forEach((el) => {
      el.addEventListener('pointermove', (e) => {
        const r = el.getBoundingClientRect()
        el.style.setProperty('--mx', `${e.clientX - r.left}px`)
        el.style.setProperty('--my', `${e.clientY - r.top}px`)
      })
    })
  }

  // Everything below needs GSAP; bail out quietly if the CDN failed
  const { gsap, ScrollTrigger, Lenis } = window
  if (!gsap || !ScrollTrigger) return
  gsap.registerPlugin(ScrollTrigger)

  // Inertial smooth scroll, driven by GSAP's ticker so ScrollTrigger stays in sync
  if (Lenis) {
    const lenis = new Lenis({ lerp: 0.1 })
    lenis.on('scroll', ScrollTrigger.update)
    gsap.ticker.add((t) => lenis.raf(t * 1000))
    gsap.ticker.lagSmoothing(0)
    document.querySelectorAll('a[href^="#"]').forEach((a) => {
      a.addEventListener('click', (e) => {
        const id = a.getAttribute('href')
        const target = id === '#top' ? 0 : document.querySelector(id)
        if (target === null) return
        e.preventDefault()
        lenis.scrollTo(target, { offset: -88, duration: 1.2 })
        if (id !== '#top') history.replaceState(null, '', id)
      })
    })
  }

  // Scroll progress bar
  gsap.to('.progress span', { scaleX: 1, ease: 'none', scrollTrigger: { start: 0, end: 'max', scrub: 0.3 } })

  // Hero intro: split the name into letters that rise into place
  const h1 = document.querySelector('[data-split]')
  if (h1) {
    const text = h1.textContent.trim()
    h1.setAttribute('aria-label', text)
    h1.innerHTML = text
      .split(' ')
      .map((w) => `<span class="line" aria-hidden="true">${[...w].map((c) => `<span class="char">${c}</span>`).join('')}</span>`)
      .join(' ')
  }

  gsap
    .timeline({ defaults: { ease: 'power4.out' } })
    .from('.nav', { y: -30, opacity: 0, duration: 0.8 })
    .from('.bento .tile', { y: 30, opacity: 0, scale: 0.97, duration: 0.9, stagger: 0.07 }, 0.05)
    .from('[data-split] .char', { yPercent: 115, duration: 0.9, stagger: 0.03 }, 0.25)
    .from('.tile-intro .role, .tile-intro .lede, .tile-intro .actions', { y: 18, opacity: 0, duration: 0.7, stagger: 0.08 }, 0.5)
    .from('.tile-code pre', { opacity: 0, duration: 0.8 }, 0.7)

  // Portrait drifts inside its tile as the page scrolls
  gsap.fromTo(
    '.tile-portrait img',
    { scale: 1.12, yPercent: 0 },
    { scale: 1.12, yPercent: 6, ease: 'none', scrollTrigger: { trigger: '.hero', start: 'top top', end: 'bottom top', scrub: true } },
  )

  // Marquee speeds sideways with scroll
  gsap.fromTo(
    '.marquee-row',
    { x: 0 },
    { x: -160, ease: 'none', scrollTrigger: { trigger: '.marquee', start: 'top bottom', end: 'bottom top', scrub: true } },
  )

  // Reveal headings and cards as they enter
  gsap.utils
    .toArray('.section-head, .stats > div, .feature, .hood, .project-links, .project, .skill, .job, .edu-card')
    .forEach((el) => {
      gsap.from(el, {
        y: 36,
        opacity: 0,
        duration: 0.85,
        ease: 'power3.out',
        scrollTrigger: { trigger: el, start: 'top 90%', once: true },
      })
    })

  // Browser frame tilts up into place
  gsap.fromTo(
    '.browser',
    { rotateX: 16, scale: 0.92, transformPerspective: 1400, transformOrigin: '50% 0%' },
    { rotateX: 0, scale: 1, ease: 'none', scrollTrigger: { trigger: '.browser', start: 'top 95%', end: 'top 30%', scrub: 0.6 } },
  )

  // Count-up numbers
  document.querySelectorAll('[data-count]').forEach((el) => {
    const end = Number(el.dataset.count)
    const obj = { v: end === 0 ? 100 : 0 }
    gsap.to(obj, {
      v: end,
      duration: 1.6,
      ease: 'power2.out',
      scrollTrigger: { trigger: el, start: 'top 92%', once: true },
      onUpdate: () => (el.textContent = Math.round(obj.v)),
    })
  })

  // Contact block opens up
  gsap.from('.contact', {
    scale: 0.94,
    borderRadius: 60,
    ease: 'none',
    scrollTrigger: { trigger: '.contact', start: 'top bottom', end: 'top 55%', scrub: true },
  })

  window.addEventListener('load', () => ScrollTrigger.refresh())
})()
