import { useEffect, useRef, useState } from 'react'
import type { CSSProperties, MouseEvent, ReactNode } from 'react'
import { education, experiences, profile, selectedWork, skillGroups } from './data/profile'
import { flatQuery, folios, useActiveFolio, useFolios } from './hooks/use-folios'
import { useAmbientAudio } from './hooks/use-ambient-audio'
import { useReveal } from './hooks/use-reveal'
import { useTheme } from './hooks/use-theme'
import { City, Omikuji, Pole, Shrine, SignCluster, VendingMachine, Wires } from './components/City'
import QuestionGuide from './components/QuestionGuide'

/** Stagger position for reveals. */
const at = (i: number) => ({ '--i': i }) as CSSProperties
const pad = (value: number) => String(value).padStart(2, '0')

type Jump = (index: number, event?: MouseEvent) => void

/** The page numbers down the side. They follow the page in view; nothing else redraws as it changes. */
function PageTabs({ jump }: { jump: Jump }) {
  const active = useActiveFolio()
  return <ol>{folios.map((folio, i) => <li key={folio.id}><a href={`#${folio.id}`} onClick={event => jump(i, event)} aria-current={active === i ? 'page' : undefined} title={folio.title}><span aria-hidden="true">{folio.number}</span><span className="sr-only">{folio.title}</span></a></li>)}</ol>
}

/** The pages in the contents, as stops on a route map. */
function RouteMap({ jump }: { jump: Jump }) {
  const active = useActiveFolio()
  return <ol className="route">{folios.map((folio, i) => <li key={folio.id}><button type="button" onClick={() => jump(i)} aria-current={active === i ? 'page' : undefined}><span className="contents-number" aria-hidden="true">{folio.number}</span><span className="contents-jp" lang="ja" aria-hidden="true">{folio.jp}</span><span className="contents-name">{folio.title}</span></button></li>)}</ol>
}

function Arrow({ diagonal = false }: { diagonal?: boolean }) {
  return <span className="arrow" aria-hidden="true">{diagonal ? '↗' : '→'}</span>
}

/** The lit sign at the head of each page. */
function Heading({ index }: { index: number }) {
  const folio = folios[index]
  return <div className="heading" data-reveal>
    <span className="heading-number" aria-hidden="true">{folio.number}</span>
    <span className="heading-jp" lang="ja" aria-hidden="true">{folio.jp}</span>
    <h2 id={`${folio.id}-title`}>{folio.title}</h2>
    <span className="heading-rule" aria-hidden="true" />
  </div>
}

function Folio({ index, className = '', children }: { index: number; className?: string; children: ReactNode }) {
  const folio = folios[index]
  return <section className={`folio ${className}`} id={folio.id} data-folio aria-labelledby={`${folio.id}-title`}>
    <div className="sheet">
      {children}
      <span className="folio-number" aria-hidden="true">{folio.number} / {pad(folios.length)}</span>
    </div>
  </section>
}

const aboutList = [
  ['Now', 'Engineering Manager at 7solutions. Leading the engineers behind enterprise commerce and operational platforms.'],
  ['Before', 'Web experiences at Big C, HarmonyX, and Chomchob — from retail systems to consumer products.'],
  ['Also', 'Full-Stack Development Instructor at WeStride. Helping the next generation of developers grow.'],
]
const facts = [['6+', 'years building for the web', 'pink'], ['React', 'at the heart of my work', 'cyan'], ['2022', 'when I started teaching', 'amber']]
const honours = [
  { figure: education.gpa, unit: 'GPA', title: education.distinction, meta: 'Computer Engineering · 2021', text: education.institution, tone: 'pink' },
  { figure: '2nd', unit: 'Place', title: 'Engineering Competition', meta: 'Rajamangala Engineering', text: 'First Runner-up for an IoT project: applications for engineers.', tone: 'cyan' },
]
const mentorship = [
  { title: 'Teaching & mentorship', meta: 'WeStride · May 2022–Present', text: 'Helping students turn HTML, CSS, JavaScript, and React into real, functional portfolios.' },
  { title: 'Growing together', meta: 'Engineering Manager · 7solutions', text: 'Mentoring engineers through IDPs and career paths, running performance reviews, and planning resources so teams can deliver.' },
]
/** Each piece of work is a shopfront with its own sign. */
const shopSigns = [{ jp: '商い', tone: 'pink' }, { jp: '小売', tone: 'cyan' }, { jp: 'ブランド', tone: 'amber' }, { jp: '決済', tone: 'violet' }]
const skillJapanese = ['フロントエンド', '状態とデータ', 'バックエンド', 'データベース', '設計と道具', 'リーダーシップ']
const ticker = '次は、連絡先です。 The next stop is Contact. ・ '

function App() {
  const { book, go } = useFolios()
  const { enabled, loading, toggle, prepare, error } = useAmbientAudio()
  const { theme, toggle: toggleTheme } = useTheme()
  // On desktop the page opens like a shop at night, its shutter rolling up, or
  // in the morning like a shrine, its sliding doors drawn apart. The
  // build renders the shutter into the page, and the stylesheet hides it on
  // small or still screens, where it is dropped as soon as the script starts.
  const [opening, setOpening] = useState(true)
  useReveal(!opening)
  const [menuOpen, setMenuOpen] = useState(false)
  const menu = useRef<HTMLDialogElement>(null)
  const menuTrigger = useRef<HTMLButtonElement>(null)
  const [copied, setCopied] = useState<'idle' | 'done' | 'failed'>('idle')

  useEffect(() => {
    if (!opening) return
    if (matchMedia(flatQuery).matches) {
      setOpening(false)
      return
    }
    const finish = () => setOpening(false)
    // A visitor who scrolls or presses a key skips ahead, and the first page lights up at once.
    const skip = () => {
      document.documentElement.classList.add('opened')
      finish()
    }
    const timer = setTimeout(finish, 2400)
    const once = { once: true, passive: true } as const
    window.addEventListener('wheel', skip, once)
    window.addEventListener('keydown', skip, { once: true })
    window.addEventListener('pointerdown', skip, once)
    window.addEventListener('touchstart', skip, once)
    return () => {
      clearTimeout(timer)
      window.removeEventListener('wheel', skip)
      window.removeEventListener('keydown', skip)
      window.removeEventListener('pointerdown', skip)
      window.removeEventListener('touchstart', skip)
    }
  }, [opening])

  // Once the first page has lit up, its words stay put, so switching between
  // night and morning does not light them up a second time.
  useEffect(() => {
    let cancelled = false
    const lit = [...document.querySelectorAll<HTMLElement>('[data-lit]')]
    void Promise.allSettled(lit.flatMap(element => element.getAnimations().map(animation => animation.finished))).then(() => {
      if (!cancelled) document.documentElement.classList.add('lit-done')
    })
    return () => { cancelled = true }
  }, [])

  // Open on the page named in the address.
  useEffect(() => {
    const index = folios.findIndex(folio => `#${folio.id}` === location.hash)
    if (index > 0) requestAnimationFrame(() => document.getElementById(folios[index].id)?.scrollIntoView({ block: 'start' }))
  }, [])

  const closeMenu = () => {
    menu.current?.close()
    setMenuOpen(false)
    menuTrigger.current?.focus({ preventScroll: true })
  }
  const jump = (index: number, event?: MouseEvent) => {
    event?.preventDefault()
    if (menuOpen) closeMenu()
    go(index)
  }
  const openMenu = () => {
    menu.current?.showModal()
    setMenuOpen(true)
  }
  const copyEmail = async () => {
    try {
      await navigator.clipboard.writeText(profile.email)
      setCopied('done')
    } catch {
      setCopied('failed')
    }
    setTimeout(() => setCopied('idle'), 2500)
  }

  return <>
    <a className="skip-link" href="#about" onClick={event => jump(1, event)}>Skip to content</a>
    <City variant="night" className="backdrop backdrop--night" />
    <City variant="morning" className="backdrop backdrop--morning" />
    <header className="topbar">
      <a className="brand" href="#intro" onClick={event => jump(0, event)} aria-label="Phanuwit Kittirong, back to the first page"><span className="brand-seal" aria-hidden="true">PK</span><span>{profile.name}</span></a>
      <nav className="tools" aria-label="Quick links">
        <a className="tool tool--neon" href={profile.resume} target="_blank" rel="noreferrer">Resume <Arrow diagonal /></a>
        <a className="tool tool--wide" href="#contact" onClick={event => jump(6, event)}>Contact</a>
        <button type="button" className="tool tool--wide" onClick={toggle} onPointerEnter={prepare} onFocus={prepare} aria-pressed={enabled} aria-busy={loading} aria-label={enabled ? 'Turn music off' : 'Turn music on'}><span className="sound-bars" data-playing={enabled} data-loading={loading} aria-hidden="true"><i/><i/><i/></span>Sound</button>
        <button type="button" className="tool theme-toggle" onClick={event => toggleTheme(event.currentTarget)} aria-label={theme === 'night' ? 'Switch to morning' : 'Switch to night'}><span className="theme-icon" aria-hidden="true" /><span lang="ja" aria-hidden="true">{theme === 'night' ? '朝' : '夜'}</span></button>
        <button type="button" ref={menuTrigger} className="tool" onClick={openMenu} aria-haspopup="dialog" aria-expanded={menuOpen}><span className="tool-jp" lang="ja" aria-hidden="true">目次</span>Contents</button>
      </nav>
    </header>

    <nav className="page-tabs" aria-label="Pages">
      <PageTabs jump={jump} />
    </nav>

    <main ref={book} className="book">
      <Folio index={0} className="folio-intro">
        <Wires className="intro-wires" />
        <div className="intro-text">
          <p className="intro-greeting" data-lit style={at(0)}><span lang="ja" className="night-only">こんばんは</span><span lang="ja" className="morning-only">おはよう</span><span>Good<span className="night-only"> evening</span><span className="morning-only"> morning</span>, I am</span></p>
          <h1 id="intro-title" data-lit style={at(1)}><span className="intro-first">{profile.firstName}</span> <span className="intro-last">Kittirong</span></h1>
          <p className="intro-role" data-lit style={at(2)}><strong>{profile.title}.</strong> I build thoughtful web experiences, and help the people behind them grow.</p>
          <p className="intro-now" data-lit style={at(3)}><span className="on-air night-only" aria-hidden="true">ON AIR</span><span className="today morning-only" lang="ja" aria-hidden="true">本日</span>Building at <b>7solutions</b> · Teaching at <b>WeStride</b></p>
          <div className="intro-actions" data-lit style={at(4)}>
            <a className="button-neon" href={profile.resume} target="_blank" rel="noreferrer">Resume <Arrow diagonal /></a>
            <a className="link-neon" href="#contact" onClick={event => jump(6, event)}>Get in touch <Arrow /></a>
          </div>
        </div>
        <Pole className="intro-pole" />
        <SignCluster className="intro-signs night-only" />
        <Shrine className="intro-shrine morning-only" />
        <button type="button" className="turn-hint" onClick={() => go(1)}><span lang="ja" aria-hidden="true">次へ</span> Next page <span className="turn-arrow" aria-hidden="true">↓</span></button>
      </Folio>

      <Folio index={1} className="folio-about">
        <Heading index={1} />
        <div className="about-grid">
          <div className="about-text">
            <p className="about-lead" data-reveal>I build <em>thoughtful interfaces</em> and the foundations behind them, from the first component to the people who ship it.</p>
            <dl className="about-list">{aboutList.map(([term, text], i) => <div key={term} data-reveal style={at(i + 1)}><dt>{term}</dt><dd>{text}</dd></div>)}</dl>
          </div>
          <aside className="about-side" aria-label="Education and quick facts">
            <div className="ticket" data-reveal style={at(1)}>
              <p className="ticket-head"><span lang="ja" aria-hidden="true">学位</span> Degree <span className="ticket-no" aria-hidden="true">No. 2021-0370</span></p>
              <p className="ticket-route"><span><b>2017</b><small lang="ja" aria-hidden="true">入学</small></span><span className="ticket-arrow" aria-hidden="true">→</span><span><b>2021</b><small lang="ja" aria-hidden="true">卒業</small></span><span className="sr-only">Studied from 2017 to 2021</span></p>
              <h3>Computer Engineering <span lang="ja" aria-hidden="true">コンピュータ工学</span></h3>
              <p>{education.institution}</p>
              <p className="ticket-meta">{education.distinction}</p>
              <span className="ticket-stamp" role="img" aria-label={`GPA ${education.gpa}`}><b>{education.gpa}</b><small>GPA</small></span>
            </div>
            <dl className="facts">{facts.map(([figure, label, tone], i) => <div key={figure} className={`neon--${tone}`} data-reveal style={at(i + 2)}><dt>{figure}</dt><dd>{label}</dd></div>)}</dl>
          </aside>
        </div>
      </Folio>

      <Folio index={2} className="folio-experience">
        <Heading index={2} />
        <p className="folio-intro-line" data-reveal><span lang="ja" aria-hidden="true" className="night-only">各駅停車・新しい順</span><span lang="ja" aria-hidden="true" className="morning-only">朝の参道・新しい順</span> Every stop on the line, newest first.</p>
        <div className="line">
          <span className="line-track" aria-hidden="true"><span className="line-train" /></span>
          {experiences.map((experience, i) => <article className="station" key={experience.company} data-reveal style={at(i)}>
            <span className="station-code" aria-hidden="true"><small>P</small>{pad(experiences.length - i)}</span>
            <div className="station-meta">
              <p className="station-period">{experience.period}</p>
              <h3>{experience.role}</h3>
              <p className="station-company">{experience.shortName}{experience.current && <span className="station-current"><span lang="ja" aria-hidden="true">在籍中</span> Current role</span>}</p>
              {experience.earlierRole && <p className="station-earlier">Before: {experience.earlierRole.role} <span>{experience.earlierRole.period}</span></p>}
            </div>
            <ul>{experience.highlights.map(point => <li key={point}>{point}</li>)}</ul>
          </article>)}
        </div>
      </Folio>

      <Folio index={3} className="folio-work">
        <Heading index={3} />
        <p className="folio-intro-line" data-reveal>Four shopfronts on one street, each lit by its own sign.</p>
        <div className="street">
          <Wires className="street-wires" />
          {selectedWork.map((work, i) => <article className={`shop neon--${shopSigns[i].tone}`} key={work.id} data-reveal style={at(i)}>
            {i > 0 && <Pole className="shop-pole" />}
            <p className="shop-sign" aria-hidden="true"><span className="shop-number">{pad(i + 1)}</span><span lang="ja">{shopSigns[i].jp}</span></p>
            <p className="shop-category">{work.category}</p>
            <h3>{work.title}</h3>
            <p className="shop-text">{work.description}</p>
            {work.technologies.length > 0 && <ul className="shop-tags" aria-label="Technologies">{work.technologies.map(tech => <li key={tech}>{tech}</li>)}</ul>}
            <p className="shop-company">{work.company}</p>
          </article>)}
        </div>
        <p className="folio-note" data-reveal>A selection of the products and platforms I have helped build.</p>
      </Folio>

      <Folio index={4} className="folio-honours">
        <Heading index={4} />
        <div className="honours-grid">
          <div className="rings">{honours.map((honour, i) => <article className={`ring-card neon--${honour.tone}`} key={honour.title} data-reveal style={at(i)}>
            <p className="neon-ring"><b>{honour.figure}</b> <small>{honour.unit}</small></p>
            <h3>{honour.title}</h3>
            <p className="ring-meta">{honour.meta}</p>
            <p>{honour.text}</p>
          </article>)}</div>
          <div className="mentorship">
            <p className="eyebrow" data-reveal>Beyond the code</p>
            {mentorship.map((item, i) => <article key={item.title} data-reveal style={at(i + 1)}><h3>{item.title}</h3><p className="mentorship-meta">{item.meta}</p><p>{item.text}</p></article>)}
          </div>
          <Pole className="honours-pole" />
          <VendingMachine className="honours-vending night-only" />
          <Omikuji className="honours-vending morning-only" />
        </div>
      </Folio>

      <Folio index={5} className="folio-skills">
        <Heading index={5} />
        <div className="board" data-reveal>
          <table className="board-table">
            <caption className="sr-only">Technical skills by area</caption>
            <thead><tr><th scope="col"><span lang="ja" aria-hidden="true">番線</span> Track</th><th scope="col"><span lang="ja" aria-hidden="true">分野</span> Area</th><th scope="col"><span lang="ja" aria-hidden="true">技術</span> Skills</th></tr></thead>
            <tbody>{skillGroups.map((group, i) => <tr key={group.category} data-reveal style={at(i)}>
              <td className="board-track"><span>{i + 1}</span></td>
              <th scope="row"><span className="board-jp" lang="ja" aria-hidden="true">{skillJapanese[i]}</span><span className="board-area">{group.category}</span></th>
              <td><ul className="board-skills">{group.skills.map(skill => <li key={skill}>{skill}</li>)}</ul></td>
            </tr>)}</tbody>
          </table>
          <p className="board-ticker" aria-hidden="true"><span>{ticker.repeat(3)}</span></p>
        </div>
      </Folio>

      <Folio index={6} className="folio-contact">
        <City variant="dusk" className="contact-city contact-city--night" />
        <City variant="morning" className="contact-city contact-city--morning" />
        <div className="contact-text">
          <p className="contact-kicker" data-reveal><span lang="ja" aria-hidden="true">お便りお待ちしています</span> Write to me</p>
          <h2 id="contact-title" data-reveal style={at(1)}>Let’s <em>talk.</em></h2>
          <p className="contact-note" data-reveal style={at(2)}>A project, an idea, or a new chapter.<br />I’d love to hear what you have in mind.</p>
          <div className="email-row" data-reveal style={at(3)}>
            <a className="email-link" href={`mailto:${profile.email}`}>{profile.email}</a>
            <button type="button" className="copy-email" onClick={copyEmail} aria-label="Copy email address" title="Copy email address">{copied === 'done' ? '✓' : <svg viewBox="0 0 24 24" aria-hidden="true"><rect x="8" y="8" width="12" height="12" rx="2" /><path d="M16 8V5a2 2 0 0 0-2-2H5a2 2 0 0 0-2 2v9a2 2 0 0 0 2 2h3" /></svg>}</button>
            <span role="status" className="copy-status">{copied === 'done' ? 'Email copied' : copied === 'failed' ? 'Copy failed. Select the address instead.' : ''}</span>
          </div>
          <div className="contact-links" data-reveal style={at(4)}>
            <a href={profile.linkedIn} target="_blank" rel="noreferrer">LinkedIn <Arrow diagonal /></a>
            <a href={profile.phoneHref}>Call me <Arrow diagonal /></a>
            <a href={profile.resume} download>Resume <Arrow diagonal /></a>
          </div>
        </div>
        <p className="open-sign" data-reveal style={at(3)} aria-hidden="true"><span lang="ja">営業中</span><b>OPEN</b></p>
        <footer className="credits"><span suppressHydrationWarning>© {new Date().getFullYear()} {profile.name}</span><span>The city on these pages is drawn in code.</span></footer>
      </Folio>
    </main>

    {opening && <div className="cover-opening" aria-hidden="true">
      <div className="shutter night-only"><span className="shutter-jp" lang="ja">営業中</span><span className="shutter-name">{profile.name}</span><span className="shutter-sub">Open tonight</span></div>
      <div className="shoji morning-only"><span className="shoji-door" /><span className="shoji-door" /><div className="shoji-text"><span className="shoji-jp" lang="ja">開門</span><span className="shoji-name">{profile.name}</span><span className="shoji-sub">Good morning</span></div></div>
    </div>}
    {error && <p className="sound-error" role="status">{error}</p>}
    <QuestionGuide />

    <dialog ref={menu} className="contents-dialog" aria-labelledby="contents-heading" onCancel={() => setMenuOpen(false)} onClick={event => { if (event.target === menu.current) closeMenu() }}>
      <div className="contents-board">
        <div className="contents-head"><h2 id="contents-heading"><span lang="ja" aria-hidden="true">目次</span> Contents</h2><button type="button" className="contents-close" onClick={closeMenu} aria-label="Close contents">Close <span aria-hidden="true">×</span></button></div>
        <p className="contents-sub"><span lang="ja" aria-hidden="true">路線図</span> Route map</p>
        <nav aria-label="Portfolio pages"><RouteMap jump={jump} /></nav>
        <div className="contents-extras"><a href={profile.resume} target="_blank" rel="noreferrer">Resume <Arrow diagonal /></a><button type="button" onClick={toggle} onPointerEnter={prepare} onFocus={prepare} aria-pressed={enabled} aria-busy={loading}>{loading ? 'Loading music…' : enabled ? 'Sound on' : 'Sound off'}</button></div>
      </div>
    </dialog>
  </>
}

export default App
